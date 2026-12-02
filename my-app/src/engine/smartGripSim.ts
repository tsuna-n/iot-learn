/**
 * SmartGrip — Deterministic Real-Time Hardware & Exercise Simulation Engine
 * Pure TypeScript (zero React / Three.js dependencies) for strict separation
 * of simulation logic and 3D rendering, plus full unit-testability.
 *
 * Verified Electrical Model:
 * - ESP32-C3 Super Mini (3.3 V logic, 12-bit ADC1 on GPIO0/1/3, PWM on GPIO4/5/6/7, INPUT_PULLUP on GPIO10)
 * - 3x FSR voltage dividers: 3.3V -> FSR -> ADC node -> 10kOhm -> GND
 * - 4-pin Common-Anode RGB LED: +3.3V common anode, R/G/B cathodes via 220Ohm to GPIO4/5/6 (active-LOW PWM)
 * - AO3400 N-MOSFET low-side motor switch: GPIO7 -> 100Ohm -> Gate, 100kOhm Gate-to-GND, Source -> GND,
 *   Drain -> Coin Motor (-), Coin Motor (+) -> 3.3V regulated rail, 1N5819 flyback diode (cathode to +3.3V)
 * - Power path: 18650 Li-ion (3.0-4.2V) -> protected TP4056 USB-C -> ON/OFF slide switch -> 3.3V buck-boost
 *   NOTE: Standard TP4056 lacks a load-sharing power-path MOSFET; simultaneous USB charging + load operation
 *   is explicitly flagged as unsafe (interferes with C/10 charge termination).
 */

export type SmartGripViewMode = 'assembled' | 'exploded' | 'wiring' | 'interactive'

export type SmartGripLedZone = 'off' | 'blue' | 'green' | 'red'

export type SmartGripRgbPolarity = 'common-anode' | 'common-cathode'

export interface SmartGripThresholds {
  /** Minimum normalized grip % to enter Green zone (default 35%) */
  greenMin: number
  /** Minimum normalized grip % to enter Red + Vibration zone (default 80%) */
  redMin: number
  /** Hysteresis margin in % to prevent zone chatter on release (default 4%) */
  hysteresis: number
}

export interface SmartGripSimConfig {
  thresholds: SmartGripThresholds
  /** Exponential moving average alpha (0.05..1.0, default 0.28) */
  smoothingAlpha: number
  /** Pull-down resistor value in Ohms for the FSR voltage dividers (10000 Ohm) */
  pullDownOhms: number
  /** Supply voltage regulated by the 3.3V buck-boost converter */
  vccVolts: number
  /** RGB LED wiring polarity (default: common-anode) */
  rgbPolarity: SmartGripRgbPolarity
}

export interface SmartGripSimState {
  /** Power slide switch state (cuts protected TP4056 OUT+ to 3.3V buck-boost) */
  powerOn: boolean
  /** USB-C charging cable plugged into TP4056 */
  usbCharging: boolean
  /** Active exercise session (enables rep detection, peak & duration tracking) */
  exerciseActive: boolean
  /** Raw user-applied finger pressures [FSR1 Index, FSR2 Middle, FSR3 Ring] in 0..100% */
  rawFingerPressure: [number, number, number]
  /** Calibration tactile button physically pressed (GPIO10 pulled LOW) */
  calibButtonPressed: boolean
  /** Debounce timer (ms) while calibration button is held */
  calibHoldMs: number
  /** Latch so one button press triggers one calibration event */
  calibTriggered: boolean
  /** Total calibration count (for UI feedback) */
  calibrationCount: number
  /** Last calibration timestamp in sim ms */
  lastCalibratedAtMs: number | null

  /** Raw 12-bit ADC readings (0..4095) from voltage divider physics */
  adcRaw: [number, number, number]
  /** EMA-smoothed 12-bit ADC readings (0..4095) */
  adcSmoothed: [number, number, number]
  /** Stored baseline ADC offsets captured during calibration (unpressed EVA preload) */
  baselineAdc: [number, number, number]
  /** Individual FSR estimated resistances in Ohms */
  fsrOhms: [number, number, number]
  /** Individual ADC node voltages (0..3.3 V) */
  adcVolts: [number, number, number]
  /** Normalized per-finger relative effort (0..100%, uncalibrated relative scale) */
  fingerPercent: [number, number, number]
  /** Combined normalized grip intensity (0..100%) */
  gripPercent: number
  /** Peak grip intensity recorded in current exercise / run (0..100%) */
  peakGripPercent: number

  /** Current LED feedback zone (with hysteresis) */
  zone: SmartGripLedZone
  /** RGB logical brightness (0..255 per channel) */
  rgbLogical: [number, number, number]
  /** Actual ESP32-C3 GPIO PWM duty values (0..255), inverted for common-anode */
  rgbGpioPwm: [number, number, number]
  /** Display CSS hex color of RGB LED */
  rgbHex: string

  /** Vibration motor state (driven via AO3400 N-MOSFET on GPIO7) */
  motorActive: boolean
  /** GPIO7 gate drive voltage (0 or 3.3 V) */
  mosfetGateVolts: number
  /** Flyback diode transient clamp pulse intensity (0..1, decays after motor turns off) */
  flybackPulse: number

  /** Repetition detection state machine */
  repPhase: 'idle' | 'squeezing'
  /** Debounce timer in current grip phase (ms) */
  repPhaseMs: number
  /** Completed debounced repetitions */
  repCount: number
  /** Current continuous squeeze hold duration (ms) */
  gripDurationMs: number
  /** Total elapsed active exercise session time (ms) */
  sessionDurationMs: number
  /** Total simulation elapsed time (ms) */
  simTimeMs: number

  /** Simulated 18650 lithium-ion cell state */
  batteryVolts: number
  batteryPercent: number
  /** Estimated system load current (mA) */
  currentDrawMa: number
  /** True if USB-C charging AND power switch ON simultaneously without load-sharing power-path */
  chargePowerConflict: boolean

  /** Active electrical safety / operational notice */
  safetyNotice: string | null
  /** Configurable parameters */
  config: SmartGripSimConfig
}

/** Mechanical EVA foam preload (slight resting compression on each FSR when assembled) */
export const EVA_PRELOAD_PERCENT: [number, number, number] = [3.5, 4.2, 3.0]

/** Verified SmartGrip ESP32-C3 Super Mini GPIO mapping */
export const SMARTGRIP_PIN_MAP = {
  fsr1: '0',
  fsr2: '1',
  fsr3: '3',
  rgbRed: '4',
  rgbGreen: '5',
  rgbBlue: '6',
  motorGate: '7',
  calibButton: '10',
} as const

export const DEFAULT_SMARTGRIP_CONFIG: SmartGripSimConfig = {
  thresholds: {
    greenMin: 35,
    redMin: 80,
    hysteresis: 4,
  },
  smoothingAlpha: 0.28,
  pullDownOhms: 10000,
  vccVolts: 3.3,
  rgbPolarity: 'common-anode',
}

export function clampNumber(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min
  return Math.max(min, Math.min(max, v))
}

/**
 * Nonlinear FSR402-like resistance curve (Ohms) for an effective compression percentage (0..100).
 * - Unloaded (0%): ~2 MOhm (open-circuit behavior)
 * - EVA Preload (~3.5%): ~380 kOhm (ADC ~105)
 * - Light touch (20%): ~50 kOhm (ADC ~680 -> Blue zone)
 * - Moderate grip (55%): ~10.5 kOhm (ADC ~2000 -> Green zone)
 * - Strong grip (85%): ~3.0 kOhm (ADC ~3150 -> Red + Vibration zone)
 * - Maximum grip (100%): ~990 Ohm (ADC ~3725)
 */
export function computeFsrResistanceOhms(effectivePressurePct: number): number {
  const p = clampNumber(effectivePressurePct, 0, 100)
  if (p <= 0.15) return 2_000_000
  const norm = p / 100
  const u = Math.min(0.91, Math.max(0.005, 0.91 * Math.pow(norm, 1.06)))
  const r = (10000 * (1 - u)) / u
  return Math.min(2_000_000, Math.max(950, Math.round(r)))
}

/**
 * Voltage divider calculation: 3.3V -> FSR -> ADC node -> 10kOhm -> GND
 * Returns exact node voltage (V) and 12-bit ESP32-C3 ADC value (0..4095).
 */
export function computeVoltageDividerAdc(
  fsrOhms: number,
  pullDownOhms = 10000,
  vccVolts = 3.3,
): { volts: number; adc: number } {
  const rFsr = Math.max(100, fsrOhms)
  const rDown = Math.max(100, pullDownOhms)
  const volts = vccVolts * (rDown / (rFsr + rDown))
  const adc = Math.round(clampNumber((volts / vccVolts) * 4095, 0, 4095))
  return { volts: Number(volts.toFixed(3)), adc }
}

/**
 * Resolve LED zone with hysteresis to prevent rapid flickering around threshold boundaries.
 */
export function resolveZoneWithHysteresis(
  gripPct: number,
  prevZone: SmartGripLedZone,
  thresholds: SmartGripThresholds,
  powerOn: boolean,
): SmartGripLedZone {
  if (!powerOn) return 'off'
  const greenMin = clampNumber(thresholds.greenMin, 10, 75)
  const redMin = clampNumber(thresholds.redMin, Math.max(greenMin + 10, 45), 98)
  const hyst = clampNumber(thresholds.hysteresis, 0, 12)

  if (prevZone === 'red') {
    if (gripPct >= redMin - hyst) return 'red'
    if (gripPct >= greenMin - hyst) return 'green'
    return 'blue'
  }
  if (prevZone === 'green') {
    if (gripPct >= redMin) return 'red'
    if (gripPct >= greenMin - hyst) return 'green'
    return 'blue'
  }
  // From 'blue' or 'off'
  if (gripPct >= redMin) return 'red'
  if (gripPct >= greenMin) return 'green'
  return 'blue'
}

/**
 * Compute logical RGB (0..255) and GPIO PWM duty (0..255) respecting Common-Anode vs Common-Cathode polarity.
 */
export function computeRgbOutputs(
  zone: SmartGripLedZone,
  polarity: SmartGripRgbPolarity,
): { logical: [number, number, number]; gpioPwm: [number, number, number]; hex: string } {
  let logical: [number, number, number] = [0, 0, 0]
  let hex = '#4a5568'

  if (zone === 'blue') {
    logical = [0, 96, 255]
    hex = '#2b7de9'
  } else if (zone === 'green') {
    logical = [24, 230, 108]
    hex = '#22c55e'
  } else if (zone === 'red') {
    logical = [255, 42, 32]
    hex = '#e8392e'
  }

  // Common-Anode sinks current when GPIO is LOW (duty = 255 - brightness)
  const gpioPwm: [number, number, number] =
    polarity === 'common-anode'
      ? [255 - logical[0], 255 - logical[1], 255 - logical[2]]
      : [logical[0], logical[1], logical[2]]

  return { logical, gpioPwm, hex }
}

/**
 * Convert 18650 resting voltage (3.0V..4.2V) into approximate State of Charge (0..100%).
 */
export function batteryVoltsToPercent(volts: number): number {
  const v = clampNumber(volts, 3.0, 4.2)
  return Math.round(((v - 3.0) / 1.2) * 100)
}

export function createInitialSmartGripState(
  configOverrides: Partial<SmartGripSimConfig> = {},
): SmartGripSimState {
  const config: SmartGripSimConfig = {
    ...DEFAULT_SMARTGRIP_CONFIG,
    ...configOverrides,
    thresholds: {
      ...DEFAULT_SMARTGRIP_CONFIG.thresholds,
      ...(configOverrides.thresholds ?? {}),
    },
  }

  // Compute resting preload ADC readings so baseline starts calibrated to EVA foam preload
  const resting = EVA_PRELOAD_PERCENT.map((p) => {
    const ohms = computeFsrResistanceOhms(p)
    const { volts, adc } = computeVoltageDividerAdc(ohms, config.pullDownOhms, config.vccVolts)
    return { ohms, volts, adc }
  })

  const restingAdc: [number, number, number] = [resting[0].adc, resting[1].adc, resting[2].adc]
  const restingOhms: [number, number, number] = [resting[0].ohms, resting[1].ohms, resting[2].ohms]
  const restingVolts: [number, number, number] = [resting[0].volts, resting[1].volts, resting[2].volts]
  const rgb = computeRgbOutputs('blue', config.rgbPolarity)

  return {
    powerOn: true,
    usbCharging: false,
    exerciseActive: true,
    rawFingerPressure: [0, 0, 0],
    calibButtonPressed: false,
    calibHoldMs: 0,
    calibTriggered: false,
    calibrationCount: 0,
    lastCalibratedAtMs: null,

    adcRaw: [...restingAdc] as [number, number, number],
    adcSmoothed: [...restingAdc] as [number, number, number],
    baselineAdc: [...restingAdc] as [number, number, number],
    fsrOhms: restingOhms,
    adcVolts: restingVolts,
    fingerPercent: [0, 0, 0],
    gripPercent: 0,
    peakGripPercent: 0,

    zone: 'blue',
    rgbLogical: rgb.logical,
    rgbGpioPwm: rgb.gpioPwm,
    rgbHex: rgb.hex,

    motorActive: false,
    mosfetGateVolts: 0,
    flybackPulse: 0,

    repPhase: 'idle',
    repPhaseMs: 0,
    repCount: 0,
    gripDurationMs: 0,
    sessionDurationMs: 0,
    simTimeMs: 0,

    batteryVolts: 3.94,
    batteryPercent: batteryVoltsToPercent(3.94),
    currentDrawMa: 48,
    chargePowerConflict: false,
    safetyNotice: null,
    config,
  }
}

/**
 * Advance the SmartGrip simulation deterministically by `dtMs` milliseconds.
 */
export function stepSmartGripSimulation(
  prev: SmartGripSimState,
  dtMs: number,
): SmartGripSimState {
  const dt = clampNumber(dtMs, 0, 500)
  const { config } = prev
  const simTimeMs = prev.simTimeMs + dt

  // Detect unsafe simultaneous charging + operation on a standard TP4056 (no power-path MOSFET)
  const chargePowerConflict = prev.usbCharging && prev.powerOn
  const safetyNotice = chargePowerConflict
    ? 'TP4056 Warning: Do not operate load while USB-C charging without a load-sharing power-path circuit (interferes with charge termination).'
    : !prev.powerOn && prev.usbCharging
      ? 'Safe charging mode: Power switch is OFF while TP4056 charges the 18650 cell.'
      : null

  // If Power Switch is OFF, buck-boost output is de-energized (0 V)
  if (!prev.powerOn) {
    let nextBattV = prev.batteryVolts
    if (prev.usbCharging && dt > 0) {
      // Gentle simulated CC/CV charge rate when safely switched OFF
      nextBattV = clampNumber(prev.batteryVolts + (dt / 1000) * 0.004, 3.0, 4.2)
    }
    const offRgb = computeRgbOutputs('off', config.rgbPolarity)
    return {
      ...prev,
      simTimeMs,
      adcRaw: [0, 0, 0],
      adcSmoothed: [0, 0, 0],
      fsrOhms: [
        computeFsrResistanceOhms(EVA_PRELOAD_PERCENT[0] + prev.rawFingerPressure[0] * 0.96),
        computeFsrResistanceOhms(EVA_PRELOAD_PERCENT[1] + prev.rawFingerPressure[1] * 0.96),
        computeFsrResistanceOhms(EVA_PRELOAD_PERCENT[2] + prev.rawFingerPressure[2] * 0.96),
      ],
      adcVolts: [0, 0, 0],
      fingerPercent: [0, 0, 0],
      gripPercent: 0,
      zone: 'off',
      rgbLogical: offRgb.logical,
      rgbGpioPwm: [0, 0, 0],
      rgbHex: offRgb.hex,
      motorActive: false,
      mosfetGateVolts: 0,
      flybackPulse: Math.max(0, prev.flybackPulse - dt / 250),
      calibHoldMs: 0,
      calibTriggered: false,
      repPhase: 'idle',
      repPhaseMs: 0,
      gripDurationMs: 0,
      batteryVolts: Number(nextBattV.toFixed(3)),
      batteryPercent: batteryVoltsToPercent(nextBattV),
      currentDrawMa: 0,
      chargePowerConflict: false,
      safetyNotice,
    }
  }

  // 1. Voltage divider & 12-bit ADC computation for all 3 FSR sensors
  const alpha = clampNumber(config.smoothingAlpha, 0.05, 1)
  const fsrOhms: [number, number, number] = [0, 0, 0]
  const adcVolts: [number, number, number] = [0, 0, 0]
  const adcRaw: [number, number, number] = [0, 0, 0]
  const adcSmoothed: [number, number, number] = [0, 0, 0]

  for (let i = 0; i < 3; i++) {
    const effPressure = clampNumber(
      EVA_PRELOAD_PERCENT[i] + (prev.rawFingerPressure[i] / 100) * (100 - EVA_PRELOAD_PERCENT[i]),
      0,
      100,
    )
    const ohms = computeFsrResistanceOhms(effPressure)
    const div = computeVoltageDividerAdc(ohms, config.pullDownOhms, config.vccVolts)
    fsrOhms[i] = ohms
    adcVolts[i] = div.volts
    adcRaw[i] = div.adc
    // Scale smoothing rate smoothly with dt (normalized around 50ms sample loop)
    const stepAlpha = dt > 0 ? 1 - Math.pow(1 - alpha, Math.max(0.2, dt / 50)) : alpha
    const prevSmoothed = prev.adcSmoothed[i] || div.adc
    adcSmoothed[i] = Math.round(prevSmoothed + stepAlpha * (div.adc - prevSmoothed))
  }

  // 2. Debounced Calibration Button on GPIO10 (active LOW, >= 50 ms debounce)
  const calibHoldMs = prev.calibButtonPressed ? prev.calibHoldMs + dt : 0
  let calibTriggered = prev.calibButtonPressed ? prev.calibTriggered : false
  let baselineAdc: [number, number, number] = [...prev.baselineAdc] as [number, number, number]
  let calibrationCount = prev.calibrationCount
  let lastCalibratedAtMs = prev.lastCalibratedAtMs

  if (prev.calibButtonPressed && calibHoldMs >= 50 && !calibTriggered) {
    baselineAdc = [
      clampNumber(adcSmoothed[0], 0, 3200),
      clampNumber(adcSmoothed[1], 0, 3200),
      clampNumber(adcSmoothed[2], 0, 3200),
    ]
    calibTriggered = true
    calibrationCount += 1
    lastCalibratedAtMs = simTimeMs
  }

  // 3. Normalized relative grip percentages (calibrated against baselineAdc, max effective ADC ~3725 at 100%)
  const FULL_SCALE_ADC = 3725
  const fingerPercent: [number, number, number] = [0, 0, 0]
  for (let i = 0; i < 3; i++) {
    const span = Math.max(400, FULL_SCALE_ADC - baselineAdc[i])
    const norm = ((adcSmoothed[i] - baselineAdc[i]) / span) * 100
    fingerPercent[i] = Math.round(clampNumber(norm, 0, 100))
  }
  // Ergonomic weighting: Index 35%, Middle 40%, Ring 25%
  const gripPercent = Math.round(
    clampNumber(fingerPercent[0] * 0.35 + fingerPercent[1] * 0.4 + fingerPercent[2] * 0.25, 0, 100),
  )

  // 4. Hysteresis Zone + RGB Common-Anode Output + AO3400 MOSFET Motor Control
  const zone = resolveZoneWithHysteresis(gripPercent, prev.zone, config.thresholds, true)
  const rgb = computeRgbOutputs(zone, config.rgbPolarity)
  const motorActive = zone === 'red'
  const mosfetGateVolts = motorActive ? config.vccVolts : 0
  // Trigger a brief 1N5819 flyback clamping indicator pulse when motor switches from ON -> OFF
  const flybackPulse =
    prev.motorActive && !motorActive
      ? 1.0
      : Math.max(0, prev.flybackPulse - dt / 320)

  // 5. Debounced Repetition Detection & Peak / Duration Tracking
  const greenMin = config.thresholds.greenMin
  const releaseBelow = Math.max(5, greenMin - Math.max(6, config.thresholds.hysteresis * 2))
  let repPhase = prev.repPhase
  let repPhaseMs = prev.repPhaseMs
  let repCount = prev.repCount
  let gripDurationMs = prev.gripDurationMs
  let sessionDurationMs = prev.sessionDurationMs
  let peakGripPercent = prev.peakGripPercent

  if (prev.exerciseActive) {
    sessionDurationMs += dt
    if (gripPercent > peakGripPercent) {
      peakGripPercent = gripPercent
    }

    if (gripPercent >= greenMin) {
      gripDurationMs += dt
    } else if (gripPercent < releaseBelow) {
      gripDurationMs = 0
    }

    if (repPhase === 'idle') {
      if (gripPercent >= greenMin) {
        repPhaseMs += dt
        if (repPhaseMs >= 180) {
          repPhase = 'squeezing'
          repPhaseMs = 0
        }
      } else {
        repPhaseMs = 0
      }
    } else {
      // Currently in 'squeezing' phase; wait for clean debounced release
      if (gripPercent <= releaseBelow) {
        repPhaseMs += dt
        if (repPhaseMs >= 140) {
          repCount += 1
          repPhase = 'idle'
          repPhaseMs = 0
        }
      } else {
        repPhaseMs = 0
      }
    }
  }

  // 6. Battery Current Draw & Discharge Estimation (18650 2600 mAh cell, sped up slightly for visible telemetry)
  const espMa = 42
  const rgbMa = zone === 'red' ? 6 : zone === 'green' || zone === 'blue' ? 3 : 0
  const fsrMa = Number(((adcVolts[0] + adcVolts[1] + adcVolts[2]) / config.pullDownOhms * 1000).toFixed(1))
  const motorMa = motorActive ? 78 : 0
  const currentDrawMa = Math.round(espMa + rgbMa + fsrMa + motorMa)

  // Gentle simulated drain so users see live battery behavior without annoying fast depletion
  const drainVoltsPerSec = (currentDrawMa / 1000) * 0.0012
  const nextBatteryVolts = clampNumber(prev.batteryVolts - (dt / 1000) * drainVoltsPerSec, 3.05, 4.2)

  return {
    ...prev,
    simTimeMs,
    adcRaw,
    adcSmoothed,
    baselineAdc,
    fsrOhms,
    adcVolts,
    fingerPercent,
    gripPercent,
    peakGripPercent,
    zone,
    rgbLogical: rgb.logical,
    rgbGpioPwm: rgb.gpioPwm,
    rgbHex: rgb.hex,
    motorActive,
    mosfetGateVolts,
    flybackPulse,
    calibHoldMs,
    calibTriggered,
    calibrationCount,
    lastCalibratedAtMs,
    repPhase,
    repPhaseMs,
    repCount,
    gripDurationMs,
    sessionDurationMs,
    batteryVolts: Number(nextBatteryVolts.toFixed(3)),
    batteryPercent: batteryVoltsToPercent(nextBatteryVolts),
    currentDrawMa,
    chargePowerConflict,
    safetyNotice,
  }
}

/**
 * Trigger an immediate baseline calibration (e.g. from UI Calibration button click).
 */
export function calibrateSmartGripBaseline(state: SmartGripSimState): SmartGripSimState {
  if (!state.powerOn) return state
  const baselineAdc: [number, number, number] = [
    clampNumber(state.adcSmoothed[0], 0, 3200),
    clampNumber(state.adcSmoothed[1], 0, 3200),
    clampNumber(state.adcSmoothed[2], 0, 3200),
  ]
  const next = {
    ...state,
    baselineAdc,
    calibrationCount: state.calibrationCount + 1,
    lastCalibratedAtMs: state.simTimeMs,
  }
  return stepSmartGripSimulation(next, 0)
}

/**
 * Format realistic ESP32-C3 Serial Monitor line (115200 baud) from the authoritative SmartGrip state.
 */
export function formatSmartGripSerialLine(state: SmartGripSimState, isBoot = false): string {
  if (!state.powerOn) {
    return '[POWER] Slide switch OFF — 3.3V buck-boost output disabled (0.00V)'
  }
  if (isBoot) {
    return '[ESP32-C3] SmartGrip Trainer booted @ 115200 baud · FSR(GPIO0/1/3) RGB-CA(GPIO4/5/6) MOT(GPIO7) CAL(GPIO10)'
  }
  if (state.chargePowerConflict) {
    return '[WARN] TP4056 USB-C connected while Power Switch ON — no load-sharing power path!'
  }
  const zoneTag = state.zone.toUpperCase()
  const motTag = state.motorActive ? 'ON(78mA)' : 'OFF'
  const durSec = (state.gripDurationMs / 1000).toFixed(1)
  return `FSR=[${state.adcSmoothed[0]},${state.adcSmoothed[1]},${state.adcSmoothed[2]}] Grip=${state.gripPercent}% Peak=${state.peakGripPercent}% Reps=${state.repCount} Hold=${durSec}s | LED=${zoneTag} MOT=${motTag} | Batt=${state.batteryVolts.toFixed(2)}V`
}

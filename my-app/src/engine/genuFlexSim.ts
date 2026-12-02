/**
 * GENU-Flex — Deterministic Knee Rehabilitation Sensor & IoT Simulation Engine
 *
 * Pure TypeScript module (zero React / Three.js dependencies) aligned with verified
 * hardware/firmware contracts from https://github.com/tsuna-n/GENU-Flex:
 * - ESP32-C3 Super Mini I2C bus: SDA=GPIO4, SCL=GPIO5 (100 kHz)
 * - Dual MPU6050 GY-521 IMUs: Thigh = 0x68 (AD0->GND), Shin = 0x69 (AD0->3.3V)
 * - AS5600 magnetic rotary sensor: 0x36 (register 0x0B STATUS + 12-bit RAW_ANGLE, MD/ML/MH validation)
 * - SSD1306 0.96" OLED display: 0x3C (128x64 I2C)
 * - Calibration push button: GPIO3 (INPUT_PULLUP, 50 ms debounce)
 * - Status LED: GPIO6 (220 Ohm -> GND, driven by unified device state machine)
 * - Optional battery voltage divider: GPIO0 (100k/100k -> VBAT/2)
 * - Power chain: 18650 (3.0-4.2V) -> Protected TP4056 -> ON/OFF Switch -> 3.3V Buck-Boost
 *
 * Scientific honesty invariants:
 * - Ground truth kinematics are strictly separated from noisy/filtered sensor estimates.
 * - Knee flexion is computed from relative orientation between Thigh and Shin IMUs
 *   with mounting orientation compensation and complementary filtering (never raw accel alone).
 * - AS5600 measures rotary dial position (0..4095 -> Levels 1..12), NOT muscle force or torque.
 * - Telemetry `torqueNm` stays `null` and `simulated` stays `true` (never sent to production DB).
 */

export type GenuFlexViewMode =
  | 'assembled'
  | 'exploded'
  | 'wiring'
  | 'mechanical'
  | 'sensors'
  | 'interactive'

export type GenuFlexIoTScenario = 'home_wifi' | 'client_wifi' | 'offline'

export type GenuFlexDeviceState =
  | 'off'
  | 'booting'
  | 'calibrating'
  | 'sensor_error'
  | 'running'
  | 'connected_idle'
  | 'disconnected_idle'

export type GenuFlexRepPhase = 'idle' | 'ready_low' | 'flexed_high'

export type GenuFlexMagnetStatus = 'ok' | 'missing' | 'weak' | 'strong'

export interface GenuFlexFaultConfig {
  /** Simulates both MPU6050 modules having AD0 tied to GND (0x68 bus collision) */
  ad0AddressConflict: boolean
  /** Simulates Thigh MPU6050 (0x68) disconnected / NACK */
  thighImuDisconnected: boolean
  /** Simulates Shin MPU6050 (0x69) disconnected / NACK */
  shinImuDisconnected: boolean
  /** Simulates AS5600 (0x36) disconnected / NACK */
  as5600Disconnected: boolean
  /** Simulates diametric magnet missing or misaligned (MD=0 or ML/MH set) */
  magnetFault: GenuFlexMagnetStatus
  /** Simulates OLED SSD1306 (0x3C) disconnected */
  oledDisconnected: boolean
  /** Simulates external 4.7k pull-ups added on top of 4 module 10k pull-ups */
  redundantExternalPullups: boolean
}

export interface GenuFlexConfig {
  /** Complementary filter gyro weight alpha (0.80..0.99, default 0.96) */
  filterAlpha: number
  /** Sampling frequency in Hz (10, 20, 50, 100; default 20 Hz matching GENU-Flex firmware) */
  sampleRateHz: number
  /** Synthetic sensor noise level 0..100% (default 15%) */
  noisePercent: number
  /** Target repetitions for session (default 15) */
  targetReps: number
  /** Exercise demo speed multiplier (0.3..2.5, default 1.0) */
  exerciseSpeed: number
  /** Auto demo min extension limit in degrees (0..45, default 10) */
  demoMinAngleDeg: number
  /** Auto demo max flexion limit in degrees (45..135, default 100) */
  demoMaxAngleDeg: number
  /** Rep counter low extension threshold in degrees (default 22) */
  repLowDeg: number
  /** Rep counter high flexion threshold in degrees (default 72) */
  repHighDeg: number
  /** Hysteresis deadband in degrees (default 4) */
  repHysteresisDeg: number
  /** Minimum valid rep duration in ms (500 ms matching genu_sensor_math.h) */
  minRepDurationMs: number
  /** Minimum valid ROM per rep in degrees (default 30) */
  minValidRomDeg: number
  /** Mounting pitch offset of Thigh IMU PCB relative to femur axis (deg) */
  thighMountOffsetDeg: number
  /** Mounting pitch offset of Shin IMU PCB relative to tibia axis (deg) */
  shinMountOffsetDeg: number
  /** Axis orientation sign compensation (+1 or -1) for Shin IMU */
  shinAxisSign: 1 | -1
  /** AS5600 zero raw count corresponding to resistance Level 1 (0..4095) */
  as5600ZeroRaw: number
  /** Ambient thigh posture pitch (deg, e.g. seated = 0, slight hip tilt = 12) */
  thighPostureDeg: number
}

export interface ImuReading {
  id: 'thigh' | 'shin'
  address: number
  ad0High: boolean
  present: boolean
  conflict: boolean
  /** Measured accelerometer vector in g (includes gravity + noise) */
  accelG: [number, number, number]
  /** Measured gyroscope rates in deg/s (includes drift/noise) */
  gyroDegS: [number, number, number]
  /** Raw pitch from accelerometer atan2 (deg, after orientation compensation) */
  accelPitchDeg: number
  /** Complementary-filtered pitch estimate (deg) */
  filteredPitchDeg: number
}

export interface As5600Reading {
  address: number
  present: boolean
  /** Raw STATUS register (0x0B): bit 5 MD, bit 4 ML, bit 3 MH */
  statusByte: number
  magnetStatus: GenuFlexMagnetStatus
  /** True only when present and MD=1 and ML=0 and MH=0 (matching genu_sensors.h) */
  valid: boolean
  /** Raw 12-bit rotary position (0..4095) */
  raw12Bit: number
  /** Unwrapped calibrated rotary angle (0..360 deg) */
  rotaryAngleDeg: number
  /** Mapped discrete mechanical resistance level (1..12) or null if invalid */
  resistanceLevel: number | null
}

export interface GenuFlexGroundTruth {
  /** True anatomical knee flexion angle (0..135 deg) */
  kneeAngleDeg: number
  /** True angular velocity (deg/s) */
  angularVelocityDegS: number
  /** True angular acceleration (deg/s^2) */
  angularAccelDegS2: number
  /** True thigh pitch relative to horizontal (deg) */
  thighPitchDeg: number
  /** True shin pitch relative to horizontal (deg) */
  shinPitchDeg: number
  /** True mechanical resistance knob level (1..12) */
  resistanceLevel: number
  /** True diametric magnet shaft angle (0..360 deg) */
  magnetShaftDeg: number
  /** True 18650 cell voltage (3.0..4.2 V) */
  batteryVolts: number
}

export interface GenuFlexRepRecord {
  repNumber: number
  timestampMs: number
  durationMs: number
  minAngleDeg: number
  maxAngleDeg: number
  romDeg: number
  resistanceLevel: number
}

export interface GenuFlexTimePoint {
  timeSec: number
  groundTruthAngleDeg: number
  estimatedAngleDeg: number
  angularVelocityDegS: number
  angularAccelDegS2: number
}

/**
 * Typed telemetry packet combining verified GENU-Flex Cloud API fields
 * (`POST /api/iot/readings`) with explicit educational simulation telemetry.
 * Notice: `torqueNm` is always `null` (no load cell/HX711 in this dual-IMU build)
 * and `simulated` is always `true` (never sent to any production database).
 */
export interface GenuFlexTelemetrySample {
  deviceId: string
  firmwareVersion: string
  bootId: string
  sequence: number
  measuredAt: string
  sessionId: string
  kneeAngleDeg: number | null
  angularVelocityDegS: number | null
  angularAccelDegS2: number | null
  repCount: number
  resistanceLevel: number | null
  as5600Raw: number | null
  batteryPercent: number
  torqueNm: null
  simulated: true
  transport: 'wifi_https' | 'ble_v1' | 'local_buffer'
}

export interface GenuFlexI2cScanEntry {
  address: number
  hex: string
  deviceName: string
  status: 'ok' | 'missing' | 'conflict'
}

export interface GenuFlexOledFrame {
  powered: boolean
  present: boolean
  header: string
  lines: [string, string, string, string, string]
  statusBadge: string
}

export interface GenuFlexIoTState {
  scenario: GenuFlexIoTScenario
  wifiConnected: boolean
  wifiSsid: string
  wifiRssiDbm: number
  bleEnabled: boolean
  blePaired: boolean
  bleDeviceName: string
  connectionDropped: boolean
  /** Buffered samples stored locally while offline or disconnected (max 60 matching genu_iot.h) */
  localBuffer: GenuFlexTelemetrySample[]
  /** Successfully transmitted/synced simulated samples in this session */
  syncedCount: number
  /** Total dropped oldest samples if ring buffer overflowed */
  overflowDroppedCount: number
  lastSyncMs: number | null
  lastBatchSize: number
  /** Latest telemetry sample emitted */
  lastPacket: GenuFlexTelemetrySample | null
  /** Latest 18-byte little-endian GENU BLE v1 binary frame (hex string) */
  lastBleFrameHex: string
  /** Last serial log event for IoT state transitions */
  statusLabel: string
}

export interface GenuFlexSimState {
  config: GenuFlexConfig
  faults: GenuFlexFaultConfig

  // Power & electrical controls
  powerOn: boolean
  usbCharging: boolean
  chargePowerConflict: boolean
  regulator3v3Volts: number
  estimatedCurrentMa: number
  /** Optional GPIO0 battery divider 12-bit ADC readout (100k/100k => VBAT/2) */
  vbatAdcRaw: number
  vbatDividerVolts: number
  batteryPercent: number
  /** Effective parallel I2C pull-up resistance in Ohms */
  effectiveI2cPullupOhms: number
  i2cPullupWarning: boolean

  // Interactive controls
  targetKneeAngleDeg: number
  targetResistanceLevel: number
  autoDemoActive: boolean
  exerciseRunning: boolean
  exercisePaused: boolean
  calibButtonPressed: boolean
  calibHoldMs: number

  // Calibration state
  calibrated: boolean
  calibrationCount: number
  calibratingRemainingMs: number
  zeroAngleOffsetDeg: number
  baselineThighPitchDeg: number
  baselineShinPitchDeg: number

  // Ground truth vs estimated sensor pipeline
  groundTruth: GenuFlexGroundTruth
  mpuThigh: ImuReading
  mpuShin: ImuReading
  as5600: As5600Reading
  i2cScan: GenuFlexI2cScanEntry[]
  i2cHealthy: boolean
  i2cErrorMessage: string | null

  // Derived rehabilitation metrics (from filtered estimates, NOT ground truth!)
  estimatedAngleDeg: number
  rawAccelRelativeAngleDeg: number
  estimatedVelocityDegS: number
  estimatedAccelDegS2: number
  minAngleDeg: number
  maxAngleDeg: number
  romDeg: number
  repCount: number
  repPhase: GenuFlexRepPhase
  repCycleStartMs: number
  repCurrentMinDeg: number
  repCurrentMaxDeg: number
  repHistory: GenuFlexRepRecord[]
  movementDirection: 'extension' | 'flexion' | 'stationary'

  // Session & timing
  simTimeMs: number
  sessionId: string
  sessionDurationMs: number
  sampleAccumulatorMs: number
  lastSampledGtThighPitchDeg: number
  lastSampledGtShinPitchDeg: number
  telemetryAccumulatorMs: number
  telemetrySequence: number
  bootId: string
  prngState: number

  // Unified Device State Machine, LED & OLED
  deviceState: GenuFlexDeviceState
  statusLedOn: boolean
  statusLedColor: string
  statusLedPattern: 'off' | 'solid' | 'pulse' | 'fast_blink' | 'slow_blink' | 'error_sos'
  oled: GenuFlexOledFrame

  // IoT Communication & Charts
  iot: GenuFlexIoTState
  history: GenuFlexTimePoint[]
}

export const GENUFLEX_I2C_ADDR = {
  MPU_THIGH: 0x68,
  MPU_SHIN: 0x69,
  AS5600: 0x36,
  OLED_SSD1306: 0x3c,
} as const

export const GENUFLEX_DEFAULT_CONFIG: GenuFlexConfig = {
  filterAlpha: 0.96,
  sampleRateHz: 20,
  noisePercent: 12,
  targetReps: 15,
  exerciseSpeed: 1.0,
  demoMinAngleDeg: 10,
  demoMaxAngleDeg: 100,
  repLowDeg: 22,
  repHighDeg: 72,
  repHysteresisDeg: 4,
  minRepDurationMs: 500,
  minValidRomDeg: 30,
  thighMountOffsetDeg: 0,
  shinMountOffsetDeg: 0,
  shinAxisSign: 1,
  as5600ZeroRaw: 0,
  thighPostureDeg: 0,
}

export const GENUFLEX_DEFAULT_FAULTS: GenuFlexFaultConfig = {
  ad0AddressConflict: false,
  thighImuDisconnected: false,
  shinImuDisconnected: false,
  as5600Disconnected: false,
  magnetFault: 'ok',
  oledDisconnected: false,
  redundantExternalPullups: false,
}

export const GENUFLEX_DEVICE_ID = '11111111-1111-4111-8111-111111111111'
export const GENUFLEX_FIRMWARE_VERSION = '3.0.0-edu'

const MAX_HISTORY_POINTS = 100
const MAX_LOCAL_BUFFER = 60 // Matches genu_iot.h `Sample queue[60]`
const MAX_REP_HISTORY = 30

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min
  return Math.max(min, Math.min(max, v))
}

function round1(v: number): number {
  return Math.round(v * 10) / 10
}

function round2(v: number): number {
  return Math.round(v * 100) / 100
}

/** Deterministic xorshift32 PRNG returning [-1, +1] */
export function nextDeterministicNoise(seed: number): { value: number; nextSeed: number } {
  let x = (seed >>> 0) || 0x9e3779b9
  x ^= x << 13
  x ^= x >>> 17
  x ^= x << 5
  x = x >>> 0
  // Sum two halves for mild triangular distribution in [-1, 1]
  const u1 = (x & 0xffff) / 0xffff
  const u2 = ((x >>> 16) & 0xffff) / 0xffff
  return { value: u1 + u2 - 1, nextSeed: x }
}

/**
 * Angle normalization to [-180, +180) degrees (wraparound-safe).
 */
export function normalizeAngle180(deg: number): number {
  if (!Number.isFinite(deg)) return 0
  let a = ((deg + 180) % 360 + 360) % 360 - 180
  if (a === -180) a = 180
  return a
}

/**
 * Shortest signed angular difference (target - ref) in [-180, +180] degrees.
 */
export function shortestAngleDeltaDeg(targetDeg: number, refDeg: number): number {
  return normalizeAngle180(targetDeg - refDeg)
}

/**
 * Exact 12-bit AS5600 raw wraparound delta matching `genuAngleDelta` in
 * `GENU-Flex/firmware/genu_esp32_c3/genu_sensor_math.h`.
 * Handles wraparound across 4095 -> 0 and 0 -> 4095.
 */
export function wrapDelta12Bit(raw: number, zero: number): number {
  const r = ((Math.round(raw) % 4096) + 4096) % 4096
  const z = ((Math.round(zero) % 4096) + 4096) % 4096
  let delta = r - z
  if (delta > 2048) delta -= 4096
  if (delta < -2048) delta += 4096
  return delta
}

/**
 * Maps mechanical resistance level (1..12) to ideal diametric magnet shaft angle (0..360 deg).
 * Each detent spans 30 degrees (360 / 12 = 30°); Level 1 centered at 15°, Level 12 at 345°.
 */
export function resistanceLevelToShaftDeg(level: number, zeroRaw = 0): number {
  const lvl = clamp(Math.round(level), 1, 12)
  const zeroDeg = (((zeroRaw % 4096) + 4096) % 4096) * (360 / 4096)
  return (zeroDeg + (lvl - 1) * 30 + 15) % 360
}

/**
 * Maps calibrated 12-bit AS5600 raw reading (0..4095) with zero offset to
 * discrete calibrated resistance level (1..12).
 * Properly handles 4095 -> 0 wraparound.
 */
export function raw12BitToResistanceLevel(raw: number, zeroRaw = 0): {
  calibratedAngleDeg: number
  level: number
} {
  const r = ((Math.round(raw) % 4096) + 4096) % 4096
  const z = ((Math.round(zeroRaw) % 4096) + 4096) % 4096
  const wrappedCounts = (r - z + 4096) % 4096
  const calibratedAngleDeg = round1((wrappedCounts / 4096) * 360)
  const level = clamp(Math.floor(calibratedAngleDeg / 30) + 1, 1, 12)
  return { calibratedAngleDeg, level }
}

/**
 * Encodes an 18-byte GENU v1 little-endian binary telemetry frame matching
 * `GENU-Flex/firmware/genu_esp32_c3/genu_protocol.h` (`genuEncodeFrame`).
 */
export function encodeGenuBleV1Frame(params: {
  sequence: number
  uptimeMs: number
  angleDeg: number | null
  reps: number
  resistanceLevel: number | null
  direction: 'extension' | 'flexion' | 'stationary'
  batteryPercent: number
  simulated: boolean
}): Uint8Array {
  const out = new Uint8Array(18)
  const view = new DataView(out.buffer)
  out[0] = 0x47 // Magic 'G'
  out[1] = 1 // Protocol version 1
  view.setUint16(2, params.sequence & 0xffff, true)
  view.setUint32(4, Math.max(0, Math.round(params.uptimeMs)) >>> 0, true)

  let flags = 0
  if (params.angleDeg !== null && Number.isFinite(params.angleDeg) && params.angleDeg >= -10 && params.angleDeg <= 180) {
    view.setInt16(8, Math.round(params.angleDeg * 100), true)
    flags |= 1 // bit 0: angle valid
  }
  // bit 1 (torque valid) stays 0 — dual-IMU + AS5600 has no load cell
  view.setUint16(12, clamp(Math.round(params.reps), 0, 65535), true)
  flags |= 4 // bit 2: reps valid

  if (params.resistanceLevel !== null && params.resistanceLevel >= 1 && params.resistanceLevel <= 12) {
    out[14] = Math.round(params.resistanceLevel)
    flags |= 16 // bit 4: resistance level valid
  }
  out[15] = params.direction === 'flexion' ? 1 : 0
  out[16] = clamp(Math.round(params.batteryPercent), 0, 100)
  flags |= 8 // bit 3: battery valid

  if (params.simulated) {
    flags |= 128 // bit 7: simulated frame
  }
  out[17] = flags
  return out
}

export function formatBytesHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ')
}

/** Computes effective parallel I2C pull-up resistance across installed modules */
export function computeI2cPullupOhms(faults: GenuFlexFaultConfig): { ohms: number; warning: boolean } {
  // Typical breakout board on-board pull-ups:
  // GY-521 MPU6050: ~4.7k or 10k; AS5600: 10k; OLED SSD1306: 10k.
  // Model 4 parallel 10k pull-ups (one per present module) + optional external 4.7k
  const presentModules =
    (!faults.thighImuDisconnected ? 1 : 0) +
    (!faults.shinImuDisconnected ? 1 : 0) +
    (!faults.as5600Disconnected ? 1 : 0) +
    (!faults.oledDisconnected ? 1 : 0)
  if (presentModules === 0) return { ohms: Infinity, warning: true }
  let invR = presentModules * (1 / 10000)
  if (faults.redundantExternalPullups) {
    invR += 1 / 4700
  }
  const ohms = Math.round(1 / invR)
  // Warn if parallel pull-up drops below 1.8 kOhm (excessive sink current >1.8 mA on 3.3V I2C)
  return { ohms, warning: ohms < 1800 }
}

/** Computes 18650 battery percentage from cell voltage (3.0V..4.2V) */
export function batteryVoltsToPercent(volts: number): number {
  return Math.round(clamp(((volts - 3.0) / 1.2) * 100, 0, 100))
}

/**
 * Computes optional GPIO0 voltage divider reading (100 kOhm / 100 kOhm):
 * V_adc = V_bat / 2, safely within ESP32-C3 12-bit ADC1 range (0..3.3V -> 0..4095).
 */
export function computeBatteryDividerAdc(batteryVolts: number, powerOn: boolean): {
  dividerVolts: number
  adcRaw: number
} {
  if (!powerOn) return { dividerVolts: 0, adcRaw: 0 }
  const dividerVolts = round2(batteryVolts * 0.5)
  const adcRaw = Math.round(clamp((dividerVolts / 3.3) * 4095, 0, 4095))
  return { dividerVolts, adcRaw }
}

function buildI2cScan(faults: GenuFlexFaultConfig, powerOn: boolean): {
  scan: GenuFlexI2cScanEntry[]
  healthy: boolean
  errorMessage: string | null
} {
  if (!powerOn) {
    return {
      scan: [
        { address: 0x68, hex: '0x68', deviceName: 'MPU6050 Thigh (AD0=GND)', status: 'missing' },
        { address: 0x69, hex: '0x69', deviceName: 'MPU6050 Shin (AD0=3V3)', status: 'missing' },
        { address: 0x36, hex: '0x36', deviceName: 'AS5600 Rotary', status: 'missing' },
        { address: 0x3c, hex: '0x3C', deviceName: 'OLED SSD1306', status: 'missing' },
      ],
      healthy: false,
      errorMessage: null,
    }
  }

  const thighStatus: GenuFlexI2cScanEntry['status'] = faults.thighImuDisconnected
    ? 'missing'
    : faults.ad0AddressConflict && !faults.shinImuDisconnected
      ? 'conflict'
      : 'ok'

  const shinStatus: GenuFlexI2cScanEntry['status'] = faults.shinImuDisconnected
    ? 'missing'
    : faults.ad0AddressConflict
      ? 'conflict'
      : 'ok'

  const asStatus: GenuFlexI2cScanEntry['status'] = faults.as5600Disconnected ? 'missing' : 'ok'
  const oledStatus: GenuFlexI2cScanEntry['status'] = faults.oledDisconnected ? 'missing' : 'ok'

  const scan: GenuFlexI2cScanEntry[] = [
    { address: 0x68, hex: '0x68', deviceName: 'MPU6050 Thigh (AD0=GND)', status: thighStatus },
    {
      address: faults.ad0AddressConflict ? 0x68 : 0x69,
      hex: faults.ad0AddressConflict ? '0x68!' : '0x69',
      deviceName: faults.ad0AddressConflict ? 'MPU6050 Shin (AD0=GND CONFLICT)' : 'MPU6050 Shin (AD0=3V3)',
      status: shinStatus,
    },
    { address: 0x36, hex: '0x36', deviceName: 'AS5600 Rotary', status: asStatus },
    { address: 0x3c, hex: '0x3C', deviceName: 'OLED SSD1306', status: oledStatus },
  ]

  let errorMessage: string | null = null
  if (faults.ad0AddressConflict && !faults.thighImuDisconnected && !faults.shinImuDisconnected) {
    errorMessage = 'I2C COLLISION 0x68: Tie Shin MPU6050 AD0 -> 3.3V (0x69)'
  } else if (faults.thighImuDisconnected) {
    errorMessage = 'I2C NACK 0x68: Thigh MPU6050 missing'
  } else if (faults.shinImuDisconnected) {
    errorMessage = 'I2C NACK 0x69: Shin MPU6050 missing'
  } else if (faults.as5600Disconnected) {
    errorMessage = 'I2C NACK 0x36: AS5600 rotary sensor missing'
  } else if (faults.magnetFault !== 'ok') {
    errorMessage = `AS5600 MAGNET ${faults.magnetFault.toUpperCase()}: Check diametric magnet alignment`
  } else if (faults.oledDisconnected) {
    errorMessage = 'I2C NACK 0x3C: OLED SSD1306 disconnected'
  }

  // Core sensing fails if either IMU or AS5600/magnet has a fault
  const coreHealthy =
    thighStatus === 'ok' &&
    shinStatus === 'ok' &&
    asStatus === 'ok' &&
    faults.magnetFault === 'ok'

  return { scan, healthy: coreHealthy && oledStatus === 'ok', errorMessage }
}

function buildOledFrame(state: {
  powerOn: boolean
  oledDisconnected: boolean
  deviceState: GenuFlexDeviceState
  i2cErrorMessage: string | null
  estimatedAngleDeg: number
  repCount: number
  targetReps: number
  resistanceLevel: number | null
  batteryPercent: number
  iot: GenuFlexIoTState
}): GenuFlexOledFrame {
  const present = !state.oledDisconnected
  if (!state.powerOn || !present) {
    return {
      powered: false,
      present,
      header: '',
      lines: ['', '', '', '', ''],
      statusBadge: 'OFF',
    }
  }

  const netBadge =
    state.iot.scenario === 'offline'
      ? 'OFFLN'
      : state.iot.connectionDropped
        ? 'RETRY'
        : state.iot.blePaired
          ? 'BLE+W'
          : state.iot.wifiConnected
            ? 'WIFI'
            : 'AP'

  if (state.deviceState === 'calibrating') {
    return {
      powered: true,
      present: true,
      header: `GENU-FLEX  ${netBadge}`,
      lines: [
        'GENU-FLEX',
        'CALIBRATING...',
        'HOLD KNEE 0 DEG',
        'ZEROING IMU+AS',
        `BAT: ${String(state.batteryPercent).padStart(2, '0')}%`,
      ],
      statusBadge: 'CAL',
    }
  }

  if (state.deviceState === 'sensor_error') {
    const shortErr = (state.i2cErrorMessage ?? 'I2C BUS ERROR').slice(0, 18).toUpperCase()
    return {
      powered: true,
      present: true,
      header: `GENU-FLEX   ERR`,
      lines: [
        'GENU-FLEX [ERR]',
        shortErr,
        `REP: ${String(state.repCount).padStart(2, '0')}/${String(state.targetReps).padStart(2, '0')}`,
        `LEVEL: ${state.resistanceLevel !== null ? String(state.resistanceLevel).padStart(2, '0') : '--'}`,
        `BAT: ${String(state.batteryPercent).padStart(2, '0')}%`,
      ],
      statusBadge: 'ERR',
    }
  }

  const angleInt = Math.round(clamp(state.estimatedAngleDeg, -10, 180))
  const repStr = `${String(state.repCount).padStart(2, '0')}/${String(state.targetReps).padStart(2, '0')}`
  const lvlStr = state.resistanceLevel !== null ? String(state.resistanceLevel).padStart(2, '0') : '--'
  const batStr = `${String(state.batteryPercent).padStart(2, '0')}%`

  return {
    powered: true,
    present: true,
    header: `GENU-FLEX  ${netBadge}`,
    lines: [
      'GENU-FLEX',
      `ANGLE: ${angleInt} DEG`,
      `REP: ${repStr}`,
      `LEVEL: ${lvlStr}`,
      `BAT: ${batStr}`,
    ],
    statusBadge: state.deviceState === 'running' ? 'RUN' : netBadge,
  }
}

function resolveStatusLed(
  deviceState: GenuFlexDeviceState,
  simTimeMs: number,
): { on: boolean; color: string; pattern: GenuFlexSimState['statusLedPattern'] } {
  switch (deviceState) {
    case 'off':
      return { on: false, color: '#475569', pattern: 'off' }
    case 'booting':
      return { on: Math.floor(simTimeMs / 150) % 2 === 0, color: '#38bdf8', pattern: 'fast_blink' }
    case 'calibrating':
      return { on: Math.floor(simTimeMs / 120) % 2 === 0, color: '#f59e0b', pattern: 'fast_blink' }
    case 'sensor_error': {
      // Distinct triple-blink error pattern on GPIO6
      const slot = Math.floor(simTimeMs / 160) % 8
      return { on: slot === 0 || slot === 2 || slot === 4, color: '#ef4444', pattern: 'error_sos' }
    }
    case 'running':
      return { on: Math.floor(simTimeMs / 500) % 2 === 0, color: '#22c55e', pattern: 'pulse' }
    case 'connected_idle':
      return { on: true, color: '#22c55e', pattern: 'solid' }
    case 'disconnected_idle':
      return { on: Math.floor(simTimeMs / 1100) % 2 === 0, color: '#3b82f6', pattern: 'slow_blink' }
  }
}

function resolveDeviceState(params: {
  powerOn: boolean
  calibratingRemainingMs: number
  i2cErrorMessage: string | null
  oledDisconnected: boolean
  exerciseRunning: boolean
  exercisePaused: boolean
  iot: GenuFlexIoTState
}): GenuFlexDeviceState {
  if (!params.powerOn) return 'off'
  if (params.calibratingRemainingMs > 0) return 'calibrating'
  if (params.i2cErrorMessage) return 'sensor_error'
  if (params.exerciseRunning && !params.exercisePaused) return 'running'
  const connected =
    params.iot.scenario !== 'offline' && !params.iot.connectionDropped && (params.iot.wifiConnected || params.iot.blePaired)
  return connected ? 'connected_idle' : 'disconnected_idle'
}

export function createInitialGenuFlexState(
  configOverrides: Partial<GenuFlexConfig> = {},
  faultOverrides: Partial<GenuFlexFaultConfig> = {},
): GenuFlexSimState {
  const config: GenuFlexConfig = { ...GENUFLEX_DEFAULT_CONFIG, ...configOverrides }
  const faults: GenuFlexFaultConfig = { ...GENUFLEX_DEFAULT_FAULTS, ...faultOverrides }
  const initialAngle = 35
  const initialLevel = 4
  const initialVolts = 3.98
  const batPct = batteryVoltsToPercent(initialVolts)
  const divider = computeBatteryDividerAdc(initialVolts, true)
  const pullup = computeI2cPullupOhms(faults)
  const shaftDeg = resistanceLevelToShaftDeg(initialLevel, config.as5600ZeroRaw)
  const asRaw = Math.round((shaftDeg / 360) * 4096) % 4096

  const thighPitch = config.thighPostureDeg
  const shinPitch = thighPitch + initialAngle
  const thighRad = (thighPitch * Math.PI) / 180
  const shinRad = (shinPitch * Math.PI) / 180

  const iot: GenuFlexIoTState = {
    scenario: 'home_wifi',
    wifiConnected: true,
    wifiSsid: 'HomeWiFi-2.4G',
    wifiRssiDbm: -56,
    bleEnabled: false,
    blePaired: false,
    bleDeviceName: 'GENU-FLEX-C3',
    connectionDropped: false,
    localBuffer: [],
    syncedCount: 0,
    overflowDroppedCount: 0,
    lastSyncMs: null,
    lastBatchSize: 0,
    lastPacket: null,
    lastBleFrameHex: formatBytesHex(
      encodeGenuBleV1Frame({
        sequence: 0,
        uptimeMs: 0,
        angleDeg: initialAngle,
        reps: 0,
        resistanceLevel: initialLevel,
        direction: 'stationary',
        batteryPercent: batPct,
        simulated: true,
      }),
    ),
    statusLabel: 'Home Wi-Fi connected (simulated)',
  }

  const scanInfo = buildI2cScan(faults, true)
  const deviceState = resolveDeviceState({
    powerOn: true,
    calibratingRemainingMs: 0,
    i2cErrorMessage: scanInfo.errorMessage,
    oledDisconnected: faults.oledDisconnected,
    exerciseRunning: false,
    exercisePaused: false,
    iot,
  })
  const led = resolveStatusLed(deviceState, 0)
  const oled = buildOledFrame({
    powerOn: true,
    oledDisconnected: faults.oledDisconnected,
    deviceState,
    i2cErrorMessage: scanInfo.errorMessage,
    estimatedAngleDeg: initialAngle,
    repCount: 0,
    targetReps: config.targetReps,
    resistanceLevel: initialLevel,
    batteryPercent: batPct,
    iot,
  })

  return {
    config,
    faults,
    powerOn: true,
    usbCharging: false,
    chargePowerConflict: false,
    regulator3v3Volts: 3.3,
    estimatedCurrentMa: 118,
    vbatAdcRaw: divider.adcRaw,
    vbatDividerVolts: divider.dividerVolts,
    batteryPercent: batPct,
    effectiveI2cPullupOhms: pullup.ohms,
    i2cPullupWarning: pullup.warning,

    targetKneeAngleDeg: initialAngle,
    targetResistanceLevel: initialLevel,
    autoDemoActive: false,
    exerciseRunning: false,
    exercisePaused: false,
    calibButtonPressed: false,
    calibHoldMs: 0,

    calibrated: true,
    calibrationCount: 0,
    calibratingRemainingMs: 0,
    zeroAngleOffsetDeg: 0,
    baselineThighPitchDeg: config.thighMountOffsetDeg,
    baselineShinPitchDeg: config.shinMountOffsetDeg,

    groundTruth: {
      kneeAngleDeg: initialAngle,
      angularVelocityDegS: 0,
      angularAccelDegS2: 0,
      thighPitchDeg: thighPitch,
      shinPitchDeg: shinPitch,
      resistanceLevel: initialLevel,
      magnetShaftDeg: shaftDeg,
      batteryVolts: initialVolts,
    },
    mpuThigh: {
      id: 'thigh',
      address: GENUFLEX_I2C_ADDR.MPU_THIGH,
      ad0High: false,
      present: !faults.thighImuDisconnected,
      conflict: false,
      accelG: [round2(Math.sin(thighRad)), 0, round2(Math.cos(thighRad))],
      gyroDegS: [0, 0, 0],
      accelPitchDeg: thighPitch,
      filteredPitchDeg: thighPitch,
    },
    mpuShin: {
      id: 'shin',
      address: GENUFLEX_I2C_ADDR.MPU_SHIN,
      ad0High: !faults.ad0AddressConflict,
      present: !faults.shinImuDisconnected,
      conflict: false,
      accelG: [round2(Math.sin(shinRad)), 0, round2(Math.cos(shinRad))],
      gyroDegS: [0, 0, 0],
      accelPitchDeg: shinPitch,
      filteredPitchDeg: shinPitch,
    },
    as5600: {
      address: GENUFLEX_I2C_ADDR.AS5600,
      present: !faults.as5600Disconnected,
      statusByte: 0x20,
      magnetStatus: faults.magnetFault,
      valid: !faults.as5600Disconnected && faults.magnetFault === 'ok',
      raw12Bit: asRaw,
      rotaryAngleDeg: round1(shaftDeg),
      resistanceLevel: initialLevel,
    },
    i2cScan: scanInfo.scan,
    i2cHealthy: scanInfo.healthy,
    i2cErrorMessage: scanInfo.errorMessage,

    estimatedAngleDeg: initialAngle,
    rawAccelRelativeAngleDeg: initialAngle,
    estimatedVelocityDegS: 0,
    estimatedAccelDegS2: 0,
    minAngleDeg: initialAngle,
    maxAngleDeg: initialAngle,
    romDeg: 0,
    repCount: 0,
    repPhase: 'idle',
    repCycleStartMs: 0,
    repCurrentMinDeg: initialAngle,
    repCurrentMaxDeg: initialAngle,
    repHistory: [],
    movementDirection: 'stationary',

    simTimeMs: 0,
    sessionId: 'gf-sim-001',
    sessionDurationMs: 0,
    sampleAccumulatorMs: 0,
    lastSampledGtThighPitchDeg: thighPitch,
    lastSampledGtShinPitchDeg: shinPitch,
    telemetryAccumulatorMs: 0,
    telemetrySequence: 0,
    bootId: 'boot-2222-4222-8222-genuflex',
    prngState: 0x51a7c3d1,

    deviceState,
    statusLedOn: led.on,
    statusLedColor: led.color,
    statusLedPattern: led.pattern,
    oled,

    iot,
    history: [
      {
        timeSec: 0,
        groundTruthAngleDeg: initialAngle,
        estimatedAngleDeg: initialAngle,
        angularVelocityDegS: 0,
        angularAccelDegS2: 0,
      },
    ],
  }
}

/**
 * Calibrates baseline sensor mounting orientation & neutral knee zero reference.
 * Captures the current physical orientation error so subsequent flexion readings
 * start cleanly at 0° in full extension (or corrects mounting offset cleanly).
 */
export function calibrateGenuFlexBaseline(
  state: GenuFlexSimState,
  referenceKneeAngleDeg = 0,
): GenuFlexSimState {
  if (!state.powerOn) return state
  const rawRelative = shortestAngleDeltaDeg(
    state.mpuShin.filteredPitchDeg,
    state.mpuThigh.filteredPitchDeg,
  )
  const zeroAngleOffsetDeg = round2(rawRelative - referenceKneeAngleDeg)
  const nextCount = state.calibrationCount + 1
  const calibratedAngle = round1(clamp(rawRelative - zeroAngleOffsetDeg, -10, 180))

  const nextState: GenuFlexSimState = {
    ...state,
    calibrated: true,
    calibrationCount: nextCount,
    calibratingRemainingMs: 900,
    zeroAngleOffsetDeg,
    baselineThighPitchDeg: state.config.thighMountOffsetDeg,
    baselineShinPitchDeg: state.config.shinMountOffsetDeg,
    estimatedAngleDeg: calibratedAngle,
    minAngleDeg: calibratedAngle,
    maxAngleDeg: calibratedAngle,
    romDeg: 0,
    repPhase: 'idle',
    repCurrentMinDeg: calibratedAngle,
    repCurrentMaxDeg: calibratedAngle,
    deviceState: 'calibrating',
  }
  const led = resolveStatusLed('calibrating', nextState.simTimeMs)
  nextState.statusLedOn = led.on
  nextState.statusLedColor = led.color
  nextState.statusLedPattern = led.pattern
  nextState.oled = buildOledFrame({
    powerOn: nextState.powerOn,
    oledDisconnected: nextState.faults.oledDisconnected,
    deviceState: 'calibrating',
    i2cErrorMessage: nextState.i2cErrorMessage,
    estimatedAngleDeg: calibratedAngle,
    repCount: nextState.repCount,
    targetReps: nextState.config.targetReps,
    resistanceLevel: nextState.as5600.resistanceLevel,
    batteryPercent: nextState.batteryPercent,
    iot: nextState.iot,
  })
  return nextState
}

/** Switches IoT operating scenario (Home Wi-Fi, Client Wi-Fi, or Offline) */
export function setGenuFlexIoTScenario(
  state: GenuFlexSimState,
  scenario: GenuFlexIoTScenario,
): GenuFlexSimState {
  const nextIot: GenuFlexIoTState = {
    ...state.iot,
    scenario,
    connectionDropped: false,
    wifiConnected: scenario !== 'offline',
    wifiSsid:
      scenario === 'home_wifi'
        ? 'HomeWiFi-2.4G'
        : scenario === 'client_wifi'
          ? 'Clinic-Rehab-2.4G'
          : 'Offline (Wi-Fi OFF)',
    wifiRssiDbm: scenario === 'home_wifi' ? -56 : scenario === 'client_wifi' ? -64 : -100,
    bleEnabled: scenario === 'client_wifi' ? state.iot.bleEnabled : state.iot.bleEnabled,
    statusLabel:
      scenario === 'home_wifi'
        ? 'Home Wi-Fi connected (simulated)'
        : scenario === 'client_wifi'
          ? 'Client Wi-Fi provisioned via GENU-SETUP AP'
          : 'Offline mode · storing locally in RAM queue',
  }

  // Re-evaluate sync immediately if coming back online with buffered records
  let syncedCount = nextIot.syncedCount
  let lastBatchSize = nextIot.lastBatchSize
  let lastSyncMs = nextIot.lastSyncMs
  let localBuffer = nextIot.localBuffer
  if (scenario !== 'offline' && !nextIot.connectionDropped && localBuffer.length > 0 && state.powerOn) {
    const flushBatch = Math.min(5, localBuffer.length)
    syncedCount += flushBatch
    lastBatchSize = flushBatch
    lastSyncMs = state.simTimeMs
    localBuffer = localBuffer.slice(flushBatch)
  }

  const updatedIot: GenuFlexIoTState = {
    ...nextIot,
    localBuffer,
    syncedCount,
    lastBatchSize,
    lastSyncMs,
  }

  return stepGenuFlexSimulation({ ...state, iot: updatedIot }, 0)
}

/** Flush all buffered offline samples immediately when online */
export function syncGenuFlexLocalBuffer(state: GenuFlexSimState): GenuFlexSimState {
  if (!state.powerOn || state.iot.scenario === 'offline' || state.iot.connectionDropped) {
    return state
  }
  const count = state.iot.localBuffer.length
  if (count === 0) return state
  const nextIot: GenuFlexIoTState = {
    ...state.iot,
    localBuffer: [],
    syncedCount: state.iot.syncedCount + count,
    lastBatchSize: count,
    lastSyncMs: state.simTimeMs,
    statusLabel: `Synced ${count} buffered readings (simulated)`,
  }
  return stepGenuFlexSimulation({ ...state, iot: nextIot }, 0)
}

/**
 * Steps the complete GENU-Flex physical, sensor, DSP, state-machine, OLED & IoT simulation.
 * Fully deterministic given (state, dtMs).
 */
export function stepGenuFlexSimulation(state: GenuFlexSimState, rawDtMs: number): GenuFlexSimState {
  const dtMs = clamp(rawDtMs, 0, 250)
  const dtSec = dtMs / 1000
  const simTimeMs = state.simTimeMs + dtMs
  const cfg = state.config
  const faults = state.faults
  let prng = state.prngState

  // 1. Power & Battery physics
  const chargePowerConflict = state.powerOn && state.usbCharging
  let batteryVolts = state.groundTruth.batteryVolts
  const wifiDrawMa = state.powerOn && state.iot.scenario !== 'offline' && !state.iot.connectionDropped ? 65 : 0
  const bleDrawMa = state.powerOn && state.iot.bleEnabled ? 22 : 0
  const oledDrawMa = state.powerOn && !faults.oledDisconnected ? 18 : 0
  const baseDrawMa = state.powerOn ? 38 : 0
  const estimatedCurrentMa = baseDrawMa + wifiDrawMa + bleDrawMa + oledDrawMa

  if (state.usbCharging) {
    batteryVolts = clamp(batteryVolts + 0.008 * dtSec, 3.0, 4.2)
  } else if (state.powerOn) {
    // Gentle visible battery discharge for educational feedback (~0.0004 V/s at ~140 mA)
    batteryVolts = clamp(batteryVolts - (estimatedCurrentMa / 350000) * dtSec, 3.0, 4.2)
  }

  const batteryPercent = batteryVoltsToPercent(batteryVolts)
  const regulator3v3Volts = state.powerOn && batteryVolts > 3.02 ? 3.3 : 0
  const divider = computeBatteryDividerAdc(batteryVolts, state.powerOn)
  const pullup = computeI2cPullupOhms(faults)

  // 2. Ground Truth Kinematics (strictly separate from sensor estimates!)
  let targetKnee = clamp(state.targetKneeAngleDeg, 0, 135)
  if (state.autoDemoActive && (!state.exercisePaused || !state.exerciseRunning)) {
    const minA = clamp(cfg.demoMinAngleDeg, 0, 60)
    const maxA = clamp(cfg.demoMaxAngleDeg, minA + 20, 135)
    const mid = (minA + maxA) * 0.5
    const amp = (maxA - minA) * 0.5
    // Smooth periodic knee flexion-extension cycle (~3.6 s period at 1.0x speed)
    const omega = (2 * Math.PI * clamp(cfg.exerciseSpeed, 0.3, 2.5)) / 3.6
    targetKnee = mid - amp * Math.cos(omega * (simTimeMs / 1000))
  }

  // Smooth first-order mechanical approach to target angle so velocity & acceleration are realistic
  const prevGtAngle = state.groundTruth.kneeAngleDeg
  const prevGtVel = state.groundTruth.angularVelocityDegS
  const alphaMove = dtSec > 0 ? 1 - Math.exp(-12 * dtSec) : 1
  const nextGtAngle = dtSec > 0 ? prevGtAngle + (targetKnee - prevGtAngle) * alphaMove : targetKnee
  const nextGtVel = dtSec > 0 ? (nextGtAngle - prevGtAngle) / dtSec : prevGtVel
  const nextGtAccel = dtSec > 0 ? (nextGtVel - prevGtVel) / dtSec : state.groundTruth.angularAccelDegS2

  const gtThighPitch = cfg.thighPostureDeg
  const gtShinPitch = gtThighPitch + nextGtAngle
  const gtResLevel = clamp(Math.round(state.targetResistanceLevel), 1, 12)
  const gtShaftDeg = resistanceLevelToShaftDeg(gtResLevel, cfg.as5600ZeroRaw)

  const groundTruth: GenuFlexGroundTruth = {
    kneeAngleDeg: round2(nextGtAngle),
    angularVelocityDegS: round1(nextGtVel),
    angularAccelDegS2: round1(nextGtAccel),
    thighPitchDeg: round2(gtThighPitch),
    shinPitchDeg: round2(gtShinPitch),
    resistanceLevel: gtResLevel,
    magnetShaftDeg: round2(gtShaftDeg),
    batteryVolts: round2(batteryVolts),
  }

  // 3. I2C Bus Scan & Fault Evaluation
  const scanInfo = buildI2cScan(faults, state.powerOn)

  // Handle Power OFF cleanly — all rails 0V, OLED dark, sensors inactive
  if (!state.powerOn) {
    const offIot: GenuFlexIoTState = {
      ...state.iot,
      wifiConnected: false,
      blePaired: false,
      statusLabel: 'Device powered OFF (0 V)',
    }
    const offOled = buildOledFrame({
      powerOn: false,
      oledDisconnected: faults.oledDisconnected,
      deviceState: 'off',
      i2cErrorMessage: null,
      estimatedAngleDeg: 0,
      repCount: state.repCount,
      targetReps: cfg.targetReps,
      resistanceLevel: null,
      batteryPercent,
      iot: offIot,
    })
    return {
      ...state,
      simTimeMs,
      chargePowerConflict,
      regulator3v3Volts: 0,
      estimatedCurrentMa: 0,
      vbatAdcRaw: 0,
      vbatDividerVolts: 0,
      batteryPercent,
      effectiveI2cPullupOhms: pullup.ohms,
      i2cPullupWarning: pullup.warning,
      groundTruth,
      lastSampledGtThighPitchDeg: gtThighPitch,
      lastSampledGtShinPitchDeg: gtShinPitch,
      sampleAccumulatorMs: 0,
      i2cScan: scanInfo.scan,
      i2cHealthy: false,
      i2cErrorMessage: null,
      deviceState: 'off',
      statusLedOn: false,
      statusLedColor: '#475569',
      statusLedPattern: 'off',
      oled: offOled,
      iot: offIot,
      prngState: prng,
    }
  }

  // 4. Calibration countdown & button hold debounce
  const calibratingRemainingMs = Math.max(0, state.calibratingRemainingMs - dtMs)
  const calibHoldMs = state.calibButtonPressed ? state.calibHoldMs + dtMs : 0
  let triggeredCalib = false
  if (state.calibButtonPressed && calibHoldMs >= 50 && state.calibHoldMs < 50) {
    triggeredCalib = true
  }

  // 5. Sensor Sampling (respects configurable sampling frequency, e.g. 20 Hz = 50 ms)
  const samplePeriodMs = 1000 / clamp(cfg.sampleRateHz, 5, 200)
  let sampleAcc = state.sampleAccumulatorMs + dtMs
  const shouldSample = dtMs === 0 || sampleAcc >= samplePeriodMs
  const sampleDtSec = dtMs === 0 ? 0 : Math.max(0.005, sampleAcc / 1000)
  let lastSampledGtThighPitchDeg = state.lastSampledGtThighPitchDeg
  let lastSampledGtShinPitchDeg = state.lastSampledGtShinPitchDeg
  if (shouldSample && dtMs > 0) {
    sampleAcc = 0
  }

  let mpuThigh = state.mpuThigh
  let mpuShin = state.mpuShin
  let as5600 = state.as5600
  let estimatedAngleDeg = state.estimatedAngleDeg
  let rawAccelRelativeAngleDeg = state.rawAccelRelativeAngleDeg
  let estimatedVelocityDegS = state.estimatedVelocityDegS
  let estimatedAccelDegS2 = state.estimatedAccelDegS2
  let minAngleDeg = state.minAngleDeg
  let maxAngleDeg = state.maxAngleDeg
  let romDeg = state.romDeg
  let repCount = state.repCount
  let repPhase = state.repPhase
  let repCycleStartMs = state.repCycleStartMs
  let repCurrentMinDeg = state.repCurrentMinDeg
  let repCurrentMaxDeg = state.repCurrentMaxDeg
  let repHistory = state.repHistory
  let movementDirection = state.movementDirection
  let history = state.history

  const noiseScale = clamp(cfg.noisePercent, 0, 100) / 100

  if (shouldSample) {
    // 5a. Simulate MPU6050 #1 (Thigh, 0x68) & MPU6050 #2 (Shin, 0x69)
    const n1 = nextDeterministicNoise(prng)
    prng = n1.nextSeed
    const n2 = nextDeterministicNoise(prng)
    prng = n2.nextSeed
    const n3 = nextDeterministicNoise(prng)
    prng = n3.nextSeed
    const n4 = nextDeterministicNoise(prng)
    prng = n4.nextSeed
    const n5 = nextDeterministicNoise(prng)
    prng = n5.nextSeed

    const accelNoiseG = noiseScale * 0.085
    const gyroNoiseDegS = noiseScale * 4.5
    const alpha = clamp(cfg.filterAlpha, 0.5, 0.995)

    // True window-averaged angular velocity across [t_prev_sample, t_now] avoids
    // frame-rate-dependent gyro overshoot/undershoot on fast slider or drag inputs.
    const windowThighVelDegS =
      sampleDtSec > 0 ? shortestAngleDeltaDeg(gtThighPitch, lastSampledGtThighPitchDeg) / sampleDtSec : 0
    const windowShinVelDegS =
      sampleDtSec > 0 ? shortestAngleDeltaDeg(gtShinPitch, lastSampledGtShinPitchDeg) / sampleDtSec : 0

    const thighConflict = faults.ad0AddressConflict && !faults.thighImuDisconnected && !faults.shinImuDisconnected
    const shinConflict = faults.ad0AddressConflict && !faults.shinImuDisconnected

    // Thigh MPU6050 (0x68) with mounting offset compensation
    const thighMountedDeg = gtThighPitch + cfg.thighMountOffsetDeg
    const thighRad = (thighMountedDeg * Math.PI) / 180
    const tAx = Math.sin(thighRad) + n1.value * accelNoiseG
    const tAy = n2.value * accelNoiseG * 0.4
    const tAz = Math.cos(thighRad) + n3.value * accelNoiseG
    const tGx = n4.value * gyroNoiseDegS * 0.25
    const tGy = windowThighVelDegS + n1.value * gyroNoiseDegS
    const tGz = n5.value * gyroNoiseDegS * 0.25

    const thighAccelPitchRaw = (Math.atan2(tAx, tAz) * 180) / Math.PI
    // Compensate known mounting offset
    const thighAccelPitchComp = normalizeAngle180(thighAccelPitchRaw - cfg.thighMountOffsetDeg)
    const thighGyroPred = normalizeAngle180(state.mpuThigh.filteredPitchDeg + tGy * sampleDtSec)
    const thighDelta = shortestAngleDeltaDeg(thighAccelPitchComp, thighGyroPred)
    const thighFiltered =
      !faults.thighImuDisconnected && !thighConflict
        ? sampleDtSec > 0
          ? normalizeAngle180(thighGyroPred + (1 - alpha) * thighDelta)
          : state.mpuThigh.filteredPitchDeg
        : state.mpuThigh.filteredPitchDeg

    mpuThigh = {
      id: 'thigh',
      address: GENUFLEX_I2C_ADDR.MPU_THIGH,
      ad0High: false,
      present: !faults.thighImuDisconnected,
      conflict: thighConflict,
      accelG: [round2(tAx), round2(tAy), round2(tAz)],
      gyroDegS: [round1(tGx), round1(tGy), round1(tGz)],
      accelPitchDeg: round2(thighAccelPitchComp),
      filteredPitchDeg: round2(thighFiltered),
    }

    // Shin MPU6050 (0x69) with mounting orientation & axis sign compensation
    const shinMountedDeg = cfg.shinAxisSign * gtShinPitch + cfg.shinMountOffsetDeg
    const shinRad = (shinMountedDeg * Math.PI) / 180
    const sAx = Math.sin(shinRad) + n2.value * accelNoiseG
    const sAy = n3.value * accelNoiseG * 0.4
    const sAz = Math.cos(shinRad) + n4.value * accelNoiseG
    const sGx = n5.value * gyroNoiseDegS * 0.25
    const sGy = cfg.shinAxisSign * windowShinVelDegS + n3.value * gyroNoiseDegS
    const sGz = n1.value * gyroNoiseDegS * 0.25

    const shinAccelPitchRaw = (Math.atan2(sAx, sAz) * 180) / Math.PI
    // Remove mounting offset and restore anatomical sign
    const shinAccelPitchComp = normalizeAngle180(
      cfg.shinAxisSign * normalizeAngle180(shinAccelPitchRaw - cfg.shinMountOffsetDeg),
    )
    const shinGyroRateComp = cfg.shinAxisSign * sGy
    const shinGyroPred = normalizeAngle180(state.mpuShin.filteredPitchDeg + shinGyroRateComp * sampleDtSec)
    const shinDelta = shortestAngleDeltaDeg(shinAccelPitchComp, shinGyroPred)
    const shinFiltered =
      !faults.shinImuDisconnected && !shinConflict
        ? sampleDtSec > 0
          ? normalizeAngle180(shinGyroPred + (1 - alpha) * shinDelta)
          : state.mpuShin.filteredPitchDeg
        : state.mpuShin.filteredPitchDeg

    mpuShin = {
      id: 'shin',
      address: faults.ad0AddressConflict ? GENUFLEX_I2C_ADDR.MPU_THIGH : GENUFLEX_I2C_ADDR.MPU_SHIN,
      ad0High: !faults.ad0AddressConflict,
      present: !faults.shinImuDisconnected,
      conflict: shinConflict,
      accelG: [round2(sAx), round2(sAy), round2(sAz)],
      gyroDegS: [round1(sGx), round1(sGy), round1(sGz)],
      accelPitchDeg: round2(shinAccelPitchComp),
      filteredPitchDeg: round2(shinFiltered),
    }

    // 5b. Relative Knee Flexion Angle + Complementary Filter
    const imusValid =
      mpuThigh.present && !mpuThigh.conflict && mpuShin.present && !mpuShin.conflict

    if (imusValid && sampleDtSec > 0) {
      const accelRel = shortestAngleDeltaDeg(shinAccelPitchComp, thighAccelPitchComp) - state.zeroAngleOffsetDeg
      rawAccelRelativeAngleDeg = round1(clamp(accelRel, -10, 180))

      const relGyroVel = shinGyroRateComp - tGy
      const predRel = state.estimatedAngleDeg + relGyroVel * sampleDtSec
      const corrDelta = shortestAngleDeltaDeg(accelRel, predRel)
      const fusedRel = clamp(predRel + (1 - alpha) * corrDelta, -10, 180)

      const prevEstAngle = state.estimatedAngleDeg
      const prevEstVel = state.estimatedVelocityDegS
      const instVel = (fusedRel - prevEstAngle) / sampleDtSec
      // Low-pass filter velocity & acceleration lightly to suppress numerical differentiation spikes
      const smoothedVel = prevEstVel * 0.45 + instVel * 0.55
      const instAccel = (smoothedVel - prevEstVel) / sampleDtSec
      const smoothedAccel = state.estimatedAccelDegS2 * 0.65 + instAccel * 0.35

      estimatedAngleDeg = round1(fusedRel)
      estimatedVelocityDegS = round1(smoothedVel)
      estimatedAccelDegS2 = round1(smoothedAccel)

      if (smoothedVel > 3.5) movementDirection = 'flexion'
      else if (smoothedVel < -3.5) movementDirection = 'extension'
      else movementDirection = 'stationary'

      // Track ROM min/max
      if (state.exerciseRunning && !state.exercisePaused) {
        minAngleDeg = round1(Math.min(minAngleDeg, estimatedAngleDeg))
        maxAngleDeg = round1(Math.max(maxAngleDeg, estimatedAngleDeg))
        romDeg = round1(Math.max(0, maxAngleDeg - minAngleDeg))
      } else {
        // Still reflect live session extremes cleanly if user manually bends leg
        minAngleDeg = round1(Math.min(minAngleDeg, estimatedAngleDeg))
        maxAngleDeg = round1(Math.max(maxAngleDeg, estimatedAngleDeg))
        romDeg = round1(Math.max(0, maxAngleDeg - minAngleDeg))
      }

      // 5c. Repetition Detection State Machine with Hysteresis & Duration/ROM Validation
      const low = cfg.repLowDeg
      const high = cfg.repHighDeg
      const hyst = clamp(cfg.repHysteresisDeg, 0, 15)
      repCurrentMinDeg = Math.min(repCurrentMinDeg, estimatedAngleDeg)
      repCurrentMaxDeg = Math.max(repCurrentMaxDeg, estimatedAngleDeg)

      if (repPhase === 'idle') {
        if (estimatedAngleDeg <= low) {
          repPhase = 'ready_low'
          repCycleStartMs = simTimeMs
          repCurrentMinDeg = estimatedAngleDeg
          repCurrentMaxDeg = estimatedAngleDeg
        }
      } else if (repPhase === 'ready_low') {
        if (estimatedAngleDeg >= high + hyst * 0.5) {
          repPhase = 'flexed_high'
        }
      } else if (repPhase === 'flexed_high') {
        if (estimatedAngleDeg <= low - hyst * 0.5) {
          const cycleDurationMs = simTimeMs - repCycleStartMs
          const cycleRom = round1(repCurrentMaxDeg - repCurrentMinDeg)
          if (cycleDurationMs >= cfg.minRepDurationMs && cycleRom >= cfg.minValidRomDeg) {
            repCount += 1
            const rec: GenuFlexRepRecord = {
              repNumber: repCount,
              timestampMs: Math.round(simTimeMs),
              durationMs: Math.round(cycleDurationMs),
              minAngleDeg: round1(repCurrentMinDeg),
              maxAngleDeg: round1(repCurrentMaxDeg),
              romDeg: cycleRom,
              resistanceLevel: as5600.resistanceLevel ?? gtResLevel,
            }
            repHistory = [...repHistory.slice(-(MAX_REP_HISTORY - 1)), rec]
          }
          repPhase = 'ready_low'
          repCycleStartMs = simTimeMs
          repCurrentMinDeg = estimatedAngleDeg
          repCurrentMaxDeg = estimatedAngleDeg
        }
      }
    } else if (!imusValid) {
      // Missing/conflicting IMU invalidates in-progress rep (matching GenuRepCounter::invalidate())
      repPhase = 'idle'
      estimatedVelocityDegS = 0
      estimatedAccelDegS2 = 0
      movementDirection = 'stationary'
    }

    if (sampleDtSec > 0) {
      lastSampledGtThighPitchDeg = gtThighPitch
      lastSampledGtShinPitchDeg = gtShinPitch
    }

    // 5d. AS5600 Magnetic Rotary Position Sensor (0x36)
    const statusByte =
      faults.magnetFault === 'ok'
        ? 0x20 // MD=1 (magnet detected), ML=0, MH=0
        : faults.magnetFault === 'weak'
          ? 0x30 // MD=1, ML=1 (too weak)
          : faults.magnetFault === 'strong'
            ? 0x28 // MD=1, MH=1 (too strong)
            : 0x00 // MD=0 (no magnet)

    const asValid = !faults.as5600Disconnected && Boolean(statusByte & 0x20) && !(statusByte & 0x18)
    const rawNoiseCounts = Math.round(n5.value * noiseScale * 14)
    const raw12Bit = asValid
      ? ((Math.round((gtShaftDeg / 360) * 4096) + rawNoiseCounts) % 4096 + 4096) % 4096
      : 0
    const mapped = asValid ? raw12BitToResistanceLevel(raw12Bit, cfg.as5600ZeroRaw) : null

    as5600 = {
      address: GENUFLEX_I2C_ADDR.AS5600,
      present: !faults.as5600Disconnected,
      statusByte,
      magnetStatus: faults.magnetFault,
      valid: asValid,
      raw12Bit,
      rotaryAngleDeg: mapped ? mapped.calibratedAngleDeg : 0,
      resistanceLevel: mapped ? mapped.level : null,
    }

    // Append chart sample
    if (dtMs > 0) {
      history = [
        ...history.slice(-(MAX_HISTORY_POINTS - 1)),
        {
          timeSec: round2(simTimeMs / 1000),
          groundTruthAngleDeg: round1(groundTruth.kneeAngleDeg),
          estimatedAngleDeg: imusValid ? estimatedAngleDeg : state.estimatedAngleDeg,
          angularVelocityDegS: imusValid ? estimatedVelocityDegS : 0,
          angularAccelDegS2: imusValid ? estimatedAccelDegS2 : 0,
        },
      ]
    }
  }

  // 6. Session Duration & IoT Telemetry Simulation (1 Hz recording / 2 s idle simulated)
  const sessionDurationMs =
    state.exerciseRunning && !state.exercisePaused ? state.sessionDurationMs + dtMs : state.sessionDurationMs

  let telemetryAcc = state.telemetryAccumulatorMs + dtMs
  let telemetrySeq = state.telemetrySequence
  const iot = { ...state.iot }
  const telemetryIntervalMs = state.exerciseRunning && !state.exercisePaused ? 1000 : 2000

  // Keep Wi-Fi / BLE online flags coherent with scenario & connectionDropped
  iot.wifiConnected = iot.scenario !== 'offline' && !iot.connectionDropped
  if (iot.connectionDropped && iot.scenario !== 'offline') {
    iot.statusLabel = 'Connection lost · buffering locally (retry backoff)'
  } else if (iot.scenario === 'offline') {
    iot.statusLabel = `Offline · ${iot.localBuffer.length}/${MAX_LOCAL_BUFFER} buffered locally`
  } else if (iot.blePaired) {
    iot.statusLabel = `${iot.scenario === 'home_wifi' ? 'Home' : 'Client'} Wi-Fi + BLE paired`
  } else {
    iot.statusLabel =
      iot.scenario === 'home_wifi'
        ? 'Home Wi-Fi connected (simulated HTTPS)'
        : 'Client Wi-Fi connected (GENU-SETUP provisioned)'
  }

  const bleBytes = encodeGenuBleV1Frame({
    sequence: telemetrySeq,
    uptimeMs: simTimeMs,
    angleDeg: scanInfo.errorMessage ? null : estimatedAngleDeg,
    reps: repCount,
    resistanceLevel: as5600.resistanceLevel,
    direction: movementDirection,
    batteryPercent,
    simulated: true,
  })
  iot.lastBleFrameHex = formatBytesHex(bleBytes)

  if (dtMs > 0 && telemetryAcc >= telemetryIntervalMs) {
    telemetryAcc = telemetryAcc % telemetryIntervalMs
    telemetrySeq += 1

    const isOnline = iot.scenario !== 'offline' && !iot.connectionDropped
    const packet: GenuFlexTelemetrySample = {
      deviceId: GENUFLEX_DEVICE_ID,
      firmwareVersion: GENUFLEX_FIRMWARE_VERSION,
      bootId: state.bootId,
      sequence: telemetrySeq,
      measuredAt: new Date(Date.UTC(2026, 11, 2, 7, 0, 0) + Math.round(simTimeMs)).toISOString(),
      sessionId: state.sessionId,
      kneeAngleDeg: mpuThigh.present && mpuShin.present && !mpuThigh.conflict && !mpuShin.conflict ? estimatedAngleDeg : null,
      angularVelocityDegS: mpuThigh.present && mpuShin.present && !mpuThigh.conflict ? estimatedVelocityDegS : null,
      angularAccelDegS2: mpuThigh.present && mpuShin.present && !mpuThigh.conflict ? estimatedAccelDegS2 : null,
      repCount,
      resistanceLevel: as5600.resistanceLevel,
      as5600Raw: as5600.valid ? as5600.raw12Bit : null,
      batteryPercent,
      torqueNm: null, // Explicitly null — dual-IMU + AS5600 cannot measure torque
      simulated: true,
      transport: !isOnline ? 'local_buffer' : iot.blePaired ? 'ble_v1' : 'wifi_https',
    }
    iot.lastPacket = packet

    if (!isOnline) {
      let nextBuf = [...iot.localBuffer, packet]
      if (nextBuf.length > MAX_LOCAL_BUFFER) {
        iot.overflowDroppedCount += nextBuf.length - MAX_LOCAL_BUFFER
        nextBuf = nextBuf.slice(-MAX_LOCAL_BUFFER)
      }
      iot.localBuffer = nextBuf
    } else {
      // Flush any buffered samples in batches of up to 5 (matching genu_iot.h `batch = count > 5 ? 5 : count`)
      let synced = iot.syncedCount + 1
      let batch = 1
      if (iot.localBuffer.length > 0) {
        const drain = Math.min(5, iot.localBuffer.length)
        iot.localBuffer = iot.localBuffer.slice(drain)
        synced += drain
        batch += drain
      }
      iot.syncedCount = synced
      iot.lastBatchSize = batch
      iot.lastSyncMs = simTimeMs
    }
  }

  // 7. Unified Device State Machine, Status LED (GPIO6) & 3D OLED Display
  const deviceState = resolveDeviceState({
    powerOn: state.powerOn,
    calibratingRemainingMs,
    i2cErrorMessage: scanInfo.errorMessage,
    oledDisconnected: faults.oledDisconnected,
    exerciseRunning: state.exerciseRunning,
    exercisePaused: state.exercisePaused,
    iot,
  })
  const led = resolveStatusLed(deviceState, simTimeMs)
  const oled = buildOledFrame({
    powerOn: state.powerOn,
    oledDisconnected: faults.oledDisconnected,
    deviceState,
    i2cErrorMessage: scanInfo.errorMessage,
    estimatedAngleDeg,
    repCount,
    targetReps: cfg.targetReps,
    resistanceLevel: as5600.resistanceLevel,
    batteryPercent,
    iot,
  })

  let result: GenuFlexSimState = {
    ...state,
    chargePowerConflict,
    regulator3v3Volts,
    estimatedCurrentMa,
    vbatAdcRaw: divider.adcRaw,
    vbatDividerVolts: divider.dividerVolts,
    batteryPercent,
    effectiveI2cPullupOhms: pullup.ohms,
    i2cPullupWarning: pullup.warning,
    calibHoldMs,
    calibratingRemainingMs,
    groundTruth,
    mpuThigh,
    mpuShin,
    as5600,
    i2cScan: scanInfo.scan,
    i2cHealthy: scanInfo.healthy,
    i2cErrorMessage: scanInfo.errorMessage,
    estimatedAngleDeg,
    rawAccelRelativeAngleDeg,
    estimatedVelocityDegS,
    estimatedAccelDegS2,
    minAngleDeg,
    maxAngleDeg,
    romDeg,
    repCount,
    repPhase,
    repCycleStartMs,
    repCurrentMinDeg,
    repCurrentMaxDeg,
    repHistory,
    movementDirection,
    simTimeMs,
    sessionDurationMs,
    sampleAccumulatorMs: sampleAcc,
    lastSampledGtThighPitchDeg,
    lastSampledGtShinPitchDeg,
    telemetryAccumulatorMs: telemetryAcc,
    telemetrySequence: telemetrySeq,
    prngState: prng,
    deviceState,
    statusLedOn: led.on,
    statusLedColor: led.color,
    statusLedPattern: led.pattern,
    oled,
    iot,
    history,
  }

  if (triggeredCalib) {
    result = calibrateGenuFlexBaseline(result, 0)
  }

  return result
}

/**
 * Formats authentic 115200-baud Serial Monitor telemetry lines matching GENU-Flex diagnostics.
 */
export function formatGenuFlexSerialLine(state: GenuFlexSimState, isBoot = false): string {
  if (!state.powerOn) {
    return '[PWR] Slide switch OFF -> 3.3V rail = 0.00V (ESP32-C3 unpowered)'
  }
  if (isBoot) {
    return `[ESP32-C3] GENU-Flex v${GENUFLEX_FIRMWARE_VERSION} @ 115200 baud | I2C(SDA=4,SCL=5): 0x68 0x69 0x36 0x3C | SIMULATED BENCH`
  }
  if (state.i2cErrorMessage) {
    return `[I2C ERR] ${state.i2cErrorMessage} | LED=SOS(GPIO6)`
  }
  if (state.deviceState === 'calibrating') {
    return `[CAL] GPIO3 LOW -> Baseline zeroed (offset=${state.zeroAngleOffsetDeg.toFixed(1)} deg)`
  }
  const lvl = state.as5600.resistanceLevel ?? 0
  const net =
    state.iot.scenario === 'offline'
      ? `OFFLINE(buf=${state.iot.localBuffer.length})`
      : state.iot.connectionDropped
        ? `RETRY(buf=${state.iot.localBuffer.length})`
        : `${state.iot.scenario === 'home_wifi' ? 'WIFI' : 'CLIENT'}${state.iot.blePaired ? '+BLE' : ''}(tx=${state.iot.syncedCount})`
  return `ANG=${state.estimatedAngleDeg.toFixed(1)}deg VEL=${state.estimatedVelocityDegS.toFixed(0)}d/s REP=${state.repCount}/${state.config.targetReps} AS5600=${state.as5600.raw12Bit}(L${lvl}) BAT=${state.batteryPercent}% ${net}`
}

/**
 * Authoritative Behavioral Simulation Engine
 * Wraps the preserved simulation.js model and extends it with:
 * - Live editable sketch parameter overrides (e.g. blink delay, alarm timeout, threshold)
 * - Per-GPIO pin electrical state table (logic level, voltage, PWM duty, ADC raw)
 * - Deterministic Serial Monitor output stream
 * - Typed HardwareBridge interface (clearly marked simulated by default)
 */

import { getSimulation } from '../simulation.js'

export interface GpioPinState {
  pin: string
  mode: 'OUTPUT' | 'INPUT' | 'INPUT_PULLUP' | 'PWM' | 'ADC' | 'TOUCH' | 'RMT' | 'I2C' | 'POWER'
  high: boolean
  voltage: number
  dutyPercent?: number
  analogRaw?: number
  note: string
}

export interface SketchParameterOverride {
  [paramKey: string]: number
}

export interface SimulationSnapshot {
  kind: string
  running: boolean
  elapsed: number
  input: number
  phase: number
  leds: [boolean, boolean]
  onboardLed: boolean
  level: number
  status: string
  active: boolean
  heartbeat: number
  frequency: number | null
  note: number
  color: string
  distance: number
  detected: boolean
  speed: number
  motorAngle: number
  angle: number
  radarSweep: number
  radarHit: boolean
  code: string
  adcRaw: number
  lux: number
  alarmTriggered: boolean
  doorOpenSeconds: number
  gpioStates: Record<string, GpioPinState>
  simulationMode: 'behavioral'
}

export interface HardwareBridge {
  readonly kind: 'simulated' | 'web-serial'
  readonly connected: boolean
  readonly portLabel: string
  sendCommand(cmd: string): void
}

export const simulatedHardwareBridge: HardwareBridge = {
  kind: 'simulated',
  connected: false,
  portLabel: 'Virtual ESP32 Bench (Behavioral Simulation)',
  sendCommand() {
    // No-op in simulated bench mode; real hardware requires Web Serial opt-in.
  },
}

interface LessonLike {
  id?: string
  simulation: string
}

export function computeSimulationSnapshot(
  lesson: LessonLike,
  running: boolean,
  elapsed: number,
  input: number,
  interaction: { code?: string; doorOpenedAt?: number | null } = {},
  params: SketchParameterOverride = {},
): SimulationSnapshot {
  const base = getSimulation(lesson, running, elapsed, input, { code: interaction.code ?? '' }) as Record<string, unknown>
  const kind = String(base.kind ?? lesson.simulation ?? 'board')
  const val = Number(base.input ?? 0)
  const time = running ? Math.max(0, Number(elapsed) || 0) : 0

  // Allow live sketch delay override for blink lesson
  const blinkDelay = Math.max(100, Math.min(3000, params.blinkDelay ?? 500))
  const blinkPhase = Math.floor(time / blinkDelay)

  let leds: [boolean, boolean] = Array.isArray(base.leds)
    ? [Boolean(base.leds[0]), Boolean(base.leds[1])]
    : [false, false]
  let status = String(base.status ?? 'Ready')
  let active = Boolean(base.active ?? false)
  let onboardLed = Boolean(running && leds[0])
  let alarmTriggered = false
  let doorOpenSeconds = 0

  if (kind === 'blink') {
    leds = running ? [blinkPhase % 2 === 0, blinkPhase % 2 !== 0] : [false, false]
    onboardLed = leds[0]
    status = running
      ? leds[0]
        ? `GPIO18 HIGH · GPIO19 LOW (${blinkDelay} ms)`
        : `GPIO18 LOW · GPIO19 HIGH (${blinkDelay} ms)`
      : 'Paused · both outputs LOW'
  }

  // Allow fridge alarm threshold override (default 0 ms = instant or configurable delay like reference 3000ms)
  const alarmDelayMs = Math.max(0, Math.min(10000, params.alarmDelay ?? 0))
  if (kind === 'switch') {
    active = val >= 50
    if (running && active) {
      const openedAt = interaction.doorOpenedAt ?? 0
      const openDuration = Math.max(0, time - openedAt)
      doorOpenSeconds = openDuration / 1000
      alarmTriggered = alarmDelayMs === 0 ? true : openDuration >= alarmDelayMs
      leds = [alarmTriggered, false]
      onboardLed = alarmTriggered
      status = alarmTriggered
        ? `Door open (${doorOpenSeconds.toFixed(1)}s) · ALARM HIGH`
        : `Door open (${doorOpenSeconds.toFixed(1)}s / ${(alarmDelayMs / 1000).toFixed(1)}s) · counting`
    } else {
      leds = [false, false]
      onboardLed = false
      status = active ? 'Door open · press Run to monitor' : 'Door closed · alarm LOW'
    }
  }

  // Night light threshold override (ADC 0..4095)
  const adcRaw = Math.round((val / 100) * 4095)
  const darkThreshold = Math.max(200, Math.min(3800, params.darkThreshold ?? 1500))
  if (kind === 'light') {
    const isDark = adcRaw < darkThreshold
    active = isDark
    leds = [Boolean(running && isDark), false]
    onboardLed = leds[0]
    status = `${Math.round(val * 40)} lux (ADC ${adcRaw}) · ${isDark ? 'dark · LED ON' : 'bright · LED OFF'}`
  }

  // Radar continuous sweep
  const sweepSpeed = Math.max(40, Math.min(200, params.sweepDelay ?? 90))
  const sweepPeriod = sweepSpeed * 28
  const rawCycle = running ? ((time % (sweepPeriod * 2)) / sweepPeriod) : 0.5
  const sweepNorm = rawCycle <= 1 ? rawCycle : 2 - rawCycle
  const radarSweep = running ? Math.round(20 + sweepNorm * 140) : 90
  const targetAngle = Math.round(val * 1.8)
  const radarHit = running && Math.abs(radarSweep - targetAngle) <= 14

  if (kind === 'radar') {
    status = running
      ? `Sweep ${radarSweep}° · target ${targetAngle}° (${radarHit ? 'DETECTED' : 'scanning'})`
      : `Scanner parked at 90° · target ${targetAngle}°`
  }

  // Solar tracker angle
  const solarAngle = kind === 'solar' ? Math.round(10 + (val / 100) * 160) : Number(base.angle ?? 0)

  // Pump threshold override: supports either ADC cutoff (1400..3600, higher=drier) or legacy percent (10..80)
  const rawDryParam = params.dryThreshold ?? 2800
  const dryPercent = rawDryParam > 100
    ? Math.max(10, Math.min(85, Math.round(((4095 - rawDryParam) / 4095) * 100)))
    : Math.max(10, Math.min(80, rawDryParam))
  if (kind === 'pump') {
    active = val < dryPercent
    leds = [Boolean(running && active), Boolean(running && !active)]
    status = `${Math.round(val)}% moisture · ${active ? 'pump watering' : 'soil hydrated'} (cutoff <${dryPercent}%)`
  }

  // Build authoritative GPIO pin states
  const gpioStates: Record<string, GpioPinState> = {
    '3V3': { pin: '3V3', mode: 'POWER', high: true, voltage: 3.3, note: 'Regulated 3.3 V rail' },
    GND: { pin: 'GND', mode: 'POWER', high: false, voltage: 0, note: 'Ground reference (0 V)' },
  }

  switch (kind) {
    case 'board':
      onboardLed = Boolean(running && Math.floor(time / 500) % 2 === 0)
      gpioStates['2'] = { pin: 'GPIO 2', mode: 'OUTPUT', high: onboardLed, voltage: onboardLed ? 3.3 : 0, note: 'Onboard blue LED' }
      break
    case 'blink':
      gpioStates['18'] = { pin: 'GPIO 18', mode: 'OUTPUT', high: leds[0], voltage: leds[0] ? 3.3 : 0, note: 'Red LED anode' }
      gpioStates['19'] = { pin: 'GPIO 19', mode: 'OUTPUT', high: leds[1], voltage: leds[1] ? 3.3 : 0, note: 'Green LED anode' }
      gpioStates['2'] = { pin: 'GPIO 2', mode: 'OUTPUT', high: leds[0], voltage: leds[0] ? 3.3 : 0, note: 'Onboard blue LED' }
      break
    case 'switch':
      gpioStates['23'] = { pin: 'GPIO 23', mode: 'INPUT_PULLUP', high: active, voltage: active ? 3.3 : 0, note: active ? 'Reed open (HIGH)' : 'Reed closed to GND (LOW)' }
      gpioStates['18'] = { pin: 'GPIO 18', mode: 'OUTPUT', high: leds[0], voltage: leds[0] ? 3.3 : 0, note: 'Alarm LED' }
      break
    case 'wifi':
    case 'bluetooth':
      gpioStates['18'] = { pin: 'GPIO 18', mode: 'OUTPUT', high: leds[0], voltage: leds[0] ? 3.3 : 0, note: 'Remote controlled LED' }
      break
    case 'espnow':
      onboardLed = Boolean(running && active)
      gpioStates['2'] = { pin: 'GPIO 2', mode: 'OUTPUT', high: onboardLed, voltage: onboardLed ? 3.3 : 0, note: 'ESP-NOW packet indicator' }
      break
    case 'buzzer': {
      const hz = Number(base.frequency ?? 990)
      gpioStates['25'] = { pin: 'GPIO 25', mode: 'PWM', high: running, voltage: running ? 1.65 : 0, dutyPercent: running ? 50 : 0, note: `${hz} Hz piezo tone` }
      break
    }
    case 'touch': {
      const noteIdx = Number(base.note ?? 0)
      const touchPins = ['4', '13', '14', '32']
      touchPins.forEach((p, idx) => {
        const touched = running && noteIdx === idx + 1
        gpioStates[p] = { pin: `GPIO ${p}`, mode: 'TOUCH', high: !touched, voltage: touched ? 1.1 : 3.3, analogRaw: touched ? 18 : 65, note: `Pad ${idx + 1}` }
      })
      gpioStates['25'] = { pin: 'GPIO 25', mode: 'PWM', high: running && active, voltage: running && active ? 1.65 : 0, note: active ? `${base.frequency} Hz` : 'Silent' }
      break
    }
    case 'ring':
      gpioStates['34'] = { pin: 'GPIO 34', mode: 'ADC', high: val > 50, voltage: Number(((val / 100) * 3.3).toFixed(2)), analogRaw: adcRaw, note: 'Potentiometer wiper' }
      gpioStates['18'] = { pin: 'GPIO 18', mode: 'RMT', high: running, voltage: running ? 3.3 : 0, note: `WS2812 data (${base.level}/12 LEDs)` }
      break
    case 'rgb': {
      const rPct = Math.round(val)
      const gPct = 25
      const bPct = Math.round(100 - val)
      gpioStates['34'] = { pin: 'GPIO 34', mode: 'ADC', high: val > 50, voltage: Number(((val / 100) * 3.3).toFixed(2)), analogRaw: adcRaw, note: 'Color pot' }
      gpioStates['18'] = { pin: 'GPIO 18', mode: 'PWM', high: running && rPct > 0, voltage: running ? Number(((rPct / 100) * 3.3).toFixed(2)) : 0, dutyPercent: running ? rPct : 0, note: 'Red PWM' }
      gpioStates['19'] = { pin: 'GPIO 19', mode: 'PWM', high: running, voltage: running ? 0.82 : 0, dutyPercent: running ? gPct : 0, note: 'Green PWM' }
      gpioStates['21'] = { pin: 'GPIO 21', mode: 'PWM', high: running && bPct > 0, voltage: running ? Number(((bPct / 100) * 3.3).toFixed(2)) : 0, dutyPercent: running ? bPct : 0, note: 'Blue PWM' }
      break
    }
    case 'light':
      gpioStates['34'] = { pin: 'GPIO 34', mode: 'ADC', high: val >= 50, voltage: Number(((val / 100) * 3.3).toFixed(2)), analogRaw: adcRaw, note: 'LDR voltage divider' }
      gpioStates['18'] = { pin: 'GPIO 18', mode: 'OUTPUT', high: leds[0], voltage: leds[0] ? 3.3 : 0, note: 'Night light LED' }
      break
    case 'distance':
      gpioStates['26'] = { pin: 'GPIO 26', mode: 'OUTPUT', high: running, voltage: running ? 3.3 : 0, note: 'HC-SR04 TRIG pulse' }
      gpioStates['27'] = { pin: 'GPIO 27', mode: 'INPUT', high: Boolean(base.detected), voltage: base.detected ? 3.3 : 0, note: `ECHO (${base.distance} cm)` }
      gpioStates['21'] = { pin: 'GPIO 21', mode: 'I2C', high: true, voltage: 3.3, note: 'OLED SDA' }
      gpioStates['22'] = { pin: 'GPIO 22', mode: 'I2C', high: true, voltage: 3.3, note: 'OLED SCL' }
      break
    case 'motor':
      gpioStates['18'] = { pin: 'GPIO 18', mode: 'PWM', high: running && val > 0, voltage: running ? Number(((val / 100) * 3.3).toFixed(2)) : 0, dutyPercent: running ? Math.round(val) : 0, note: 'H-Bridge ENA PWM' }
      gpioStates['19'] = { pin: 'GPIO 19', mode: 'OUTPUT', high: running, voltage: running ? 3.3 : 0, note: 'Direction IN1 HIGH' }
      gpioStates['21'] = { pin: 'GPIO 21', mode: 'OUTPUT', high: false, voltage: 0, note: 'Direction IN2 LOW' }
      gpioStates['34'] = { pin: 'GPIO 34', mode: 'ADC', high: val > 50, voltage: Number(((val / 100) * 3.3).toFixed(2)), analogRaw: adcRaw, note: 'Throttle pot' }
      break
    case 'gate':
      gpioStates['23'] = { pin: 'GPIO 23', mode: 'INPUT_PULLUP', high: !active, voltage: active ? 0 : 3.3, note: active ? 'IR blocked (LOW)' : 'IR clear (HIGH)' }
      gpioStates['18'] = { pin: 'GPIO 18', mode: 'PWM', high: running, voltage: running ? 0.3 : 0, dutyPercent: active ? 10 : 5, note: `Barrier servo ${base.angle ?? 0}°` }
      break
    case 'parking':
      gpioStates['26'] = { pin: 'GPIO 26', mode: 'OUTPUT', high: running, voltage: running ? 3.3 : 0, note: 'HC-SR04 TRIG' }
      gpioStates['27'] = { pin: 'GPIO 27', mode: 'INPUT', high: active, voltage: active ? 3.3 : 0, note: `ECHO ${base.distance} cm` }
      gpioStates['18'] = { pin: 'GPIO 18', mode: 'OUTPUT', high: leds[0], voltage: leds[0] ? 3.3 : 0, note: 'Red occupied LED' }
      gpioStates['19'] = { pin: 'GPIO 19', mode: 'OUTPUT', high: leds[1], voltage: leds[1] ? 3.3 : 0, note: 'Green clear LED' }
      break
    case 'pump':
      gpioStates['34'] = { pin: 'GPIO 34', mode: 'ADC', high: val < 50, voltage: Number((((100 - val) / 100) * 3.3).toFixed(2)), analogRaw: 4095 - adcRaw, note: 'Soil moisture probe' }
      gpioStates['18'] = { pin: 'GPIO 18', mode: 'OUTPUT', high: Boolean(running && active), voltage: running && active ? 3.3 : 0, note: 'MOSFET pump gate' }
      break
    case 'keypad':
      gpioStates['25'] = { pin: 'GPIO 25', mode: 'PWM', high: running, voltage: running ? 0.3 : 0, dutyPercent: active ? 10 : 5, note: active ? 'Lock servo 90° (OPEN)' : 'Lock servo 0° (LOCKED)' }
      break
    case 'solar':
      gpioStates['34'] = { pin: 'GPIO 34', mode: 'ADC', high: val < 50, voltage: Number((((100 - val) / 100) * 3.3).toFixed(2)), analogRaw: 4095 - adcRaw, note: 'Left LDR' }
      gpioStates['35'] = { pin: 'GPIO 35', mode: 'ADC', high: val >= 50, voltage: Number(((val / 100) * 3.3).toFixed(2)), analogRaw: adcRaw, note: 'Right LDR' }
      gpioStates['18'] = { pin: 'GPIO 18', mode: 'PWM', high: running, voltage: running ? 0.3 : 0, note: `Tracker servo ${solarAngle}°` }
      break
    case 'radar':
      gpioStates['26'] = { pin: 'GPIO 26', mode: 'OUTPUT', high: running, voltage: running ? 3.3 : 0, note: 'HC-SR04 TRIG' }
      gpioStates['27'] = { pin: 'GPIO 27', mode: 'INPUT', high: radarHit, voltage: radarHit ? 3.3 : 0, note: `ECHO ${base.distance} cm` }
      gpioStates['18'] = { pin: 'GPIO 18', mode: 'PWM', high: running, voltage: running ? 0.3 : 0, note: `Radar servo ${radarSweep}°` }
      break
    case 'robot': {
      const armAngle = Number(base.angle ?? 90)
      const gripping = running && armAngle > 55 && armAngle < 115
      gpioStates['18'] = { pin: 'GPIO 18', mode: 'PWM', high: running, voltage: running ? 0.3 : 0, note: `Base servo ${armAngle}°` }
      gpioStates['19'] = { pin: 'GPIO 19', mode: 'PWM', high: running, voltage: running ? 0.3 : 0, note: gripping ? 'Gripper 35° (CLOSED)' : 'Gripper 70° (OPEN)' }
      break
    }
    case 'smartgrip': {
      const pct = Math.round(val)
      const greenMin = Math.max(15, Math.min(70, params.greenMin ?? 35))
      const redMin = Math.max(greenMin + 10, Math.min(95, params.redMin ?? 80))
      const zone = pct >= redMin ? 'red' : pct >= greenMin ? 'green' : 'blue'
      const motorOn = zone === 'red'
      const vFsr = Number(((pct / 100) * 3.05).toFixed(2))
      const rawEst = Math.round((vFsr / 3.3) * 4095)
      active = motorOn
      status = `Grip ${pct}% · LED ${zone.toUpperCase()} · Motor ${motorOn ? 'ON' : 'OFF'}`
      gpioStates['0'] = { pin: 'GPIO 0', mode: 'ADC', high: pct >= 50, voltage: vFsr, analogRaw: rawEst, note: 'FSR1 (Index) 10 kΩ divider' }
      gpioStates['1'] = { pin: 'GPIO 1', mode: 'ADC', high: pct >= 50, voltage: vFsr, analogRaw: rawEst, note: 'FSR2 (Middle) 10 kΩ divider' }
      gpioStates['3'] = { pin: 'GPIO 3', mode: 'ADC', high: pct >= 50, voltage: vFsr, analogRaw: rawEst, note: 'FSR3 (Ring) 10 kΩ divider' }
      // Common-anode RGB: LOW sinks current (active-LOW)
      gpioStates['4'] = { pin: 'GPIO 4', mode: 'PWM', high: zone !== 'red', voltage: zone === 'red' ? 0.2 : 3.3, dutyPercent: zone === 'red' ? 0 : 100, note: 'RGB Red CA (active LOW)' }
      gpioStates['5'] = { pin: 'GPIO 5', mode: 'PWM', high: zone !== 'green', voltage: zone === 'green' ? 0.2 : 3.3, dutyPercent: zone === 'green' ? 0 : 100, note: 'RGB Green CA (active LOW)' }
      gpioStates['6'] = { pin: 'GPIO 6', mode: 'PWM', high: zone !== 'blue', voltage: zone === 'blue' ? 0.2 : 3.3, dutyPercent: zone === 'blue' ? 0 : 100, note: 'RGB Blue CA (active LOW)' }
      gpioStates['7'] = { pin: 'GPIO 7', mode: 'OUTPUT', high: motorOn, voltage: motorOn ? 3.3 : 0, note: motorOn ? 'AO3400 Gate HIGH (Motor ON)' : 'AO3400 Gate LOW (100 kΩ pull-down)' }
      gpioStates['10'] = { pin: 'GPIO 10', mode: 'INPUT_PULLUP', high: true, voltage: 3.3, note: 'Calibration tactile button (active LOW)' }
      break
    }
    case 'genu-flex-v1': {
      const angle = Math.round(Number(base.angle ?? val * 1.35))
      const level = Number(base.level ?? 4)
      const holdTarget = Math.max(30, Math.min(110, params.targetHoldDeg ?? 60))
      const inHoldBand = Math.abs(angle - holdTarget) <= 5
      status = `V1 Wearable · Knee ${angle}° · Level ${level}${inHoldBand ? ` · Hold ${holdTarget}°` : ''} · Detent Locked`
      gpioStates['4'] = { pin: 'GPIO 4', mode: 'I2C', high: true, voltage: 3.3, note: 'I2C Hub SDA (0x68/69/36/3C)' }
      gpioStates['5'] = { pin: 'GPIO 5', mode: 'I2C', high: true, voltage: 3.3, note: 'I2C Hub SCL (100 kHz)' }
      gpioStates['0'] = { pin: 'GPIO 0', mode: 'ADC', high: true, voltage: 1.95, analogRaw: 2420, note: 'VBAT Divider (100k/100k · 3.90V)' }
      gpioStates['2'] = { pin: 'GPIO 2', mode: 'INPUT_PULLUP', high: true, voltage: 3.3, note: 'Emergency Release Switch (Normal HIGH)' }
      gpioStates['3'] = { pin: 'GPIO 3', mode: 'INPUT_PULLUP', high: true, voltage: 3.3, note: 'Hall Detent A3144 (Locked OK)' }
      gpioStates['10'] = { pin: 'GPIO 10', mode: 'INPUT_PULLUP', high: true, voltage: 3.3, note: 'Calibration Button (Idle HIGH)' }
      gpioStates['6'] = { pin: 'GPIO 6', mode: 'OUTPUT', high: Boolean(running), voltage: running ? 3.3 : 0, note: 'Status LED (220 Ω)' }
      break
    }
  }

  return {
    kind,
    running: Boolean(running),
    elapsed: time,
    input: val,
    phase: Number(base.phase ?? 0),
    leds,
    onboardLed,
    level: Number(base.level ?? 0),
    status,
    active,
    heartbeat: Number(base.heartbeat ?? 0),
    frequency: base.frequency === undefined ? null : (base.frequency as number | null),
    note: Number(base.note ?? 0),
    color: String(base.color ?? '#8b5cf6'),
    distance: Number(base.distance ?? 50),
    detected: Boolean(base.detected ?? false),
    speed: Number(base.speed ?? 0),
    motorAngle: Number(base.motorAngle ?? 0),
    angle: kind === 'solar' ? solarAngle : Number(base.angle ?? 0),
    radarSweep,
    radarHit,
    code: String(base.code ?? ''),
    adcRaw,
    lux: Math.round(val * 40),
    alarmTriggered,
    doorOpenSeconds,
    gpioStates,
    simulationMode: 'behavioral',
  }
}

/**
 * Generates deterministic Serial Monitor lines for the current simulation tick.
 */
export function formatSerialLine(snapshot: SimulationSnapshot, isBootLine = false): string | null {
  if (!snapshot.running) return null
  if (isBootLine) {
    switch (snapshot.kind) {
      case 'board':
        return 'Hello from ESP32! (115200 baud)'
      case 'wifi':
        return 'WiFi softAP "ESP32-Lab" started — IP: 192.168.4.1'
      case 'bluetooth':
        return 'Bluetooth Classic SPP "ESP32-Lab" advertising...'
      case 'espnow':
        return 'ESP-NOW initialized on STA interface (broadcast peer added)'
      case 'smartgrip':
        return '[ESP32-C3] SmartGrip booted @ 115200 baud · FSR(GPIO0/1/3) RGB-CA(GPIO4/5/6) MOT(GPIO7) CAL(GPIO10)'
      case 'genu-flex':
        return '[ESP32-C3] GENU-Flex v3.0.0-edu @ 115200 baud | I2C(SDA=4,SCL=5): 0x68 0x69 0x36 0x3C'
      case 'genu-flex-v1':
        return '[ESP32-C3] GENU-Flex V1 Wearable @ 115200 baud | I2C Hub(4/5): 0x68 0x69 0x36 0x3C | E-Rel=GPIO2 Detent=GPIO3 Cal=GPIO10'
      default:
        return `[ESP32] Setup complete · ${snapshot.kind.toUpperCase()} active`
    }
  }

  switch (snapshot.kind) {
    case 'board':
      return `Uptime: ${Math.round(snapshot.elapsed)} ms`
    case 'blink':
      return `LED_RED=${snapshot.leds[0] ? 'HIGH' : 'LOW'}  LED_GREEN=${snapshot.leds[1] ? 'HIGH' : 'LOW'}`
    case 'switch':
      return `DOOR(GPIO23)=${snapshot.active ? 'HIGH (OPEN)' : 'LOW (SHUT)'}  ALARM=${snapshot.leds[0] ? 'ON' : 'OFF'}`
    case 'wifi':
      return `HTTP ${snapshot.active ? 'POST /toggle -> LED HIGH' : 'GET / -> LED LOW'}`
    case 'buzzer':
      return `tone(GPIO25, ${snapshot.frequency ?? 440} Hz)`
    case 'touch':
      return snapshot.active ? `touchRead() < 30 -> Pad ${snapshot.note} (${snapshot.frequency} Hz)` : 'touchRead(): idle'
    case 'ring':
      return `ADC(34)=${snapshot.adcRaw} -> NeoPixel ${snapshot.level}/12 lit`
    case 'rgb':
      return `PWM R=${Math.round(snapshot.input * 2.55)} G=64 B=${Math.round((100 - snapshot.input) * 2.55)}`
    case 'light':
      return `LDR=${snapshot.adcRaw} (${snapshot.lux} lux) -> LED ${snapshot.leds[0] ? 'ON' : 'OFF'}`
    case 'distance':
      return `${snapshot.distance.toFixed(1)} cm`
    case 'motor':
      return `PWM(18)=${Math.round(snapshot.speed * 2.55)}/255 (${snapshot.speed}%)`
    case 'gate':
      return `IR(23)=${snapshot.active ? 'LOW (BLOCKED)' : 'HIGH (CLEAR)'} -> Servo ${snapshot.angle}°`
    case 'bluetooth':
      return `SPP RX '${snapshot.active ? '1' : '0'}' -> GPIO18=${snapshot.active ? 'HIGH' : 'LOW'}`
    case 'espnow':
      return snapshot.active ? 'esp_now_send() -> Packet received by Peer B' : 'ESP-NOW heartbeat idle'
    case 'parking':
      return `Bay distance=${snapshot.distance} cm -> ${snapshot.active ? 'OCCUPIED (RED)' : 'CLEAR (GREEN)'}`
    case 'pump':
      return `Moisture=${Math.round(snapshot.input)}% (ADC ${4095 - snapshot.adcRaw}) -> Pump ${snapshot.active ? 'ON' : 'OFF'}`
    case 'keypad':
      return snapshot.active ? 'PIN 1234 matched -> Servo 90° UNLOCKED' : `Keypad buffer: "${snapshot.code || '----'}"`
    case 'solar':
      return `LDR_L=${4095 - snapshot.adcRaw} LDR_R=${snapshot.adcRaw} -> Servo ${snapshot.angle}°`
    case 'radar':
      return `${snapshot.radarSweep},${snapshot.radarHit ? snapshot.distance.toFixed(1) : '180.0'}`
    case 'robot':
      return `Base=${snapshot.angle}°  Grip=${snapshot.angle > 55 && snapshot.angle < 115 ? '35° (HOLD)' : '70° (OPEN)'}`
    case 'smartgrip': {
      const pct = Math.round(snapshot.input)
      const zone = pct >= 80 ? 'RED' : pct >= 35 ? 'GREEN' : 'BLUE'
      return `FSR=[${snapshot.adcRaw},${snapshot.adcRaw},${snapshot.adcRaw}] Grip=${pct}% | LED=${zone} MOT=${pct >= 80 ? 'ON' : 'OFF'}`
    }
    case 'genu-flex': {
      const ang = Math.round(snapshot.angle)
      return `ANG=${ang}.0deg REP=0/15 AS5600=1365(L${snapshot.level || 4}) BAT=85% WIFI`
    }
    case 'genu-flex-v1': {
      const ang = Math.round(snapshot.angle)
      return `{"schema_version":1,"knee_angle_deg":${ang}.0,"resistance_level":${snapshot.level || 4},"session_status":"training","battery_pct":85}`
    }
    default:
      return snapshot.status
  }
}

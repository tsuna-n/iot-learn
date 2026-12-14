import assert from 'node:assert/strict'
import test from 'node:test'
import {
  GENUFLEX_ALERT_CATALOG,
  GENUFLEX_I2C_ADDR,
  batteryVoltsToPercent,
  buildGenuFlexV1Snapshot,
  calibrateGenuFlexBaseline,
  computeBatteryDividerAdc,
  computeGenuFlexDashboardSummary,
  computeI2cPullupOhms,
  createInitialGenuFlexState,
  encodeGenuBleV1Frame,
  formatGenuFlexSerialLine,
  normalizeAngle180,
  raw12BitToResistanceLevel,
  resistanceLevelToShaftDeg,
  setGenuFlexIoTScenario,
  setGenuFlexLegSide,
  shortestAngleDeltaDeg,
  stepGenuFlexSimulation,
  syncGenuFlexLocalBuffer,
  wrapDelta12Bit,
} from './genuFlexSim.ts'
import type { GenuFlexSimState } from './genuFlexSim.ts'
import { GENUFLEX_META, GENUFLEX_REF_LESSON, GENUFLEX_STAGES } from '../data/genuFlexData.ts'
import { buildGenuFlexSchematic } from '../data/genuFlexSchematic.ts'
import {
  GENUFLEX_V1_META,
  GENUFLEX_V1_WEAR_PARTS,
  GENUFLEX_V1_WEAR_STEPS,
} from '../data/genuFlexV1Data.ts'
import { buildGenuFlexV1Schematic } from '../data/genuFlexV1Schematic.ts'
import { useSimulatorStore } from '../store/useSimulatorStore.ts'
import { lessons } from '../lessons.js'
import {
  GENUFLEX_PARTS,
  GENUFLEX_PART_MAP,
  GENUFLEX_WIRES,
} from '../components/three/genuflex/genuFlexLayout.ts'
import {
  GENUFLEX_V1_PARTS,
  GENUFLEX_V1_PART_MAP,
  GENUFLEX_V1_WIRES,
  getGenuFlexV1WiresForPart,
} from '../components/three/genuflex/genuFlexV1Layout.ts'
import { LAB_CATALOG } from '../components/ui/labCatalog.ts'
import { componentRegistry } from './componentRegistry.ts'
import { checkElectricalRules } from './electricalRules.ts'
import { SANDBOX_TEMPLATES, evaluateSandboxCircuit } from './sandboxRuntime.ts'
import type { ComponentInstance } from './types.ts'

test('GENU-Flex I2C bus scan detects 4 unique addresses, AD0 conflicts, missing sensors & pull-up limits', () => {
  const healthy = createInitialGenuFlexState()
  assert.equal(healthy.i2cHealthy, true)
  assert.equal(healthy.i2cErrorMessage, null)
  assert.deepEqual(
    healthy.i2cScan.map((e) => e.address),
    [GENUFLEX_I2C_ADDR.MPU_THIGH, GENUFLEX_I2C_ADDR.MPU_SHIN, GENUFLEX_I2C_ADDR.AS5600, GENUFLEX_I2C_ADDR.OLED_SSD1306],
  )
  assert.ok(healthy.i2cScan.every((e) => e.status === 'ok'))
  assert.equal(healthy.i2cPullupWarning, false)

  // Inject AD0 conflict (both MPU6050s strapped to GND -> 0x68 collision)
  const conflict = stepGenuFlexSimulation(
    { ...healthy, faults: { ...healthy.faults, ad0AddressConflict: true } },
    50,
  )
  assert.equal(conflict.i2cHealthy, false)
  assert.equal(conflict.deviceState, 'sensor_error')
  assert.match(conflict.i2cErrorMessage ?? '', /0x68/)
  assert.equal(conflict.statusLedPattern, 'error_sos')
  assert.equal(conflict.mpuThigh.conflict, true)
  assert.equal(conflict.mpuShin.conflict, true)

  // Missing Shin IMU (0x69 NACK)
  const missingShin = stepGenuFlexSimulation(
    { ...healthy, faults: { ...healthy.faults, shinImuDisconnected: true } },
    50,
  )
  assert.equal(missingShin.i2cHealthy, false)
  assert.match(missingShin.i2cErrorMessage ?? '', /0x69/)

  // Redundant external 4.7k pull-ups on top of 4x 10k module pull-ups drops below 1.8 kOhm
  const pullup = computeI2cPullupOhms({ ...healthy.faults, redundantExternalPullups: true })
  assert.ok(pullup.ohms < 1800, `Expected combined pull-up < 1800 Ohm, got ${pullup.ohms}`)
  assert.equal(pullup.warning, true)
})

test('sensor mounting orientation compensation and relative dual-IMU knee angle remain invariant to thigh posture', () => {
  // Thigh tilted 25° (e.g. reclined chair), Shin IMU mounted +14° offset and axis inverted (-1)
  let st = createInitialGenuFlexState({
    noisePercent: 0,
    filterAlpha: 0.85,
    thighPostureDeg: 25,
    thighMountOffsetDeg: -10,
    shinMountOffsetDeg: 14,
    shinAxisSign: -1,
  })
  st = { ...st, targetKneeAngleDeg: 80 }
  for (let i = 0; i < 45; i++) {
    st = stepGenuFlexSimulation(st, 50)
  }
  // Ground truth is 80°; estimated relative knee angle must converge accurately despite 25° thigh posture & mounting offsets
  assert.ok(Math.abs(st.groundTruth.kneeAngleDeg - 80) < 0.5)
  assert.ok(
    Math.abs(st.estimatedAngleDeg - 80) < 2.0,
    `Expected compensated dual-IMU estimate near 80°, got ${st.estimatedAngleDeg}°`,
  )
})

test('complementary filter keeps ground truth separate from noisy estimates and rejects accelerometer jitter', () => {
  let st = createInitialGenuFlexState({ noisePercent: 60, filterAlpha: 0.96 })
  st = { ...st, targetKneeAngleDeg: 65 }
  let maxRawError = 0
  let maxFilteredError = 0
  for (let i = 0; i < 60; i++) {
    st = stepGenuFlexSimulation(st, 50)
    if (i >= 25) {
      maxRawError = Math.max(maxRawError, Math.abs(st.rawAccelRelativeAngleDeg - st.groundTruth.kneeAngleDeg))
      maxFilteredError = Math.max(maxFilteredError, Math.abs(st.estimatedAngleDeg - st.groundTruth.kneeAngleDeg))
    }
  }
  assert.ok(maxRawError > 0.3, 'Noisy raw accelerometer estimate must differ from ground truth')
  assert.ok(
    maxFilteredError < maxRawError,
    `Complementary filter (${maxFilteredError.toFixed(2)}°) should be smoother than raw accel (${maxRawError.toFixed(2)}°)`,
  )
})

test('baseline calibration zeros arbitrary mounting offsets accurately', () => {
  let st = createInitialGenuFlexState({ noisePercent: 0, filterAlpha: 0.85 })
  // Suppose brace slipped +18° while knee is physically resting at 0°
  st = { ...st, targetKneeAngleDeg: 18 }
  for (let i = 0; i < 40; i++) st = stepGenuFlexSimulation(st, 50)
  assert.ok(Math.abs(st.estimatedAngleDeg - 18) < 1.5)

  const cal = calibrateGenuFlexBaseline(st, 0)
  assert.equal(cal.calibrated, true)
  assert.equal(cal.calibrationCount, 1)
  assert.equal(cal.deviceState, 'calibrating')
  assert.ok(Math.abs(cal.estimatedAngleDeg) < 0.5, `Expected 0° after calibration, got ${cal.estimatedAngleDeg}°`)
  assert.equal(cal.oled.statusBadge, 'CAL')
  assert.match(cal.oled.lines.join(' '), /CALIBRATING/)
})

test('angle normalization and 12-bit AS5600 wraparound handle ±180° and 4095→0 cleanly', () => {
  assert.equal(normalizeAngle180(190), -170)
  assert.equal(normalizeAngle180(-190), 170)
  assert.equal(shortestAngleDeltaDeg(-175, 175), 10)
  assert.equal(shortestAngleDeltaDeg(175, -175), -10)

  // Exact match to genu_sensor_math.h genuAngleDelta across 4095 -> 0 rollover
  assert.equal(wrapDelta12Bit(10, 4090), 16)
  assert.equal(wrapDelta12Bit(4090, 10), -16)

  // Resistance mapping with zero offset near 4000 wrapping cleanly across 4095 -> 0
  const lvl1 = raw12BitToResistanceLevel(4080, 4000)
  assert.equal(lvl1.level, 1)
  const lvl2 = raw12BitToResistanceLevel(350, 4000) // delta = 446 counts ≈ 39.2° -> Level 2
  assert.equal(lvl2.level, 2)

  // Every resistance level 1..12 round-trips cleanly
  for (let lvl = 1; lvl <= 12; lvl++) {
    const shaftDeg = resistanceLevelToShaftDeg(lvl, 3900)
    const raw = Math.round((shaftDeg / 360) * 4096) % 4096
    const mapped = raw12BitToResistanceLevel(raw, 3900)
    assert.equal(mapped.level, lvl, `Level ${lvl} round-trip failed (raw=${raw}, got ${mapped.level})`)
  }
})

test('AS5600 magnet status rejects missing/weak/strong magnet and never claims torque', () => {
  const base = createInitialGenuFlexState({ noisePercent: 0 })
  const missingMag = stepGenuFlexSimulation(
    { ...base, faults: { ...base.faults, magnetFault: 'missing' } },
    50,
  )
  assert.equal(missingMag.as5600.valid, false)
  assert.equal(missingMag.as5600.resistanceLevel, null)
  assert.equal(missingMag.as5600.statusByte & 0x20, 0)

  const weakMag = stepGenuFlexSimulation(
    { ...base, faults: { ...base.faults, magnetFault: 'weak' } },
    50,
  )
  assert.equal(weakMag.as5600.valid, false)
  assert.equal(weakMag.as5600.resistanceLevel, null)
  assert.ok((weakMag.as5600.statusByte & 0x10) !== 0)
})

test('repetition detection uses hysteresis, rejects too-fast jitter, and invalidates on sensor fault', () => {
  let st = createInitialGenuFlexState({
    noisePercent: 0,
    filterAlpha: 0.88,
    minRepDurationMs: 500,
    minValidRomDeg: 30,
  })
  st = { ...st, exerciseRunning: true, exercisePaused: false }

  // 1. Start extended (12°) to enter ready_low
  st = { ...st, targetKneeAngleDeg: 12 }
  for (let i = 0; i < 15; i++) st = stepGenuFlexSimulation(st, 50)
  assert.equal(st.repPhase, 'ready_low')

  // 2. Flex to 95° (>= 72 + 2) -> flexed_high
  st = { ...st, targetKneeAngleDeg: 95 }
  for (let i = 0; i < 15; i++) st = stepGenuFlexSimulation(st, 50)
  assert.equal(st.repPhase, 'flexed_high')

  // 3. Return to 12° (<= 22 - 2) after >500 ms -> repCount increments & repHistory records ROM
  st = { ...st, targetKneeAngleDeg: 12 }
  for (let i = 0; i < 15; i++) st = stepGenuFlexSimulation(st, 50)
  assert.equal(st.repCount, 1)
  assert.equal(st.repHistory.length, 1)
  assert.ok(st.repHistory[0].romDeg >= 65, `Expected rep ROM >= 65°, got ${st.repHistory[0].romDeg}°`)

  // 4. Jitter near high threshold (70° <-> 75°) must NOT trigger a rep
  st = { ...st, targetKneeAngleDeg: 75 }
  for (let i = 0; i < 8; i++) st = stepGenuFlexSimulation(st, 50)
  st = { ...st, targetKneeAngleDeg: 68 }
  for (let i = 0; i < 8; i++) st = stepGenuFlexSimulation(st, 50)
  assert.equal(st.repCount, 1)

  // 5. Disconnect Shin IMU mid-rep invalidates repPhase to idle
  st = stepGenuFlexSimulation(
    { ...st, faults: { ...st.faults, shinImuDisconnected: true } },
    50,
  )
  assert.equal(st.repPhase, 'idle')
})

test('power state, TP4056 USB-C safety interlock & GPIO0 battery divider behave accurately', () => {
  const base = createInitialGenuFlexState()
  const divFull = computeBatteryDividerAdc(4.2, true)
  assert.equal(divFull.dividerVolts, 2.1)
  assert.ok(divFull.adcRaw > 2500 && divFull.adcRaw < 2700)
  assert.equal(batteryVoltsToPercent(4.2), 100)
  assert.equal(batteryVoltsToPercent(3.0), 0)

  // Simultaneous USB-C charge + Power ON raises safety conflict
  const conflict = stepGenuFlexSimulation({ ...base, powerOn: true, usbCharging: true }, 50)
  assert.equal(conflict.chargePowerConflict, true)

  // Switching Power OFF clears conflict, zeros 3.3V rail, turns OLED & LED off
  const off = stepGenuFlexSimulation({ ...conflict, powerOn: false }, 50)
  assert.equal(off.chargePowerConflict, false)
  assert.equal(off.regulator3v3Volts, 0)
  assert.equal(off.deviceState, 'off')
  assert.equal(off.statusLedOn, false)
  assert.equal(off.oled.powered, false)
  assert.equal(off.vbatAdcRaw, 0)
})

test('IoT scenarios, offline ring buffering, connection loss recovery, JSON telemetry & 18-byte BLE v1 frame', () => {
  let st = createInitialGenuFlexState({ noisePercent: 0 })
  st = { ...st, exerciseRunning: true, exercisePaused: false }

  // Switch to Offline and run 4.5 s -> samples buffer locally without syncing
  st = setGenuFlexIoTScenario(st, 'offline')
  assert.equal(st.iot.wifiConnected, false)
  for (let i = 0; i < 45; i++) st = stepGenuFlexSimulation(st, 100)
  assert.ok(st.iot.localBuffer.length >= 4, `Expected >=4 buffered samples offline, got ${st.iot.localBuffer.length}`)
  assert.equal(st.iot.syncedCount, 0)
  assert.equal(st.iot.lastPacket?.torqueNm, null)
  assert.equal(st.iot.lastPacket?.simulated, true)

  // Reconnect via Client Wi-Fi and flush local buffer
  st = setGenuFlexIoTScenario(st, 'client_wifi')
  st = syncGenuFlexLocalBuffer(st)
  assert.equal(st.iot.wifiConnected, true)
  assert.equal(st.iot.localBuffer.length, 0)
  assert.ok(st.iot.syncedCount >= 4)

  // Simulate connection drop on Home Wi-Fi -> queues again
  st = setGenuFlexIoTScenario(st, 'home_wifi')
  st = { ...st, iot: { ...st.iot, connectionDropped: true } }
  for (let i = 0; i < 25; i++) st = stepGenuFlexSimulation(st, 100)
  assert.ok(st.iot.localBuffer.length >= 2)

  // Verify 18-byte GENU BLE v1 binary frame matches genu_protocol.h layout
  const frame = encodeGenuBleV1Frame({
    sequence: 42,
    uptimeMs: 12345,
    angleDeg: 65.5,
    reps: 8,
    resistanceLevel: 4,
    direction: 'flexion',
    batteryPercent: 85,
    simulated: true,
  })
  assert.equal(frame.length, 18)
  assert.equal(frame[0], 0x47) // Magic 'G'
  assert.equal(frame[1], 1) // Version 1
  const view = new DataView(frame.buffer)
  assert.equal(view.getUint16(2, true), 42)
  assert.equal(view.getUint32(4, true), 12345)
  assert.equal(view.getInt16(8, true), 6550)
  assert.equal(view.getInt16(10, true), 0) // torque unused
  assert.equal(view.getUint16(12, true), 8)
  assert.equal(frame[14], 4)
  assert.equal(frame[15], 1) // flexion
  assert.equal(frame[16], 85)
  // Flags: bit0(1) + bit2(4) + bit3(8) + bit4(16) + bit7(128) = 157 (bit1 torque MUST be 0!)
  assert.equal(frame[17], 1 | 4 | 8 | 16 | 128)
})

test('OLED display, dashboard synchronization, serial output, 15 curriculum stages, schematic & 3D wiring are complete', () => {
  let st = createInitialGenuFlexState({ noisePercent: 0 })
  st = { ...st, targetKneeAngleDeg: 65, targetResistanceLevel: 4, exerciseRunning: true }
  for (let i = 0; i < 30; i++) st = stepGenuFlexSimulation(st, 50)

  assert.equal(st.oled.powered, true)
  assert.equal(st.oled.lines[0], 'GENU-FLEX')
  assert.match(st.oled.lines[1], /^ANGLE: \d+ DEG$/)
  assert.match(st.oled.lines[2], /^REP: \d{2}\/15$/)
  assert.match(st.oled.lines[3], /^LEVEL: 04$/)
  assert.match(st.oled.lines[4], /^BAT: \d{2,3}%$/)
  assert.ok(st.history.length > 20)
  assert.ok(st.romDeg >= 25)

  const serialBoot = formatGenuFlexSerialLine(st, true)
  const serialTick = formatGenuFlexSerialLine(st, false)
  assert.match(serialBoot, /115200 baud/)
  assert.match(serialTick, /ANG=.*AS5600=.*BAT=/)

  // 15 learning stages completeness
  assert.equal(GENUFLEX_META.id, 'genu-flex')
  assert.equal(GENUFLEX_STAGES.length, 15)
  for (let i = 0; i < GENUFLEX_STAGES.length; i++) {
    const stage = GENUFLEX_STAGES[i]
    assert.equal(stage.number, i + 1)
    assert.ok(stage.objectives.length >= 1, `Stage ${stage.number} needs objectives`)
    assert.ok(stage.components.length >= 1, `Stage ${stage.number} needs components`)
    assert.ok(stage.pinoutSummary.length >= 1, `Stage ${stage.number} needs pinout summary`)
    assert.ok(stage.wiringExplanation.en.length > 20 && stage.wiringExplanation.th.length > 10)
    assert.ok(stage.algorithmExplanation.en.length > 20 && stage.algorithmExplanation.th.length > 10)
    assert.ok(stage.commonMistakes.length >= 1, `Stage ${stage.number} needs common mistakes`)
    assert.ok(stage.practicalExercise.en.length > 20)
    assert.ok(stage.arduinoCode.length > 80, `Stage ${stage.number} needs Arduino C++ example`)
  }
  assert.equal(GENUFLEX_REF_LESSON.id, 'genu-flex')

  // Vector SVG schematic
  const sch = buildGenuFlexSchematic({ alphaPct: 96, sampleHz: 20 }, 480)
  assert.match(sch.svg, /0x68/)
  assert.match(sch.svg, /0x69/)
  assert.match(sch.svg, /0x36/)
  assert.match(sch.svg, /0x3C/)
  assert.match(sch.svg, /TP4056/)
  assert.match(sch.svg, /100 kΩ/)

  // 3D hardware manifest & wire endpoint integrity
  assert.ok(GENUFLEX_PARTS.length >= 21)
  assert.ok(GENUFLEX_WIRES.length >= 35)
  for (const w of GENUFLEX_WIRES) {
    const fromPart = GENUFLEX_PART_MAP.get(w.fromPart)
    const toPart = GENUFLEX_PART_MAP.get(w.toPart)
    assert.ok(fromPart, `Unknown wire fromPart: ${w.fromPart}`)
    assert.ok(toPart, `Unknown wire toPart: ${w.toPart}`)
    assert.ok(fromPart.pins[w.fromPin], `Unknown pin ${w.fromPart}.${w.fromPin}`)
    assert.ok(toPart.pins[w.toPin], `Unknown pin ${w.toPart}.${w.toPin}`)
  }
})

test('fast slider jumps at alpha=0.99 and irregular frame rates never overshoot or corrupt calibration', () => {
  let st = createInitialGenuFlexState({ noisePercent: 12, filterAlpha: 0.99, sampleRateHz: 20 })
  // Jump 35° -> 80° at 60 FPS (16ms frames, so multiple frames skip sampling), then 0ms UI refresh
  st = { ...st, targetKneeAngleDeg: 80 }
  for (let i = 0; i < 20; i++) st = stepGenuFlexSimulation(st, 16)
  st = stepGenuFlexSimulation(st, 0)
  // Jump 80° -> 0° at mixed slow SwiftShader 125ms frames and 16ms frames
  st = { ...st, targetKneeAngleDeg: 0 }
  st = stepGenuFlexSimulation(st, 16)
  st = stepGenuFlexSimulation(st, 16)
  st = stepGenuFlexSimulation(st, 125)
  st = stepGenuFlexSimulation(st, 125)
  st = stepGenuFlexSimulation(st, 125)
  st = stepGenuFlexSimulation(st, 125)
  // Calibrate at 0° — offset must stay near 0° (never -28° overshoot!)
  st = calibrateGenuFlexBaseline(st, 0)
  assert.ok(
    Math.abs(st.zeroAngleOffsetDeg) < 2.5,
    `Expected near-zero calibration offset at 0° rest, got ${st.zeroAngleOffsetDeg}°`,
  )
  // Flex to 68° and verify filtered angle closely tracks ground truth
  st = { ...st, targetKneeAngleDeg: 68 }
  for (let i = 0; i < 30; i++) st = stepGenuFlexSimulation(st, 33)
  assert.ok(
    Math.abs(st.estimatedAngleDeg - 68) < 3.0,
    `Expected filtered estimate near 68° after calibration, got ${st.estimatedAngleDeg}°`,
  )
})

test('IoT Lab includes GENU-Flex hardware, detects Dual-MPU6050 AD0 collisions & cap polarity, and runs genuflex-lab template cleanly', () => {
  assert.equal(LAB_CATALOG.length, 50, `Expected 50 Lab catalog items, got ${LAB_CATALOG.length}`)
  for (const key of ['mpu6050-module', 'as5600-module', 'res-4k7', 'capacitor-100uf', 'capacitor-100nf']) {
    const item = LAB_CATALOG.find((c) => c.key === key)
    assert.ok(item, `Missing GENU-Flex Lab catalog item: ${key}`)
    const def = componentRegistry.get(item.definitionId)
    assert.ok(def && def.pins.length > 0, `GENU-Flex Lab item ${key} must expose clickable 3D pins`)
  }

  // GENU-Flex V1 IoT expansion (+5 devices) must be catalogued with matching registry pins
  const newIoTDevices: Record<string, string[]> = {
    'lipo-battery-3v7': ['pos', 'neg'],
    'vbat-divider-module': ['vbat_in', 'vout_adc', 'gnd'],
    'emergency-release-switch': ['sig', 'gnd'],
    'hall-detent-sensor': ['vcc', 'gnd', 'out'],
    'i2c-hub-4ch': ['vcc', 'gnd', 'sda_in', 'scl_in', 'sda_out', 'scl_out'],
  }
  for (const [key, expectedPins] of Object.entries(newIoTDevices)) {
    const item = LAB_CATALOG.find((c) => c.key === key)
    assert.ok(item, `Missing GENU-Flex V1 IoT catalog item: ${key}`)
    const def = componentRegistry.get(item.definitionId)
    assert.ok(def, `Registry definition missing for ${key}`)
    assert.deepEqual(
      def.pins.map((p) => p.id).sort(),
      [...expectedPins].sort(),
      `${key} must expose exactly the wired pins`,
    )
    assert.ok(def.specs.length >= 1, `${key} needs hardware specs for learners`)
    assert.ok(def.boundingBox.max.x > def.boundingBox.min.x, `${key} needs a valid bounding box`)
  }

  const mkComp = (id: string, definitionId: string): ComponentInstance => ({
    id,
    definitionId,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
    properties: {},
  })

  // ERC 1: Two MPU6050 modules both strapped to GND (0x68 collision) must fail ERC
  const collision = checkElectricalRules(
    [mkComp('esp32-1', 'esp32'), mkComp('mpu-1', 'mpu6050-module'), mkComp('mpu-2', 'mpu6050-module')],
    [
      { id: 'w1', fromComponentId: 'esp32-1', fromPinId: '3V3', toComponentId: 'mpu-1', toPinId: 'vcc', color: '#dc4a38' },
      { id: 'w2', fromComponentId: 'esp32-1', fromPinId: 'GND', toComponentId: 'mpu-1', toPinId: 'gnd', color: '#2c3138' },
      { id: 'w3', fromComponentId: 'esp32-1', fromPinId: 'GND', toComponentId: 'mpu-1', toPinId: 'ad0', color: '#2c3138' },
      { id: 'w4', fromComponentId: 'esp32-1', fromPinId: '3V3', toComponentId: 'mpu-2', toPinId: 'vcc', color: '#dc4a38' },
      { id: 'w5', fromComponentId: 'esp32-1', fromPinId: 'GND', toComponentId: 'mpu-2', toPinId: 'gnd', color: '#2c3138' },
      { id: 'w6', fromComponentId: 'esp32-1', fromPinId: 'GND', toComponentId: 'mpu-2', toPinId: 'ad0', color: '#2c3138' },
    ],
  )
  assert.equal(collision.safeToPower, false, 'Two MPU6050s both at 0x68 must fail ERC')
  assert.ok(collision.faults.some((f) => f.id === 'i2c-mpu-collision-0x68'))

  // ERC 2: Reversed 100 µF electrolytic capacitor must fail ERC
  const revCap = checkElectricalRules(
    [mkComp('esp32-1', 'esp32'), mkComp('cap-1', 'capacitor-100uf')],
    [
      { id: 'c1', fromComponentId: 'esp32-1', fromPinId: 'GND', toComponentId: 'cap-1', toPinId: 'pos', color: '#2c3138' },
      { id: 'c2', fromComponentId: 'esp32-1', fromPinId: '3V3', toComponentId: 'cap-1', toPinId: 'neg', color: '#dc4a38' },
    ],
  )
  assert.equal(revCap.safeToPower, false, 'Reversed 100 uF capacitor must fail ERC')

  // ERC 3: 5V VIN into 3.3V AS5600 must fail ERC
  const overvoltAs = checkElectricalRules(
    [mkComp('esp32-1', 'esp32'), mkComp('as-1', 'as5600-module')],
    [
      { id: 'a1', fromComponentId: 'esp32-1', fromPinId: 'VIN', toComponentId: 'as-1', toPinId: 'vcc', color: '#dc4a38' },
      { id: 'a2', fromComponentId: 'esp32-1', fromPinId: 'GND', toComponentId: 'as-1', toPinId: 'gnd', color: '#2c3138' },
    ],
  )
  assert.equal(overvoltAs.safeToPower, false, '5V VIN wired to AS5600 must fail ERC')

  // Full GENU-Flex Lab template passes ERC cleanly on BOTH Classic ESP32 & ESP32-C3 and energizes I2C sensors
  const gfTpl = SANDBOX_TEMPLATES.find((t) => t.id === 'genuflex-lab')
  assert.ok(gfTpl, 'genuflex-lab template must exist in SANDBOX_TEMPLATES')
  const ercClassic = checkElectricalRules(gfTpl.components, gfTpl.wires, 'esp32-wroom-32')
  assert.equal(ercClassic.safeToPower, true, `Classic ERC failed: ${JSON.stringify(ercClassic.faults)}`)
  assert.equal(ercClassic.errorCount, 0)
  const ercC3 = checkElectricalRules(gfTpl.components, gfTpl.wires, 'esp32-c3')
  assert.equal(ercC3.safeToPower, true, `C3 ERC failed: ${JSON.stringify(ercC3.faults)}`)
  assert.equal(ercC3.errorCount, 0)

  const live = evaluateSandboxCircuit(
    gfTpl.components,
    gfTpl.wires,
    gfTpl.defaultGpioModes,
    gfTpl.defaultGpioPwm,
    100,
    true,
    true,
  )
  assert.equal(live.componentStates['mpu-thigh']?.energized, true)
  assert.equal(live.componentStates['mpu-shin']?.energized, true)
  assert.equal(live.componentStates['as5600-1']?.energized, true)
  assert.equal(live.componentStates['cap-100uf']?.energized, true)
  assert.equal(live.componentStates['led-status']?.energized, true)
})

/** Runs one complete low -> high -> low knee cycle (~2.2 s) to register one valid rep */
function runRepCycle(state: GenuFlexSimState, ms = 50): GenuFlexSimState {
  let st: GenuFlexSimState = { ...state, targetKneeAngleDeg: 12 }
  for (let i = 0; i < 15; i++) st = stepGenuFlexSimulation(st, ms)
  st = { ...st, targetKneeAngleDeg: 95 }
  for (let i = 0; i < 15; i++) st = stepGenuFlexSimulation(st, ms)
  st = { ...st, targetKneeAngleDeg: 12 }
  for (let i = 0; i < 15; i++) st = stepGenuFlexSimulation(st, ms)
  return st
}

test('Notion V1 training values fall back to null (never 0°) whenever an IMU is faulty or powered off', () => {
  const healthy = createInitialGenuFlexState({ noisePercent: 0 })
  assert.equal(healthy.kneeAngleDeg, 35)
  assert.equal(healthy.angularVelocityDegS, 0)
  assert.equal(healthy.movementPhase, 'still')

  const noThigh = stepGenuFlexSimulation(
    { ...healthy, faults: { ...healthy.faults, thighImuDisconnected: true } },
    50,
  )
  assert.equal(noThigh.kneeAngleDeg, null, 'Knee angle must be null, never a fabricated 0°')
  assert.equal(noThigh.angularVelocityDegS, null)
  assert.equal(noThigh.movementPhase, 'unknown')
  assert.equal(noThigh.currentHoldS, null)
  assert.equal(noThigh.sensorStatus.thigh_imu, 'error')
  assert.ok(noThigh.activeAlerts.includes('THIGH_IMU_ERROR'))
  assert.ok(noThigh.errorCodes.includes('THIGH_IMU_ERROR'))
  // Ground-truth kinematics stay available for teaching, but are never exposed as measurements
  assert.ok(noThigh.groundTruth.kneeAngleDeg > 0)

  const conflict = stepGenuFlexSimulation(
    { ...healthy, faults: { ...healthy.faults, ad0AddressConflict: true } },
    50,
  )
  assert.equal(conflict.kneeAngleDeg, null)
  assert.equal(conflict.angularVelocityDegS, null)
  assert.equal(conflict.sensorStatus.thigh_imu, 'error')
  assert.equal(conflict.sensorStatus.shank_imu, 'error')

  const off = stepGenuFlexSimulation({ ...healthy, powerOn: false }, 50)
  assert.equal(off.kneeAngleDeg, null)
  assert.equal(off.angularVelocityDegS, null)
  assert.equal(off.movementPhase, 'unknown')
  assert.deepEqual(off.sensorStatus, {
    thigh_imu: 'unavailable',
    shank_imu: 'unavailable',
    dial: 'unavailable',
    battery_adc: 'unavailable',
  })
})

test('rep metrics stay null before the first valid rep, then report ROM, duration, peak speed and cadence from 2+ reps', () => {
  let st: GenuFlexSimState = createInitialGenuFlexState({ noisePercent: 0, filterAlpha: 0.9 })
  st = { ...st, exerciseRunning: true }
  assert.equal(st.lastRepRomDeg, null)
  assert.equal(st.lastRepDurationS, null)
  assert.equal(st.lastRepPeakSpeedDegS, null)
  assert.equal(st.recentCadenceRpm, null)

  st = runRepCycle(st)
  assert.equal(st.repCount, 1)
  assert.ok(st.lastRepRomDeg !== null && st.lastRepRomDeg >= 65, `ROM too small: ${st.lastRepRomDeg}`)
  assert.ok(st.lastRepDurationS !== null && st.lastRepDurationS >= 0.5, `Duration too small: ${st.lastRepDurationS}`)
  assert.ok(
    st.lastRepPeakSpeedDegS !== null && st.lastRepPeakSpeedDegS > 0,
    `Peak speed must be recorded: ${st.lastRepPeakSpeedDegS}`,
  )
  assert.equal(st.recentCadenceRpm, null, 'Cadence needs at least 2 consecutive valid reps')
  assert.equal(st.cadenceStreakDurationsS.length, 1)

  st = runRepCycle(st)
  assert.equal(st.repCount, 2)
  assert.equal(st.cadenceStreakDurationsS.length, 2)
  const streakSum = st.cadenceStreakDurationsS.reduce((acc, v) => acc + v, 0)
  const expectedCadence = Math.round((60 * 2) / streakSum * 10) / 10
  assert.equal(st.recentCadenceRpm, expectedCadence, 'Cadence must equal 60 * n / Σ(T)')
  assert.ok(st.recentCadenceRpm !== null && st.recentCadenceRpm > 5 && st.recentCadenceRpm < 120)

  st = runRepCycle(st)
  assert.equal(st.repCount, 3)
  assert.equal(st.cadenceStreakDurationsS.length, 3, 'Streak keeps the rolling window of completed reps')

  // Pausing invalidates the in-progress rep and clears the cadence streak
  const paused = stepGenuFlexSimulation({ ...st, exercisePaused: true }, 50)
  assert.equal(paused.recentCadenceRpm, null)
  assert.equal(paused.cadenceStreakDurationsS.length, 0)
  assert.equal(paused.repPhase, 'idle')

  // Changing resistance level mid-session clears the cadence streak too
  const resistanceChanged = stepGenuFlexSimulation({ ...st, targetResistanceLevel: 7 }, 50)
  assert.equal(resistanceChanged.recentCadenceRpm, null)
  assert.equal(resistanceChanged.cadenceStreakDurationsS.length, 0)

  // IMU loss clears the streak and never keeps stale cadence
  const imuLost = stepGenuFlexSimulation(
    { ...st, faults: { ...st.faults, shinImuDisconnected: true } },
    50,
  )
  assert.equal(imuLost.recentCadenceRpm, null)
  assert.equal(imuLost.cadenceStreakDurationsS.length, 0)
})

test('current_hold_s accumulates only while training inside the target window, then raises the HOLD alert', () => {
  let st: GenuFlexSimState = createInitialGenuFlexState({
    noisePercent: 0,
    filterAlpha: 0.9,
    targetAngleDeg: 90,
    toleranceDeg: 5,
    holdSpeedLimitDegS: 6,
    holdConfirmS: 0.5,
  })
  st = { ...st, targetKneeAngleDeg: 90, exerciseRunning: true }

  let steps = 0
  while (!st.isHoldingTarget && steps < 120) {
    st = stepGenuFlexSimulation(st, 50)
    steps += 1
    assert.equal(st.sessionStatus, 'training')
  }
  assert.equal(st.isHoldingTarget, true, 'Hold must confirm after holdConfirmS')
  assert.ok(st.currentHoldS !== null && st.currentHoldS >= 0.5)
  assert.ok(st.activeAlerts.includes('HOLD'))
  assert.equal(st.errorCodes.includes('HOLD'), false, 'HOLD is informational, not an error code')

  // Leaving the target window resets the hold timer immediately
  const outside = stepGenuFlexSimulation({ ...st, targetKneeAngleDeg: 20 }, 50)
  assert.equal(outside.currentHoldS, 0)
  assert.equal(outside.isHoldingTarget, false)
  assert.equal(outside.activeAlerts.includes('HOLD'), false)

  // Paused training never accumulates hold time
  const paused = stepGenuFlexSimulation({ ...st, exercisePaused: true }, 50)
  assert.equal(paused.currentHoldS, 0)
  assert.equal(paused.isHoldingTarget, false)

  // Disabled target angle => current_hold_s is null (metric not applicable)
  const noTarget = createInitialGenuFlexState({ noisePercent: 0, targetAngleDeg: null })
  assert.equal(noTarget.currentHoldS, null)
  let noTargetRun: GenuFlexSimState = { ...noTarget, exerciseRunning: true, targetKneeAngleDeg: 90 }
  for (let i = 0; i < 20; i++) noTargetRun = stepGenuFlexSimulation(noTargetRun, 50)
  assert.equal(noTargetRun.currentHoldS, null)
  assert.equal(noTargetRun.isHoldingTarget, false)

  // IMU fault => null, not a frozen hold value
  const imuFault = stepGenuFlexSimulation(
    { ...st, faults: { ...st.faults, shinImuDisconnected: true } },
    50,
  )
  assert.equal(imuFault.currentHoldS, null)
  assert.equal(imuFault.isHoldingTarget, false)
})

test('movement_phase reports flexion / extension / still / unknown with a 3.5 °/s deadband', () => {
  let st: GenuFlexSimState = createInitialGenuFlexState({ noisePercent: 0, filterAlpha: 0.9 })
  const phases = new Set<string>([st.movementPhase])
  assert.equal(st.movementPhase, 'still')

  st = { ...st, targetKneeAngleDeg: 110 }
  for (let i = 0; i < 10; i++) {
    st = stepGenuFlexSimulation(st, 50)
    phases.add(st.movementPhase)
  }
  assert.equal(st.movementPhase, 'flexion', 'Flexing knee must report flexion')
  assert.ok(st.angularVelocityDegS !== null && st.angularVelocityDegS > 3.5)

  st = { ...st, targetKneeAngleDeg: 2 }
  for (let i = 0; i < 10; i++) {
    st = stepGenuFlexSimulation(st, 50)
    phases.add(st.movementPhase)
  }
  assert.equal(st.movementPhase, 'extension', 'Extending knee must report extension')
  assert.ok(st.angularVelocityDegS !== null && st.angularVelocityDegS < -3.5)

  for (let i = 0; i < 15; i++) st = stepGenuFlexSimulation(st, 50)
  assert.equal(st.movementPhase, 'still', 'Settled knee must be reported as still')
  assert.ok(Math.abs(st.angularVelocityDegS ?? 0) <= 3.5)
  assert.deepEqual([...phases].sort(), ['extension', 'flexion', 'still'])

  const unknown = stepGenuFlexSimulation(
    { ...st, faults: { ...st.faults, thighImuDisconnected: true } },
    50,
  )
  assert.equal(unknown.movementPhase, 'unknown')
})

test('session_active_s counts only unpaused training time and each session start allocates a fresh session id', () => {
  let st: GenuFlexSimState = createInitialGenuFlexState({ noisePercent: 0, filterAlpha: 0.9 })
  assert.equal(st.sessionActiveS, 0)
  assert.equal(st.sessionId, null)

  st = { ...st, targetKneeAngleDeg: 90, exerciseRunning: true }
  for (let i = 0; i < 20; i++) st = stepGenuFlexSimulation(st, 50)
  assert.equal(st.sessionId, 'sess-00001')
  assert.equal(st.sessionActiveS, 1)
  assert.equal(st.sessionStatus, 'training')

  // Paused time must NOT accumulate (including hold time)
  const pausedAt = st.sessionActiveS
  let paused: GenuFlexSimState = { ...st, exercisePaused: true }
  for (let i = 0; i < 20; i++) paused = stepGenuFlexSimulation(paused, 50)
  assert.equal(paused.sessionActiveS, pausedAt)
  assert.equal(paused.sessionStatus, 'paused')

  // Resuming continues counting from the same value
  let resumed: GenuFlexSimState = { ...paused, exercisePaused: false }
  for (let i = 0; i < 10; i++) resumed = stepGenuFlexSimulation(resumed, 50)
  assert.equal(resumed.sessionActiveS, pausedAt + 0.5)

  // A new session after completion restarts counters and gets the next session id
  const completed: GenuFlexSimState = { ...resumed, exerciseRunning: false, sessionStatus: 'completed' }
  let next: GenuFlexSimState = { ...completed, exerciseRunning: true }
  next = stepGenuFlexSimulation(next, 50)
  assert.equal(next.sessionId, 'sess-00002')
  assert.equal(next.repCount, 0)
  assert.ok(next.sessionActiveS < 0.2, `New session must restart accumulation, got ${next.sessionActiveS}s`)
})

test('battery_pct follows the monotonic Li-Po lookup curve while ADC faults and charging are reported honestly', () => {
  const curve: Array<[number, number]> = [
    [3.0, 0],
    [3.3, 8],
    [3.5, 18],
    [3.65, 32],
    [3.75, 50],
    [3.85, 68],
    [3.95, 82],
    [4.05, 92],
    [4.2, 100],
  ]
  for (const [volts, pct] of curve) {
    assert.equal(batteryVoltsToPercent(volts), pct, `${volts} V must map to ${pct}%`)
  }
  // Monotonic and clamped at both ends
  let prev = -1
  for (let v = 3.0; v <= 4.2 + 1e-9; v += 0.02) {
    const pct = batteryVoltsToPercent(v)
    assert.ok(pct >= prev, 'Curve must be monotonic')
    prev = pct
  }
  assert.equal(batteryVoltsToPercent(2.7), 0)
  assert.equal(batteryVoltsToPercent(4.4), 100)

  const base = createInitialGenuFlexState({ noisePercent: 0 })
  const adcFault = stepGenuFlexSimulation(
    { ...base, faults: { ...base.faults, batteryAdcFault: true } },
    50,
  )
  assert.equal(adcFault.batteryVoltageV, null)
  assert.equal(adcFault.batteryPct, null)
  assert.equal(adcFault.batterySampleTimestampMs, null)
  assert.equal(adcFault.sensorStatus.battery_adc, 'unavailable')
  assert.ok(adcFault.activeAlerts.includes('BATTERY_ADC_UNAVAILABLE'))

  const low = stepGenuFlexSimulation(
    { ...base, groundTruth: { ...base.groundTruth, batteryVolts: 3.5 } },
    50,
  )
  assert.equal(low.batteryPct, 18)
  assert.ok(low.activeAlerts.includes('LOW_BATTERY'))
  assert.equal(low.activeAlerts.includes('CRITICAL_BATTERY'), false)

  const critical = stepGenuFlexSimulation(
    { ...base, groundTruth: { ...base.groundTruth, batteryVolts: 3.32 } },
    50,
  )
  assert.equal(critical.batteryPct, 9)
  assert.ok(critical.activeAlerts.includes('CRITICAL_BATTERY'))
  assert.equal(critical.activeAlerts.includes('LOW_BATTERY'), false, 'Critical battery replaces low battery')

  const charging = stepGenuFlexSimulation({ ...base, usbCharging: true }, 50)
  assert.ok(charging.activeAlerts.includes('CHARGING'))
  assert.equal(charging.errorCodes.includes('CHARGING'), false)
})

test('computeGenuFlexDashboardSummary averages only valid completed reps and reports incomplete data', () => {
  const empty = computeGenuFlexDashboardSummary([], 0)
  assert.deepEqual(empty, {
    avg_rep_rom_deg: null,
    max_rep_rom_deg: null,
    avg_rep_duration_s: null,
    valid_rep_count: 0,
    data_incomplete: false,
  })

  const reps = [
    { repNumber: 1, timestampMs: 1000, durationMs: 1500, minAngleDeg: 10, maxAngleDeg: 90, romDeg: 80, resistanceLevel: 4, peakSpeedDegS: 120 },
    { repNumber: 2, timestampMs: 4000, durationMs: 2000, minAngleDeg: 12, maxAngleDeg: 82, romDeg: 70, resistanceLevel: 4, peakSpeedDegS: 98 },
    // Invalid records (zero ROM / zero duration) must be excluded from the summary
    { repNumber: 3, timestampMs: 7000, durationMs: 0, minAngleDeg: 30, maxAngleDeg: 31, romDeg: 1, resistanceLevel: 4, peakSpeedDegS: 12 },
  ]
  const summary = computeGenuFlexDashboardSummary(reps, 0)
  assert.equal(summary.avg_rep_rom_deg, 75)
  assert.equal(summary.max_rep_rom_deg, 80)
  assert.equal(summary.avg_rep_duration_s, 1.75)
  assert.equal(summary.valid_rep_count, 2)
  assert.equal(summary.data_incomplete, false)

  const lossy = computeGenuFlexDashboardSummary(reps, 3)
  assert.equal(lossy.data_incomplete, true, 'Ring-buffer overflow means the summary is incomplete')

  const flagged = computeGenuFlexDashboardSummary(reps, 0, true)
  assert.equal(flagged.data_incomplete, true)
})

test('V1 Logical JSON snapshot mirrors the exact Notion schema and 12 system info fields', () => {
  const st = createInitialGenuFlexState({ noisePercent: 0 })
  const snapshot = buildGenuFlexV1Snapshot(st, 'snapshot')
  assert.deepEqual(Object.keys(snapshot), [
    'schema_version',
    'message_type',
    'device_id',
    'boot_id',
    'session_id',
    'seq',
    'timestamp_ms',
    'leg_side',
    'knee_angle_deg',
    'rep_count',
    'last_rep_rom_deg',
    'last_rep_duration_s',
    'resistance_level',
    'angular_velocity_deg_s',
    'current_hold_s',
    'movement_phase',
    'recent_cadence_rpm',
    'last_rep_peak_speed_deg_s',
    'session_active_s',
    'battery_voltage_v',
    'battery_pct',
    'session_status',
    'calibration_status',
    'sensor_status',
    'error_codes',
    'battery_sample_timestamp_ms',
  ])
  assert.equal(snapshot.schema_version, 1)
  assert.equal(snapshot.message_type, 'snapshot')
  assert.equal(snapshot.device_id, '11111111-1111-4111-8111-111111111111')
  assert.equal(snapshot.boot_id, 'boot-00001')
  assert.equal(snapshot.session_id, null)
  assert.equal(snapshot.leg_side, 'left')
  assert.equal(snapshot.session_status, 'idle')
  assert.equal(snapshot.calibration_status, 'calibrated')
  assert.deepEqual(Object.keys(snapshot.sensor_status).sort(), [
    'battery_adc',
    'dial',
    'shank_imu',
    'thigh_imu',
  ])
  assert.ok(Array.isArray(snapshot.error_codes))

  const repCompleted = buildGenuFlexV1Snapshot(st, 'rep_completed')
  assert.equal(repCompleted.message_type, 'rep_completed')
  // Snapshot is a plain deep copy: mutating it must not corrupt live state
  repCompleted.error_codes.push('LOW_BATTERY')
  repCompleted.sensor_status.dial = 'error'
  assert.equal(st.errorCodes.includes('LOW_BATTERY'), false)
  assert.equal(st.sensorStatus.dial, 'ok')

  // Live state keeps its own snapshot in sync with telemetry sequence & sim clock
  const stepped = stepGenuFlexSimulation(st, 50)
  assert.equal(stepped.v1Snapshot.seq, stepped.telemetrySequence)
  assert.equal(stepped.v1Snapshot.timestamp_ms, Math.round(stepped.simTimeMs))
})

test('changing leg_side ends the session and requires re-calibration, and a power cycle regenerates boot_id', () => {
  let st: GenuFlexSimState = createInitialGenuFlexState({ noisePercent: 0, filterAlpha: 0.9 })
  st = { ...st, targetKneeAngleDeg: 90, exerciseRunning: true }
  for (let i = 0; i < 20; i++) st = stepGenuFlexSimulation(st, 50)
  assert.equal(st.sessionId, 'sess-00001')
  assert.equal(st.calibrationStatus, 'calibrated')

  const sameSide = setGenuFlexLegSide(st, 'left')
  assert.equal(sameSide, st, 'Selecting the same leg side must be a no-op')

  const switched = setGenuFlexLegSide(st, 'right')
  assert.equal(switched.legSide, 'right')
  assert.equal(switched.sessionId, null)
  assert.equal(switched.sessionStatus, 'idle')
  assert.equal(switched.exerciseRunning, false)
  assert.equal(switched.calibrationStatus, 'not_calibrated')
  assert.equal(switched.calibrated, false)
  assert.equal(switched.repCount, 0)
  assert.equal(switched.recentCadenceRpm, null)
  assert.ok(switched.activeAlerts.includes('CALIBRATION_REQUIRED'))
  assert.ok(switched.errorCodes.includes('CALIBRATION_REQUIRED'))

  const boot1 = st.bootId
  const off = stepGenuFlexSimulation({ ...st, powerOn: false }, 50)
  assert.equal(off.bootId, boot1, 'Powering down keeps the current boot id')
  const rebooted = stepGenuFlexSimulation({ ...off, powerOn: true }, 50)
  assert.notEqual(rebooted.bootId, boot1, 'Power cycle must regenerate boot_id')
  assert.equal(rebooted.bootId, 'boot-00002')
  assert.equal(rebooted.bootCount, 2)
  assert.equal(rebooted.sessionId, null)
})

test('dataStale flips only after 3 s without a heartbeat and marks every live sensor stale', () => {
  let st: GenuFlexSimState = createInitialGenuFlexState({ noisePercent: 0 })
  st = { ...st, iot: { ...st.iot, connectionDropped: true } }
  for (let i = 0; i < 11; i++) st = stepGenuFlexSimulation(st, 250)
  assert.equal(st.disconnectedElapsedMs, 2750)
  assert.equal(st.dataStale, false)
  assert.equal(st.sensorStatus.thigh_imu, 'ok')

  st = stepGenuFlexSimulation(st, 250)
  assert.equal(st.disconnectedElapsedMs, 3000)
  assert.equal(st.dataStale, true)
  assert.ok(st.activeAlerts.includes('STALE_DATA'))
  assert.equal(st.sensorStatus.thigh_imu, 'stale')
  assert.equal(st.sensorStatus.battery_adc, 'stale')

  // Reconnecting clears staleness and restores live sensor status
  const reconnected = stepGenuFlexSimulation({ ...st, iot: { ...st.iot, connectionDropped: false } }, 50)
  assert.equal(reconnected.dataStale, false)
  assert.equal(reconnected.disconnectedElapsedMs, 0)
  assert.equal(reconnected.sensorStatus.thigh_imu, 'ok')
  assert.equal(reconnected.activeAlerts.includes('STALE_DATA'), false)

  // Offline scenario alone is not "stale" until the 3 s threshold is crossed
  let offline: GenuFlexSimState = createInitialGenuFlexState({ noisePercent: 0 })
  offline = setGenuFlexIoTScenario(offline, 'offline')
  offline = stepGenuFlexSimulation(offline, 50)
  assert.equal(offline.dataStale, false)
  assert.ok(offline.activeAlerts.includes('OFFLINE'))
})

test('the 20 Notion alerts catalog is complete and error codes only carry warning/error severities', () => {
  assert.equal(GENUFLEX_ALERT_CATALOG.length, 20)
  const codes = GENUFLEX_ALERT_CATALOG.map((a) => a.code)
  assert.equal(new Set(codes).size, 20, 'Every alert code must be unique')
  for (const entry of GENUFLEX_ALERT_CATALOG) {
    assert.ok(entry.titleEn.length > 0 && entry.titleTh.length > 0, `${entry.code} needs EN/TH titles`)
    assert.ok(entry.meaningTh.length > 5, `${entry.code} needs a Thai explanation`)
    assert.ok(['info', 'warning', 'error'].includes(entry.severity), `${entry.code} has an invalid severity`)
  }

  const base = createInitialGenuFlexState({ noisePercent: 0 })
  assert.deepEqual(base.activeAlerts, [], 'An idle, healthy boot has no active alert')
  assert.ok(base.activeAlerts.every((c) => codes.includes(c)), 'Active alerts must come from the catalog')
  assert.equal(base.errorCodes.includes('READY'), false, 'Info alerts must never be error codes')

  // A live training session reports its informational alerts without raising error codes
  let training: GenuFlexSimState = { ...base, targetKneeAngleDeg: 90, exerciseRunning: true }
  for (let i = 0; i < 20; i++) training = stepGenuFlexSimulation(training, 50)
  assert.equal(training.sessionStatus, 'training')
  assert.ok(training.activeAlerts.includes('TRAINING'))
  assert.ok(training.activeAlerts.includes('HOLD'))
  assert.ok(training.activeAlerts.every((c) => codes.includes(c)))
  assert.equal(training.errorCodes.includes('TRAINING'), false)
  assert.equal(training.errorCodes.includes('HOLD'), false)
  const emergency = stepGenuFlexSimulation(
    { ...training, faults: { ...training.faults, emergencyRelease: true } },
    50,
  )
  assert.equal(emergency.exerciseRunning, false)
  assert.equal(emergency.sessionStatus, 'error')
  assert.equal(emergency.repPhase, 'idle')
  assert.equal(emergency.recentCadenceRpm, null)
  assert.ok(emergency.activeAlerts.includes('EMERGENCY_RELEASE'))
  assert.ok(emergency.errorCodes.includes('EMERGENCY_RELEASE'))

  // RESISTANCE_NOT_LOCKED nulls the resistance level without touching the IMUs
  const unlocked = stepGenuFlexSimulation(
    { ...base, faults: { ...base.faults, resistanceNotLocked: true } },
    50,
  )
  assert.equal(unlocked.resistanceLevel, null)
  assert.ok(unlocked.activeAlerts.includes('RESISTANCE_NOT_LOCKED'))
  assert.ok(unlocked.errorCodes.includes('RESISTANCE_NOT_LOCKED'))
  assert.equal(unlocked.kneeAngleDeg, 35, 'Dial state must not blank healthy IMU angles')

  // Calibration failure blocks training with a dedicated error
  const calibFailed = stepGenuFlexSimulation(
    { ...base, faults: { ...base.faults, calibrationFailed: true } },
    50,
  )
  assert.equal(calibFailed.calibrationStatus, 'failed')
  assert.ok(calibFailed.activeAlerts.includes('CALIBRATION_FAILED'))
  assert.ok(calibFailed.errorCodes.includes('CALIBRATION_FAILED'))
})

test('Lesson 23 GENU-Flex V1 wearable metadata exposes bilingual copy, 5 wear steps and 13 part zones', () => {
  assert.equal(GENUFLEX_V1_META.id, 'genu-flex-v1')
  assert.match(GENUFLEX_V1_META.title.en, /GENU-Flex V1/)
  assert.match(GENUFLEX_V1_META.title.th, /GENU-Flex V1/)
  assert.match(GENUFLEX_V1_META.cardTitle.th, /^23\./)
  assert.match(GENUFLEX_V1_META.cardTitle.en, /<br \/>/, 'Lesson card title must keep its two-line <br /> split')
  assert.equal(GENUFLEX_V1_META.category.en, 'Advanced Healthcare IoT')
  assert.equal(GENUFLEX_V1_META.difficulty.en, 'Advanced')
  assert.ok(GENUFLEX_V1_META.description.th.length > 60)
  assert.ok(GENUFLEX_V1_META.wearFitNote.en.length > 40)
  assert.match(GENUFLEX_V1_META.clinicalDisclaimer.th, /แพทย์|ผู้เชี่ยวชาญ|การรักษา/)

  // 5-step fitting & safety flow stays bilingual and focused on the right hardware zones
  assert.equal(GENUFLEX_V1_WEAR_STEPS.length, 5)
  assert.deepEqual(
    GENUFLEX_V1_WEAR_STEPS.map((step) => step.step),
    [1, 2, 3, 4, 5],
  )
  for (const step of GENUFLEX_V1_WEAR_STEPS) {
    assert.ok(step.title.en.length > 0 && step.title.th.length > 0, `Step ${step.step} needs bilingual titles`)
    assert.ok(step.instruction.th.length > 10, `Step ${step.step} needs a Thai instruction`)
    assert.ok(step.safetyCheck.en.length > 5, `Step ${step.step} needs an EN safety check`)
    assert.ok(step.focusPartIds.length > 0, `Step ${step.step} must focus at least one 3D part`)
    assert.ok(['standing', 'seated', 'xray'].includes(step.recommendedPosture))
  }

  // 13 wearable hardware zones, each with mount position, pin/bus and Notion V1 metrics
  assert.equal(GENUFLEX_V1_WEAR_PARTS.length, 13)
  assert.deepEqual(GENUFLEX_V1_WEAR_PARTS.map((part) => part.id), [
    'wear-esp32',
    'wear-i2c-hub',
    'wear-lipo',
    'wear-vbat-divider',
    'wear-oled',
    'wear-mpu-thigh',
    'wear-mpu-shin',
    'wear-as5600-knob',
    'wear-hall-detent',
    'wear-emergency-switch',
    'wear-calib-button',
    'wear-status-led',
    'wear-straps',
  ])
  for (const part of GENUFLEX_V1_WEAR_PARTS) {
    assert.ok(part.shortLabel.length > 0, `${part.id} needs a short 3D label`)
    assert.ok(part.pinOrBus.length > 0, `${part.id} needs a GPIO/I2C mapping`)
    assert.ok(part.notionMetrics.length > 0, `${part.id} must drive at least one Notion V1 metric`)
    assert.ok(part.name.en.length > 0 && part.name.th.length > 0, `${part.id} needs a bilingual name`)
    assert.ok(part.mountZone.en.length > 0 && part.mountZone.th.length > 0, `${part.id} needs a bilingual mount zone`)
    assert.ok(part.description.th.length > 5, `${part.id} needs a Thai description`)
  }

  // Every wearable part referenced by a safety step must exist in the part catalog
  const knownIds = new Set(GENUFLEX_V1_WEAR_PARTS.map((part) => part.id))
  for (const step of GENUFLEX_V1_WEAR_STEPS) {
    for (const partId of step.focusPartIds) {
      assert.ok(knownIds.has(partId), `Wear step ${step.step} references unknown part ${partId}`)
    }
  }
})

test('buildGenuFlexV1Schematic renders a complete wearable V1 SVG with all four I2C addresses and safety rails', () => {
  const schematic = buildGenuFlexV1Schematic()
  assert.ok(schematic.svg.startsWith('<svg'), 'Schematic must return a raw <svg> document')
  assert.match(schematic.svg, /viewBox="0 0 480 586"/)
  assert.equal(schematic.w, 480)
  assert.equal(schematic.h, 586)
  assert.ok(schematic.notes.length > 0, 'Schematic must ship wiring notes')

  for (const token of ['ESP32-C3', 'I2C Hub', 'Li-Po', 'TP4056', 'VBAT', 'GPIO 0', 'GPIO 2', 'GPIO 3', 'GPIO 10', 'GPIO 6']) {
    assert.ok(schematic.svg.includes(token), `Schematic must label ${token}`)
  }
  for (const address of ['0x68', '0x69', '0x36', '0x3C']) {
    assert.ok(schematic.svg.includes(address), `Schematic must show I2C address ${address}`)
  }
  assert.ok(!schematic.svg.includes('undefined'), 'Schematic must never emit undefined values')
  assert.ok(!schematic.svg.includes('NaN'), 'Schematic must never emit NaN values')

  // Live editable values must flow into the drawing, and width stays clamped to 480..560
  const custom = buildGenuFlexV1Schematic({ targetHoldDeg: 75, sampleHz: 40 })
  assert.ok(custom.svg.includes('75'), 'Custom hold target must appear in the schematic')
  assert.ok(custom.svg.includes('40'), 'Custom sample rate must appear in the schematic')
  assert.equal(buildGenuFlexV1Schematic({}, 320).w, 480)
  assert.equal(buildGenuFlexV1Schematic({}, 999).w, 560)
})

test('simulator store exposes Lesson 23 wearable posture and selected-part state without touching Lesson 22', () => {
  const store = useSimulatorStore.getState()

  // Defaults
  assert.equal(store.genuFlexWearPosture, 'standing')
  assert.equal(store.genuFlexWearSelectedPart, null)

  // The three wearable postures round-trip through the store
  for (const posture of ['seated', 'xray', 'standing'] as const) {
    store.setGenuFlexWearPosture(posture)
    assert.equal(useSimulatorStore.getState().genuFlexWearPosture, posture)
  }

  // Part inspection round-trips and can be cleared
  store.setGenuFlexWearSelectedPart('wear-lipo')
  assert.equal(useSimulatorStore.getState().genuFlexWearSelectedPart, 'wear-lipo')
  store.setGenuFlexWearSelectedPart('wear-hall-detent')
  assert.equal(useSimulatorStore.getState().genuFlexWearSelectedPart, 'wear-hall-detent')
  store.setGenuFlexWearSelectedPart(null)
  assert.equal(useSimulatorStore.getState().genuFlexWearSelectedPart, null)

  // Selecting Lesson 23 auto-switches to the ESP32-C3 and resets the wearable view
  store.setGenuFlexWearPosture('seated')
  store.setGenuFlexWearSelectedPart('wear-esp32')
  store.selectLesson('genu-flex-v1')
  const v1 = useSimulatorStore.getState()
  assert.equal(v1.activeLessonId, 'genu-flex-v1')
  assert.equal(v1.boardVariant, 'esp32-c3')
  assert.equal(v1.genuFlexWearPosture, 'standing', 'Lesson 23 must open in the standing wearable view')
  assert.equal(v1.genuFlexWearSelectedPart, null, 'Lesson 23 must clear any stale part selection')
  assert.equal(v1.running, false)

  // Lesson 22 keeps its own GENU-Flex behaviour and never inherits Lesson 23 state
  store.selectLesson('genu-flex')
  assert.equal(useSimulatorStore.getState().activeLessonId, 'genu-flex')
  assert.ok(lessons.length >= 23)
})

test('Lesson 23 V1 exploded/flat-wiring manifest has valid pins across all 17 boards and 45 wires', () => {
  assert.equal(GENUFLEX_V1_PARTS.length, 17)
  assert.equal(GENUFLEX_V1_WIRES.length, 45)

  const seenWireIds = new Set<string>()
  const groups = new Set<string>()
  for (const wire of GENUFLEX_V1_WIRES) {
    assert.ok(!seenWireIds.has(wire.id), `Duplicate V1 wire id: ${wire.id}`)
    seenWireIds.add(wire.id)
    groups.add(wire.group)

    const fromPart = GENUFLEX_V1_PART_MAP.get(wire.fromPart)
    const toPart = GENUFLEX_V1_PART_MAP.get(wire.toPart)
    assert.ok(fromPart, `Missing fromPart ${wire.fromPart} on ${wire.id}`)
    assert.ok(toPart, `Missing toPart ${wire.toPart} on ${wire.id}`)
    assert.ok(fromPart.pins[wire.fromPin], `Missing pin ${wire.fromPart}.${wire.fromPin} on ${wire.id}`)
    assert.ok(toPart.pins[wire.toPin], `Missing pin ${wire.toPart}.${wire.toPin} on ${wire.id}`)
  }

  for (const g of ['power', 'i2c', 'ad0', 'safety', 'vbat', 'io']) {
    assert.ok(groups.has(g), `Expected V1 wire group ${g}`)
  }

  // Verify ESP32-C3 V1 GPIO assignments (0=VBAT, 2=E-Release, 3=Hall Detent, 4=SDA, 5=SCL, 6=LED, 10=Calib)
  const espWires = getGenuFlexV1WiresForPart('v1-esp32')
  const espPinsUsed = new Set(
    espWires.flatMap((w) => [
      ...(w.fromPart === 'v1-esp32' ? [w.fromPin] : []),
      ...(w.toPart === 'v1-esp32' ? [w.toPin] : []),
    ]),
  )
  for (const pin of ['0', '2', '3', '4', '5', '6', '10', '3V3', 'GND']) {
    assert.ok(espPinsUsed.has(pin), `ESP32-C3 V1 pin ${pin} must be wired`)
  }
})

test('opening Explode Wiring mode on Lesson 23 switches to 3D exploded view and resets cleanly on close', () => {
  const store = useSimulatorStore.getState()
  store.selectLesson('genu-flex-v1')
  assert.equal(useSimulatorStore.getState().genuFlexWearPosture, 'standing')

  store.setExplodedWiringOpen(true)
  assert.equal(useSimulatorStore.getState().explodedWiringOpen, true)
  assert.equal(useSimulatorStore.getState().genuFlexWearPosture, 'exploded')

  store.setGenuFlexWearWireGroup('safety')
  store.setGenuFlexWearFocusedWireId('v1-w-emerg-sig')
  store.setGenuFlexWearPosture('wiring')
  assert.equal(useSimulatorStore.getState().genuFlexWearWireGroup, 'safety')
  assert.equal(useSimulatorStore.getState().genuFlexWearFocusedWireId, 'v1-w-emerg-sig')
  assert.equal(useSimulatorStore.getState().genuFlexWearPosture, 'wiring')

  // Closing from exploded returns to standing and clears focused wire & group filter
  store.setGenuFlexWearPosture('exploded')
  store.setExplodedWiringOpen(false)
  assert.equal(useSimulatorStore.getState().explodedWiringOpen, false)
  assert.equal(useSimulatorStore.getState().genuFlexWearPosture, 'standing')
  assert.equal(useSimulatorStore.getState().genuFlexWearFocusedWireId, null)
  assert.equal(useSimulatorStore.getState().genuFlexWearWireGroup, 'all')
})



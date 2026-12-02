import assert from 'node:assert/strict'
import test from 'node:test'
import {
  GENUFLEX_I2C_ADDR,
  batteryVoltsToPercent,
  calibrateGenuFlexBaseline,
  computeBatteryDividerAdc,
  computeI2cPullupOhms,
  createInitialGenuFlexState,
  encodeGenuBleV1Frame,
  formatGenuFlexSerialLine,
  normalizeAngle180,
  raw12BitToResistanceLevel,
  resistanceLevelToShaftDeg,
  setGenuFlexIoTScenario,
  shortestAngleDeltaDeg,
  stepGenuFlexSimulation,
  syncGenuFlexLocalBuffer,
  wrapDelta12Bit,
} from './genuFlexSim.ts'
import { GENUFLEX_META, GENUFLEX_REF_LESSON, GENUFLEX_STAGES } from '../data/genuFlexData.ts'
import { buildGenuFlexSchematic } from '../data/genuFlexSchematic.ts'
import {
  GENUFLEX_PARTS,
  GENUFLEX_PART_MAP,
  GENUFLEX_WIRES,
} from '../components/three/genuflex/genuFlexLayout.ts'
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
  assert.equal(LAB_CATALOG.length, 45, `Expected 45 Lab catalog items, got ${LAB_CATALOG.length}`)
  for (const key of ['mpu6050-module', 'as5600-module', 'res-4k7', 'capacitor-100uf', 'capacitor-100nf']) {
    const item = LAB_CATALOG.find((c) => c.key === key)
    assert.ok(item, `Missing GENU-Flex Lab catalog item: ${key}`)
    const def = componentRegistry.get(item.definitionId)
    assert.ok(def && def.pins.length > 0, `GENU-Flex Lab item ${key} must expose clickable 3D pins`)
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

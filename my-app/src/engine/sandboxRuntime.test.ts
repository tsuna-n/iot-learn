import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BREADBOARD_LAYOUT,
  BREADBOARD_RAIL_GAP_COLS,
  componentRegistry,
  getBreadboardConnectedHoleIds,
  getBreadboardHoleNetKey,
  getBreadboardPinContacts,
} from './componentRegistry.ts'
import {
  SANDBOX_TEMPLATES,
  evaluateGenuFlexLabReadiness,
  evaluateSandboxCircuit,
  generateSandboxSketch,
} from './sandboxRuntime.ts'
import { checkElectricalRules } from './electricalRules.ts'
import type { ComponentInstance } from './types.ts'
import type { SceneWireSpec } from './circuitGraph.ts'

test('traffic-light starter template passes ERC safely and drives all 3 LEDs via series resistors', () => {
  const tpl = SANDBOX_TEMPLATES.find((t) => t.id === 'traffic-light')!
  const erc = checkElectricalRules(tpl.components, tpl.wires, 'esp32-wroom-32')
  assert.equal(erc.safeToPower, true)
  assert.equal(erc.errorCount, 0)

  const evalHigh = evaluateSandboxCircuit(
    tpl.components,
    tpl.wires,
    { '18': 'HIGH', '19': 'LOW', '21': 'PWM' },
    { '21': 50 },
    100,
    erc.safeToPower,
    true,
  )

  assert.deepEqual(
    evalHigh.connectedGpios.map((g) => g.pin),
    ['18', '19', '21'],
  )
  assert.equal(evalHigh.componentStates['led-1'].energized, true)
  assert.equal(evalHigh.componentStates['led-1'].drivenByPin, '18')
  assert.equal(evalHigh.componentStates['led-2'].energized, false)
  assert.equal(evalHigh.componentStates['led-3'].energized, true)
  assert.ok(Math.abs(evalHigh.componentStates['led-3'].intensity - 0.5) < 0.02)
})

test('servo-indicator starter template translates PWM duty cycle into live 0..180 degree servo angle', () => {
  const tpl = SANDBOX_TEMPLATES.find((t) => t.id === 'servo-indicator')!
  const erc = checkElectricalRules(tpl.components, tpl.wires, 'esp32-wroom-32')
  assert.equal(erc.safeToPower, true)

  const ev = evaluateSandboxCircuit(
    tpl.components,
    tpl.wires,
    { '13': 'PWM', '18': 'HIGH' },
    { '13': 75 },
    0,
    erc.safeToPower,
    true,
  )

  assert.equal(ev.componentStates['servo-1'].angle, 135)
  assert.equal(ev.componentStates['led-1'].energized, true)
  assert.equal(ev.activeAngle, 135)
})

test('cuts power automatically when safeToPower is false (e.g. short circuit)', () => {
  const tpl = SANDBOX_TEMPLATES.find((t) => t.id === 'alarm-buzzer')!
  const ev = evaluateSandboxCircuit(
    tpl.components,
    tpl.wires,
    { '18': 'HIGH', '25': 'HIGH' },
    {},
    100,
    false,
    true,
  )
  assert.equal(ev.anyActive, false)
  assert.equal(ev.componentStates['led-1'].energized, false)
  assert.equal(ev.componentStates['buzzer-1'].energized, false)
})

test('generates compilable Arduino C++ sketch matching custom wired GPIOs and modes', () => {
  const tpl = SANDBOX_TEMPLATES.find((t) => t.id === 'traffic-light')!
  const ev = evaluateSandboxCircuit(
    tpl.components,
    tpl.wires,
    { '18': 'HIGH', '19': 'BLINK', '21': 'PWM' },
    { '21': 50 },
    100,
    true,
    true,
  )
  const sketch = generateSandboxSketch(ev.connectedGpios)
  assert.ok(sketch.includes('const int PIN_IO18 = 18;'))
  assert.ok(sketch.includes('const int PIN_IO19 = 19;'))
  assert.ok(sketch.includes('const int PIN_IO21 = 21;'))
  assert.ok(sketch.includes('pinMode(PIN_IO18, OUTPUT);'))
  assert.ok(sketch.includes('analogWrite(PIN_IO21, 128);'))
  assert.ok(sketch.includes('delay(500);'))
})

test('breadboard exposes all 310 exact Lessons holes and supports full hole-to-hole power & physical plug-in conductivity', () => {
  const bbDef = componentRegistry.get('breadboard')!
  // 23 cols * 10 terminal rows (230) + 4 rails * 20 holes skipping cols 6,12,18 (80) = 310 holes
  assert.equal(bbDef.pins.length, 310)
  for (const gapCol of BREADBOARD_RAIL_GAP_COLS) {
    assert.equal(bbDef.pins.some((p) => p.id === `top_pos${gapCol}`), false)
    assert.equal(bbDef.pins.some((p) => p.id === `a${gapCol}`), true)
  }
  assert.equal(getBreadboardConnectedHoleIds('c10').length, 5)
  assert.equal(getBreadboardConnectedHoleIds('top_pos3').length, 20)
  assert.notEqual(getBreadboardHoleNetKey('bb-1', 'e10'), getBreadboardHoleNetKey('bb-1', 'f10'))

  // Place resistor on c4/c8 (center col 6, row c) & LED on h13/h14 (center col 13.5, row h)
  const bbX = 2.4
  const bbZ = 0.2
  const bbPos = (colCenter: number, row: keyof typeof BREADBOARD_LAYOUT.rowZ) => ({
    x: Number((bbX + (colCenter - 12) * BREADBOARD_LAYOUT.pitch).toFixed(3)),
    y: BREADBOARD_LAYOUT.topY,
    z: Number((bbZ + BREADBOARD_LAYOUT.rowZ[row]).toFixed(3)),
  })

  const components: ComponentInstance[] = [
    { id: 'esp32-1', definitionId: 'esp32', transform: { position: { x: -4.65, y: 0, z: 0.4 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
    { id: 'bb-1', definitionId: 'breadboard', transform: { position: { x: bbX, y: 0, z: bbZ }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
    { id: 'resistor-1', definitionId: 'resistor', transform: { position: bbPos(6, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 220 } },
    { id: 'led-1', definitionId: 'led', transform: { position: bbPos(13.5, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { color: '#e8392e', ledIndex: 0 } },
  ]

  const contacts = getBreadboardPinContacts(components)
  assert.equal(contacts.find((c) => c.component.id === 'resistor-1' && c.pinId === 'a')?.holeId, 'c4')
  assert.equal(contacts.find((c) => c.component.id === 'resistor-1' && c.pinId === 'b')?.holeId, 'c8')
  assert.equal(contacts.find((c) => c.component.id === 'led-1' && c.pinId === 'anode')?.holeId, 'h13')
  assert.equal(contacts.find((c) => c.component.id === 'led-1' && c.pinId === 'cathode')?.holeId, 'h14')

  // Wire ONLY into breadboard holes (never touching component leads directly!) via rails & terminal strips:
  // ESP32 GPIO 18 -> top_pos3 -> top_pos19 -> e4 (same strip as resistor a @ c4)
  // e8 (same strip as resistor b @ c8) -> f13 (same strip as led anode @ h13)
  // j14 (same strip as led cathode @ h14) -> bot_neg14 -> bot_neg2 -> ESP32 GND_L
  const wires: SceneWireSpec[] = [
    { id: 'w1', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'bb-1', toPinId: 'top_pos3', color: '#ea7a28' },
    { id: 'w2', fromComponentId: 'bb-1', fromPinId: 'top_pos19', toComponentId: 'bb-1', toPinId: 'e4', color: '#ea7a28' },
    { id: 'w3', fromComponentId: 'bb-1', fromPinId: 'e8', toComponentId: 'bb-1', toPinId: 'f13', color: '#389861' },
    { id: 'w4', fromComponentId: 'bb-1', fromPinId: 'j14', toComponentId: 'bb-1', toPinId: 'bot_neg14', color: '#2c3138' },
    { id: 'w5', fromComponentId: 'bb-1', fromPinId: 'bot_neg2', toComponentId: 'esp32-1', toPinId: 'GND_L', color: '#2c3138' },
  ]

  const erc = checkElectricalRules(components, wires, 'esp32-wroom-32')
  assert.equal(erc.safeToPower, true)
  assert.equal(erc.errorCount, 0)

  const ev = evaluateSandboxCircuit(components, wires, { '18': 'HIGH' }, {}, 100, erc.safeToPower, true)
  assert.equal(ev.componentStates['led-1'].energized, true)
  assert.equal(ev.componentStates['led-1'].drivenByPin, '18')
  assert.equal(ev.breadboardNetStates[getBreadboardHoleNetKey('bb-1', 'top_pos3')], 'gpio-high')
  assert.equal(ev.breadboardNetStates[getBreadboardHoleNetKey('bb-1', 'e4')], 'gpio-high')
  assert.equal(ev.breadboardNetStates[getBreadboardHoleNetKey('bb-1', 'f13')], 'gpio-high')
  assert.equal(ev.breadboardNetStates[getBreadboardHoleNetKey('bb-1', 'j14')], 'gnd')
  assert.equal(ev.breadboardNetStates[getBreadboardHoleNetKey('bb-1', 'bot_neg2')], 'gnd')
})

test('genuflex-v1-iot template passes ERC on both ESP32 boards and energizes every GENU-Flex V1 subsystem', () => {
  const tpl = SANDBOX_TEMPLATES.find((t) => t.id === 'genuflex-v1-iot')
  assert.ok(tpl, 'genuflex-v1-iot template must exist')

  for (const variant of ['esp32-wroom-32', 'esp32-c3'] as const) {
    const erc = checkElectricalRules(tpl.components, tpl.wires, variant)
    assert.equal(erc.safeToPower, true, `${variant} ERC must stay safe: ${JSON.stringify(erc.faults)}`)
    assert.equal(erc.errorCount, 0, `${variant} ERC must have 0 errors: ${JSON.stringify(erc.faults)}`)
    const errorSeverity = erc.faults.filter((f) => f.severity === 'error')
    assert.equal(errorSeverity.length, 0)
  }

  // The classic WROOM-32 shares GPIO3 with UART0 RX: only a non-blocking warning is acceptable
  const wroom = checkElectricalRules(tpl.components, tpl.wires, 'esp32-wroom-32')
  assert.ok(
    wroom.faults.every((f) => f.severity === 'warning'),
    `WROOM-32 must only surface warnings, got: ${JSON.stringify(wroom.faults)}`,
  )
  const c3 = checkElectricalRules(tpl.components, tpl.wires, 'esp32-c3')
  assert.equal(c3.faults.length, 0, `ESP32-C3 must be fault-free: ${JSON.stringify(c3.faults)}`)

  // Every powered module, sensor and the external Li-Po must be energized on the shared rails
  const ev = evaluateSandboxCircuit(
    tpl.components,
    tpl.wires,
    tpl.defaultGpioModes,
    tpl.defaultGpioPwm,
    100,
    wroom.safeToPower,
    true,
  )
  for (const id of [
    'i2c-hub-1',
    'mpu-thigh',
    'mpu-shin',
    'as5600-1',
    'oled-1',
    'lipo-1',
    'vbat-div-1',
    'estop-1',
    'hall-1',
    'led-status',
    'cap-100uf',
    'cap-100nf',
  ]) {
    assert.equal(ev.componentStates[id]?.energized, true, `${id} must be energized in genuflex-v1-iot`)
  }
  assert.equal(ev.anyActive, true)
})

test('evaluateGenuFlexLabReadiness flips subsystems from unavailable/error to ok and routes the I2C hub pass-through', () => {
  const tpl = SANDBOX_TEMPLATES.find((t) => t.id === 'genuflex-v1-iot')!

  // Full template: every subsystem ok and all 12 Notion metrics measurable
  const ready = evaluateGenuFlexLabReadiness(tpl.components, tpl.wires, tpl.defaultGpioModes, true, true)
  assert.equal(ready.hasGenuFlexHardware, true)
  assert.equal(ready.powered, true)
  assert.equal(ready.i2cHubActive, true)
  assert.deepEqual(ready.subsystems, {
    thighImu: 'ok',
    shinImu: 'ok',
    as5600: 'ok',
    oled: 'ok',
    batteryAdc: 'ok',
    emergencySwitch: 'ok',
    detentLock: 'ok',
    calibButton: 'ok',
    statusLed: 'ok',
  })
  assert.deepEqual(ready.sensorStatus, {
    thigh_imu: 'ok',
    shank_imu: 'ok',
    dial: 'ok',
    battery_adc: 'ok',
  })
  assert.deepEqual(ready.detectedPins, {
    sdaPin: '4',
    sclPin: '5',
    vbatAdcPin: '0',
    emergencyPin: '2',
    detentPin: '3',
    calibPin: '19',
    statusLedPin: '18',
  })
  assert.deepEqual(ready.errorCodes, [])
  assert.deepEqual(ready.unavailableMetrics, [])
  for (const metric of [
    'knee_angle_deg',
    'rep_count',
    'last_rep_rom_deg',
    'last_rep_duration_s',
    'angular_velocity_deg_s',
    'current_hold_s',
    'movement_phase',
    'recent_cadence_rpm',
    'last_rep_peak_speed_deg_s',
    'resistance_level',
    'session_active_s',
    'battery_pct',
  ]) {
    assert.ok(ready.measurableMetrics.includes(metric), `${metric} must be measurable when fully wired`)
  }

  // Unpowered I2C hub: sda_in/scl_in never bridge to sda_out/scl_out, so every bus device fails
  const noHubPower = {
    ...tpl,
    wires: tpl.wires.filter((w) => !(w.fromComponentId === 'i2c-hub-1' && (w.fromPinId === 'vcc' || w.fromPinId === 'gnd'))),
  }
  const hubOff = evaluateGenuFlexLabReadiness(noHubPower.components, noHubPower.wires, tpl.defaultGpioModes, true, true)
  assert.equal(hubOff.i2cHubActive, false)
  assert.equal(hubOff.subsystems.thighImu, 'error')
  assert.equal(hubOff.subsystems.shinImu, 'error')
  assert.equal(hubOff.subsystems.as5600, 'error')
  assert.equal(hubOff.subsystems.oled, 'error')
  assert.ok(hubOff.errorCodes.includes('THIGH_IMU_ERROR'))
  assert.ok(hubOff.errorCodes.includes('SHANK_IMU_ERROR'))
  assert.ok(hubOff.errorCodes.includes('DIAL_SENSOR_ERROR'))
  assert.ok(hubOff.unavailableMetrics.includes('knee_angle_deg'))
  assert.equal(hubOff.unavailableMetrics.includes('battery_pct'), false)

  // Missing VBAT divider GND: battery subsystem errors and battery_pct becomes unmeasurable
  const noDividerGnd = {
    ...tpl,
    wires: tpl.wires.filter((w) => !(w.fromComponentId === 'vbat-div-1' && w.fromPinId === 'gnd')),
  }
  const noBattery = evaluateGenuFlexLabReadiness(noDividerGnd.components, noDividerGnd.wires, tpl.defaultGpioModes, true, true)
  assert.equal(noBattery.subsystems.batteryAdc, 'error')
  assert.equal(noBattery.sensorStatus.battery_adc, 'error')
  // The ADC wire is still detected, but the unreferenced divider is not trusted
  assert.equal(noBattery.detectedPins.vbatAdcPin, '0')
  assert.ok(noBattery.errorCodes.includes('BATTERY_ADC_UNAVAILABLE'))
  assert.ok(noBattery.unavailableMetrics.includes('battery_pct'))

  // Active-LOW emergency switch halts readiness; Hall detent LOW unlocks the dial
  const eStop = evaluateGenuFlexLabReadiness(tpl.components, tpl.wires, { ...tpl.defaultGpioModes, '2': 'LOW' }, true, true)
  assert.ok(eStop.errorCodes.includes('EMERGENCY_RELEASE'))
  const unlocked = evaluateGenuFlexLabReadiness(tpl.components, tpl.wires, { ...tpl.defaultGpioModes, '3': 'LOW' }, true, true)
  assert.ok(unlocked.errorCodes.includes('RESISTANCE_NOT_LOCKED'))
  assert.ok(unlocked.unavailableMetrics.includes('resistance_level'))

  // Unsafe circuit (ERC blocked) keeps every subsystem unavailable and never claims power
  const unsafe = evaluateGenuFlexLabReadiness(tpl.components, tpl.wires, tpl.defaultGpioModes, false, true)
  assert.equal(unsafe.powered, false)
  assert.equal(unsafe.subsystems.thighImu, 'error')

  // Empty bench: no GENU-Flex hardware, no error codes, no measurable GENU-Flex metric
  const empty = evaluateGenuFlexLabReadiness([], [], {}, true, true)
  assert.equal(empty.hasGenuFlexHardware, false)
  assert.deepEqual(empty.errorCodes, [])
  assert.equal(empty.measurableMetrics.includes('knee_angle_deg'), false)
  assert.ok(empty.unavailableMetrics.includes('knee_angle_deg'))
  assert.ok(empty.unavailableMetrics.includes('battery_pct'))
})

test('generateSandboxSketch emits GENU-Flex V1 firmware only when sensors are wired and keeps its 1-argument signature', () => {
  const tpl = SANDBOX_TEMPLATES.find((t) => t.id === 'genuflex-v1-iot')!
  const ev = evaluateSandboxCircuit(
    tpl.components,
    tpl.wires,
    tpl.defaultGpioModes,
    tpl.defaultGpioPwm,
    100,
    true,
    true,
  )
  const sketch = generateSandboxSketch(ev.connectedGpios, tpl.components, tpl.wires)
  assert.match(sketch, /GENU-Flex V1 IoT/)
  assert.match(sketch, /constexpr int PIN_I2C_SDA = 4;/)
  assert.match(sketch, /constexpr int PIN_I2C_SCL = 5;/)
  assert.match(sketch, /constexpr int PIN_VBAT_ADC = 0;/)
  assert.match(sketch, /constexpr int PIN_EMERGENCY_SW = 2;/)
  assert.match(sketch, /constexpr int PIN_HALL_DETENT = 3;/)
  assert.match(sketch, /Wire\.begin\(PIN_I2C_SDA, PIN_I2C_SCL, 100000\);/)
  assert.match(sketch, /analogReadResolution\(12\);/)
  assert.ok(sketch.includes('schema_version'), 'Sketch must emit the Notion V1 JSON envelope')
  assert.ok(sketch.includes('message_type'))
  assert.match(sketch, /delay\(50\); \/\/ 20 Hz GENU-Flex sampling/)

  // Backwards-compatible 1-argument call never generates GENU-Flex firmware for a plain LED circuit
  const traffic = SANDBOX_TEMPLATES.find((t) => t.id === 'traffic-light')!
  const ledEval = evaluateSandboxCircuit(traffic.components, traffic.wires, { '18': 'HIGH' }, {}, 100, true, true)
  const plainSketch = generateSandboxSketch(ledEval.connectedGpios)
  assert.equal(plainSketch.includes('GENU-Flex'), false)
  assert.match(plainSketch, /const int PIN_IO18 = 18;/)
  assert.match(generateSandboxSketch([]), /Free IoT Lab/)
})

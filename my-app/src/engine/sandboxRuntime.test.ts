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

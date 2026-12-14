import test from 'node:test'
import assert from 'node:assert/strict'
import { checkElectricalRules } from './electricalRules.ts'
import type { ComponentInstance } from './types.ts'
import type { SceneWireSpec } from './circuitGraph.ts'

function comp(id: string, definitionId: string): ComponentInstance {
  return {
    id,
    definitionId,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
    properties: {},
  }
}

test('detects 3V3 to GND direct short circuit and via breadboard rails', () => {
  const components = [comp('esp32-1', 'esp32'), comp('bb-1', 'breadboard')]
  const wires: SceneWireSpec[] = [
    { id: 'w1', fromComponentId: 'esp32-1', fromPinId: '3V3', toComponentId: 'bb-1', toPinId: 'top_pos1', color: '#dc4a38' },
    { id: 'w2', fromComponentId: 'esp32-1', fromPinId: 'GND_L', toComponentId: 'bb-1', toPinId: 'top_pos10', color: '#2c3138' },
  ]
  const res = checkElectricalRules(components, wires)
  assert.equal(res.safeToPower, false)
  assert.ok(res.faults.some((f) => f.code === 'short-circuit'))
  assert.ok(res.faultyWireIds.includes('w1'))
  assert.ok(res.faultyWireIds.includes('w2'))
})

test('detects 5V VIN wired to 3.3V GPIO and to 3.3V OLED module', () => {
  const components = [comp('esp32-1', 'esp32'), comp('oled-1', 'oled')]
  const wires: SceneWireSpec[] = [
    { id: 'w1', fromComponentId: 'esp32-1', fromPinId: 'VIN', toComponentId: 'esp32-1', toPinId: '18', color: '#dc4a38' },
    { id: 'w2', fromComponentId: 'esp32-1', fromPinId: 'VIN', toComponentId: 'oled-1', toPinId: 'vcc', color: '#dc4a38' },
  ]
  const res = checkElectricalRules(components, wires)
  assert.equal(res.safeToPower, false)
  assert.ok(res.faults.filter((f) => f.code === 'overvoltage').length >= 2)
})

test('detects LED without current-limiting resistor and passes when resistor is in series', () => {
  const components = [comp('esp32-1', 'esp32'), comp('led-1', 'led'), comp('r-1', 'resistor')]
  const badWires: SceneWireSpec[] = [
    { id: 'w1', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'led-1', toPinId: 'anode', color: '#ea7a28' },
    { id: 'w2', fromComponentId: 'led-1', fromPinId: 'cathode', toComponentId: 'esp32-1', toPinId: 'GND_L', color: '#2c3138' },
  ]
  const badRes = checkElectricalRules(components, badWires)
  assert.equal(badRes.safeToPower, false)
  assert.ok(badRes.faults.some((f) => f.code === 'missing-resistor'))

  const goodWires: SceneWireSpec[] = [
    { id: 'w1', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'r-1', toPinId: 'pin1', color: '#ea7a28' },
    { id: 'w2', fromComponentId: 'r-1', fromPinId: 'pin2', toComponentId: 'led-1', toPinId: 'anode', color: '#ea7a28' },
    { id: 'w3', fromComponentId: 'led-1', fromPinId: 'cathode', toComponentId: 'esp32-1', toPinId: 'GND_L', color: '#2c3138' },
  ]
  const goodRes = checkElectricalRules(components, goodWires)
  assert.equal(goodRes.safeToPower, true)
  assert.equal(goodRes.errorCount, 0)
})

test('detects reversed LED polarity and reversed module VCC/GND', () => {
  const components = [comp('esp32-1', 'esp32'), comp('led-1', 'led'), comp('sr04-1', 'ultrasonic')]
  const wires: SceneWireSpec[] = [
    { id: 'w1', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'led-1', toPinId: 'cathode', color: '#ea7a28' },
    { id: 'w2', fromComponentId: 'led-1', fromPinId: 'anode', toComponentId: 'esp32-1', toPinId: 'GND_L', color: '#2c3138' },
    { id: 'w3', fromComponentId: 'esp32-1', fromPinId: '3V3', toComponentId: 'sr04-1', toPinId: 'gnd', color: '#dc4a38' },
    { id: 'w4', fromComponentId: 'esp32-1', fromPinId: 'GND_L', toComponentId: 'sr04-1', toPinId: 'vcc', color: '#2c3138' },
  ]
  const res = checkElectricalRules(components, wires)
  assert.equal(res.safeToPower, false)
  assert.ok(res.faults.filter((f) => f.code === 'reverse-polarity').length === 2)
})

test('detects input-only GPIO 34 driving output actuator and UART0 warning', () => {
  const components = [comp('esp32-1', 'esp32'), comp('servo-1', 'servo')]
  const wires: SceneWireSpec[] = [
    { id: 'w1', fromComponentId: 'esp32-1', fromPinId: '34', toComponentId: 'servo-1', toPinId: 'sig', color: '#ea7a28' },
    { id: 'w2', fromComponentId: 'esp32-1', fromPinId: 'VIN', toComponentId: 'servo-1', toPinId: 'vcc', color: '#dc4a38' },
    { id: 'w3', fromComponentId: 'esp32-1', fromPinId: 'GND_L', toComponentId: 'servo-1', toPinId: 'gnd', color: '#2c3138' },
  ]
  const res = checkElectricalRules(components, wires)
  assert.equal(res.safeToPower, false)
  assert.ok(res.faults.some((f) => f.code === 'input-only-pin'))
})

test('detects short circuit across arbitrary breadboard terminal strip holes and respects DIP center trough', () => {
  const components = [comp('esp32-1', 'esp32'), comp('bb-1', 'breadboard')]

  // Same 5-hole strip (a15 & e15 are internally connected) -> short circuit!
  const shorted = checkElectricalRules(components, [
    { id: 'w1', fromComponentId: 'esp32-1', fromPinId: '3V3', toComponentId: 'bb-1', toPinId: 'a15', color: '#dc4a38' },
    { id: 'w2', fromComponentId: 'esp32-1', fromPinId: 'GND_L', toComponentId: 'bb-1', toPinId: 'e15', color: '#2c3138' },
  ])
  assert.equal(shorted.safeToPower, false)
  assert.ok(shorted.faults.some((f) => f.code === 'short-circuit'))

  // Across center trough (e15 is front a-e, f15 is back f-j -> insulated!) -> safe!
  const insulated = checkElectricalRules(components, [
    { id: 'w1', fromComponentId: 'esp32-1', fromPinId: '3V3', toComponentId: 'bb-1', toPinId: 'e15', color: '#dc4a38' },
    { id: 'w2', fromComponentId: 'esp32-1', fromPinId: 'GND_L', toComponentId: 'bb-1', toPinId: 'f15', color: '#2c3138' },
  ])
  assert.equal(insulated.safeToPower, true)
  assert.equal(insulated.errorCount, 0)
})

test('detects 5V VIN routed through breadboard rail into 3.3V OLED module', () => {
  const components = [comp('esp32-1', 'esp32'), comp('bb-1', 'breadboard'), comp('oled-1', 'oled')]
  const res = checkElectricalRules(components, [
    { id: 'w1', fromComponentId: 'esp32-1', fromPinId: 'VIN', toComponentId: 'bb-1', toPinId: 'bot_pos2', color: '#dc4a38' },
    { id: 'w2', fromComponentId: 'bb-1', fromPinId: 'bot_pos22', toComponentId: 'oled-1', toPinId: 'vcc', color: '#dc4a38' },
    { id: 'w3', fromComponentId: 'esp32-1', fromPinId: 'GND_L', toComponentId: 'oled-1', toPinId: 'gnd', color: '#2c3138' },
  ])
  assert.equal(res.safeToPower, false)
  assert.ok(res.faults.some((f) => f.code === 'overvoltage'))
})

test('raw 3.7V Li-Po wired straight into 3V3 or a GPIO fails ERC with an overvoltage error', () => {
  const components = [comp('esp32-1', 'esp32'), comp('lipo-1', 'lipo-battery-3v7')]

  const toRail = checkElectricalRules(components, [
    { id: 'w1', fromComponentId: 'lipo-1', fromPinId: 'pos', toComponentId: 'esp32-1', toPinId: '3V3', color: '#dc4a38' },
    { id: 'w2', fromComponentId: 'lipo-1', fromPinId: 'neg', toComponentId: 'esp32-1', toPinId: 'GND_L', color: '#2c3138' },
  ])
  assert.equal(toRail.safeToPower, false, 'Raw Li-Po cell into 3V3 must block power')
  assert.ok(toRail.faults.some((f) => f.code === 'overvoltage' && f.id === 'raw-lipo-overvolt-lipo-1'))
  assert.ok(toRail.faultyWireIds.includes('w1'))

  const toGpio = checkElectricalRules(components, [
    { id: 'w1', fromComponentId: 'lipo-1', fromPinId: 'pos', toComponentId: 'esp32-1', toPinId: '0', color: '#dc4a38' },
    { id: 'w2', fromComponentId: 'lipo-1', fromPinId: 'neg', toComponentId: 'esp32-1', toPinId: 'GND_L', color: '#2c3138' },
  ])
  assert.equal(toGpio.safeToPower, false, 'Raw Li-Po cell into an ADC/GPIO pin must block power')
  assert.ok(toGpio.faults.some((f) => f.code === 'overvoltage' && f.id === 'raw-lipo-overvolt-lipo-1'))
  assert.ok(toGpio.errorCount >= 1)
})

test('VBAT divider without a GND reference raises a missing-ground warning but never blocks power', () => {
  const components = [comp('esp32-1', 'esp32'), comp('vbat-1', 'vbat-divider-module'), comp('lipo-1', 'lipo-battery-3v7')]

  const floating = checkElectricalRules(components, [
    { id: 'w1', fromComponentId: 'lipo-1', fromPinId: 'pos', toComponentId: 'vbat-1', toPinId: 'vbat_in', color: '#dc4a38' },
    { id: 'w2', fromComponentId: 'vbat-1', fromPinId: 'vout_adc', toComponentId: 'esp32-1', toPinId: '0', color: '#825bc4' },
  ])
  const dividerFault = floating.faults.find((f) => f.id === 'vbat-divider-no-gnd-vbat-1')
  assert.ok(dividerFault, 'Missing GND on the VBAT divider must be reported')
  assert.equal(dividerFault.code, 'missing-ground')
  assert.equal(dividerFault.severity, 'warning')
  assert.equal(floating.errorCount, 0, 'A floating divider is a wiring warning, not a hard error')
  assert.equal(floating.safeToPower, true)

  // With the GND reference in place the divider circuit is clean
  const grounded = checkElectricalRules(components, [
    { id: 'w1', fromComponentId: 'lipo-1', fromPinId: 'pos', toComponentId: 'vbat-1', toPinId: 'vbat_in', color: '#dc4a38' },
    { id: 'w2', fromComponentId: 'vbat-1', fromPinId: 'vout_adc', toComponentId: 'esp32-1', toPinId: '0', color: '#825bc4' },
    { id: 'w3', fromComponentId: 'vbat-1', fromPinId: 'gnd', toComponentId: 'esp32-1', toPinId: 'GND_L', color: '#2c3138' },
    { id: 'w4', fromComponentId: 'lipo-1', fromPinId: 'neg', toComponentId: 'esp32-1', toPinId: 'GND_L', color: '#2c3138' },
  ])
  assert.equal(grounded.faults.length, 0, `Grounded divider must be clean: ${JSON.stringify(grounded.faults)}`)
  assert.equal(grounded.safeToPower, true)
})

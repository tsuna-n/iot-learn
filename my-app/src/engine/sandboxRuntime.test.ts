import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SANDBOX_TEMPLATES,
  evaluateSandboxCircuit,
  generateSandboxSketch,
} from './sandboxRuntime.ts'
import { checkElectricalRules } from './electricalRules.ts'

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

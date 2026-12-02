import test from 'node:test'
import assert from 'node:assert/strict'
import { getSimulation } from './simulation.js'

const lesson = (simulation, overrides = {}) => ({ simulation, ...overrides })

test('board heartbeat follows running state and elapsed milliseconds', () => {
  assert.equal(getSimulation(lesson('board'), true, 0, 0).status, 'Serial ready')
  assert.equal(getSimulation(lesson('board'), true, 1250, 0).heartbeat, 1)
  assert.equal(getSimulation(lesson('board'), false, 5000, 0).heartbeat, 0)
})

test('blink alternates exactly one LED on half-second phases', () => {
  assert.deepEqual(getSimulation(lesson('blink'), true, 0, 0).leds, [true, false])
  assert.deepEqual(getSimulation(lesson('blink'), true, 500, 0).leds, [false, true])
  assert.deepEqual(getSimulation(lesson('blink'), false, 500, 0).leds, [false, false])
})

test('input is clamped and switch sensor maps open to alarm', () => {
  assert.equal(getSimulation(lesson('switch'), true, 0, 140).input, 100)
  assert.equal(getSimulation(lesson('switch'), true, 0, 100).leds[0], true)
  assert.equal(getSimulation(lesson('switch'), true, 0, -2).leds[0], false)
})

test('analog display fills scale with bounded input', () => {
  const half = getSimulation(lesson('ring'), true, 0, 50)
  const max = getSimulation(lesson('ring'), true, 0, 100)
  assert.equal(half.level, 6)
  assert.equal(max.level, 12)
})

test('each supported lesson kind returns a coherent educational state', () => {
  const kinds = ['board', 'blink', 'switch', 'wifi', 'buzzer', 'touch', 'ring', 'rgb', 'light', 'distance', 'motor', 'gate', 'bluetooth', 'espnow', 'parking', 'pump', 'keypad', 'solar', 'radar', 'robot', 'smartgrip', 'genu-flex']
  for (const kind of kinds) {
    const state = getSimulation(lesson(kind), true, 2450, 63)
    assert.equal(typeof state.status, 'string', `${kind} status`)
    assert.ok(state.status.length > 0, `${kind} status should be informative`)
    assert.ok(Number.isFinite(state.input), `${kind} input should be finite`)
  }
})

test('keypad accepts only the 1,2,3,4 sequence and resets on parent input zero', () => {
  const keypad = lesson('keypad')
  assert.equal(getSimulation(keypad, true, 0, 0, { code: '123' }).active, false)
  const unlocked = getSimulation(keypad, true, 0, 0, { code: '1234' })
  assert.equal(unlocked.active, true)
  assert.equal(unlocked.code, '1234')
  assert.equal(getSimulation(keypad, true, 0, 0, { code: '' }).code, '')
  assert.equal(getSimulation(keypad, true, 0, 0, { code: '1235' }).active, false)
})

test('touch piano maps four keys to hardware sketch pitches', () => {
  const touch = lesson('touch')
  const expected = [262, 294, 330, 349]
  expected.forEach((frequency, index) => {
    const state = getSimulation(touch, true, 0, index + 1)
    assert.equal(state.note, index + 1)
    assert.equal(state.frequency, frequency)
    assert.equal(state.active, true)
  })
  assert.equal(getSimulation(lesson('touch'), true, 0, 0).frequency, null)
})

test('motor uses percent input and rotates from elapsed time', () => {
  const state = getSimulation(lesson('motor'), true, 1000, 50)
  assert.equal(state.speed, 50)
  assert.equal(state.motorAngle, 36)
  assert.equal(getSimulation(lesson('motor'), true, 0, 0).motorAngle, 0)
})

test('parking occupancy follows the sketch 30 cm threshold and drives red or green', () => {
  const occupied = getSimulation(lesson('parking'), true, 0, 70)
  assert.equal(occupied.distance, 29)
  assert.deepEqual(occupied.leds, [true, false])
  const clear = getSimulation(lesson('parking'), true, 0, 60)
  assert.equal(clear.distance, 37)
  assert.deepEqual(clear.leds, [false, true])
})

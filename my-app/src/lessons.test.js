import assert from 'node:assert/strict'
import test from 'node:test'
import { lessons } from './lessons.js'

test('the curriculum offers twenty-three distinct experiments in a beginner-to-advanced order', () => {
  const kinds = ['board', 'blink', 'switch', 'wifi', 'buzzer', 'touch', 'ring', 'rgb', 'light', 'distance', 'motor', 'gate', 'bluetooth', 'espnow', 'parking', 'pump', 'keypad', 'solar', 'radar', 'robot', 'smartgrip', 'genu-flex', 'genu-flex-v1']

  assert.deepEqual(lessons.map(({ simulation }) => simulation), kinds)
  assert.equal(new Set(lessons.map(({ id }) => id)).size, kinds.length)
  assert.equal(new Set(lessons.map(({ title }) => title)).size, kinds.length)
})

test('each experiment provides actionable instructions and a complete Arduino sketch', () => {
  for (const lesson of lessons) {
    assert.match(lesson.id, /^[a-z\d-]+$/)
    for (const field of ['title', 'category', 'summary', 'goal']) {
      assert.ok(lesson[field]?.trim(), `${lesson.id} needs a ${field}`)
    }
    assert.ok(lesson.parts.length > 0, `${lesson.id} needs a parts list`)
    assert.ok(lesson.wiring.length > 0, `${lesson.id} needs wiring notes`)
    assert.match(lesson.sketch, /void setup\(\)\s*\{/)
    assert.match(lesson.sketch, /void loop\(\)\s*\{/)
    assert.ok(lesson.initialInput === undefined || (Number.isFinite(lesson.initialInput) && lesson.initialInput >= 0 && lesson.initialInput <= 100))
  }
})

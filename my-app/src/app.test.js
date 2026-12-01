import assert from 'node:assert/strict'
import test from 'node:test'
import { lessons } from './lessons.js'

const app = await import('node:fs/promises').then((fs) => fs.readFile(new URL('./App.jsx', import.meta.url), 'utf8'))
const tutor = await import('node:fs/promises').then((fs) => fs.readFile(new URL('./Tutor.jsx', import.meta.url), 'utf8').catch(() => ''))

test('workspace wires lessons, circuit props, progress, simulation controls, and source tabs', () => {
  assert.match(app, /from ['"]\.\/lessons\.js['"]/)
  assert.match(app, /from ['"]\.\/Circuit\.jsx['"]/)
  assert.match(app, /localStorage/)
  assert.match(app, /elapsed/)
  assert.match(app, /setInterval/)
  assert.match(app, /initialInput/)
  assert.match(app, /wiring/i)
  assert.match(app, /sketch/i)
  assert.ok(lessons.length > 0)
})

test('tutor loads available models and submits only lesson, model, and question', () => {
  assert.match(tutor, /\/api\/models/)
  assert.match(tutor, /\/api\/tutor/)
  for (const model of ['gpt', 'gemini', 'claude']) assert.match(tutor, new RegExp(model))
  assert.match(tutor, /lesson: lesson\.title/)
  assert.match(tutor, /question/)
  assert.match(tutor, /error/i)
  assert.doesNotMatch(tutor, /dangerouslySetInnerHTML/)
})

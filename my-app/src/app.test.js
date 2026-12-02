import assert from 'node:assert/strict'
import test from 'node:test'
import { lessons } from './lessons.js'

const app = await import('node:fs/promises').then((fs) => fs.readFile(new URL('./App.jsx', import.meta.url), 'utf8'))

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

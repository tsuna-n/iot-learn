import test from 'node:test'
import assert from 'node:assert/strict'
import { wirePen } from './components/three/wirePen.ts'

test('wire ink keeps the circuit color and a separate contour in every interaction state', () => {
  const cable = '#38947c'
  const normal = wirePen(cable, false, false)
  const hover = wirePen(cable, true, false)
  const fault = wirePen(cable, false, true)
  assert.equal(normal.fill, cable)
  assert.equal(hover.fill, cable)
  assert.notEqual(fault.fill, cable)
  assert.deepEqual(wirePen(cable, true, true), fault)
  assert.ok(normal.radius < hover.radius && hover.radius < fault.radius)
  for (const pen of [normal, hover, fault]) assert.ok(pen.outerRadius > pen.radius)
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { executeAgentCommand } from './agentBridgeRuntime.ts'

test('agent runtime discovers 45 catalog items, valid pins, and breadboard coordinate schema', () => {
  const cat = executeAgentCommand('lab_catalog', { includePins: true })
  assert.equal(cat.ok, true)
  const catData = cat.data as { total: number; items: Array<{ key: string; pins: string[] }> }
  assert.equal(catData.total, 45, 'Must expose all 45 Free IoT Lab hardware items')
  assert.ok(catData.items.some((i) => i.key === 'mpu6050-module' && i.pins.includes('sda')))

  const espPins = executeAgentCommand('lab_pins', { target: 'esp32-1' })
  assert.equal(espPins.ok, true)
  const espData = espPins.data as { pins: Array<{ id: string }> }
  assert.ok(espData.pins.some((p) => p.id === '18') && espData.pins.some((p) => p.id === 'GND_L'))

  const bbPins = executeAgentCommand('lab_pins', { target: 'breadboard' })
  assert.equal(bbPins.ok, true)
  assert.equal((bbPins.data as { totalHoles: number }).totalHoles, 310)
})

test('lab_build_circuit builds & energizes an LED + 220Ω circuit atomically in one call and generates Arduino C++', () => {
  const res = executeAgentCommand('lab_build_circuit', {
    reset: true,
    parts: [
      { ref: 'r1', type: 'resistor', props: { ohms: 220 } },
      { ref: 'led1', key: 'led-red' },
    ],
    wires: [
      ['esp32-1:18', 'r1:a'],
      ['r1:b', 'led1:anode'],
      ['led1:cathode', 'esp32-1:GND'],
    ],
    gpio: { '18': 'HIGH' },
    run: true,
    includeSketch: true,
  })

  assert.equal(res.ok, true, `Unexpected build error: ${res.error}`)
  const d = res.data as {
    refs: Record<string, string>
    addedIds: string[]
    wiresAdded: number
    running: boolean
    powerBlockedByErc: boolean
    erc: { safeToPower: boolean; errorCount: number }
    liveEval: { anyActive: boolean; activeComponents: Array<{ id: string; intensity: number }> }
    sketch: string
  }
  assert.equal(d.addedIds.length, 2)
  assert.equal(d.wiresAdded, 3)
  assert.equal(d.erc.safeToPower, true)
  assert.equal(d.erc.errorCount, 0)
  assert.equal(d.running, true)
  assert.equal(d.powerBlockedByErc, false)
  assert.equal(d.liveEval.anyActive, true)
  assert.ok(
    d.liveEval.activeComponents.some((c) => c.id === d.refs.led1 && c.intensity > 0.5),
    `Expected LED ${d.refs.led1} to be energized`,
  )
  assert.ok(d.sketch.includes('PIN_IO18 = 18'), 'Auto-generated sketch must declare GPIO 18')
})

test('agent runtime provides self-correcting pin hints and enforces ERC short-circuit power interlock', () => {
  const badPin = executeAgentCommand('lab_build_circuit', {
    reset: true,
    parts: [{ ref: 'led1', type: 'led' }],
    wires: [['esp32-1:18', 'led1:WRONG_PIN']],
  })
  assert.equal(badPin.ok, false)
  const badData = badPin.data as { wireErrors: Array<{ error: string; validPins?: string[] }> }
  assert.equal(badData.wireErrors.length, 1)
  assert.ok(badData.wireErrors[0].validPins?.includes('anode'), 'Must return exact valid pins for self-correction')

  // Direct 3V3 -> GND short circuit must block power-on!
  const shortRes = executeAgentCommand('lab_build_circuit', {
    reset: true,
    wires: [['esp32-1:3V3', 'esp32-1:GND_L']],
    run: true,
  })
  assert.equal(shortRes.ok, true)
  const shortData = shortRes.data as {
    running: boolean
    powerBlockedByErc: boolean
    erc: { safeToPower: boolean; errorCount: number }
  }
  assert.equal(shortData.erc.safeToPower, false)
  assert.ok(shortData.erc.errorCount >= 1)
  assert.equal(shortData.powerBlockedByErc, true)
  assert.equal(shortData.running, false, 'Power must remain OFF during short circuit')
})

test('agent runtime supports granular add/move/elevate/unwire, templates, 22 lessons & camera control', () => {
  executeAgentCommand('lab_reset')
  const added = executeAgentCommand('lab_add_part', { type: 'servo', x: 1.5, z: -2.2 })
  assert.equal(added.ok, true)
  const servoId = (added.data as { id: string }).id

  const moved = executeAgentCommand('lab_move_part', { id: servoId, dy: 0.75, rotate90: true })
  assert.equal(moved.ok, true)
  const pos = (moved.data as { pos: { y: number }; rotDeg: number }).pos
  assert.ok(pos.y >= 0.7, `Expected elevated servo Y >= 0.7, got ${pos.y}`)

  const tpl = executeAgentCommand('lab_load_template', { templateId: 'genuflex-lab' })
  assert.equal(tpl.ok, true)

  const list = executeAgentCommand('lesson_list')
  assert.equal(list.ok, true)
  assert.equal((list.data as { total: number }).total, 22)

  const opened = executeAgentCommand('lesson_open', { lessonId: 'genu-flex' })
  assert.equal(opened.ok, true)
  assert.equal((opened.data as { activeLessonId: string }).activeLessonId, 'genu-flex')

  const cam = executeAgentCommand('camera_control', { action: 'reset' })
  assert.equal(cam.ok, true)
})

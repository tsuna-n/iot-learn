import assert from 'node:assert/strict'
import test from 'node:test'
import { executeAgentCommand } from './agentBridgeRuntime.ts'

test('agent runtime discovers 50 catalog items, valid pins, and breadboard coordinate schema', () => {
  const cat = executeAgentCommand('lab_catalog', { includePins: true })
  assert.equal(cat.ok, true)
  const catData = cat.data as {
    total: number
    templates: Array<{ id: string }>
    items: Array<{ key: string; pins: string[] }>
  }
  assert.equal(catData.total, 50, 'Must expose all 50 Free IoT Lab hardware items')
  assert.ok(catData.items.some((i) => i.key === 'mpu6050-module' && i.pins.includes('sda')))
  assert.ok(
    catData.templates.some((t) => t.id === 'genuflex-v1-iot'),
    'Catalog must advertise the genuflex-v1-iot template',
  )

  // All 5 GENU-Flex V1 IoT devices expose their real wiring pins through the agent catalog
  const expected: Record<string, string[]> = {
    'lipo-battery-3v7': ['pos', 'neg'],
    'vbat-divider-module': ['vbat_in', 'vout_adc', 'gnd'],
    'emergency-release-switch': ['sig', 'gnd'],
    'hall-detent-sensor': ['vcc', 'gnd', 'out'],
    'i2c-hub-4ch': ['vcc', 'gnd', 'sda_in', 'scl_in', 'sda_out', 'scl_out'],
  }
  for (const [key, pins] of Object.entries(expected)) {
    const item = catData.items.find((i) => i.key === key)
    assert.ok(item, `Catalog must include ${key}`)
    assert.deepEqual([...item.pins].sort(), [...pins].sort(), `${key} pins must match the registry`)
  }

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
  assert.equal((list.data as { total: number }).total, 23)

  const opened = executeAgentCommand('lesson_open', { lessonId: 'genu-flex' })
  assert.equal(opened.ok, true)
  assert.equal((opened.data as { activeLessonId: string }).activeLessonId, 'genu-flex')

  // Lesson 23 (GENU-Flex V1 wearable) must be openable through the agent bridge as well
  const wearable = executeAgentCommand('lesson_open', { lessonId: 'genu-flex-v1' })
  assert.equal(wearable.ok, true)
  assert.equal((wearable.data as { activeLessonId: string }).activeLessonId, 'genu-flex-v1')

  const cam = executeAgentCommand('camera_control', { action: 'reset' })
  assert.equal(cam.ok, true)
})

test('agent CLI aliases resolve all 5 GENU-Flex V1 IoT parts and load the genuflex-v1-iot template cleanly', () => {
  executeAgentCommand('lab_reset')

  const aliases: Array<[string, string]> = [
    ['lipo', 'lipo-battery-3v7'],
    ['vbat', 'vbat-divider-module'],
    ['divider', 'vbat-divider-module'],
    ['estop', 'emergency-release-switch'],
    ['emergency', 'emergency-release-switch'],
    ['hall', 'hall-detent-sensor'],
    ['detent', 'hall-detent-sensor'],
    ['i2chub', 'i2c-hub-4ch'],
    ['hub', 'i2c-hub-4ch'],
  ]
  for (const [alias, definitionId] of aliases) {
    const res = executeAgentCommand('lab_add_part', { type: alias })
    assert.equal(res.ok, true, `Alias "${alias}" must resolve, got: ${res.error}`)
    const data = res.data as { id: string; type: string; pins: string[] }
    assert.equal(data.type, definitionId, `Alias "${alias}" must map to ${definitionId}`)
    assert.ok(data.pins.length > 0, `${alias} must expose pins for self-correcting wiring`)
    assert.ok(data.id.length > 0)
  }

  // Loading the full Notion V1 template through the bridge keeps ERC at 0 errors
  const loaded = executeAgentCommand('lab_load_template', { templateId: 'genuflex-v1-iot', includeSketch: true })
  assert.equal(loaded.ok, true, `Template load failed: ${loaded.error}`)
  const data = loaded.data as {
    components: Array<{ type: string }>
    wires: Array<{ from: string; to: string }>
    erc: { safeToPower: boolean; errorCount: number; faults: Array<{ severity: string }> }
    sketch: string
  }
  assert.equal(data.erc.safeToPower, true, `Template ERC blocked: ${JSON.stringify(data.erc.faults)}`)
  assert.equal(data.erc.errorCount, 0)
  assert.ok(data.components.length >= 14, `Template must place the full harness, got ${data.components.length}`)
  assert.ok(data.components.some((c) => c.type === 'lipo-battery-3v7'))
  assert.ok(data.components.some((c) => c.type === 'i2c-hub-4ch'))
  assert.ok(data.components.some((c) => c.type === 'vbat-divider-module'))
  assert.ok(data.components.some((c) => c.type === 'emergency-release-switch'))
  assert.ok(data.components.some((c) => c.type === 'hall-detent-sensor'))
  assert.ok(data.wires.length >= 40, `Template must wire the whole harness, got ${data.wires.length}`)
  assert.match(data.sketch, /GENU-Flex V1 IoT/)
  assert.match(data.sketch, /PIN_EMERGENCY_SW/)
  assert.match(data.sketch, /PIN_HALL_DETENT/)
})

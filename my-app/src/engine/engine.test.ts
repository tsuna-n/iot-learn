import assert from 'node:assert/strict'
import test from 'node:test'
import { lessons } from '../lessons.js'
import { LAB_CATALOG } from '../components/ui/labCatalog.ts'
import { componentRegistry } from './componentRegistry.ts'
import { resolveSceneWires, validateCircuit } from './circuitGraph.ts'
import { ESP32_PIN_LAYOUT, ESP32_VARIANTS, getEsp32PinLocalPosition, validateGpioUsage } from './esp32Pinout.ts'
import { LESSON_SCENES, getLessonScene } from './lessonScenes.ts'
import { computeSimulationSnapshot, formatSerialLine } from './simulationEngine.ts'

test('component registry provides all 23+ required IoT components', () => {
  const required = [
    'esp32',
    'breadboard',
    'led',
    'rgb-led',
    'resistor',
    'potentiometer',
    'ldr',
    'ultrasonic',
    'oled',
    'lcd',
    'servo',
    'stepper',
    'dc-motor',
    'h-bridge',
    'ir-sensor',
    'relay',
    'water-pump',
    'keypad',
    'solar-panel',
    'buzzer',
    'reed-switch',
    'neopixel-ring',
    'wire',
  ]
  for (const id of required) {
    const def = componentRegistry.get(id)
    assert.ok(def, `Component ${id} must exist in registry`)
    assert.ok(def.name.length > 0)
    assert.ok(def.description.length > 0)
  }
})

test('ESP32 variant validator distinguishes Classic ESP32 vs ESP32-C3 accurately', () => {
  assert.equal(ESP32_VARIANTS['esp32-wroom-32'].hasTouch, true)
  assert.equal(ESP32_VARIANTS['esp32-c3'].hasTouch, false)
  assert.equal(ESP32_VARIANTS['esp32-wroom-32'].hasBluetoothClassic, true)
  assert.equal(ESP32_VARIANTS['esp32-c3'].hasBluetoothClassic, false)

  // GPIO 34 is input-only on classic ESP32
  assert.equal(validateGpioUsage('esp32-wroom-32', '34', 'adc1').valid, true)
  assert.equal(validateGpioUsage('esp32-wroom-32', '34', 'digital-out').valid, false)
  assert.equal(validateGpioUsage('esp32-wroom-32', '34', 'input-pullup').valid, false)

  // GPIO 34 does not exist on ESP32-C3
  assert.equal(validateGpioUsage('esp32-c3', '34', 'adc1').valid, false)

  // Capacitive touch works on classic ESP32 GPIO 4, fails on ESP32-C3
  assert.equal(validateGpioUsage('esp32-wroom-32', '4', 'touch').valid, true)
  assert.equal(validateGpioUsage('esp32-c3', '4', 'touch').valid, false)

  // ADC2 warns when Wi-Fi is active
  const adc2Wifi = validateGpioUsage('esp32-wroom-32', '4', 'adc2', true)
  assert.equal(adc2Wifi.valid, false)
  assert.equal(adc2Wifi.severity, 'warning')
})

test('all 22 lessons have matching 3D scenes with 100% valid wire endpoints on their target ESP32 variant', () => {
  assert.equal(LESSON_SCENES.length, 22)
  assert.equal(lessons.length, 22)

  for (const lesson of lessons) {
    const scene = getLessonScene(lesson.id)
    assert.equal(scene.lessonId, lesson.id, `Scene ID should match lesson ${lesson.id}`)
    assert.equal(scene.simulation, lesson.simulation, `Simulation kind should match ${lesson.id}`)
    assert.ok(scene.components.length >= 1, `${lesson.id} needs components`)
    assert.ok(scene.pinout.length >= 1, `${lesson.id} needs pinout table rows`)
    assert.ok(scene.schematic.branches.length >= 1, `${lesson.id} needs schematic branches`)

    const { resolved, missing } = resolveSceneWires(scene.components, scene.wires)
    assert.deepEqual(missing, [], `${lesson.id} has unresolved wire terminals: ${missing.join('; ')}`)
    assert.equal(resolved.length, scene.wires.length)

    const targetVariant = scene.targetBoard ?? 'esp32-wroom-32'
    const report = validateCircuit(scene.components, scene.wires, scene.pinout, targetVariant, Boolean(scene.requiresWifi))
    assert.equal(report.valid, true, `${lesson.id} should validate cleanly on ${targetVariant}: ${JSON.stringify(report.pinChecks.filter((p) => !p.valid))}`)

    assert.ok(scene.overviewBullets.length > 0, `${lesson.id} needs overviewBullets`)
    assert.ok(scene.exampleNotes.length > 0, `${lesson.id} needs exampleNotes`)
    assert.ok(scene.specifications.length > 0, `${lesson.id} needs specifications`)
    assert.ok(scene.callouts.length > 0, `${lesson.id} needs 3D callouts`)

    for (const param of scene.editableParams) {
      const tokenRegex = new RegExp(`\\b${param.tokenPattern}\\b`)
      assert.match(
        lesson.sketch,
        tokenRegex,
        `${lesson.id} editableParam "${param.key}" token "${param.tokenPattern}" must appear in sketch`,
      )
      assert.equal(
        (param.max - param.min) % param.step,
        0,
        `${lesson.id} editableParam "${param.key}" range (${param.min}..${param.max}) must align with step ${param.step}`,
      )
      assert.equal(
        (param.defaultValue - param.min) % param.step,
        0,
        `${lesson.id} editableParam "${param.key}" defaultValue ${param.defaultValue} must align with min ${param.min} and step ${param.step}`,
      )
    }
  }
})

test('simulation engine supports live sketch parameter overrides and serial telemetry', () => {
  // Custom blink delay (200 ms instead of 500 ms)
  const fast0 = computeSimulationSnapshot({ simulation: 'blink' }, true, 0, 0, {}, { blinkDelay: 200 })
  const fast1 = computeSimulationSnapshot({ simulation: 'blink' }, true, 250, 0, {}, { blinkDelay: 200 })
  assert.deepEqual(fast0.leds, [true, false])
  assert.deepEqual(fast1.leds, [false, true])
  assert.equal(fast0.gpioStates['18']?.high, true)
  assert.equal(fast1.gpioStates['19']?.high, true)

  // Fridge alarm delay parameter
  const early = computeSimulationSnapshot({ simulation: 'switch' }, true, 1000, 100, { doorOpenedAt: 0 }, { alarmDelay: 3000 })
  const triggered = computeSimulationSnapshot({ simulation: 'switch' }, true, 3500, 100, { doorOpenedAt: 0 }, { alarmDelay: 3000 })
  assert.equal(early.alarmTriggered, false)
  assert.equal(triggered.alarmTriggered, true)

  // Night light darkThreshold parameter (at 50% input => ADC 2048)
  const brightAt1500 = computeSimulationSnapshot({ simulation: 'light' }, true, 500, 50, {}, { darkThreshold: 1500 })
  const darkAt2500 = computeSimulationSnapshot({ simulation: 'light' }, true, 500, 50, {}, { darkThreshold: 2500 })
  assert.equal(brightAt1500.active, false)
  assert.equal(darkAt2500.active, true)

  // Automatic pump dryThreshold ADC cutoff parameter (at 45% moisture: 2800 -> ~32% cutoff hydrated; 1600 -> ~61% cutoff watering)
  const hydrated = computeSimulationSnapshot({ simulation: 'pump' }, true, 500, 45, {}, { dryThreshold: 2800 })
  const watering = computeSimulationSnapshot({ simulation: 'pump' }, true, 500, 45, {}, { dryThreshold: 1600 })
  assert.equal(hydrated.active, false)
  assert.equal(watering.active, true)

  // Ultrasonic radar sweepDelay parameter changes sweep angle at same elapsed time
  const slowSweep = computeSimulationSnapshot({ simulation: 'radar' }, true, 1200, 50, {}, { sweepDelay: 180 })
  const fastSweep = computeSimulationSnapshot({ simulation: 'radar' }, true, 1200, 50, {}, { sweepDelay: 40 })
  assert.notEqual(slowSweep.radarSweep, fastSweep.radarSweep)

  // Serial monitor lines for all 20 lessons
  for (const lesson of lessons) {
    const snap = computeSimulationSnapshot(lesson, true, 1200, 55, { code: '1234' })
    const line = formatSerialLine(snap)
    assert.ok(typeof line === 'string' && line.length > 0, `Serial line missing for ${lesson.id}`)
  }
})

test('every IoT Lab catalog entry maps to a registered 3D component and Lesson ESP32 pin layout aligns', () => {
  assert.ok(LAB_CATALOG.length >= 27, `Expected >= 27 Lab catalog entries, got ${LAB_CATALOG.length}`)
  const seenKeys = new Set<string>()
  for (const item of LAB_CATALOG) {
    assert.ok(!seenKeys.has(item.key), `Duplicate LAB_CATALOG key: ${item.key}`)
    seenKeys.add(item.key)
    const def = componentRegistry.get(item.definitionId)
    assert.ok(def, `LAB_CATALOG item ${item.key} references unknown component ${item.definitionId}`)
    assert.ok(def.pins.length > 0, `LAB_CATALOG item ${item.key} must expose clickable 3D pins`)
  }

  // Verify Lesson ESP32 header alignment matches ESP32_PIN_LAYOUT
  const enPos = getEsp32PinLocalPosition('EN')
  const g23Pos = getEsp32PinLocalPosition('23')
  const g18Pos = getEsp32PinLocalPosition('18')
  assert.equal(enPos.x, ESP32_PIN_LAYOUT.startX)
  assert.equal(enPos.z, ESP32_PIN_LAYOUT.rowZ)
  assert.equal(g23Pos.z, -ESP32_PIN_LAYOUT.rowZ)
  assert.equal(g18Pos.y, ESP32_PIN_LAYOUT.pinY)
})

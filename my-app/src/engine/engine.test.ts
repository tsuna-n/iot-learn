import assert from 'node:assert/strict'
import test from 'node:test'
import { lessons } from '../lessons.js'
import { componentRegistry } from './componentRegistry.ts'
import { resolveSceneWires, validateCircuit } from './circuitGraph.ts'
import { ESP32_VARIANTS, validateGpioUsage } from './esp32Pinout.ts'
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

test('all 20 lessons have matching 3D scenes with 100% valid wire endpoints on classic ESP32', () => {
  assert.equal(LESSON_SCENES.length, 20)
  assert.equal(lessons.length, 20)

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

    const report = validateCircuit(scene.components, scene.wires, scene.pinout, 'esp32-wroom-32', Boolean(scene.requiresWifi))
    assert.equal(report.valid, true, `${lesson.id} should validate cleanly on Classic ESP32: ${JSON.stringify(report.pinChecks.filter((p) => !p.valid))}`)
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

  // Serial monitor lines for all 20 lessons
  for (const lesson of lessons) {
    const snap = computeSimulationSnapshot(lesson, true, 1200, 55, { code: '1234' })
    const line = formatSerialLine(snap)
    assert.ok(typeof line === 'string' && line.length > 0, `Serial line missing for ${lesson.id}`)
  }
})

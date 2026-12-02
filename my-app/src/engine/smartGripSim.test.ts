import assert from 'node:assert/strict'
import test from 'node:test'
import { lessons } from '../lessons.js'
import { SMARTGRIP_META, SMARTGRIP_SECTIONS } from '../data/smartGripData.ts'
import { buildSmartGripSchematic } from '../data/smartGripSchematic.ts'
import {
  SMARTGRIP_PARTS,
  SMARTGRIP_PART_MAP,
  SMARTGRIP_WIRES,
  resolveSmartGripPinWorld,
} from '../components/three/smartgrip/smartGripLayout.ts'
import { validateCircuit } from './circuitGraph.ts'
import { componentRegistry } from './componentRegistry.ts'
import { checkElectricalRules } from './electricalRules.ts'
import { getLessonScene } from './lessonScenes.ts'
import { SANDBOX_TEMPLATES, evaluateSandboxCircuit } from './sandboxRuntime.ts'
import { LAB_CATALOG } from '../components/ui/labCatalog.ts'
import type { ComponentInstance } from './types.ts'
import {
  SMARTGRIP_PIN_MAP,
  calibrateSmartGripBaseline,
  computeFsrResistanceOhms,
  computeRgbOutputs,
  computeVoltageDividerAdc,
  createInitialSmartGripState,
  formatSmartGripSerialLine,
  stepSmartGripSimulation,
} from './smartGripSim.ts'

test('SmartGrip lesson metadata, 10 bilingual curriculum sections, and schematic are complete', () => {
  const sgLesson = lessons.find((l) => l.id === 'smartgrip')
  assert.ok(sgLesson, 'smartgrip lesson must be registered in lessons.js')
  assert.equal(sgLesson.title, 'SmartGrip — Smart Hand Grip Trainer')
  assert.equal(sgLesson.category, 'Advanced / Healthcare IoT')
  assert.equal(sgLesson.difficulty, 'Advanced')
  assert.match(sgLesson.summary, /ESP32-C3.*force sensors.*RGB.*vibration motor/i)

  assert.equal(SMARTGRIP_SECTIONS.length, 10, 'SmartGrip must provide all 10 educational sections')
  for (let i = 0; i < 10; i++) {
    const sec = SMARTGRIP_SECTIONS[i]
    assert.equal(sec.number, i + 1)
    assert.ok(sec.title.en.length > 5 && sec.title.th.length > 5)
    assert.ok(sec.objectives.length >= 2)
    assert.ok(sec.components.length >= 1)
    assert.ok(sec.wiringExplanation.en.length > 20 && sec.wiringExplanation.th.length > 20)
    assert.ok(sec.commonMistakes.length >= 2)
    assert.ok(sec.practicalExercise.en.length > 20 && sec.practicalExercise.th.length > 20)
    assert.match(sec.arduinoCode, /void setup\(\)/)
  }

  assert.ok(SMARTGRIP_META.medicalDisclaimer.en.includes('not medically calibrated'))
  assert.ok(SMARTGRIP_META.simulatorNotice.en.includes('not compiled'))

  const schematic = buildSmartGripSchematic({ greenMin: 35, redMin: 80 }, 460)
  assert.ok(schematic.svg.includes('<svg') && schematic.svg.includes('ESP32-C3') && schematic.svg.includes('AO3400'))
  assert.ok(schematic.notes.length >= 4)
})

test('SmartGrip 3D hardware models, pin mapping, and electrical safety wiring invariants hold', () => {
  // Verify exact GPIO mapping requested
  assert.deepEqual(SMARTGRIP_PIN_MAP, {
    fsr1: '0',
    fsr2: '1',
    fsr3: '3',
    rgbRed: '4',
    rgbGreen: '5',
    rgbBlue: '6',
    motorGate: '7',
    calibButton: '10',
  })

  // Verify ESP32-C3 circuit graph validates with zero pin or wire errors
  const scene = getLessonScene('smartgrip')
  assert.equal(scene.targetBoard, 'esp32-c3')
  const report = validateCircuit(scene.components, scene.wires, scene.pinout, 'esp32-c3', false)
  assert.equal(report.valid, true, `ESP32-C3 validation failed: ${JSON.stringify(report.pinChecks)}`)
  assert.deepEqual(report.wireErrors, [])

  // Verify every 3D wire connects to an existing component pin across all 4 scene views
  assert.ok(SMARTGRIP_PARTS.length >= 24)
  assert.ok(SMARTGRIP_WIRES.length >= 35)
  const views = ['assembled', 'exploded', 'wiring', 'interactive'] as const
  for (const w of SMARTGRIP_WIRES) {
    const fromPart = SMARTGRIP_PART_MAP.get(w.fromPart)
    const toPart = SMARTGRIP_PART_MAP.get(w.toPart)
    assert.ok(fromPart, `Wire ${w.id} missing fromPart ${w.fromPart}`)
    assert.ok(toPart, `Wire ${w.id} missing toPart ${w.toPart}`)
    assert.ok(fromPart.pins[w.fromPin], `Wire ${w.id} invalid pin ${w.fromPart}.${w.fromPin}`)
    assert.ok(toPart.pins[w.toPin], `Wire ${w.id} invalid pin ${w.toPart}.${w.toPin}`)
    for (const v of views) {
      const pA = resolveSmartGripPinWorld(w.fromPart, w.fromPin, fromPart.poses[v])
      const pB = resolveSmartGripPinWorld(w.toPart, w.toPin, toPart.poses[v])
      assert.ok(Number.isFinite(pA.x) && Number.isFinite(pA.y) && Number.isFinite(pA.z))
      assert.ok(Number.isFinite(pB.x) && Number.isFinite(pB.y) && Number.isFinite(pB.z))
    }
  }

  // Electrical Safety Invariant 1: Motor MUST NOT be connected directly to ESP32-C3 GPIO
  const directMotorGpio = SMARTGRIP_WIRES.some(
    (w) =>
      (w.fromPart === 'esp32-c3' && w.toPart === 'coin-motor') ||
      (w.fromPart === 'coin-motor' && w.toPart === 'esp32-c3'),
  )
  assert.equal(directMotorGpio, false, 'Motor must NEVER connect directly to ESP32-C3 GPIO')

  // Electrical Safety Invariant 2: Raw 18650 battery MUST NOT connect directly to ESP32-C3 3V3
  const directBatteryMcu = SMARTGRIP_WIRES.some(
    (w) =>
      (w.fromPart === 'battery-18650' && w.toPart === 'esp32-c3') ||
      (w.fromPart === 'esp32-c3' && w.toPart === 'battery-18650'),
  )
  assert.equal(directBatteryMcu, false, 'Raw 18650 battery must NEVER connect directly to ESP32-C3')

  // Verify flyback diode cathode connects to Motor (+) / +3.3V and anode connects to Motor (-)
  const flybackCathode = SMARTGRIP_WIRES.find((w) => w.fromPart === 'diode-1n5819' && w.fromPin === 'cathode')
  const flybackAnode = SMARTGRIP_WIRES.find((w) => w.toPart === 'diode-1n5819' && w.toPin === 'anode')
  assert.ok(flybackCathode && flybackCathode.toPart === 'coin-motor' && flybackCathode.toPin === 'pos')
  assert.ok(flybackAnode && flybackAnode.fromPart === 'coin-motor' && flybackAnode.fromPin === 'neg')
})

test('FSR voltage divider math, Common-Anode polarity, hysteresis, calibration, and rep detection work deterministically', () => {
  // 1. Voltage divider monotonicity & 0..4095 range
  const rIdle = computeFsrResistanceOhms(0)
  const rMid = computeFsrResistanceOhms(50)
  const rHigh = computeFsrResistanceOhms(100)
  assert.ok(rIdle > rMid && rMid > rHigh)
  const divIdle = computeVoltageDividerAdc(rIdle)
  const divMid = computeVoltageDividerAdc(rMid)
  const divHigh = computeVoltageDividerAdc(rHigh)
  assert.ok(divIdle.adc >= 0 && divIdle.adc < divMid.adc && divMid.adc < divHigh.adc && divHigh.adc <= 4095)

  // 2. Common-Anode PWM inversion (active LOW)
  const redCa = computeRgbOutputs('red', 'common-anode')
  const redCc = computeRgbOutputs('red', 'common-cathode')
  assert.equal(redCa.gpioPwm[0], 255 - redCa.logical[0])
  assert.equal(redCc.gpioPwm[0], redCc.logical[0])

  // 3. Default zone thresholds (0-34% Blue, 35-79% Green, 80-100% Red + Motor ON) & hysteresis
  let st = createInitialSmartGripState({ smoothingAlpha: 1.0 })
  assert.equal(st.zone, 'blue')
  assert.equal(st.motorActive, false)

  // Squeeze to ~55% -> Green zone, motor still OFF
  st = stepSmartGripSimulation({ ...st, rawFingerPressure: [55, 55, 55] }, 60)
  assert.equal(st.zone, 'green')
  assert.equal(st.motorActive, false)

  // Squeeze to 92% -> Red zone, motor ON, MOSFET gate at 3.3V
  st = stepSmartGripSimulation({ ...st, rawFingerPressure: [92, 92, 92] }, 60)
  assert.equal(st.zone, 'red')
  assert.equal(st.motorActive, true)
  assert.equal(st.mosfetGateVolts, 3.3)

  // Drop back to 0% -> flyback clamping pulse triggers when motor turns OFF
  st = stepSmartGripSimulation({ ...st, rawFingerPressure: [0, 0, 0] }, 60)
  assert.equal(st.zone, 'blue')
  assert.equal(st.motorActive, false)
  assert.ok(st.flybackPulse > 0.5, '1N5819 flyback clamp pulse must trigger on motor turn-off')

  // 4. Baseline calibration zeroes out resting preload
  let calSt = createInitialSmartGripState({ smoothingAlpha: 1.0 })
  calSt = stepSmartGripSimulation({ ...calSt, rawFingerPressure: [18, 18, 18] }, 60)
  assert.ok(calSt.gripPercent > 5)
  calSt = calibrateSmartGripBaseline(calSt)
  assert.equal(calSt.gripPercent, 0)
  assert.equal(calSt.calibrationCount, 1)

  // 5. Debounced repetition detection (short spike ignored; clean squeeze + release counts 1 rep)
  let repSt = createInitialSmartGripState({ smoothingAlpha: 1.0 })
  // Brief 40ms glitch should NOT trigger rep
  repSt = stepSmartGripSimulation({ ...repSt, rawFingerPressure: [65, 65, 65] }, 40)
  repSt = stepSmartGripSimulation({ ...repSt, rawFingerPressure: [0, 0, 0] }, 200)
  assert.equal(repSt.repCount, 0)

  // Sustained squeeze (>=180ms) followed by clean release (>=140ms) -> 1 rep!
  repSt = stepSmartGripSimulation({ ...repSt, rawFingerPressure: [70, 70, 70] }, 100)
  repSt = stepSmartGripSimulation({ ...repSt, rawFingerPressure: [70, 70, 70] }, 120)
  assert.equal(repSt.repPhase, 'squeezing')
  assert.ok(repSt.gripDurationMs >= 200)
  assert.ok(repSt.peakGripPercent >= 60)
  repSt = stepSmartGripSimulation({ ...repSt, rawFingerPressure: [0, 0, 0] }, 100)
  repSt = stepSmartGripSimulation({ ...repSt, rawFingerPressure: [0, 0, 0] }, 100)
  assert.equal(repSt.repCount, 1)

  // 6. Power switch OFF & TP4056 simultaneous charge+operate safety warning
  const conflict = stepSmartGripSimulation({ ...repSt, powerOn: true, usbCharging: true }, 50)
  assert.equal(conflict.chargePowerConflict, true)
  assert.ok(conflict.safetyNotice?.includes('TP4056'))
  assert.ok(formatSmartGripSerialLine(conflict).includes('WARN'))

  const offSafe = stepSmartGripSimulation({ ...conflict, powerOn: false, usbCharging: true }, 50)
  assert.equal(offSafe.chargePowerConflict, false)
  assert.equal(offSafe.zone, 'off')
  assert.equal(offSafe.motorActive, false)
  assert.equal(offSafe.currentDrawMa, 0)
})

test('IoT Lab includes all SmartGrip & GENU-Flex hardware models, ERC safety checks, and live MOSFET/RGB/FSR evaluation', () => {
  assert.ok(LAB_CATALOG.length >= 45, `Expected >= 45 Lab catalog items, got ${LAB_CATALOG.length}`)
  const requiredNewKeys = [
    'rgb-led-ca',
    'res-100',
    'res-100k',
    'schottky-1n5819',
    'fsr-sensor',
    'tactile-button',
    'ao3400-mosfet',
    'coin-vibe-motor',
    'esp32-c3-super-mini',
    'battery-18650',
    'tp4056-module',
    'buck-boost-3v3',
    'slide-switch',
  ]
  for (const key of requiredNewKeys) {
    const item = LAB_CATALOG.find((c) => c.key === key)
    assert.ok(item, `Missing new SmartGrip Lab catalog item: ${key}`)
    const def = componentRegistry.get(item.definitionId)
    assert.ok(def && def.pins.length > 0, `Lab item ${key} must resolve to registry def with pins`)
  }

  // ERC Safety 1: Direct GPIO -> Coin Vibration Motor must be blocked
  const mkComp = (id: string, definitionId: string): ComponentInstance => ({
    id,
    definitionId,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
    properties: {},
  })
  const directMotor = checkElectricalRules(
    [mkComp('esp32-1', 'esp32'), mkComp('motor-1', 'coin-vibe-motor')],
    [
      { id: 'w1', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'motor-1', toPinId: 'pos', color: '#dc4a38' },
      { id: 'w2', fromComponentId: 'motor-1', fromPinId: 'neg', toComponentId: 'esp32-1', toPinId: 'GND_L', color: '#2c3138' },
    ],
  )
  assert.equal(directMotor.safeToPower, false, 'Direct GPIO -> coin vibration motor must fail ERC')

  // ERC Safety 2: Raw 18650 Li-ion cell -> ESP32 3V3 must be blocked
  const rawBattery = checkElectricalRules(
    [mkComp('esp32-1', 'esp32'), mkComp('bat-1', 'battery-18650')],
    [{ id: 'w1', fromComponentId: 'bat-1', fromPinId: 'pos', toComponentId: 'esp32-1', toPinId: '3V3', color: '#dc4a38' }],
  )
  assert.equal(rawBattery.safeToPower, false, 'Raw 18650 battery -> ESP32 3V3 must fail ERC')

  // SmartGrip Lab template passes ERC on BOTH Classic ESP32 and ESP32-C3 and simulates MOSFET + Active-LOW RGB live
  const sgTpl = SANDBOX_TEMPLATES.find((t) => t.id === 'smartgrip-lab')
  assert.ok(sgTpl, 'smartgrip-lab template must exist in SANDBOX_TEMPLATES')
  const ercClassic = checkElectricalRules(sgTpl.components, sgTpl.wires, 'esp32-wroom-32')
  assert.equal(ercClassic.safeToPower, true, `Classic ERC failed: ${JSON.stringify(ercClassic.faults)}`)
  assert.equal(ercClassic.errorCount, 0)
  const ercC3 = checkElectricalRules(sgTpl.components, sgTpl.wires, 'esp32-c3')
  assert.equal(ercC3.safeToPower, true, `C3 ERC failed: ${JSON.stringify(ercC3.faults)}`)
  assert.equal(ercC3.errorCount, 0)

  // GPIO 18 HIGH -> MOSFET ON -> Coin Motor ON (78 mA); GPIO 5 LOW -> Common-Anode RGB ON
  const evOn = evaluateSandboxCircuit(
    sgTpl.components,
    sgTpl.wires,
    { '4': 'LOW', '5': 'LOW', '18': 'HIGH', '19': 'HIGH' },
    {},
    100,
    true,
    true,
  )
  assert.equal(evOn.componentStates['mosfet-1'].energized, true)
  assert.equal(evOn.componentStates['motor-1'].energized, true)
  assert.equal(evOn.componentStates['motor-1'].currentMa, 78)
  assert.equal(evOn.componentStates['rgb-1'].energized, true)
  assert.equal(evOn.componentStates['fsr-1'].energized, true)

  // GPIO 18 LOW -> MOSFET OFF -> Coin Motor OFF; GPIO 5 & 19 HIGH -> Common-Anode RGB OFF
  const evOff = evaluateSandboxCircuit(
    sgTpl.components,
    sgTpl.wires,
    { '4': 'LOW', '5': 'HIGH', '18': 'LOW', '19': 'HIGH' },
    {},
    100,
    true,
    true,
  )
  assert.equal(evOff.componentStates['mosfet-1'].energized, false)
  assert.equal(evOff.componentStates['motor-1'].energized, false)
  assert.equal(evOff.componentStates['rgb-1'].energized, false)
})

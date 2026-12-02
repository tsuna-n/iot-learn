/**
 * All 20 Learn ESP32 Lessons — Single source of truth synchronized with
 * https://learn-esp32.vercel.app/ (titles, descriptions, Arduino sketches, pinouts, specs).
 */

import {
  REFERENCE_LESSONS_RAW,
  getDefaultRefValues,
  renderPlainRefCode,
} from './data/referenceLessonsData.js'
import { SMARTGRIP_META, SMARTGRIP_REF_LESSON } from './data/smartGripData.ts'

const LESSON_META_BY_REF_ID = {
  board: { id: 'meet-esp32', simulation: 'board', category: 'Getting started' },
  blink: { id: 'flash-two-leds', simulation: 'blink', category: 'Digital outputs' },
  button: { id: 'fridge-alarm', simulation: 'switch', category: 'Digital inputs', initialInput: 0, inputLabel: 'Door open' },
  wifi: { id: 'wifi-switch', simulation: 'wifi', category: 'Wireless', initialInput: 0, inputLabel: 'Remote LED' },
  sound: { id: 'piezo-siren', simulation: 'buzzer', category: 'Pulse and sound', initialInput: 45, inputLabel: 'Pitch' },
  piano: { id: 'touch-piano', simulation: 'touch', category: 'Capacitive inputs', initialInput: 0, inputLabel: 'Touch key' },
  knob: { id: 'led-ring-gauge', simulation: 'ring', category: 'Analog inputs', initialInput: 60, inputLabel: 'Potentiometer' },
  rgb: { id: 'rgb-mood-lamp', simulation: 'rgb', category: 'Pulse and sound', initialInput: 40, inputLabel: 'Color blend' },
  light: { id: 'night-light', simulation: 'light', category: 'Analog inputs', initialInput: 80, inputLabel: 'Room light' },
  sensor: { id: 'distance-meter', simulation: 'distance', category: 'Sensors', initialInput: 55, inputLabel: 'Obstacle distance' },
  motor: { id: 'motor-wheel', simulation: 'motor', category: 'Motion', initialInput: 65, inputLabel: 'Motor speed' },
  servo: { id: 'beam-barrier', simulation: 'gate', category: 'Motion', initialInput: 0, inputLabel: 'Beam broken' },
  bluetooth: { id: 'bluetooth-switch', simulation: 'bluetooth', category: 'Wireless', initialInput: 0, inputLabel: 'Bluetooth command' },
  espnow: { id: 'espnow-pair', simulation: 'espnow', category: 'Wireless', initialInput: 0, inputLabel: 'Sender button' },
  project: { id: 'parking-bay', simulation: 'parking', category: 'Sensors', initialInput: 40, inputLabel: 'Car distance' },
  pump: { id: 'automatic-pump', simulation: 'pump', category: 'Control loops', initialInput: 40, inputLabel: 'Water level' },
  keypad: { id: 'keypad-lock', simulation: 'keypad', category: 'Digital inputs', initialInput: 0, inputLabel: 'Keypad PIN' },
  solar: { id: 'solar-tracker', simulation: 'solar', category: 'Control loops', initialInput: 50, inputLabel: 'Sun position' },
  radar: { id: 'ultrasonic-radar', simulation: 'radar', category: 'Sensors', initialInput: 30, inputLabel: 'Target position' },
  stepper: { id: 'pick-and-place', simulation: 'robot', category: 'Motion', initialInput: 50, inputLabel: 'Target bin' },
  smartgrip: {
    id: 'smartgrip',
    simulation: 'smartgrip',
    category: SMARTGRIP_META.category.en,
    difficulty: SMARTGRIP_META.difficulty.en,
    description: SMARTGRIP_META.description.en,
    initialInput: 0,
    inputLabel: 'Grip intensity',
  },
}

function stripTags(html) {
  return String(html ?? '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').trim()
}

export const lessons = [...REFERENCE_LESSONS_RAW, SMARTGRIP_REF_LESSON].map((ref) => {
  const meta = LESSON_META_BY_REF_ID[ref.id] ?? {
    id: ref.id,
    simulation: ref.sim,
    category: 'Basics',
  }
  const defaults = getDefaultRefValues(ref)
  const sketch = renderPlainRefCode(ref, defaults)
  const parts =
    ref.id === 'smartgrip'
      ? [
          'ESP32-C3 Super Mini (16-pin)',
          '3× Round FSR Force Sensors',
          '4-Pin RGB LED (Common-Anode)',
          '3× 10 kΩ + 3× 220 Ω + 100 Ω + 100 kΩ Resistors',
          'AO3400 N-MOSFET + 1N5819 Schottky Diode',
          '3V Coin Vibration Motor',
          '4-Pin Tactile Calibration Button',
          '18650 Li-Ion + TP4056 USB-C + Slide Switch + 3.3V Buck-Boost',
          '3D-Printed Grip Enclosure + EVA Grip Padding',
        ]
      : Array.from(
          new Set([
            'ESP32 DevKit V1',
            ...ref.callouts.map((c) => stripTags(c.title)).filter(Boolean),
          ]),
        )
  const wiring = ref.pinout.map(([pin, to, what]) => `${pin} → ${to}. ${what}`)
  const goal = ref.example?.[0] ? stripTags(ref.example[0]) : stripTags(ref.lede)

  return {
    id: meta.id,
    refId: ref.id,
    title: ref.title,
    cardTitle: ref.cardTitle,
    thumb: ref.thumb,
    heading: ref.heading,
    category: meta.category,
    ...(meta.difficulty ? { difficulty: meta.difficulty } : {}),
    simulation: meta.simulation,
    ...(meta.initialInput !== undefined ? { initialInput: meta.initialInput } : {}),
    ...(meta.inputLabel ? { inputLabel: meta.inputLabel } : {}),
    summary: meta.description ?? stripTags(ref.lede),
    goal,
    parts,
    wiring: wiring.length > 0 ? wiring : ['Connect the ESP32 DevKit over USB-C and run the sketch.'],
    sketch,
  }
})

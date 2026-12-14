/**
 * Canonical Reference Lessons Adapter
 * Bridges all 20 lessons from https://learn-esp32.vercel.app/ with our app's
 * canonical lesson IDs, simulation kinds, and Zustand store.
 */

import { LESSON_CARD_WIDTHS, THUMB_WIDTHS } from './referenceConstants.ts'
import { SMARTGRIP_REF_LESSON } from './smartGripData.ts'
import { GENUFLEX_REF_LESSON } from './genuFlexData.ts'
import { GENUFLEX_V1_REF_LESSON } from './genuFlexV1Data.ts'
import {
  REFERENCE_LESSONS_RAW,
  type RawRefCallout,
  type RawRefLesson,
  type RawRefParam,
  getDefaultRefValues,
  renderPlainRefCode,
  renderTemplateRefCode,
} from './referenceLessonsData.js'

export type { RawRefCallout, RawRefLesson, RawRefParam }

export interface MappedRefLesson extends RawRefLesson {
  /** Our app's canonical lessonId (e.g. 'flash-two-leds') */
  lessonId: string
  /** Reference lesson ID (e.g. 'blink') */
  refId: string
  /** 1-based lesson index */
  number: number
  /** Canonical card width in desktop artboard px */
  cardWidth: number
  /** Canonical 3D thumbnail width in px */
  thumbWidth: number
  /** Legacy simulation kind for unit-test compatibility */
  legacySim: string
  /** Category label for optional filtering */
  category: string
  /** Difficulty badge */
  difficulty?: string
}

const APP_ID_META: Record<string, { lessonId: string; legacySim: string; category: string; difficulty?: string }> = {
  board: { lessonId: 'meet-esp32', legacySim: 'board', category: 'Getting started' },
  blink: { lessonId: 'flash-two-leds', legacySim: 'blink', category: 'Digital outputs' },
  button: { lessonId: 'fridge-alarm', legacySim: 'switch', category: 'Digital inputs' },
  wifi: { lessonId: 'wifi-switch', legacySim: 'wifi', category: 'Wireless' },
  sound: { lessonId: 'piezo-siren', legacySim: 'buzzer', category: 'Pulse and sound' },
  piano: { lessonId: 'touch-piano', legacySim: 'touch', category: 'Capacitive inputs' },
  knob: { lessonId: 'led-ring-gauge', legacySim: 'ring', category: 'Analog inputs' },
  rgb: { lessonId: 'rgb-mood-lamp', legacySim: 'rgb', category: 'Pulse and sound' },
  light: { lessonId: 'night-light', legacySim: 'light', category: 'Analog inputs' },
  sensor: { lessonId: 'distance-meter', legacySim: 'distance', category: 'Sensors' },
  motor: { lessonId: 'motor-wheel', legacySim: 'motor', category: 'Motion' },
  servo: { lessonId: 'beam-barrier', legacySim: 'gate', category: 'Motion' },
  bluetooth: { lessonId: 'bluetooth-switch', legacySim: 'bluetooth', category: 'Wireless' },
  espnow: { lessonId: 'espnow-pair', legacySim: 'espnow', category: 'Wireless' },
  project: { lessonId: 'parking-bay', legacySim: 'parking', category: 'Sensors' },
  pump: { lessonId: 'automatic-pump', legacySim: 'pump', category: 'Control loops' },
  keypad: { lessonId: 'keypad-lock', legacySim: 'keypad', category: 'Digital inputs' },
  solar: { lessonId: 'solar-tracker', legacySim: 'solar', category: 'Control loops' },
  radar: { lessonId: 'ultrasonic-radar', legacySim: 'radar', category: 'Sensors' },
  stepper: { lessonId: 'pick-and-place', legacySim: 'robot', category: 'Motion' },
  smartgrip: {
    lessonId: 'smartgrip',
    legacySim: 'smartgrip',
    category: 'Advanced / Healthcare IoT',
    difficulty: 'Advanced',
  },
  'genu-flex': {
    lessonId: 'genu-flex',
    legacySim: 'genu-flex',
    category: 'Advanced Healthcare IoT',
    difficulty: 'Advanced',
  },
  'genu-flex-v1': {
    lessonId: 'genu-flex-v1',
    legacySim: 'genu-flex-v1',
    category: 'Advanced Healthcare IoT',
    difficulty: 'Advanced',
  },
}

const ALL_RAW_LESSONS: RawRefLesson[] = [
  ...REFERENCE_LESSONS_RAW,
  SMARTGRIP_REF_LESSON,
  GENUFLEX_REF_LESSON,
  GENUFLEX_V1_REF_LESSON,
]

export const REFERENCE_LESSONS: MappedRefLesson[] = ALL_RAW_LESSONS.map((raw, idx) => {
  const meta = APP_ID_META[raw.id] ?? { lessonId: raw.id, legacySim: raw.sim, category: 'Basics' }
  return {
    ...raw,
    lessonId: meta.lessonId,
    refId: raw.id,
    number: idx + 1,
    cardWidth: raw.cardW ?? LESSON_CARD_WIDTHS[raw.id] ?? 260,
    thumbWidth: THUMB_WIDTHS[raw.thumb] ?? 96,
    legacySim: meta.legacySim,
    category: meta.category,
    difficulty: meta.difficulty,
  }
})

export const REF_LESSON_BY_APP_ID = new Map<string, MappedRefLesson>(
  REFERENCE_LESSONS.map((l) => [l.lessonId, l]),
)

export const REF_LESSON_BY_REF_ID = new Map<string, MappedRefLesson>(
  REFERENCE_LESSONS.map((l) => [l.refId, l]),
)

export function getRefLesson(idOrRefId: string): MappedRefLesson {
  return (
    REF_LESSON_BY_APP_ID.get(idOrRefId) ??
    REF_LESSON_BY_REF_ID.get(idOrRefId) ??
    REFERENCE_LESSONS[0]
  )
}

export function getDefaultLessonValues(lesson: MappedRefLesson): Record<string, string | number | boolean> {
  return getDefaultRefValues(lesson)
}

export function renderLessonCodeTemplate(
  lesson: MappedRefLesson,
  values: Record<string, unknown>,
): string {
  return renderTemplateRefCode(lesson, values)
}

export function renderLessonCodePlain(
  lesson: MappedRefLesson,
  values: Record<string, unknown>,
): string {
  return renderPlainRefCode(lesson, values)
}

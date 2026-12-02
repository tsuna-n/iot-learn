/**
 * Exact engineering SVG schematics for all 20 ESP32 lessons,
 * synchronized dynamically with LED colors and resistor values.
 */

import { type MappedRefLesson, getDefaultLessonValues } from './referenceLessons.ts'
import {
  type BuiltReferenceSchematic,
  buildRawReferenceSchematic,
} from './referenceSchematicsEngine.js'
import { buildSmartGripSchematic } from './smartGripSchematic.ts'

export type { BuiltReferenceSchematic }

export function buildReferenceSchematic(
  lesson: MappedRefLesson,
  values?: Record<string, unknown>,
  width = 420,
): BuiltReferenceSchematic | null {
  const merged = { ...getDefaultLessonValues(lesson), ...(values ?? {}) }
  if (lesson.refId === 'smartgrip' || lesson.lessonId === 'smartgrip') {
    return buildSmartGripSchematic(merged, width)
  }
  return buildRawReferenceSchematic(lesson, merged, width)
}

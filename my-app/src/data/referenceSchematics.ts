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
import { buildGenuFlexSchematic } from './genuFlexSchematic.ts'
import { buildGenuFlexV1Schematic } from './genuFlexV1Schematic.ts'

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
  if (lesson.refId === 'genu-flex' || lesson.lessonId === 'genu-flex') {
    return buildGenuFlexSchematic(merged, width)
  }
  if (lesson.refId === 'genu-flex-v1' || lesson.lessonId === 'genu-flex-v1') {
    return buildGenuFlexV1Schematic(merged, width)
  }
  return buildRawReferenceSchematic(lesson, merged, width)
}

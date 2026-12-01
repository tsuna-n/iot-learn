import type { RawRefLesson } from './referenceLessonsData.d.ts'

export interface BuiltReferenceSchematic {
  svg: string
  notes: string[]
  w: number
  h: number
}

export declare function buildRawReferenceSchematic(
  lesson: RawRefLesson,
  values: Record<string, unknown>,
  width?: number,
): BuiltReferenceSchematic | null

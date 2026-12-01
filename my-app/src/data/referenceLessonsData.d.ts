export interface RawRefParamOption {
  value: string | number | boolean
  label: string
  color?: string
  note?: string
  code?: Record<string, string>
}

export interface RawRefParam {
  key: string
  part?: string
  label: string
  type: 'swatch' | 'range' | 'choice' | 'toggle'
  value: string | number | boolean
  min?: number
  max?: number
  step?: number
  unit?: string
  options?: RawRefParamOption[]
}

export interface RawRefCallout {
  anchor: string
  via?: string
  icon: string
  wide?: boolean
  title: string
  body: string
  x: number
  y: number
  w: number
  side: 'left' | 'right' | 'top' | 'bottom' | 'auto'
  at?: number
  leg?: number
  ring?: boolean
  approach?: string
}

export interface RawRefLesson {
  id: string
  title: string
  cardTitle: string
  cardW?: number
  thumb: string
  heading: string
  lede: string
  features: Array<[string, string]>
  pinout: Array<[string, string, string, string]>
  example: string[]
  specs: Array<[string, string]>
  params?: RawRefParam[]
  code: string
  callouts: RawRefCallout[]
  sim: string
}

export declare const REFERENCE_LESSONS_RAW: RawRefLesson[]
export declare function getDefaultRefValues(lesson: RawRefLesson): Record<string, string | number | boolean>
export declare function renderPlainRefCode(lesson: RawRefLesson, values: Record<string, unknown>): string
export declare function renderTemplateRefCode(lesson: RawRefLesson, values: Record<string, unknown>): string

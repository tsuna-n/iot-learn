/**
 * Single Authoritative Simulator Store (Zustand)
 * Shared by the 3D scene, bench controls, schematic viewer, pinout table,
 * interactive code editor, serial monitor, flyouts, and lesson carousel.
 */

import { create } from 'zustand'
import { lessons } from '../lessons.js'
import {
  REFERENCE_LESSONS,
  getDefaultLessonValues,
  getRefLesson,
} from '../data/referenceLessons.ts'
import { useSandboxStore } from './useSandboxStore.ts'
import type { Esp32Variant } from '../engine/esp32Pinout.ts'
import { getLessonScene } from '../engine/lessonScenes.ts'
import {
  type SimulationSnapshot,
  type SketchParameterOverride,
  computeSimulationSnapshot,
  formatSerialLine,
} from '../engine/simulationEngine.ts'

export interface StagePartItem {
  id: string
  name: string
  desc: string
  key?: string
}

export interface StageActionCommand {
  seq: number
  kind: 'focusPart' | 'focusAnchor' | 'selectPart' | 'clearSelect'
  target?: string
}

const PROGRESS_STORAGE_KEY = 'esp32-workspace-completed-v1'

export type InfoTab = 'overview' | 'pinout' | 'example' | 'specifications'
export type DrawerView = 'none' | 'lessons' | 'components' | 'lab' | 'reference' | 'settings' | 'language' | 'tutor'
export type CameraProjection = 'orthographic' | 'perspective'

export interface SerialEntry {
  id: number
  timestamp: string
  text: string
  kind: 'boot' | 'data' | 'system'
}

export interface CameraCommand {
  seq: number
  type: 'rotateLeft' | 'rotateRight' | 'zoomIn' | 'zoomOut' | 'reset' | 'focus'
  target?: [number, number, number]
}

interface SimulatorStoreState {
  activeLessonId: string
  completedIds: string[]
  running: boolean
  startedAt: number | null
  elapsed: number
  input: number
  keypadCode: string
  doorOpenedAt: number | null
  sketchParams: Record<string, SketchParameterOverride>
  lessonValues: Record<string, Record<string, string | number | boolean>>
  tracedLine: { text: string; nth: number } | null
  stageParts: StagePartItem[]
  selectedStagePart: StagePartItem | null
  stageAction: StageActionCommand
  activeParamPopover: string | null

  // Derived authoritative snapshot
  snapshot: SimulationSnapshot

  // Serial monitor
  serialLogs: SerialEntry[]
  serialSeq: number
  baudRate: number

  // 3D viewport & interaction
  cameraProjection: CameraProjection
  cameraCommand: CameraCommand
  showLabels: boolean
  showGrid: boolean
  autoRotate: boolean
  reducedMotion: boolean
  showSchematicMini: boolean
  schematicExpanded: boolean
  selectedComponentId: string | null
  hoveredComponentId: string | null
  layoutVersion: number
  ledColorOverrides: Record<string, string>
  resistorOhms: number

  // UI navigation & settings
  activeTab: InfoTab
  activeDrawer: DrawerView
  boardVariant: Esp32Variant
  audioEnabled: boolean
  categoryFilter: string
  language: string
  infoExpanded: boolean
  codeExpanded: boolean

  // Actions
  selectLesson: (lessonId: string) => void
  nextLesson: () => void
  prevLesson: () => void
  toggleRunning: () => void
  setRunning: (run: boolean) => void
  resetLesson: () => void
  tick: (now: number) => void
  setInput: (value: number) => void
  pressKeypadDigit: (digit: string) => void
  clearKeypad: () => void
  setSketchParam: (lessonId: string, key: string, value: number) => void
  setLessonValue: (lessonId: string, key: string, value: string | number | boolean) => void
  setTracedLine: (trace: { text: string; nth: number } | null) => void
  setStageParts: (parts: StagePartItem[]) => void
  setSelectedStagePart: (part: StagePartItem | null) => void
  dispatchStageAction: (kind: StageActionCommand['kind'], target?: string) => void
  setActiveParamPopover: (paramKey: string | null) => void
  appendSerialLog: (text: string, kind?: 'boot' | 'data' | 'system') => void
  markComplete: (lessonId?: string) => void
  toggleComplete: (lessonId: string) => void
  hydrateCompleted: (ids: string[]) => void
  resetProgress: () => void

  // 3D & UI controls
  setCameraProjection: (proj: CameraProjection) => void
  dispatchCamera: (type: CameraCommand['type'], target?: [number, number, number]) => void
  toggleLabels: () => void
  toggleGrid: () => void
  toggleAutoRotate: () => void
  toggleReducedMotion: () => void
  toggleSchematicMini: () => void
  setSchematicExpanded: (open: boolean) => void
  setSelectedComponent: (id: string | null) => void
  setHoveredComponent: (id: string | null) => void
  setLedColor: (componentId: string, color: string) => void
  setResistorOhms: (ohms: number) => void
  setActiveTab: (tab: InfoTab) => void
  setActiveDrawer: (drawer: DrawerView) => void
  toggleDrawer: (drawer: DrawerView) => void
  setBoardVariant: (variant: Esp32Variant) => void
  setAudioEnabled: (enabled: boolean) => void
  setCategoryFilter: (cat: string) => void
  setLanguage: (code: string) => void
  setInfoExpanded: (open: boolean) => void
  setCodeExpanded: (open: boolean) => void
  resetLayout: () => void
  clearSerial: () => void
}

function readCompleted(): string[] {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY)
    const parsed = JSON.parse(raw || '[]')
    return Array.isArray(parsed)
      ? parsed.filter((id: unknown) => typeof id === 'string' && lessons.some((l) => l.id === id))
      : []
  } catch {
    return []
  }
}

function writeCompleted(ids: string[]) {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(ids))
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000))
  const m = String(Math.floor(totalSec / 60)).padStart(2, '0')
  const s = String(totalSec % 60).padStart(2, '0')
  const d = String(Math.floor((ms % 1000) / 100))
  return `${m}:${s}.${d}`
}

function getLessonById(id: string) {
  return lessons.find((l) => l.id === id) ?? lessons[0]
}

function initialLessonFromHash(): string {
  if (typeof window === 'undefined') return lessons[0].id
  const hash = window.location.hash.replace(/^#/, '').trim()
  if (!hash) return lessons[0].id
  const direct = lessons.find((l) => l.id === hash || l.simulation === hash)
  if (direct) return direct.id
  const refMatch = REFERENCE_LESSONS.find((r) => r.refId === hash || r.lessonId === hash)
  return refMatch ? refMatch.lessonId : lessons[0].id
}

function buildInitialLessonValues(): Record<string, Record<string, string | number | boolean>> {
  const map: Record<string, Record<string, string | number | boolean>> = {}
  for (const rl of REFERENCE_LESSONS) {
    map[rl.lessonId] = getDefaultLessonValues(rl)
  }
  return map
}

function buildInitialParams(): Record<string, SketchParameterOverride> {
  const map: Record<string, SketchParameterOverride> = {}
  for (const lesson of lessons) {
    const scene = getLessonScene(lesson.id)
    const p: SketchParameterOverride = {}
    for (const ep of scene.editableParams) {
      p[ep.key] = ep.defaultValue
    }
    map[lesson.id] = p
  }
  return map
}

const firstLessonId = initialLessonFromHash()
const firstLesson = getLessonById(firstLessonId)
const firstInput = firstLesson.initialInput ?? 0
const initialParams = buildInitialParams()
const initialLessonValues = buildInitialLessonValues()
const firstSnapshot = computeSimulationSnapshot(
  firstLesson,
  false,
  0,
  firstInput,
  { code: '', doorOpenedAt: null },
  initialParams[firstLessonId],
)

let lastSerialTickBucket = -1

export const useSimulatorStore = create<SimulatorStoreState>((set, get) => ({
  activeLessonId: firstLessonId,
  completedIds: readCompleted(),
  running: false,
  startedAt: null,
  elapsed: 0,
  input: firstInput,
  keypadCode: '',
  doorOpenedAt: null,
  sketchParams: initialParams,
  lessonValues: initialLessonValues,
  tracedLine: null,
  stageParts: [],
  selectedStagePart: null,
  stageAction: { seq: 0, kind: 'clearSelect' },
  activeParamPopover: null,
  snapshot: firstSnapshot,

  serialLogs: [],
  serialSeq: 1,
  baudRate: 115200,

  cameraProjection: 'orthographic',
  cameraCommand: { seq: 0, type: 'reset' },
  showLabels: true,
  showGrid: true,
  autoRotate: false,
  reducedMotion: false,
  showSchematicMini: true,
  schematicExpanded: false,
  selectedComponentId: null,
  hoveredComponentId: null,
  layoutVersion: 0,
  ledColorOverrides: {},
  resistorOhms: 220,

  activeTab: 'overview',
  activeDrawer: 'none',
  boardVariant: 'esp32-wroom-32',
  audioEnabled: false,
  categoryFilter: 'All lessons',
  language: 'en',
  infoExpanded: false,
  codeExpanded: false,

  selectLesson(lessonId) {
    const lesson = getLessonById(lessonId)
    const nextInput = lesson.initialInput ?? 0
    const params = get().sketchParams[lesson.id] ?? {}
    lastSerialTickBucket = -1
    if (useSandboxStore.getState().sandboxMode) {
      useSandboxStore.getState().exitSandbox()
    }
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${lesson.id}`)
    }
    const snap = computeSimulationSnapshot(lesson, false, 0, nextInput, { code: '', doorOpenedAt: null }, params)
    set((state) => ({
      activeLessonId: lesson.id,
      running: false,
      startedAt: null,
      elapsed: 0,
      input: nextInput,
      keypadCode: '',
      doorOpenedAt: null,
      snapshot: snap,
      serialLogs: [],
      selectedComponentId: null,
      hoveredComponentId: null,
      selectedStagePart: null,
      tracedLine: null,
      activeParamPopover: null,
      cameraCommand: { seq: state.cameraCommand.seq + 1, type: 'reset' },
    }))
  },

  nextLesson() {
    const idx = lessons.findIndex((l) => l.id === get().activeLessonId)
    if (idx >= 0 && idx < lessons.length - 1) {
      get().selectLesson(lessons[idx + 1].id)
    }
  },

  prevLesson() {
    const idx = lessons.findIndex((l) => l.id === get().activeLessonId)
    if (idx > 0) {
      get().selectLesson(lessons[idx - 1].id)
    }
  },

  toggleRunning() {
    get().setRunning(!get().running)
  },

  setRunning(run) {
    const state = get()
    const lesson = getLessonById(state.activeLessonId)
    const params = state.sketchParams[lesson.id] ?? {}
    const now = performance.now()

    if (run) {
      const sb = useSandboxStore.getState()
      if (sb.sandboxMode && !sb.electricalCheck.safeToPower) {
        const faultLogs = sb.electricalCheck.faults
          .filter((f) => f.severity === 'error')
          .slice(0, 3)
          .map((f, idx) => ({
            id: state.serialSeq + idx,
            timestamp: formatClock(state.elapsed),
            text: `[FAULT] ${f.title}: ${f.message}`,
            kind: 'system' as const,
          }))
        set({
          running: false,
          serialLogs: [...state.serialLogs.slice(-36), ...faultLogs],
          serialSeq: state.serialSeq + faultLogs.length,
        })
        return
      }
      const startedAt = now - state.elapsed
      const doorOpenedAt = lesson.simulation === 'switch' && state.input >= 50 ? state.elapsed : null
      const snap = computeSimulationSnapshot(
        lesson,
        true,
        state.elapsed,
        state.input,
        { code: state.keypadCode, doorOpenedAt },
        params,
      )
      const bootLine = formatSerialLine(snap, true)
      const nextLogs = bootLine
        ? [
            ...state.serialLogs.slice(-39),
            { id: state.serialSeq, timestamp: formatClock(state.elapsed), text: bootLine, kind: 'boot' as const },
          ]
        : state.serialLogs
      lastSerialTickBucket = Math.floor(state.elapsed / 900)
      set({
        running: true,
        startedAt,
        doorOpenedAt,
        snapshot: snap,
        serialLogs: nextLogs,
        serialSeq: state.serialSeq + (bootLine ? 1 : 0),
      })
    } else {
      const elapsed = state.startedAt !== null ? Math.max(0, now - state.startedAt) : state.elapsed
      const snap = computeSimulationSnapshot(
        lesson,
        false,
        elapsed,
        state.input,
        { code: state.keypadCode, doorOpenedAt: state.doorOpenedAt },
        params,
      )
      set({
        running: false,
        startedAt: null,
        elapsed,
        snapshot: snap,
        tracedLine: null,
      })
    }
  },

  resetLesson() {
    const state = get()
    const lesson = getLessonById(state.activeLessonId)
    const nextInput = lesson.initialInput ?? 0
    const params = state.sketchParams[lesson.id] ?? {}
    lastSerialTickBucket = -1
    const snap = computeSimulationSnapshot(lesson, false, 0, nextInput, { code: '', doorOpenedAt: null }, params)
    set({
      running: false,
      startedAt: null,
      elapsed: 0,
      input: nextInput,
      keypadCode: '',
      doorOpenedAt: null,
      snapshot: snap,
      serialLogs: [],
    })
  },

  tick(now) {
    const state = get()
    if (!state.running || state.startedAt === null) return
    const elapsed = Math.max(0, now - state.startedAt)
    const lesson = getLessonById(state.activeLessonId)
    const params = state.sketchParams[lesson.id] ?? {}
    const snap = computeSimulationSnapshot(
      lesson,
      true,
      elapsed,
      state.input,
      { code: state.keypadCode, doorOpenedAt: state.doorOpenedAt },
      params,
    )

    const bucket = Math.floor(elapsed / 900)
    if (bucket > lastSerialTickBucket) {
      lastSerialTickBucket = bucket
      const line = formatSerialLine(snap, false)
      if (line) {
        set({
          elapsed,
          snapshot: snap,
          serialLogs: [
            ...state.serialLogs.slice(-49),
            { id: state.serialSeq, timestamp: formatClock(elapsed), text: line, kind: 'data' },
          ],
          serialSeq: state.serialSeq + 1,
        })
        return
      }
    }

    set({ elapsed, snapshot: snap })
  },

  setInput(value) {
    const state = get()
    const lesson = getLessonById(state.activeLessonId)
    const clamped = Math.max(0, Math.min(100, Number(value) || 0))
    const params = state.sketchParams[lesson.id] ?? {}
    const doorOpenedAt =
      lesson.simulation === 'switch'
        ? clamped >= 50
          ? state.doorOpenedAt ?? state.elapsed
          : null
        : state.doorOpenedAt

    const snap = computeSimulationSnapshot(
      lesson,
      state.running,
      state.elapsed,
      clamped,
      { code: state.keypadCode, doorOpenedAt },
      params,
    )

    const extraLog = state.running ? formatSerialLine(snap, false) : null
    set({
      input: clamped,
      doorOpenedAt,
      snapshot: snap,
      ...(extraLog
        ? {
            serialLogs: [
              ...state.serialLogs.slice(-49),
              { id: state.serialSeq, timestamp: formatClock(state.elapsed), text: extraLog, kind: 'data' as const },
            ],
            serialSeq: state.serialSeq + 1,
          }
        : {}),
    })
  },

  pressKeypadDigit(digit) {
    const state = get()
    if (!state.running) return
    const lesson = getLessonById(state.activeLessonId)
    if (state.keypadCode.length >= 4 || state.snapshot.active) return
    const nextCode = `${state.keypadCode}${digit}`.slice(0, 4)
    const params = state.sketchParams[lesson.id] ?? {}
    const snap = computeSimulationSnapshot(
      lesson,
      true,
      state.elapsed,
      Number(digit) || 1,
      { code: nextCode, doorOpenedAt: null },
      params,
    )
    const line = formatSerialLine(snap, false)
    set({
      keypadCode: nextCode,
      input: Number(digit) || 1,
      snapshot: snap,
      ...(line
        ? {
            serialLogs: [
              ...state.serialLogs.slice(-49),
              { id: state.serialSeq, timestamp: formatClock(state.elapsed), text: line, kind: 'data' as const },
            ],
            serialSeq: state.serialSeq + 1,
          }
        : {}),
    })
  },

  clearKeypad() {
    const state = get()
    const lesson = getLessonById(state.activeLessonId)
    const params = state.sketchParams[lesson.id] ?? {}
    const snap = computeSimulationSnapshot(lesson, state.running, state.elapsed, 0, { code: '' }, params)
    set({ keypadCode: '', input: 0, snapshot: snap })
  },

  setSketchParam(lessonId, key, value) {
    const state = get()
    const nextForLesson = { ...(state.sketchParams[lessonId] ?? {}), [key]: value }
    const nextAll = { ...state.sketchParams, [lessonId]: nextForLesson }
    const lesson = getLessonById(state.activeLessonId)
    const snap = computeSimulationSnapshot(
      lesson,
      state.running,
      state.elapsed,
      state.input,
      { code: state.keypadCode, doorOpenedAt: state.doorOpenedAt },
      nextAll[lesson.id] ?? {},
    )
    const refLesson = getRefLesson(lessonId)
    const refKey =
      key === 'blinkDelay'
        ? 'rate'
        : key === 'alarmDelay'
          ? 'wait'
          : key === 'darkThreshold'
            ? 'dark'
            : key === 'dryThreshold'
              ? 'low'
              : key === 'sweepDelay'
                ? 'sweep'
                : key
    const hasRefKey = (refLesson.params ?? []).some((p) => p.key === refKey)
    const nextValues = hasRefKey
      ? {
          ...state.lessonValues,
          [lessonId]: { ...(state.lessonValues[lessonId] ?? getDefaultLessonValues(refLesson)), [refKey]: value },
        }
      : state.lessonValues
    set({ sketchParams: nextAll, lessonValues: nextValues, snapshot: snap })
  },

  setLessonValue(lessonId, key, value) {
    const state = get()
    const refLesson = getRefLesson(lessonId)
    const current = state.lessonValues[lessonId] ?? getDefaultLessonValues(refLesson)
    const nextForLesson = { ...current, [key]: value }
    const nextValues = { ...state.lessonValues, [lessonId]: nextForLesson }
    let nextSketchParams = state.sketchParams
    if (typeof value === 'number') {
      const legacyKey =
        key === 'rate'
          ? 'blinkDelay'
          : key === 'wait'
            ? 'alarmDelay'
            : key === 'dark'
              ? 'darkThreshold'
              : key === 'sweep'
                ? 'sweepDelay'
                : key
      nextSketchParams = {
        ...state.sketchParams,
        [lessonId]: { ...(state.sketchParams[lessonId] ?? {}), [legacyKey]: value, [key]: value },
      }
    }
    const extraResistor = key === 'ohms' && typeof value === 'number' ? { resistorOhms: value } : {}
    set({ lessonValues: nextValues, sketchParams: nextSketchParams, ...extraResistor })
  },

  setTracedLine(trace) {
    set({ tracedLine: trace })
  },

  setStageParts(parts) {
    set({ stageParts: parts })
  },

  setSelectedStagePart(part) {
    set({ selectedStagePart: part })
  },

  dispatchStageAction(kind, target) {
    set((s) => ({ stageAction: { seq: s.stageAction.seq + 1, kind, target } }))
  },

  setActiveParamPopover(paramKey) {
    set({ activeParamPopover: paramKey })
  },

  appendSerialLog(text, kind = 'data') {
    const state = get()
    set({
      serialLogs: [
        ...state.serialLogs.slice(-59),
        { id: state.serialSeq, timestamp: formatClock(state.elapsed), text, kind },
      ],
      serialSeq: state.serialSeq + 1,
    })
  },

  markComplete(lessonId) {
    const id = lessonId ?? get().activeLessonId
    const prev = get().completedIds
    if (prev.includes(id)) return
    const next = [...prev, id]
    writeCompleted(next)
    set({ completedIds: next })
  },

  toggleComplete(lessonId) {
    const prev = get().completedIds
    const next = prev.includes(lessonId) ? prev.filter((x) => x !== lessonId) : [...prev, lessonId]
    writeCompleted(next)
    set({ completedIds: next })
  },

  hydrateCompleted(ids) {
    writeCompleted(ids)
    set({ completedIds: ids })
  },

  resetProgress() {
    writeCompleted([])
    set({ completedIds: [] })
  },

  setCameraProjection(proj) {
    set({ cameraProjection: proj })
  },

  dispatchCamera(type, target) {
    set((s) => ({ cameraCommand: { seq: s.cameraCommand.seq + 1, type, target } }))
  },

  toggleLabels() {
    set((s) => ({ showLabels: !s.showLabels }))
  },

  toggleGrid() {
    set((s) => ({ showGrid: !s.showGrid }))
  },

  toggleAutoRotate() {
    set((s) => ({ autoRotate: !s.autoRotate }))
  },

  toggleReducedMotion() {
    set((s) => ({ reducedMotion: !s.reducedMotion }))
  },

  toggleSchematicMini() {
    set((s) => ({ showSchematicMini: !s.showSchematicMini }))
  },

  setSchematicExpanded(open) {
    set({ schematicExpanded: open })
  },

  setSelectedComponent(id) {
    set({ selectedComponentId: id })
  },

  setHoveredComponent(id) {
    set({ hoveredComponentId: id })
  },

  setActiveTab(tab) {
    set({ activeTab: tab })
  },

  setActiveDrawer(drawer) {
    set({ activeDrawer: drawer })
  },

  toggleDrawer(drawer) {
    set((s) => ({ activeDrawer: s.activeDrawer === drawer ? 'none' : drawer }))
  },

  setBoardVariant(variant) {
    set({ boardVariant: variant })
  },

  setAudioEnabled(enabled) {
    set({ audioEnabled: enabled })
  },

  setCategoryFilter(cat) {
    set({ categoryFilter: cat })
  },

  setLanguage(code) {
    set({ language: code })
  },

  setInfoExpanded(open) {
    set((s) => ({
      infoExpanded: open,
      codeExpanded: open ? false : s.codeExpanded,
    }))
  },

  setCodeExpanded(open) {
    set((s) => ({
      codeExpanded: open,
      infoExpanded: open ? false : s.infoExpanded,
    }))
  },

  resetLayout() {
    set((s) => ({
      layoutVersion: s.layoutVersion + 1,
      showSchematicMini: true,
      cameraCommand: { seq: s.cameraCommand.seq + 1, type: 'reset' },
    }))
  },

  setLedColor(componentId, color) {
    set((s) => ({
      ledColorOverrides: { ...s.ledColorOverrides, [componentId]: color },
    }))
  },

  setResistorOhms(ohms) {
    set({ resistorOhms: ohms })
  },

  clearSerial() {
    set({ serialLogs: [] })
  },
}))

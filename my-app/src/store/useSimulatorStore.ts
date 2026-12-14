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
import { collectLoopSerialBetween } from '../engine/sandboxSketchEngine.ts'
import type { Esp32Variant } from '../engine/esp32Pinout.ts'
import { getLessonScene } from '../engine/lessonScenes.ts'
import {
  type SimulationSnapshot,
  type SketchParameterOverride,
  computeSimulationSnapshot,
  formatSerialLine,
} from '../engine/simulationEngine.ts'
import {
  type SmartGripRgbPolarity,
  type SmartGripSimState,
  type SmartGripThresholds,
  type SmartGripViewMode,
  calibrateSmartGripBaseline,
  createInitialSmartGripState,
  formatSmartGripSerialLine,
  stepSmartGripSimulation,
} from '../engine/smartGripSim.ts'
import {
  type GenuFlexConfig,
  type GenuFlexFaultConfig,
  type GenuFlexIoTScenario,
  type GenuFlexLegSide,
  type GenuFlexSimState,
  type GenuFlexViewMode,
  calibrateGenuFlexBaseline,
  createInitialGenuFlexState,
  formatGenuFlexSerialLine,
  setGenuFlexIoTScenario as applyGenuFlexIoTScenario,
  setGenuFlexLegSide as applyGenuFlexLegSide,
  stepGenuFlexSimulation,
  syncGenuFlexLocalBuffer,
} from '../engine/genuFlexSim.ts'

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
export type DrawerView = 'none' | 'lessons' | 'components' | 'lab' | 'reference' | 'settings' | 'language'
export type CameraProjection = 'orthographic' | 'perspective'

export type GenuFlexWearPosture = 'standing' | 'seated' | 'xray' | 'exploded' | 'wiring'
export type GenuFlexWearWireGroup = 'all' | 'power' | 'i2c' | 'ad0' | 'safety' | 'vbat' | 'io'

export type GenuFlexWearPartId =
  | 'wear-esp32'
  | 'wear-i2c-hub'
  | 'wear-lipo'
  | 'wear-vbat-divider'
  | 'wear-oled'
  | 'wear-mpu-thigh'
  | 'wear-mpu-shin'
  | 'wear-as5600-knob'
  | 'wear-hall-detent'
  | 'wear-emergency-switch'
  | 'wear-calib-button'
  | 'wear-status-led'
  | 'wear-straps'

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
  studioTheme: 'light' | 'dark'
  infoExpanded: boolean
  codeExpanded: boolean

  // SmartGrip dedicated authoritative state
  smartGrip: SmartGripSimState
  smartGripView: SmartGripViewMode
  smartGripSectionIdx: number
  smartGripCodeMode: 'complete' | 'section'
  smartGripSelectedPart: string | null
  smartGripHoveredPart: string | null
  smartGripFocusedWireId: string | null
  explodedWiringOpen: boolean

  // GENU-Flex dedicated authoritative state
  genuFlex: GenuFlexSimState
  genuFlexView: GenuFlexViewMode
  genuFlexStageIdx: number
  genuFlexCodeMode: 'complete' | 'stage'
  genuFlexSelectedPart: string | null
  genuFlexHoveredPart: string | null
  genuFlexFocusedWireId: string | null
  genuFlexDashboardOpen: boolean
  genuFlexWearPosture: GenuFlexWearPosture
  genuFlexWearSelectedPart: GenuFlexWearPartId | null
  genuFlexWearFocusedWireId: string | null
  genuFlexWearWireGroup: GenuFlexWearWireGroup

  // Actions
  selectLesson: (lessonId: string) => void
  nextLesson: () => void
  prevLesson: () => void
  toggleRunning: () => void
  setRunning: (run: boolean) => void
  restartSimulation: () => void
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
  setStudioTheme: (theme: 'light' | 'dark') => void
  setInfoExpanded: (open: boolean) => void
  setCodeExpanded: (open: boolean) => void
  resetLayout: () => void
  clearSerial: () => void

  // SmartGrip actions
  setSmartGripView: (view: SmartGripViewMode) => void
  setSmartGripSection: (idx: number, syncView?: SmartGripViewMode) => void
  setSmartGripCodeMode: (mode: 'complete' | 'section') => void
  setSmartGripFingerPressure: (fingerIdx: 0 | 1 | 2, value: number) => void
  setSmartGripMasterPressure: (value: number) => void
  setSmartGripPower: (on: boolean) => void
  setSmartGripUsbCharging: (charging: boolean) => void
  setSmartGripExercise: (active: boolean) => void
  setSmartGripCalibPressed: (pressed: boolean) => void
  triggerSmartGripCalibration: () => void
  resetSmartGrip: () => void
  setSmartGripThresholds: (partial: Partial<SmartGripThresholds>) => void
  setSmartGripRgbPolarity: (polarity: SmartGripRgbPolarity) => void
  setSmartGripSelectedPart: (partId: string | null) => void
  setSmartGripHoveredPart: (partId: string | null) => void
  setSmartGripFocusedWireId: (wireId: string | null) => void
  setExplodedWiringOpen: (open: boolean) => void
  toggleExplodedWiring: () => void
  stepSmartGrip: (dtMs: number) => void

  // GENU-Flex actions
  setGenuFlexView: (view: GenuFlexViewMode) => void
  setGenuFlexStage: (idx: number, syncView?: GenuFlexViewMode) => void
  setGenuFlexCodeMode: (mode: 'complete' | 'stage') => void
  setGenuFlexKneeAngle: (angleDeg: number) => void
  setGenuFlexResistanceLevel: (level: number) => void
  setGenuFlexPower: (on: boolean) => void
  setGenuFlexUsbCharging: (charging: boolean) => void
  setGenuFlexLegSide: (legSide: GenuFlexLegSide) => void
  setGenuFlexBatteryVolts: (volts: number) => void
  startGenuFlexExercise: () => void
  pauseGenuFlexExercise: () => void
  stopGenuFlexSession: () => void
  setGenuFlexAutoDemo: (active: boolean) => void
  triggerGenuFlexCalibration: () => void
  resetGenuFlex: () => void
  updateGenuFlexConfig: (partial: Partial<GenuFlexConfig>) => void
  updateGenuFlexFaults: (partial: Partial<GenuFlexFaultConfig>) => void
  setGenuFlexIoTScenario: (scenario: GenuFlexIoTScenario) => void
  setGenuFlexBlePaired: (paired: boolean) => void
  setGenuFlexConnectionDropped: (dropped: boolean) => void
  syncGenuFlexBuffer: () => void
  setGenuFlexSelectedPart: (partId: string | null) => void
  setGenuFlexHoveredPart: (partId: string | null) => void
  setGenuFlexFocusedWireId: (wireId: string | null) => void
  setGenuFlexDashboardOpen: (open: boolean) => void
  setGenuFlexWearPosture: (posture: GenuFlexWearPosture) => void
  setGenuFlexWearSelectedPart: (partId: GenuFlexWearPartId | null) => void
  setGenuFlexWearFocusedWireId: (wireId: string | null) => void
  setGenuFlexWearWireGroup: (group: GenuFlexWearWireGroup) => void
  stepGenuFlex: (dtMs: number) => void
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
  studioTheme: 'light',
  infoExpanded: false,
  codeExpanded: false,

  smartGrip: createInitialSmartGripState(),
  smartGripView: 'assembled',
  smartGripSectionIdx: 0,
  smartGripCodeMode: 'complete',
  smartGripSelectedPart: null,
  smartGripHoveredPart: null,
  smartGripFocusedWireId: null,
  explodedWiringOpen: false,

  genuFlex: createInitialGenuFlexState(),
  genuFlexView: 'assembled',
  genuFlexStageIdx: 0,
  genuFlexCodeMode: 'complete',
  genuFlexSelectedPart: null,
  genuFlexHoveredPart: null,
  genuFlexFocusedWireId: null,
  genuFlexDashboardOpen: false,
  genuFlexWearPosture: 'standing',
  genuFlexWearSelectedPart: null,
  genuFlexWearFocusedWireId: null,
  genuFlexWearWireGroup: 'all',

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
      smartGripSelectedPart: null,
      smartGripHoveredPart: null,
      smartGripFocusedWireId: null,
      genuFlexSelectedPart: null,
      genuFlexHoveredPart: null,
      genuFlexFocusedWireId: null,
      genuFlexDashboardOpen: false,
      genuFlexWearSelectedPart: null,
      genuFlexWearFocusedWireId: null,
      genuFlexWearWireGroup: 'all',
      ...(lesson.id === 'genu-flex-v1'
        ? { boardVariant: 'esp32-c3' as Esp32Variant, genuFlexWearPosture: 'standing' as GenuFlexWearPosture }
        : {}),
      explodedWiringOpen: false,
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
      if (sb.sandboxMode && sb.useCustomSketch && sb.parsedCustomSketch && !sb.parsedCustomSketch.ok) {
        const errLogs = sb.parsedCustomSketch.diagnostics
          .filter((d) => d.severity === 'error')
          .slice(0, 3)
          .map((d, idx) => ({
            id: state.serialSeq + idx,
            timestamp: formatClock(state.elapsed),
            text: `[CODE ERROR] Line ${d.line}: ${d.message}`,
            kind: 'system' as const,
          }))
        set({
          running: false,
          serialLogs: [...state.serialLogs.slice(-36), ...errLogs],
          serialSeq: state.serialSeq + errLogs.length,
        })
        return
      }
      if (sb.sandboxMode) {
        const parsed = sb.useCustomSketch ? sb.parsedCustomSketch : null
        const startElapsed = 0
        const startedAt = now
        const freshLogs: SerialEntry[] = []
        let nextSeq = state.serialSeq
        if (parsed && parsed.ok) {
          freshLogs.push({
            id: nextSeq++,
            timestamp: formatClock(0),
            text: `[IoT Lab] Custom sketch active (${parsed.baudRate} baud · ${parsed.loopDurationMs} ms cycle)`,
            kind: 'boot',
          })
          for (const ev of parsed.setupSerial.slice(0, 8)) {
            freshLogs.push({
              id: nextSeq++,
              timestamp: formatClock(0),
              text: ev.text,
              kind: 'data',
            })
          }
        } else {
          freshLogs.push({
            id: nextSeq++,
            timestamp: formatClock(0),
            text: `[IoT Lab] Power ON · ${sb.wires.length} wire(s) connected`,
            kind: 'boot',
          })
        }
        lastSerialTickBucket = 0
        set({
          running: true,
          startedAt,
          elapsed: startElapsed,
          baudRate: parsed?.baudRate ?? 115200,
          serialLogs: [...state.serialLogs.slice(-32), ...freshLogs],
          serialSeq: nextSeq,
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
      const bootLine =
        lesson.simulation === 'smartgrip'
          ? formatSmartGripSerialLine(state.smartGrip, true)
          : lesson.simulation === 'genu-flex' || lesson.simulation === 'genu-flex-v1'
            ? formatGenuFlexSerialLine(state.genuFlex, true)
            : formatSerialLine(snap, true)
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

  restartSimulation() {
    set({ running: false, startedAt: null, elapsed: 0, serialLogs: [], tracedLine: null })
    get().setRunning(true)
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
      ...(lesson.simulation === 'smartgrip' ? { smartGrip: createInitialSmartGripState() } : {}),
      ...(lesson.simulation === 'genu-flex' || lesson.simulation === 'genu-flex-v1'
        ? {
            genuFlex: createInitialGenuFlexState(),
            ...(lesson.simulation === 'genu-flex-v1'
              ? {
                  genuFlexWearPosture: 'standing' as GenuFlexWearPosture,
                  genuFlexWearSelectedPart: null,
                  genuFlexWearFocusedWireId: null,
                  genuFlexWearWireGroup: 'all' as GenuFlexWearWireGroup,
                }
              : {}),
          }
        : {}),
    })
  },

  tick(now) {
    const state = get()
    if (!state.running || state.startedAt === null) return
    const elapsed = Math.max(0, now - state.startedAt)
    const dtMs = Math.max(10, Math.min(200, elapsed - state.elapsed || 90))
    const lesson = getLessonById(state.activeLessonId)
    const params = state.sketchParams[lesson.id] ?? {}

    const sb = useSandboxStore.getState()
    if (sb.sandboxMode) {
      const parsed = sb.useCustomSketch ? sb.parsedCustomSketch : null
      if (parsed && parsed.ok) {
        const fired = collectLoopSerialBetween(parsed, state.elapsed, elapsed)
        if (fired.length > 0) {
          let nextSeq = state.serialSeq
          const added = fired.map((ev) => ({
            id: nextSeq++,
            timestamp: formatClock(elapsed),
            text: ev.text,
            kind: 'data' as const,
          }))
          set({
            elapsed,
            serialLogs: [...state.serialLogs.slice(-(50 - added.length)), ...added],
            serialSeq: nextSeq,
          })
          return
        }
      }
      set({ elapsed })
      return
    }

    if (lesson.simulation === 'smartgrip') {
      const nextSg = stepSmartGripSimulation(state.smartGrip, dtMs)
      const snap = computeSimulationSnapshot(
        lesson,
        true,
        elapsed,
        nextSg.gripPercent,
        { code: '', doorOpenedAt: null },
        params,
      )
      // Synchronize exact live SmartGrip GPIOs into snapshot for PinoutTable
      snap.status = !nextSg.powerOn
        ? 'Power OFF (0 V)'
        : `Grip ${nextSg.gripPercent}% · LED ${nextSg.zone.toUpperCase()} · Reps ${nextSg.repCount}${nextSg.motorActive ? ' · Motor ON' : ''}`
      snap.active = nextSg.motorActive
      snap.color = nextSg.rgbHex
      snap.adcRaw = nextSg.adcSmoothed[1]
      snap.gpioStates['0'] = {
        pin: 'GPIO 0',
        mode: 'ADC',
        high: nextSg.fingerPercent[0] >= 50,
        voltage: nextSg.adcVolts[0],
        analogRaw: nextSg.adcSmoothed[0],
        note: `FSR1 ${nextSg.fingerPercent[0]}% (${nextSg.adcSmoothed[0]})`,
      }
      snap.gpioStates['1'] = {
        pin: 'GPIO 1',
        mode: 'ADC',
        high: nextSg.fingerPercent[1] >= 50,
        voltage: nextSg.adcVolts[1],
        analogRaw: nextSg.adcSmoothed[1],
        note: `FSR2 ${nextSg.fingerPercent[1]}% (${nextSg.adcSmoothed[1]})`,
      }
      snap.gpioStates['3'] = {
        pin: 'GPIO 3',
        mode: 'ADC',
        high: nextSg.fingerPercent[2] >= 50,
        voltage: nextSg.adcVolts[2],
        analogRaw: nextSg.adcSmoothed[2],
        note: `FSR3 ${nextSg.fingerPercent[2]}% (${nextSg.adcSmoothed[2]})`,
      }
      snap.gpioStates['4'] = {
        pin: 'GPIO 4',
        mode: 'PWM',
        high: nextSg.powerOn && nextSg.rgbGpioPwm[0] > 127,
        voltage: nextSg.powerOn ? Number(((nextSg.rgbGpioPwm[0] / 255) * 3.3).toFixed(2)) : 0,
        dutyPercent: Math.round((nextSg.rgbGpioPwm[0] / 255) * 100),
        note: `RGB R PWM=${nextSg.rgbGpioPwm[0]}`,
      }
      snap.gpioStates['5'] = {
        pin: 'GPIO 5',
        mode: 'PWM',
        high: nextSg.powerOn && nextSg.rgbGpioPwm[1] > 127,
        voltage: nextSg.powerOn ? Number(((nextSg.rgbGpioPwm[1] / 255) * 3.3).toFixed(2)) : 0,
        dutyPercent: Math.round((nextSg.rgbGpioPwm[1] / 255) * 100),
        note: `RGB G PWM=${nextSg.rgbGpioPwm[1]}`,
      }
      snap.gpioStates['6'] = {
        pin: 'GPIO 6',
        mode: 'PWM',
        high: nextSg.powerOn && nextSg.rgbGpioPwm[2] > 127,
        voltage: nextSg.powerOn ? Number(((nextSg.rgbGpioPwm[2] / 255) * 3.3).toFixed(2)) : 0,
        dutyPercent: Math.round((nextSg.rgbGpioPwm[2] / 255) * 100),
        note: `RGB B PWM=${nextSg.rgbGpioPwm[2]}`,
      }
      snap.gpioStates['7'] = {
        pin: 'GPIO 7',
        mode: 'OUTPUT',
        high: nextSg.motorActive,
        voltage: nextSg.mosfetGateVolts,
        note: nextSg.motorActive ? 'AO3400 Gate HIGH (Motor ON)' : 'AO3400 Gate LOW',
      }
      snap.gpioStates['10'] = {
        pin: 'GPIO 10',
        mode: 'INPUT_PULLUP',
        high: nextSg.powerOn && !nextSg.calibButtonPressed,
        voltage: nextSg.powerOn ? (nextSg.calibButtonPressed ? 0 : 3.3) : 0,
        note: nextSg.calibButtonPressed ? 'Calibrating (LOW)' : 'Idle (HIGH)',
      }
      snap.gpioStates['3V3'] = {
        pin: '3V3',
        mode: 'POWER',
        high: nextSg.powerOn,
        voltage: nextSg.powerOn ? 3.3 : 0,
        note: nextSg.powerOn ? 'Buck-Boost 3.3 V active' : 'Slide switch OFF (0 V)',
      }

      const bucket = Math.floor(elapsed / 650)
      if (bucket > lastSerialTickBucket) {
        lastSerialTickBucket = bucket
        const line = formatSmartGripSerialLine(nextSg, false)
        set({
          elapsed,
          input: nextSg.gripPercent,
          smartGrip: nextSg,
          snapshot: snap,
          serialLogs: [
            ...state.serialLogs.slice(-49),
            { id: state.serialSeq, timestamp: formatClock(elapsed), text: line, kind: 'data' },
          ],
          serialSeq: state.serialSeq + 1,
        })
        return
      }

      set({ elapsed, input: nextSg.gripPercent, smartGrip: nextSg, snapshot: snap })
      return
    }

    if (lesson.simulation === 'genu-flex' || lesson.simulation === 'genu-flex-v1') {
      const isV1 = lesson.simulation === 'genu-flex-v1'
      const nextGf = stepGenuFlexSimulation(state.genuFlex, dtMs)
      const anglePct = Math.round((nextGf.estimatedAngleDeg / 135) * 100)
      const snap = computeSimulationSnapshot(
        lesson,
        true,
        elapsed,
        anglePct,
        { code: '', doorOpenedAt: null },
        params,
      )
      snap.status = !nextGf.powerOn
        ? 'Power OFF (0 V)'
        : nextGf.faults.emergencyRelease
          ? 'EMERGENCY RELEASE — Training Halted'
          : nextGf.i2cErrorMessage
            ? nextGf.i2cErrorMessage
            : `Knee ${nextGf.kneeAngleDeg !== null ? `${nextGf.kneeAngleDeg.toFixed(1)}°` : '—'} · ROM ${nextGf.romDeg.toFixed(0)}° · Reps ${nextGf.repCount}/${nextGf.config.targetReps} · L${nextGf.resistanceLevel ?? '-'}`
      snap.angle = nextGf.kneeAngleDeg ?? 0
      snap.active = nextGf.exerciseRunning && !nextGf.exercisePaused
      snap.color = nextGf.statusLedColor
      snap.adcRaw = nextGf.vbatAdcRaw
      snap.gpioStates['4'] = {
        pin: 'GPIO 4',
        mode: 'I2C',
        high: nextGf.powerOn && nextGf.i2cHealthy,
        voltage: nextGf.powerOn ? 3.3 : 0,
        note: nextGf.i2cHealthy ? 'I2C SDA OK (0x68/69/36/3C)' : 'I2C SDA Fault',
      }
      snap.gpioStates['5'] = {
        pin: 'GPIO 5',
        mode: 'I2C',
        high: nextGf.powerOn,
        voltage: nextGf.powerOn ? 3.3 : 0,
        note: 'I2C SCL 100 kHz',
      }
      if (isV1) {
        snap.gpioStates['2'] = {
          pin: 'GPIO 2',
          mode: 'INPUT_PULLUP',
          high: nextGf.powerOn && !nextGf.faults.emergencyRelease,
          voltage: nextGf.powerOn ? (nextGf.faults.emergencyRelease ? 0 : 3.3) : 0,
          note: nextGf.faults.emergencyRelease ? 'EMERGENCY_RELEASE (LOW)' : 'E-Release Normal (HIGH)',
        }
        snap.gpioStates['3'] = {
          pin: 'GPIO 3',
          mode: 'INPUT_PULLUP',
          high: nextGf.powerOn && !nextGf.faults.resistanceNotLocked,
          voltage: nextGf.powerOn ? (nextGf.faults.resistanceNotLocked ? 0 : 3.3) : 0,
          note: nextGf.faults.resistanceNotLocked ? 'RESISTANCE_NOT_LOCKED' : 'Hall Detent Locked (OK)',
        }
        snap.gpioStates['10'] = {
          pin: 'GPIO 10',
          mode: 'INPUT_PULLUP',
          high: nextGf.powerOn && !nextGf.calibButtonPressed,
          voltage: nextGf.powerOn ? (nextGf.calibButtonPressed ? 0 : 3.3) : 0,
          note: nextGf.deviceState === 'calibrating' ? 'Calibrating (LOW)' : 'Calib Idle (HIGH)',
        }
      } else {
        snap.gpioStates['3'] = {
          pin: 'GPIO 3',
          mode: 'INPUT_PULLUP',
          high: nextGf.powerOn && !nextGf.calibButtonPressed,
          voltage: nextGf.powerOn ? (nextGf.calibButtonPressed ? 0 : 3.3) : 0,
          note: nextGf.deviceState === 'calibrating' ? 'Calibrating (LOW)' : 'Idle (HIGH)',
        }
      }
      snap.gpioStates['6'] = {
        pin: 'GPIO 6',
        mode: 'OUTPUT',
        high: nextGf.powerOn && nextGf.statusLedOn,
        voltage: nextGf.powerOn && nextGf.statusLedOn ? 3.3 : 0,
        note: `Status LED (${nextGf.deviceState})`,
      }
      snap.gpioStates['0'] = {
        pin: 'GPIO 0',
        mode: 'ADC',
        high: nextGf.powerOn && !nextGf.faults.batteryAdcFault && nextGf.vbatDividerVolts > 1.5,
        voltage: nextGf.faults.batteryAdcFault ? 0 : nextGf.vbatDividerVolts,
        analogRaw: nextGf.faults.batteryAdcFault ? 0 : nextGf.vbatAdcRaw,
        note: nextGf.faults.batteryAdcFault
          ? 'VBAT ADC Fault (unavailable)'
          : `VBAT/2 ${nextGf.vbatDividerVolts.toFixed(2)}V (${nextGf.batteryPct ?? '—'}%)`,
      }
      snap.gpioStates['3V3'] = {
        pin: '3V3',
        mode: 'POWER',
        high: nextGf.powerOn,
        voltage: nextGf.regulator3v3Volts,
        note: nextGf.powerOn ? `3.3V Buck-Boost (${nextGf.estimatedCurrentMa} mA)` : 'Switch OFF (0 V)',
      }

      const bucket = Math.floor(elapsed / 650)
      if (bucket > lastSerialTickBucket) {
        lastSerialTickBucket = bucket
        const line = formatGenuFlexSerialLine(nextGf, false)
        set({
          elapsed,
          input: anglePct,
          genuFlex: nextGf,
          snapshot: snap,
          serialLogs: [
            ...state.serialLogs.slice(-49),
            { id: state.serialSeq, timestamp: formatClock(elapsed), text: line, kind: 'data' },
          ],
          serialSeq: state.serialSeq + 1,
        })
        return
      }

      set({ elapsed, input: anglePct, genuFlex: nextGf, snapshot: snap })
      return
    }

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
    let nextSmartGrip = state.smartGrip
    if (lessonId === 'smartgrip' && typeof value === 'number') {
      const cfg = { ...state.smartGrip.config, thresholds: { ...state.smartGrip.config.thresholds } }
      if (key === 'greenMin') cfg.thresholds.greenMin = value
      else if (key === 'redMin') cfg.thresholds.redMin = value
      else if (key === 'hysteresis') cfg.thresholds.hysteresis = value
      else if (key === 'smoothPct') cfg.smoothingAlpha = Math.max(0.05, Math.min(1, value / 100))
      nextSmartGrip = stepSmartGripSimulation({ ...state.smartGrip, config: cfg }, 0)
    }
    let nextGenuFlex = state.genuFlex
    if ((lessonId === 'genu-flex' || lessonId === 'genu-flex-v1') && typeof value === 'number') {
      const cfg = { ...state.genuFlex.config }
      if (key === 'alphaPct') cfg.filterAlpha = Math.max(0.8, Math.min(0.99, value / 100))
      else if (key === 'targetHoldDeg') cfg.targetAngleDeg = value
      else if (key === 'repHighDeg') cfg.repHighDeg = value
      else if (key === 'repLowDeg') cfg.repLowDeg = value
      else if (key === 'sampleHz') cfg.sampleRateHz = value
      nextGenuFlex = stepGenuFlexSimulation({ ...state.genuFlex, config: cfg }, 0)
    }
    set({
      lessonValues: nextValues,
      sketchParams: nextSketchParams,
      smartGrip: nextSmartGrip,
      genuFlex: nextGenuFlex,
      ...extraResistor,
    })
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

  setStudioTheme(theme) {
    set({ studioTheme: theme })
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

  setSmartGripView(view) {
    set({ smartGripView: view })
  },

  setSmartGripSection(idx, syncView) {
    set({
      smartGripSectionIdx: Math.max(0, Math.min(9, idx)),
      ...(syncView ? { smartGripView: syncView } : {}),
    })
  },

  setSmartGripCodeMode(mode) {
    set({ smartGripCodeMode: mode })
  },

  setSmartGripFingerPressure(fingerIdx, value) {
    const state = get()
    const clamped = Math.max(0, Math.min(100, Number(value) || 0))
    const nextRaw: [number, number, number] = [...state.smartGrip.rawFingerPressure] as [number, number, number]
    nextRaw[fingerIdx] = clamped
    const nextSg = stepSmartGripSimulation({ ...state.smartGrip, rawFingerPressure: nextRaw }, 50)
    set({ smartGrip: nextSg, input: nextSg.gripPercent })
  },

  setSmartGripMasterPressure(value) {
    const state = get()
    const clamped = Math.max(0, Math.min(100, Number(value) || 0))
    // Slight natural ergonomic finger distribution (Index 96%, Middle 100%, Ring 88%) while hitting 0% & 100% cleanly
    const nextRaw: [number, number, number] =
      clamped <= 0
        ? [0, 0, 0]
        : clamped >= 100
          ? [100, 100, 100]
          : [
              Math.round(Math.min(100, clamped * 0.98)),
              Math.round(clamped),
              Math.round(Math.min(100, clamped * 0.92)),
            ]
    const nextSg = stepSmartGripSimulation({ ...state.smartGrip, rawFingerPressure: nextRaw }, 50)
    set({ smartGrip: nextSg, input: nextSg.gripPercent })
  },

  setSmartGripPower(on) {
    const state = get()
    const nextSg = stepSmartGripSimulation({ ...state.smartGrip, powerOn: on }, 50)
    set({ smartGrip: nextSg, input: nextSg.gripPercent })
  },

  setSmartGripUsbCharging(charging) {
    const state = get()
    const nextSg = stepSmartGripSimulation({ ...state.smartGrip, usbCharging: charging }, 50)
    set({ smartGrip: nextSg })
  },

  setSmartGripExercise(active) {
    const state = get()
    const nextSg = stepSmartGripSimulation(
      {
        ...state.smartGrip,
        exerciseActive: active,
        ...(active ? { repPhase: 'idle', repPhaseMs: 0 } : {}),
      },
      0,
    )
    set({ smartGrip: nextSg })
  },

  setSmartGripCalibPressed(pressed) {
    const state = get()
    const nextSg = stepSmartGripSimulation(
      { ...state.smartGrip, calibButtonPressed: pressed },
      pressed ? 60 : 20,
    )
    set({ smartGrip: nextSg, input: nextSg.gripPercent })
  },

  triggerSmartGripCalibration() {
    const state = get()
    const nextSg = calibrateSmartGripBaseline(state.smartGrip)
    set({
      smartGrip: nextSg,
      input: nextSg.gripPercent,
      ...(state.running
        ? {
            serialLogs: [
              ...state.serialLogs.slice(-49),
              {
                id: state.serialSeq,
                timestamp: formatClock(state.elapsed),
                text: `[CAL] GPIO10 LOW -> Baseline zeroed: [${nextSg.baselineAdc.join(', ')}]`,
                kind: 'system' as const,
              },
            ],
            serialSeq: state.serialSeq + 1,
          }
        : {}),
    })
  },

  resetSmartGrip() {
    const state = get()
    const fresh = createInitialSmartGripState(state.smartGrip.config)
    set({ smartGrip: fresh, input: 0 })
  },

  setSmartGripThresholds(partial) {
    const state = get()
    const nextThresholds = { ...state.smartGrip.config.thresholds, ...partial }
    const nextCfg = { ...state.smartGrip.config, thresholds: nextThresholds }
    const nextSg = stepSmartGripSimulation({ ...state.smartGrip, config: nextCfg }, 0)
    const currVals = state.lessonValues.smartgrip ?? {}
    set({
      smartGrip: nextSg,
      lessonValues: {
        ...state.lessonValues,
        smartgrip: {
          ...currVals,
          greenMin: nextThresholds.greenMin,
          redMin: nextThresholds.redMin,
          hysteresis: nextThresholds.hysteresis,
        },
      },
    })
  },

  setSmartGripRgbPolarity(polarity) {
    const state = get()
    const nextCfg = { ...state.smartGrip.config, rgbPolarity: polarity }
    const nextSg = stepSmartGripSimulation({ ...state.smartGrip, config: nextCfg }, 0)
    set({ smartGrip: nextSg })
  },

  setSmartGripSelectedPart(partId) {
    set({ smartGripSelectedPart: partId, selectedComponentId: partId })
  },

  setSmartGripHoveredPart(partId) {
    set({ smartGripHoveredPart: partId, hoveredComponentId: partId })
  },

  setSmartGripFocusedWireId(wireId) {
    set({ smartGripFocusedWireId: wireId })
  },

  setExplodedWiringOpen(open) {
    const state = get()
    if (state.activeLessonId === 'smartgrip') {
      set({
        explodedWiringOpen: open,
        smartGripFocusedWireId: open ? state.smartGripFocusedWireId : null,
        smartGripView: open
          ? state.smartGripView === 'assembled' || state.smartGripView === 'interactive'
            ? 'exploded'
            : state.smartGripView
          : state.smartGripView === 'exploded'
            ? 'assembled'
            : state.smartGripView,
      })
    } else if (state.activeLessonId === 'genu-flex') {
      set({
        explodedWiringOpen: open,
        genuFlexFocusedWireId: open ? state.genuFlexFocusedWireId : null,
        genuFlexView: open
          ? state.genuFlexView === 'assembled' || state.genuFlexView === 'interactive'
            ? 'exploded'
            : state.genuFlexView
          : state.genuFlexView === 'exploded'
            ? 'assembled'
            : state.genuFlexView,
      })
    } else if (state.activeLessonId === 'genu-flex-v1') {
      set({
        explodedWiringOpen: open,
        genuFlexWearFocusedWireId: open ? state.genuFlexWearFocusedWireId : null,
        genuFlexWearWireGroup: open ? state.genuFlexWearWireGroup : 'all',
        genuFlexWearPosture: open
          ? state.genuFlexWearPosture === 'exploded' || state.genuFlexWearPosture === 'wiring'
            ? state.genuFlexWearPosture
            : 'exploded'
          : state.genuFlexWearPosture === 'exploded'
            ? 'standing'
            : state.genuFlexWearPosture,
      })
    } else {
      set({ explodedWiringOpen: open })
    }
  },

  toggleExplodedWiring() {
    get().setExplodedWiringOpen(!get().explodedWiringOpen)
  },

  stepSmartGrip(dtMs) {
    const state = get()
    if (state.activeLessonId !== 'smartgrip') return
    const nextSg = stepSmartGripSimulation(state.smartGrip, dtMs)
    set({ smartGrip: nextSg, input: nextSg.gripPercent })
  },

  // GENU-Flex Actions
  setGenuFlexView(view) {
    set({ genuFlexView: view })
  },

  setGenuFlexStage(idx, syncView) {
    set({
      genuFlexStageIdx: Math.max(0, Math.min(14, idx)),
      ...(syncView ? { genuFlexView: syncView } : {}),
    })
  },

  setGenuFlexCodeMode(mode) {
    set({ genuFlexCodeMode: mode })
  },

  setGenuFlexKneeAngle(angleDeg) {
    const state = get()
    const clamped = Math.max(0, Math.min(135, Number(angleDeg) || 0))
    const nextGf = stepGenuFlexSimulation(
      { ...state.genuFlex, targetKneeAngleDeg: clamped, autoDemoActive: false },
      50,
    )
    set({ genuFlex: nextGf, input: Math.round((nextGf.estimatedAngleDeg / 135) * 100) })
  },

  setGenuFlexResistanceLevel(level) {
    const state = get()
    const clamped = Math.max(1, Math.min(12, Math.round(Number(level) || 1)))
    const nextGf = stepGenuFlexSimulation({ ...state.genuFlex, targetResistanceLevel: clamped }, 50)
    set({ genuFlex: nextGf })
  },

  setGenuFlexPower(on) {
    const state = get()
    const nextGf = stepGenuFlexSimulation({ ...state.genuFlex, powerOn: on }, 50)
    set({ genuFlex: nextGf })
  },

  setGenuFlexUsbCharging(charging) {
    const state = get()
    const nextGf = stepGenuFlexSimulation({ ...state.genuFlex, usbCharging: charging }, 50)
    set({ genuFlex: nextGf })
  },

  setGenuFlexLegSide(legSide) {
    const state = get()
    const nextGf = applyGenuFlexLegSide(state.genuFlex, legSide)
    set({ genuFlex: nextGf })
  },

  setGenuFlexBatteryVolts(volts) {
    const state = get()
    const clamped = Math.max(3.0, Math.min(4.2, Number(volts) || 3.0))
    const nextGf = stepGenuFlexSimulation(
      {
        ...state.genuFlex,
        groundTruth: { ...state.genuFlex.groundTruth, batteryVolts: clamped },
        batterySampleTimestampMs: null,
        sampledBatteryVolts: null,
      },
      0,
    )
    set({ genuFlex: nextGf })
  },

  startGenuFlexExercise() {
    const state = get()
    const nextGf = stepGenuFlexSimulation(
      {
        ...state.genuFlex,
        exerciseRunning: true,
        exercisePaused: false,
      },
      0,
    )
    set({ genuFlex: nextGf })
  },

  pauseGenuFlexExercise() {
    const state = get()
    if (!state.genuFlex.exerciseRunning) return
    const nextGf = stepGenuFlexSimulation(
      { ...state.genuFlex, exercisePaused: !state.genuFlex.exercisePaused },
      0,
    )
    set({ genuFlex: nextGf })
  },

  stopGenuFlexSession() {
    const state = get()
    const hasProgress = state.genuFlex.repCount > 0 || state.genuFlex.sessionDurationMs > 0
    const nextGf = stepGenuFlexSimulation(
      {
        ...state.genuFlex,
        exerciseRunning: false,
        exercisePaused: false,
        autoDemoActive: false,
        sessionStatus: hasProgress ? 'completed' : 'idle',
        ...(hasProgress ? {} : { sessionId: null }),
      },
      0,
    )
    set({ genuFlex: nextGf })
  },

  setGenuFlexAutoDemo(active) {
    const state = get()
    const nextGf = stepGenuFlexSimulation(
      {
        ...state.genuFlex,
        autoDemoActive: active,
        ...(active && !state.genuFlex.exerciseRunning ? { exerciseRunning: true, exercisePaused: false } : {}),
      },
      0,
    )
    set({ genuFlex: nextGf })
  },

  triggerGenuFlexCalibration() {
    const state = get()
    const nextGf = calibrateGenuFlexBaseline(state.genuFlex, 0)
    set({
      genuFlex: nextGf,
      ...(state.running
        ? {
            serialLogs: [
              ...state.serialLogs.slice(-49),
              {
                id: state.serialSeq,
                timestamp: formatClock(state.elapsed),
                text: `[CAL] ${state.activeLessonId === 'genu-flex-v1' ? 'GPIO10' : 'GPIO3'} LOW -> Baseline zeroed (offset=${nextGf.zeroAngleOffsetDeg.toFixed(1)} deg)`,
                kind: 'system' as const,
              },
            ],
            serialSeq: state.serialSeq + 1,
          }
        : {}),
    })
  },

  resetGenuFlex() {
    const state = get()
    const fresh = createInitialGenuFlexState(state.genuFlex.config)
    set({ genuFlex: fresh, input: Math.round((fresh.estimatedAngleDeg / 135) * 100) })
  },

  updateGenuFlexConfig(partial) {
    const state = get()
    const nextCfg = { ...state.genuFlex.config, ...partial }
    const nextGf = stepGenuFlexSimulation({ ...state.genuFlex, config: nextCfg }, 0)
    const currVals = state.lessonValues['genu-flex'] ?? {}
    const currV1Vals = state.lessonValues['genu-flex-v1'] ?? {}
    set({
      genuFlex: nextGf,
      lessonValues: {
        ...state.lessonValues,
        'genu-flex': {
          ...currVals,
          alphaPct: Math.round(nextCfg.filterAlpha * 100),
          repHighDeg: nextCfg.repHighDeg,
          repLowDeg: nextCfg.repLowDeg,
          sampleHz: nextCfg.sampleRateHz,
        },
        'genu-flex-v1': {
          ...currV1Vals,
          ...(nextCfg.targetAngleDeg !== null ? { targetHoldDeg: nextCfg.targetAngleDeg } : {}),
          repHighDeg: nextCfg.repHighDeg,
          repLowDeg: nextCfg.repLowDeg,
          sampleHz: nextCfg.sampleRateHz,
        },
      },
    })
  },

  updateGenuFlexFaults(partial) {
    const state = get()
    const nextFaults = { ...state.genuFlex.faults, ...partial }
    const nextGf = stepGenuFlexSimulation({ ...state.genuFlex, faults: nextFaults }, 50)
    set({ genuFlex: nextGf })
  },

  setGenuFlexIoTScenario(scenario) {
    const state = get()
    const nextGf = applyGenuFlexIoTScenario(state.genuFlex, scenario)
    set({ genuFlex: nextGf })
  },

  setGenuFlexBlePaired(paired) {
    const state = get()
    const nextIot = { ...state.genuFlex.iot, bleEnabled: paired, blePaired: paired }
    const nextGf = stepGenuFlexSimulation({ ...state.genuFlex, iot: nextIot }, 0)
    set({ genuFlex: nextGf })
  },

  setGenuFlexConnectionDropped(dropped) {
    const state = get()
    const nextIot = { ...state.genuFlex.iot, connectionDropped: dropped }
    const nextGf = stepGenuFlexSimulation({ ...state.genuFlex, iot: nextIot }, 50)
    set({ genuFlex: nextGf })
  },

  syncGenuFlexBuffer() {
    const state = get()
    const nextGf = syncGenuFlexLocalBuffer(state.genuFlex)
    set({ genuFlex: nextGf })
  },

  setGenuFlexSelectedPart(partId) {
    set({ genuFlexSelectedPart: partId, selectedComponentId: partId })
  },

  setGenuFlexHoveredPart(partId) {
    set({ genuFlexHoveredPart: partId, hoveredComponentId: partId })
  },

  setGenuFlexFocusedWireId(wireId) {
    set({ genuFlexFocusedWireId: wireId })
  },

  setGenuFlexDashboardOpen(open) {
    set({ genuFlexDashboardOpen: open })
  },

  setGenuFlexWearPosture(posture) {
    set({ genuFlexWearPosture: posture })
  },

  setGenuFlexWearSelectedPart(partId) {
    set({ genuFlexWearSelectedPart: partId, selectedComponentId: partId })
  },

  setGenuFlexWearFocusedWireId(wireId) {
    set({ genuFlexWearFocusedWireId: wireId })
  },

  setGenuFlexWearWireGroup(group) {
    set({ genuFlexWearWireGroup: group })
  },

  stepGenuFlex(dtMs) {
    const state = get()
    if (state.activeLessonId !== 'genu-flex' && state.activeLessonId !== 'genu-flex-v1') return
    const nextGf = stepGenuFlexSimulation(state.genuFlex, dtMs)
    set({ genuFlex: nextGf, input: Math.round((nextGf.estimatedAngleDeg / 135) * 100) })
  },
}))

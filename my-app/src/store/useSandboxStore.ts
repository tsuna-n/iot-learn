/**
 * Free IoT Wiring & Sandbox Lab Store (Zustand)
 * Supports:
 * - Blank bench, starter templates (Traffic Light, Alarm Buzzer, Servo+LED), or cloning any lesson
 * - 3D click-to-wire pin connections + dropdown wiring + Undo history
 * - Component repositioning & 90° rotation right on the 3D bench
 * - Per-GPIO live control modes (LOW / HIGH / BLINK / PWM 0-100%)
 * - Real-time Electrical Rules Checking (ERC) on every edit
 * - Save & load custom circuits in localStorage
 */

import { create } from 'zustand'
import type { ComponentInstance } from '../engine/types.ts'
import type { SceneWireSpec } from '../engine/circuitGraph.ts'
import { getLessonScene } from '../engine/lessonScenes.ts'
import type { Esp32Variant } from '../engine/esp32Pinout.ts'
import {
  type ElectricalCheckResult,
  checkElectricalRules,
} from '../engine/electricalRules.ts'
import {
  BREADBOARD_LAYOUT,
  BREADBOARD_PLUGGABLE_DEFS,
  type BreadboardRowKey,
} from '../engine/componentRegistry.ts'
import {
  SANDBOX_TEMPLATES,
  type SandboxGpioMode,
  type SandboxTemplate,
} from '../engine/sandboxRuntime.ts'
import {
  type ParsedSandboxSketch,
  parseSandboxSketch,
} from '../engine/sandboxSketchEngine.ts'

const SAVED_CIRCUITS_KEY = 'esp32-sandbox-saved-v1'
const BB_Y = BREADBOARD_LAYOUT.topY
const DEFAULT_BB_X = 2.4
const DEFAULT_BB_Z = 0.2
const TERMINAL_ROWS: BreadboardRowKey[] = ['j', 'i', 'h', 'g', 'f', 'e', 'd', 'c', 'b', 'a']

function bbWorldXY(colCenter: number, row: BreadboardRowKey, bbX = DEFAULT_BB_X, bbZ = DEFAULT_BB_Z) {
  return {
    x: Number((bbX + (colCenter - 12) * BREADBOARD_LAYOUT.pitch).toFixed(3)),
    y: BB_Y,
    z: Number((bbZ + BREADBOARD_LAYOUT.rowZ[row]).toFixed(3)),
  }
}

export interface PendingPinSelection {
  componentId: string
  pinId: string
  label: string
}

export interface SavedSandboxCircuit {
  id: string
  name: string
  savedAt: string
  components: ComponentInstance[]
  wires: SceneWireSpec[]
  gpioModes: Record<string, SandboxGpioMode>
  gpioPwm: Record<string, number>
  customSketch?: string | null
}

interface HistorySnapshot {
  components: ComponentInstance[]
  wires: SceneWireSpec[]
}

function cloneComponents(list: ComponentInstance[]): ComponentInstance[] {
  return list.map((c) => ({
    ...c,
    transform: {
      position: { ...c.transform.position },
      rotation: { ...c.transform.rotation },
      scale: { ...c.transform.scale },
    },
    properties: { ...c.properties },
  }))
}

function cloneWires(list: SceneWireSpec[]): SceneWireSpec[] {
  return list.map((w) => ({ ...w }))
}

function readSavedCircuits(): SavedSandboxCircuit[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(SAVED_CIRCUITS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeSavedCircuits(list: SavedSandboxCircuit[]) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SAVED_CIRCUITS_KEY, JSON.stringify(list))
  } catch {
    // Ignore storage quota issues
  }
}

function makeBaseBench(): ComponentInstance[] {
  return [
    {
      id: 'esp32-1',
      definitionId: 'esp32',
      transform: { position: { x: -4.65, y: 0, z: 0.4 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
      properties: {},
    },
    {
      id: 'bb-1',
      definitionId: 'breadboard',
      transform: { position: { x: 2.4, y: 0, z: 0.2 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
      properties: {},
    },
  ]
}

const BENCH_SLOTS: Array<{ x: number; y: number; z: number }> = [
  bbWorldXY(5.5, 'h'),
  bbWorldXY(11.5, 'h'),
  bbWorldXY(17.5, 'h'),
  bbWorldXY(5.5, 'c'),
  bbWorldXY(11.5, 'c'),
  bbWorldXY(17.5, 'c'),
  { x: -1.2, y: 0, z: -3.45 },
  { x: 1.4, y: 0, z: -3.45 },
  { x: 4.0, y: 0, z: -3.45 },
  { x: -1.2, y: 0, z: 3.65 },
  { x: 1.6, y: 0, z: 3.65 },
  { x: 4.2, y: 0, z: 3.65 },
]

const LARGE_OFF_BREADBOARD = new Set([
  'dc-motor',
  'h-bridge',
  'servo',
  'stepper',
  'water-pump',
  'solar-panel',
  'robot-arm',
  'plant-pot',
  'reed-switch',
  'keypad',
  'ir-sensor',
  'lcd',
  'relay',
  'oled',
  'rgb-led',
  'touch-pad',
  'esp32-c3-super-mini',
  'battery-18650',
  'tp4056-module',
  'buck-boost-3v3',
  'fsr-sensor',
  'coin-vibe-motor',
  'ao3400-mosfet',
  'slide-switch',
  'mpu6050-module',
  'as5600-module',
  'lipo-battery-3v7',
  'vbat-divider-module',
  'emergency-release-switch',
  'hall-detent-sensor',
  'i2c-hub-4ch',
])

export type LabPanelTab = 'parts' | 'wire' | 'run' | 'list' | 'guide'
export type LabToolMode = 'wire' | 'move'
export type BeginnerGuideId =
  | 'led-basic'
  | 'buzzer-basic'
  | 'servo-basic'
  | 'fsr-divider'
  | 'mosfet-motor'
  | 'genuflex-dual-imu'
  | 'genuflex-as5600-oled'
  | 'genuflex-vbat-safety'

interface SandboxState {
  sandboxMode: boolean
  labPanelOpen: boolean
  activeLabTab: LabPanelTab
  labToolMode: LabToolMode
  draggingComponentId: string | null
  pinPointerActive: boolean
  activeGuideId: BeginnerGuideId | null
  components: ComponentInstance[]
  wires: SceneWireSpec[]
  electricalCheck: ElectricalCheckResult
  partSeq: number
  wireSeq: number

  // Interactive 3D click-to-wire & live GPIO controls
  wireClickMode: boolean
  pendingPin: PendingPinSelection | null
  selectedWireColor: string
  gpioModes: Record<string, SandboxGpioMode>
  gpioPwm: Record<string, number>
  customSketch: string | null
  useCustomSketch: boolean
  parsedCustomSketch: ParsedSandboxSketch | null
  history: HistorySnapshot[]
  savedCircuits: SavedSandboxCircuit[]

  enterBlankBench: (variant?: Esp32Variant, initialTab?: LabPanelTab) => void
  summonBeginnerKit: (kitId: BeginnerGuideId, variant?: Esp32Variant) => void
  dismissGuide: () => void
  setLabPanelOpen: (open: boolean) => void
  toggleLabPanel: () => void
  setActiveLabTab: (tab: LabPanelTab) => void
  setLabToolMode: (mode: LabToolMode) => void
  setPinPointerActive: (active: boolean) => void
  beginDragComponent: (id: string) => void
  setComponentPosition: (id: string, x: number, z: number) => void
  endDragComponent: () => void
  loadTemplate: (templateId: SandboxTemplate['id'], variant?: Esp32Variant) => void
  cloneFromLesson: (lessonId: string, variant?: Esp32Variant) => void
  exitSandbox: () => void
  addComponent: (definitionId: string, properties?: Record<string, unknown>, variant?: Esp32Variant) => string
  removeComponent: (id: string, variant?: Esp32Variant) => void
  moveComponent: (id: string, dx: number, dz: number) => void
  nudgeComponentElevation: (id: string, dy: number, variant?: Esp32Variant) => void
  rotateComponent: (id: string) => void
  addWire: (
    fromComponentId: string,
    fromPinId: string,
    toComponentId: string,
    toPinId: string,
    color: string,
    variant?: Esp32Variant,
  ) => void
  removeWire: (wireId: string, variant?: Esp32Variant) => void
  clearWires: (variant?: Esp32Variant) => void
  undo: (variant?: Esp32Variant) => void
  recheck: (variant: Esp32Variant) => void

  setWireClickMode: (on: boolean) => void
  setSelectedWireColor: (hex: string) => void
  clickPinIn3D: (componentId: string, pinId: string, label: string, variant?: Esp32Variant) => void
  cancelPendingPin: () => void
  setGpioMode: (pin: string, mode: SandboxGpioMode) => void
  setGpioPwm: (pin: string, duty: number) => void
  setCustomSketch: (code: string) => void
  setUseCustomSketch: (useCustom: boolean) => void
  resetCustomSketch: () => void

  saveCurrentCircuit: (name: string) => void
  loadSavedCircuit: (id: string, variant?: Esp32Variant) => void
  deleteSavedCircuit: (id: string) => void
}

const emptyCheck: ElectricalCheckResult = {
  safeToPower: true,
  errorCount: 0,
  warningCount: 0,
  faults: [],
  faultyWireIds: [],
}

function pushHistory(state: SandboxState): HistorySnapshot[] {
  const next = [...state.history, { components: cloneComponents(state.components), wires: cloneWires(state.wires) }]
  return next.slice(-20)
}

function suggestWireColor(pinId: string, fallback: string): string {
  const up = pinId.toUpperCase()
  if (up === '3V3' || up === 'VIN' || up === '5V' || up === 'VCC' || up.includes('POS')) {
    return '#dc4a38' // Red for Power
  }
  if (up === 'GND' || up === 'GND_L' || up === 'CATHODE' || up === 'NEG' || up.includes('NEG')) {
    return '#2c3138' // Black for Ground
  }
  if (fallback === '#dc4a38' || fallback === '#2c3138') {
    return '#ea7a28' // Signal orange instead of keeping power/ground color
  }
  return fallback
}

function snapGrid(v: number, step = 0.125): number {
  return Number((Math.round(v / step) * step).toFixed(3))
}

function computePartY(definitionId: string, x: number, z: number, bb: ComponentInstance | undefined): number {
  if (definitionId === 'esp32' || definitionId === 'breadboard') return 0
  if (LARGE_OFF_BREADBOARD.has(definitionId)) return 0
  if (!bb) return 0
  const dx = Math.abs(x - bb.transform.position.x)
  const dz = Math.abs(z - bb.transform.position.z)
  return dx <= BREADBOARD_LAYOUT.halfWidth - 0.08 && dz <= BREADBOARD_LAYOUT.halfDepth - 0.08 ? BB_Y : 0
}

/**
 * Snap through-hole pluggable parts (LED, Resistor, Buzzer, LDR) squarely onto real
 * 2.54 mm breadboard sockets whenever they are positioned over the breadboard deck.
 */
function snapPositionToBreadboard(
  definitionId: string,
  rawX: number,
  rawZ: number,
  rotY: number,
  bb: ComponentInstance | undefined,
): { x: number; y: number; z: number } {
  const clampedX = Math.max(-6.4, Math.min(6.6, snapGrid(rawX)))
  const clampedZ = Math.max(-4.1, Math.min(4.2, snapGrid(rawZ)))
  const y = computePartY(definitionId, clampedX, clampedZ, bb)
  if (y === 0 || !bb || !BREADBOARD_PLUGGABLE_DEFS.has(definitionId)) {
    return { x: clampedX, y, z: clampedZ }
  }

  const lx = rawX - bb.transform.position.x
  const lz = rawZ - bb.transform.position.z
  const isVertical = Math.abs(Math.sin(rotY)) > 0.7

  // Pick nearest terminal row (a–e or f–j) — keeps leads out of the insulated DIP trough
  let nearestRow: BreadboardRowKey = 'h'
  let bestZDist = Infinity
  for (const row of TERMINAL_ROWS) {
    const d = Math.abs(lz - BREADBOARD_LAYOUT.rowZ[row])
    if (d < bestZDist) {
      bestZDist = d
      nearestRow = row
    }
  }

  const pitch = BREADBOARD_LAYOUT.pitch
  if (!isVertical) {
    const isHalfPitchSpan =
      definitionId === 'led' ||
      definitionId === 'ldr' ||
      definitionId === 'capacitor-100uf' ||
      definitionId === 'capacitor-100nf'
    let colCenter: number
    if (isHalfPitchSpan) {
      const col = Math.max(1, Math.min(BREADBOARD_LAYOUT.cols - 1, Math.round(lx / pitch + 11.5)))
      colCenter = col + 0.5
    } else if (definitionId === 'resistor') {
      colCenter = Math.max(3, Math.min(BREADBOARD_LAYOUT.cols - 2, Math.round(lx / pitch + 12)))
    } else {
      // 2-pitch span (buzzer)
      colCenter = Math.max(2, Math.min(BREADBOARD_LAYOUT.cols - 1, Math.round(lx / pitch + 12)))
    }
    return bbWorldXY(colCenter, nearestRow, bb.transform.position.x, bb.transform.position.z)
  }

  // Rotated 90°: snap X to integer column; resistors can cleanly bridge across the DIP trough (d ↔ f or e ↔ g)
  const col = Math.max(1, Math.min(BREADBOARD_LAYOUT.cols, Math.round(lx / pitch + 12)))
  const snappedX = Number((bb.transform.position.x + (col - 12) * pitch).toFixed(3))
  const snappedZ =
    definitionId === 'resistor' && Math.abs(lz) < 0.55
      ? Number((bb.transform.position.z + (lz >= 0 ? 0.137 : -0.137)).toFixed(3))
      : Number((bb.transform.position.z + BREADBOARD_LAYOUT.rowZ[nearestRow]).toFixed(3))
  return { x: snappedX, y: BB_Y, z: snappedZ }
}

export const useSandboxStore = create<SandboxState>((set, get) => ({
  sandboxMode: false,
  labPanelOpen: true,
  activeLabTab: 'parts',
  labToolMode: 'wire',
  draggingComponentId: null,
  pinPointerActive: false,
  activeGuideId: null,
  components: makeBaseBench(),
  wires: [],
  electricalCheck: emptyCheck,
  partSeq: 1,
  wireSeq: 1,

  wireClickMode: true,
  pendingPin: null,
  selectedWireColor: '#ea7a28',
  gpioModes: {},
  gpioPwm: {},
  customSketch: null,
  useCustomSketch: false,
  parsedCustomSketch: null,
  history: [],
  savedCircuits: readSavedCircuits(),

  enterBlankBench: (variant = 'esp32-wroom-32', initialTab) => {
    const components = makeBaseBench()
    const wires: SceneWireSpec[] = []
    set((state) => ({
      sandboxMode: true,
      labPanelOpen: true,
      activeLabTab: initialTab ?? state.activeLabTab,
      labToolMode: 'wire',
      draggingComponentId: null,
      activeGuideId: null,
      wireClickMode: true,
      components,
      wires,
      electricalCheck: checkElectricalRules(components, wires, variant),
      partSeq: 1,
      wireSeq: 1,
      pendingPin: null,
      gpioModes: {},
      gpioPwm: {},
      customSketch: null,
      useCustomSketch: false,
      parsedCustomSketch: null,
      history: [],
    }))
  },

  summonBeginnerKit: (kitId, variant = 'esp32-wroom-32') => {
    const base = makeBaseBench()
    const extra: ComponentInstance[] = []
    if (kitId === 'led-basic') {
      extra.push(
        {
          id: 'resistor-1',
          definitionId: 'resistor',
          // Leads sit dead-center in breadboard sockets c4 & c8
          transform: { position: bbWorldXY(6, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: { ohms: 220 },
        },
        {
          id: 'led-2',
          definitionId: 'led',
          // Legs sit dead-center in breadboard sockets h13 (anode) & h14 (cathode)
          transform: { position: bbWorldXY(13.5, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: { color: '#e8392e', ledIndex: 0 },
        },
      )
    } else if (kitId === 'buzzer-basic') {
      extra.push({
        id: 'buzzer-1',
        definitionId: 'buzzer',
        // Pins sit dead-center in breadboard sockets h11 (+) & h13 (−)
        transform: { position: bbWorldXY(12, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
        properties: {},
      })
    } else if (kitId === 'servo-basic') {
      extra.push({
        id: 'servo-1',
        definitionId: 'servo',
        transform: { position: { x: 2.2, y: 0, z: -3.45 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
        properties: { mode: 'gate' },
      })
    } else if (kitId === 'fsr-divider') {
      extra.push(
        {
          id: 'resistor-1',
          definitionId: 'resistor',
          transform: { position: bbWorldXY(6, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: { ohms: 10000 },
        },
        {
          id: 'fsr-1',
          definitionId: 'fsr-sensor',
          transform: { position: { x: 1.4, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: {},
        },
      )
    } else if (kitId === 'mosfet-motor') {
      extra.push(
        {
          id: 'resistor-1',
          definitionId: 'resistor',
          transform: { position: bbWorldXY(6, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: { ohms: 100 },
        },
        {
          id: 'resistor-2',
          definitionId: 'resistor',
          transform: { position: bbWorldXY(14, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: { ohms: 100000 },
        },
        {
          id: 'mosfet-1',
          definitionId: 'ao3400-mosfet',
          transform: { position: { x: 0.4, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: {},
        },
        {
          id: 'diode-1',
          definitionId: 'schottky-1n5819',
          transform: { position: { x: 2.4, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: {},
        },
        {
          id: 'motor-1',
          definitionId: 'coin-vibe-motor',
          transform: { position: { x: 4.3, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: {},
        },
      )
    } else if (kitId === 'genuflex-dual-imu') {
      extra.push(
        {
          id: 'mpu-1',
          definitionId: 'mpu6050-module',
          transform: { position: { x: -0.2, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: {},
        },
        {
          id: 'mpu-2',
          definitionId: 'mpu6050-module',
          transform: { position: { x: 2.6, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: {},
        },
      )
    } else if (kitId === 'genuflex-as5600-oled') {
      extra.push(
        {
          id: 'as5600-1',
          definitionId: 'as5600-module',
          transform: { position: { x: 0.2, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: {},
        },
        {
          id: 'oled-1',
          definitionId: 'oled',
          transform: { position: { x: 3.1, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: {},
        },
        {
          id: 'cap-1',
          definitionId: 'capacitor-100uf',
          transform: { position: bbWorldXY(16.5, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: {},
        },
      )
    } else if (kitId === 'genuflex-vbat-safety') {
      extra.push(
        {
          id: 'lipo-1',
          definitionId: 'lipo-battery-3v7',
          transform: { position: { x: -2.6, y: 0, z: 3.55 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: {},
        },
        {
          id: 'vbat-div-1',
          definitionId: 'vbat-divider-module',
          transform: { position: { x: -0.6, y: 0, z: 3.55 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: {},
        },
        {
          id: 'estop-1',
          definitionId: 'emergency-release-switch',
          transform: { position: { x: 1.3, y: 0, z: 3.55 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: {},
        },
        {
          id: 'hall-1',
          definitionId: 'hall-detent-sensor',
          transform: { position: { x: 3.2, y: 0, z: 3.55 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          properties: {},
        },
      )
    }
    const components = [...base, ...extra]
    const wires: SceneWireSpec[] = []
    set({
      sandboxMode: true,
      labPanelOpen: true,
      activeLabTab: 'wire',
      labToolMode: 'wire',
      draggingComponentId: null,
      activeGuideId: kitId,
      wireClickMode: true,
      components,
      wires,
      electricalCheck: checkElectricalRules(components, wires, variant),
      partSeq: extra.length + 2,
      wireSeq: 1,
      pendingPin: null,
      gpioModes: {},
      gpioPwm: {},
      customSketch: null,
      useCustomSketch: false,
      parsedCustomSketch: null,
      history: [],
    })
  },

  dismissGuide: () => set({ activeGuideId: null }),

  setLabPanelOpen: (open) => set({ labPanelOpen: open }),

  toggleLabPanel: () => set((state) => ({ labPanelOpen: !state.labPanelOpen })),

  setActiveLabTab: (tab) => set({ activeLabTab: tab, labPanelOpen: true }),

  setLabToolMode: (mode) =>
    set((state) => ({
      labToolMode: mode,
      wireClickMode: mode === 'wire' ? true : state.wireClickMode,
      pendingPin: mode === 'move' ? null : state.pendingPin,
      draggingComponentId: mode === 'wire' ? null : state.draggingComponentId,
      pinPointerActive: false,
    })),

  setPinPointerActive: (active) => set({ pinPointerActive: active }),

  beginDragComponent: (id) => {
    const state = get()
    if (!state.components.some((c) => c.id === id)) return
    set({
      history: pushHistory(state),
      draggingComponentId: id,
      pendingPin: null,
    })
  },

  setComponentPosition: (id, rawX, rawZ) => {
    set((state) => {
      const target = state.components.find((c) => c.id === id)
      if (!target) return state
      const bb = state.components.find((c) => c.id === 'bb-1')
      const nextPos = snapPositionToBreadboard(
        target.definitionId,
        rawX,
        rawZ,
        target.transform.rotation.y,
        id === 'bb-1' ? undefined : bb,
      )
      const dx = nextPos.x - target.transform.position.x
      const dz = nextPos.z - target.transform.position.z
      if (Math.abs(dx) < 0.001 && Math.abs(dz) < 0.001 && Math.abs(nextPos.y - target.transform.position.y) < 0.001) {
        return state
      }

      const nextComponents = state.components.map((c) => {
        if (c.id === id) {
          return {
            ...c,
            transform: {
              ...c.transform,
              position: nextPos,
            },
          }
        }
        // If user moves the breadboard itself, carry small parts perched on top of it along smoothly
        if (id === 'bb-1' && c.id !== 'esp32-1' && c.transform.position.y > 0.2) {
          return {
            ...c,
            transform: {
              ...c.transform,
              position: {
                x: Number((c.transform.position.x + dx).toFixed(3)),
                y: c.transform.position.y,
                z: Number((c.transform.position.z + dz).toFixed(3)),
              },
            },
          }
        }
        return c
      })
      return {
        components: nextComponents,
        electricalCheck: checkElectricalRules(nextComponents, state.wires),
      }
    })
  },

  endDragComponent: () => set({ draggingComponentId: null }),

  nudgeComponentElevation: (id, dy, variant = 'esp32-wroom-32') =>
    set((state) => {
      if (id === 'esp32-1' || id === 'bb-1') return state
      const nextComponents = state.components.map((c) => {
        if (c.id !== id) return c
        const rawY = dy < -99 ? 0 : c.transform.position.y + dy
        const nextY = Math.round(Math.max(0, Math.min(6, rawY)) * 100) / 100
        return {
          ...c,
          transform: {
            ...c.transform,
            position: {
              ...c.transform.position,
              y: nextY,
            },
          },
        }
      })
      return {
        history: pushHistory(state),
        components: nextComponents,
        electricalCheck: checkElectricalRules(nextComponents, state.wires, variant),
      }
    }),

  loadTemplate: (templateId, variant = 'esp32-wroom-32') => {
    const tpl = SANDBOX_TEMPLATES.find((t) => t.id === templateId) ?? SANDBOX_TEMPLATES[0]
    const components = cloneComponents(tpl.components)
    const wires = cloneWires(tpl.wires)
    set({
      sandboxMode: true,
      labPanelOpen: true,
      components,
      wires,
      electricalCheck: checkElectricalRules(components, wires, variant),
      partSeq: components.length + 1,
      wireSeq: wires.length + 1,
      pendingPin: null,
      gpioModes: { ...tpl.defaultGpioModes },
      gpioPwm: { ...tpl.defaultGpioPwm },
      customSketch: null,
      useCustomSketch: false,
      parsedCustomSketch: null,
      history: [],
    })
  },

  cloneFromLesson: (lessonId, variant = 'esp32-wroom-32') => {
    if (lessonId === 'smartgrip') {
      get().loadTemplate('smartgrip-lab', variant)
      return
    }
    if (lessonId === 'genu-flex') {
      get().loadTemplate('genuflex-lab', variant)
      return
    }
    const scene = getLessonScene(lessonId)
    const components = cloneComponents(scene.components)
    if (!components.some((c) => c.definitionId === 'breadboard')) {
      const esp = components.find((c) => c.definitionId === 'esp32')
      if (esp) {
        esp.transform.position = { x: -4.2, y: 0, z: 0.4 }
      }
      components.push({
        id: 'bb-1',
        definitionId: 'breadboard',
        transform: { position: { x: 2.2, y: 0, z: 0.2 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
        properties: {},
      })
    }
    const wires = cloneWires(scene.wires)
    set({
      sandboxMode: true,
      labPanelOpen: true,
      components,
      wires,
      electricalCheck: checkElectricalRules(components, wires, variant),
      partSeq: components.length + 1,
      wireSeq: wires.length + 1,
      pendingPin: null,
      gpioModes: {},
      gpioPwm: {},
      customSketch: null,
      useCustomSketch: false,
      parsedCustomSketch: null,
      history: [],
    })
  },

  exitSandbox: () => {
    set({
      sandboxMode: false,
      labPanelOpen: true,
      pendingPin: null,
      draggingComponentId: null,
      pinPointerActive: false,
    })
  },

  addComponent: (definitionId, properties = {}, variant = 'esp32-wroom-32') => {
    const state = get()
    const seq = state.partSeq
    const id = `${definitionId}-${seq}`

    const startIdx = LARGE_OFF_BREADBOARD.has(definitionId) ? 6 : 0
    const orderedSlots = [...BENCH_SLOTS.slice(startIdx), ...BENCH_SLOTS.slice(0, startIdx)]
    const slot =
      orderedSlots.find(
        (s) =>
          !state.components.some(
            (c) =>
              c.definitionId !== 'breadboard' &&
              c.definitionId !== 'esp32' &&
              Math.hypot(c.transform.position.x - s.x, c.transform.position.z - s.z) < 0.85,
          ),
      ) ?? { x: -2.0 + ((seq * 1.4) % 7), y: 0, z: 3.4 }

    const bb = state.components.find((c) => c.id === 'bb-1')
    const snappedPos = snapPositionToBreadboard(definitionId, slot.x, slot.z, 0, bb)

    const ledCount = state.components.filter((c) => c.definitionId === 'led').length
    const mergedProps =
      definitionId === 'led'
        ? { color: '#e8392e', ledIndex: ledCount % 2, ...properties }
        : { ...properties }

    const nextComp: ComponentInstance = {
      id,
      definitionId,
      transform: {
        position: snappedPos,
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
      properties: mergedProps,
    }

    const components = [...state.components, nextComp]
    set({
      history: pushHistory(state),
      components,
      partSeq: seq + 1,
      electricalCheck: checkElectricalRules(components, state.wires, variant),
    })
    return id
  },

  removeComponent: (id, variant = 'esp32-wroom-32') => {
    if (id === 'esp32-1') return
    const state = get()
    const components = state.components.filter((c) => c.id !== id)
    const wires = state.wires.filter((w) => w.fromComponentId !== id && w.toComponentId !== id)
    set({
      history: pushHistory(state),
      components,
      wires,
      pendingPin: state.pendingPin?.componentId === id ? null : state.pendingPin,
      electricalCheck: checkElectricalRules(components, wires, variant),
    })
  },

  moveComponent: (id, dx, dz) => {
    const state = get()
    const target = state.components.find((c) => c.id === id)
    if (!target) return
    set({ history: pushHistory(state) })
    get().setComponentPosition(id, target.transform.position.x + dx, target.transform.position.z + dz)
  },

  rotateComponent: (id) => {
    if (id === 'esp32-1' || id === 'bb-1') return
    set((state) => {
      const bb = state.components.find((c) => c.id === 'bb-1')
      const nextComponents = state.components.map((c) => {
        if (c.id !== id) return c
        const nextRotY = c.transform.rotation.y + Math.PI / 2
        const snapped = snapPositionToBreadboard(
          c.definitionId,
          c.transform.position.x,
          c.transform.position.z,
          nextRotY,
          bb,
        )
        const keepElevated =
          c.transform.position.y > 0.02 && Math.abs(c.transform.position.y - BB_Y) > 0.03
        const nextPos = keepElevated ? { ...snapped, y: c.transform.position.y } : snapped
        return {
          ...c,
          transform: {
            ...c.transform,
            position: nextPos,
            rotation: {
              ...c.transform.rotation,
              y: nextRotY,
            },
          },
        }
      })
      return {
        components: nextComponents,
        electricalCheck: checkElectricalRules(nextComponents, state.wires),
      }
    })
  },

  addWire: (fromComponentId, fromPinId, toComponentId, toPinId, color, variant = 'esp32-wroom-32') => {
    const state = get()
    const seq = state.wireSeq
    const newWire: SceneWireSpec = {
      id: `user-w-${seq}`,
      fromComponentId,
      fromPinId,
      toComponentId,
      toPinId,
      color,
      lift: 1.05 + (seq % 4) * 0.25,
    }
    const wires = [...state.wires, newWire]
    set({
      history: pushHistory(state),
      wires,
      wireSeq: seq + 1,
      electricalCheck: checkElectricalRules(state.components, wires, variant),
    })
  },

  removeWire: (wireId, variant = 'esp32-wroom-32') => {
    const state = get()
    const wires = state.wires.filter((w) => w.id !== wireId)
    set({
      history: pushHistory(state),
      wires,
      electricalCheck: checkElectricalRules(state.components, wires, variant),
    })
  },

  clearWires: (variant = 'esp32-wroom-32') => {
    const state = get()
    set({
      history: pushHistory(state),
      wires: [],
      pendingPin: null,
      electricalCheck: checkElectricalRules(state.components, [], variant),
    })
  },

  undo: (variant = 'esp32-wroom-32') => {
    const state = get()
    if (state.history.length === 0) return
    const prev = state.history[state.history.length - 1]
    set({
      components: prev.components,
      wires: prev.wires,
      history: state.history.slice(0, -1),
      pendingPin: null,
      electricalCheck: checkElectricalRules(prev.components, prev.wires, variant),
    })
  },

  recheck: (variant) => {
    const state = get()
    set({
      electricalCheck: checkElectricalRules(state.components, state.wires, variant),
    })
  },

  setWireClickMode: (on) =>
    set({
      wireClickMode: on,
      labToolMode: on ? 'wire' : 'move',
      pendingPin: null,
    }),

  setSelectedWireColor: (hex) => set({ selectedWireColor: hex }),

  clickPinIn3D: (componentId, pinId, label, variant = 'esp32-wroom-32') => {
    const state = get()
    if (!state.pendingPin) {
      const smartColor = suggestWireColor(pinId, state.selectedWireColor)
      set({
        pendingPin: { componentId, pinId, label },
        selectedWireColor: smartColor,
      })
      return
    }
    if (state.pendingPin.componentId === componentId && state.pendingPin.pinId === pinId) {
      set({ pendingPin: null })
      return
    }
    const { componentId: fromComp, pinId: fromPin } = state.pendingPin
    const finalColor = suggestWireColor(
      pinId,
      suggestWireColor(fromPin, state.selectedWireColor),
    )
    get().addWire(fromComp, fromPin, componentId, pinId, finalColor, variant)
    set({ pendingPin: null })
  },

  cancelPendingPin: () => set({ pendingPin: null }),

  setGpioMode: (pin, mode) =>
    set((s) => ({
      gpioModes: { ...s.gpioModes, [pin]: mode },
      useCustomSketch: false,
    })),

  setGpioPwm: (pin, duty) =>
    set((s) => ({
      gpioModes: { ...s.gpioModes, [pin]: 'PWM' },
      gpioPwm: { ...s.gpioPwm, [pin]: Math.max(0, Math.min(100, duty)) },
      useCustomSketch: false,
    })),

  setCustomSketch: (code) =>
    set({
      customSketch: code,
      useCustomSketch: true,
      parsedCustomSketch: parseSandboxSketch(code),
    }),

  setUseCustomSketch: (useCustom) =>
    set((s) => ({
      useCustomSketch: useCustom && s.customSketch !== null,
      parsedCustomSketch:
        useCustom && s.customSketch !== null
          ? (s.parsedCustomSketch ?? parseSandboxSketch(s.customSketch))
          : s.parsedCustomSketch,
    })),

  resetCustomSketch: () =>
    set({
      customSketch: null,
      useCustomSketch: false,
      parsedCustomSketch: null,
    }),

  saveCurrentCircuit: (rawName) => {
    const state = get()
    const name = rawName.trim() || `My Circuit ${state.savedCircuits.length + 1}`
    const item: SavedSandboxCircuit = {
      id: `save-${Date.now()}`,
      name,
      savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      components: cloneComponents(state.components),
      wires: cloneWires(state.wires),
      gpioModes: { ...state.gpioModes },
      gpioPwm: { ...state.gpioPwm },
      customSketch: state.useCustomSketch ? state.customSketch : null,
    }
    const next = [item, ...state.savedCircuits].slice(0, 12)
    writeSavedCircuits(next)
    set({ savedCircuits: next })
  },

  loadSavedCircuit: (id, variant = 'esp32-wroom-32') => {
    const state = get()
    const target = state.savedCircuits.find((c) => c.id === id)
    if (!target) return
    const components = cloneComponents(target.components)
    const wires = cloneWires(target.wires)
    const restoredSketch = typeof target.customSketch === 'string' ? target.customSketch : null
    set({
      sandboxMode: true,
      labPanelOpen: true,
      history: pushHistory(state),
      components,
      wires,
      gpioModes: { ...target.gpioModes },
      gpioPwm: { ...target.gpioPwm },
      customSketch: restoredSketch,
      useCustomSketch: restoredSketch !== null,
      parsedCustomSketch: restoredSketch !== null ? parseSandboxSketch(restoredSketch) : null,
      partSeq: components.length + 1,
      wireSeq: wires.length + 1,
      pendingPin: null,
      electricalCheck: checkElectricalRules(components, wires, variant),
    })
  },

  deleteSavedCircuit: (id) => {
    const next = get().savedCircuits.filter((c) => c.id !== id)
    writeSavedCircuits(next)
    set({ savedCircuits: next })
  },
}))

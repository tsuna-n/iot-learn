/**
 * Free IoT Wiring & Sandbox Lab Store (Zustand)
 * Lets users build arbitrary ESP32 IoT circuits (add/remove any component, wire any pins)
 * and runs real-time Electrical Rules Checking (ERC) on every change.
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

const BB_Y = 0.46

function makeBaseBench(): ComponentInstance[] {
  return [
    {
      id: 'esp32-1',
      definitionId: 'esp32',
      transform: { position: { x: -4.2, y: 0, z: 0.4 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
      properties: {},
    },
    {
      id: 'bb-1',
      definitionId: 'breadboard',
      transform: { position: { x: 2.2, y: 0, z: 0.2 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
      properties: {},
    },
  ]
}

// Neat grid of auto-placement slots on/around the breadboard so added parts never overlap
const BENCH_SLOTS: Array<{ x: number; y: number; z: number }> = [
  { x: 0.4, y: BB_Y, z: -0.35 },
  { x: 2.2, y: BB_Y, z: -0.35 },
  { x: 4.0, y: BB_Y, z: -0.35 },
  { x: 0.4, y: BB_Y, z: 0.95 },
  { x: 2.2, y: BB_Y, z: 0.95 },
  { x: 4.0, y: BB_Y, z: 0.95 },
  { x: -1.2, y: 0, z: -2.6 },
  { x: 1.4, y: 0, z: -2.8 },
  { x: 4.0, y: 0, z: -2.8 },
  { x: -1.2, y: 0, z: 3.1 },
  { x: 1.6, y: 0, z: 3.2 },
  { x: 4.2, y: 0, z: 3.2 },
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
])

interface SandboxState {
  sandboxMode: boolean
  components: ComponentInstance[]
  wires: SceneWireSpec[]
  electricalCheck: ElectricalCheckResult
  partSeq: number
  wireSeq: number

  enterBlankBench: (variant?: Esp32Variant) => void
  cloneFromLesson: (lessonId: string, variant?: Esp32Variant) => void
  exitSandbox: () => void
  addComponent: (definitionId: string, properties?: Record<string, unknown>, variant?: Esp32Variant) => string
  removeComponent: (id: string, variant?: Esp32Variant) => void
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
  recheck: (variant: Esp32Variant) => void
}

const emptyCheck: ElectricalCheckResult = {
  safeToPower: true,
  errorCount: 0,
  warningCount: 0,
  faults: [],
  faultyWireIds: [],
}

export const useSandboxStore = create<SandboxState>((set, get) => ({
  sandboxMode: false,
  components: makeBaseBench(),
  wires: [],
  electricalCheck: emptyCheck,
  partSeq: 1,
  wireSeq: 1,

  enterBlankBench: (variant = 'esp32-wroom-32') => {
    const components = makeBaseBench()
    const wires: SceneWireSpec[] = []
    set({
      sandboxMode: true,
      components,
      wires,
      electricalCheck: checkElectricalRules(components, wires, variant),
      partSeq: 1,
      wireSeq: 1,
    })
  },

  cloneFromLesson: (lessonId, variant = 'esp32-wroom-32') => {
    const scene = getLessonScene(lessonId)
    const components: ComponentInstance[] = scene.components.map((c) => ({
      ...c,
      transform: {
        position: { ...c.transform.position },
        rotation: { ...c.transform.rotation },
        scale: { ...c.transform.scale },
      },
      properties: { ...c.properties },
    }))
    // Ensure a breadboard exists if cloning Lesson 1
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
    const wires = scene.wires.map((w) => ({ ...w }))
    set({
      sandboxMode: true,
      components,
      wires,
      electricalCheck: checkElectricalRules(components, wires, variant),
      partSeq: components.length + 1,
      wireSeq: wires.length + 1,
    })
  },

  exitSandbox: () => {
    set({ sandboxMode: false })
  },

  addComponent: (definitionId, properties = {}, variant = 'esp32-wroom-32') => {
    const state = get()
    const seq = state.partSeq
    const id = `${definitionId}-${seq}`

    // Pick an unoccupied slot (prefer off-breadboard slots for bulky motors/modules)
    const startIdx = LARGE_OFF_BREADBOARD.has(definitionId) ? 6 : 0
    const orderedSlots = [...BENCH_SLOTS.slice(startIdx), ...BENCH_SLOTS.slice(0, startIdx)]
    const slot =
      orderedSlots.find(
        (s) =>
          !state.components.some(
            (c) =>
              c.definitionId !== 'breadboard' &&
              c.definitionId !== 'esp32' &&
              Math.hypot(c.transform.position.x - s.x, c.transform.position.z - s.z) < 0.9,
          ),
      ) ?? { x: -2.0 + ((seq * 1.4) % 7), y: 0, z: 3.4 }

    const ledCount = state.components.filter((c) => c.definitionId === 'led').length
    const mergedProps =
      definitionId === 'led'
        ? { color: '#ef4444', ledIndex: ledCount % 2, ...properties }
        : { ...properties }

    const nextComp: ComponentInstance = {
      id,
      definitionId,
      transform: {
        position: { ...slot },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
      properties: mergedProps,
    }

    const components = [...state.components, nextComp]
    set({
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
      components,
      wires,
      electricalCheck: checkElectricalRules(components, wires, variant),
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
      wires,
      wireSeq: seq + 1,
      electricalCheck: checkElectricalRules(state.components, wires, variant),
    })
  },

  removeWire: (wireId, variant = 'esp32-wroom-32') => {
    const state = get()
    const wires = state.wires.filter((w) => w.id !== wireId)
    set({
      wires,
      electricalCheck: checkElectricalRules(state.components, wires, variant),
    })
  },

  clearWires: (variant = 'esp32-wroom-32') => {
    const state = get()
    set({
      wires: [],
      electricalCheck: checkElectricalRules(state.components, [], variant),
    })
  },

  recheck: (variant) => {
    const state = get()
    set({
      electricalCheck: checkElectricalRules(state.components, state.wires, variant),
    })
  },
}))

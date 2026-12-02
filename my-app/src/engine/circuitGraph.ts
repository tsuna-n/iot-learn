/**
 * Circuit Graph & Connection Validator
 * Resolves 3D world-space terminal coordinates and validates ESP32 GPIO capabilities.
 */

import { componentRegistry, getBreadboardHoleLocal, parseBreadboardPinId } from './componentRegistry.ts'
import {
  type Esp32Variant,
  type PinCapability,
  type PinValidationResult,
  validateGpioUsage,
} from './esp32Pinout.ts'
import type { ComponentInstance, Vector3 } from './types.ts'

export type WireRenderStyle = 'dupont' | 'bridge' | 'cable'

export interface SceneWireSpec {
  id: string
  fromComponentId: string
  fromPinId: string
  toComponentId: string
  toPinId: string
  color: string
  lift?: number
  label?: string
  style?: WireRenderStyle
}

export interface PinoutEntry {
  pin: string
  dotColor: string
  connectsTo: string
  whatItDoes: string
  capability?: PinCapability
  componentId?: string
}

export interface ResolvedWire {
  id: string
  from: Vector3
  to: Vector3
  color: string
  lift: number
  label?: string
  style: WireRenderStyle
  fromComponentId: string
  toComponentId: string
}

export interface CircuitValidationReport {
  valid: boolean
  variant: Esp32Variant
  wireErrors: string[]
  pinChecks: Array<PinValidationResult & { pin: string }>
}

/**
 * Transform a component-local terminal coordinate into world coordinates (supports Y rotation + translation).
 */
export function resolveTerminalWorldPosition(
  instance: ComponentInstance,
  pinId: string,
): Vector3 | null {
  const def = componentRegistry.get(instance.definitionId)
  if (!def) return null
  let pinPos = def.pins.find((p) => p.id === pinId)?.position
  if (!pinPos && instance.definitionId === 'breadboard') {
    const parsed = parseBreadboardPinId(pinId)
    if (parsed) {
      pinPos = getBreadboardHoleLocal(parsed.col, parsed.row)
    }
  }
  if (!pinPos) return null

  const ry = instance.transform.rotation.y
  const cos = Math.cos(ry)
  const sin = Math.sin(ry)
  const sx = instance.transform.scale.x
  const sy = instance.transform.scale.y
  const sz = instance.transform.scale.z

  const lx = pinPos.x * sx
  const ly = pinPos.y * sy
  const lz = pinPos.z * sz

  return {
    x: instance.transform.position.x + lx * cos + lz * sin,
    y: instance.transform.position.y + ly,
    z: instance.transform.position.z - lx * sin + lz * cos,
  }
}

/**
 * Resolve all wires in a lesson scene into world-space 3D endpoints.
 */
export function resolveSceneWires(
  components: ComponentInstance[],
  wires: SceneWireSpec[],
): { resolved: ResolvedWire[]; missing: string[] } {
  const byId = new Map(components.map((c) => [c.id, c]))
  const resolved: ResolvedWire[] = []
  const missing: string[] = []

  for (const w of wires) {
    const fromComp = byId.get(w.fromComponentId)
    const toComp = byId.get(w.toComponentId)
    if (!fromComp || !toComp) {
      missing.push(`Wire ${w.id}: missing component (${w.fromComponentId} -> ${w.toComponentId})`)
      continue
    }
    const from = resolveTerminalWorldPosition(fromComp, w.fromPinId)
    const to = resolveTerminalWorldPosition(toComp, w.toPinId)
    if (!from || !to) {
      missing.push(`Wire ${w.id}: invalid pin (${w.fromComponentId}.${w.fromPinId} -> ${w.toComponentId}.${w.toPinId})`)
      continue
    }
    resolved.push({
      id: w.id,
      from,
      to,
      color: w.color,
      lift: w.lift ?? 1.15,
      label: w.label,
      style: w.style ?? 'dupont',
      fromComponentId: w.fromComponentId,
      toComponentId: w.toComponentId,
    })
  }

  return { resolved, missing }
}

/**
 * Validate a lesson's circuit connections and GPIO capabilities against an ESP32 board variant.
 */
export function validateCircuit(
  components: ComponentInstance[],
  wires: SceneWireSpec[],
  pinout: PinoutEntry[],
  variant: Esp32Variant,
  wifiActive = false,
): CircuitValidationReport {
  const { missing } = resolveSceneWires(components, wires)
  const pinChecks: Array<PinValidationResult & { pin: string }> = []

  for (const row of pinout) {
    if (!row.capability) continue
    // Extract individual GPIO identifiers (e.g. "GPIO 18" or "GPIO 4 / 13 / 14 / 32")
    const matches = row.pin.match(/\b(?:3V3|VIN|GND|EN|\d+)\b/gi) ?? [row.pin]
    for (const token of matches) {
      const upper = token.toUpperCase()
      const cap = upper === 'GND' ? 'ground' : upper === '3V3' || upper === 'VIN' ? 'power' : row.capability
      const check = validateGpioUsage(variant, token, cap, wifiActive)
      pinChecks.push({ ...check, pin: token })
    }
  }

  const hasErrors = missing.length > 0 || pinChecks.some((c) => !c.valid && c.severity === 'error')
  return {
    valid: !hasErrors,
    variant,
    wireErrors: missing,
    pinChecks,
  }
}

/**
 * Learn ESP32 — Browser Agent CLI Bridge Runtime Executor
 *
 * Pure TypeScript command dispatcher (zero React/DOM dependencies — directly unit-testable).
 * Executes compact, high-efficiency structured commands from CLI / MCP agents against
 * `useSandboxStore` and `useSimulatorStore`, returning token-efficient JSON + self-correcting hints.
 */

import { lessons } from '../lessons.js'
import { LAB_CATALOG, type LabHardwareItem } from '../components/ui/labCatalog.ts'
import { componentRegistry } from './componentRegistry.ts'
import { ESP32_VARIANTS, type Esp32Variant } from './esp32Pinout.ts'
import {
  SANDBOX_TEMPLATES,
  type SandboxGpioMode,
  type SandboxTemplate,
  evaluateSandboxCircuit,
  generateSandboxSketch,
} from './sandboxRuntime.ts'
import type { ComponentInstance } from './types.ts'
import { useSandboxStore } from '../store/useSandboxStore.ts'
import { useSimulatorStore } from '../store/useSimulatorStore.ts'

export interface AgentCommandResult {
  ok: boolean
  data?: unknown
  error?: string
}

const PART_ALIASES: Record<string, string> = {
  r: 'resistor',
  res: 'resistor',
  btn: 'button',
  sw: 'slide-switch',
  switch: 'slide-switch',
  pot: 'potentiometer',
  cap: 'capacitor-100uf',
  cap100u: 'capacitor-100uf',
  cap100n: 'capacitor-100nf',
  mpu: 'mpu6050-module',
  mpu6050: 'mpu6050-module',
  as5600: 'as5600-module',
  fsr: 'fsr-sensor',
  fsr402: 'fsr-sensor',
  mosfet: 'ao3400-mosfet',
  ao3400: 'ao3400-mosfet',
  vibe: 'coin-vibe-motor',
  battery: 'battery-18650',
  '18650': 'battery-18650',
  tp4056: 'tp4056-module',
  buck: 'buck-boost-3v3',
  esp32c3: 'esp32-c3-super-mini',
  c3: 'esp32-c3-super-mini',
  ultra: 'ultrasonic',
  hcsr04: 'ultrasonic',
  ir: 'ir-sensor',
  rgb: 'rgb-led',
  motor: 'dc-motor',
  pump: 'water-pump',
  solar: 'solar-panel',
  reed: 'reed-switch',
  lipo: 'lipo-battery-3v7',
  vbat: 'vbat-divider-module',
  divider: 'vbat-divider-module',
  estop: 'emergency-release-switch',
  emergency: 'emergency-release-switch',
  hall: 'hall-detent-sensor',
  detent: 'hall-detent-sensor',
  i2chub: 'i2c-hub-4ch',
  hub: 'i2c-hub-4ch',
}

const SIGNAL_COLORS = ['#ea7a28', '#389861', '#2d70c4', '#8b5cf6', '#e0ab24', '#ec4899']
const VALID_GPIO_MODES = new Set<SandboxGpioMode>(['LOW', 'HIGH', 'BLINK', 'PWM'])
const VALID_VARIANTS = new Set<Esp32Variant>(Object.keys(ESP32_VARIANTS) as Esp32Variant[])
const HEX_COLOR_RE = /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {}
}

function asStr(v: unknown): string {
  return typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : ''
}

function asNum(v: unknown): number | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return undefined
}

function resolvePartSpec(rawKeyOrType: string): {
  definitionId: string
  defaultProps: Record<string, unknown>
  catalogItem?: LabHardwareItem
} | null {
  const q = rawKeyOrType.trim().toLowerCase()
  if (!q) return null

  const byCatalogKey = LAB_CATALOG.find((item) => item.key.toLowerCase() === q)
  if (byCatalogKey) {
    return {
      definitionId: byCatalogKey.definitionId,
      defaultProps: { ...(byCatalogKey.props ?? {}) },
      catalogItem: byCatalogKey,
    }
  }

  const aliased = PART_ALIASES[q] ?? q
  const byDef = componentRegistry.get(aliased)
  if (byDef) {
    const matchingCatalog = LAB_CATALOG.find((item) => item.definitionId === aliased)
    return {
      definitionId: aliased,
      defaultProps: { ...(matchingCatalog?.props ?? {}) },
      catalogItem: matchingCatalog,
    }
  }

  return null
}

function suggestParts(raw: string): string[] {
  const q = raw.trim().toLowerCase()
  const matches = LAB_CATALOG.filter(
    (item) =>
      item.key.toLowerCase().includes(q) ||
      item.definitionId.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.model.toLowerCase().includes(q),
  )
  return (matches.length > 0 ? matches : LAB_CATALOG).slice(0, 8).map((m) => `${m.key} (${m.definitionId})`)
}

function getValidPinsForComponent(
  definitionId: string,
  boardVariant: Esp32Variant,
): Array<{ id: string; label: string; direction: string }> {
  if (definitionId === 'esp32') {
    return ESP32_VARIANTS[boardVariant].pins.map((p) => ({
      id: p.id,
      label: p.label,
      direction: p.capabilities.includes('ground')
        ? 'ground'
        : p.capabilities.includes('power')
          ? 'power'
          : p.inputOnly
            ? 'input'
            : 'bidirectional',
    }))
  }
  const def = componentRegistry.get(definitionId)
  if (!def) return []
  return def.pins.map((p) => ({ id: p.id, label: p.label, direction: p.direction }))
}

function resolvePinId(
  definitionId: string,
  rawPin: string,
  boardVariant: Esp32Variant,
): { ok: true; pinId: string } | { ok: false; error: string; validPins: string[] } {
  const cleaned = rawPin.trim()
  if (definitionId === 'breadboard') {
    const bbDef = componentRegistry.get('breadboard')
    const hit = bbDef?.pins.find((p) => p.id.toLowerCase() === cleaned.toLowerCase())
    if (hit) return { ok: true, pinId: hit.id }
    return {
      ok: false,
      error: `Invalid breadboard hole "${rawPin}". Use format like "top_pos1".."top_pos23", "top_neg1".."top_neg23", "bot_pos1".."bot_pos23", "bot_neg1".."bot_neg23", or terminal rows "a1".."j23".`,
      validPins: ['top_pos1', 'top_neg1', 'a1..e23', 'f1..j23', 'bot_neg1', 'bot_pos1'],
    }
  }

  const pins = getValidPinsForComponent(definitionId, boardVariant)
  const lower = cleaned.toLowerCase()

  // Exact match
  const exact = pins.find((p) => p.id === cleaned)
  if (exact) return { ok: true, pinId: exact.id }

  // Case-insensitive ID match
  const ci = pins.find((p) => p.id.toLowerCase() === lower)
  if (ci) return { ok: true, pinId: ci.id }

  // ESP32 friendly pin shortcuts (GPIO18 -> 18, GND -> GND_L, 3.3V -> 3V3, 5V -> VIN)
  if (definitionId === 'esp32') {
    const strippedGpio = lower.replace(/^gpio/, '').replace(/^io/, '')
    const byNum = pins.find((p) => p.id.toLowerCase() === strippedGpio)
    if (byNum) return { ok: true, pinId: byNum.id }
    if (lower === 'gnd' || lower === 'ground' || lower.startsWith('gnd_') || /^gnd\d+$/.test(lower)) {
      const gnd = pins.find((p) => p.id === 'GND_L' || p.id.startsWith('GND'))
      if (gnd) return { ok: true, pinId: gnd.id }
    }
    if (lower === '3.3v' || lower === 'vcc') {
      const v3 = pins.find((p) => p.id === '3V3')
      if (v3) return { ok: true, pinId: v3.id }
    }
    if (lower === '5v') {
      const v5 = pins.find((p) => p.id === 'VIN' || p.id === '5V')
      if (v5) return { ok: true, pinId: v5.id }
    }
  }

  // Friendly component pin aliases (+ -> anode, - -> cathode, 3v3 -> vcc)
  if (lower === '+' || lower === 'pos' || lower === 'plus') {
    const hit = pins.find((p) => p.id === 'anode' || p.id === 'pos' || p.id === 'vcc')
    if (hit) return { ok: true, pinId: hit.id }
  }
  if (lower === '-' || lower === 'neg' || lower === 'minus') {
    const hit = pins.find((p) => p.id === 'cathode' || p.id === 'neg' || p.id === 'gnd')
    if (hit) return { ok: true, pinId: hit.id }
  }
  if (lower === '3v3' || lower === '3.3v' || lower === 'power') {
    const hit = pins.find((p) => p.id.toLowerCase() === 'vcc' || p.id.toLowerCase() === '3v3')
    if (hit) return { ok: true, pinId: hit.id }
  }

  // Label match
  const byLabel = pins.find((p) => p.label.toLowerCase() === lower)
  if (byLabel) return { ok: true, pinId: byLabel.id }

  return {
    ok: false,
    error: `Unknown pin "${rawPin}" on ${definitionId}. Valid pins: ${pins.map((p) => p.id).join(', ')}`,
    validPins: pins.map((p) => p.id),
  }
}

function parseEndpoint(
  endpoint: string,
  components: ComponentInstance[],
  refMap: Record<string, string>,
  boardVariant: Esp32Variant,
):
  | { ok: true; componentId: string; pinId: string }
  | { ok: false; error: string; validPins?: string[]; availableComponents?: string[] } {
  const s = endpoint.trim()
  const sepIdx = s.includes(':') ? s.indexOf(':') : s.indexOf('.')
  if (sepIdx <= 0 || sepIdx === s.length - 1) {
    return {
      ok: false,
      error: `Invalid endpoint "${endpoint}". Use "componentId:pinId" (e.g. "esp32-1:18" or "led-1:anode").`,
    }
  }
  const rawComp = s.slice(0, sepIdx).trim()
  const rawPin = s.slice(sepIdx + 1).trim()

  const resolvedCompId =
    refMap[rawComp] ??
    (rawComp.toLowerCase() === 'esp32'
      ? 'esp32-1'
      : rawComp.toLowerCase() === 'bb' || rawComp.toLowerCase() === 'breadboard'
        ? 'bb-1'
        : rawComp)

  const comp = components.find((c) => c.id === resolvedCompId)
  if (!comp) {
    return {
      ok: false,
      error: `Component "${rawComp}" not found on bench. Active components: ${components.map((c) => c.id).join(', ')}`,
      availableComponents: components.map((c) => c.id),
    }
  }

  const pinRes = resolvePinId(comp.definitionId, rawPin, boardVariant)
  if (!pinRes.ok) {
    return { ok: false, error: pinRes.error, validPins: pinRes.validPins }
  }
  return { ok: true, componentId: comp.id, pinId: pinRes.pinId }
}

function autoWireColor(fromPin: string, toPin: string, idx: number, explicit?: string): string {
  if (explicit && HEX_COLOR_RE.test(explicit.trim())) return explicit.trim()
  const pair = `${fromPin} ${toPin}`.toLowerCase()
  if (/\b(gnd|gnd_l|gnd_r|top_neg|bot_neg|cathode|neg)\b/.test(pair)) return '#1f2630'
  if (/\b(3v3|vin|5v|vcc|top_pos|bot_pos|b\+|out\+)\b/.test(pair)) return '#dc4a38'
  if (/\bsda\b/.test(pair)) return '#2d70c4'
  if (/\bscl\b/.test(pair)) return '#e0ab24'
  return SIGNAL_COLORS[idx % SIGNAL_COLORS.length]
}

function ensureSandboxActive(boardVariant?: Esp32Variant) {
  const sb = useSandboxStore.getState()
  const sim = useSimulatorStore.getState()
  if (boardVariant && VALID_VARIANTS.has(boardVariant) && sim.boardVariant !== boardVariant) {
    sim.setBoardVariant(boardVariant)
  }
  const activeVariant = useSimulatorStore.getState().boardVariant
  if (!sb.sandboxMode) {
    sb.enterBlankBench(activeVariant, 'wire')
  }
  return activeVariant
}

function buildCompactLabState(includeSketch = false) {
  const sb = useSandboxStore.getState()
  const sim = useSimulatorStore.getState()
  const liveEval = evaluateSandboxCircuit(
    sb.components,
    sb.wires,
    sb.gpioModes,
    sb.gpioPwm,
    sim.elapsed,
    sb.electricalCheck.safeToPower,
    sim.running,
  )

  const activeComponents = Object.entries(liveEval.componentStates)
    .filter(([, st]) => st.energized)
    .map(([id, st]) => ({
      id,
      intensity: Number(st.intensity.toFixed(2)),
      drivenByPin: st.drivenByPin,
      ...(st.angle !== undefined ? { angle: st.angle } : {}),
      ...(st.frequency !== undefined ? { frequency: st.frequency } : {}),
    }))

  return {
    mode: sb.sandboxMode ? 'lab' : 'lesson',
    sandboxMode: sb.sandboxMode,
    activeLessonId: sim.activeLessonId,
    boardVariant: sim.boardVariant,
    running: sim.running,
    components: sb.components.map((c) => ({
      id: c.id,
      type: c.definitionId,
      pos: {
        x: Number(c.transform.position.x.toFixed(2)),
        y: Number(c.transform.position.y.toFixed(2)),
        z: Number(c.transform.position.z.toFixed(2)),
      },
      rotDeg: Math.round((c.transform.rotation.y * 180) / Math.PI),
      ...(Object.keys(c.properties).length > 0 ? { props: c.properties } : {}),
    })),
    wires: sb.wires.map((w) => ({
      id: w.id,
      from: `${w.fromComponentId}:${w.fromPinId}`,
      to: `${w.toComponentId}:${w.toPinId}`,
      color: w.color,
    })),
    gpioModes: sb.gpioModes,
    gpioPwm: sb.gpioPwm,
    erc: {
      safeToPower: sb.electricalCheck.safeToPower,
      errorCount: sb.electricalCheck.errorCount,
      warningCount: sb.electricalCheck.warningCount,
      faults: sb.electricalCheck.faults.map((f) => ({
        severity: f.severity,
        code: f.code,
        title: f.title,
        message: f.message,
      })),
    },
    liveEval: {
      anyActive: liveEval.anyActive,
      onboardLed: liveEval.onboardLed,
      statusSummary: liveEval.statusSummary,
      connectedGpios: liveEval.connectedGpios,
      activeComponents,
    },
    ...(includeSketch ? { sketch: generateSandboxSketch(liveEval.connectedGpios, sb.components, sb.wires) } : {}),
  }
}

export function executeAgentCommand(
  action: string,
  rawParams: Record<string, unknown> = {},
): AgentCommandResult {
  const params = asRecord(rawParams)
  const sim = useSimulatorStore.getState()
  const sb = useSandboxStore.getState()

  switch (action) {
    case 'ping': {
      return {
        ok: true,
        data: {
          pong: true,
          mode: sb.sandboxMode ? 'lab' : 'lesson',
          activeLessonId: sim.activeLessonId,
          boardVariant: sim.boardVariant,
          running: sim.running,
          componentCount: sb.components.length,
          wireCount: sb.wires.length,
          safeToPower: sb.electricalCheck.safeToPower,
        },
      }
    }

    case 'lab_catalog': {
      const category = asStr(params.category).toLowerCase()
      const query = asStr(params.query).toLowerCase()
      const includePins = params.includePins !== false
      const items = LAB_CATALOG.filter((item) => {
        if (category && category !== 'all' && item.category !== category) return false
        if (!query) return true
        return (
          item.key.toLowerCase().includes(query) ||
          item.definitionId.toLowerCase().includes(query) ||
          item.name.toLowerCase().includes(query) ||
          item.model.toLowerCase().includes(query) ||
          item.spec.toLowerCase().includes(query)
        )
      }).map((item) => ({
        key: item.key,
        type: item.definitionId,
        name: item.name,
        model: item.model,
        category: item.category,
        spec: item.spec,
        ...(item.props ? { defaultProps: item.props } : {}),
        ...(includePins
          ? {
              pins: getValidPinsForComponent(item.definitionId, sim.boardVariant).map((p) => p.id),
            }
          : {}),
      }))
      return {
        ok: true,
        data: {
          total: items.length,
          boardVariant: sim.boardVariant,
          templates: SANDBOX_TEMPLATES.map((t) => ({ id: t.id, name: t.name, badge: t.badge })),
          items,
        },
      }
    }

    case 'lab_pins': {
      const target = asStr(params.target || params.id || params.type)
      if (!target) {
        return {
          ok: false,
          error: 'Missing "target" (pass component ID like "esp32-1", catalog key like "led-red", type like "mpu6050-module", or "breadboard").',
        }
      }
      const instance = sb.components.find((c) => c.id === target)
      let definitionId = instance?.definitionId ?? ''
      if (!definitionId) {
        const lower = target.toLowerCase()
        if (lower === 'esp32' || lower === 'esp32-1') definitionId = 'esp32'
        else if (lower === 'bb' || lower === 'bb-1' || lower === 'breadboard') definitionId = 'breadboard'
        else {
          const resolved = resolvePartSpec(target)
          if (resolved) definitionId = resolved.definitionId
        }
      }
      if (!definitionId) {
        return {
          ok: false,
          error: `Unknown component or catalog key "${target}". Suggestions: ${suggestParts(target).join(', ')}`,
        }
      }
      if (definitionId === 'breadboard') {
        return {
          ok: true,
          data: {
            target,
            definitionId: 'breadboard',
            totalHoles: 310,
            format: {
              powerRails: ['top_pos1..23', 'top_neg1..23', 'bot_neg1..23', 'bot_pos1..23 (gap cols: 6, 12, 18)'],
              terminalStrips: ['a1..e23 (front half)', 'f1..j23 (back half)'],
            },
          },
        }
      }
      const pins = getValidPinsForComponent(definitionId, sim.boardVariant)
      return {
        ok: true,
        data: {
          target,
          definitionId,
          boardVariant: sim.boardVariant,
          pins,
        },
      }
    }

    case 'lab_state': {
      return {
        ok: true,
        data: buildCompactLabState(Boolean(params.includeSketch)),
      }
    }

    case 'lab_reset': {
      const rawVar = asStr(params.boardVariant) as Esp32Variant
      const variant = VALID_VARIANTS.has(rawVar) ? rawVar : sim.boardVariant
      if (rawVar && VALID_VARIANTS.has(rawVar)) sim.setBoardVariant(rawVar)
      sim.setRunning(false)
      sb.enterBlankBench(variant, 'wire')
      return {
        ok: true,
        data: buildCompactLabState(false),
      }
    }

    case 'lab_load_template': {
      const templateId = asStr(params.templateId || params.id) as SandboxTemplate['id']
      const found = SANDBOX_TEMPLATES.find((t) => t.id === templateId)
      if (!found) {
        return {
          ok: false,
          error: `Unknown template "${templateId}". Available templates: ${SANDBOX_TEMPLATES.map((t) => t.id).join(', ')}`,
        }
      }
      sb.loadTemplate(found.id, sim.boardVariant)
      return {
        ok: true,
        data: buildCompactLabState(Boolean(params.includeSketch)),
      }
    }

    case 'lab_add_part': {
      const rawType = asStr(params.key || params.type)
      const resolved = resolvePartSpec(rawType)
      if (!resolved) {
        return {
          ok: false,
          error: `Unknown part "${rawType}". Suggestions: ${suggestParts(rawType).join(', ')}`,
        }
      }
      const variant = ensureSandboxActive()
      const mergedProps = { ...resolved.defaultProps, ...asRecord(params.props) }
      const newId = useSandboxStore.getState().addComponent(resolved.definitionId, mergedProps, variant)

      const x = asNum(params.x)
      const y = asNum(params.y)
      const z = asNum(params.z)
      if (x !== undefined || z !== undefined) {
        const comp = useSandboxStore.getState().components.find((c) => c.id === newId)
        if (comp) {
          useSandboxStore
            .getState()
            .setComponentPosition(newId, x ?? comp.transform.position.x, z ?? comp.transform.position.z)
        }
      }
      if (y !== undefined) {
        const comp = useSandboxStore.getState().components.find((c) => c.id === newId)
        if (comp) {
          useSandboxStore.getState().nudgeComponentElevation(newId, y - comp.transform.position.y, variant)
        }
      }
      const rotDeg = asNum(params.rotDeg)
      if (rotDeg !== undefined) {
        const steps = ((Math.round(rotDeg / 90) % 4) + 4) % 4
        for (let i = 0; i < steps; i++) useSandboxStore.getState().rotateComponent(newId)
      }

      const placed = useSandboxStore.getState().components.find((c) => c.id === newId)
      return {
        ok: true,
        data: {
          id: newId,
          type: resolved.definitionId,
          pos: placed?.transform.position,
          pins: getValidPinsForComponent(resolved.definitionId, variant).map((p) => p.id),
          erc: useSandboxStore.getState().electricalCheck,
        },
      }
    }

    case 'lab_move_part': {
      const id = asStr(params.id)
      const comp = useSandboxStore.getState().components.find((c) => c.id === id)
      if (!comp) {
        return {
          ok: false,
          error: `Component "${id}" not found. Active: ${useSandboxStore.getState().components.map((c) => c.id).join(', ')}`,
        }
      }
      const x = asNum(params.x)
      const z = asNum(params.z)
      const dx = asNum(params.dx)
      const dz = asNum(params.dz)
      const y = asNum(params.y)
      const dy = asNum(params.dy)

      if (x !== undefined || z !== undefined) {
        useSandboxStore.getState().setComponentPosition(id, x ?? comp.transform.position.x, z ?? comp.transform.position.z)
      } else if (dx !== undefined || dz !== undefined) {
        useSandboxStore.getState().moveComponent(id, dx ?? 0, dz ?? 0)
      }

      if (params.rotate90 === true) {
        useSandboxStore.getState().rotateComponent(id)
      } else {
        const rotDeg = asNum(params.rotDeg)
        if (rotDeg !== undefined) {
          const steps = ((Math.round(rotDeg / 90) % 4) + 4) % 4
          for (let i = 0; i < steps; i++) useSandboxStore.getState().rotateComponent(id)
        }
      }

      if (y !== undefined) {
        const curr = useSandboxStore.getState().components.find((c) => c.id === id)
        if (curr) {
          useSandboxStore.getState().nudgeComponentElevation(id, y - curr.transform.position.y, sim.boardVariant)
        }
      } else if (dy !== undefined) {
        useSandboxStore.getState().nudgeComponentElevation(id, dy, sim.boardVariant)
      }

      const updated = useSandboxStore.getState().components.find((c) => c.id === id)
      return {
        ok: true,
        data: {
          id,
          pos: updated?.transform.position,
          rotDeg: updated ? Math.round((updated.transform.rotation.y * 180) / Math.PI) : 0,
        },
      }
    }

    case 'lab_remove_part': {
      const id = asStr(params.id)
      if (id === 'esp32-1') {
        return { ok: false, error: 'Cannot remove the main ESP32 board ("esp32-1"). Use lab_reset to clear parts.' }
      }
      const exists = useSandboxStore.getState().components.some((c) => c.id === id)
      if (!exists) {
        return {
          ok: false,
          error: `Component "${id}" not found. Active: ${useSandboxStore.getState().components.map((c) => c.id).join(', ')}`,
        }
      }
      useSandboxStore.getState().removeComponent(id, sim.boardVariant)
      return { ok: true, data: buildCompactLabState(false) }
    }

    case 'lab_wire': {
      const variant = ensureSandboxActive()
      const fromStr = asStr(params.from)
      const toStr = asStr(params.to)
      const comps = useSandboxStore.getState().components
      const fromRes = parseEndpoint(fromStr, comps, {}, variant)
      if (!fromRes.ok) return { ok: false, error: fromRes.error, data: fromRes }
      const toRes = parseEndpoint(toStr, comps, {}, variant)
      if (!toRes.ok) return { ok: false, error: toRes.error, data: toRes }

      const beforeCount = useSandboxStore.getState().wires.length
      const color = autoWireColor(fromRes.pinId, toRes.pinId, beforeCount, asStr(params.color))
      useSandboxStore
        .getState()
        .addWire(fromRes.componentId, fromRes.pinId, toRes.componentId, toRes.pinId, color, variant)

      const state = useSandboxStore.getState()
      const newest = state.wires[state.wires.length - 1]
      return {
        ok: true,
        data: {
          added: state.wires.length > beforeCount,
          wire: newest
            ? {
                id: newest.id,
                from: `${newest.fromComponentId}:${newest.fromPinId}`,
                to: `${newest.toComponentId}:${newest.toPinId}`,
                color: newest.color,
              }
            : null,
          erc: state.electricalCheck,
        },
      }
    }

    case 'lab_unwire': {
      const id = asStr(params.id)
      if (id) {
        const exists = useSandboxStore.getState().wires.some((w) => w.id === id)
        if (!exists) {
          return {
            ok: false,
            error: `Wire "${id}" not found. Active wires: ${useSandboxStore.getState().wires.map((w) => w.id).join(', ')}`,
          }
        }
        useSandboxStore.getState().removeWire(id, sim.boardVariant)
        return { ok: true, data: { removedId: id, erc: useSandboxStore.getState().electricalCheck } }
      }
      const fromStr = asStr(params.from)
      const toStr = asStr(params.to)
      if (fromStr && toStr) {
        const comps = useSandboxStore.getState().components
        const a = parseEndpoint(fromStr, comps, {}, sim.boardVariant)
        const b = parseEndpoint(toStr, comps, {}, sim.boardVariant)
        if (!a.ok) return { ok: false, error: a.error }
        if (!b.ok) return { ok: false, error: b.error }
        const match = useSandboxStore.getState().wires.find(
          (w) =>
            (w.fromComponentId === a.componentId &&
              w.fromPinId === a.pinId &&
              w.toComponentId === b.componentId &&
              w.toPinId === b.pinId) ||
            (w.fromComponentId === b.componentId &&
              w.fromPinId === b.pinId &&
              w.toComponentId === a.componentId &&
              w.toPinId === a.pinId),
        )
        if (!match) return { ok: false, error: `No wire connects ${fromStr} and ${toStr}.` }
        useSandboxStore.getState().removeWire(match.id, sim.boardVariant)
        return { ok: true, data: { removedId: match.id, erc: useSandboxStore.getState().electricalCheck } }
      }
      return { ok: false, error: 'Provide either "id" or both "from" and "to" endpoints to remove a wire.' }
    }

    case 'lab_build_circuit': {
      const rawVar = asStr(params.boardVariant) as Esp32Variant
      const variant = VALID_VARIANTS.has(rawVar) ? rawVar : sim.boardVariant
      if (rawVar && VALID_VARIANTS.has(rawVar)) {
        useSimulatorStore.getState().setBoardVariant(rawVar)
      }

      if (params.reset !== false) {
        useSimulatorStore.getState().setRunning(false)
        useSandboxStore.getState().enterBlankBench(variant, 'wire')
      } else {
        ensureSandboxActive(variant)
      }

      const refMap: Record<string, string> = { esp32: 'esp32-1', bb: 'bb-1' }
      const addedIds: string[] = []
      const partErrors: Array<{ index: number; error: string }> = []
      const wireErrors: Array<{ index: number; error: string; validPins?: string[] }> = []

      const rawParts = Array.isArray(params.parts) ? params.parts : []
      for (let i = 0; i < rawParts.length; i++) {
        const spec = asRecord(rawParts[i])
        const rawType = asStr(spec.key || spec.type)
        const resolved = resolvePartSpec(rawType)
        if (!resolved) {
          partErrors.push({
            index: i,
            error: `Unknown part "${rawType}". Suggestions: ${suggestParts(rawType).join(', ')}`,
          })
          continue
        }
        const mergedProps = { ...resolved.defaultProps, ...asRecord(spec.props) }
        const newId = useSandboxStore.getState().addComponent(resolved.definitionId, mergedProps, variant)
        addedIds.push(newId)
        const ref = asStr(spec.ref)
        if (ref) refMap[ref] = newId

        const x = asNum(spec.x)
        const y = asNum(spec.y)
        const z = asNum(spec.z)
        if (x !== undefined || z !== undefined) {
          const placed = useSandboxStore.getState().components.find((c) => c.id === newId)
          if (placed) {
            useSandboxStore
              .getState()
              .setComponentPosition(newId, x ?? placed.transform.position.x, z ?? placed.transform.position.z)
          }
        }
        if (y !== undefined) {
          const placed = useSandboxStore.getState().components.find((c) => c.id === newId)
          if (placed) {
            useSandboxStore.getState().nudgeComponentElevation(newId, y - placed.transform.position.y, variant)
          }
        }
        const rotDeg = asNum(spec.rotDeg)
        if (rotDeg !== undefined) {
          const steps = ((Math.round(rotDeg / 90) % 4) + 4) % 4
          for (let r = 0; r < steps; r++) useSandboxStore.getState().rotateComponent(newId)
        }
      }

      const rawWires = Array.isArray(params.wires) ? params.wires : []
      let wiresAdded = 0
      for (let i = 0; i < rawWires.length; i++) {
        const entry = rawWires[i]
        let fromStr: string
        let toStr: string
        let explicitColor: string
        if (Array.isArray(entry) && entry.length >= 2) {
          fromStr = asStr(entry[0])
          toStr = asStr(entry[1])
          explicitColor = asStr(entry[2])
        } else {
          const obj = asRecord(entry)
          fromStr = asStr(obj.from)
          toStr = asStr(obj.to)
          explicitColor = asStr(obj.color)
        }
        const comps = useSandboxStore.getState().components
        const fromRes = parseEndpoint(fromStr, comps, refMap, variant)
        if (!fromRes.ok) {
          wireErrors.push({ index: i, error: fromRes.error, validPins: fromRes.validPins })
          continue
        }
        const toRes = parseEndpoint(toStr, comps, refMap, variant)
        if (!toRes.ok) {
          wireErrors.push({ index: i, error: toRes.error, validPins: toRes.validPins })
          continue
        }
        const before = useSandboxStore.getState().wires.length
        const color = autoWireColor(fromRes.pinId, toRes.pinId, before, explicitColor)
        useSandboxStore
          .getState()
          .addWire(fromRes.componentId, fromRes.pinId, toRes.componentId, toRes.pinId, color, variant)
        if (useSandboxStore.getState().wires.length > before) wiresAdded += 1
      }

      const gpioMap = asRecord(params.gpio)
      const pwmMap = asRecord(params.pwm)
      for (const [rawPin, rawMode] of Object.entries(gpioMap)) {
        const pin = rawPin.replace(/^GPIO/i, '').trim()
        const mode = asStr(rawMode).toUpperCase() as SandboxGpioMode
        if (VALID_GPIO_MODES.has(mode)) {
          useSandboxStore.getState().setGpioMode(pin, mode)
        }
      }
      for (const [rawPin, rawDuty] of Object.entries(pwmMap)) {
        const pin = rawPin.replace(/^GPIO/i, '').trim()
        const duty = asNum(rawDuty)
        if (duty !== undefined) {
          useSandboxStore.getState().setGpioPwm(pin, duty)
        }
      }

      let powerBlockedByErc = false
      if (params.run === true) {
        if (useSandboxStore.getState().electricalCheck.safeToPower) {
          useSimulatorStore.getState().setRunning(true)
          useSandboxStore.getState().setActiveLabTab('run')
        } else {
          useSimulatorStore.getState().setRunning(false)
          powerBlockedByErc = true
        }
      } else if (params.run === false) {
        useSimulatorStore.getState().setRunning(false)
      }

      const snapshot = buildCompactLabState(params.includeSketch !== false)
      const hasBuildErrors = partErrors.length > 0 || wireErrors.length > 0

      return {
        ok: !hasBuildErrors,
        ...(hasBuildErrors
          ? { error: `Built with ${partErrors.length} part error(s) and ${wireErrors.length} wire error(s).` }
          : {}),
        data: {
          refs: refMap,
          addedIds,
          wiresAdded,
          partErrors,
          wireErrors,
          powerBlockedByErc,
          ...snapshot,
        },
      }
    }

    case 'lab_set_gpio': {
      const pin = asStr(params.pin).replace(/^GPIO/i, '')
      const mode = asStr(params.mode).toUpperCase() as SandboxGpioMode
      if (!pin) return { ok: false, error: 'Missing "pin" (e.g. "18").' }
      if (!VALID_GPIO_MODES.has(mode)) {
        return { ok: false, error: `Invalid mode "${params.mode}". Valid modes: LOW, HIGH, BLINK, PWM.` }
      }
      ensureSandboxActive()
      const duty = asNum(params.pwm ?? params.duty)
      if (mode === 'PWM' && duty !== undefined) {
        useSandboxStore.getState().setGpioPwm(pin, duty)
      } else {
        useSandboxStore.getState().setGpioMode(pin, mode)
      }
      if (params.autoRun !== false && useSandboxStore.getState().electricalCheck.safeToPower) {
        useSimulatorStore.getState().setRunning(true)
      }
      return { ok: true, data: buildCompactLabState(false) }
    }

    case 'lab_set_power': {
      const wantRun = Boolean(params.running)
      ensureSandboxActive()
      if (wantRun && !useSandboxStore.getState().electricalCheck.safeToPower) {
        useSimulatorStore.getState().setRunning(false)
        return {
          ok: false,
          error: 'Power blocked by ERC safety check: resolve short-circuit / overvoltage faults first.',
          data: { erc: useSandboxStore.getState().electricalCheck },
        }
      }
      useSimulatorStore.getState().setRunning(wantRun)
      if (wantRun) useSandboxStore.getState().setActiveLabTab('run')
      return { ok: true, data: buildCompactLabState(false) }
    }

    case 'lab_check_erc': {
      useSandboxStore.getState().recheck(sim.boardVariant)
      const erc = useSandboxStore.getState().electricalCheck
      return {
        ok: true,
        data: {
          safeToPower: erc.safeToPower,
          errorCount: erc.errorCount,
          warningCount: erc.warningCount,
          faultyWireIds: erc.faultyWireIds,
          faults: erc.faults,
        },
      }
    }

    case 'lab_get_sketch': {
      const liveEval = evaluateSandboxCircuit(
        sb.components,
        sb.wires,
        sb.gpioModes,
        sb.gpioPwm,
        sim.elapsed,
        sb.electricalCheck.safeToPower,
        sim.running,
      )
      return {
        ok: true,
        data: {
          connectedGpios: liveEval.connectedGpios,
          sketch: generateSandboxSketch(liveEval.connectedGpios, sb.components, sb.wires),
        },
      }
    }

    case 'lesson_list': {
      const cat = asStr(params.category).toLowerCase()
      const filtered = lessons
        .filter((l) => !cat || cat === 'all' || l.category.toLowerCase().includes(cat))
        .map((l, idx) => ({
          number: idx + 1,
          id: l.id,
          title: l.title,
          category: l.category,
          simulation: l.simulation,
        }))
      return { ok: true, data: { total: filtered.length, activeLessonId: sim.activeLessonId, lessons: filtered } }
    }

    case 'lesson_open': {
      const lessonId = asStr(params.lessonId || params.id)
      const q = lessonId.toLowerCase()
      const found = lessons.find(
        (l) =>
          l.id.toLowerCase() === q ||
          l.refId.toLowerCase() === q ||
          String(l.simulation).toLowerCase() === q,
      )
      if (!found) {
        return {
          ok: false,
          error: `Unknown lesson "${lessonId}". Valid IDs: ${lessons.map((l) => l.id).join(', ')}`,
        }
      }
      if (useSandboxStore.getState().sandboxMode) {
        useSandboxStore.getState().exitSandbox()
      }
      useSimulatorStore.getState().selectLesson(found.id)
      return {
        ok: true,
        data: {
          mode: 'lesson',
          activeLessonId: found.id,
          title: found.title,
          category: found.category,
        },
      }
    }

    case 'lesson_set_input': {
      const inp = asNum(params.input)
      if (inp !== undefined) useSimulatorStore.getState().setInput(inp)
      if (typeof params.running === 'boolean') useSimulatorStore.getState().setRunning(params.running)
      const updated = useSimulatorStore.getState()
      return {
        ok: true,
        data: {
          activeLessonId: updated.activeLessonId,
          input: updated.input,
          running: updated.running,
        },
      }
    }

    case 'camera_control': {
      const camAction = asStr(params.action || params.type) as
        | 'rotateLeft'
        | 'rotateRight'
        | 'zoomIn'
        | 'zoomOut'
        | 'reset'
        | 'focus'
      const valid = new Set(['rotateLeft', 'rotateRight', 'zoomIn', 'zoomOut', 'reset', 'focus'])
      if (!valid.has(camAction)) {
        return {
          ok: false,
          error: `Invalid camera action "${camAction}". Valid: rotateLeft, rotateRight, zoomIn, zoomOut, reset, focus.`,
        }
      }
      const target =
        Array.isArray(params.target) && params.target.length === 3
          ? ([Number(params.target[0]), Number(params.target[1]), Number(params.target[2])] as [
              number,
              number,
              number,
            ])
          : undefined
      useSimulatorStore.getState().dispatchCamera(camAction, target)
      return { ok: true, data: { action: camAction, ...(target ? { target } : {}) } }
    }

    default:
      return {
        ok: false,
        error: `Unknown Agent Bridge action "${action}". Supported: ping, lab_catalog, lab_pins, lab_state, lab_build_circuit, lab_reset, lab_load_template, lab_add_part, lab_move_part, lab_remove_part, lab_wire, lab_unwire, lab_set_gpio, lab_set_power, lab_check_erc, lab_get_sketch, lesson_list, lesson_open, lesson_set_input, camera_control.`,
      }
  }
}

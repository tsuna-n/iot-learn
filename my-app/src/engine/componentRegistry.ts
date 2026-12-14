/**
 * Reusable IoT Component Registry
 * Covers all 23+ required electronic components + interactive lesson props.
 */

import type { ComponentCategory, ComponentDefinition, ComponentInstance, PinDefinition } from './types.ts'
import { ESP32_VARIANTS, getEsp32PinLocalPosition } from './esp32Pinout.ts'

export interface RichComponentDefinition extends ComponentDefinition {
  shortLabel: string
  specs: Array<{ label: string; value: string }>
  interactive?: boolean
}

const esp32Pins: PinDefinition[] = ESP32_VARIANTS['esp32-wroom-32'].pins.map((p) => ({
  id: p.id,
  label: p.label,
  direction: p.capabilities.includes('ground')
    ? 'ground'
    : p.capabilities.includes('power')
      ? 'power'
      : p.inputOnly
        ? 'input'
        : 'bidirectional',
  position: getEsp32PinLocalPosition(p.id),
  metadata: { gpio: p.gpio, notes: p.notes, strapping: p.strapping },
}))

/**
 * Exact Lessons Breadboard Geometry (from referenceStage/stageEngine.js `Of` & `createBreadboard`):
 * - Uniform scale 0.108 mm -> scene units (1:1 identical with Lesson ESP32 DevKit!)
 * - 23 columns (1..23) along X at exact 2.54 mm pitch (0.27432 scene units)
 * - 10 terminal rows (a–e front/+Z half, f–j back/-Z half) + 4 power rails (top_pos/top_neg, bot_neg/bot_pos)
 * - Power rails have 4 groups of 5 holes separated by gap columns 6, 12, 18 (20 holes per rail = 80 rail holes)
 * - Total real physical sockets = 230 terminal holes + 80 rail holes = 310 holes
 */
const BB_MM_SCALE = 0.108
const BB_PITCH = 2.54 * BB_MM_SCALE
const BB_OFFSET_Y = 0.065
const BB_TOP_Y = Number((BB_OFFSET_Y + 8.5 * BB_MM_SCALE).toFixed(4))

export const BREADBOARD_ROW_ORDER = [
  'top_pos',
  'top_neg',
  'j',
  'i',
  'h',
  'g',
  'f',
  'e',
  'd',
  'c',
  'b',
  'a',
  'bot_neg',
  'bot_pos',
] as const

export type BreadboardRowKey = (typeof BREADBOARD_ROW_ORDER)[number]

export const BREADBOARD_RAIL_GAP_COLS = new Set([6, 12, 18])

const BREADBOARD_ROW_Z: Record<BreadboardRowKey, number> = {
  top_pos: Number((-22.52 * BB_MM_SCALE).toFixed(5)),
  top_neg: Number((-19.98 * BB_MM_SCALE).toFixed(5)),
  j: Number((-13.97 * BB_MM_SCALE).toFixed(5)),
  i: Number((-11.43 * BB_MM_SCALE).toFixed(5)),
  h: Number((-8.89 * BB_MM_SCALE).toFixed(5)),
  g: Number((-6.35 * BB_MM_SCALE).toFixed(5)),
  f: Number((-3.81 * BB_MM_SCALE).toFixed(5)),
  e: Number((3.81 * BB_MM_SCALE).toFixed(5)),
  d: Number((6.35 * BB_MM_SCALE).toFixed(5)),
  c: Number((8.89 * BB_MM_SCALE).toFixed(5)),
  b: Number((11.43 * BB_MM_SCALE).toFixed(5)),
  a: Number((13.97 * BB_MM_SCALE).toFixed(5)),
  bot_neg: Number((19.98 * BB_MM_SCALE).toFixed(5)),
  bot_pos: Number((22.52 * BB_MM_SCALE).toFixed(5)),
}

export const BREADBOARD_LAYOUT = {
  scale: BB_MM_SCALE,
  offsetY: BB_OFFSET_Y,
  topY: BB_TOP_Y,
  cols: 23,
  pitch: BB_PITCH,
  width: Number((62 * BB_MM_SCALE).toFixed(4)),
  depth: Number((50 * BB_MM_SCALE).toFixed(4)),
  halfWidth: Number((31 * BB_MM_SCALE).toFixed(4)),
  halfDepth: Number((25 * BB_MM_SCALE).toFixed(4)),
  rowZ: BREADBOARD_ROW_Z,
} as const

export function isBreadboardRailRow(row: string): boolean {
  return row === 'top_pos' || row === 'top_neg' || row === 'bot_pos' || row === 'bot_neg'
}

export function formatBreadboardHoleLabel(row: string, col: number): string {
  if (row === 'top_pos') return `Top + (${col})`
  if (row === 'top_neg') return `Top − (${col})`
  if (row === 'bot_pos') return `Bot + (${col})`
  if (row === 'bot_neg') return `Bot − (${col})`
  return `Row ${row.toUpperCase()}${col}`
}

export function getBreadboardHoleNetKey(compId: string, pinId: string): string {
  if (pinId.startsWith('top_neg')) return `${compId}:rail_top_neg`
  if (pinId.startsWith('top_pos')) return `${compId}:rail_top_pos`
  if (pinId.startsWith('bot_neg')) return `${compId}:rail_bot_neg`
  if (pinId.startsWith('bot_pos')) return `${compId}:rail_bot_pos`
  const match = /^([a-j])(\d+)$/i.exec(pinId)
  if (match) {
    const row = match[1].toLowerCase()
    const col = match[2]
    const half = row <= 'e' ? 'front' : 'back'
    return `${compId}:col_${col}_${half}`
  }
  return `${compId}:${pinId}`
}

export function getBreadboardConnectedHoleIds(pinId: string): string[] {
  if (pinId.startsWith('top_pos') || pinId.startsWith('top_neg') || pinId.startsWith('bot_pos') || pinId.startsWith('bot_neg')) {
    const prefix = pinId.replace(/\d+$/, '')
    const ids: string[] = []
    for (let c = 1; c <= BREADBOARD_LAYOUT.cols; c++) {
      if (!BREADBOARD_RAIL_GAP_COLS.has(c)) ids.push(`${prefix}${c}`)
    }
    return ids
  }
  const match = /^([a-j])(\d+)$/i.exec(pinId)
  if (match) {
    const row = match[1].toLowerCase()
    const col = Number(match[2])
    const rows = row <= 'e' ? ['a', 'b', 'c', 'd', 'e'] : ['f', 'g', 'h', 'i', 'j']
    return rows.map((r) => `${r}${col}`)
  }
  return [pinId]
}

// Breadboard terminal helper (exact 1:1 Lessons 23-column breadboard coordinates)
export function getBreadboardHoleLocal(col: number, row: string): { x: number; y: number; z: number } {
  const clampedCol = Math.max(1, Math.min(BREADBOARD_LAYOUT.cols, col))
  const resolvedCol =
    isBreadboardRailRow(row) && BREADBOARD_RAIL_GAP_COLS.has(clampedCol)
      ? clampedCol - 1
      : clampedCol
  const x = Number(((resolvedCol - 12) * BB_PITCH).toFixed(5))
  const z = BREADBOARD_ROW_Z[row as BreadboardRowKey] ?? 0
  return { x, y: BB_TOP_Y, z }
}

/**
 * Snap a breadboard-local (x, z) point to the nearest physical Lessons breadboard hole.
 * Returns null if outside maxDist of any real socket (e.g. over DIP center channel or rail gaps).
 */
export function snapLocalToBreadboardHole(
  localX: number,
  localZ: number,
  maxDist = 0.19,
): { pinId: string; row: BreadboardRowKey; col: number; localPos: { x: number; y: number; z: number }; dist: number } | null {
  let bestRow: BreadboardRowKey | null = null
  let bestDz = Infinity
  for (const r of BREADBOARD_ROW_ORDER) {
    const dz = Math.abs(localZ - BREADBOARD_ROW_Z[r])
    if (dz < bestDz) {
      bestDz = dz
      bestRow = r
    }
  }
  if (!bestRow || bestDz > maxDist) return null

  const rawCol = Math.round(localX / BB_PITCH + 12)
  const isRail = isBreadboardRailRow(bestRow)
  let bestCol = Math.max(1, Math.min(BREADBOARD_LAYOUT.cols, rawCol))

  if (isRail && BREADBOARD_RAIL_GAP_COLS.has(bestCol)) {
    // Pick nearer valid neighbor across rail gap if still within maxDist
    const leftX = (bestCol - 1 - 12) * BB_PITCH
    const rightX = (bestCol + 1 - 12) * BB_PITCH
    bestCol = Math.abs(localX - leftX) <= Math.abs(localX - rightX) ? bestCol - 1 : bestCol + 1
  }

  const pos = getBreadboardHoleLocal(bestCol, bestRow)
  const dist = Math.hypot(localX - pos.x, localZ - pos.z)
  if (dist > maxDist) return null
  return {
    pinId: `${bestRow}${bestCol}`,
    row: bestRow,
    col: bestCol,
    localPos: pos,
    dist,
  }
}

export function parseBreadboardPinId(pinId: string): { row: BreadboardRowKey; col: number } | null {
  const m = /^(top_pos|top_neg|bot_pos|bot_neg|[a-j])(\d+)$/i.exec(pinId)
  if (!m) return null
  return { row: m[1].toLowerCase() as BreadboardRowKey, col: Number(m[2]) }
}

const breadboardPins: PinDefinition[] = []
for (const r of BREADBOARD_ROW_ORDER) {
  const isRail = isBreadboardRailRow(r)
  for (let c = 1; c <= BREADBOARD_LAYOUT.cols; c++) {
    if (isRail && BREADBOARD_RAIL_GAP_COLS.has(c)) continue
    breadboardPins.push({
      id: `${r}${c}`,
      label: formatBreadboardHoleLabel(r, c),
      direction: r.includes('neg') ? 'ground' : r.includes('pos') ? 'power' : 'bidirectional',
      position: getBreadboardHoleLocal(c, r),
    })
  }
}

export const BREADBOARD_PLUGGABLE_DEFS = new Set([
  'led',
  'resistor',
  'buzzer',
  'ldr',
  'potentiometer',
  'ultrasonic',
  'capacitor-100uf',
  'capacitor-100nf',
])

export interface BreadboardPinContact {
  component: ComponentInstance
  pinId: string
  breadboardId: string
  holeId: string
}

/**
 * Detect physical breadboard socket contacts for through-hole components sitting directly
 * on top of a breadboard (within 0.11 scene units of a hole center).
 * Enables real physical breadboard wiring: plugging wires into ANY hole in the same
 * 5-hole column strip (a–e / f–j) or power rail connects directly to the component leg!
 */
export function getBreadboardPinContacts(components: ComponentInstance[]): BreadboardPinContact[] {
  const breadboards = components.filter((c) => c.definitionId === 'breadboard')
  if (breadboards.length === 0) return []
  const contacts: BreadboardPinContact[] = []

  for (const comp of components) {
    if (!BREADBOARD_PLUGGABLE_DEFS.has(comp.definitionId)) continue
    const def = COMPONENT_DEFINITIONS.find((d) => d.id === comp.definitionId)
    if (!def) continue

    const ry = comp.transform.rotation.y
    const cos = Math.cos(ry)
    const sin = Math.sin(ry)
    const sx = comp.transform.scale.x
    const sy = comp.transform.scale.y
    const sz = comp.transform.scale.z

    for (const bb of breadboards) {
      if (Math.abs(comp.transform.position.y - (bb.transform.position.y + BB_TOP_Y)) > 0.12) continue

      const bbRy = bb.transform.rotation.y
      const bbCos = Math.cos(-bbRy)
      const bbSin = Math.sin(-bbRy)

      const pendingForComp: BreadboardPinContact[] = []
      const usedHoles = new Set<string>()
      let collapsedDuplicateHole = false

      for (const pin of def.pins) {
        const lx = pin.position.x * sx
        const ly = pin.position.y * sy
        const lz = pin.position.z * sz
        if (ly > 0.2) continue

        const wx = comp.transform.position.x + lx * cos + lz * sin
        const wz = comp.transform.position.z - lx * sin + lz * cos

        const dx = wx - bb.transform.position.x
        const dz = wz - bb.transform.position.z
        const bbLocalX = dx * bbCos + dz * bbSin
        const bbLocalZ = -dx * bbSin + dz * bbCos

        const hit = snapLocalToBreadboardHole(bbLocalX, bbLocalZ, 0.115)
        if (hit) {
          if (usedHoles.has(hit.pinId)) {
            collapsedDuplicateHole = true
            break
          }
          usedHoles.add(hit.pinId)
          pendingForComp.push({
            component: comp,
            pinId: pin.id,
            breadboardId: bb.id,
            holeId: hit.pinId,
          })
        }
      }

      if (!collapsedDuplicateHole && pendingForComp.length > 0) {
        contacts.push(...pendingForComp)
      }
    }
  }

  return contacts
}

export const COMPONENT_DEFINITIONS: RichComponentDefinition[] = [
  {
    id: 'esp32',
    name: 'ESP32-WROOM-32 DevKit',
    shortLabel: 'ESP32',
    category: 'microcontroller',
    description: 'Dual-core 240 MHz Wi-Fi & Bluetooth microcontroller with USB-C, 3.3 V AMS1117 regulator, CP2102 serial bridge, and onboard GPIO 2 blue LED.',
    pins: esp32Pins,
    model: { type: 'procedural', generator: 'esp32' },
    boundingBox: { min: { x: -2.8, y: 0, z: -1.4 }, max: { x: 2.8, y: 0.8, z: 1.4 } },
    tags: ['mcu', 'wifi', 'bluetooth', 'gpio', 'adc', 'pwm', 'touch'],
    specs: [
      { label: 'CPU', value: 'Dual-core Xtensa LX6 @ 240 MHz' },
      { label: 'Logic level', value: '3.3 V (never feed 5 V into GPIOs)' },
      { label: 'Wireless', value: '802.11 b/g/n Wi-Fi + BT 4.2 Classic / BLE' },
      { label: 'ADC / Touch', value: '12-bit ADC (0–4095), 10 capacitive touch pins' },
    ],
  },
  {
    id: 'breadboard',
    name: 'Solderless Breadboard (23-col Lesson Standard)',
    shortLabel: 'Breadboard',
    category: 'breadboard',
    description: 'Holes in each vertical group of five (a–e, f–j) are connected underneath; red (+) and blue (−) power rails run along the edges.',
    pins: breadboardPins,
    model: { type: 'procedural', generator: 'breadboard' },
    boundingBox: {
      min: { x: -BREADBOARD_LAYOUT.halfWidth, y: 0, z: -BREADBOARD_LAYOUT.halfDepth },
      max: { x: BREADBOARD_LAYOUT.halfWidth, y: BREADBOARD_LAYOUT.topY, z: BREADBOARD_LAYOUT.halfDepth },
    },
    tags: ['prototyping', 'rails', 'connections'],
    specs: [
      { label: 'Pitch', value: '2.54 mm (0.1 inch)' },
      { label: 'Tie strips', value: '23 columns × 2 strips (a–e, f–j)' },
      { label: 'Power rails', value: 'Dual + / − buses (20 holes per rail)' },
    ],
  },
  {
    id: 'led',
    name: '5 mm LED',
    shortLabel: 'LED',
    category: 'led',
    description: 'Light-emitting diode that illuminates when current flows from the long leg (anode +) to the short leg (cathode −) through a current-limiting resistor.',
    pins: [
      { id: 'anode', label: 'Anode (+)', direction: 'input', position: { x: -0.1372, y: 0, z: 0 } },
      { id: 'cathode', label: 'Cathode (−)', direction: 'ground', position: { x: 0.1372, y: 0, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'led' },
    boundingBox: { min: { x: -0.25, y: 0, z: -0.25 }, max: { x: 0.25, y: 1.0, z: 0.25 } },
    defaultProperties: { color: '#ef4444' },
    tags: ['output', 'light', 'digital', 'pwm'],
    specs: [
      { label: 'Forward voltage', value: '1.8 V – 2.2 V (red/yellow), 3.0 V (green/blue)' },
      { label: 'Safe current', value: '10 – 20 mA (always use 220–330 Ω resistor)' },
    ],
  },
  {
    id: 'rgb-led',
    name: 'Common-Cathode RGB LED',
    shortLabel: 'RGB LED',
    category: 'led',
    description: 'Three LED dies (Red, Green, Blue) inside one diffused dome. PWM duty cycles blend millions of shades.',
    pins: [
      { id: 'r', label: 'Red (R)', direction: 'input', position: { x: -0.35, y: 0, z: 0 } },
      { id: 'gnd', label: 'Cathode (−)', direction: 'ground', position: { x: -0.12, y: 0, z: 0 } },
      { id: 'g', label: 'Green (G)', direction: 'input', position: { x: 0.12, y: 0, z: 0 } },
      { id: 'b', label: 'Blue (B)', direction: 'input', position: { x: 0.35, y: 0, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'rgb-led' },
    boundingBox: { min: { x: -0.55, y: 0, z: -0.55 }, max: { x: 0.55, y: 1.3, z: 0.55 } },
    tags: ['output', 'pwm', 'color'],
    specs: [
      { label: 'Channels', value: '3 × 8-bit LEDC PWM (R, G, B)' },
      { label: 'Topology', value: 'Common cathode (shared GND)' },
    ],
  },
  {
    id: 'resistor',
    name: 'Axial Resistor (220 Ω / 330 Ω / 10 kΩ)',
    shortLabel: 'Resistor',
    category: 'passive',
    description: 'Limits electric current through LEDs and forms voltage dividers with analog sensors like photoresistors.',
    pins: [
      { id: 'a', label: 'Lead A', direction: 'bidirectional', position: { x: -0.5486, y: 0, z: 0 } },
      { id: 'b', label: 'Lead B', direction: 'bidirectional', position: { x: 0.5486, y: 0, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'resistor' },
    boundingBox: { min: { x: -0.55, y: 0, z: -0.16 }, max: { x: 0.55, y: 0.35, z: 0.16 } },
    defaultProperties: { ohms: 330 },
    tags: ['passive', 'current-limit', 'divider'],
    specs: [
      { label: 'Power rating', value: '1/4 W (0.25 W)' },
      { label: 'Tolerance', value: '±5% (gold band)' },
    ],
  },
  {
    id: 'potentiometer',
    name: '10 kΩ Rotary Potentiometer',
    shortLabel: 'Potentiometer',
    category: 'sensor',
    description: 'Variable resistor acting as an adjustable voltage divider between 3.3 V and GND. Turn the knob to change the analog wiper voltage.',
    pins: [
      { id: 'vcc', label: '3V3', direction: 'power', position: { x: -0.26, y: 0, z: 0.45 } },
      { id: 'wiper', label: 'Wiper (ADC)', direction: 'output', position: { x: 0, y: 0, z: 0.45 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.26, y: 0, z: 0.45 } },
    ],
    model: { type: 'procedural', generator: 'potentiometer' },
    boundingBox: { min: { x: -0.6, y: 0, z: -0.6 }, max: { x: 0.6, y: 1.15, z: 0.6 } },
    interactive: true,
    tags: ['analog', 'input', 'knob', 'adc'],
    specs: [
      { label: 'Resistance', value: '10 kΩ linear taper (B10K)' },
      { label: 'Output range', value: '0 V – 3.3 V (ADC 0–4095)' },
    ],
  },
  {
    id: 'ldr',
    name: 'Photoresistor (LDR)',
    shortLabel: 'LDR Sensor',
    category: 'sensor',
    description: 'Light-dependent resistor whose resistance drops in bright light and rises in darkness. Paired with a 10 kΩ resistor to feed an ADC pin.',
    pins: [
      { id: 'a', label: 'Lead A', direction: 'bidirectional', position: { x: -0.1372, y: 0, z: 0 } },
      { id: 'b', label: 'Lead B', direction: 'bidirectional', position: { x: 0.1372, y: 0, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'ldr' },
    boundingBox: { min: { x: -0.35, y: 0, z: -0.35 }, max: { x: 0.35, y: 0.7, z: 0.35 } },
    tags: ['sensor', 'light', 'analog'],
    specs: [
      { label: 'Dark resistance', value: '> 1 MΩ' },
      { label: 'Bright resistance', value: '~ 1–5 kΩ' },
    ],
  },
  {
    id: 'ultrasonic',
    name: 'HC-SR04 Ultrasonic Sensor',
    shortLabel: 'HC-SR04',
    category: 'sensor',
    description: 'Emits a 40 kHz sound burst from TRIG and measures the echo round-trip pulse width on ECHO to compute distance in centimeters.',
    pins: [
      { id: 'vcc', label: 'VCC', direction: 'power', position: { x: -0.39, y: 0, z: 0 } },
      { id: 'trig', label: 'TRIG', direction: 'input', position: { x: -0.13, y: 0, z: 0 } },
      { id: 'echo', label: 'ECHO', direction: 'output', position: { x: 0.13, y: 0, z: 0 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.39, y: 0, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'ultrasonic' },
    boundingBox: { min: { x: -1.15, y: 0, z: -0.45 }, max: { x: 1.15, y: 1.1, z: 0.45 } },
    tags: ['sensor', 'distance', 'sonar', 'radar'],
    specs: [
      { label: 'Range', value: '2 cm – 400 cm' },
      { label: 'Logic note', value: 'Use 3.3 V variant (HC-SR04P) or ECHO voltage divider' },
    ],
  },
  {
    id: 'oled',
    name: '0.96" I2C OLED Display (SSD1306)',
    shortLabel: 'OLED Display',
    category: 'display',
    description: 'Crisp 128×64 monochrome OLED screen driven over two-wire I2C (SDA GPIO 21, SCL GPIO 22).',
    pins: [
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: -0.39, y: 0, z: -0.62 } },
      { id: 'vcc', label: '3V3', direction: 'power', position: { x: -0.13, y: 0, z: -0.62 } },
      { id: 'scl', label: 'SCL', direction: 'input', position: { x: 0.13, y: 0, z: -0.62 } },
      { id: 'sda', label: 'SDA', direction: 'bidirectional', position: { x: 0.39, y: 0, z: -0.62 } },
    ],
    model: { type: 'procedural', generator: 'oled' },
    boundingBox: { min: { x: -0.95, y: 0, z: -0.75 }, max: { x: 0.95, y: 0.45, z: 0.75 } },
    tags: ['display', 'i2c', 'screen'],
    specs: [
      { label: 'Resolution', value: '128 × 64 pixels' },
      { label: 'Interface', value: 'I2C (0x3C), 3.3 V native' },
    ],
  },
  {
    id: 'lcd',
    name: '16×2 Character LCD Module',
    shortLabel: '16×2 LCD',
    category: 'display',
    description: 'Backlit green 16-column × 2-row character display showing PIN entry status and system messages.',
    pins: [
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: -0.45, y: 0, z: 0.7 } },
      { id: 'vcc', label: '5V', direction: 'power', position: { x: -0.15, y: 0, z: 0.7 } },
      { id: 'sda', label: 'SDA', direction: 'bidirectional', position: { x: 0.15, y: 0, z: 0.7 } },
      { id: 'scl', label: 'SCL', direction: 'input', position: { x: 0.45, y: 0, z: 0.7 } },
    ],
    model: { type: 'procedural', generator: 'lcd' },
    boundingBox: { min: { x: -1.45, y: 0, z: -0.75 }, max: { x: 1.45, y: 0.5, z: 0.75 } },
    tags: ['display', 'lcd', 'status'],
    specs: [
      { label: 'Format', value: '16 characters × 2 lines' },
      { label: 'Controller', value: 'HD44780 with I2C backpack' },
    ],
  },
  {
    id: 'servo',
    name: 'SG90 Micro Servo Motor',
    shortLabel: 'Servo Motor',
    category: 'actuator',
    description: 'Geared position-controlled actuator rotating 0°–180° in response to a 50 Hz PWM signal (1.0–2.0 ms pulse width).',
    pins: [
      { id: 'sig', label: 'Signal (PWM)', direction: 'input', position: { x: -0.25, y: 0.1, z: 0.45 } },
      { id: 'vcc', label: '5V', direction: 'power', position: { x: 0, y: 0.1, z: 0.45 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.25, y: 0.1, z: 0.45 } },
    ],
    model: { type: 'procedural', generator: 'servo' },
    boundingBox: { min: { x: -0.6, y: 0, z: -0.35 }, max: { x: 0.6, y: 1.1, z: 0.35 } },
    tags: ['actuator', 'pwm', 'motion', 'angle'],
    specs: [
      { label: 'Control signal', value: '50 Hz PWM (1000–2000 µs)' },
      { label: 'Range', value: '0° – 180° (use external 5 V supply)' },
    ],
  },
  {
    id: 'stepper',
    name: '28BYJ-48 Stepper Motor',
    shortLabel: 'Stepper Motor',
    category: 'actuator',
    description: 'Precision brushless motor moving in discrete angular steps for accurate positioning.',
    pins: [
      { id: 'in1', label: 'IN1', direction: 'input', position: { x: -0.3, y: 0.1, z: 0.55 } },
      { id: 'in2', label: 'IN2', direction: 'input', position: { x: -0.1, y: 0.1, z: 0.55 } },
      { id: 'in3', label: 'IN3', direction: 'input', position: { x: 0.1, y: 0.1, z: 0.55 } },
      { id: 'in4', label: 'IN4', direction: 'input', position: { x: 0.3, y: 0.1, z: 0.55 } },
    ],
    model: { type: 'procedural', generator: 'stepper' },
    boundingBox: { min: { x: -0.65, y: 0, z: -0.65 }, max: { x: 0.65, y: 0.9, z: 0.65 } },
    tags: ['actuator', 'motion', 'precision'],
    specs: [
      { label: 'Step angle', value: '5.625° / 64 gear ratio (2048 steps/rev)' },
      { label: 'Driver', value: 'ULN2003 Darlington array' },
    ],
  },
  {
    id: 'dc-motor',
    name: 'DC Gearmotor & Wheel',
    shortLabel: 'DC Motor',
    category: 'actuator',
    description: 'Brushed DC gearmotor with rubber wheel whose speed is controlled by PWM duty cycle through an H-bridge.',
    pins: [
      { id: 'pos', label: 'Motor +', direction: 'input', position: { x: -0.85, y: 0.35, z: -0.15 } },
      { id: 'neg', label: 'Motor −', direction: 'input', position: { x: -0.85, y: 0.35, z: 0.15 } },
    ],
    model: { type: 'procedural', generator: 'dc-motor' },
    boundingBox: { min: { x: -1.1, y: 0, z: -0.8 }, max: { x: 1.1, y: 1.4, z: 0.8 } },
    tags: ['actuator', 'pwm', 'wheel', 'motion'],
    specs: [
      { label: 'Supply', value: '3 V – 6 V via H-bridge (never direct from GPIO)' },
      { label: 'Speed control', value: '2 kHz 8-bit LEDC PWM' },
    ],
  },
  {
    id: 'h-bridge',
    name: 'L298N / TB6612 H-Bridge Driver',
    shortLabel: 'H-Bridge',
    category: 'actuator',
    description: 'Dual H-bridge motor driver that amplifies low-current ESP32 logic signals to drive high-current DC motors in both directions.',
    pins: [
      { id: 'pwm', label: 'ENA / PWM', direction: 'input', position: { x: -0.5, y: 0.25, z: 0.72 } },
      { id: 'in1', label: 'IN1', direction: 'input', position: { x: -0.17, y: 0.25, z: 0.72 } },
      { id: 'in2', label: 'IN2', direction: 'input', position: { x: 0.17, y: 0.25, z: 0.72 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.5, y: 0.25, z: 0.72 } },
      { id: 'out1', label: 'OUT1', direction: 'output', position: { x: 0.72, y: 0.25, z: -0.2 } },
      { id: 'out2', label: 'OUT2', direction: 'output', position: { x: 0.72, y: 0.25, z: 0.2 } },
    ],
    model: { type: 'procedural', generator: 'h-bridge' },
    boundingBox: { min: { x: -0.85, y: 0, z: -0.85 }, max: { x: 0.85, y: 0.9, z: 0.85 } },
    tags: ['driver', 'motor', 'power'],
    specs: [
      { label: 'Max current', value: '1.2 A – 2 A per channel' },
      { label: 'Inputs', value: 'PWM speed + 2 direction pins + common GND' },
    ],
  },
  {
    id: 'ir-sensor',
    name: 'IR Break-Beam Sensor Pair',
    shortLabel: 'IR Barrier',
    category: 'sensor',
    description: 'Infrared emitter and receiver pair. When an object interrupts the beam, the receiver pulls its digital output LOW.',
    pins: [
      { id: 'out', label: 'OUT', direction: 'output', position: { x: 0, y: 0.2, z: 0.85 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.25, y: 0.2, z: 0.85 } },
    ],
    model: { type: 'procedural', generator: 'ir-sensor' },
    boundingBox: { min: { x: -0.4, y: 0, z: -1.1 }, max: { x: 0.4, y: 1.0, z: 1.1 } },
    interactive: true,
    tags: ['sensor', 'optical', 'gate', 'barrier'],
    specs: [
      { label: 'Wavelength', value: '940 nm infrared (eye-safe)' },
      { label: 'Output', value: 'Active-LOW with INPUT_PULLUP on GPIO 23' },
    ],
  },
  {
    id: 'relay',
    name: 'MOSFET / Relay Driver Module',
    shortLabel: 'Relay / MOSFET',
    category: 'actuator',
    description: 'Isolates and switches higher-current loads like water pumps using a 3.3 V ESP32 control signal and flyback diode protection.',
    pins: [
      { id: 'sig', label: 'IN', direction: 'input', position: { x: -0.35, y: 0.2, z: 0.45 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0, y: 0.2, z: 0.45 } },
      { id: 'vcc', label: 'VCC', direction: 'power', position: { x: 0.35, y: 0.2, z: 0.45 } },
      { id: 'out', label: 'LOAD', direction: 'output', position: { x: 0.55, y: 0.3, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'relay' },
    boundingBox: { min: { x: -0.65, y: 0, z: -0.55 }, max: { x: 0.65, y: 0.75, z: 0.55 } },
    tags: ['power', 'switch', 'driver'],
    specs: [
      { label: 'Trigger', value: '3.3 V logic-level gate' },
      { label: 'Protection', value: 'Integrated flyback diode for inductive loads' },
    ],
  },
  {
    id: 'water-pump',
    name: 'Submersible Mini Water Pump',
    shortLabel: 'Water Pump',
    category: 'actuator',
    description: 'Low-voltage DC centrifugal pump delivering water through silicone tubing when soil moisture drops below the lower threshold.',
    pins: [
      { id: 'pos', label: 'Pump +', direction: 'input', position: { x: -0.5, y: 0.2, z: 0.4 } },
      { id: 'neg', label: 'Pump −', direction: 'ground', position: { x: -0.5, y: 0.2, z: -0.4 } },
    ],
    model: { type: 'procedural', generator: 'water-pump' },
    boundingBox: { min: { x: -0.7, y: 0, z: -0.55 }, max: { x: 0.7, y: 1.0, z: 0.55 } },
    tags: ['actuator', 'pump', 'irrigation'],
    specs: [
      { label: 'Voltage', value: '3 V – 5 V external supply (150–300 mA)' },
      { label: 'Hysteresis', value: 'Starts dry (<35%), stops hydrated' },
    ],
  },
  {
    id: 'keypad',
    name: '4×3 Matrix Keypad',
    shortLabel: 'Keypad 4×3',
    category: 'sensor',
    description: 'Twelve momentary switches arranged in 4 rows and 3 columns so 7 GPIOs can scan all 12 keys.',
    pins: [
      { id: 'r1', label: 'R1', direction: 'bidirectional', position: { x: -0.75, y: 0.1, z: 1.1 } },
      { id: 'r2', label: 'R2', direction: 'bidirectional', position: { x: -0.5, y: 0.1, z: 1.1 } },
      { id: 'r3', label: 'R3', direction: 'bidirectional', position: { x: -0.25, y: 0.1, z: 1.1 } },
      { id: 'r4', label: 'R4', direction: 'bidirectional', position: { x: 0, y: 0.1, z: 1.1 } },
      { id: 'c1', label: 'C1', direction: 'bidirectional', position: { x: 0.25, y: 0.1, z: 1.1 } },
      { id: 'c2', label: 'C2', direction: 'bidirectional', position: { x: 0.5, y: 0.1, z: 1.1 } },
      { id: 'c3', label: 'C3', direction: 'bidirectional', position: { x: 0.75, y: 0.1, z: 1.1 } },
    ],
    model: { type: 'procedural', generator: 'keypad' },
    boundingBox: { min: { x: -0.95, y: 0, z: -1.15 }, max: { x: 0.95, y: 0.4, z: 1.15 } },
    interactive: true,
    tags: ['input', 'matrix', 'lock'],
    specs: [
      { label: 'Matrix', value: '4 rows × 3 columns (1–9, *, 0, #)' },
      { label: 'Pins used', value: '7 GPIOs (open-drain scan + INPUT_PULLUP)' },
    ],
  },
  {
    id: 'solar-panel',
    name: 'Tiltable Model Solar Panel',
    shortLabel: 'Solar Panel',
    category: 'power',
    description: 'Photovoltaic cell array mounted on a servo shaft, tilted toward the brightest light angle measured by dual LDR sensors.',
    pins: [
      { id: 'sig', label: 'Servo PWM', direction: 'input', position: { x: -0.3, y: 0.15, z: 0.4 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.3, y: 0.15, z: 0.4 } },
    ],
    model: { type: 'procedural', generator: 'solar-panel' },
    boundingBox: { min: { x: -1.1, y: 0, z: -0.8 }, max: { x: 1.1, y: 1.9, z: 0.8 } },
    tags: ['energy', 'servo', 'control-loop'],
    specs: [
      { label: 'Tracking span', value: '10° – 170° with dead-zone hysteresis' },
      { label: 'Sensors', value: 'Left & Right LDR voltage dividers (GPIO 34/35)' },
    ],
  },
  {
    id: 'buzzer',
    name: 'Passive Piezo Buzzer',
    shortLabel: 'Piezo Buzzer',
    category: 'actuator',
    description: 'Piezoelectric ceramic disc that vibrates at the exact square-wave frequency driven by tone() / LEDC PWM.',
    pins: [
      { id: 'pos', label: 'Signal (+)', direction: 'input', position: { x: -0.2743, y: 0, z: 0 } },
      { id: 'neg', label: 'GND (−)', direction: 'ground', position: { x: 0.2743, y: 0, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'buzzer' },
    boundingBox: { min: { x: -0.55, y: 0, z: -0.55 }, max: { x: 0.55, y: 0.55, z: 0.55 } },
    tags: ['audio', 'pwm', 'siren', 'piano'],
    specs: [
      { label: 'Type', value: 'Passive piezo (requires AC/PWM tone signal)' },
      { label: 'Frequency range', value: '180 Hz – 2000 Hz' },
    ],
  },
  {
    id: 'reed-switch',
    name: 'Magnetic Reed Switch & Fridge Door',
    shortLabel: 'Reed Switch',
    category: 'sensor',
    description: 'Hermetically sealed glass switch with ferromagnetic reeds. Closed when the door magnet is nearby, springing open (HIGH via INPUT_PULLUP) when the door opens.',
    pins: [
      { id: 'a', label: 'Switch A', direction: 'bidirectional', position: { x: -0.35, y: 0.1, z: 0.65 } },
      { id: 'b', label: 'Switch B', direction: 'ground', position: { x: 0.35, y: 0.1, z: 0.65 } },
    ],
    model: { type: 'procedural', generator: 'reed-switch' },
    boundingBox: { min: { x: -1.1, y: 0, z: -0.9 }, max: { x: 1.1, y: 2.2, z: 0.9 } },
    interactive: true,
    tags: ['sensor', 'magnetic', 'door', 'digital-in'],
    specs: [
      { label: 'Contact', value: 'Normally Open (NO), magnet closes contact' },
      { label: 'Wiring', value: 'Between GPIO 23 and GND with INPUT_PULLUP' },
    ],
  },
  {
    id: 'neopixel-ring',
    name: '12-LED WS2812B NeoPixel Ring',
    shortLabel: 'NeoPixel Ring',
    category: 'led',
    description: 'Chain of 12 individually addressable RGB LEDs controlled by a single timed data wire via ESP32 RMT peripheral.',
    pins: [
      { id: 'din', label: 'DIN', direction: 'input', position: { x: -0.3, y: 0, z: 0.25 } },
      { id: 'vcc', label: '5V', direction: 'power', position: { x: 0, y: 0, z: 0.25 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.3, y: 0, z: 0.25 } },
    ],
    model: { type: 'procedural', generator: 'neopixel-ring' },
    boundingBox: { min: { x: -1.25, y: 0, z: -0.35 }, max: { x: 1.25, y: 2.4, z: 0.35 } },
    tags: ['led', 'addressable', 'rmt', 'ws2812'],
    specs: [
      { label: 'LEDs', value: '12 × WS2812B (24-bit GRB per pixel)' },
      { label: 'Data protocol', value: '800 kHz single-wire RMT + 5 V level shifter' },
    ],
  },
  {
    id: 'wire',
    name: 'Dupont Jumper Wires',
    shortLabel: 'Jumper Wires',
    category: 'connector',
    description: 'Color-coded flexible stranded jumpers connecting ESP32 header pins to breadboard tie-points and external modules.',
    pins: [
      { id: 'a', label: 'End A', direction: 'bidirectional', position: { x: -0.5, y: 0, z: 0 } },
      { id: 'b', label: 'End B', direction: 'bidirectional', position: { x: 0.5, y: 0, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'wire' },
    boundingBox: { min: { x: -0.5, y: 0, z: -0.1 }, max: { x: 0.5, y: 0.5, z: 0.1 } },
    tags: ['connector', 'wiring'],
    specs: [
      { label: 'Color convention', value: 'Red = 3.3V/5V, Black = GND, Orange/Yellow/Green/Blue = GPIO' },
    ],
  },
  // Interactive lesson prop components
  {
    id: 'touch-pad',
    name: 'Copper Capacitive Touch Pads (4×)',
    shortLabel: 'Touch Pads',
    category: 'sensor',
    description: 'Four copper foil pads wired to ESP32 capacitive touch pins (GPIO 4, 13, 14, 32). A fingertip increases capacitance and drops touchRead().',
    pins: [
      { id: 'p1', label: 'Pad 1 (GPIO 4)', direction: 'output', position: { x: -1.2, y: 0.05, z: 0.4 } },
      { id: 'p2', label: 'Pad 2 (GPIO 13)', direction: 'output', position: { x: -0.4, y: 0.05, z: 0.4 } },
      { id: 'p3', label: 'Pad 3 (GPIO 14)', direction: 'output', position: { x: 0.4, y: 0.05, z: 0.4 } },
      { id: 'p4', label: 'Pad 4 (GPIO 32)', direction: 'output', position: { x: 1.2, y: 0.05, z: 0.4 } },
    ],
    model: { type: 'procedural', generator: 'touch-pad' },
    boundingBox: { min: { x: -1.6, y: 0, z: -0.5 }, max: { x: 1.6, y: 0.25, z: 0.5 } },
    interactive: true,
    tags: ['touch', 'capacitive', 'piano'],
    specs: [
      { label: 'Notes', value: 'C4 (262 Hz), D4 (294 Hz), E4 (330 Hz), F4 (349 Hz)' },
    ],
  },
  {
    id: 'phone',
    name: 'Wireless Controller Phone',
    shortLabel: 'Phone',
    category: 'wireless',
    description: 'Companion smartphone connecting to the ESP32 over Wi-Fi soft-AP HTTP or Bluetooth Classic SPP terminal.',
    pins: [],
    model: { type: 'procedural', generator: 'phone' },
    boundingBox: { min: { x: -0.65, y: 0, z: -1.2 }, max: { x: 0.65, y: 0.2, z: 1.2 } },
    interactive: true,
    tags: ['wireless', 'wifi', 'bluetooth'],
    specs: [
      { label: 'Protocols', value: 'HTTP over Wi-Fi AP / Bluetooth Classic SPP' },
    ],
  },
  {
    id: 'robot-arm',
    name: '2-DOF Pick-and-Place Robot Arm',
    shortLabel: 'Robot Arm',
    category: 'actuator',
    description: 'Articulated desktop robotic arm driven by a base yaw servo (GPIO 18) and gripper servo (GPIO 19) to pick and place a target block.',
    pins: [
      { id: 'base', label: 'Base PWM', direction: 'input', position: { x: -0.3, y: 0.1, z: 0.7 } },
      { id: 'grip', label: 'Grip PWM', direction: 'input', position: { x: 0.3, y: 0.1, z: 0.7 } },
    ],
    model: { type: 'procedural', generator: 'robot-arm' },
    boundingBox: { min: { x: -1.8, y: 0, z: -1.8 }, max: { x: 1.8, y: 2.2, z: 1.8 } },
    tags: ['robotics', 'servo', 'motion'],
    specs: [
      { label: 'Axes', value: 'Base sweep (40°–125°) + Gripper (35°–70°)' },
    ],
  },
  {
    id: 'plant-pot',
    name: 'Potted Plant & Moisture Probe',
    shortLabel: 'Soil & Plant',
    category: 'sensor',
    description: 'Terracotta pot with capacitive soil moisture probe connected to GPIO 34 and silicone water delivery tube.',
    pins: [
      { id: 'aout', label: 'AOUT (ADC)', direction: 'output', position: { x: -0.3, y: 0.8, z: 0.5 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.1, y: 0.8, z: 0.5 } },
    ],
    model: { type: 'procedural', generator: 'plant-pot' },
    boundingBox: { min: { x: -0.9, y: 0, z: -0.9 }, max: { x: 0.9, y: 2.2, z: 0.9 } },
    interactive: true,
    tags: ['sensor', 'moisture', 'plant'],
    specs: [
      { label: 'Output', value: '0 – 3.3 V analog moisture voltage' },
    ],
  },
  {
    id: 'obstacle',
    name: 'Target Obstacle / Vehicle',
    shortLabel: 'Target',
    category: 'sensor',
    description: 'Movable ultrasonic target block or miniature vehicle used to test echo distance, parking occupancy, and radar sweeps.',
    pins: [],
    model: { type: 'procedural', generator: 'obstacle' },
    boundingBox: { min: { x: -0.7, y: 0, z: -0.5 }, max: { x: 0.7, y: 1.0, z: 0.5 } },
    interactive: true,
    tags: ['target', 'ultrasonic', 'draggable'],
    specs: [
      { label: 'Interaction', value: 'Drag in 3D or use bench slider to vary distance' },
    ],
  },
  {
    id: 'esp32-c3-super-mini',
    name: 'ESP32-C3 Super Mini (16-pin)',
    shortLabel: 'ESP32-C3',
    category: 'microcontroller',
    description: 'Compact 16-pin RISC-V ESP32-C3 board (22.5 × 18 mm) with USB-C, ceramic antenna, 12-bit ADC1 (GPIO0–4), PWM, and 3.3 V logic.',
    pins: [
      // Left header (top to bottom: GPIO5, 6, 7, 8, 9, 10, 20, 21)
      { id: '5', label: 'GPIO 5', direction: 'bidirectional', position: { x: -0.76, y: 0.28, z: -0.88 } },
      { id: '6', label: 'GPIO 6', direction: 'bidirectional', position: { x: -0.76, y: 0.28, z: -0.63 } },
      { id: '7', label: 'GPIO 7', direction: 'bidirectional', position: { x: -0.76, y: 0.28, z: -0.38 } },
      { id: '8', label: 'GPIO 8', direction: 'bidirectional', position: { x: -0.76, y: 0.28, z: -0.13 } },
      { id: '9', label: 'GPIO 9', direction: 'bidirectional', position: { x: -0.76, y: 0.28, z: 0.13 } },
      { id: '10', label: 'GPIO 10', direction: 'bidirectional', position: { x: -0.76, y: 0.28, z: 0.38 } },
      { id: '20', label: 'RX / 20', direction: 'bidirectional', position: { x: -0.76, y: 0.28, z: 0.63 } },
      { id: '21', label: 'TX / 21', direction: 'bidirectional', position: { x: -0.76, y: 0.28, z: 0.88 } },
      // Right header (top to bottom: 5V, GND, 3V3, GPIO4, 3, 2, 1, 0)
      { id: '5V', label: '5V (VBUS)', direction: 'power', position: { x: 0.76, y: 0.28, z: -0.88 } },
      { id: 'GND', label: 'GND', direction: 'ground', position: { x: 0.76, y: 0.28, z: -0.63 } },
      { id: '3V3', label: '3V3', direction: 'power', position: { x: 0.76, y: 0.28, z: -0.38 } },
      { id: '4', label: 'GPIO 4', direction: 'bidirectional', position: { x: 0.76, y: 0.28, z: -0.13 } },
      { id: '3', label: 'GPIO 3', direction: 'bidirectional', position: { x: 0.76, y: 0.28, z: 0.13 } },
      { id: '2', label: 'GPIO 2', direction: 'bidirectional', position: { x: 0.76, y: 0.28, z: 0.38 } },
      { id: '1', label: 'GPIO 1', direction: 'bidirectional', position: { x: 0.76, y: 0.28, z: 0.63 } },
      { id: '0', label: 'GPIO 0', direction: 'bidirectional', position: { x: 0.76, y: 0.28, z: 0.88 } },
    ],
    model: { type: 'procedural', generator: 'esp32-c3-super-mini' },
    boundingBox: { min: { x: -0.9, y: 0, z: -1.15 }, max: { x: 0.9, y: 0.55, z: 1.15 } },
    tags: ['esp32-c3', 'mcu', 'risc-v', 'smartgrip'],
    specs: [
      { label: 'Core', value: '32-bit RISC-V @ 160 MHz' },
      { label: 'Pins', value: '16 header pins (11 GPIOs + 5V/3V3/GND)' },
      { label: 'ADC1', value: '12-bit on GPIO 0, 1, 2, 3, 4' },
    ],
  },
  {
    id: 'fsr-sensor',
    name: 'Round FSR Force Sensor',
    shortLabel: 'FSR Sensor',
    category: 'sensor',
    description: 'Polymer thick-film Force-Sensitive Resistor (18.3 mm round active area) whose resistance decreases non-linearly under finger pressure.',
    pins: [
      { id: 'p1', label: 'Pin 1 (3.3V)', direction: 'power', position: { x: -0.12, y: 0.05, z: 0.95 } },
      { id: 'p2', label: 'Pin 2 (ADC)', direction: 'output', position: { x: 0.12, y: 0.05, z: 0.95 } },
    ],
    model: { type: 'procedural', generator: 'fsr-sensor' },
    boundingBox: { min: { x: -0.65, y: 0, z: -0.65 }, max: { x: 0.65, y: 0.12, z: 1.0 } },
    interactive: true,
    tags: ['fsr', 'force', 'pressure', 'analog', 'smartgrip'],
    specs: [
      { label: 'Active Area', value: '18.3 mm diameter round sensing pad' },
      { label: 'Resistance', value: '>1 MΩ idle → ~900 Ω heavy grip' },
    ],
  },
  {
    id: 'ao3400-mosfet',
    name: 'AO3400 N-Channel MOSFET',
    shortLabel: 'AO3400',
    category: 'actuator',
    description: 'Logic-level SOT-23 N-channel MOSFET on breakout carrier (Vgs(th) ≈ 1.0 V, Rds(on) ≈ 28 mΩ) for safe low-side switching of a 3V vibration motor.',
    pins: [
      { id: 'gate', label: 'Gate (G)', direction: 'input', position: { x: -0.36, y: 0.12, z: 0.36 } },
      { id: 'source', label: 'Source (S)', direction: 'ground', position: { x: 0.36, y: 0.12, z: 0.36 } },
      { id: 'drain', label: 'Drain (D)', direction: 'output', position: { x: 0, y: 0.12, z: -0.36 } },
    ],
    model: { type: 'procedural', generator: 'ao3400-mosfet' },
    boundingBox: { min: { x: -0.45, y: 0, z: -0.45 }, max: { x: 0.45, y: 0.25, z: 0.45 } },
    tags: ['mosfet', 'ao3400', 'switch', 'motor-driver', 'smartgrip'],
    specs: [
      { label: 'Package', value: 'SOT-23 N-Channel Logic-Level' },
      { label: 'Ratings', value: '30 V, 5.7 A, Vgs(th) 0.65–1.45 V' },
    ],
  },
  {
    id: 'schottky-1n5819',
    name: '1N5819 Schottky Flyback Diode',
    shortLabel: '1N5819',
    category: 'passive',
    description: 'Fast-recovery 40 V / 1 A Schottky barrier diode placed reverse-biased across inductive motor loads to clamp turn-off voltage spikes.',
    pins: [
      { id: 'anode', label: 'Anode (A)', direction: 'input', position: { x: -0.52, y: 0.16, z: 0 } },
      { id: 'cathode', label: 'Cathode (K, band)', direction: 'output', position: { x: 0.52, y: 0.16, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'schottky-1n5819' },
    boundingBox: { min: { x: -0.55, y: 0, z: -0.18 }, max: { x: 0.55, y: 0.32, z: 0.18 } },
    tags: ['diode', 'schottky', 'flyback', 'protection', 'smartgrip'],
    specs: [
      { label: 'Part', value: '1N5819 DO-41 (40 V, 1 A, Vf ≈ 0.35 V)' },
      { label: 'Polarity', value: 'Silver cathode band toward +3.3 V' },
    ],
  },
  {
    id: 'coin-vibe-motor',
    name: '3V Coin Vibration Motor',
    shortLabel: 'Coin Motor',
    category: 'actuator',
    description: 'Flat pancake ERM haptic actuator (10 mm × 2.7 mm, 3 V rated, ~78 mA) providing tactile peak-grip feedback via MOSFET low-side drive.',
    pins: [
      { id: 'pos', label: 'Motor + (3.3V)', direction: 'power', position: { x: -0.16, y: 0.1, z: 0.58 } },
      { id: 'neg', label: 'Motor − (Drain)', direction: 'ground', position: { x: 0.16, y: 0.1, z: 0.58 } },
    ],
    model: { type: 'procedural', generator: 'coin-vibe-motor' },
    boundingBox: { min: { x: -0.55, y: 0, z: -0.55 }, max: { x: 0.55, y: 0.28, z: 0.65 } },
    tags: ['motor', 'vibration', 'haptic', 'smartgrip'],
    specs: [
      { label: 'Rated Supply', value: '3.0 V (2.5–3.5 V regulated, ~78 mA)' },
      { label: 'Drive', value: 'Low-side AO3400 MOSFET + 1N5819 flyback' },
    ],
  },
  {
    id: 'tactile-button',
    name: '4-Pin Tactile Calibration Button',
    shortLabel: 'Calib Button',
    category: 'sensor',
    description: '6 × 6 mm momentary 4-pin tactile push switch wired between ESP32-C3 GPIO10 (INPUT_PULLUP) and GND for debounced baseline zeroing.',
    pins: [
      { id: 'sig', label: 'SIG (GPIO10)', direction: 'output', position: { x: -0.34, y: 0.08, z: -0.24 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.34, y: 0.08, z: 0.24 } },
    ],
    model: { type: 'procedural', generator: 'tactile-button' },
    boundingBox: { min: { x: -0.38, y: 0, z: -0.38 }, max: { x: 0.38, y: 0.42, z: 0.38 } },
    interactive: true,
    tags: ['button', 'tactile', 'calibration', 'smartgrip'],
    specs: [
      { label: 'Config', value: 'Momentary SPST 4-pin · Active LOW' },
      { label: 'Debounce', value: '50 ms software hold filter' },
    ],
  },
  {
    id: 'battery-18650',
    name: '18650 Lithium-Ion Battery',
    shortLabel: '18650 Cell',
    category: 'power',
    description: '3.7 V nominal (3.0–4.2 V) rechargeable 18650 lithium-ion cell supplying portable power exclusively through the protected TP4056 module.',
    pins: [
      { id: 'pos', label: 'B+ (+3.7V)', direction: 'power', position: { x: 1.45, y: 0.42, z: 0 } },
      { id: 'neg', label: 'B− (GND)', direction: 'ground', position: { x: -1.45, y: 0.42, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'battery-18650' },
    boundingBox: { min: { x: -1.55, y: 0, z: -0.45 }, max: { x: 1.55, y: 0.85, z: 0.45 } },
    tags: ['battery', '18650', 'li-ion', 'power', 'smartgrip'],
    specs: [
      { label: 'Voltage', value: '3.7 V nominal (4.2 V full / 3.0 V cutoff)' },
      { label: 'Safety', value: 'Never connect raw cell voltage to ESP32 3V3!' },
    ],
  },
  {
    id: 'tp4056-module',
    name: 'TP4056 USB-C Protection Module',
    shortLabel: 'TP4056',
    category: 'power',
    description: '1 A Li-ion USB-C charger with DW01A + FS8205A over-charge, over-discharge, and over-current protection on OUT+/OUT−.',
    pins: [
      { id: 'b_pos', label: 'B+', direction: 'power', position: { x: 0.72, y: 0.14, z: -0.32 } },
      { id: 'b_neg', label: 'B−', direction: 'ground', position: { x: 0.72, y: 0.14, z: 0.32 } },
      { id: 'out_pos', label: 'OUT+', direction: 'power', position: { x: 0.72, y: 0.14, z: -0.52 } },
      { id: 'out_neg', label: 'OUT−', direction: 'ground', position: { x: 0.72, y: 0.14, z: 0.52 } },
    ],
    model: { type: 'procedural', generator: 'tp4056-module' },
    boundingBox: { min: { x: -0.8, y: 0, z: -0.58 }, max: { x: 0.8, y: 0.32, z: 0.58 } },
    tags: ['tp4056', 'charger', 'usb-c', 'protection', 'smartgrip'],
    specs: [
      { label: 'Protection', value: 'DW01A + FS8205A on OUT+/OUT−' },
      { label: 'Charge Safety', value: 'Turn Power Switch OFF while charging (no load-sharing MOSFET)' },
    ],
  },
  {
    id: 'buck-boost-3v3',
    name: '3.3V Buck-Boost Regulator',
    shortLabel: '3.3V Reg',
    category: 'power',
    description: 'Automatic step-down / step-up DC-DC converter holding a clean regulated 3.3 V output across the full 4.2 V → 3.0 V Li-ion discharge curve.',
    pins: [
      { id: 'vin', label: 'VIN', direction: 'power', position: { x: -0.62, y: 0.14, z: -0.24 } },
      { id: 'gnd_in', label: 'GND (IN)', direction: 'ground', position: { x: -0.62, y: 0.14, z: 0.24 } },
      { id: 'vout', label: 'VOUT 3.3V', direction: 'power', position: { x: 0.62, y: 0.14, z: -0.24 } },
      { id: 'gnd_out', label: 'GND (OUT)', direction: 'ground', position: { x: 0.62, y: 0.14, z: 0.24 } },
    ],
    model: { type: 'procedural', generator: 'buck-boost-3v3' },
    boundingBox: { min: { x: -0.7, y: 0, z: -0.42 }, max: { x: 0.7, y: 0.38, z: 0.42 } },
    tags: ['regulator', 'buck-boost', '3.3v', 'power', 'smartgrip'],
    specs: [
      { label: 'Input Range', value: '2.5 V – 5.5 V DC' },
      { label: 'Output', value: 'Regulated 3.3 V DC (stable ADC reference)' },
    ],
  },
  {
    id: 'slide-switch',
    name: 'ON/OFF Slide Switch',
    shortLabel: 'Power Switch',
    category: 'power',
    description: 'Miniature SPDT slide switch isolating TP4056 protected OUT+ from the 3.3 V buck-boost regulator for clean shutdown and safe USB-C charging.',
    pins: [
      { id: 'com', label: 'COM (OUT+)', direction: 'power', position: { x: 0, y: 0.08, z: 0.2 } },
      { id: 'on', label: 'ON (to VIN)', direction: 'power', position: { x: 0.26, y: 0.08, z: 0.2 } },
    ],
    model: { type: 'procedural', generator: 'slide-switch' },
    boundingBox: { min: { x: -0.42, y: 0, z: -0.24 }, max: { x: 0.42, y: 0.42, z: 0.24 } },
    interactive: true,
    tags: ['switch', 'power', 'smartgrip'],
    specs: [
      { label: 'Type', value: 'SPDT Panel Slide Switch (SS-12D00)' },
    ],
  },
  {
    id: 'grip-enclosure',
    name: '3D-Printed Grip Enclosure',
    shortLabel: 'Grip Shell',
    category: 'connector',
    description: 'Ergonomic two-piece 3D-printed PLA handheld enclosure housing the ESP32-C3, electronics tray, top RGB diffuser window, and rear 18650 bay.',
    pins: [],
    model: { type: 'procedural', generator: 'grip-enclosure' },
    boundingBox: { min: { x: -1.6, y: 0, z: -2.4 }, max: { x: 1.6, y: 2.2, z: 2.4 } },
    tags: ['enclosure', '3d-printed', 'ergonomic', 'smartgrip'],
    specs: [
      { label: 'Material', value: 'Matte PLA 3D-printed split shell' },
    ],
  },
  {
    id: 'eva-padding',
    name: 'EVA Grip Padding',
    shortLabel: 'EVA Pads',
    category: 'connector',
    description: 'Contoured closed-cell EVA foam finger pads that distribute palm/finger force evenly across the three round FSR sensing discs.',
    pins: [],
    model: { type: 'procedural', generator: 'eva-padding' },
    boundingBox: { min: { x: -0.7, y: 0, z: -1.8 }, max: { x: 0.7, y: 0.35, z: 1.8 } },
    interactive: true,
    tags: ['eva', 'padding', 'ergonomic', 'smartgrip'],
    specs: [
      { label: 'Zones', value: '3 finger contours (Index, Middle, Ring)' },
    ],
  },
  {
    id: 'rgb-led-ca',
    name: '4-Pin Common-Anode RGB LED',
    shortLabel: 'RGB LED (CA)',
    category: 'led',
    description: '5 mm 4-pin Common-Anode RGB LED: longest pin connects to +3.3 V; R, G, and B cathodes connect via 220 Ω resistors to active-LOW PWM GPIOs.',
    pins: [
      { id: 'r', label: 'Red Cathode (−)', direction: 'input', position: { x: -0.33, y: 0.04, z: 0 } },
      { id: 'anode', label: 'Common Anode (+3.3V)', direction: 'power', position: { x: -0.11, y: 0.04, z: 0 } },
      { id: 'g', label: 'Green Cathode (−)', direction: 'input', position: { x: 0.11, y: 0.04, z: 0 } },
      { id: 'b', label: 'Blue Cathode (−)', direction: 'input', position: { x: 0.33, y: 0.04, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'rgb-led-ca' },
    boundingBox: { min: { x: -0.42, y: 0, z: -0.42 }, max: { x: 0.42, y: 1.15, z: 0.42 } },
    tags: ['led', 'rgb', 'common-anode', 'pwm', 'smartgrip'],
    specs: [
      { label: 'Topology', value: 'Common Anode (+3.3 V, active-LOW PWM)' },
      { label: 'Resistors', value: '1× 220 Ω per cathode (R, G, B)' },
    ],
  },
  {
    id: 'mpu6050-module',
    name: 'MPU6050 GY-521 6-DOF IMU',
    shortLabel: 'MPU6050 IMU',
    category: 'sensor',
    description: '3-axis accelerometer + 3-axis gyroscope MEMS IMU over I2C. Strap AD0 to GND for 0x68 (Thigh) or 3.3 V for 0x69 (Shin).',
    pins: [
      { id: 'vcc', label: 'VCC (3.3V)', direction: 'power', position: { x: -0.48, y: 0.16, z: 0.44 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: -0.24, y: 0.16, z: 0.44 } },
      { id: 'scl', label: 'SCL', direction: 'input', position: { x: 0, y: 0.16, z: 0.44 } },
      { id: 'sda', label: 'SDA', direction: 'bidirectional', position: { x: 0.24, y: 0.16, z: 0.44 } },
      { id: 'ad0', label: 'AD0 (Addr)', direction: 'input', position: { x: 0.48, y: 0.16, z: 0.44 } },
    ],
    model: { type: 'procedural', generator: 'mpu6050-module' },
    boundingBox: { min: { x: -0.76, y: 0, z: -0.6 }, max: { x: 0.76, y: 0.32, z: 0.6 } },
    interactive: true,
    tags: ['imu', 'mpu6050', 'accelerometer', 'gyroscope', 'i2c', 'genu-flex'],
    specs: [
      { label: 'I2C Address', value: '0x68 (AD0=GND) or 0x69 (AD0=3.3V)' },
      { label: 'Axes', value: '6-DOF (±2g Accel · ±250°/s Gyro)' },
    ],
  },
  {
    id: 'as5600-module',
    name: 'AS5600 Magnetic Rotary Sensor',
    shortLabel: 'AS5600',
    category: 'sensor',
    description: '12-bit contactless Hall-effect magnetic rotary position sensor (I2C 0x36). Pairs with a diametrically magnetized magnet to map Levels 1–12.',
    pins: [
      { id: 'vcc', label: 'VDD (3.3V)', direction: 'power', position: { x: -0.48, y: 0.16, z: 0.54 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: -0.24, y: 0.16, z: 0.54 } },
      { id: 'dir', label: 'DIR', direction: 'input', position: { x: 0, y: 0.16, z: 0.54 } },
      { id: 'scl', label: 'SCL', direction: 'input', position: { x: 0.24, y: 0.16, z: 0.54 } },
      { id: 'sda', label: 'SDA', direction: 'bidirectional', position: { x: 0.48, y: 0.16, z: 0.54 } },
    ],
    model: { type: 'procedural', generator: 'as5600-module' },
    boundingBox: { min: { x: -0.72, y: 0, z: -0.72 }, max: { x: 0.72, y: 0.52, z: 0.72 } },
    interactive: true,
    tags: ['as5600', 'magnetic', 'rotary', 'encoder', 'i2c', 'genu-flex'],
    specs: [
      { label: 'I2C Address', value: '0x36 (12-bit RAW_ANGLE reg 0x0B/0x0C)' },
      { label: 'Magnet', value: 'Requires diametrically magnetized N/S disc (MD=1)' },
    ],
  },
  {
    id: 'diametric-magnet',
    name: 'Diametrically Magnetized N52 Magnet',
    shortLabel: 'Diametric Magnet',
    category: 'sensor',
    description: 'Ø6 × 2.5 mm N52 disc magnetized across its diameter (North/South halves) mounted coaxially on the resistance knob shaft over AS5600.',
    pins: [],
    model: { type: 'procedural', generator: 'diametric-magnet' },
    boundingBox: { min: { x: -0.25, y: 0, z: -0.25 }, max: { x: 0.25, y: 0.22, z: 0.25 } },
    tags: ['magnet', 'diametric', 'as5600', 'genu-flex'],
    specs: [
      { label: 'Magnetization', value: 'Diametric (N/S across diameter, 1.5 mm air gap)' },
    ],
  },
  {
    id: 'capacitor-100uf',
    name: '100 µF Electrolytic Capacitor',
    shortLabel: '100 µF Cap',
    category: 'passive',
    description: '100 µF / 16 V radial electrolytic bulk capacitor across 3.3 V & GND to absorb ESP32-C3 Wi-Fi TX current spikes.',
    pins: [
      { id: 'pos', label: 'Positive (+)', direction: 'power', position: { x: -0.137, y: 0.04, z: 0 } },
      { id: 'neg', label: 'Negative (−)', direction: 'ground', position: { x: 0.137, y: 0.04, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'capacitor-100uf' },
    boundingBox: { min: { x: -0.26, y: 0, z: -0.26 }, max: { x: 0.26, y: 0.68, z: 0.26 } },
    tags: ['capacitor', 'electrolytic', 'decoupling', 'power', 'genu-flex'],
    specs: [
      { label: 'Rating', value: '100 µF 16 V Radial · Stripe = Negative' },
    ],
  },
  {
    id: 'capacitor-100nf',
    name: '0.1 µF Ceramic Decoupling Capacitor',
    shortLabel: '0.1 µF Cap',
    category: 'passive',
    description: '100 nF (104) ceramic bypass capacitor filtering high-frequency switching noise on the 3.3 V rail and ADC divider node.',
    pins: [
      { id: 'a', label: 'Lead A', direction: 'bidirectional', position: { x: -0.137, y: 0.04, z: 0 } },
      { id: 'b', label: 'Lead B', direction: 'bidirectional', position: { x: 0.137, y: 0.04, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'capacitor-100nf' },
    boundingBox: { min: { x: -0.22, y: 0, z: -0.18 }, max: { x: 0.22, y: 0.52, z: 0.18 } },
    tags: ['capacitor', 'ceramic', '104', 'decoupling', 'genu-flex'],
    specs: [
      { label: 'Rating', value: '0.1 µF (104) 50 V MLCC Non-Polarized' },
    ],
  },
  {
    id: 'genu-enclosure',
    name: 'GENU-Flex 3D-Printed Enclosure',
    shortLabel: 'GENU Enclosure',
    category: 'connector',
    description: 'Two-piece 3D-printed electronics housing (proposed educational internal 155 × 38 × 42 mm) with OLED window, button bezel, USB-C slot, and switch cutout.',
    pins: [],
    model: { type: 'procedural', generator: 'genu-enclosure' },
    boundingBox: { min: { x: -0.85, y: 0, z: -0.25 }, max: { x: 0.85, y: 0.5, z: 0.25 } },
    tags: ['enclosure', '3d-printed', 'genu-flex'],
    specs: [
      { label: 'Dimensions', value: 'Proposed internal 155 × 38 × 42 mm (PLA/PETG)' },
    ],
  },
  {
    id: 'knee-brace-assembly',
    name: 'Knee Rehabilitation Frame & Straps',
    shortLabel: 'Knee Brace',
    category: 'actuator',
    description: 'Dual-upright anodized aluminum knee exoskeleton with rotary hinge, 12-level mechanical resistance dial, and thigh/shin neoprene mounting straps.',
    pins: [],
    model: { type: 'procedural', generator: 'knee-brace-assembly' },
    boundingBox: { min: { x: -2.4, y: 0, z: -0.8 }, max: { x: 2.4, y: 3.2, z: 0.8 } },
    interactive: true,
    tags: ['knee', 'brace', 'rehabilitation', 'mechanical', 'genu-flex'],
    specs: [
      { label: 'Articulation', value: '0°–135° Knee Flexion · 12-Level Mechanical Dial' },
    ],
  },
  // ============================================================================
  // GENU-Flex V1 IoT Lab Hardware Expansion (+5 devices)
  // ============================================================================
  {
    id: 'lipo-battery-3v7',
    name: '3.7V Li-Po Pouch Battery (1000 mAh)',
    shortLabel: 'Li-Po 3.7V',
    category: 'power',
    description: '3.7 V nominal (3.0–4.2 V) single-cell lithium-polymer pouch battery with JST-PH pigtail. Never wire raw 4.2 V into ESP32 3V3 or GPIO; measure through VBAT Divider or regulate via TP4056 + 3.3 V Buck-Boost.',
    pins: [
      { id: 'pos', label: 'VBAT + (3.7V)', direction: 'power', position: { x: -0.14, y: 0.14, z: 0.88 } },
      { id: 'neg', label: 'GND (−)', direction: 'ground', position: { x: 0.14, y: 0.14, z: 0.88 } },
    ],
    model: { type: 'procedural', generator: 'lipo-battery-3v7' },
    boundingBox: { min: { x: -0.68, y: 0, z: -0.78 }, max: { x: 0.68, y: 0.36, z: 0.96 } },
    tags: ['battery', 'lipo', '3.7v', 'power', 'genu-flex'],
    specs: [
      { label: 'Voltage', value: '3.7 V nominal (4.2 V full / 3.0 V cutoff)' },
      { label: 'Safety', value: 'Route via 100k/100k VBAT Divider for ADC or TP4056 + 3.3V Reg' },
    ],
  },
  {
    id: 'vbat-divider-module',
    name: 'VBAT 100kΩ/100kΩ ADC Voltage Divider',
    shortLabel: 'VBAT Divider',
    category: 'power',
    description: 'Precision 1:1 resistor divider (100 kΩ / 100 kΩ + 0.1 µF filter) scaling 3.0–4.2 V Li-Po voltage down to safe 1.5–2.1 V for ESP32 12-bit ADC1.',
    pins: [
      { id: 'vbat_in', label: 'VBAT IN', direction: 'power', position: { x: -0.34, y: 0.14, z: 0.36 } },
      { id: 'vout_adc', label: 'VOUT ADC (VBAT/2)', direction: 'output', position: { x: 0, y: 0.14, z: 0.36 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.34, y: 0.14, z: 0.36 } },
    ],
    model: { type: 'procedural', generator: 'vbat-divider-module' },
    boundingBox: { min: { x: -0.58, y: 0, z: -0.48 }, max: { x: 0.58, y: 0.28, z: 0.48 } },
    tags: ['vbat', 'divider', 'adc', 'battery-sense', 'genu-flex'],
    specs: [
      { label: 'Ratio', value: '100 kΩ / 100 kΩ (Vout = VBAT / 2)' },
      { label: 'Safe Output', value: '1.50 V – 2.10 V (< 3.3 V ADC limit, GND required!)' },
    ],
  },
  {
    id: 'emergency-release-switch',
    name: 'Emergency Release Micro Switch',
    shortLabel: 'E-Release',
    category: 'sensor',
    description: 'Mechanical quick-release limit micro-switch on the GENU-Flex knee brace hinge. Triggers an immediate EMERGENCY_RELEASE stop signal (Active-LOW) if pulled.',
    pins: [
      { id: 'sig', label: 'SIG (GPIO)', direction: 'output', position: { x: -0.28, y: 0.1, z: 0.42 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.28, y: 0.1, z: 0.42 } },
    ],
    model: { type: 'procedural', generator: 'emergency-release-switch' },
    boundingBox: { min: { x: -0.54, y: 0, z: -0.38 }, max: { x: 0.54, y: 0.48, z: 0.5 } },
    interactive: true,
    tags: ['emergency', 'switch', 'safety', 'genu-flex'],
    specs: [
      { label: 'Logic', value: 'Active-LOW with ESP32 INPUT_PULLUP' },
      { label: 'Response', value: 'Halts active training immediately on trigger' },
    ],
  },
  {
    id: 'hall-detent-sensor',
    name: 'A3144 Hall Detent Lock Sensor',
    shortLabel: 'Hall Detent',
    category: 'sensor',
    description: '3.3 V unipolar Hall-effect detent lock sensor verifying that the 12-level mechanical resistance dial is seated cleanly in a detent notch (prevents RESISTANCE_NOT_LOCKED).',
    pins: [
      { id: 'vcc', label: 'VCC (3.3V)', direction: 'power', position: { x: -0.28, y: 0.14, z: 0.42 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0, y: 0.14, z: 0.42 } },
      { id: 'out', label: 'OUT (LOCK)', direction: 'output', position: { x: 0.28, y: 0.14, z: 0.42 } },
    ],
    model: { type: 'procedural', generator: 'hall-detent-sensor' },
    boundingBox: { min: { x: -0.56, y: 0, z: -0.46 }, max: { x: 0.56, y: 0.34, z: 0.52 } },
    interactive: true,
    tags: ['hall', 'detent', 'lock', 'a3144', 'genu-flex'],
    specs: [
      { label: 'Supply', value: '3.3 V DC (open-drain output + 10 kΩ pull-up)' },
      { label: 'Function', value: 'Confirms mechanical resistance knob detent lock' },
    ],
  },
  {
    id: 'i2c-hub-4ch',
    name: '4-Channel 3.3V I2C Distribution Hub',
    shortLabel: 'I2C Hub 4ch',
    category: 'connector',
    description: '3.3 V 4-port I2C bus distribution board routing ESP32 SDA/SCL cleanly to Dual MPU6050 IMUs (0x68/0x69), AS5600 (0x36), and OLED SSD1306 (0x3C).',
    pins: [
      { id: 'vcc', label: 'VCC (3.3V)', direction: 'power', position: { x: -0.45, y: 0.14, z: 0.46 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: -0.15, y: 0.14, z: 0.46 } },
      { id: 'sda_in', label: 'SDA1 IN', direction: 'bidirectional', position: { x: 0.15, y: 0.14, z: 0.46 } },
      { id: 'scl_in', label: 'SCL1 IN', direction: 'input', position: { x: 0.45, y: 0.14, z: 0.46 } },
      { id: 'sda_out', label: 'SDA2 OUT', direction: 'bidirectional', position: { x: -0.18, y: 0.14, z: -0.46 } },
      { id: 'scl_out', label: 'SCL2 OUT', direction: 'output', position: { x: 0.18, y: 0.14, z: -0.46 } },
    ],
    model: { type: 'procedural', generator: 'i2c-hub-4ch' },
    boundingBox: { min: { x: -0.78, y: 0, z: -0.6 }, max: { x: 0.78, y: 0.3, z: 0.6 } },
    tags: ['i2c', 'hub', 'bus', 'splitter', 'genu-flex'],
    specs: [
      { label: 'Channels', value: '4 parallel 3.3 V I2C ports (SDA/SCL pass-through)' },
      { label: 'Addresses', value: 'Supports 0x68, 0x69, 0x36, 0x3C simultaneously' },
    ],
  },
]

const registryMap = new Map<string, RichComponentDefinition>(
  COMPONENT_DEFINITIONS.map((def) => [def.id, def]),
)

export const componentRegistry = {
  definitions: registryMap,
  all(): RichComponentDefinition[] {
    return Array.from(registryMap.values())
  },
  get(id: string): RichComponentDefinition | undefined {
    return registryMap.get(id)
  },
  getByCategory(category: ComponentCategory): RichComponentDefinition[] {
    return this.all().filter((d) => d.category === category)
  },
  register(def: RichComponentDefinition): void {
    registryMap.set(def.id, def)
  },
}

/**
 * Real-Time Electrical Rules Checker (ERC) for Free IoT Wiring & Sandbox Mode.
 * Detects short circuits, 5V overvoltage on 3.3V pins, LEDs missing current-limiting resistors,
 * reversed polarity, input-only GPIO misuse, strapping/UART pin conflicts, duplicate GPIO drivers,
 * and incomplete power/ground return paths.
 */

import type { ComponentInstance } from './types.ts'
import type { SceneWireSpec } from './circuitGraph.ts'
import {
  componentRegistry,
  getBreadboardHoleNetKey,
  getBreadboardPinContacts,
} from './componentRegistry.ts'
import { type Esp32Variant, findBoardPin, normalizePinId } from './esp32Pinout.ts'

export type FaultSeverity = 'error' | 'warning'

export type FaultCode =
  | 'short-circuit'
  | 'overvoltage'
  | 'missing-resistor'
  | 'reverse-polarity'
  | 'input-only-pin'
  | 'strapping-pin'
  | 'uart-conflict'
  | 'pin-conflict'
  | 'missing-ground'
  | 'missing-power'
  | 'variant-invalid-pin'
  | 'self-loop'

export interface CircuitFault {
  id: string
  code: FaultCode
  severity: FaultSeverity
  title: string
  message: string
  wireIds: string[]
  componentIds: string[]
}

export interface ElectricalCheckResult {
  safeToPower: boolean
  errorCount: number
  warningCount: number
  faults: CircuitFault[]
  faultyWireIds: string[]
}

function isEsp32(comp: ComponentInstance | undefined): boolean {
  return comp?.definitionId === 'esp32'
}

function isBreadboard(comp: ComponentInstance | undefined): boolean {
  return comp?.definitionId === 'breadboard'
}

/**
 * Resolve a breadboard hole ID (e.g. 'a12', 'top_neg5', 'bot_pos10') into its electrically joined net key.
 * - Rail rows run the full length of the breadboard (top_neg, top_pos, bot_neg, bot_pos)
 * - Terminal columns join a-e together and f-j together per column
 */
function breadboardNetKey(compId: string, pinId: string): string {
  return getBreadboardHoleNetKey(compId, pinId)
}

function pinNodeKey(comp: ComponentInstance, pinId: string): string {
  if (isBreadboard(comp)) return breadboardNetKey(comp.id, pinId)
  if (isEsp32(comp)) return `${comp.id}:${normalizePinId(pinId)}`
  return `${comp.id}:${pinId}`
}

function isGroundPinName(pinId: string): boolean {
  const u = pinId.toUpperCase()
  return u === 'GND' || u === 'GND_L' || u === 'GND_R' || u === 'NEG' || u === 'CATHODE' || u === 'K'
}

function isPowerPinName(pinId: string): boolean {
  const u = pinId.toUpperCase()
  return u === 'VCC' || u === '3V3' || u === 'VIN' || u === '5V' || u === '12V' || u === 'POS' || u === 'ANODE' || u === 'A'
}

function is5VPin(comp: ComponentInstance, pinId: string): boolean {
  if (isEsp32(comp)) {
    const norm = normalizePinId(pinId)
    return norm === 'VIN' || norm === '5V'
  }
  return false
}

function is3V3Pin(comp: ComponentInstance, pinId: string): boolean {
  if (isEsp32(comp)) {
    return normalizePinId(pinId) === '3V3'
  }
  return false
}

function isEsp32GndPin(comp: ComponentInstance, pinId: string): boolean {
  if (isEsp32(comp)) {
    const norm = normalizePinId(pinId)
    return norm === 'GND' || norm === 'GND_L' || norm === 'GND_R'
  }
  return false
}

function isEsp32GpioPin(comp: ComponentInstance, pinId: string): boolean {
  if (!isEsp32(comp)) return false
  const norm = normalizePinId(pinId)
  return /^\d+$/.test(norm)
}

const ACTIVE_POWERED_MODULES = new Set([
  'ultrasonic',
  'oled',
  'lcd',
  'servo',
  'h-bridge',
  'relay',
  'neopixel-ring',
  'ir-sensor',
  'mpu6050-module',
  'as5600-module',
  'hall-detent-sensor',
  'i2c-hub-4ch',
])

const I2C_BUS_MODULES = new Set([
  'oled',
  'lcd',
  'mpu6050-module',
  'as5600-module',
  'i2c-hub-4ch',
])

const OUTPUT_ACTUATORS = new Set([
  'led',
  'rgb-led',
  'rgb-led-ca',
  'servo',
  'buzzer',
  'relay',
  'dc-motor',
  'h-bridge',
  'neopixel-ring',
  'water-pump',
  'stepper',
  'solar-panel',
  'ao3400-mosfet',
  'coin-vibe-motor',
])

const FIVE_VOLT_TOLERANT_MODULES = new Set([
  'ultrasonic',
  'servo',
  'relay',
  'h-bridge',
  'neopixel-ring',
  'lcd',
  'water-pump',
  'dc-motor',
  'stepper',
  'solar-panel',
  'tp4056-module',
  'buck-boost-3v3',
])

/**
 * Union-Find for electrical connectivity across wires & breadboard internal strips.
 */
class NetUnionFind {
  parent = new Map<string, string>()

  find(x: string): string {
    if (!this.parent.has(x)) this.parent.set(x, x)
    const p = this.parent.get(x)!
    if (p !== x) {
      const root = this.find(p)
      this.parent.set(x, root)
      return root
    }
    return x
  }

  union(a: string, b: string) {
    const ra = this.find(a)
    const rb = this.find(b)
    if (ra !== rb) this.parent.set(ra, rb)
  }
}

export function checkElectricalRules(
  components: ComponentInstance[],
  wires: SceneWireSpec[],
  variant: Esp32Variant = 'esp32-wroom-32',
): ElectricalCheckResult {
  const byId = new Map(components.map((c) => [c.id, c]))
  const faults: CircuitFault[] = []
  const uf = new NetUnionFind()

  // Track wires attached to each net node
  const nodeWires = new Map<string, string[]>()
  const addNodeWire = (node: string, wireId: string) => {
    const list = nodeWires.get(node) ?? []
    list.push(wireId)
    nodeWires.set(node, list)
  }

  // 1. Build electrical nets from wires + check self-loops and variant pins
  const espGpioDrivers = new Map<string, Array<{ wireId: string; targetCompId: string; targetDef: string }>>()

  for (const w of wires) {
    const fromComp = byId.get(w.fromComponentId)
    const toComp = byId.get(w.toComponentId)
    if (!fromComp || !toComp) continue

    const nA = pinNodeKey(fromComp, w.fromPinId)
    const nB = pinNodeKey(toComp, w.toPinId)

    if (nA === nB) {
      faults.push({
        id: `self-loop-${w.id}`,
        code: 'self-loop',
        severity: 'warning',
        title: 'ต่อสายวนเข้าจุดเดียวกัน (Self-Loop)',
        message: `สาย ${w.id} เชื่อมต่อขาเดียวกัน (${w.fromComponentId}.${w.fromPinId}) ไม่มีผลทางไฟฟ้า`,
        wireIds: [w.id],
        componentIds: [fromComp.id],
      })
      continue
    }

    uf.union(nA, nB)
    addNodeWire(nA, w.id)
    addNodeWire(nB, w.id)

    // Check ESP32 pin validity, strapping, UART, and input-only usage
    const pairs: Array<[ComponentInstance, string, ComponentInstance, string]> = [
      [fromComp, w.fromPinId, toComp, w.toPinId],
      [toComp, w.toPinId, fromComp, w.fromPinId],
    ]

    for (const [a, aPin, b, bPin] of pairs) {
      if (!isEsp32(a)) continue
      const normPin = normalizePinId(aPin)
      const spec = findBoardPin(variant, normPin)

      if (!spec) {
        faults.push({
          id: `variant-pin-${w.id}-${normPin}`,
          code: 'variant-invalid-pin',
          severity: 'error',
          title: `ขา ${aPin} ไม่มีบนบอร์ด ${variant}`,
          message: `บอร์ด ${variant} ไม่รองรับขา ${aPin} — กรุณาเลือกขา GPIO ที่มีอยู่จริงบนบอร์ด`,
          wireIds: [w.id],
          componentIds: [a.id, b.id],
        })
        continue
      }

      if (isEsp32GpioPin(a, aPin)) {
        // Track GPIO pin sharing
        if (!isBreadboard(b)) {
          const list = espGpioDrivers.get(`${a.id}:${normPin}`) ?? []
          list.push({ wireId: w.id, targetCompId: b.id, targetDef: b.definitionId })
          espGpioDrivers.set(`${a.id}:${normPin}`, list)
        }

        // Input-only GPIO wired to output actuator
        if (spec.inputOnly && OUTPUT_ACTUATORS.has(b.definitionId)) {
          faults.push({
            id: `input-only-${w.id}-${normPin}`,
            code: 'input-only-pin',
            severity: 'error',
            title: `ต่ออุปกรณ์ Output เข้าขา Input-Only (${spec.label})`,
            message: `${spec.label} เป็นขา Input-Only ไม่สามารถสั่งจ่ายสัญญาณ Output ให้ ${componentRegistry.get(b.definitionId)?.shortLabel ?? b.definitionId} ได้ — ย้ายไปใช้ขา GPIO อื่น เช่น GPIO 18, 19, 21`,
            wireIds: [w.id],
            componentIds: [a.id, b.id],
          })
        }

        // UART0 TX0 / RX0 warning (GPIO 1/3 on classic ESP32, GPIO 20/21 on ESP32-C3)
        if (
          (variant === 'esp32-wroom-32' && (normPin === '1' || normPin === '3')) ||
          (variant === 'esp32-c3' && (normPin === '20' || normPin === '21'))
        ) {
          faults.push({
            id: `uart-conflict-${w.id}-${normPin}`,
            code: 'uart-conflict',
            severity: 'warning',
            title: `ใช้ขา Serial USB (${spec.label})`,
            message: `ขา ${spec.label} ใช้สื่อสารกับ USB Serial Monitor และอัปโหลดโค้ด การต่ออุปกรณ์ที่ขานี้อาจทำให้แฟลชโค้ดไม่ผ่าน`,
            wireIds: [w.id],
            componentIds: [a.id, b.id],
          })
        }

        // Strapping pin warning (especially GPIO 12)
        if (spec.strapping && normPin === '12') {
          faults.push({
            id: `strapping-${w.id}-${normPin}`,
            code: 'strapping-pin',
            severity: 'warning',
            title: `ระวัง Strapping Pin (${spec.label})`,
            message: `GPIO 12 เป็นขา Boot Strapping หากถูกดึงเป็น HIGH ตอนเปิดเครื่อง ESP32 จะบูตไม่ขึ้น`,
            wireIds: [w.id],
            componentIds: [a.id, b.id],
          })
        }
      }

      // Direct 5V VIN to 3.3V-only component check
      if (is5VPin(a, aPin) && !isBreadboard(b) && !FIVE_VOLT_TOLERANT_MODULES.has(b.definitionId) && !isEsp32(b)) {
        if (b.definitionId === 'led' || b.definitionId === 'rgb-led' || b.definitionId === 'rgb-led-ca') {
          faults.push({
            id: `overvolt-led-${w.id}`,
            code: 'overvoltage',
            severity: 'error',
            title: 'ไฟเกิน 5V เข้า LED โดยตรง! (Overvoltage)',
            message: `ต่อ VIN (5V) เข้า ${b.id} โดยตรงจะทำให้ LED ไหม้ทันที — ควรต่อผ่านตัวต้านทาน 220–330 Ω หรือใช้ไฟ 3V3 ผ่านตัวต้านทาน`,
            wireIds: [w.id],
            componentIds: [a.id, b.id],
          })
        } else if (b.definitionId !== 'resistor') {
          faults.push({
            id: `overvolt-3v3-${w.id}`,
            code: 'overvoltage',
            severity: 'error',
            title: `จ่ายไฟ 5V เข้าอุปกรณ์ 3.3V (${componentRegistry.get(b.definitionId)?.shortLabel ?? b.definitionId})`,
            message: `ขา VIN จ่ายไฟ 5V ซึ่งสูงเกินพิกัด 3.3V ของ ${b.id} (${bPin}) — กรุณาย้ายไปต่อขา 3V3`,
            wireIds: [w.id],
            componentIds: [a.id, b.id],
          })
        }
      }
    }
  }

  // 1b. Union physical through-hole breadboard socket contacts (parts plugged directly into breadboard holes)
  const bbContacts = getBreadboardPinContacts(components)
  for (const contact of bbContacts) {
    uf.union(
      pinNodeKey(contact.component, contact.pinId),
      breadboardNetKey(contact.breadboardId, contact.holeId),
    )
  }

  // 1c. Bridge I2C pass-through pins on 4-channel I2C hubs (sda_in <-> sda_out, scl_in <-> scl_out)
  for (const comp of components) {
    if (comp.definitionId === 'i2c-hub-4ch') {
      uf.union(`${comp.id}:sda_in`, `${comp.id}:sda_out`)
      uf.union(`${comp.id}:scl_in`, `${comp.id}:scl_out`)
    }
  }

  // 2. Group all component pins into electrical nets
  const netMembers = new Map<string, Array<{ comp: ComponentInstance; pinId: string; nodeKey: string }>>()
  const registerNode = (comp: ComponentInstance, pinId: string) => {
    const key = pinNodeKey(comp, pinId)
    const root = uf.find(key)
    const list = netMembers.get(root) ?? []
    if (!list.some((m) => m.comp.id === comp.id && m.pinId === pinId)) {
      list.push({ comp, pinId, nodeKey: key })
    }
    netMembers.set(root, list)
  }

  for (const w of wires) {
    const fromComp = byId.get(w.fromComponentId)
    const toComp = byId.get(w.toComponentId)
    if (fromComp) registerNode(fromComp, w.fromPinId)
    if (toComp) registerNode(toComp, w.toPinId)
  }

  // Helper: collect all wire IDs belonging to a net root
  const wiresInNet = (root: string): string[] => {
    const members = netMembers.get(root) ?? []
    const ids = new Set<string>()
    for (const m of members) {
      for (const wid of nodeWires.get(m.nodeKey) ?? []) ids.add(wid)
    }
    return Array.from(ids)
  }

  // Register breadboard-plugged pins into nets that actually have wires connected
  for (const contact of bbContacts) {
    const root = uf.find(pinNodeKey(contact.component, contact.pinId))
    if (wiresInNet(root).length > 0) {
      registerNode(contact.component, contact.pinId)
    }
  }

  // Identify power/ground/gpio roots
  const gndRoots = new Set<string>()
  const v33Roots = new Set<string>()
  const v5Roots = new Set<string>()
  const gpioRoots = new Map<string, string[]>() // root -> ['GPIO 18', ...]

  for (const [root, members] of netMembers.entries()) {
    for (const m of members) {
      if (isEsp32GndPin(m.comp, m.pinId)) gndRoots.add(root)
      if (is3V3Pin(m.comp, m.pinId)) v33Roots.add(root)
      if (is5VPin(m.comp, m.pinId)) v5Roots.add(root)
      if (isEsp32GpioPin(m.comp, m.pinId)) {
        const list = gpioRoots.get(root) ?? []
        list.push(`GPIO ${normalizePinId(m.pinId)}`)
        gpioRoots.set(root, list)
      }
    }
  }

  // 3. CRITICAL: Short-circuit detection (3V3-GND, VIN-GND, 3V3-VIN, 5V-GPIO)
  for (const root of gndRoots) {
    if (v33Roots.has(root)) {
      faults.push({
        id: `short-3v3-gnd-${root}`,
        code: 'short-circuit',
        severity: 'error',
        title: 'ไฟฟ้าลัดวงจร! 3V3 ชน GND (Short Circuit)',
        message: 'ตรวจพบการต่อขา 3V3 เข้ากับ GND โดยตรง จะทำให้เรกูเลเตอร์ AMS1117 ร้อนจัดและบอร์ดดับทันที — กรุณาถอดสายที่ลัดวงจรออก',
        wireIds: wiresInNet(root),
        componentIds: (netMembers.get(root) ?? []).map((m) => m.comp.id),
      })
    }
    if (v5Roots.has(root)) {
      faults.push({
        id: `short-5v-gnd-${root}`,
        code: 'short-circuit',
        severity: 'error',
        title: 'ไฟฟ้าลัดวงจร! VIN (5V) ชน GND (Short Circuit)',
        message: 'ตรวจพบการต่อไฟ 5V (VIN) ชนกับ GND โดยตรง เสี่ยงทำให้พอร์ต USB-C เสียหาย — กรุณาถอดสายที่ลัดวงจรออก',
        wireIds: wiresInNet(root),
        componentIds: (netMembers.get(root) ?? []).map((m) => m.comp.id),
      })
    }
  }

  for (const root of v5Roots) {
    if (v33Roots.has(root)) {
      faults.push({
        id: `short-5v-3v3-${root}`,
        code: 'overvoltage',
        severity: 'error',
        title: 'ไฟ 5V ชนราง 3.3V! (Power Rail Conflict)',
        message: 'ห้ามต่อขา VIN (5V) เข้ากับขา 3V3 โดยตรง จะทำให้ชิป ESP32 เสียหายถาวร',
        wireIds: wiresInNet(root),
        componentIds: (netMembers.get(root) ?? []).map((m) => m.comp.id),
      })
    }
    if (gpioRoots.has(root)) {
      const pins = gpioRoots.get(root)!.join(', ')
      faults.push({
        id: `overvolt-5v-gpio-${root}`,
        code: 'overvoltage',
        severity: 'error',
        title: `ไฟ 5V ย้อนเข้าขา ${pins}! (Overvoltage)`,
        message: `ขา GPIO ของ ESP32 รับแรงดันได้สูงสุด 3.3V เท่านั้น การต่อ VIN (5V) เข้า ${pins} จะทำให้ขา GPIO เสียหาย`,
        wireIds: wiresInNet(root),
        componentIds: (netMembers.get(root) ?? []).map((m) => m.comp.id),
      })
    }
  }

  // 4. Duplicate GPIO pin conflict (two non-I2C components driven on same GPIO)
  for (const [pinKey, drivers] of espGpioDrivers.entries()) {
    const uniqueTargets = new Set(drivers.map((d) => d.targetCompId))
    const pinNum = pinKey.split(':')[1]
    const allI2cTargets = drivers.every((d) => I2C_BUS_MODULES.has(d.targetDef))
    const isI2cBus = pinNum === '21' || pinNum === '22' || allI2cTargets
    if (uniqueTargets.size > 1 && !isI2cBus) {
      faults.push({
        id: `pin-conflict-${pinKey}`,
        code: 'pin-conflict',
        severity: 'error',
        title: `ต่ออุปกรณ์ซ้ำบนขา GPIO ${pinNum} (Pin Conflict)`,
        message: `มีอุปกรณ์ ${uniqueTargets.size} ชิ้นต่อเข้าขา GPIO ${pinNum} พร้อมกัน ซึ่งอาจเกิดสัญญาณชนกัน — ควรแยกใช้คนละขา GPIO`,
        wireIds: drivers.map((d) => d.wireId),
        componentIds: Array.from(uniqueTargets),
      })
    }
  }

  // 5. Per-component checks: LEDs without resistor, reversed polarity, missing GND/VCC, 5V via breadboard
  for (const comp of components) {
    if (isEsp32(comp) || isBreadboard(comp) || comp.definitionId === 'resistor') continue

    // Find all nets connected to this component's pins (both direct wires and breadboard socket contacts with live wires)
    const compPins = new Map<string, string>() // pinId -> netRoot
    for (const w of wires) {
      if (w.fromComponentId === comp.id) {
        compPins.set(w.fromPinId, uf.find(pinNodeKey(comp, w.fromPinId)))
      }
      if (w.toComponentId === comp.id) {
        compPins.set(w.toPinId, uf.find(pinNodeKey(comp, w.toPinId)))
      }
    }
    for (const contact of bbContacts) {
      if (contact.component.id !== comp.id) continue
      const root = uf.find(pinNodeKey(comp, contact.pinId))
      if (wiresInNet(root).length > 0 && !compPins.has(contact.pinId)) {
        compPins.set(contact.pinId, root)
      }
    }

    if (compPins.size === 0) continue

    // 5a-pre. 5V VIN routed via breadboard into a 3.3V-only module
    if (!FIVE_VOLT_TOLERANT_MODULES.has(comp.definitionId) && comp.definitionId !== 'led' && comp.definitionId !== 'rgb-led' && comp.definitionId !== 'rgb-led-ca') {
      for (const [pinId, root] of compPins.entries()) {
        if (v5Roots.has(root)) {
          faults.push({
            id: `overvolt-bb-3v3-${comp.id}-${pinId}`,
            code: 'overvoltage',
            severity: 'error',
            title: `จ่ายไฟ 5V เข้าอุปกรณ์ 3.3V (${componentRegistry.get(comp.definitionId)?.shortLabel ?? comp.id})`,
            message: `ไฟ 5V (VIN) ถูกส่งผ่านบอร์ดทดลองเข้าขา ${pinId} ของ ${comp.id} ซึ่งรองรับสูงสุด 3.3V — กรุณาย้ายไปใช้ราง 3V3`,
            wireIds: wiresInNet(root),
            componentIds: [comp.id],
          })
        }
      }
    }

    // 5a-smartgrip-1. Raw 18650 Li-ion cell (3.0–4.2V) MUST NOT connect directly to ESP32 3V3 or GPIO!
    if (comp.definitionId === 'battery-18650') {
      const posRoot = compPins.get('pos')
      if (posRoot && (v33Roots.has(posRoot) || gpioRoots.has(posRoot))) {
        faults.push({
          id: `raw-18650-3v3-${comp.id}`,
          code: 'overvoltage',
          severity: 'error',
          title: 'อันตราย! ต่อแบต 18650 (4.2V) เข้าขา 3V3/GPIO โดยตรง',
          message: 'แรงดันแบตเตอรี่ 18650 เต็มก้อนสูงถึง 4.2V เกินพิกัด 3.3V ของ ESP32 — ต้องต่อผ่าน TP4056 (OUT+/−) → สวิตช์ → เรกูเลเตอร์ 3.3V Buck-Boost ก่อนเสมอ',
          wireIds: wiresInNet(posRoot),
          componentIds: [comp.id],
        })
      }
    }

    // 5a-genuflex-v1-1. Raw 3.7V Li-Po cell (up to 4.2V) MUST NOT connect directly to ESP32 3V3 or GPIO/ADC!
    if (comp.definitionId === 'lipo-battery-3v7') {
      const posRoot = compPins.get('pos')
      if (posRoot && (v33Roots.has(posRoot) || gpioRoots.has(posRoot))) {
        faults.push({
          id: `raw-lipo-overvolt-${comp.id}`,
          code: 'overvoltage',
          severity: 'error',
          title: 'อันตราย! ต่อแบตเตอรี่ Li-Po (4.2V) เข้าขา 3V3/GPIO โดยตรง',
          message: 'แรงดัน Li-Po เต็มก้อนสูงถึง 4.2V เกินพิกัด 3.3V ของ ESP32 — หากวัดแบตให้ต่อผ่าน VBAT Divider (100kΩ/100kΩ) หรือจ่ายไฟผ่าน TP4056 + 3.3V Buck-Boost',
          wireIds: wiresInNet(posRoot),
          componentIds: [comp.id],
        })
      }
    }

    // 5a-genuflex-v1-2. VBAT 100kΩ/100kΩ divider MUST have GND reference; otherwise VOUT floats to full VBAT!
    if (comp.definitionId === 'vbat-divider-module') {
      const vbatRoot = compPins.get('vbat_in')
      const voutRoot = compPins.get('vout_adc')
      const gndRoot = compPins.get('gnd')
      const hasDividerSignal = Boolean(vbatRoot || voutRoot)
      const hasGnd = Boolean(gndRoot && gndRoots.has(gndRoot))
      if (hasDividerSignal && !hasGnd) {
        const relatedWires = [
          ...(vbatRoot ? wiresInNet(vbatRoot) : []),
          ...(voutRoot ? wiresInNet(voutRoot) : []),
        ]
        faults.push({
          id: `vbat-divider-no-gnd-${comp.id}`,
          code: 'missing-ground',
          severity: 'warning',
          title: `โมดูลแบ่งแรงดัน VBAT ยังไม่ได้ต่อ GND (${comp.id})`,
          message: 'หากไม่ต่อขา GND ร่วมกับ ESP32 วงจรแบ่งแรงดัน 100kΩ/100kΩ จะไม่ทำงานและส่งแรงดันแบตเตอรี่เต็ม 4.2V เข้าขา ADC โดยตรง!',
          wireIds: Array.from(new Set(relatedWires)),
          componentIds: [comp.id],
        })
      }
    }

    // 5a-smartgrip-2. 3V Coin Vibration Motor (~78 mA inductive) MUST NOT be driven directly from an ESP32 GPIO!
    if (comp.definitionId === 'coin-vibe-motor') {
      const posRoot = compPins.get('pos')
      const negRoot = compPins.get('neg')
      const badRoot = posRoot && gpioRoots.has(posRoot) ? posRoot : negRoot && gpioRoots.has(negRoot) ? negRoot : null
      if (badRoot) {
        faults.push({
          id: `motor-direct-gpio-${comp.id}`,
          code: 'overvoltage',
          severity: 'error',
          title: `ห้ามต่อมอเตอร์สั่นเข้าขา GPIO โดยตรง! (${comp.id})`,
          message: 'มอเตอร์สั่น 3V ดึงกระแส ~78 mA และมีแรงดันย้อน (Inductive Kickback) สูงเกินพิกัดขา GPIO (สูงสุด ~20–40 mA) — กรุณาขับผ่าน AO3400 N-MOSFET + 100 Ω/100 kΩ และคร่อมไดโอด 1N5819',
          wireIds: wiresInNet(badRoot),
          componentIds: [comp.id],
        })
      }
    }

    // 5a-smartgrip-3. Common-Anode RGB LED checks (polarity & per-channel series resistors)
    if (comp.definitionId === 'rgb-led-ca') {
      const anodeRoot = compPins.get('anode')
      const channelRoots = (['r', 'g', 'b'] as const)
        .map((ch) => compPins.get(ch))
        .filter((r): r is string => Boolean(r))

      if (anodeRoot && gndRoots.has(anodeRoot) && channelRoots.some((r) => v33Roots.has(r) || v5Roots.has(r) || gpioRoots.has(r))) {
        faults.push({
          id: `rgb-ca-reverse-${comp.id}`,
          code: 'reverse-polarity',
          severity: 'error',
          title: `ต่อขั้ว RGB Common-Anode กลับด้าน! (${comp.id})`,
          message: 'หลอดนี้เป็น Common-Anode ขายาวสุด (Anode +) ต้องต่อเข้าไฟ 3V3 ไม่ใช่ GND และขา R/G/B ต่อผ่าน 220 Ω ไปยัง GPIO แบบ Active-LOW',
          wireIds: [...wiresInNet(anodeRoot), ...channelRoots.flatMap((r) => wiresInNet(r))],
          componentIds: [comp.id],
        })
      }

      if (anodeRoot && (v33Roots.has(anodeRoot) || v5Roots.has(anodeRoot))) {
        const directCathode = channelRoots.find((r) => gpioRoots.has(r) || gndRoots.has(r))
        if (directCathode) {
          faults.push({
            id: `rgb-ca-no-resistor-${comp.id}`,
            code: 'missing-resistor',
            severity: 'error',
            title: `RGB LED ไม่มีตัวต้านทาน 220 Ω จำกัดกระแส! (${comp.id})`,
            message: 'กรุณาต่อตัวต้านทาน 220 Ω แยกทุกขา R, G, B ระหว่างหลอด RGB Common-Anode กับขา GPIO เพื่อป้องกันหลอดและขา ESP32 เสียหาย',
            wireIds: [...wiresInNet(anodeRoot), ...wiresInNet(directCathode)],
            componentIds: [comp.id],
          })
        }
      }
    }

    // 5a-genuflex-1. Polarized 100 µF electrolytic capacitor reverse polarity check
    if (comp.definitionId === 'capacitor-100uf') {
      const posRoot = compPins.get('pos')
      const negRoot = compPins.get('neg')
      if (posRoot && negRoot && gndRoots.has(posRoot) && (v33Roots.has(negRoot) || v5Roots.has(negRoot))) {
        faults.push({
          id: `ecap-reverse-${comp.id}`,
          code: 'reverse-polarity',
          severity: 'error',
          title: `ต่อขั้วตัวเก็บประจุ 100 µF กลับด้าน! (${comp.id})`,
          message: 'ตัวเก็บประจุ Electrolytic มีขั้ว — ขาบวก (+) ต้องต่อเข้า 3V3 และฝั่งแถบสีเงิน (−) ต้องต่อลง GND หากสลับขั้วอาจบวมหรือระเบิดได้',
          wireIds: [...wiresInNet(posRoot), ...wiresInNet(negRoot)],
          componentIds: [comp.id],
        })
      }
    }

    // 5a. LED checks (polarity & missing current-limiting resistor)
    if (comp.definitionId === 'led') {
      const anodeRoot = compPins.get('anode')
      const cathodeRoot = compPins.get('cathode')

      if (anodeRoot && cathodeRoot && anodeRoot === cathodeRoot) {
        faults.push({
          id: `led-short-${comp.id}`,
          code: 'short-circuit',
          severity: 'warning',
          title: `ขาบวกและขาลบของ LED (${comp.id}) ลัดถึงกัน`,
          message: 'ขา Anode (+) และ Cathode (−) ต่ออยู่บนรางเดียวกัน กระแสจะไม่ไหลผ่านตัว LED',
          wireIds: wiresInNet(anodeRoot),
          componentIds: [comp.id],
        })
      }

      // Reversed polarity: anode on GND, cathode on power/GPIO
      if (
        anodeRoot &&
        gndRoots.has(anodeRoot) &&
        cathodeRoot &&
        (v33Roots.has(cathodeRoot) || v5Roots.has(cathodeRoot) || gpioRoots.has(cathodeRoot))
      ) {
        faults.push({
          id: `led-reverse-${comp.id}`,
          code: 'reverse-polarity',
          severity: 'error',
          title: `ต่อขั้ว LED กลับด้าน! (${comp.id})`,
          message: 'ขา Anode (+) ต่ออยู่กับ GND และขา Cathode (−) ต่อกับไฟเลี้ยง/GPIO — LED จะไม่สว่าง กรุณาสลับขั้ว Anode (+) ไปฝั่งสัญญาณ และ Cathode (−) ลง GND',
          wireIds: [...wiresInNet(anodeRoot), ...wiresInNet(cathodeRoot)],
          componentIds: [comp.id],
        })
      }

      // Direct GPIO/3V3/5V -> LED -> GND with NO resistor in series
      if (
        anodeRoot &&
        cathodeRoot &&
        (v33Roots.has(anodeRoot) || v5Roots.has(anodeRoot) || gpioRoots.has(anodeRoot)) &&
        gndRoots.has(cathodeRoot)
      ) {
        // Check if a resistor is actually bridging either side (if anodeRoot is directly on ESP32 GPIO/power AND cathodeRoot is directly on GND, there is no resistor in series!)
        faults.push({
          id: `led-no-resistor-${comp.id}`,
          code: 'missing-resistor',
          severity: 'error',
          title: `LED ไม่มีตัวต้านทานจำกัดกระแส! (${comp.id})`,
          message: 'ต่อ LED ตรงระหว่างขา GPIO/ไฟเลี้ยง กับ GND โดยไม่ผ่านตัวต้านทาน (220–330 Ω) จะทำให้กระแสเกินและ LED หรือขา ESP32 เสียหายได้',
          wireIds: [...wiresInNet(anodeRoot), ...wiresInNet(cathodeRoot)],
          componentIds: [comp.id],
        })
      }
    }

    // 5b. Polarized active modules: reversed VCC/GND or missing power/ground
    if (ACTIVE_POWERED_MODULES.has(comp.definitionId)) {
      let hasV = false
      let hasG = false
      let reversed = false
      const relatedWires: string[] = []

      for (const [pinId, root] of compPins.entries()) {
        for (const wid of wiresInNet(root)) relatedWires.push(wid)
        if (isPowerPinName(pinId)) {
          hasV = v33Roots.has(root) || v5Roots.has(root)
          if (gndRoots.has(root)) reversed = true
        }
        if (isGroundPinName(pinId)) {
          hasG = gndRoots.has(root)
          if (v33Roots.has(root) || v5Roots.has(root)) reversed = true
        }
      }

      if (reversed) {
        faults.push({
          id: `mod-reverse-${comp.id}`,
          code: 'reverse-polarity',
          severity: 'error',
          title: `ต่อไฟเลี้ยงกลับขั้ว! (${componentRegistry.get(comp.definitionId)?.shortLabel ?? comp.id})`,
          message: `ตรวจพบการสลับสาย VCC กับ GND บนโมดูล ${comp.id} — อาจทำให้วงจรภายในโมดูลไหม้ทันที กรุณาตรวจสอบสายแดง (VCC) และสายดำ (GND)`,
          wireIds: Array.from(new Set(relatedWires)),
          componentIds: [comp.id],
        })
      } else {
        if (!hasG) {
          faults.push({
            id: `mod-no-gnd-${comp.id}`,
            code: 'missing-ground',
            severity: 'warning',
            title: `ยังไม่ได้ต่อสายกราวด์ GND (${componentRegistry.get(comp.definitionId)?.shortLabel ?? comp.id})`,
            message: `โมดูล ${comp.id} ยังไม่มีเส้นทางลง GND ร่วมกับ ESP32 — กรุณาต่อขา GND เพื่อปิดวงจร`,
            wireIds: Array.from(new Set(relatedWires)),
            componentIds: [comp.id],
          })
        }
        if (!hasV) {
          faults.push({
            id: `mod-no-vcc-${comp.id}`,
            code: 'missing-power',
            severity: 'warning',
            title: `ยังไม่ได้ต่อไฟเลี้ยง VCC/3V3 (${componentRegistry.get(comp.definitionId)?.shortLabel ?? comp.id})`,
            message: `โมดูล ${comp.id} ยังไม่ได้รับไฟเลี้ยงจาก 3V3 หรือ VIN — กรุณาต่อสายไฟเลี้ยงก่อนรันจำลอง`,
            wireIds: Array.from(new Set(relatedWires)),
            componentIds: [comp.id],
          })
        }
      }
    }
  }

  // 6. GENU-Flex Dual MPU6050 I2C Address Collision Check (0x68 vs 0x69 via AD0 pin)
  const wiredMpus: Array<{ comp: ComponentInstance; addrHex: '0x68' | '0x69'; wireIds: string[] }> = []
  for (const comp of components) {
    if (comp.definitionId !== 'mpu6050-module') continue
    const compPins = new Map<string, string>()
    for (const w of wires) {
      if (w.fromComponentId === comp.id) compPins.set(w.fromPinId, uf.find(pinNodeKey(comp, w.fromPinId)))
      if (w.toComponentId === comp.id) compPins.set(w.toPinId, uf.find(pinNodeKey(comp, w.toPinId)))
    }
    if (compPins.size === 0) continue
    const ad0Root = compPins.get('ad0')
    // GY-521 pulls AD0 low internally (0x68) unless strapped high to 3.3V (0x69)
    const addrHex: '0x68' | '0x69' = ad0Root && v33Roots.has(ad0Root) ? '0x69' : '0x68'
    const relatedWires = Array.from(
      new Set(Array.from(compPins.values()).flatMap((r) => wiresInNet(r))),
    )
    wiredMpus.push({ comp, addrHex, wireIds: relatedWires })
  }
  if (wiredMpus.length >= 2) {
    for (const targetAddr of ['0x68', '0x69'] as const) {
      const colliding = wiredMpus.filter((m) => m.addrHex === targetAddr)
      if (colliding.length >= 2) {
        faults.push({
          id: `i2c-mpu-collision-${targetAddr}`,
          code: 'pin-conflict',
          severity: 'error',
          title: `แอดเดรส I2C ของ MPU6050 ชนกัน! (${targetAddr} ซ้ำ ${colliding.length} ตัว)`,
          message:
            targetAddr === '0x68'
              ? 'MPU6050 ทั้งคู่ใช้แอดเดรส 0x68 พร้อมกัน (AD0 ลง GND หรือปล่อยลอย) — กรุณาต่อขา AD0 ของตัวที่ 2 เข้าไฟ 3V3 เพื่อเปลี่ยนเป็น 0x69'
              : 'MPU6050 ทั้งคู่ถูกต่อขา AD0 เข้า 3V3 (0x69 ซ้ำ) — กรุณาต่อขา AD0 ของตัวที่ 1 ลง GND (0x68) และตัวที่ 2 เข้า 3V3 (0x69)',
          wireIds: Array.from(new Set(colliding.flatMap((m) => m.wireIds))),
          componentIds: colliding.map((m) => m.comp.id),
        })
      }
    }
  }

  // Deduplicate faults by ID
  const uniqueFaults = Array.from(new Map(faults.map((f) => [f.id, f])).values())
  const errorCount = uniqueFaults.filter((f) => f.severity === 'error').length
  const warningCount = uniqueFaults.filter((f) => f.severity === 'warning').length
  const faultyWireIds = Array.from(
    new Set(uniqueFaults.filter((f) => f.severity === 'error').flatMap((f) => f.wireIds)),
  )

  return {
    safeToPower: errorCount === 0,
    errorCount,
    warningCount,
    faults: uniqueFaults,
    faultyWireIds,
  }
}

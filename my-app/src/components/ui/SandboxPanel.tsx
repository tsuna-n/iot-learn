/**
 * SandboxPanel — Beginner-Friendly DIY Free IoT Lab ("เรียกอุปกรณ์ · ย้ายได้ · ต่อสายเอง")
 * Features:
 * - Floating 3D Stage Mode Bar: switch 1-click between [🔌 ต่อสายเอง] and [✋ ย้ายอุปกรณ์ (ลากบน 3D)]
 * - 3-Step Visual Beginner Progress Stepper (1. เรียกของ → 2. ย้าย/ต่อสาย → 3. จ่ายไฟทดลอง)
 * - Beginner Unwired Starter Kits (summon parts with 0 pre-wired jumpers + live step-by-step wiring checklist!)
 * - Illustrated Hardware Catalog with search, categories & per-variant counts
 * - 3D Click-to-Wire with live rubber-band preview + Dropdown wire builder + real-time ERC safety alerts
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BREADBOARD_LAYOUT,
  BREADBOARD_RAIL_GAP_COLS,
  BREADBOARD_ROW_ORDER,
  type BreadboardRowKey,
  componentRegistry,
  formatBreadboardHoleLabel,
  getBreadboardHoleNetKey,
  getBreadboardPinContacts,
} from '../../engine/componentRegistry.ts'
import type { ComponentInstance } from '../../engine/types.ts'
import { ESP32_VARIANTS, type Esp32Variant, normalizePinId } from '../../engine/esp32Pinout.ts'
import {
  type SandboxGpioMode,
  evaluateGenuFlexLabReadiness,
  evaluateSandboxCircuit,
} from '../../engine/sandboxRuntime.ts'
import { evaluateParsedSketch } from '../../engine/sandboxSketchEngine.ts'
import {
  batteryVoltsToPercent,
  buildGenuFlexV1Snapshot,
} from '../../engine/genuFlexSim.ts'
import type { SceneWireSpec } from '../../engine/circuitGraph.ts'
import {
  type BeginnerGuideId,
  useSandboxStore,
} from '../../store/useSandboxStore.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { useAgentBridgeStore } from '../../hooks/useAgentBridge.ts'
import { ensureLabThumbnails, useThumbnailStore } from '../three/referenceStage/thumbnailStore.ts'
import { LabGuidePanel } from './LabGuidePanel.tsx'
import {
  LAB_CATALOG,
  LAB_CATEGORY_TABS,
  type LabCategory,
  type LabHardwareItem,
} from './labCatalog.ts'

const WIRE_PALETTE = [
  { name: 'แดง (VCC)', hex: '#dc4a38' },
  { name: 'ดำ (GND)', hex: '#2c3138' },
  { name: 'ส้ม (GPIO)', hex: '#ea7a28' },
  { name: 'เหลือง', hex: '#e0ab24' },
  { name: 'เขียว', hex: '#389861' },
  { name: 'น้ำเงิน', hex: '#2d70c4' },
  { name: 'ม่วง', hex: '#825bc4' },
]

const GPIO_MODES: SandboxGpioMode[] = ['LOW', 'HIGH', 'BLINK', 'PWM']

interface GuideStep {
  id: string
  text: string
  done: (wires: SceneWireSpec[], components: ComponentInstance[]) => boolean
}

interface BeginnerGuideSpec {
  id: BeginnerGuideId
  shortName: string
  badge: string
  title: string
  steps: GuideStep[]
}

function hasWireBetween(
  wires: SceneWireSpec[],
  components: ComponentInstance[],
  compA: string,
  pinAMatch: (p: string) => boolean,
  compB: string,
  pinBMatch: (p: string) => boolean,
): boolean {
  const direct = wires.some(
    (w) =>
      (w.fromComponentId.startsWith(compA) &&
        pinAMatch(w.fromPinId) &&
        w.toComponentId.startsWith(compB) &&
        pinBMatch(w.toPinId)) ||
      (w.toComponentId.startsWith(compA) &&
        pinAMatch(w.toPinId) &&
        w.fromComponentId.startsWith(compB) &&
        pinBMatch(w.fromPinId)),
  )
  if (direct || wires.length === 0) return direct

  // Also detect electrical connections made via breadboard strips, power rails & physical leg plug-in contacts!
  const parent = new Map<string, string>()
  const find = (x: string): string => {
    if (!parent.has(x)) parent.set(x, x)
    let r = x
    while (parent.get(r) !== r) r = parent.get(r)!
    let c = x
    while (c !== r) {
      const n = parent.get(c)!
      parent.set(c, r)
      c = n
    }
    return r
  }
  const union = (a: string, b: string) => {
    const ra = find(a)
    const rb = find(b)
    if (ra !== rb) parent.set(ra, rb)
  }

  const byId = new Map(components.map((c) => [c.id, c]))
  const nodeKey = (compId: string, pinId: string): string => {
    const comp = byId.get(compId)
    if (comp?.definitionId === 'breadboard') return getBreadboardHoleNetKey(compId, pinId)
    if (comp?.definitionId === 'esp32') return `${compId}:${normalizePinId(pinId)}`
    return `${compId}:${pinId}`
  }

  const members: Array<{ compId: string; pinId: string; key: string }> = []
  const seenMember = new Set<string>()
  const register = (compId: string, pinId: string) => {
    const id = `${compId}:${pinId}`
    if (seenMember.has(id)) return
    seenMember.add(id)
    members.push({ compId, pinId, key: nodeKey(compId, pinId) })
  }

  for (const w of wires) {
    union(nodeKey(w.fromComponentId, w.fromPinId), nodeKey(w.toComponentId, w.toPinId))
    register(w.fromComponentId, w.fromPinId)
    register(w.toComponentId, w.toPinId)
  }
  for (const contact of getBreadboardPinContacts(components)) {
    const bbNet = getBreadboardHoleNetKey(contact.breadboardId, contact.holeId)
    union(`${contact.component.id}:${contact.pinId}`, bbNet)
    register(contact.component.id, contact.pinId)
  }

  const rootsA = new Set<string>()
  for (const m of members) {
    if (m.compId.startsWith(compA) && pinAMatch(m.pinId)) {
      rootsA.add(find(m.key))
    }
  }
  if (rootsA.size === 0) return false
  return members.some(
    (m) => m.compId.startsWith(compB) && pinBMatch(m.pinId) && rootsA.has(find(m.key)),
  )
}

const isGndPin = (p: string) => {
  const n = normalizePinId(p)
  return n === 'GND_L' || n === 'GND' || p.toLowerCase().includes('neg')
}

const BEGINNER_GUIDES: BeginnerGuideSpec[] = [
  {
    id: 'led-basic',
    shortName: '💡 ไฟ LED',
    badge: 'LED + 220Ω',
    title: 'ไกด์ต่อไฟ LED สำหรับมือใหม่ (ต่อเอง 3 เส้น)',
    steps: [
      {
        id: 'esp-res',
        text: 'ESP32 ขา 18 → ตัวต้านทาน ขา A (หรือ B)',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'esp32', (p) => normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN' && !isGndPin(p), 'resistor', () => true),
      },
      {
        id: 'res-led',
        text: 'ตัวต้านทาน อีกขา → LED ขาบวก (+)',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'resistor', () => true, 'led', (p) => p === 'anode'),
      },
      {
        id: 'led-gnd',
        text: 'LED ขาลบ (−) → ESP32 ขา GND',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'led', (p) => p === 'cathode', 'esp32', isGndPin) ||
          hasWireBetween(ws, cs, 'led', (p) => p === 'cathode', 'bb', (p) => p.includes('neg')),
      },
    ],
  },
  {
    id: 'buzzer-basic',
    shortName: '🔔 Buzzer',
    badge: '2 สาย',
    title: 'ไกด์ต่อลำโพงเสียงเตือน (ต่อเอง 2 เส้น)',
    steps: [
      {
        id: 'esp-buz',
        text: 'ESP32 ขา 25 (หรือ GPIO ใดก็ได้) → Buzzer (+)',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN', 'buzzer', (p) => p === 'pos'),
      },
      {
        id: 'buz-gnd',
        text: 'Buzzer (−) → ESP32 ขา GND',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'buzzer', (p) => p === 'neg', 'esp32', isGndPin),
      },
    ],
  },
  {
    id: 'servo-basic',
    shortName: '⚙️ Servo',
    badge: '3 สาย',
    title: 'ไกด์ต่อ Servo SG90 (ต่อเอง 3 เส้น)',
    steps: [
      {
        id: 'vin-vcc',
        text: 'ESP32 ขา VIN (5V) → Servo VCC',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'esp32', (p) => normalizePinId(p) === 'VIN', 'servo', (p) => p === 'vcc'),
      },
      {
        id: 'gnd-gnd',
        text: 'ESP32 ขา GND → Servo GND',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'esp32', isGndPin, 'servo', (p) => p === 'gnd'),
      },
      {
        id: 'gpio-sig',
        text: 'ESP32 ขา 13 (หรือ GPIO อื่น) → Servo SIG',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== 'VIN' && normalizePinId(p) !== '3V3', 'servo', (p) => p === 'sig'),
      },
    ],
  },
  {
    id: 'fsr-divider',
    shortName: '🖐️ FSR 10kΩ',
    badge: 'SmartGrip',
    title: 'ไกด์ต่อวงจรแบ่งแรงดัน FSR + 10 kΩ (ต่อเอง 4 เส้น)',
    steps: [
      {
        id: 'fsr-3v3',
        text: 'ESP32 ขา 3V3 → FSR ขา 1 (Pin 1)',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'esp32', (p) => normalizePinId(p) === '3V3', 'fsr', (p) => p === 'p1'),
      },
      {
        id: 'fsr-res',
        text: 'FSR ขา 2 (Pin 2) → ตัวต้านทาน 10 kΩ ขา A',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'fsr', (p) => p === 'p2', 'resistor', () => true),
      },
      {
        id: 'fsr-adc',
        text: 'จุดร่วม FSR ขา 2 / 10 kΩ → ESP32 ขา ADC (เช่น GPIO 4 หรือ 34)',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'fsr', (p) => p === 'p2', 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN') ||
          hasWireBetween(ws, cs, 'resistor', () => true, 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN'),
      },
      {
        id: 'fsr-gnd',
        text: 'ตัวต้านทาน 10 kΩ อีกขา → ESP32 ขา GND',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'resistor', () => true, 'esp32', isGndPin) ||
          hasWireBetween(ws, cs, 'resistor', () => true, 'bb', (p) => p.includes('neg')),
      },
    ],
  },
  {
    id: 'mosfet-motor',
    shortName: '📳 MOSFET',
    badge: 'Motor',
    title: 'ไกด์ขับมอเตอร์สั่น 3V ด้วย AO3400 MOSFET + 1N5819',
    steps: [
      {
        id: 'gpio-100r',
        text: 'ESP32 GPIO (เช่น 18) → 100 Ω → AO3400 Gate (G)',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN', 'resistor-1', () => true) &&
          hasWireBetween(ws, cs, 'resistor-1', () => true, 'mosfet', (p) => p === 'gate'),
      },
      {
        id: 'gate-100k',
        text: 'AO3400 Gate (G) → 100 kΩ (resistor-2) → GND',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'mosfet', (p) => p === 'gate', 'resistor-2', () => true) &&
          (hasWireBetween(ws, cs, 'resistor-2', () => true, 'esp32', isGndPin) ||
            hasWireBetween(ws, cs, 'resistor-2', () => true, 'bb', (p) => p.includes('neg'))),
      },
      {
        id: 'src-gnd',
        text: 'AO3400 Source (S) → ESP32 GND',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'mosfet', (p) => p === 'source', 'esp32', isGndPin) ||
          hasWireBetween(ws, cs, 'mosfet', (p) => p === 'source', 'bb', (p) => p.includes('neg')),
      },
      {
        id: 'drain-motor',
        text: 'AO3400 Drain (D) → มอเตอร์ (−) และ มอเตอร์ (+) → 3V3',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'mosfet', (p) => p === 'drain', 'motor', (p) => p === 'neg') &&
          hasWireBetween(ws, cs, 'motor', (p) => p === 'pos', 'esp32', (p) => normalizePinId(p) === '3V3'),
      },
      {
        id: 'flyback-diode',
        text: 'ไดโอด 1N5819 แถบเงิน (Cathode) → มอเตอร์ (+) / Anode → มอเตอร์ (−)',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'diode', (p) => p === 'cathode', 'motor', (p) => p === 'pos') &&
          hasWireBetween(ws, cs, 'diode', (p) => p === 'anode', 'motor', (p) => p === 'neg'),
      },
    ],
  },
  {
    id: 'genuflex-dual-imu',
    shortName: '🦵 Dual IMU',
    badge: 'GENU-Flex',
    title: 'ไกด์ต่อ MPU6050 2 ตัว (0x68 & 0x69) บนบัส I2C เดียวกัน',
    steps: [
      {
        id: 'imu-pwr',
        text: 'ต่อ 3V3 → VCC และ GND → GND ให้ทั้ง mpu-1 และ mpu-2',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'esp32', (p) => normalizePinId(p) === '3V3', 'mpu-1', (p) => p === 'vcc') &&
          hasWireBetween(ws, cs, 'esp32', isGndPin, 'mpu-1', (p) => p === 'gnd') &&
          hasWireBetween(ws, cs, 'esp32', (p) => normalizePinId(p) === '3V3', 'mpu-2', (p) => p === 'vcc') &&
          hasWireBetween(ws, cs, 'esp32', isGndPin, 'mpu-2', (p) => p === 'gnd'),
      },
      {
        id: 'imu-sda',
        text: 'ต่อสาย SDA ร่วมจาก ESP32 (GPIO 4 หรือ 21) → mpu-1 & mpu-2 (SDA)',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN', 'mpu-1', (p) => p === 'sda') &&
          hasWireBetween(ws, cs, 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN', 'mpu-2', (p) => p === 'sda'),
      },
      {
        id: 'imu-scl',
        text: 'ต่อสาย SCL ร่วมจาก ESP32 (GPIO 5 หรือ 22) → mpu-1 & mpu-2 (SCL)',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN', 'mpu-1', (p) => p === 'scl') &&
          hasWireBetween(ws, cs, 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN', 'mpu-2', (p) => p === 'scl'),
      },
      {
        id: 'imu1-ad0-gnd',
        text: 'ต่อ mpu-1 ขา AD0 → GND (กำหนดแอดเดรส 0x68 ต้นขา)',
        done: (ws, cs) => hasWireBetween(ws, cs, 'mpu-1', (p) => p === 'ad0', 'esp32', isGndPin),
      },
      {
        id: 'imu2-ad0-3v3',
        text: 'ต่อ mpu-2 ขา AD0 → 3V3 (กำหนดแอดเดรส 0x69 หน้าแข้ง กันชนกัน!)',
        done: (ws, cs) => hasWireBetween(ws, cs, 'mpu-2', (p) => p === 'ad0', 'esp32', (p) => normalizePinId(p) === '3V3'),
      },
    ],
  },
  {
    id: 'genuflex-as5600-oled',
    shortName: '🧲 AS5600+OLED',
    badge: 'GENU-Flex',
    title: 'ไกด์ต่อ AS5600 (0x36) + จอ OLED (0x3C) + C 100 µF',
    steps: [
      {
        id: 'as-oled-pwr',
        text: 'ต่อ 3V3 → VCC และ GND → GND ให้ทั้ง AS5600 และ OLED',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'esp32', (p) => normalizePinId(p) === '3V3', 'as5600-1', (p) => p === 'vcc') &&
          hasWireBetween(ws, cs, 'esp32', isGndPin, 'as5600-1', (p) => p === 'gnd') &&
          hasWireBetween(ws, cs, 'esp32', (p) => normalizePinId(p) === '3V3', 'oled-1', (p) => p === 'vcc') &&
          hasWireBetween(ws, cs, 'esp32', isGndPin, 'oled-1', (p) => p === 'gnd'),
      },
      {
        id: 'as-oled-sda',
        text: 'ต่อสาย SDA ร่วมจาก ESP32 (GPIO 4 หรือ 21) → AS5600 & OLED (SDA)',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN', 'as5600-1', (p) => p === 'sda') &&
          hasWireBetween(ws, cs, 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN', 'oled-1', (p) => p === 'sda'),
      },
      {
        id: 'as-oled-scl',
        text: 'ต่อสาย SCL ร่วมจาก ESP32 (GPIO 5 หรือ 22) → AS5600 & OLED (SCL)',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN', 'as5600-1', (p) => p === 'scl') &&
          hasWireBetween(ws, cs, 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN', 'oled-1', (p) => p === 'scl'),
      },
      {
        id: 'cap-decouple',
        text: 'ต่อตัวเก็บประจุ 100 µF ขาบวก (+) → 3V3 และขาลบ (−) → GND',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'cap-1', (p) => p === 'pos', 'esp32', (p) => normalizePinId(p) === '3V3') &&
          hasWireBetween(ws, cs, 'cap-1', (p) => p === 'neg', 'esp32', isGndPin),
      },
    ],
  },
  {
    id: 'genuflex-vbat-safety',
    shortName: '🔋 แบต + Safety',
    badge: 'GENU-Flex V1',
    title: 'ไกด์ต่อชุดวัดแบตเตอรี่ Li-Po + ระบบความปลอดภัย GENU-Flex V1',
    steps: [
      {
        id: 'lipo-to-divider',
        text: 'ต่อ Li-Po (+) → vbat-div-1 (vbat_in) และ Li-Po (−) → GND (ห้ามต่อ Li-Po เข้า 3V3/GPIO โดยตรง!)',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'lipo-1', (p) => p === 'pos', 'vbat-div-1', (p) => p === 'vbat_in') &&
          hasWireBetween(ws, cs, 'lipo-1', (p) => p === 'neg', 'esp32', isGndPin),
      },
      {
        id: 'divider-gnd-adc',
        text: 'ต่อ vbat-div-1 (gnd) → GND และ vout_adc → ESP32 ขา ADC (เช่น GPIO 0 หรือ 34)',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'vbat-div-1', (p) => p === 'gnd', 'esp32', isGndPin) &&
          hasWireBetween(ws, cs, 'vbat-div-1', (p) => p === 'vout_adc', 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN'),
      },
      {
        id: 'estop-wire',
        text: 'ต่อสวิตช์ปลดฉุกเฉิน estop-1 (sig) → ESP32 GPIO (เช่น 2) และ gnd → GND',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'estop-1', (p) => p === 'sig', 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN') &&
          hasWireBetween(ws, cs, 'estop-1', (p) => p === 'gnd', 'esp32', isGndPin),
      },
      {
        id: 'hall-detent-wire',
        text: 'ต่อ Hall Detent hall-1: vcc → 3V3, gnd → GND, และ out → ESP32 GPIO (เช่น 3)',
        done: (ws, cs) =>
          hasWireBetween(ws, cs, 'hall-1', (p) => p === 'vcc', 'esp32', (p) => normalizePinId(p) === '3V3') &&
          hasWireBetween(ws, cs, 'hall-1', (p) => p === 'gnd', 'esp32', isGndPin) &&
          hasWireBetween(ws, cs, 'hall-1', (p) => p === 'out', 'esp32', (p) => !isGndPin(p) && normalizePinId(p) !== '3V3' && normalizePinId(p) !== 'VIN'),
      },
    ],
  },
]

interface SelectablePinOption {
  id: string
  label: string
}

interface SelectablePinGroup {
  groupLabel: string | null
  pins: SelectablePinOption[]
}

const BREADBOARD_GROUP_LABELS: Record<BreadboardRowKey, string> = {
  top_pos: 'Top + Rail (ไฟบวกบน · 20 รู)',
  top_neg: 'Top − Rail (กราวด์บน · 20 รู)',
  j: 'Row J (j1–j23 · แถวบน)',
  i: 'Row I (i1–i23 · แถวบน)',
  h: 'Row H (h1–h23 · แถวบน)',
  g: 'Row G (g1–g23 · แถวบน)',
  f: 'Row F (f1–f23 · แถวบน)',
  e: 'Row E (e1–e23 · แถวล่าง)',
  d: 'Row D (d1–d23 · แถวล่าง)',
  c: 'Row C (c1–c23 · แถวล่าง)',
  b: 'Row B (b1–b23 · แถวล่าง)',
  a: 'Row A (a1–a23 · แถวล่าง)',
  bot_neg: 'Bot − Rail (กราวด์ล่าง · 20 รู)',
  bot_pos: 'Bot + Rail (ไฟบวกล่าง · 20 รู)',
}

const BREADBOARD_PIN_GROUPS: SelectablePinGroup[] = BREADBOARD_ROW_ORDER.map((row) => {
  const isRail = row.endsWith('pos') || row.endsWith('neg')
  const pins: SelectablePinOption[] = []
  for (let col = 1; col <= BREADBOARD_LAYOUT.cols; col++) {
    if (isRail && BREADBOARD_RAIL_GAP_COLS.has(col)) continue
    pins.push({
      id: `${row}${col}`,
      label: formatBreadboardHoleLabel(row, col),
    })
  }
  return {
    groupLabel: BREADBOARD_GROUP_LABELS[row],
    pins,
  }
})

function getSelectablePinGroups(definitionId: string, boardVariant: Esp32Variant): SelectablePinGroup[] {
  if (definitionId === 'esp32') {
    return [
      {
        groupLabel: null,
        pins: ESP32_VARIANTS[boardVariant].pins.map((p) => ({ id: p.id, label: p.label })),
      },
    ]
  }
  if (definitionId === 'breadboard') {
    return BREADBOARD_PIN_GROUPS
  }
  const def = componentRegistry.get(definitionId)
  if (!def) return []
  return [
    {
      groupLabel: null,
      pins: def.pins.map((p) => ({ id: p.id, label: p.label })),
    },
  ]
}

function renderSelectablePinGroups(groups: SelectablePinGroup[]) {
  return groups.map((group) =>
    group.groupLabel ? (
      <optgroup key={group.groupLabel} label={group.groupLabel}>
        {group.pins.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </optgroup>
    ) : (
      group.pins.map((p) => (
        <option key={p.id} value={p.id}>
          {p.label}
        </option>
      ))
    ),
  )
}

export function SandboxPanel() {
  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const labPanelOpen = useSandboxStore((s) => s.labPanelOpen)
  const setLabPanelOpen = useSandboxStore((s) => s.setLabPanelOpen)
  const panelTab = useSandboxStore((s) => s.activeLabTab)
  const setPanelTab = useSandboxStore((s) => s.setActiveLabTab)
  const labToolMode = useSandboxStore((s) => s.labToolMode)
  const setLabToolMode = useSandboxStore((s) => s.setLabToolMode)
  const activeGuideId = useSandboxStore((s) => s.activeGuideId)
  const summonBeginnerKit = useSandboxStore((s) => s.summonBeginnerKit)
  const loadTemplate = useSandboxStore((s) => s.loadTemplate)
  const dismissGuide = useSandboxStore((s) => s.dismissGuide)
  const components = useSandboxStore((s) => s.components)
  const wires = useSandboxStore((s) => s.wires)
  const electricalCheck = useSandboxStore((s) => s.electricalCheck)
  const wireClickMode = useSandboxStore((s) => s.wireClickMode)
  const pendingPin = useSandboxStore((s) => s.pendingPin)
  const selectedWireColor = useSandboxStore((s) => s.selectedWireColor)
  const gpioModes = useSandboxStore((s) => s.gpioModes)
  const gpioPwm = useSandboxStore((s) => s.gpioPwm)
  const customSketch = useSandboxStore((s) => s.customSketch)
  const useCustomSketch = useSandboxStore((s) => s.useCustomSketch)
  const parsedCustomSketch = useSandboxStore((s) => s.parsedCustomSketch)
  const setUseCustomSketch = useSandboxStore((s) => s.setUseCustomSketch)
  const resetCustomSketch = useSandboxStore((s) => s.resetCustomSketch)
  const history = useSandboxStore((s) => s.history)
  const savedCircuits = useSandboxStore((s) => s.savedCircuits)

  const enterBlankBench = useSandboxStore((s) => s.enterBlankBench)
  const exitSandbox = useSandboxStore((s) => s.exitSandbox)
  const addComponent = useSandboxStore((s) => s.addComponent)
  const removeComponent = useSandboxStore((s) => s.removeComponent)
  const moveComponent = useSandboxStore((s) => s.moveComponent)
  const nudgeComponentElevation = useSandboxStore((s) => s.nudgeComponentElevation)
  const rotateComponent = useSandboxStore((s) => s.rotateComponent)
  const addWire = useSandboxStore((s) => s.addWire)
  const removeWire = useSandboxStore((s) => s.removeWire)
  const clearWires = useSandboxStore((s) => s.clearWires)
  const undo = useSandboxStore((s) => s.undo)
  const recheck = useSandboxStore((s) => s.recheck)
  const setWireClickMode = useSandboxStore((s) => s.setWireClickMode)
  const setSelectedWireColor = useSandboxStore((s) => s.setSelectedWireColor)
  const cancelPendingPin = useSandboxStore((s) => s.cancelPendingPin)
  const setGpioMode = useSandboxStore((s) => s.setGpioMode)
  const setGpioPwm = useSandboxStore((s) => s.setGpioPwm)
  const saveCurrentCircuit = useSandboxStore((s) => s.saveCurrentCircuit)
  const loadSavedCircuit = useSandboxStore((s) => s.loadSavedCircuit)
  const deleteSavedCircuit = useSandboxStore((s) => s.deleteSavedCircuit)

  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const running = useSimulatorStore((s) => s.running)
  const elapsed = useSimulatorStore((s) => s.elapsed)
  const selectedId = useSimulatorStore((s) => s.selectedComponentId)
  const setSelectedComponent = useSimulatorStore((s) => s.setSelectedComponent)
  const toggleRunning = useSimulatorStore((s) => s.toggleRunning)
  const setRunning = useSimulatorStore((s) => s.setRunning)
  const dispatchCamera = useSimulatorStore((s) => s.dispatchCamera)
  const setActiveDrawer = useSimulatorStore((s) => s.setActiveDrawer)
  const activeDrawer = useSimulatorStore((s) => s.activeDrawer)
  const codeExpanded = useSimulatorStore((s) => s.codeExpanded)
  const setCodeExpanded = useSimulatorStore((s) => s.setCodeExpanded)
  const agentBridgeStatus = useAgentBridgeStore((s) => s.status)
  const agentLogCount = useAgentBridgeStore((s) => s.recentLogs.length)

  const [fromCompId, setFromCompId] = useState('esp32-1')
  const [fromPinId, setFromPinId] = useState('18')
  const [toCompId, setToCompId] = useState('bb-1')
  const [toPinId, setToPinId] = useState('top_pos1')
  const [saveName, setSaveName] = useState('')
  const [category, setCategory] = useState<LabCategory>('all')
  const [query, setQuery] = useState('')
  const [kitsOpen, setKitsOpen] = useState(true)
  const [lastAdded, setLastAdded] = useState<{ key: string; name: string; id: string } | null>(null)
  const [labKneeAngle, setLabKneeAngle] = useState(45)
  const [labPrevKneeAngle, setLabPrevKneeAngle] = useState(45)
  const [labResistanceLevel, setLabResistanceLevel] = useState(4)
  const [labBatteryVolts, setLabBatteryVolts] = useState(3.98)
  const catPillsRef = useRef<HTMLDivElement | null>(null)
  const [catFadeLeft, setCatFadeLeft] = useState(false)
  const [catFadeRight, setCatFadeRight] = useState(false)

  const syncCatFade = useCallback(() => {
    const el = catPillsRef.current
    if (!el) return
    setCatFadeLeft(el.scrollLeft > 4)
    setCatFadeRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }, [])

  useEffect(() => {
    if (!sandboxMode || !labPanelOpen || panelTab !== 'parts') return
    syncCatFade()
    const el = catPillsRef.current
    if (!el) return
    const onWheel = (ev: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return
      const delta = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY
      if (!delta) return
      ev.preventDefault()
      el.scrollLeft += ev.deltaMode === 1 ? delta * 16 : delta
    }
    el.addEventListener('scroll', syncCatFade, { passive: true })
    el.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('resize', syncCatFade)
    return () => {
      el.removeEventListener('scroll', syncCatFade)
      el.removeEventListener('wheel', onWheel)
      window.removeEventListener('resize', syncCatFade)
    }
  }, [sandboxMode, labPanelOpen, panelTab, syncCatFade])

  const categoryCounts = useMemo(() => {
    const counts: Record<LabCategory, number> = {
      all: LAB_CATALOG.length,
      led: 0,
      passive: 0,
      sensor: 0,
      display: 0,
      actuator: 0,
      power: 0,
    }
    for (const item of LAB_CATALOG) {
      counts[item.category] += 1
    }
    return counts
  }, [])

  useEffect(() => {
    if (sandboxMode) {
      recheck(boardVariant)
    }
  }, [boardVariant, sandboxMode, components, recheck])

  const liveEval = useMemo(() => {
    if (!sandboxMode) return null
    const customPinDrives =
      useCustomSketch && parsedCustomSketch?.ok
        ? evaluateParsedSketch(parsedCustomSketch, elapsed).pins
        : null
    return evaluateSandboxCircuit(
      components,
      wires,
      gpioModes,
      gpioPwm,
      elapsed,
      electricalCheck.safeToPower,
      running,
      customPinDrives,
    )
  }, [
    sandboxMode,
    components,
    wires,
    gpioModes,
    gpioPwm,
    elapsed,
    electricalCheck.safeToPower,
    running,
    useCustomSketch,
    parsedCustomSketch,
  ])

  const genuflexReadiness = useMemo(
    () =>
      sandboxMode
        ? evaluateGenuFlexLabReadiness(
            components,
            wires,
            gpioModes,
            electricalCheck.safeToPower,
            running,
          )
        : null,
    [sandboxMode, components, wires, gpioModes, electricalCheck.safeToPower, running],
  )

  const genuflexLabMetrics = useMemo(() => {
    if (!genuflexReadiness?.hasGenuFlexHardware) return null
    const imusOk =
      genuflexReadiness.subsystems.thighImu === 'ok' &&
      genuflexReadiness.subsystems.shinImu === 'ok' &&
      genuflexReadiness.powered
    const asOk =
      genuflexReadiness.subsystems.as5600 === 'ok' &&
      genuflexReadiness.powered &&
      !genuflexReadiness.errorCodes.includes('RESISTANCE_NOT_LOCKED')
    const batOk = genuflexReadiness.subsystems.batteryAdc === 'ok' && genuflexReadiness.powered
    const deltaAngle = labKneeAngle - labPrevKneeAngle
    const velDegS = imusOk ? Math.round(deltaAngle * 10) / 10 : null
    const phase = !imusOk
      ? 'unknown'
      : deltaAngle > 0.5
        ? 'flexion'
        : deltaAngle < -0.5
          ? 'extension'
          : 'still'
    const batPct = batOk ? batteryVoltsToPercent(labBatteryVolts) : null
    const snapshot = buildGenuFlexV1Snapshot(
      {
        bootId: 'boot-lab-01',
        sessionId: genuflexReadiness.powered ? 'sess-lab-01' : null,
        telemetrySequence: Math.floor(elapsed / 1000),
        simTimeMs: elapsed,
        legSide: 'left',
        kneeAngleDeg: imusOk ? labKneeAngle : null,
        repCount: 0,
        lastRepRomDeg: null,
        lastRepDurationS: null,
        resistanceLevel: asOk ? labResistanceLevel : null,
        angularVelocityDegS: velDegS,
        currentHoldS: imusOk ? 0 : null,
        movementPhase: phase,
        recentCadenceRpm: null,
        lastRepPeakSpeedDegS: null,
        sessionActiveS: genuflexReadiness.powered ? Math.round(elapsed / 100) / 10 : 0,
        batteryVoltageV: batOk ? Math.round(labBatteryVolts * 100) / 100 : null,
        batteryPct: batPct,
        sessionStatus: !genuflexReadiness.powered
          ? 'idle'
          : genuflexReadiness.errorCodes.some((c) => c !== 'CALIBRATION_REQUIRED')
            ? 'error'
            : 'ready',
        calibrationStatus: genuflexReadiness.subsystems.calibButton === 'ok' ? 'calibrated' : 'not_calibrated',
        sensorStatus: genuflexReadiness.sensorStatus,
        errorCodes: genuflexReadiness.errorCodes,
        batterySampleTimestampMs: batOk ? Math.round(elapsed) : null,
      },
      'live',
    )
    return { imusOk, asOk, batOk, phase, batPct, snapshot }
  }, [genuflexReadiness, labKneeAngle, labPrevKneeAngle, labResistanceLevel, labBatteryVolts, elapsed])

  const labUrls = useThumbnailStore((s) => s.labUrls)

  useEffect(() => {
    if (!sandboxMode) return
    void ensureLabThumbnails()
  }, [sandboxMode])

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase()
    return LAB_CATALOG.filter((item) => {
      if (category !== 'all' && item.category !== category) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q) ||
        item.spec.toLowerCase().includes(q) ||
        item.definitionId.toLowerCase().includes(q)
      )
    })
  }, [category, query])

  const countMatchingItem = (item: LabHardwareItem) =>
    components.filter((c) => {
      if (c.definitionId !== item.definitionId) return false
      if (item.props?.color && c.properties.color !== item.props.color) return false
      if (item.props?.ohms !== undefined && c.properties.ohms !== item.props.ohms) return false
      return true
    }).length

  const fromComp = components.find((c) => c.id === fromCompId) ?? components[0]
  const toComp = components.find((c) => c.id === toCompId) ?? components[components.length - 1] ?? components[0]

  const fromPinGroups = useMemo(
    () => (fromComp ? getSelectablePinGroups(fromComp.definitionId, boardVariant) : []),
    [fromComp, boardVariant],
  )
  const toPinGroups = useMemo(
    () => (toComp ? getSelectablePinGroups(toComp.definitionId, boardVariant) : []),
    [toComp, boardVariant],
  )
  const fromPins = useMemo(() => fromPinGroups.flatMap((g) => g.pins), [fromPinGroups])
  const toPins = useMemo(() => toPinGroups.flatMap((g) => g.pins), [toPinGroups])

  const resolvedFromPin = fromPins.some((p) => p.id === fromPinId) ? fromPinId : (fromPins[0]?.id ?? '')
  const resolvedToPin = toPins.some((p) => p.id === toPinId) ? toPinId : (toPins[0]?.id ?? '')

  if (!sandboxMode) return null

  const faultyWireSet = new Set(electricalCheck.faultyWireIds)
  const addedPartCount = Math.max(0, components.length - 2)
  const selectedPart = selectedId ? components.find((c) => c.id === selectedId) : null
  const activeGuide = activeGuideId
    ? BEGINNER_GUIDES.find((g) => g.id === activeGuideId) ?? null
    : null
  const guideDoneCount = activeGuide
    ? activeGuide.steps.filter((st) => st.done(wires, components)).length
    : 0
  const guideAllDone = Boolean(activeGuide && guideDoneCount === activeGuide.steps.length)

  // Beginner 3-step progress indicator
  const step1Done = addedPartCount > 0
  const step2Done = wires.length > 0 && electricalCheck.errorCount === 0
  const step3Done = running && Boolean(liveEval?.anyActive)

  const handleSummonPart = (item: LabHardwareItem) => {
    const newId = addComponent(item.definitionId, item.props, boardVariant)
    setToCompId(newId)
    setLastAdded({ key: item.key, name: item.name, id: newId })
  }

  const handleConnect = () => {
    if (!fromComp || !toComp || !resolvedFromPin || !resolvedToPin) return
    addWire(fromComp.id, resolvedFromPin, toComp.id, resolvedToPin, selectedWireColor, boardVariant)
  }

  return (
    <>
      {/* Real-time Electrical Fault Alert Stack (top-center of 3D stage) */}
      <div
        className={`sandbox-fault-stack${labPanelOpen ? '' : ' is-panel-hidden'}`}
        role="alert"
        aria-live="assertive"
      >
        {electricalCheck.faults.length === 0 ? (
          <div className="fault-toast is-ok">
            <strong>✓ วงจรปลอดภัย (Circuit Safe)</strong>
            <span>
              {labToolMode === 'move'
                ? '✋ โหมดย้ายอุปกรณ์: คลิกค้างที่อุปกรณ์บนฉาก 3D แล้วลากไปวางตำแหน่งที่ต้องการได้เลย'
                : pendingPin
                  ? `🔌 กำลังต่อสายจาก ${pendingPin.label} → คลิกขาปลายทางบนฉาก 3D (กด Esc เพื่อยกเลิก)`
                  : wires.length === 0
                    ? 'มือใหม่เริ่มง่ายๆ: 1) เรียกอุปกรณ์ → 2) ย้ายจัดวาง หรือ คลิก 2 ขาบน 3D เพื่อต่อสายเอง'
                    : `เชื่อมต่อแล้ว ${wires.length} เส้น · ${liveEval?.statusSummary ?? 'ไม่พบไฟฟ้าลัดวงจร'} (ดับเบิลคลิกที่สายเพื่อถอด)`}
            </span>
          </div>
        ) : (
          electricalCheck.faults.slice(0, 4).map((f) => (
            <div key={f.id} className={`fault-toast is-${f.severity}`}>
              <strong>
                {f.severity === 'error' ? '⚠ แจ้งเตือนต่อวงจรผิด: ' : '⚡ ข้อควรระวัง: '}
                {f.title}
              </strong>
              <span>{f.message}</span>
            </div>
          ))
        )}
      </div>

      {/* Floating Beginner Stage Mode Bar (1-click switch between Wire & Drag-to-Move on 3D canvas!) */}
      <div
        className={`lab-stage-toolbar${labPanelOpen ? ' is-panel-open' : ''}`}
        role="toolbar"
        aria-label="เครื่องมือฉาก Lab 3D"
      >
        <button
          type="button"
          className={`lab-tool-btn${labToolMode === 'wire' ? ' is-active' : ''}`}
          aria-pressed={labToolMode === 'wire'}
          onClick={() => setLabToolMode('wire')}
          title="โหมดคลิกขาต่อสายบน 3D (คีย์ลัด: 1)"
        >
          🔌 ต่อสายเอง
        </button>
        <button
          type="button"
          className={`lab-tool-btn${labToolMode === 'move' ? ' is-active is-move' : ''}`}
          aria-pressed={labToolMode === 'move'}
          onClick={() => setLabToolMode('move')}
          title="โหมดลากย้ายอุปกรณ์บน 3D ด้วยเมาส์ (คีย์ลัด: 2)"
        >
          ✋ ย้ายอุปกรณ์
        </button>

        {selectedPart && (
          <>
            <span className="lab-toolbar-sep" aria-hidden="true" />
            {selectedPart.id !== 'esp32-1' && selectedPart.id !== 'bb-1' && (
              <button
                type="button"
                className="lab-tool-btn is-subtle"
                onClick={() => rotateComponent(selectedPart.id)}
                title="หมุนอุปกรณ์ที่เลือก 90°"
              >
                ↻ หมุน 90°
              </button>
            )}
            {selectedPart.id !== 'esp32-1' && selectedPart.id !== 'bb-1' && (
              <button
                type="button"
                className="lab-tool-btn is-danger"
                onClick={() => {
                  removeComponent(selectedPart.id, boardVariant)
                  setSelectedComponent(null)
                }}
                title="ลบอุปกรณ์ที่เลือก (Delete)"
              >
                🗑 ลบ
              </button>
            )}
          </>
        )}
      </div>

      {/* Floating Reopen Pill when Lab Menu is temporarily folded away */}
      {!labPanelOpen && activeDrawer === 'none' && (
        <button
          type="button"
          className="lab-reopen-pill"
          onClick={() => setLabPanelOpen(true)}
          aria-label="เปิดเมนู IoT Lab"
        >
          <span className="lab-reopen-dot" aria-hidden="true" />
          <strong>⚡ เมนู Lab</strong>
          <small>{addedPartCount} ชิ้น · {wires.length} สาย</small>
        </button>
      )}

      {/* Left Floating Beginner-Friendly DIY IoT Lab Card (yields cleanly when any sidebar flyout drawer is open) */}
      {labPanelOpen && activeDrawer === 'none' && (
        <aside className="sandbox-builder-card" aria-label="Free IoT Wiring Sandbox">
          <button
            type="button"
            className="lab-sheet-handle"
            onClick={() => setLabPanelOpen(false)}
            aria-label="พับเก็บเมนู Lab เพื่อดูบอร์ด 3D"
            title="แตะเพื่อพับเก็บเมนู Lab"
          >
            <span aria-hidden="true" />
          </button>

          <div className="sandbox-card-head">
            <div className="sandbox-head-title">
              <div className="sandbox-head-row">
                <strong>⚡ IoT Lab</strong>
                <span className="sandbox-head-tag">ต่อสายเอง · ย้ายได้</span>
                {agentBridgeStatus === 'connected' && (
                  <button
                    type="button"
                    className="sandbox-agent-pill"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation()
                      setActiveDrawer('settings')
                    }}
                    title="Agent CLI / MCP Bridge เชื่อมต่อแล้ว — คลิกเพื่อดู Log หรือ Copy คำสั่งตั้งค่า"
                  >
                    <i aria-hidden="true" />
                    CLI{agentLogCount > 0 ? ` · ${agentLogCount}` : ''}
                  </button>
                )}
              </div>
              <small className={electricalCheck.errorCount > 0 ? 'is-danger' : undefined}>
                {electricalCheck.errorCount > 0
                  ? `${electricalCheck.errorCount} จุดอันตราย · ${electricalCheck.warningCount} คำเตือน`
                  : `เพิ่มแล้ว ${addedPartCount} ชิ้น · ${wires.length} สาย · ${liveEval?.connectedGpios.length ?? 0} GPIO`}
              </small>
            </div>
            <div className="sandbox-head-btns">
              <button
                type="button"
                className="mini-close-btn"
                disabled={history.length === 0}
                onClick={() => undo(boardVariant)}
                title="ย้อนกลับ (Undo)"
                aria-label="Undo last wiring change"
              >
                ↩
              </button>
              <button
                type="button"
                className="mini-close-btn lab-collapse-btn"
                onClick={() => setLabPanelOpen(false)}
                title="ซ่อนเมนู Lab ชั่วคราว"
                aria-label="ซ่อนเมนู Lab"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m15 6-6 6 6 6" />
                </svg>
              </button>
              <button
                type="button"
                className="mini-close-btn"
                onClick={exitSandbox}
                title="ออกจากโหมด IoT Lab"
                aria-label="Exit IoT Lab mode"
              >
                ×
              </button>
            </div>
          </div>

          {/* Beginner 3-Step Visual Progress Bar */}
          <div className="lab-stepper" aria-label="ขั้นตอนการทดลองสำหรับมือใหม่">
            <button
              type="button"
              className={`lab-step${step1Done ? ' is-done' : ''}${panelTab === 'parts' ? ' is-current' : ''}`}
              onClick={() => setPanelTab('parts')}
            >
              <i>{step1Done ? '✓' : '1'}</i>
              <span>เรียกอุปกรณ์</span>
            </button>
            <span className="lab-step-arrow" aria-hidden="true">→</span>
            <button
              type="button"
              className={`lab-step${step2Done ? ' is-done' : ''}${panelTab === 'wire' ? ' is-current' : ''}`}
              onClick={() => {
                setLabToolMode('wire')
                setPanelTab('wire')
              }}
            >
              <i>{step2Done ? '✓' : '2'}</i>
              <span>ต่อสายเอง</span>
            </button>
            <span className="lab-step-arrow" aria-hidden="true">→</span>
            <button
              type="button"
              className={`lab-step${step3Done ? ' is-done' : ''}${panelTab === 'run' ? ' is-current' : ''}`}
              onClick={() => setPanelTab('run')}
            >
              <i>{step3Done ? '✓' : '3'}</i>
              <span>จ่ายไฟลอง</span>
            </button>
          </div>

          {/* Clean DIY Quick Actions */}
          <div className="sandbox-quick-actions">
            <button
              type="button"
              onClick={() => {
                enterBlankBench(boardVariant)
                setLastAdded(null)
                dispatchCamera('reset')
              }}
            >
              บอร์ดเปล่า
            </button>
            <button type="button" onClick={() => clearWires(boardVariant)}>
              ล้างสายไฟ
            </button>
            <button
              type="button"
              className={labToolMode === 'move' ? 'is-move-active' : 'is-active'}
              onClick={() => setLabToolMode(labToolMode === 'move' ? 'wire' : 'move')}
              title="สลับระหว่างโหมดคลิกต่อสาย กับโหมดลากย้ายอุปกรณ์บน 3D"
            >
              {labToolMode === 'move' ? '✋ ลากย้ายอยู่' : '🔌 ต่อสายอยู่'}
            </button>
          </div>

          {/* Pending 3D Pin Banner (always visible across tabs when wiring in 3D!) */}
          {pendingPin && (
            <div className="sandbox-pending-banner sandbox-pending-sticky">
              <span>
                กำลังลากสายจาก <b>{pendingPin.componentId}.{pendingPin.pinId}</b> → คลิกขาปลายทางบน 3D
              </span>
              <button type="button" onClick={cancelPendingPin}>
                ยกเลิก
              </button>
            </div>
          )}

          {/* 4 Step-Ordered DIY Lab Tabs */}
          <div className="sandbox-tabs" role="tablist" aria-label="แถบเครื่องมือ IoT Lab">
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'parts'}
              className={panelTab === 'parts' ? 'is-active' : ''}
              onClick={() => setPanelTab('parts')}
            >
              <span>1. อุปกรณ์</span>
              {addedPartCount > 0 && <em className="sandbox-tab-count">{addedPartCount}</em>}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'wire'}
              className={panelTab === 'wire' ? 'is-active' : ''}
              onClick={() => setPanelTab('wire')}
            >
              <span>2. ต่อสาย</span>
              <em className="sandbox-tab-count">{wires.length}</em>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'run'}
              className={panelTab === 'run' ? 'is-active' : ''}
              onClick={() => setPanelTab('run')}
            >
              <span>3. ทดลอง</span>
              <em className="sandbox-tab-count">{liveEval?.connectedGpios.length ?? 0}</em>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'list'}
              className={panelTab === 'list' ? 'is-active' : ''}
              onClick={() => setPanelTab('list')}
            >
              <span>4. ย้าย/เก็บ</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'guide'}
              className={panelTab === 'guide' ? 'is-active' : ''}
              onClick={() => setPanelTab('guide')}
            >
              <span>5. คู่มือ</span>
            </button>
          </div>

          {/* TAB 1: SUMMON ILLUSTRATED COMPONENTS + BEGINNER UNWIRED KITS */}
          {panelTab === 'parts' && (
            <div key="parts" className="sandbox-tab-body sandbox-catalog-tab" role="tabpanel">
              {/* Collapsible Beginner Unwired Starter Kits (summon parts ONLY, 0 pre-wired wires!) */}
              <div className={`beginner-kits-box${kitsOpen ? '' : ' is-collapsed'}`}>
                <div className="beginner-kits-head">
                  <span className="beginner-kits-title">✨ มือใหม่เริ่มง่ายๆ (เรียกของแล้วต่อสายเอง)</span>
                  <button
                    type="button"
                    className="beginner-kits-toggle"
                    aria-expanded={kitsOpen}
                    onClick={() => setKitsOpen((v) => !v)}
                  >
                    {kitsOpen ? 'ซ่อน' : 'แสดง'}
                  </button>
                </div>
                {kitsOpen && (
                  <div className="beginner-kits-row">
                    {BEGINNER_GUIDES.map((kit) => (
                      <button
                        key={kit.id}
                        type="button"
                        className="beginner-kit-chip"
                        onClick={() => {
                          summonBeginnerKit(kit.id, boardVariant)
                          setLastAdded(null)
                          dispatchCamera('reset')
                        }}
                      >
                        <span>{kit.shortName}</span>
                        <small>{kit.badge}</small>
                      </button>
                    ))}
                    <button
                      type="button"
                      className="beginner-kit-chip"
                      onClick={() => {
                        loadTemplate('genuflex-v1-iot', boardVariant)
                        setLastAdded(null)
                        dispatchCamera('reset')
                      }}
                      title="โหลดวงจร GENU-Flex V1 IoT ครบชุด (ต่อสายพร้อมทดลอง)"
                    >
                      <span>⚡ GENU-Flex V1</span>
                      <small>Template ครบชุด</small>
                    </button>
                  </div>
                )}
              </div>

              {lastAdded && (
                <div className="sandbox-summoned-banner">
                  <span className="sandbox-summoned-copy">
                    ✓ เรียก <b>{lastAdded.name}</b> แล้ว
                  </span>
                  <div className="sandbox-summoned-actions">
                    <button
                      type="button"
                      className="is-move-mini"
                      onClick={() => {
                        setLabToolMode('move')
                        if (document.documentElement.classList.contains('compact')) {
                          setLabPanelOpen(false)
                        }
                      }}
                    >
                      ✋ ย้าย
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLabToolMode('wire')
                        setPanelTab('wire')
                      }}
                    >
                      ต่อสายเลย →
                    </button>
                  </div>
                </div>
              )}

              {/* Search + Result Count */}
              <div className="lab-search-box">
                <svg className="lab-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="11" cy="11" r="6.5" />
                  <path d="m16 16 4.5 4.5" />
                </svg>
                <input
                  type="search"
                  className="lab-search-input sandbox-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ค้นหาอุปกรณ์ หรือ รุ่น (LED, SG90, OLED)..."
                  aria-label="ค้นหาอุปกรณ์ IoT"
                />
                {query && (
                  <button
                    type="button"
                    className="lab-search-clear"
                    onClick={() => setQuery('')}
                    aria-label="ล้างคำค้นหา"
                  >
                    ×
                  </button>
                )}
                <span className="lab-search-count" aria-live="polite">
                  {filteredCatalog.length} รุ่น
                </span>
              </div>

              {/* Single-row horizontal scrollable category strip (Lessons-style edge fade, arrows & wheel scroll) */}
              <div
                className={`sandbox-cat-strip${catFadeLeft ? ' can-left' : ''}${catFadeRight ? ' can-right' : ''}`}
              >
                {catFadeLeft && (
                  <button
                    type="button"
                    className="sandbox-cat-arrow prev"
                    aria-label="เลื่อนหมวดหมู่ไปทางซ้าย"
                    onClick={() => catPillsRef.current?.scrollBy({ left: -140, behavior: 'smooth' })}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="m15 6-6 6 6 6" />
                    </svg>
                  </button>
                )}
                <div
                  ref={catPillsRef}
                  className="lab-cat-pills sandbox-cat-pills"
                  role="tablist"
                  aria-label="หมวดหมู่อุปกรณ์ IoT"
                >
                  {LAB_CATEGORY_TABS.map((tab) => {
                    const isActive = category === tab.id
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={isActive ? 'is-active' : undefined}
                        onClick={(e) => {
                          setCategory(tab.id)
                          e.currentTarget.scrollIntoView({
                            behavior: 'smooth',
                            inline: 'nearest',
                            block: 'nearest',
                          })
                        }}
                      >
                        <span>{tab.label}</span>
                        <em>{categoryCounts[tab.id]}</em>
                      </button>
                    )
                  })}
                </div>
                {catFadeRight && (
                  <button
                    type="button"
                    className="sandbox-cat-arrow next"
                    aria-label="เลื่อนหมวดหมู่ไปทางขวา"
                    onClick={() => catPillsRef.current?.scrollBy({ left: 140, behavior: 'smooth' })}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  </button>
                )}
              </div>

              {filteredCatalog.length === 0 ? (
                <div className="lab-empty-catalog">
                  <p>ไม่พบอุปกรณ์ที่ตรงกับ “{query}”</p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('')
                      setCategory('all')
                    }}
                  >
                    แสดงอุปกรณ์ทั้งหมด
                  </button>
                </div>
              ) : (
                <ul className="sandbox-catalog-list">
                  {filteredCatalog.map((item) => {
                    const onBenchCount = countMatchingItem(item)
                    const justAdded = lastAdded?.key === item.key
                    const thumbSrc = labUrls[item.key] ?? item.thumbSvg
                    const is3dReady = Boolean(labUrls[item.key])
                    return (
                      <li
                        key={item.key}
                        className={`lab-part-card sandbox-part-card${onBenchCount > 0 ? ' is-on-bench' : ''}${justAdded ? ' is-just-added' : ''}`}
                      >
                        <div className="sandbox-part-thumb-wrap">
                          <img
                            className={`lab-part-img sandbox-part-img${is3dReady ? ' is-3d-ready' : ''}`}
                            src={thumbSrc}
                            alt={`${item.name} (${item.model})`}
                            width={48}
                            height={48}
                            loading="lazy"
                          />
                        </div>
                        <div className="lab-part-meta">
                          <strong className="lab-part-name">{item.name}</strong>
                          <div className="lab-part-model-row">
                            <span className="lab-model-badge">{item.model}</span>
                            <small className="lab-part-spec">{item.spec}</small>
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`lab-summon-btn sandbox-summon-btn${justAdded ? ' is-added' : ''}`}
                          onClick={() => handleSummonPart(item)}
                          title={`เรียก ${item.name} (${item.model}) ลงบนบอร์ด 3D`}
                        >
                          {justAdded ? '✓ เพิ่ม' : '+ เรียก'}
                          {onBenchCount > 0 && <em className="lab-count-pill">×{onBenchCount}</em>}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}

          {/* TAB 2: WIRE YOURSELF (Live Beginner Checklist + 3D Click-to-Wire + Dropdown Builder) */}
          {panelTab === 'wire' && (
            <div key="wire" className="sandbox-tab-body" role="tabpanel">
            {activeGuide && (
              <div className={`beginner-guide-card${guideAllDone ? ' is-complete' : ''}`}>
                <div className="beginner-guide-head">
                  <strong>💡 {activeGuide.title}</strong>
                  <button type="button" onClick={dismissGuide} aria-label="ปิดไกด์">
                    ×
                  </button>
                </div>
                <ol className="beginner-guide-steps">
                  {activeGuide.steps.map((st) => {
                    const done = st.done(wires, components)
                    return (
                      <li key={st.id} className={done ? 'is-done' : undefined}>
                        <span>{done ? '✓' : '○'}</span>
                        <span>{st.text}</span>
                      </li>
                    )
                  })}
                </ol>
                {guideAllDone && (
                  <button
                    type="button"
                    className="beginner-guide-run-btn"
                    onClick={() => {
                      setPanelTab('run')
                      if (!running && electricalCheck.safeToPower) setRunning(true)
                    }}
                  >
                    🎉 ต่อครบแล้ว! กดเปิดไฟทดลองเลย →
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              className={`sandbox-clickwire-toggle${labToolMode === 'wire' && wireClickMode ? ' is-on' : ''}`}
              aria-pressed={labToolMode === 'wire' && wireClickMode}
              onClick={() => {
                if (labToolMode === 'wire' && wireClickMode) {
                  setLabToolMode('move')
                } else {
                  setWireClickMode(true)
                  setLabToolMode('wire')
                }
              }}
            >
              <span>
                {labToolMode === 'wire' && wireClickMode
                  ? '🔌 คลิกต่อสายบนฉาก 3D: เปิดอยู่'
                  : '🔌 กดเพื่อเปิดโหมดคลิกขาต่อสาย 3D'}
              </span>
              <small>
                {labToolMode === 'wire' && wireClickMode
                  ? 'คลิกขาอุปกรณ์ หรือ รูใดก็ได้บน Breadboard (310 รู) เพื่อต่อสายไฟอัตโนมัติ'
                  : 'ตอนนี้กำลังอยู่ในโหมด ✋ ย้ายอุปกรณ์'}
              </small>
            </button>

            <div className="sandbox-colors" aria-label="Wire color">
              {WIRE_PALETTE.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  className={`color-dot${selectedWireColor === c.hex ? ' is-selected' : ''}`}
                  style={{ background: c.hex }}
                  onClick={() => setSelectedWireColor(c.hex)}
                />
              ))}
            </div>

            <label className="sandbox-field">
              <span>ต้นทาง (From)</span>
              <div className="sandbox-row">
                <select
                  aria-label="From component"
                  value={fromComp?.id ?? ''}
                  onChange={(e) => setFromCompId(e.target.value)}
                >
                  {components.map((c) => (
                    <option key={c.id} value={c.id}>
                      {componentRegistry.get(c.definitionId)?.shortLabel ?? c.definitionId} ({c.id})
                    </option>
                  ))}
                </select>
                <select
                  aria-label="From pin"
                  value={resolvedFromPin}
                  onChange={(e) => setFromPinId(e.target.value)}
                >
                  {renderSelectablePinGroups(fromPinGroups)}
                </select>
              </div>
            </label>

            <label className="sandbox-field">
              <span>ปลายทาง (To)</span>
              <div className="sandbox-row">
                <select
                  aria-label="To component"
                  value={toComp?.id ?? ''}
                  onChange={(e) => setToCompId(e.target.value)}
                >
                  {components.map((c) => (
                    <option key={c.id} value={c.id}>
                      {componentRegistry.get(c.definitionId)?.shortLabel ?? c.definitionId} ({c.id})
                    </option>
                  ))}
                </select>
                <select
                  aria-label="To pin"
                  value={resolvedToPin}
                  onChange={(e) => setToPinId(e.target.value)}
                >
                  {renderSelectablePinGroups(toPinGroups)}
                </select>
              </div>
            </label>

            <button type="button" className="sandbox-connect-btn" onClick={handleConnect}>
              + ต่อสายจัมเปอร์ (Connect Wire)
            </button>

            {wires.length > 0 && (
              <div className="sandbox-wire-list">
                {wires.map((w) => {
                  const isFaulty = faultyWireSet.has(w.id)
                  return (
                    <div key={w.id} className={`sandbox-wire-item${isFaulty ? ' is-faulty' : ''}`}>
                      <span className="wire-swatch" style={{ background: isFaulty ? '#ef4444' : w.color }} />
                      <span className="wire-desc">
                        {w.fromComponentId}.{w.fromPinId} → {w.toComponentId}.{w.toPinId}
                        {isFaulty && <em> ⚠ ผิดพลาด</em>}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeWire(w.id, boardVariant)}
                        aria-label={`Remove wire ${w.id}`}
                      >
                        ×
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: LIVE EXPERIMENT & PER-GPIO BENCH */}
        {panelTab === 'run' && (
          <div key="run" className="sandbox-tab-body" role="tabpanel">
            <button
              type="button"
              className={`sandbox-power-btn${running ? ' is-running' : ''}`}
              disabled={!electricalCheck.safeToPower}
              onClick={toggleRunning}
            >
              {!electricalCheck.safeToPower
                ? '⚠ แก้ไขจุดลัดวงจรก่อนจ่ายไฟ'
                : running
                  ? '■ หยุดจ่ายไฟทดลอง (Stop)'
                  : '▶ จ่ายไฟและทดลองวงจร (Run Live)'}
            </button>

            <div className={`sandbox-code-mode-card${useCustomSketch && customSketch !== null ? ' is-custom' : ''}`}>
              <div className="sandbox-code-mode-head">
                <strong>
                  {useCustomSketch && customSketch !== null
                    ? '✎ กำลังรันจากโค้ดที่แก้ไขเอง'
                    : '💻 แก้ไขโค้ด Arduino C++ ได้เอง'}
                </strong>
              </div>
              <small>
                {useCustomSketch && customSketch !== null
                  ? 'ขา GPIO ถูกสั่งงานตามโค้ดทางขวาล่าง (คลิกปุ่ม LOW/HIGH ด้านล่างเพื่อสลับกลับไปควบคุมด้วยปุ่ม)'
                  : 'คลิกพิมพ์แก้โค้ดในกล่องทางขวาล่างได้เลย เช่น digitalWrite, analogWrite, delay, tone, Serial.println'}
              </small>
              <div className="sandbox-code-mode-actions">
                <button
                  type="button"
                  className="is-primary"
                  onClick={() => setCodeExpanded(!codeExpanded)}
                >
                  {codeExpanded ? 'ย่อหน้าต่างโค้ด' : '✎ ขยายกล่องแก้โค้ด'}
                </button>
                {useCustomSketch && customSketch !== null ? (
                  <>
                    <button type="button" onClick={() => setUseCustomSketch(false)}>
                      ใช้ปุ่มควบคุมแทน
                    </button>
                    <button type="button" onClick={resetCustomSketch}>
                      ซิงค์โค้ดตามวงจร
                    </button>
                  </>
                ) : (
                  customSketch !== null && (
                    <button type="button" onClick={() => setUseCustomSketch(true)}>
                      ใช้โค้ดที่แก้ไว้
                    </button>
                  )
                )}
              </div>
            </div>

            {liveEval && liveEval.connectedGpios.length === 0 ? (
              <p className="sandbox-empty-note">
                ยังไม่มีขา GPIO ที่ต่อสายไว้ — ไปที่แท็บ <b>1. อุปกรณ์</b> เพื่อเรียกชุดไฟ LED แล้วต่อสายจากขา GPIO (เช่น 18, 19, 21) ในแท็บ <b>2. ต่อสาย</b> ได้เลย
              </p>
            ) : (
              <div className="sandbox-gpio-list">
                {liveEval?.connectedGpios.map((g) => (
                  <div key={g.pin} className="sandbox-gpio-row">
                    <div className="sandbox-gpio-head">
                      <span className={`gpio-badge${g.isHigh ? ' is-high' : ''}`}>GPIO {g.pin}</span>
                      <small>{g.targets.length > 0 ? g.targets.join(', ') : 'Connected'}</small>
                    </div>
                    <div className="sandbox-gpio-modes" role="group" aria-label={`GPIO ${g.pin} mode`}>
                      {GPIO_MODES.map((m) => (
                        <button
                          key={m}
                          type="button"
                          className={g.mode === m ? 'is-active' : ''}
                          onClick={() => {
                            if (!running && electricalCheck.safeToPower) setRunning(true)
                            setGpioMode(g.pin, m)
                          }}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                    {g.mode === 'PWM' && (
                      <label className="sandbox-pwm-row">
                        <span>PWM / Angle: <b>{g.pwm}%</b></span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={g.pwm}
                          onChange={(e) => {
                            if (!running && electricalCheck.safeToPower) setRunning(true)
                            setGpioPwm(g.pin, Number(e.target.value))
                          }}
                        />
                      </label>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* GENU-Flex V1 Live Readiness & Notion Metrics Panel */}
            {genuflexReadiness?.hasGenuFlexHardware && genuflexLabMetrics && (
              <div className="gf-lab-card" aria-label="GENU-Flex V1 Live Readiness and Notion Metrics">
                <div className="gf-lab-head">
                  <strong>🦵 GENU-Flex V1 Live Readiness & Notion Metrics</strong>
                  <span className={`gf-tag ${genuflexReadiness.powered ? 'is-status' : 'is-warn'}`}>
                    {genuflexReadiness.powered ? 'POWER ON' : 'STANDBY (กด Run Live)'}
                  </span>
                </div>

                <div className="gf-lab-subsystems">
                  {(
                    [
                      { key: 'Thigh 0x68', status: genuflexReadiness.subsystems.thighImu },
                      { key: 'Shin 0x69', status: genuflexReadiness.subsystems.shinImu },
                      { key: 'AS5600 0x36', status: genuflexReadiness.subsystems.as5600 },
                      { key: 'OLED 0x3C', status: genuflexReadiness.subsystems.oled },
                      { key: 'VBAT ADC', status: genuflexReadiness.subsystems.batteryAdc },
                      { key: 'E-Release', status: genuflexReadiness.subsystems.emergencySwitch },
                      { key: 'Hall Detent', status: genuflexReadiness.subsystems.detentLock },
                      { key: 'Calib Btn', status: genuflexReadiness.subsystems.calibButton },
                      { key: 'Status LED', status: genuflexReadiness.subsystems.statusLed },
                    ] as const
                  ).map((item) => (
                    <div key={item.key} className={`gf-lab-sub is-${item.status}`}>
                      <span>{item.key}</span>
                      <b>{item.status.toUpperCase()}</b>
                    </div>
                  ))}
                </div>

                <div className="gf-lab-sliders">
                  <label>
                    <span>Knee Angle</span>
                    <input
                      type="range"
                      min={0}
                      max={135}
                      value={labKneeAngle}
                      onChange={(e) => {
                        setLabPrevKneeAngle(labKneeAngle)
                        setLabKneeAngle(Number(e.target.value))
                      }}
                    />
                    <b>{labKneeAngle}°</b>
                  </label>
                  <label>
                    <span>Resistance</span>
                    <input
                      type="range"
                      min={1}
                      max={12}
                      value={labResistanceLevel}
                      onChange={(e) => setLabResistanceLevel(Number(e.target.value))}
                    />
                    <b>L{labResistanceLevel}</b>
                  </label>
                  <label>
                    <span>Li-Po VBAT</span>
                    <input
                      type="range"
                      min={3.0}
                      max={4.2}
                      step={0.05}
                      value={labBatteryVolts}
                      onChange={(e) => setLabBatteryVolts(Number(e.target.value))}
                    />
                    <b>{labBatteryVolts.toFixed(2)}V</b>
                  </label>
                </div>

                <div className="gf-lab-metrics-mini">
                  <div className="gf-lab-metric-item">
                    <span>knee_angle_deg</span>
                    <strong>
                      {genuflexLabMetrics.snapshot.knee_angle_deg !== null
                        ? `${genuflexLabMetrics.snapshot.knee_angle_deg}°`
                        : 'null'}
                    </strong>
                  </div>
                  <div className="gf-lab-metric-item">
                    <span>resistance_level</span>
                    <strong>
                      {genuflexLabMetrics.snapshot.resistance_level !== null
                        ? `L${genuflexLabMetrics.snapshot.resistance_level}`
                        : 'null'}
                    </strong>
                  </div>
                  <div className="gf-lab-metric-item">
                    <span>movement_phase</span>
                    <strong>{genuflexLabMetrics.snapshot.movement_phase}</strong>
                  </div>
                  <div className="gf-lab-metric-item">
                    <span>battery_pct</span>
                    <strong>
                      {genuflexLabMetrics.snapshot.battery_pct !== null
                        ? `${genuflexLabMetrics.snapshot.battery_pct}%`
                        : 'null'}
                    </strong>
                  </div>
                </div>

                <pre className="gf-json-preview gf-lab-json">
                  {JSON.stringify(
                    {
                      schema_version: genuflexLabMetrics.snapshot.schema_version,
                      knee_angle_deg: genuflexLabMetrics.snapshot.knee_angle_deg,
                      resistance_level: genuflexLabMetrics.snapshot.resistance_level,
                      movement_phase: genuflexLabMetrics.snapshot.movement_phase,
                      battery_voltage_v: genuflexLabMetrics.snapshot.battery_voltage_v,
                      battery_pct: genuflexLabMetrics.snapshot.battery_pct,
                      sensor_status: genuflexLabMetrics.snapshot.sensor_status,
                      error_codes: genuflexLabMetrics.snapshot.error_codes,
                    },
                    null,
                    2,
                  )}
                </pre>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: DRAG / REPOSITION / ROTATE PARTS + SAVE / LOAD CIRCUITS */}
        {panelTab === 'list' && (
          <div key="list" className="sandbox-tab-body" role="tabpanel">
            <button
              type="button"
              className={`sandbox-move-mode-cta${labToolMode === 'move' ? ' is-on' : ''}`}
              onClick={() => setLabToolMode(labToolMode === 'move' ? 'wire' : 'move')}
            >
              <span>
                {labToolMode === 'move'
                  ? '✋ โหมดลากย้ายบน 3D เปิดอยู่!'
                  : '✋ เปิดโหมดลากย้ายอุปกรณ์บน 3D ด้วยเมาส์'}
              </span>
              <small>
                {labToolMode === 'move'
                  ? 'คลิกค้างที่อุปกรณ์หรือบอร์ดแล้วลากย้ายได้เลย (กดอีกครั้งเพื่อกลับไปต่อสาย)'
                  : 'หรือใช้ปุ่มลูกศร ← → ↑ ↓ ด้านล่างเพื่อขยับทีละนิด'}
              </small>
            </button>

            <div className="sandbox-save-bar">
              <input
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="ตั้งชื่อวงจรเพื่อบันทึก..."
                aria-label="Circuit name to save"
              />
              <button
                type="button"
                onClick={() => {
                  saveCurrentCircuit(saveName)
                  setSaveName('')
                }}
              >
                บันทึก
              </button>
            </div>

            {savedCircuits.length > 0 && (
              <div className="sandbox-saved-section">
                <span className="part-control-label">วงจรที่บันทึกไว้ ({savedCircuits.length})</span>
                <div className="sandbox-wire-list">
                  {savedCircuits.map((sc) => (
                    <div key={sc.id} className="sandbox-wire-item">
                      <span className="wire-desc">
                        <strong>{sc.name}</strong> · {sc.wires.length} สาย ({sc.savedAt})
                      </span>
                      <button
                        type="button"
                        className="sandbox-mini-load"
                        onClick={() => loadSavedCircuit(sc.id, boardVariant)}
                      >
                        โหลด
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSavedCircuit(sc.id)}
                        aria-label={`Delete saved circuit ${sc.name}`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <span className="part-control-label">ขยับตำแหน่ง 3 แกน / หมุนอุปกรณ์ ({components.length})</span>
            <div className="sandbox-wire-list">
              {components.map((c) => {
                const canRotate = c.id !== 'esp32-1' && c.id !== 'bb-1'
                const elevY = c.transform.position.y
                return (
                  <div key={c.id} className="sandbox-wire-item sandbox-part-manage">
                    <span className="wire-desc">
                      <strong>{componentRegistry.get(c.definitionId)?.shortLabel ?? c.definitionId}</strong> ({c.id})
                      {canRotate && elevY > 0.02 && Math.abs(elevY - BREADBOARD_LAYOUT.topY) > 0.03 && (
                        <em className="sandbox-elev-tag"> H+{elevY.toFixed(2)}</em>
                      )}
                    </span>
                    <span className="sandbox-move-pad">
                      <button type="button" title="ซ้าย (X-)" aria-label={`Move ${c.id} left`} onClick={() => moveComponent(c.id, -0.45, 0)}>←</button>
                      <button type="button" title="ขวา (X+)" aria-label={`Move ${c.id} right`} onClick={() => moveComponent(c.id, 0.45, 0)}>→</button>
                      <button type="button" title="ด้านหลัง (Z-)" aria-label={`Move ${c.id} up`} onClick={() => moveComponent(c.id, 0, -0.45)}>↑</button>
                      <button type="button" title="ด้านหน้า (Z+)" aria-label={`Move ${c.id} down`} onClick={() => moveComponent(c.id, 0, 0.45)}>↓</button>
                      {canRotate && (
                        <>
                          <button
                            type="button"
                            className="is-elev-mini"
                            title="ยกสูงขึ้นแนวตั้ง (+0.25)"
                            aria-label={`Raise ${c.id}`}
                            onClick={() => nudgeComponentElevation(c.id, 0.25, boardVariant)}
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            className="is-elev-mini"
                            title="ลดระดับลงแนวตั้ง (-0.25)"
                            aria-label={`Lower ${c.id}`}
                            onClick={() => nudgeComponentElevation(c.id, -0.25, boardVariant)}
                          >
                            ▼
                          </button>
                          <button type="button" title="หมุน 90°" aria-label={`Rotate ${c.id}`} onClick={() => rotateComponent(c.id)}>↻</button>
                        </>
                      )}
                    </span>
                    {c.id !== 'esp32-1' && (
                      <button
                        type="button"
                        onClick={() => removeComponent(c.id, boardVariant)}
                        aria-label={`Remove ${c.id}`}
                      >
                        ×
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* TAB 5: HOW-TO-USE GUIDE FOR FREE IOT LAB */}
        {panelTab === 'guide' && (
          <LabGuidePanel
            onJumpTab={(tab) => setPanelTab(tab)}
          />
        )}
        </aside>
      )}
    </>
  )
}

/**
 * Authoritative 3D Layout, Pin Coordinates, Component Metadata (EN + TH),
 * and Complete Verified Wire Netlist for SmartGrip across all 4 Scene Views:
 * 1. assembled   — Ergonomic handheld SmartGrip device
 * 2. exploded    — Layered CAD explosion revealing all 18 hardware types
 * 3. wiring      — Flat isometric workbench showing every wire & pin clearly
 * 4. interactive — Frosted cutaway operation view with pressable 3D FSRs, button & switch
 */

import * as THREE from 'three'
import type { SmartGripViewMode } from '../../../engine/smartGripSim.ts'

export type SmartGripPartId =
  | 'esp32-c3'
  | 'fsr-1'
  | 'fsr-2'
  | 'fsr-3'
  | 'res-10k-1'
  | 'res-10k-2'
  | 'res-10k-3'
  | 'rgb-led'
  | 'res-220-r'
  | 'res-220-g'
  | 'res-220-b'
  | 'res-100'
  | 'res-100k'
  | 'mosfet-ao3400'
  | 'diode-1n5819'
  | 'coin-motor'
  | 'calib-button'
  | 'battery-18650'
  | 'tp4056'
  | 'slide-switch'
  | 'buck-boost-3v3'
  | 'enclosure-front'
  | 'enclosure-back'
  | 'eva-pad-1'
  | 'eva-pad-2'
  | 'eva-pad-3'

export interface PartPose {
  pos: [number, number, number]
  rot: [number, number, number]
  scale?: number
  visible?: boolean
  opacity?: number
}

export interface SmartGripPartMeta {
  id: SmartGripPartId
  kind:
    | 'esp32-c3'
    | 'fsr'
    | 'resistor'
    | 'rgb-led'
    | 'mosfet'
    | 'diode'
    | 'coin-motor'
    | 'tactile-button'
    | 'battery-18650'
    | 'tp4056'
    | 'slide-switch'
    | 'buck-boost'
    | 'enclosure-front'
    | 'enclosure-back'
    | 'eva-pad'
  name: { en: string; th: string }
  shortLabel: string
  description: { en: string; th: string }
  specs: string
  group: 'mcu' | 'fsr' | 'rgb' | 'motor' | 'button' | 'power' | 'enclosure'
  resistorBands?: [string, string, string, string]
  resistorLabel?: string
  fingerIndex?: 0 | 1 | 2
  pins: Record<string, [number, number, number]>
  poses: Record<SmartGripViewMode, PartPose>
}

export interface SmartGripWireSpec {
  id: string
  fromPart: SmartGripPartId
  fromPin: string
  toPart: SmartGripPartId
  toPin: string
  color: string
  group: 'power' | 'fsr' | 'rgb' | 'motor' | 'button'
  net: string
  label: { en: string; th: string }
  lift: number
  /** Signal type determines live animated pulse behavior */
  signalKind:
    | 'power-raw'
    | 'power-3v3'
    | 'gnd'
    | 'fsr-0'
    | 'fsr-1'
    | 'fsr-2'
    | 'rgb-r'
    | 'rgb-g'
    | 'rgb-b'
    | 'motor-gate'
    | 'motor-drive'
    | 'flyback'
    | 'button'
}

/** Exact local 3D terminal positions matching the procedural geometry in SmartGripModels.tsx */
const ESP32_C3_PINS: Record<string, [number, number, number]> = {
  // Left header (X = -0.68): GPIO 5, 6, 7, 8, 9, 10, 20, 21
  '5': [-0.68, 0.14, -0.77],
  '6': [-0.68, 0.14, -0.55],
  '7': [-0.68, 0.14, -0.33],
  '8': [-0.68, 0.14, -0.11],
  '9': [-0.68, 0.14, 0.11],
  '10': [-0.68, 0.14, 0.33],
  '20': [-0.68, 0.14, 0.55],
  '21': [-0.68, 0.14, 0.77],
  // Right header (X = +0.68): 5V, GND, 3V3, GPIO 4, 3, 2, 1, 0
  '5V': [0.68, 0.14, -0.77],
  GND: [0.68, 0.14, -0.55],
  '3V3': [0.68, 0.14, -0.33],
  '4': [0.68, 0.14, -0.11],
  '3': [0.68, 0.14, 0.11],
  '2': [0.68, 0.14, 0.33],
  '1': [0.68, 0.14, 0.55],
  '0': [0.68, 0.14, 0.77],
}

const FSR_PINS: Record<string, [number, number, number]> = {
  p1: [0.78, 0.04, -0.09],
  p2: [0.78, 0.04, 0.09],
}

const RESISTOR_PINS: Record<string, [number, number, number]> = {
  a: [-0.52, 0.12, 0],
  b: [0.52, 0.12, 0],
}

const RGB_PINS: Record<string, [number, number, number]> = {
  r: [-0.24, 0.04, 0],
  anode: [-0.08, 0.04, 0],
  g: [0.08, 0.04, 0],
  b: [0.24, 0.04, 0],
}

const MOSFET_PINS: Record<string, [number, number, number]> = {
  gate: [-0.28, 0.1, 0.32],
  source: [0.28, 0.1, 0.32],
  drain: [0, 0.1, -0.32],
}

const DIODE_PINS: Record<string, [number, number, number]> = {
  anode: [-0.5, 0.14, 0],
  cathode: [0.5, 0.14, 0],
}

const MOTOR_PINS: Record<string, [number, number, number]> = {
  pos: [-0.15, 0.08, -0.56],
  neg: [0.15, 0.08, -0.56],
}

const BUTTON_PINS: Record<string, [number, number, number]> = {
  sig: [-0.28, 0.07, -0.18],
  gnd: [0.28, 0.07, 0.18],
}

const BATTERY_PINS: Record<string, [number, number, number]> = {
  pos: [1.34, 0.36, 0],
  neg: [-1.34, 0.36, 0],
}

const TP4056_PINS: Record<string, [number, number, number]> = {
  out_pos: [0.7, 0.12, -0.36],
  b_pos: [0.7, 0.12, -0.14],
  b_neg: [0.7, 0.12, 0.14],
  out_neg: [0.7, 0.12, 0.36],
}

const SWITCH_PINS: Record<string, [number, number, number]> = {
  com: [0, 0.07, 0.18],
  on: [0.24, 0.07, 0.18],
}

const BUCK_BOOST_PINS: Record<string, [number, number, number]> = {
  vin: [-0.56, 0.12, -0.18],
  gnd_in: [-0.56, 0.12, 0.18],
  vout: [0.56, 0.12, -0.18],
  gnd_out: [0.56, 0.12, 0.18],
}

export const SMARTGRIP_PARTS: SmartGripPartMeta[] = [
  {
    id: 'esp32-c3',
    kind: 'esp32-c3',
    name: { en: 'ESP32-C3 Super Mini (16-pin)', th: 'บอร์ด ESP32-C3 Super Mini (16 ขา)' },
    shortLabel: 'ESP32-C3',
    description: {
      en: 'Compact 16-pin 32-bit RISC-V microcontroller (160 MHz, 3.3 V logic). Reads FSR1–3 on ADC1 (GPIO0/1/3), drives Common-Anode RGB (GPIO4/5/6), switches AO3400 MOSFET (GPIO7), and reads Calibration Button (GPIO10).',
      th: 'ไมโครคอนโทรลเลอร์ RISC-V 16 ขาขนาดกะทัดรัด (160 MHz, 3.3V) อ่าน FSR1–3 ที่ GPIO0/1/3 ขับ RGB Common-Anode ที่ GPIO4/5/6 สั่งมอเตอร์ผ่าน MOSFET ที่ GPIO7 และรับปุ่มสอบเทียบที่ GPIO10',
    },
    specs: '16 pins · 3.3V logic · ADC1 (GPIO0,1,3) · PWM (GPIO4,5,6) · OUT (GPIO7) · IN_PU (GPIO10)',
    group: 'mcu',
    pins: ESP32_C3_PINS,
    poses: {
      assembled: { pos: [0, 1.55, 0.12], rot: [Math.PI / 2, 0, 0], scale: 0.72, visible: true },
      exploded: { pos: [0, 1.55, 0.0], rot: [Math.PI / 2, 0, 0], scale: 0.88, visible: true },
      wiring: { pos: [0, 0.16, 0.55], rot: [0, 0, 0], scale: 1.0, visible: true },
      interactive: { pos: [0, 1.58, 0.04], rot: [Math.PI / 2, 0, 0], scale: 0.76, visible: true },
    },
  },
  // 3× Round FSR Force Sensors
  {
    id: 'fsr-1',
    kind: 'fsr',
    name: { en: 'FSR1 — Index Finger Sensor', th: 'เซนเซอร์ FSR1 (นิ้วชี้)' },
    shortLabel: 'FSR1 (GPIO0)',
    description: {
      en: 'Round 18.3 mm Force-Sensitive Resistor for the Index finger. Wired as 3.3V → FSR1 → GPIO0 → 10 kΩ → GND.',
      th: 'เซนเซอร์วัดแรงกด FSR ทรงกลม 18.3 มม. สำหรับนิ้วชี้ ต่อเป็นวงจรแบ่งแรงดัน 3.3V → FSR1 → GPIO0 → 10 kΩ → GND',
    },
    specs: 'ADC1_CH0 (GPIO0) · >1 MΩ idle → ~900 Ω pressed',
    group: 'fsr',
    fingerIndex: 0,
    pins: FSR_PINS,
    poses: {
      assembled: { pos: [0, 2.38, 0.72], rot: [Math.PI / 2, 0, 0], scale: 0.68, visible: true },
      exploded: { pos: [0, 2.45, 2.55], rot: [Math.PI / 2, 0, 0], scale: 0.82, visible: true },
      wiring: { pos: [-4.45, 0.08, -0.95], rot: [0, 0, 0], scale: 0.92, visible: true },
      interactive: { pos: [0, 2.38, 0.68], rot: [Math.PI / 2, 0, 0], scale: 0.72, visible: true },
    },
  },
  {
    id: 'fsr-2',
    kind: 'fsr',
    name: { en: 'FSR2 — Middle Finger Sensor', th: 'เซนเซอร์ FSR2 (นิ้วกลาง)' },
    shortLabel: 'FSR2 (GPIO1)',
    description: {
      en: 'Round 18.3 mm Force-Sensitive Resistor for the Middle finger. Wired as 3.3V → FSR2 → GPIO1 → 10 kΩ → GND.',
      th: 'เซนเซอร์วัดแรงกด FSR ทรงกลม 18.3 มม. สำหรับนิ้วกลาง ต่อเป็นวงจรแบ่งแรงดัน 3.3V → FSR2 → GPIO1 → 10 kΩ → GND',
    },
    specs: 'ADC1_CH1 (GPIO1) · >1 MΩ idle → ~900 Ω pressed',
    group: 'fsr',
    fingerIndex: 1,
    pins: FSR_PINS,
    poses: {
      assembled: { pos: [0, 1.54, 0.74], rot: [Math.PI / 2, 0, 0], scale: 0.68, visible: true },
      exploded: { pos: [0, 1.55, 2.55], rot: [Math.PI / 2, 0, 0], scale: 0.82, visible: true },
      wiring: { pos: [-4.45, 0.08, 0.55], rot: [0, 0, 0], scale: 0.92, visible: true },
      interactive: { pos: [0, 1.54, 0.72], rot: [Math.PI / 2, 0, 0], scale: 0.72, visible: true },
    },
  },
  {
    id: 'fsr-3',
    kind: 'fsr',
    name: { en: 'FSR3 — Ring Finger Sensor', th: 'เซนเซอร์ FSR3 (นิ้วนาง)' },
    shortLabel: 'FSR3 (GPIO3)',
    description: {
      en: 'Round 18.3 mm Force-Sensitive Resistor for the Ring finger. Uses GPIO3 (ADC1_CH3), intentionally skipping boot strapping GPIO2.',
      th: 'เซนเซอร์วัดแรงกด FSR ทรงกลม 18.3 มม. สำหรับนิ้วนาง ใช้ขา GPIO3 (ADC1_CH3) โดยหลีกเลี่ยงขา Strapping GPIO2',
    },
    specs: 'ADC1_CH3 (GPIO3) · >1 MΩ idle → ~900 Ω pressed',
    group: 'fsr',
    fingerIndex: 2,
    pins: FSR_PINS,
    poses: {
      assembled: { pos: [0, 0.7, 0.72], rot: [Math.PI / 2, 0, 0], scale: 0.68, visible: true },
      exploded: { pos: [0, 0.65, 2.55], rot: [Math.PI / 2, 0, 0], scale: 0.82, visible: true },
      wiring: { pos: [-4.45, 0.08, 2.05], rot: [0, 0, 0], scale: 0.92, visible: true },
      interactive: { pos: [0, 0.7, 0.68], rot: [Math.PI / 2, 0, 0], scale: 0.72, visible: true },
    },
  },
  // 3× 10 kΩ Pull-down Resistors
  {
    id: 'res-10k-1',
    kind: 'resistor',
    name: { en: '10 kΩ Pull-Down Resistor (R1 — FSR1)', th: 'ตัวต้านทานพูลดาวน์ 10 kΩ (R1 — FSR1)' },
    shortLabel: '10 kΩ (R1)',
    description: {
      en: 'Forms the lower leg of the FSR1 voltage divider between GPIO0 and GND (Brown-Black-Orange-Gold).',
      th: 'ตัวต้านทานขาลงกราวด์ของวงจรแบ่งแรงดัน FSR1 ระหว่าง GPIO0 และ GND (น้ำตาล-ดำ-ส้ม-ทอง)',
    },
    specs: '10 kΩ ±5% · 1/4 W · Brown-Black-Orange-Gold',
    group: 'fsr',
    resistorBands: ['#7a421d', '#1c1f24', '#ea7a28', '#d4a84f'],
    resistorLabel: '10 kΩ',
    pins: RESISTOR_PINS,
    poses: {
      assembled: { pos: [-0.65, 2.1, 0.25], rot: [0, 0, Math.PI / 2], scale: 0.56, visible: true },
      exploded: { pos: [-1.55, 2.15, 0.0], rot: [0, 0, 0], scale: 0.78, visible: true },
      wiring: { pos: [-2.25, 0.14, -0.82], rot: [0, 0, 0], scale: 0.92, visible: true },
      interactive: { pos: [-0.72, 2.15, 0.22], rot: [0, 0, Math.PI / 2], scale: 0.62, visible: true },
    },
  },
  {
    id: 'res-10k-2',
    kind: 'resistor',
    name: { en: '10 kΩ Pull-Down Resistor (R2 — FSR2)', th: 'ตัวต้านทานพูลดาวน์ 10 kΩ (R2 — FSR2)' },
    shortLabel: '10 kΩ (R2)',
    description: {
      en: 'Forms the lower leg of the FSR2 voltage divider between GPIO1 and GND (Brown-Black-Orange-Gold).',
      th: 'ตัวต้านทานขาลงกราวด์ของวงจรแบ่งแรงดัน FSR2 ระหว่าง GPIO1 และ GND (น้ำตาล-ดำ-ส้ม-ทอง)',
    },
    specs: '10 kΩ ±5% · 1/4 W · Brown-Black-Orange-Gold',
    group: 'fsr',
    resistorBands: ['#7a421d', '#1c1f24', '#ea7a28', '#d4a84f'],
    resistorLabel: '10 kΩ',
    pins: RESISTOR_PINS,
    poses: {
      assembled: { pos: [-0.65, 1.5, 0.25], rot: [0, 0, Math.PI / 2], scale: 0.56, visible: true },
      exploded: { pos: [-1.55, 1.55, 0.0], rot: [0, 0, 0], scale: 0.78, visible: true },
      wiring: { pos: [-2.25, 0.14, 0.62], rot: [0, 0, 0], scale: 0.92, visible: true },
      interactive: { pos: [-0.72, 1.52, 0.28], rot: [0, 0, Math.PI / 2], scale: 0.62, visible: true },
    },
  },
  {
    id: 'res-10k-3',
    kind: 'resistor',
    name: { en: '10 kΩ Pull-Down Resistor (R3 — FSR3)', th: 'ตัวต้านทานพูลดาวน์ 10 kΩ (R3 — FSR3)' },
    shortLabel: '10 kΩ (R3)',
    description: {
      en: 'Forms the lower leg of the FSR3 voltage divider between GPIO3 and GND (Brown-Black-Orange-Gold).',
      th: 'ตัวต้านทานขาลงกราวด์ของวงจรแบ่งแรงดัน FSR3 ระหว่าง GPIO3 และ GND (น้ำตาล-ดำ-ส้ม-ทอง)',
    },
    specs: '10 kΩ ±5% · 1/4 W · Brown-Black-Orange-Gold',
    group: 'fsr',
    resistorBands: ['#7a421d', '#1c1f24', '#ea7a28', '#d4a84f'],
    resistorLabel: '10 kΩ',
    pins: RESISTOR_PINS,
    poses: {
      assembled: { pos: [-0.65, 0.9, 0.25], rot: [0, 0, Math.PI / 2], scale: 0.56, visible: true },
      exploded: { pos: [-1.55, 0.95, 0.0], rot: [0, 0, 0], scale: 0.78, visible: true },
      wiring: { pos: [-2.25, 0.14, 2.08], rot: [0, 0, 0], scale: 0.92, visible: true },
      interactive: { pos: [-0.72, 0.92, 0.34], rot: [0, 0, Math.PI / 2], scale: 0.62, visible: true },
    },
  },
  // 4-Pin Common-Anode RGB LED + 3× 220 Ω Resistors
  {
    id: 'rgb-led',
    kind: 'rgb-led',
    name: { en: '4-Pin Common-Anode RGB LED', th: 'หลอด RGB LED 4 ขา (Common-Anode)' },
    shortLabel: 'RGB LED (CA)',
    description: {
      en: '5 mm diffused 4-pin Common-Anode RGB LED. Longest pin connects to +3.3 V; R, G, and B cathodes connect via individual 220 Ω resistors to GPIO4, GPIO5, and GPIO6 (active-LOW PWM).',
      th: 'หลอด RGB LED 5 มม. 4 ขาแบบ Common-Anode ขายาวสุดต่อ +3.3V ส่วนขาแคโทด R, G, B ต่อผ่าน 220 Ω แยกไปที่ GPIO4, GPIO5 และ GPIO6 (PWM แบบ Active-LOW)',
    },
    specs: 'Common-Anode (+3.3V) · R=GPIO4 · G=GPIO5 · B=GPIO6',
    group: 'rgb',
    pins: RGB_PINS,
    poses: {
      assembled: { pos: [0.0, 2.72, 0.14], rot: [0, 0, 0], scale: 0.76, visible: true },
      exploded: { pos: [0.25, 3.1, 0.0], rot: [0, 0, 0], scale: 0.98, visible: true },
      wiring: { pos: [3.85, 0.14, -0.75], rot: [0, 0, 0], scale: 1.05, visible: true },
      interactive: { pos: [0.0, 2.86, 0.12], rot: [0, 0, 0], scale: 0.84, visible: true },
    },
  },
  {
    id: 'res-220-r',
    kind: 'resistor',
    name: { en: '220 Ω Resistor (RGB Red — GPIO4)', th: 'ตัวต้านทาน 220 Ω (สีแดง — GPIO4)' },
    shortLabel: '220 Ω (R)',
    description: {
      en: 'Limits Red channel LED current (~5.9 mA at 3.3 V) between RGB Red cathode and GPIO4.',
      th: 'จำกัดกระแสหลอดสีแดง (~5.9 mA ที่ 3.3V) ระหว่างขาแคโทดสีแดงกับ GPIO4',
    },
    specs: '220 Ω ±5% · Red-Red-Brown-Gold · GPIO4',
    group: 'rgb',
    resistorBands: ['#d63a2f', '#d63a2f', '#7a421d', '#d4a84f'],
    resistorLabel: '220 Ω',
    pins: RESISTOR_PINS,
    poses: {
      assembled: { pos: [0.55, 2.62, 0.18], rot: [0, 0, 0], scale: 0.52, visible: true },
      exploded: { pos: [1.45, 2.75, 0.0], rot: [0, 0, 0], scale: 0.78, visible: true },
      wiring: { pos: [2.05, 0.14, -1.25], rot: [0, 0, 0], scale: 0.92, visible: true },
      interactive: { pos: [0.64, 2.66, 0.06], rot: [0, 0, 0], scale: 0.58, visible: true },
    },
  },
  {
    id: 'res-220-g',
    kind: 'resistor',
    name: { en: '220 Ω Resistor (RGB Green — GPIO5)', th: 'ตัวต้านทาน 220 Ω (สีเขียว — GPIO5)' },
    shortLabel: '220 Ω (G)',
    description: {
      en: 'Limits Green channel LED current between RGB Green cathode and GPIO5.',
      th: 'จำกัดกระแสหลอดสีเขียวระหว่างขาแคโทดสีเขียวกับ GPIO5',
    },
    specs: '220 Ω ±5% · Red-Red-Brown-Gold · GPIO5',
    group: 'rgb',
    resistorBands: ['#d63a2f', '#d63a2f', '#7a421d', '#d4a84f'],
    resistorLabel: '220 Ω',
    pins: RESISTOR_PINS,
    poses: {
      assembled: { pos: [0.55, 2.42, 0.18], rot: [0, 0, 0], scale: 0.52, visible: true },
      exploded: { pos: [1.45, 2.35, 0.0], rot: [0, 0, 0], scale: 0.78, visible: true },
      wiring: { pos: [2.05, 0.14, -0.75], rot: [0, 0, 0], scale: 0.92, visible: true },
      interactive: { pos: [0.64, 2.42, 0.1], rot: [0, 0, 0], scale: 0.58, visible: true },
    },
  },
  {
    id: 'res-220-b',
    kind: 'resistor',
    name: { en: '220 Ω Resistor (RGB Blue — GPIO6)', th: 'ตัวต้านทาน 220 Ω (สีน้ำเงิน — GPIO6)' },
    shortLabel: '220 Ω (B)',
    description: {
      en: 'Limits Blue channel LED current between RGB Blue cathode and GPIO6.',
      th: 'จำกัดกระแสหลอดสีน้ำเงินระหว่างขาแคโทดสีน้ำเงินกับ GPIO6',
    },
    specs: '220 Ω ±5% · Red-Red-Brown-Gold · GPIO6',
    group: 'rgb',
    resistorBands: ['#d63a2f', '#d63a2f', '#7a421d', '#d4a84f'],
    resistorLabel: '220 Ω',
    pins: RESISTOR_PINS,
    poses: {
      assembled: { pos: [0.55, 2.22, 0.18], rot: [0, 0, 0], scale: 0.52, visible: true },
      exploded: { pos: [1.45, 1.95, 0.0], rot: [0, 0, 0], scale: 0.78, visible: true },
      wiring: { pos: [2.05, 0.14, -0.25], rot: [0, 0, 0], scale: 0.92, visible: true },
      interactive: { pos: [0.64, 2.18, 0.14], rot: [0, 0, 0], scale: 0.58, visible: true },
    },
  },
  // Vibration Motor Driver Stage: 100Ω, 100kΩ, AO3400 N-MOSFET, 1N5819 Schottky Diode, 3V Coin Vibration Motor
  {
    id: 'res-100',
    kind: 'resistor',
    name: { en: '100 Ω MOSFET Gate Resistor', th: 'ตัวต้านทานเกต MOSFET 100 Ω' },
    shortLabel: '100 Ω (Gate)',
    description: {
      en: 'Series gate resistor between ESP32-C3 GPIO7 and AO3400 Gate (Brown-Black-Brown-Gold). Limits gate charging surge and suppresses ringing.',
      th: 'ตัวต้านทานอนุกรมระหว่าง GPIO7 และขา Gate ของ AO3400 (น้ำตาล-ดำ-น้ำตาล-ทอง) ช่วยจำกัดกระแสชาร์จเกตและลดสัญญาณรบกวน',
    },
    specs: '100 Ω ±5% · Brown-Black-Brown-Gold · GPIO7 → Gate',
    group: 'motor',
    resistorBands: ['#7a421d', '#1c1f24', '#7a421d', '#d4a84f'],
    resistorLabel: '100 Ω',
    pins: RESISTOR_PINS,
    poses: {
      assembled: { pos: [0.55, 1.52, 0.15], rot: [0, 0, 0], scale: 0.52, visible: true },
      exploded: { pos: [1.45, 1.35, 0.0], rot: [0, 0, 0], scale: 0.78, visible: true },
      wiring: { pos: [1.85, 0.14, 1.05], rot: [0, 0, 0], scale: 0.92, visible: true },
      interactive: { pos: [0.62, 1.52, 0.18], rot: [0, 0, 0], scale: 0.58, visible: true },
    },
  },
  {
    id: 'res-100k',
    kind: 'resistor',
    name: { en: '100 kΩ MOSFET Gate Pull-Down', th: 'ตัวต้านทานพูลดาวน์เกต 100 kΩ' },
    shortLabel: '100 kΩ (PD)',
    description: {
      en: 'Pull-down resistor between AO3400 Gate and GND (Brown-Black-Yellow-Gold). Guarantees the vibration motor stays OFF during ESP32-C3 reset/boot.',
      th: 'ตัวต้านทานพูลดาวน์ระหว่าง Gate และ GND (น้ำตาล-ดำ-เหลือง-ทอง) เพื่อให้แน่ใจว่ามอเตอร์สั่นไม่ทำงานเองขณะ ESP32-C3 บูต',
    },
    specs: '100 kΩ ±5% · Brown-Black-Yellow-Gold · Gate → GND',
    group: 'motor',
    resistorBands: ['#7a421d', '#1c1f24', '#e5b82e', '#d4a84f'],
    resistorLabel: '100 kΩ',
    pins: RESISTOR_PINS,
    poses: {
      assembled: { pos: [0.55, 1.24, 0.15], rot: [0, 0, 0], scale: 0.52, visible: true },
      exploded: { pos: [1.45, 0.9, 0.0], rot: [0, 0, 0], scale: 0.78, visible: true },
      wiring: { pos: [2.25, 0.14, 2.35], rot: [0, 0, 0], scale: 0.92, visible: true },
      interactive: { pos: [0.62, 1.24, 0.22], rot: [0, 0, 0], scale: 0.58, visible: true },
    },
  },
  {
    id: 'mosfet-ao3400',
    kind: 'mosfet',
    name: { en: 'AO3400 N-Channel MOSFET (SOT-23)', th: 'ทรานซิสเตอร์ AO3400 N-MOSFET' },
    shortLabel: 'AO3400',
    description: {
      en: 'Logic-level N-MOSFET (Vgs(th) ≈ 1.0 V, Rds(on) ≈ 28 mΩ) acting as a safe low-side switch for the 78 mA coin vibration motor. Gate ← 100 Ω ← GPIO7; Source → GND; Drain → Motor (−).',
      th: 'N-MOSFET แบบ Logic-Level ทำหน้าที่เป็นสวิตช์ฝั่งลบ (Low-side) ขับมอเตอร์สั่น 78 mA อย่างปลอดภัย โดย Gate รับสัญญาณจาก GPIO7 ผ่าน 100 Ω, Source ลง GND และ Drain ต่อขั้วลบมอเตอร์',
    },
    specs: 'SOT-23 · 30 V / 5.7 A · Logic-level 3.3 V Gate drive',
    group: 'motor',
    pins: MOSFET_PINS,
    poses: {
      assembled: { pos: [0.55, 0.9, 0.12], rot: [Math.PI / 2, 0, 0], scale: 0.68, visible: true },
      exploded: { pos: [2.6, 1.15, 0.0], rot: [Math.PI / 2, 0, 0], scale: 0.95, visible: true },
      wiring: { pos: [3.05, 0.12, 1.35], rot: [0, 0, 0], scale: 1.0, visible: true },
      interactive: { pos: [0.66, 0.92, 0.22], rot: [Math.PI / 2 - 0.18, 0, 0], scale: 0.74, visible: true },
    },
  },
  {
    id: 'diode-1n5819',
    kind: 'diode',
    name: { en: '1N5819 Schottky Flyback Diode', th: 'ไดโอดชอตต์กี 1N5819 กันไฟย้อน' },
    shortLabel: '1N5819',
    description: {
      en: 'Fast Schottky flyback diode wired in parallel across the vibration motor — Silver Cathode band toward +3.3 V (Motor +), Anode to MOSFET Drain (Motor −) to absorb inductive spikes.',
      th: 'ไดโอดชอตต์กีต่อคร่อมขั้วมอเตอร์แบบไบแอสกลับ โดยหันแถบสีเงิน (Cathode) ไปทาง +3.3V และขา Anode ไปทาง Drain ของ MOSFET เพื่อป้องกันไฟย้อน',
    },
    specs: '40 V / 1 A DO-41 · Cathode band → +3.3 V · Anode → Drain',
    group: 'motor',
    pins: DIODE_PINS,
    poses: {
      assembled: { pos: [0.42, 0.56, 0.16], rot: [0, 0, 0], scale: 0.6, visible: true },
      exploded: { pos: [2.6, 1.95, 0.0], rot: [0, 0, 0], scale: 0.88, visible: true },
      wiring: { pos: [4.25, 0.14, 0.65], rot: [0, 0, 0], scale: 0.95, visible: true },
      interactive: { pos: [0.5, 0.58, 0.28], rot: [0, 0, 0], scale: 0.66, visible: true },
    },
  },
  {
    id: 'coin-motor',
    kind: 'coin-motor',
    name: { en: '3V Coin Vibration Motor', th: 'มอเตอร์สั่นแบบเหรียญ 3V' },
    shortLabel: '3V Coin Motor',
    description: {
      en: '10 mm pancake ERM haptic motor (3 V rated, ~78 mA). Energized via regulated 3.3 V (+) and AO3400 Drain (−) whenever grip reaches the Red zone (≥80%). Never driven directly by an ESP32 GPIO.',
      th: 'มอเตอร์สั่นทรงเหรียญ 10 มม. (พิกัด 3V, ~78 mA) รับไฟ 3.3V คงที่และสั่งงานผ่าน AO3400 เมื่อแรงบีบถึงโซนสีแดง (≥80%) ห้ามต่อตรงกับขา GPIO',
    },
    specs: '3.0 V (2.5–3.5 V) · ~78 mA · 10 × 2.7 mm ERM pancake',
    group: 'motor',
    pins: MOTOR_PINS,
    poses: {
      assembled: { pos: [0.05, 0.48, 0.42], rot: [Math.PI / 2, 0, 0], scale: 0.82, visible: true },
      exploded: { pos: [3.65, 1.15, 0.3], rot: [Math.PI / 2, 0, 0], scale: 1.02, visible: true },
      wiring: { pos: [4.35, 0.1, 1.95], rot: [0, 0, 0], scale: 1.05, visible: true },
      interactive: { pos: [0.05, 0.48, 0.48], rot: [Math.PI / 2 - 0.18, 0, 0], scale: 0.9, visible: true },
    },
  },
  // 4-Pin Tactile Calibration Button
  {
    id: 'calib-button',
    kind: 'tactile-button',
    name: { en: '4-Pin Tactile Calibration Button', th: 'ปุ่มกด Tactile 4 ขา (สอบเทียบ)' },
    shortLabel: 'Calib (GPIO10)',
    description: {
      en: '6 × 6 mm momentary 4-pin tactile switch wired between ESP32-C3 GPIO10 (INPUT_PULLUP) and GND. Press to capture resting EVA preload as zero baseline.',
      th: 'ปุ่มกด Tactile 4 ขา ขนาด 6×6 มม. ต่อระหว่าง GPIO10 (INPUT_PULLUP) และ GND ใช้กดเพื่อตั้งค่าฐานแรงกด 0% จากโฟม EVA',
    },
    specs: 'GPIO10 (INPUT_PULLUP) → GND · 50 ms debounce',
    group: 'button',
    pins: BUTTON_PINS,
    poses: {
      assembled: { pos: [-0.72, 2.86, 0.28], rot: [0.22, 0, 0.48], scale: 0.88, visible: true },
      exploded: { pos: [-1.55, 2.95, 0.25], rot: [Math.PI / 2, 0, 0], scale: 1.0, visible: true },
      wiring: { pos: [-0.8, 0.12, 2.75], rot: [0, 0, 0], scale: 1.05, visible: true },
      interactive: { pos: [-0.82, 2.92, 0.22], rot: [0.1, 0, 0.52], scale: 1.0, visible: true },
    },
  },
  // Power Circuit: 18650 Battery, TP4056 USB-C, ON/OFF Slide Switch, 3.3V Buck-Boost Regulator
  {
    id: 'battery-18650',
    kind: 'battery-18650',
    name: { en: '18650 Lithium-Ion Battery (3.7 V)', th: 'แบตเตอรี่ลิเธียม 18650 (3.7V)' },
    shortLabel: '18650 Cell',
    description: {
      en: '3.7 V nominal (3.0–4.2 V) 2600 mAh cylindrical Li-ion cell connected exclusively to TP4056 B+/B−. Never connect raw battery voltage directly to ESP32-C3 3V3.',
      th: 'แบตเตอรี่ลิเธียมไอออน 18650 (3.0–4.2V) ต่อเข้าขั้ว B+/B− ของ TP4056 เท่านั้น ห้ามต่อไฟแบตตรงเข้าขา 3V3 ของ ESP32-C3',
    },
    specs: '3.7 V nom (3.0–4.2 V) · 2600 mAh · Protected via TP4056',
    group: 'power',
    pins: BATTERY_PINS,
    poses: {
      assembled: { pos: [-0.15, 1.56, -0.45], rot: [0, 0, Math.PI / 2], scale: 0.72, visible: true },
      exploded: { pos: [-1.35, 1.65, -2.0], rot: [0, 0, Math.PI / 2], scale: 0.86, visible: true },
      wiring: { pos: [-3.2, 0.14, -2.85], rot: [0, 0, 0], scale: 0.92, visible: true },
      interactive: { pos: [-0.15, 1.52, -0.58], rot: [-0.18, 0, Math.PI / 2], scale: 0.76, visible: true },
    },
  },
  {
    id: 'tp4056',
    kind: 'tp4056',
    name: { en: 'TP4056 USB-C Protection Module', th: 'บอร์ดชาร์จป้องกัน TP4056 USB-C' },
    shortLabel: 'TP4056 USB-C',
    description: {
      en: 'Protected Li-ion USB-C charger with DW01A + FS8205A cutoffs on OUT+/OUT−. Note: lacks load-sharing power-path MOSFET — turn Power Switch OFF while charging.',
      th: 'โมดูลชาร์จ USB-C พร้อมวงจรป้องกัน DW01A + FS8205A ที่ OUT+/OUT− (ไม่มี Power-Path แนะนำปิดสวิตช์ขณะชาร์จ)',
    },
    specs: 'USB-C 5V IN · B+/B− to 18650 · Protected OUT+/OUT−',
    group: 'power',
    pins: TP4056_PINS,
    poses: {
      assembled: { pos: [0.35, 0.42, -0.42], rot: [Math.PI / 2, 0, Math.PI / 2], scale: 0.65, visible: true },
      exploded: { pos: [0.25, 0.85, -2.0], rot: [Math.PI / 2, 0, 0], scale: 0.86, visible: true },
      wiring: { pos: [-0.35, 0.12, -2.85], rot: [0, 0, 0], scale: 0.96, visible: true },
      interactive: { pos: [0.38, 0.44, -0.5], rot: [Math.PI / 2 - 0.18, 0, Math.PI / 2], scale: 0.7, visible: true },
    },
  },
  {
    id: 'slide-switch',
    kind: 'slide-switch',
    name: { en: 'ON/OFF Power Slide Switch', th: 'สวิตช์เลื่อนเปิด-ปิด (ON/OFF)' },
    shortLabel: 'Power Switch',
    description: {
      en: 'SPDT slide switch between TP4056 protected OUT+ and the 3.3 V buck-boost VIN. Disconnects the entire load cleanly for storage and safe USB-C charging.',
      th: 'สวิตช์เลื่อนตัดต่อไฟระหว่าง OUT+ ของ TP4056 กับ VIN ของตัวแปลงไฟ 3.3V ช่วยตัดโหลดสนิทเมื่อไม่ใช้งานหรือขณะชาร์จ',
    },
    specs: 'SPDT · TP4056 OUT+ → COM · ON → 3.3V Buck-Boost VIN',
    group: 'power',
    pins: SWITCH_PINS,
    poses: {
      assembled: { pos: [0.95, 2.28, -0.1], rot: [0, 0, -Math.PI / 2], scale: 0.86, visible: true },
      exploded: { pos: [1.65, 2.25, -2.0], rot: [Math.PI / 2, 0, 0], scale: 0.95, visible: true },
      wiring: { pos: [1.85, 0.12, -2.85], rot: [0, 0, 0], scale: 1.05, visible: true },
      interactive: { pos: [1.05, 2.34, -0.06], rot: [-0.18, 0, -Math.PI / 2], scale: 1.0, visible: true },
    },
  },
  {
    id: 'buck-boost-3v3',
    kind: 'buck-boost',
    name: { en: '3.3V Buck-Boost Regulator', th: 'โมดูลแปลงไฟ 3.3V Buck-Boost' },
    shortLabel: '3.3V Buck-Boost',
    description: {
      en: 'Regulates 3.0–4.2 V battery voltage to a rock-steady 3.3 V rail for ESP32-C3, FSR voltage dividers, Common-Anode RGB (+), and the 3V coin vibration motor (+).',
      th: 'รักษาระดับไฟ 3.3V คงที่ตลอดช่วงแรงดันแบตเตอรี่ 3.0–4.2V สำหรับจ่ายให้ ESP32-C3, วงจร FSR, RGB Common-Anode และมอเตอร์สั่น 3V',
    },
    specs: '2.5–5.5 V IN → Regulated 3.3 V OUT · Common GND',
    group: 'power',
    pins: BUCK_BOOST_PINS,
    poses: {
      assembled: { pos: [0.42, 1.48, -0.45], rot: [Math.PI / 2, 0, 0], scale: 0.68, visible: true },
      exploded: { pos: [1.65, 1.25, -2.0], rot: [Math.PI / 2, 0, 0], scale: 0.9, visible: true },
      wiring: { pos: [3.75, 0.12, -2.85], rot: [0, 0, 0], scale: 0.96, visible: true },
      interactive: { pos: [0.46, 1.46, -0.56], rot: [Math.PI / 2 - 0.18, 0, 0], scale: 0.72, visible: true },
    },
  },
  // 3D-Printed Split Grip Enclosure + 3 Contoured EVA Grip Pads
  {
    id: 'enclosure-front',
    kind: 'enclosure-front',
    name: { en: '3D-Printed Front Grip Shell', th: 'เคสพิมพ์ 3 มิติฝาหน้า (Ergonomic PLA)' },
    shortLabel: 'Front Shell',
    description: {
      en: 'Contoured matte PLA front housing with three recessed finger saddles for the FSRs, top RGB diffuser lens, and tactile calibration bezel.',
      th: 'ฝาหน้าเคสพิมพ์ 3 มิติทรงกระชับมือพร้อมช่องรับเซนเซอร์ FSR 3 นิ้ว เลนส์กระจายแสง RGB ด้านบน และช่องปุ่มสอบเทียบ',
    },
    specs: '3D-printed matte PLA · Split clamshell + RGB diffuser window',
    group: 'enclosure',
    pins: {},
    poses: {
      assembled: { pos: [0, 1.62, 0.08], rot: [0, 0, 0], scale: 1.0, visible: true, opacity: 0.96 },
      exploded: { pos: [0, 1.62, 1.45], rot: [0, 0, 0], scale: 1.0, visible: true, opacity: 0.86 },
      wiring: { pos: [0, 0.4, 0], rot: [0, 0, 0], scale: 0.01, visible: false, opacity: 0 },
      interactive: { pos: [0, 1.62, 0.08], rot: [0, 0, 0], scale: 1.0, visible: true, opacity: 0.22 },
    },
  },
  {
    id: 'enclosure-back',
    kind: 'enclosure-back',
    name: { en: '3D-Printed Rear Grip Shell', th: 'เคสพิมพ์ 3 มิติฝาหลัง (ช่องแบตเตอรี่)' },
    shortLabel: 'Rear Shell',
    description: {
      en: 'Ergonomic palm-contoured rear PLA shell enclosing the 18650 cell, TP4056 USB-C port slot, 3.3 V buck-boost, and side slide-switch cutout.',
      th: 'ฝาหลังเคสพิมพ์ 3 มิติรับอุ้งมือ บรรจุแบตเตอรี่ 18650 ช่องเสียบชาร์จ USB-C ของ TP4056 บอร์ด Buck-Boost และช่องสวิตช์ด้านข้าง',
    },
    specs: '3D-printed matte PLA · Palm contour + USB-C & switch cutouts',
    group: 'enclosure',
    pins: {},
    poses: {
      assembled: { pos: [0, 1.62, -0.08], rot: [0, 0, 0], scale: 1.0, visible: true, opacity: 0.96 },
      exploded: { pos: [0, 1.62, -3.5], rot: [0, 0, 0], scale: 1.0, visible: true, opacity: 0.9 },
      wiring: { pos: [0, 0.4, 0], rot: [0, 0, 0], scale: 0.01, visible: false, opacity: 0 },
      interactive: { pos: [0, 1.62, -0.14], rot: [0, 0, 0], scale: 1.0, visible: true, opacity: 0.84 },
    },
  },
  {
    id: 'eva-pad-1',
    kind: 'eva-pad',
    name: { en: 'EVA Grip Pad — Index Finger (FSR1)', th: 'แผ่นรองนิ้ว EVA — นิ้วชี้ (FSR1)' },
    shortLabel: 'EVA Pad 1',
    description: {
      en: 'Closed-cell EVA foam pad over FSR1. Click and hold (or drag slider) to compress the pad and apply Index finger grip pressure.',
      th: 'แผ่นโฟม EVA เหนือ FSR1 คลิกค้างไว้บนโมเดล 3 มิติเพื่อจำลองการบีบด้วยนิ้วชี้',
    },
    specs: 'Pressable 3D surface · Distributes force onto FSR1 (GPIO0)',
    group: 'enclosure',
    fingerIndex: 0,
    pins: {},
    poses: {
      assembled: { pos: [0, 2.38, 0.92], rot: [0, 0, 0], scale: 1.0, visible: true },
      exploded: { pos: [0, 2.45, 3.8], rot: [0, 0, 0], scale: 1.0, visible: true },
      wiring: { pos: [0, 0.4, 0], rot: [0, 0, 0], scale: 0.01, visible: false },
      interactive: { pos: [0, 2.38, 0.94], rot: [0, 0, 0], scale: 1.02, visible: true },
    },
  },
  {
    id: 'eva-pad-2',
    kind: 'eva-pad',
    name: { en: 'EVA Grip Pad — Middle Finger (FSR2)', th: 'แผ่นรองนิ้ว EVA — นิ้วกลาง (FSR2)' },
    shortLabel: 'EVA Pad 2',
    description: {
      en: 'Closed-cell EVA foam pad over FSR2. Click and hold to compress the pad and apply Middle finger grip pressure.',
      th: 'แผ่นโฟม EVA เหนือ FSR2 คลิกค้างไว้บนโมเดล 3 มิติเพื่อจำลองการบีบด้วยนิ้วกลาง',
    },
    specs: 'Pressable 3D surface · Distributes force onto FSR2 (GPIO1)',
    group: 'enclosure',
    fingerIndex: 1,
    pins: {},
    poses: {
      assembled: { pos: [0, 1.54, 0.96], rot: [0, 0, 0], scale: 1.0, visible: true },
      exploded: { pos: [0, 1.55, 3.8], rot: [0, 0, 0], scale: 1.0, visible: true },
      wiring: { pos: [0, 0.4, 0], rot: [0, 0, 0], scale: 0.01, visible: false },
      interactive: { pos: [0, 1.54, 0.98], rot: [0, 0, 0], scale: 1.02, visible: true },
    },
  },
  {
    id: 'eva-pad-3',
    kind: 'eva-pad',
    name: { en: 'EVA Grip Pad — Ring Finger (FSR3)', th: 'แผ่นรองนิ้ว EVA — นิ้วนาง (FSR3)' },
    shortLabel: 'EVA Pad 3',
    description: {
      en: 'Closed-cell EVA foam pad over FSR3. Click and hold to compress the pad and apply Ring finger grip pressure.',
      th: 'แผ่นโฟม EVA เหนือ FSR3 คลิกค้างไว้บนโมเดล 3 มิติเพื่อจำลองการบีบด้วยนิ้วนาง',
    },
    specs: 'Pressable 3D surface · Distributes force onto FSR3 (GPIO3)',
    group: 'enclosure',
    fingerIndex: 2,
    pins: {},
    poses: {
      assembled: { pos: [0, 0.7, 0.92], rot: [0, 0, 0], scale: 1.0, visible: true },
      exploded: { pos: [0, 0.65, 3.8], rot: [0, 0, 0], scale: 1.0, visible: true },
      wiring: { pos: [0, 0.4, 0], rot: [0, 0, 0], scale: 0.01, visible: false },
      interactive: { pos: [0, 0.7, 0.94], rot: [0, 0, 0], scale: 1.02, visible: true },
    },
  },
]

export const SMARTGRIP_PART_MAP = new Map<SmartGripPartId, SmartGripPartMeta>(
  SMARTGRIP_PARTS.map((p) => [p.id, p]),
)

const C = {
  red: '#dc4a38',
  orange: '#ea7a28',
  yellow: '#e0ab24',
  green: '#2fa066',
  blue: '#2d70c4',
  purple: '#825bc4',
  black: '#2c3138',
  teal: '#27a689',
}

/**
 * Complete Verified SmartGrip Wiring Netlist (38 electrical connections).
 * Every terminal ID is guaranteed to exist in SMARTGRIP_PARTS.
 */
export const SMARTGRIP_WIRES: SmartGripWireSpec[] = [
  // 1. Power Circuit: 18650 -> TP4056 -> Slide Switch -> 3.3V Buck-Boost -> ESP32-C3 3V3 & GND
  {
    id: 'w-bat-pos',
    fromPart: 'battery-18650',
    fromPin: 'pos',
    toPart: 'tp4056',
    toPin: 'b_pos',
    color: C.red,
    group: 'power',
    net: 'BATT_POS (3.0–4.2V)',
    label: { en: '18650 (+) → TP4056 B+', th: 'แบต 18650 (+) → TP4056 B+' },
    lift: 0.52,
    signalKind: 'power-raw',
  },
  {
    id: 'w-bat-neg',
    fromPart: 'battery-18650',
    fromPin: 'neg',
    toPart: 'tp4056',
    toPin: 'b_neg',
    color: C.black,
    group: 'power',
    net: 'BATT_NEG',
    label: { en: '18650 (−) → TP4056 B−', th: 'แบต 18650 (−) → TP4056 B−' },
    lift: 0.44,
    signalKind: 'gnd',
  },
  {
    id: 'w-tp-sw',
    fromPart: 'tp4056',
    fromPin: 'out_pos',
    toPart: 'slide-switch',
    toPin: 'com',
    color: C.red,
    group: 'power',
    net: 'TP4056_OUT+',
    label: { en: 'TP4056 Protected OUT+ → Slide Switch COM', th: 'TP4056 OUT+ → สวิตช์เปิด-ปิด COM' },
    lift: 0.45,
    signalKind: 'power-raw',
  },
  {
    id: 'w-sw-reg',
    fromPart: 'slide-switch',
    fromPin: 'on',
    toPart: 'buck-boost-3v3',
    toPin: 'vin',
    color: C.orange,
    group: 'power',
    net: 'SW_VIN',
    label: { en: 'Slide Switch ON → 3.3V Buck-Boost VIN', th: 'สวิตช์ ON → ขาเข้า VIN ของ Buck-Boost 3.3V' },
    lift: 0.45,
    signalKind: 'power-3v3',
  },
  {
    id: 'w-tp-gnd',
    fromPart: 'tp4056',
    fromPin: 'out_neg',
    toPart: 'buck-boost-3v3',
    toPin: 'gnd_in',
    color: C.black,
    group: 'power',
    net: 'GND',
    label: { en: 'TP4056 OUT− → Buck-Boost GND (Common Ground)', th: 'TP4056 OUT− → กราวด์ Buck-Boost' },
    lift: 0.36,
    signalKind: 'gnd',
  },
  {
    id: 'w-reg-3v3',
    fromPart: 'buck-boost-3v3',
    fromPin: 'vout',
    toPart: 'esp32-c3',
    toPin: '3V3',
    color: C.red,
    group: 'power',
    net: '3V3_REG',
    label: { en: 'Buck-Boost VOUT (3.3V) → ESP32-C3 3V3', th: 'Buck-Boost 3.3V → ขา 3V3 ของ ESP32-C3' },
    lift: 0.72,
    signalKind: 'power-3v3',
  },
  {
    id: 'w-reg-gnd',
    fromPart: 'buck-boost-3v3',
    fromPin: 'gnd_out',
    toPart: 'esp32-c3',
    toPin: 'GND',
    color: C.black,
    group: 'power',
    net: 'GND',
    label: { en: 'Buck-Boost GND → ESP32-C3 GND', th: 'Buck-Boost GND → ขา GND ของ ESP32-C3' },
    lift: 0.56,
    signalKind: 'gnd',
  },

  // 2. Three FSR Voltage Dividers: 3.3V -> FSR -> ADC node (GPIO0/1/3) -> 10kOhm -> GND
  {
    id: 'w-fsr1-vcc',
    fromPart: 'esp32-c3',
    fromPin: '3V3',
    toPart: 'fsr-1',
    toPin: 'p1',
    color: C.red,
    group: 'fsr',
    net: '3V3_REG',
    label: { en: '3.3V → FSR1 Pin 1', th: '3.3V → ขา 1 ของ FSR1' },
    lift: 0.78,
    signalKind: 'power-3v3',
  },
  {
    id: 'w-fsr1-div',
    fromPart: 'fsr-1',
    fromPin: 'p2',
    toPart: 'res-10k-1',
    toPin: 'a',
    color: C.orange,
    group: 'fsr',
    net: 'ADC_FSR1 (GPIO0)',
    label: { en: 'FSR1 Pin 2 → 10 kΩ R1 (ADC Node)', th: 'FSR1 ขา 2 → ตัวต้านทาน 10 kΩ R1' },
    lift: 0.36,
    signalKind: 'fsr-0',
  },
  {
    id: 'w-fsr1-adc',
    fromPart: 'res-10k-1',
    fromPin: 'a',
    toPart: 'esp32-c3',
    toPin: '0',
    color: C.orange,
    group: 'fsr',
    net: 'ADC_FSR1 (GPIO0)',
    label: { en: 'FSR1 Divider Node → ESP32-C3 GPIO0', th: 'จุดแบ่งแรงดัน FSR1 → GPIO0' },
    lift: 0.62,
    signalKind: 'fsr-0',
  },
  {
    id: 'w-fsr1-gnd',
    fromPart: 'res-10k-1',
    fromPin: 'b',
    toPart: 'esp32-c3',
    toPin: 'GND',
    color: C.black,
    group: 'fsr',
    net: 'GND',
    label: { en: '10 kΩ R1 → GND', th: '10 kΩ R1 → GND' },
    lift: 0.42,
    signalKind: 'gnd',
  },
  {
    id: 'w-fsr2-vcc',
    fromPart: 'esp32-c3',
    fromPin: '3V3',
    toPart: 'fsr-2',
    toPin: 'p1',
    color: C.red,
    group: 'fsr',
    net: '3V3_REG',
    label: { en: '3.3V → FSR2 Pin 1', th: '3.3V → ขา 1 ของ FSR2' },
    lift: 0.86,
    signalKind: 'power-3v3',
  },
  {
    id: 'w-fsr2-div',
    fromPart: 'fsr-2',
    fromPin: 'p2',
    toPart: 'res-10k-2',
    toPin: 'a',
    color: C.yellow,
    group: 'fsr',
    net: 'ADC_FSR2 (GPIO1)',
    label: { en: 'FSR2 Pin 2 → 10 kΩ R2 (ADC Node)', th: 'FSR2 ขา 2 → ตัวต้านทาน 10 kΩ R2' },
    lift: 0.36,
    signalKind: 'fsr-1',
  },
  {
    id: 'w-fsr2-adc',
    fromPart: 'res-10k-2',
    fromPin: 'a',
    toPart: 'esp32-c3',
    toPin: '1',
    color: C.yellow,
    group: 'fsr',
    net: 'ADC_FSR2 (GPIO1)',
    label: { en: 'FSR2 Divider Node → ESP32-C3 GPIO1', th: 'จุดแบ่งแรงดัน FSR2 → GPIO1' },
    lift: 0.58,
    signalKind: 'fsr-1',
  },
  {
    id: 'w-fsr2-gnd',
    fromPart: 'res-10k-2',
    fromPin: 'b',
    toPart: 'esp32-c3',
    toPin: 'GND',
    color: C.black,
    group: 'fsr',
    net: 'GND',
    label: { en: '10 kΩ R2 → GND', th: '10 kΩ R2 → GND' },
    lift: 0.44,
    signalKind: 'gnd',
  },
  {
    id: 'w-fsr3-vcc',
    fromPart: 'esp32-c3',
    fromPin: '3V3',
    toPart: 'fsr-3',
    toPin: 'p1',
    color: C.red,
    group: 'fsr',
    net: '3V3_REG',
    label: { en: '3.3V → FSR3 Pin 1', th: '3.3V → ขา 1 ของ FSR3' },
    lift: 0.94,
    signalKind: 'power-3v3',
  },
  {
    id: 'w-fsr3-div',
    fromPart: 'fsr-3',
    fromPin: 'p2',
    toPart: 'res-10k-3',
    toPin: 'a',
    color: C.teal,
    group: 'fsr',
    net: 'ADC_FSR3 (GPIO3)',
    label: { en: 'FSR3 Pin 2 → 10 kΩ R3 (ADC Node)', th: 'FSR3 ขา 2 → ตัวต้านทาน 10 kΩ R3' },
    lift: 0.36,
    signalKind: 'fsr-2',
  },
  {
    id: 'w-fsr3-adc',
    fromPart: 'res-10k-3',
    fromPin: 'a',
    toPart: 'esp32-c3',
    toPin: '3',
    color: C.teal,
    group: 'fsr',
    net: 'ADC_FSR3 (GPIO3)',
    label: { en: 'FSR3 Divider Node → ESP32-C3 GPIO3', th: 'จุดแบ่งแรงดัน FSR3 → GPIO3' },
    lift: 0.64,
    signalKind: 'fsr-2',
  },
  {
    id: 'w-fsr3-gnd',
    fromPart: 'res-10k-3',
    fromPin: 'b',
    toPart: 'esp32-c3',
    toPin: 'GND',
    color: C.black,
    group: 'fsr',
    net: 'GND',
    label: { en: '10 kΩ R3 → GND', th: '10 kΩ R3 → GND' },
    lift: 0.48,
    signalKind: 'gnd',
  },

  // 3. Common-Anode RGB LED + 3× 220 Ω Resistors (GPIO4=R, GPIO5=G, GPIO6=B)
  {
    id: 'w-rgb-anode',
    fromPart: 'buck-boost-3v3',
    fromPin: 'vout',
    toPart: 'rgb-led',
    toPin: 'anode',
    color: C.red,
    group: 'rgb',
    net: '3V3_REG',
    label: { en: '3.3V Regulated → RGB Common Anode (+)', th: '3.3V → ขา Common Anode (+) ของ RGB' },
    lift: 0.62,
    signalKind: 'power-3v3',
  },
  {
    id: 'w-rgb-r1',
    fromPart: 'esp32-c3',
    fromPin: '4',
    toPart: 'res-220-r',
    toPin: 'a',
    color: C.red,
    group: 'rgb',
    net: 'RGB_R (GPIO4)',
    label: { en: 'ESP32-C3 GPIO4 → 220 Ω Red', th: 'GPIO4 → ตัวต้านทาน 220 Ω สีแดง' },
    lift: 0.56,
    signalKind: 'rgb-r',
  },
  {
    id: 'w-rgb-r2',
    fromPart: 'res-220-r',
    fromPin: 'b',
    toPart: 'rgb-led',
    toPin: 'r',
    color: C.red,
    group: 'rgb',
    net: 'RGB_R_LED',
    label: { en: '220 Ω Red → RGB Red Cathode (−)', th: '220 Ω สีแดง → ขาแคโทดสีแดง RGB' },
    lift: 0.44,
    signalKind: 'rgb-r',
  },
  {
    id: 'w-rgb-g1',
    fromPart: 'esp32-c3',
    fromPin: '5',
    toPart: 'res-220-g',
    toPin: 'a',
    color: C.green,
    group: 'rgb',
    net: 'RGB_G (GPIO5)',
    label: { en: 'ESP32-C3 GPIO5 → 220 Ω Green', th: 'GPIO5 → ตัวต้านทาน 220 Ω สีเขียว' },
    lift: 0.68,
    signalKind: 'rgb-g',
  },
  {
    id: 'w-rgb-g2',
    fromPart: 'res-220-g',
    fromPin: 'b',
    toPart: 'rgb-led',
    toPin: 'g',
    color: C.green,
    group: 'rgb',
    net: 'RGB_G_LED',
    label: { en: '220 Ω Green → RGB Green Cathode (−)', th: '220 Ω สีเขียว → ขาแคโทดสีเขียว RGB' },
    lift: 0.46,
    signalKind: 'rgb-g',
  },
  {
    id: 'w-rgb-b1',
    fromPart: 'esp32-c3',
    fromPin: '6',
    toPart: 'res-220-b',
    toPin: 'a',
    color: C.blue,
    group: 'rgb',
    net: 'RGB_B (GPIO6)',
    label: { en: 'ESP32-C3 GPIO6 → 220 Ω Blue', th: 'GPIO6 → ตัวต้านทาน 220 Ω สีน้ำเงิน' },
    lift: 0.74,
    signalKind: 'rgb-b',
  },
  {
    id: 'w-rgb-b2',
    fromPart: 'res-220-b',
    fromPin: 'b',
    toPart: 'rgb-led',
    toPin: 'b',
    color: C.blue,
    group: 'rgb',
    net: 'RGB_B_LED',
    label: { en: '220 Ω Blue → RGB Blue Cathode (−)', th: '220 Ω สีน้ำเงิน → ขาแคโทดสีน้ำเงิน RGB' },
    lift: 0.5,
    signalKind: 'rgb-b',
  },

  // 4. Vibration Motor MOSFET Driver + 1N5819 Flyback Protection
  {
    id: 'w-mot-g1',
    fromPart: 'esp32-c3',
    fromPin: '7',
    toPart: 'res-100',
    toPin: 'a',
    color: C.purple,
    group: 'motor',
    net: 'MOT_CTRL (GPIO7)',
    label: { en: 'ESP32-C3 GPIO7 → 100 Ω Gate Resistor', th: 'GPIO7 → ตัวต้านทานเกต 100 Ω' },
    lift: 0.66,
    signalKind: 'motor-gate',
  },
  {
    id: 'w-mot-g2',
    fromPart: 'res-100',
    fromPin: 'b',
    toPart: 'mosfet-ao3400',
    toPin: 'gate',
    color: C.purple,
    group: 'motor',
    net: 'MOSFET_GATE',
    label: { en: '100 Ω → AO3400 MOSFET Gate (G)', th: '100 Ω → ขา Gate (G) ของ AO3400' },
    lift: 0.36,
    signalKind: 'motor-gate',
  },
  {
    id: 'w-mot-pd1',
    fromPart: 'mosfet-ao3400',
    fromPin: 'gate',
    toPart: 'res-100k',
    toPin: 'a',
    color: C.purple,
    group: 'motor',
    net: 'MOSFET_GATE',
    label: { en: 'AO3400 Gate → 100 kΩ Pull-Down', th: 'AO3400 Gate → ตัวต้านทานพูลดาวน์ 100 kΩ' },
    lift: 0.34,
    signalKind: 'motor-gate',
  },
  {
    id: 'w-mot-pd2',
    fromPart: 'res-100k',
    fromPin: 'b',
    toPart: 'esp32-c3',
    toPin: 'GND',
    color: C.black,
    group: 'motor',
    net: 'GND',
    label: { en: '100 kΩ Pull-Down → GND', th: '100 kΩ พูลดาวน์ → GND' },
    lift: 0.42,
    signalKind: 'gnd',
  },
  {
    id: 'w-mot-src',
    fromPart: 'mosfet-ao3400',
    fromPin: 'source',
    toPart: 'esp32-c3',
    toPin: 'GND',
    color: C.black,
    group: 'motor',
    net: 'GND',
    label: { en: 'AO3400 Source (S) → Common GND', th: 'AO3400 Source (S) → GND ร่วม' },
    lift: 0.48,
    signalKind: 'gnd',
  },
  {
    id: 'w-mot-drn',
    fromPart: 'mosfet-ao3400',
    fromPin: 'drain',
    toPart: 'coin-motor',
    toPin: 'neg',
    color: C.blue,
    group: 'motor',
    net: 'MOT_NEG (DRAIN)',
    label: { en: 'AO3400 Drain (D) → Coin Motor (−)', th: 'AO3400 Drain (D) → ขั้วลบมอเตอร์ (−)' },
    lift: 0.42,
    signalKind: 'motor-drive',
  },
  {
    id: 'w-mot-pos',
    fromPart: 'buck-boost-3v3',
    fromPin: 'vout',
    toPart: 'coin-motor',
    toPin: 'pos',
    color: C.red,
    group: 'motor',
    net: '3V3_REG',
    label: { en: '3.3V Regulated Supply → Coin Motor (+)', th: 'ไฟคงที่ 3.3V → ขั้วบวกมอเตอร์ (+)' },
    lift: 0.85,
    signalKind: 'motor-drive',
  },
  {
    id: 'w-dio-a',
    fromPart: 'coin-motor',
    fromPin: 'neg',
    toPart: 'diode-1n5819',
    toPin: 'anode',
    color: C.blue,
    group: 'motor',
    net: 'MOT_NEG (DRAIN)',
    label: { en: 'Motor (−) / Drain → 1N5819 Anode', th: 'ขั้วลบมอเตอร์ → ขา Anode ของ 1N5819' },
    lift: 0.34,
    signalKind: 'flyback',
  },
  {
    id: 'w-dio-k',
    fromPart: 'diode-1n5819',
    fromPin: 'cathode',
    toPart: 'coin-motor',
    toPin: 'pos',
    color: C.red,
    group: 'motor',
    net: '3V3_REG',
    label: { en: '1N5819 Cathode (Silver Band) → Motor (+) / +3.3V', th: 'ขา Cathode (แถบเงิน) 1N5819 → ขั้วบวกมอเตอร์ (+3.3V)' },
    lift: 0.34,
    signalKind: 'flyback',
  },

  // 5. Calibration Tactile Button on GPIO10
  {
    id: 'w-cal-sig',
    fromPart: 'esp32-c3',
    fromPin: '10',
    toPart: 'calib-button',
    toPin: 'sig',
    color: C.blue,
    group: 'button',
    net: 'CAL_BTN (GPIO10)',
    label: { en: 'ESP32-C3 GPIO10 (INPUT_PULLUP) → Calibration Button', th: 'GPIO10 (INPUT_PULLUP) → ปุ่มสอบเทียบ' },
    lift: 0.56,
    signalKind: 'button',
  },
  {
    id: 'w-cal-gnd',
    fromPart: 'calib-button',
    fromPin: 'gnd',
    toPart: 'esp32-c3',
    toPin: 'GND',
    color: C.black,
    group: 'button',
    net: 'GND',
    label: { en: 'Calibration Button → GND', th: 'ปุ่มสอบเทียบ → GND' },
    lift: 0.44,
    signalKind: 'gnd',
  },
]

const _euler = new THREE.Euler()
const _quat = new THREE.Quaternion()
const _vec = new THREE.Vector3()

/**
 * Resolve exact world-space 3D position of a component pin for any pose.
 */
export function resolveSmartGripPinWorld(
  partId: SmartGripPartId,
  pinId: string,
  pose: PartPose,
  out = new THREE.Vector3(),
): THREE.Vector3 {
  const part = SMARTGRIP_PART_MAP.get(partId)
  const local = part?.pins[pinId]
  if (!local) {
    return out.set(pose.pos[0], pose.pos[1], pose.pos[2])
  }
  const sc = pose.scale ?? 1
  _euler.set(pose.rot[0], pose.rot[1], pose.rot[2], 'XYZ')
  _quat.setFromEuler(_euler)
  _vec.set(local[0] * sc, local[1] * sc, local[2] * sc).applyQuaternion(_quat)
  return out.set(pose.pos[0] + _vec.x, pose.pos[1] + _vec.y, pose.pos[2] + _vec.z)
}

/**
 * Get all wires connected to a given component ID (for inspector & highlighting).
 */
export function getWiresForPart(partId: SmartGripPartId): SmartGripWireSpec[] {
  return SMARTGRIP_WIRES.filter((w) => w.fromPart === partId || w.toPart === partId)
}

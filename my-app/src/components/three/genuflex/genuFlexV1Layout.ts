/**
 * GENU-Flex V1 (Lesson 23) — Canonical 3D Exploded & Flat-Wiring Hardware Manifest
 *
 * Covers the complete V1 Wearable IoT circuit (aligned 1:1 with genuFlexV1Data.ts & genuFlexV1Schematic.ts):
 * - Power Stage: Li-Po 3.7V Pouch → Protected TP4056 → Slide Switch → 3.3V Buck-Boost + 100µF/0.1µF Caps
 * - Core & Distribution: ESP32-C3 Super Mini (16-pin) + 4-Channel 3.3V I2C Distribution Hub
 * - 4 I2C Branch Devices: MPU6050 Thigh (0x68, AD0→GND), MPU6050 Shin (0x69, AD0→3.3V),
 *                         AS5600 Magnetic Rotary + Diametric Magnet (0x36, DIR→GND), OLED SSD1306 (0x3C)
 * - V1 Safety Interlocks: Emergency Release Micro-Switch Lever (GPIO2), A3144 Hall Detent Lock (GPIO3)
 * - Battery Telemetry: 100kΩ/100kΩ VBAT Divider Module (GPIO0 ADC1_CH0)
 * - User Controls & Feedback: 0° Calibration Button (GPIO10), 220 Ω Resistor + 5mm Status LED (GPIO6)
 */

import type { GenuFlexWearPartId } from '../../../store/useSimulatorStore.ts'

export type GenuFlexV1BoardPartId =
  | 'v1-esp32'
  | 'v1-i2c-hub'
  | 'v1-mpu-thigh'
  | 'v1-mpu-shin'
  | 'v1-as5600'
  | 'v1-oled'
  | 'v1-lipo'
  | 'v1-tp4056'
  | 'v1-switch'
  | 'v1-buck-boost'
  | 'v1-caps'
  | 'v1-vbat-div'
  | 'v1-emerg-sw'
  | 'v1-hall-detent'
  | 'v1-calib-btn'
  | 'v1-res-220'
  | 'v1-status-led'

export type GenuFlexV1LayoutMode = 'exploded' | 'wiring'

export type GenuFlexV1WireGroup = 'power' | 'i2c' | 'ad0' | 'safety' | 'vbat' | 'io'

export interface V1PartTransform {
  pos: [number, number, number]
  rot?: [number, number, number]
  scale?: number
}

export interface GenuFlexV1BoardPartMeta {
  id: GenuFlexV1BoardPartId
  wearPartId: GenuFlexWearPartId
  zone: 'power' | 'core' | 'i2c' | 'safety' | 'io'
  shortLabel: string
  name: { en: string; th: string }
  description: { en: string; th: string }
  specs: string
  i2cAddress?: string
  pins: Record<string, [number, number, number]>
  views: Record<GenuFlexV1LayoutMode, V1PartTransform>
}

export interface GenuFlexV1WireSpec {
  id: string
  fromPart: GenuFlexV1BoardPartId
  fromPin: string
  toPart: GenuFlexV1BoardPartId
  toPin: string
  color: string
  net: string
  group: GenuFlexV1WireGroup
  lift: number
  signalKind:
    | 'power-raw'
    | 'power-3v3'
    | 'gnd'
    | 'sda'
    | 'scl'
    | 'ad0'
    | 'emergency'
    | 'hall'
    | 'button'
    | 'led'
    | 'vbat'
  label: { en: string; th: string }
}

const C = {
  red: '#d64a3a',
  black: '#24324a',
  orange: '#ea7a28',
  yellow: '#d69e18',
  green: '#2fa066',
  teal: '#26a586',
  blue: '#2d70c4',
  purple: '#825bc4',
  crimson: '#dc2626',
} as const

export const GENUFLEX_V1_PARTS: GenuFlexV1BoardPartMeta[] = [
  {
    id: 'v1-esp32',
    wearPartId: 'wear-esp32',
    zone: 'core',
    shortLabel: 'ESP32-C3',
    name: { en: 'ESP32-C3 Super Mini (16-pin MCU)', th: 'บอร์ดหลัก ESP32-C3 Super Mini (16 ขา)' },
    description: {
      en: 'Central 3.3V RISC-V controller running 20 Hz sensor fusion, I2C Hub master (GPIO4/5), Emergency Release (GPIO2), Hall Detent (GPIO3), VBAT ADC (GPIO0), Calib Button (GPIO10), and Status LED (GPIO6).',
      th: 'ไมโครคอนโทรลเลอร์หลัก 3.3V ควบคุมบัส I2C (GPIO4/5), สวิตช์ฉุกเฉิน (GPIO2), Hall Detent (GPIO3), วัดแบต (GPIO0), ปุ่มตั้งศูนย์ (GPIO10) และไฟสถานะ (GPIO6)',
    },
    specs: 'GPIO4(SDA) · GPIO5(SCL) · GPIO0(VBAT) · GPIO2(E-Stop) · GPIO3(Hall) · GPIO10(Calib) · GPIO6(LED)',
    pins: {
      '5': [-0.39, 0.1, -0.44],
      '6': [-0.39, 0.1, -0.31],
      '7': [-0.39, 0.1, -0.19],
      '8': [-0.39, 0.1, -0.06],
      '9': [-0.39, 0.1, 0.06],
      '10': [-0.39, 0.1, 0.19],
      '20': [-0.39, 0.1, 0.31],
      '21': [-0.39, 0.1, 0.44],
      '5V': [0.39, 0.1, -0.44],
      GND: [0.39, 0.1, -0.31],
      '3V3': [0.39, 0.1, -0.19],
      '4': [0.39, 0.1, -0.06],
      '3': [0.39, 0.1, 0.06],
      '2': [0.39, 0.1, 0.19],
      '1': [0.39, 0.1, 0.31],
      '0': [0.39, 0.1, 0.44],
    },
    views: {
      exploded: { pos: [-0.2, 1.72, 0.18], rot: [0, 0, 0], scale: 1.38 },
      wiring: { pos: [-0.25, 0.14, 0.2], rot: [0, 0, 0], scale: 1.42 },
    },
  },
  {
    id: 'v1-i2c-hub',
    wearPartId: 'wear-i2c-hub',
    zone: 'core',
    shortLabel: 'I2C Hub 4CH',
    name: { en: '4-Channel 3.3V I2C Distribution Hub', th: 'บอร์ดแยกสัญญาณ I2C Hub 4 ช่อง (3.3V)' },
    description: {
      en: 'Star-topology 4-port I2C splitter connecting ESP32-C3 (GPIO4 SDA / GPIO5 SCL + 3V3/GND) cleanly to Thigh IMU, Shin IMU, AS5600, and OLED without messy wire splices.',
      th: 'บอร์ดกระจายสาย I2C แบบดาว 4 พอร์ต รับสัญญาณจาก ESP32-C3 แยกต่อไปยัง IMU ต้นขา, IMU หน้าแข้ง, AS5600 และจอ OLED อย่างเป็นระเบียบ',
    },
    specs: '1× Trunk IN → 4× Branch OUT (3.3V · GND · SDA · SCL) @ 100 kHz',
    pins: {
      in_vcc: [-0.46, 0.1, -0.24],
      in_gnd: [-0.46, 0.1, -0.08],
      in_sda: [-0.46, 0.1, 0.08],
      in_scl: [-0.46, 0.1, 0.24],
      p1_vcc: [0.46, 0.1, -0.34],
      p1_gnd: [0.46, 0.1, -0.28],
      p1_sda: [0.46, 0.1, -0.22],
      p1_scl: [0.46, 0.1, -0.16],
      p2_vcc: [0.46, 0.1, -0.08],
      p2_gnd: [0.46, 0.1, -0.02],
      p2_sda: [0.46, 0.1, 0.04],
      p2_scl: [0.46, 0.1, 0.1],
      p3_vcc: [0.46, 0.1, 0.18],
      p3_gnd: [0.46, 0.1, 0.24],
      p3_sda: [0.46, 0.1, 0.3],
      p3_scl: [0.46, 0.1, 0.36],
      p4_vcc: [0.16, 0.1, 0.44],
      p4_gnd: [0.06, 0.1, 0.44],
      p4_sda: [-0.06, 0.1, 0.44],
      p4_scl: [-0.16, 0.1, 0.44],
    },
    views: {
      exploded: { pos: [1.32, 1.62, -0.32], rot: [0, 0, 0], scale: 1.24 },
      wiring: { pos: [1.28, 0.14, -0.35], rot: [0, 0, 0], scale: 1.26 },
    },
  },
  {
    id: 'v1-mpu-thigh',
    wearPartId: 'wear-mpu-thigh',
    zone: 'i2c',
    shortLabel: 'IMU Thigh (0x68)',
    i2cAddress: '0x68',
    name: { en: 'MPU6050 GY-521 #1 — Thigh IMU (0x68)', th: 'MPU6050 GY-521 #1 — IMU ต้นขา (0x68)' },
    description: {
      en: '6-DOF accelerometer + gyroscope wired to I2C Hub Port 1 with AD0 strapped to GND (address 0x68). Measures thigh femur reference angle.',
      th: 'เซนเซอร์ IMU 6 แกนต่อพอร์ต 1 ของ I2C Hub พร้อมต่อขา AD0 ลง GND (แอดเดรส 0x68) ใช้อ้างอิงแนวมุมต้นขา',
    },
    specs: 'I2C 0x68 (AD0 → GND) · Hub Port 1 · 3.3V',
    pins: {
      vcc: [-0.36, 0.08, 0.28],
      gnd: [-0.22, 0.08, 0.28],
      scl: [-0.08, 0.08, 0.28],
      sda: [0.06, 0.08, 0.28],
      ad0: [0.24, 0.08, 0.28],
    },
    views: {
      exploded: { pos: [3.15, 2.85, -1.78], rot: [0, 0, 0], scale: 1.18 },
      wiring: { pos: [3.15, 0.14, -1.95], rot: [0, 0, 0], scale: 1.2 },
    },
  },
  {
    id: 'v1-mpu-shin',
    wearPartId: 'wear-mpu-shin',
    zone: 'i2c',
    shortLabel: 'IMU Shin (0x69)',
    i2cAddress: '0x69',
    name: { en: 'MPU6050 GY-521 #2 — Shin IMU (0x69)', th: 'MPU6050 GY-521 #2 — IMU หน้าแข้ง (0x69)' },
    description: {
      en: '6-DOF IMU wired to I2C Hub Port 2 via flexible knee-hinge harness with AD0 strapped to 3.3V (address 0x69) to prevent I2C address collision.',
      th: 'เซนเซอร์ IMU หน้าแข้งต่อพอร์ต 2 ของ I2C Hub ผ่านสายอ่อนข้ามข้อเข่า ต่อขา AD0 เข้า 3.3V (แอดเดรส 0x69) ป้องกันแอดเดรสชนกัน',
    },
    specs: 'I2C 0x69 (AD0 → 3.3V) · Hub Port 2 · 3.3V',
    pins: {
      vcc: [-0.36, 0.08, 0.28],
      gnd: [-0.22, 0.08, 0.28],
      scl: [-0.08, 0.08, 0.28],
      sda: [0.06, 0.08, 0.28],
      ad0: [0.24, 0.08, 0.28],
    },
    views: {
      exploded: { pos: [3.15, 1.82, -0.58], rot: [0, 0, 0], scale: 1.18 },
      wiring: { pos: [3.15, 0.14, -0.62], rot: [0, 0, 0], scale: 1.2 },
    },
  },
  {
    id: 'v1-as5600',
    wearPartId: 'wear-as5600-knob',
    zone: 'i2c',
    shortLabel: 'AS5600 (0x36)',
    i2cAddress: '0x36',
    name: { en: 'AS5600 Magnetic Rotary + Diametric Magnet (0x36)', th: 'เซนเซอร์แม่เหล็ก AS5600 + แม่เหล็กขั้วข้าง (0x36)' },
    description: {
      en: '12-bit contactless Hall rotary encoder on I2C Hub Port 3 (DIR → GND). Reads coaxial diametric magnet angle on the 12-level resistance knob.',
      th: 'เซนเซอร์มุมหมุนแม่เหล็ก 12 บิตต่อพอร์ต 3 ของ I2C Hub (DIR → GND) อ่านตำแหน่งแม่เหล็กปุ่มปรับแรงต้าน 12 ระดับ',
    },
    specs: 'I2C 0x36 (DIR → GND) · Hub Port 3 · 12-bit 0–4095',
    pins: {
      vcc: [-0.28, 0.08, 0.34],
      gnd: [-0.14, 0.08, 0.34],
      dir: [0.0, 0.08, 0.34],
      scl: [0.14, 0.08, 0.34],
      sda: [0.28, 0.08, 0.34],
    },
    views: {
      exploded: { pos: [3.15, 2.25, 0.78], rot: [0, 0, 0], scale: 1.18 },
      wiring: { pos: [3.15, 0.14, 0.72], rot: [0, 0, 0], scale: 1.2 },
    },
  },
  {
    id: 'v1-oled',
    wearPartId: 'wear-oled',
    zone: 'i2c',
    shortLabel: 'OLED 0.96" (0x3C)',
    i2cAddress: '0x3C',
    name: { en: '0.96" OLED SSD1306 Display (0x3C)', th: 'จอ OLED SSD1306 0.96 นิ้ว (0x3C)' },
    description: {
      en: '128×64 monochrome I2C OLED wired to I2C Hub Port 4 showing real-time knee angle, hold timer, rep count, resistance level, battery %, and fault codes.',
      th: 'จอ OLED 128×64 ต่อพอร์ต 4 ของ I2C Hub แสดงมุมเข่า เวลาค้าง จำนวนครั้ง ระดับแรงต้าน % แบต และรหัสแจ้งเตือนสด',
    },
    specs: 'I2C 0x3C · Hub Port 4 · 128×64 px · 3.3V',
    pins: {
      gnd: [-0.21, 0.08, -0.44],
      vcc: [-0.07, 0.08, -0.44],
      scl: [0.07, 0.08, -0.44],
      sda: [0.21, 0.08, -0.44],
    },
    views: {
      exploded: { pos: [2.55, 2.92, 2.02], rot: [0, 0, 0], scale: 1.18 },
      wiring: { pos: [2.95, 0.14, 2.08], rot: [0, 0, 0], scale: 1.22 },
    },
  },
  {
    id: 'v1-lipo',
    wearPartId: 'wear-lipo',
    zone: 'power',
    shortLabel: 'Li-Po 3.7V',
    name: { en: 'Li-Po 3.7V 1000mAh Pouch Cell', th: 'แบตเตอรี่ Li-Po 3.7V 1000mAh' },
    description: {
      en: 'Lightweight wearable pouch cell (3.0–4.2V). Must connect ONLY to TP4056 B+/B− protection inputs — never wire directly to ESP32-C3 3V3 or GPIO.',
      th: 'แบตเตอรี่แบบซองน้ำหนักเบา (3.0–4.2V) ต้องต่อเข้าขา B+/B− ของ TP4056 เท่านั้น ห้ามต่อตรงเข้า 3V3 หรือ GPIO ของ ESP32-C3',
    },
    specs: '3.7V Nominal (3.0–4.2V) · 1000mAh · B+ / B− → TP4056',
    pins: {
      pos: [0.58, 0.12, -0.16],
      neg: [0.58, 0.12, 0.16],
    },
    views: {
      exploded: { pos: [-3.55, 0.34, -1.45], rot: [0, 0, 0], scale: 1.12 },
      wiring: { pos: [-3.65, 0.14, -1.68], rot: [0, 0, 0], scale: 1.15 },
    },
  },
  {
    id: 'v1-tp4056',
    wearPartId: 'wear-lipo',
    zone: 'power',
    shortLabel: 'TP4056 USB-C',
    name: { en: 'Protected TP4056 USB-C Charger + DW01A', th: 'บอร์ดชาร์จ TP4056 USB-C + วงจรป้องกัน DW01A' },
    description: {
      en: 'Charges the Li-Po via USB-C and provides over-charge, over-discharge, and short-circuit protection on OUT+/OUT−. Turn power switch OFF while charging.',
      th: 'ชาร์จแบต Li-Po ผ่าน USB-C พร้อมวงจรป้องกันชาร์จเกิน/คายประจุเกิน/ลัดวงจรที่ขา OUT+/OUT− (ปิดสวิตช์ไฟหลักทุกครั้งขณะชาร์จ)',
    },
    specs: 'USB-C 5V IN · B+/B− ↔ Li-Po · OUT+/OUT− → Switch/GND',
    pins: {
      b_pos: [-0.4, 0.08, -0.18],
      b_neg: [-0.4, 0.08, 0.18],
      out_pos: [0.4, 0.08, -0.18],
      out_neg: [0.4, 0.08, 0.18],
    },
    views: {
      exploded: { pos: [-2.05, 0.38, -1.45], rot: [0, 0, 0], scale: 1.18 },
      wiring: { pos: [-2.08, 0.14, -1.68], rot: [0, 0, 0], scale: 1.2 },
    },
  },
  {
    id: 'v1-switch',
    wearPartId: 'wear-lipo',
    zone: 'power',
    shortLabel: 'Power Switch',
    name: { en: 'Main Power Slide Switch (SPDT)', th: 'สวิตช์เลื่อนเปิด–ปิดไฟหลัก' },
    description: {
      en: 'Disconnects battery load from the 3.3V Buck-Boost during USB-C charging and storage. Click in 3D to toggle system power!',
      th: 'ตัดโหลดแบตเตอรี่ออกจาก Buck-Boost 3.3V ขณะชาร์จผ่าน USB-C หรือไม่ได้ใช้งาน (คลิกใน 3 มิติเพื่อเปิด/ปิดได้)',
    },
    specs: 'TP4056 OUT+ → Switch → Buck-Boost VIN (VBAT_SW)',
    pins: {
      in: [-0.14, 0.06, 0],
      out: [0.14, 0.06, 0],
    },
    views: {
      exploded: { pos: [-2.05, 0.42, -0.22], rot: [0, 0, 0], scale: 1.22 },
      wiring: { pos: [-2.08, 0.14, -0.45], rot: [0, 0, 0], scale: 1.24 },
    },
  },
  {
    id: 'v1-buck-boost',
    wearPartId: 'wear-lipo',
    zone: 'power',
    shortLabel: 'Buck-Boost 3.3V',
    name: { en: '3.3V Buck-Boost Voltage Regulator', th: 'วงจรเรกูเลต Buck-Boost 3.3V' },
    description: {
      en: 'Regulates fluctuating 3.0–4.2V Li-Po battery voltage into a rock-steady 3.3V rail for ESP32-C3, I2C Hub, sensors, and Wi-Fi/BLE bursts.',
      th: 'แปลงไฟแบต 3.0–4.2V ให้คงที่ 3.3V ตลอดช่วงการใช้งาน สำหรับ ESP32-C3, I2C Hub, เซนเซอร์ และจังหวะส่งข้อมูล Wi-Fi/BLE',
    },
    specs: 'VIN 2.5–5.5V → VOUT 3.3V ±2% · 1A peak',
    pins: {
      vin: [-0.42, 0.08, -0.18],
      gnd_in: [-0.42, 0.08, 0.18],
      vout: [0.42, 0.08, -0.18],
      gnd_out: [0.42, 0.08, 0.18],
    },
    views: {
      exploded: { pos: [-2.05, 0.46, 0.92], rot: [0, 0, 0], scale: 1.18 },
      wiring: { pos: [-2.08, 0.14, 0.72], rot: [0, 0, 0], scale: 1.2 },
    },
  },
  {
    id: 'v1-caps',
    wearPartId: 'wear-lipo',
    zone: 'power',
    shortLabel: '100µF + 0.1µF',
    name: { en: '3.3V Bulk & Bypass Filter Capacitors', th: 'ตัวเก็บประจุกรองไฟ 100 µF + 0.1 µF' },
    description: {
      en: '100 µF electrolytic absorbs Wi-Fi/BLE current spikes while 0.1 µF ceramic filters high-frequency noise right on the 3.3V / GND rail.',
      th: 'C 100 µF ช่วยรองรับกระแสกระชากของ Wi-Fi/BLE และ C 0.1 µF กรองสัญญาณรบกวนความถี่สูงบนรางไฟ 3.3V / GND',
    },
    specs: '100 µF 16V Electrolytic (+) + 0.1 µF (104) Ceramic across 3.3V / GND',
    pins: {
      pos: [0.14, 0.08, -0.16],
      neg: [0.14, 0.08, 0.16],
    },
    views: {
      exploded: { pos: [-3.5, 0.44, 0.92], rot: [0, 0, 0], scale: 1.18 },
      wiring: { pos: [-3.6, 0.14, 0.72], rot: [0, 0, 0], scale: 1.2 },
    },
  },
  {
    id: 'v1-vbat-div',
    wearPartId: 'wear-vbat-divider',
    zone: 'power',
    shortLabel: 'VBAT 100k/100k',
    name: { en: 'VBAT 100kΩ / 100kΩ ADC Voltage Divider', th: 'โมดูลแบ่งแรงดันวัดแบต 100kΩ / 100kΩ' },
    description: {
      en: 'Halves switched Li-Po voltage (3.0–4.2V → 1.50–2.10V) safely for ESP32-C3 GPIO0 (ADC1_CH0). Always verify GND is connected!',
      th: 'หารแรงดันแบตหลังสวิตช์ลงครึ่งหนึ่ง (3.0–4.2V → 1.50–2.10V) ให้ปลอดภัยกับขา GPIO0 (ADC1) ห้ามลืมต่อขา GND เด็ดขาด',
    },
    specs: 'VIN (VBAT_SW) → 100kΩ / 100kΩ → VOUT (GPIO0) · GND',
    pins: {
      vin: [-0.28, 0.08, -0.18],
      vout: [0.28, 0.08, 0.0],
      gnd: [-0.28, 0.08, 0.18],
    },
    views: {
      exploded: { pos: [-2.05, 0.72, 2.08], rot: [0, 0, 0], scale: 1.2 },
      wiring: { pos: [-2.08, 0.14, 2.02], rot: [0, 0, 0], scale: 1.22 },
    },
  },
  {
    id: 'v1-emerg-sw',
    wearPartId: 'wear-emergency-switch',
    zone: 'safety',
    shortLabel: 'E-Release (GPIO2)',
    name: { en: 'Emergency Release Micro-Switch Lever (GPIO2)', th: 'สวิตช์ปลดแรงต้านฉุกเฉิน (GPIO2)' },
    description: {
      en: 'Active-LOW safety micro-switch (INPUT_PULLUP) that halts training immediately and flags EMERGENCY_RELEASE. Keep released (HIGH) during boot (GPIO2 strapping pin).',
      th: 'ไมโครสวิตช์ปลดฉุกเฉินแบบ Active-LOW (INPUT_PULLUP) สั่งหยุดการฝึกทันทีเมื่อกด ต้องปล่อยไว้ปกติ (HIGH) ตอนเปิดเครื่อง (GPIO2 เป็นขา Strapping)',
    },
    specs: 'GPIO2 (INPUT_PULLUP, Active-LOW) · GND · Click in 3D to test!',
    pins: {
      sig: [-0.18, 0.08, -0.18],
      gnd: [0.18, 0.08, -0.18],
    },
    views: {
      exploded: { pos: [-0.52, 1.22, 2.18], rot: [0, 0, 0], scale: 1.22 },
      wiring: { pos: [-0.55, 0.14, 2.12], rot: [0, 0, 0], scale: 1.24 },
    },
  },
  {
    id: 'v1-hall-detent',
    wearPartId: 'wear-hall-detent',
    zone: 'safety',
    shortLabel: 'Hall Detent (GPIO3)',
    name: { en: 'A3144 Hall Detent Lock Sensor (GPIO3)', th: 'เซนเซอร์ Hall ตรวจร่องล็อก A3144 (GPIO3)' },
    description: {
      en: 'Detects whether the 12-level resistance knob is locked cleanly in a detent notch. If unlocked, reports resistance_level = null and RESISTANCE_NOT_LOCKED.',
      th: 'ตรวจจับว่าปุ่มปรับแรงต้าน 12 ระดับลงร่องล็อกสนิทหรือไม่ หากค้างระหว่างช่องจะรายงาน resistance_level = null และแจ้ง RESISTANCE_NOT_LOCKED',
    },
    specs: '3.3V · GND · OUT → GPIO3 (INPUT_PULLUP)',
    pins: {
      vcc: [-0.22, 0.08, -0.22],
      gnd: [0.0, 0.08, -0.22],
      out: [0.22, 0.08, -0.22],
    },
    views: {
      exploded: { pos: [0.92, 1.22, 2.18], rot: [0, 0, 0], scale: 1.22 },
      wiring: { pos: [0.92, 0.14, 2.12], rot: [0, 0, 0], scale: 1.24 },
    },
  },
  {
    id: 'v1-calib-btn',
    wearPartId: 'wear-calib-button',
    zone: 'io',
    shortLabel: 'Calib Btn (GPIO10)',
    name: { en: '0° Calibration Push Button (GPIO10)', th: 'ปุ่มกดตั้งศูนย์ 0° (GPIO10)' },
    description: {
      en: 'Momentary tactile switch wired to ESP32-C3 GPIO10 (INPUT_PULLUP) and GND. Click in 3D to zero the straight-leg 0° reference!',
      th: 'ปุ่มกดตั้งศูนย์มุมเหยียดตรง 0° ต่อเข้า GPIO10 (INPUT_PULLUP) และ GND คลิกทดสอบบน 3 มิติได้ทันที',
    },
    specs: 'GPIO10 (INPUT_PULLUP, 50 ms debounce) · GND',
    pins: {
      sig: [-0.18, 0.08, 0.14],
      gnd: [0.18, 0.08, 0.14],
    },
    views: {
      exploded: { pos: [-0.88, 2.65, -1.48], rot: [0, 0, 0], scale: 1.22 },
      wiring: { pos: [-0.88, 0.14, -1.72], rot: [0, 0, 0], scale: 1.24 },
    },
  },
  {
    id: 'v1-res-220',
    wearPartId: 'wear-status-led',
    zone: 'io',
    shortLabel: '220 Ω (LED)',
    name: { en: '220 Ω Current-Limiting Resistor', th: 'ตัวต้านทานจำกัดกระแส 220 Ω' },
    description: {
      en: 'Limits GPIO6 LED current to ~6 mA (safe for ESP32-C3 I/O pins and crisp LED brightness).',
      th: 'จำกัดกระแสไฟจากขา GPIO6 ให้อยู่ราว 6 mA ป้องกันขา ESP32-C3 เสียหายและให้หลอด LED สว่างชัดเจน',
    },
    specs: '220 Ω 1/4W (Red–Red–Brown–Gold) · Series with Status LED',
    pins: {
      a: [-0.34, 0.08, 0],
      b: [0.34, 0.08, 0],
    },
    views: {
      exploded: { pos: [0.18, 2.65, -1.48], rot: [0, 0, 0], scale: 1.22 },
      wiring: { pos: [0.18, 0.14, -1.72], rot: [0, 0, 0], scale: 1.24 },
    },
  },
  {
    id: 'v1-status-led',
    wearPartId: 'wear-status-led',
    zone: 'io',
    shortLabel: 'Status LED (GPIO6)',
    name: { en: '5 mm Multi-State Status LED (GPIO6)', th: 'หลอด LED แสดงสถานะ 5 มม. (GPIO6)' },
    description: {
      en: 'Visual status indicator driven by GPIO6 via 220 Ω resistor: Ready, Calibrating, Training, Offline Buffer, or Emergency/Fault blink.',
      th: 'ไฟ LED แสดงสถานะเครื่องขับผ่าน GPIO6 + 220 Ω: พร้อมฝึก, ตั้งศูนย์, กำลังฝึก, ออฟไลน์ หรือแจ้งเตือนฉุกเฉิน',
    },
    specs: 'GPIO6 → 220 Ω → Anode (+) · Cathode (−) → GND',
    pins: {
      anode: [-0.09, 0.06, 0],
      cathode: [0.09, 0.06, 0],
    },
    views: {
      exploded: { pos: [1.12, 2.68, -1.48], rot: [0, 0, 0], scale: 1.25 },
      wiring: { pos: [1.14, 0.14, -1.72], rot: [0, 0, 0], scale: 1.26 },
    },
  },
]

export const GENUFLEX_V1_PART_MAP = new Map<GenuFlexV1BoardPartId, GenuFlexV1BoardPartMeta>(
  GENUFLEX_V1_PARTS.map((p) => [p.id, p]),
)

export const GENUFLEX_V1_WIRES: GenuFlexV1WireSpec[] = [
  // ============================================================
  // 1. POWER STAGE: Li-Po 3.7V → TP4056 → Switch → 3.3V Buck-Boost → Rail + Caps + Hub Power (11 wires)
  // ============================================================
  {
    id: 'v1-w-lipo-pos',
    fromPart: 'v1-lipo',
    fromPin: 'pos',
    toPart: 'v1-tp4056',
    toPin: 'b_pos',
    color: C.red,
    net: 'VBAT_RAW (+)',
    group: 'power',
    lift: 0.34,
    signalKind: 'power-raw',
    label: { en: 'Li-Po 3.7V B+ → TP4056 B+', th: 'แบต Li-Po 3.7V (+) → TP4056 B+' },
  },
  {
    id: 'v1-w-lipo-neg',
    fromPart: 'v1-lipo',
    fromPin: 'neg',
    toPart: 'v1-tp4056',
    toPin: 'b_neg',
    color: C.black,
    net: 'BAT_GND (−)',
    group: 'power',
    lift: 0.28,
    signalKind: 'gnd',
    label: { en: 'Li-Po 3.7V B− → TP4056 B−', th: 'แบต Li-Po 3.7V (−) → TP4056 B−' },
  },
  {
    id: 'v1-w-tp-sw',
    fromPart: 'v1-tp4056',
    fromPin: 'out_pos',
    toPart: 'v1-switch',
    toPin: 'in',
    color: C.red,
    net: 'VBAT_PROT',
    group: 'power',
    lift: 0.38,
    signalKind: 'power-raw',
    label: { en: 'TP4056 OUT+ → Power Slide Switch IN', th: 'TP4056 OUT+ → สวิตช์ไฟหลัก IN' },
  },
  {
    id: 'v1-w-sw-bb',
    fromPart: 'v1-switch',
    fromPin: 'out',
    toPart: 'v1-buck-boost',
    toPin: 'vin',
    color: C.orange,
    net: 'VBAT_SW',
    group: 'power',
    lift: 0.4,
    signalKind: 'power-raw',
    label: { en: 'Power Slide Switch OUT → 3.3V Buck-Boost VIN', th: 'สวิตช์ไฟหลัก OUT → Buck-Boost 3.3V VIN' },
  },
  {
    id: 'v1-w-tp-gnd',
    fromPart: 'v1-tp4056',
    fromPin: 'out_neg',
    toPart: 'v1-buck-boost',
    toPin: 'gnd_in',
    color: C.black,
    net: 'GND',
    group: 'power',
    lift: 0.32,
    signalKind: 'gnd',
    label: { en: 'TP4056 OUT− → Buck-Boost GND (Common Ground)', th: 'TP4056 OUT− → Buck-Boost GND (กราวด์ร่วม)' },
  },
  {
    id: 'v1-w-bb-3v3',
    fromPart: 'v1-buck-boost',
    fromPin: 'vout',
    toPart: 'v1-esp32',
    toPin: '3V3',
    color: C.red,
    net: '+3.3V',
    group: 'power',
    lift: 0.52,
    signalKind: 'power-3v3',
    label: { en: 'Buck-Boost 3.3V VOUT → ESP32-C3 3V3', th: 'Buck-Boost 3.3V VOUT → ESP32-C3 3V3' },
  },
  {
    id: 'v1-w-bb-gnd',
    fromPart: 'v1-buck-boost',
    fromPin: 'gnd_out',
    toPart: 'v1-esp32',
    toPin: 'GND',
    color: C.black,
    net: 'GND',
    group: 'power',
    lift: 0.44,
    signalKind: 'gnd',
    label: { en: 'Buck-Boost GND → ESP32-C3 GND', th: 'Buck-Boost GND → ESP32-C3 GND' },
  },
  {
    id: 'v1-w-cap-pos',
    fromPart: 'v1-buck-boost',
    fromPin: 'vout',
    toPart: 'v1-caps',
    toPin: 'pos',
    color: C.red,
    net: '+3.3V',
    group: 'power',
    lift: 0.42,
    signalKind: 'power-3v3',
    label: { en: '3.3V Rail → 100 µF + 0.1 µF Filter Caps (+)', th: 'รางไฟ 3.3V → ตัวเก็บประจุกรองไฟ 100µF+0.1µF (+)' },
  },
  {
    id: 'v1-w-cap-neg',
    fromPart: 'v1-caps',
    fromPin: 'neg',
    toPart: 'v1-buck-boost',
    toPin: 'gnd_in',
    color: C.black,
    net: 'GND',
    group: 'power',
    lift: 0.34,
    signalKind: 'gnd',
    label: { en: '100 µF + 0.1 µF Filter Caps (−) → Common GND', th: 'ตัวเก็บประจุกรองไฟ 100µF+0.1µF (−) → กราวด์ร่วม' },
  },
  {
    id: 'v1-w-hub-3v3',
    fromPart: 'v1-esp32',
    fromPin: '3V3',
    toPart: 'v1-i2c-hub',
    toPin: 'in_vcc',
    color: C.red,
    net: '+3.3V',
    group: 'power',
    lift: 0.46,
    signalKind: 'power-3v3',
    label: { en: 'ESP32-C3 3V3 → I2C Hub 4CH Power IN (+3.3V)', th: 'ESP32-C3 3V3 → บอร์ด I2C Hub 4CH (+3.3V)' },
  },
  {
    id: 'v1-w-hub-gnd',
    fromPart: 'v1-esp32',
    fromPin: 'GND',
    toPart: 'v1-i2c-hub',
    toPin: 'in_gnd',
    color: C.black,
    net: 'GND',
    group: 'power',
    lift: 0.4,
    signalKind: 'gnd',
    label: { en: 'ESP32-C3 GND → I2C Hub 4CH Common GND', th: 'ESP32-C3 GND → บอร์ด I2C Hub 4CH (GND)' },
  },

  // ============================================================
  // 2. I2C HUB 4CH TRUNK & 4 BRANCHES (18 wires)
  // ============================================================
  {
    id: 'v1-w-hub-sda',
    fromPart: 'v1-esp32',
    fromPin: '4',
    toPart: 'v1-i2c-hub',
    toPin: 'in_sda',
    color: C.orange,
    net: 'I2C_SDA (GPIO4)',
    group: 'i2c',
    lift: 0.48,
    signalKind: 'sda',
    label: { en: 'ESP32-C3 GPIO4 (SDA) → I2C Hub 4CH SDA_IN', th: 'ESP32-C3 GPIO4 (SDA) → I2C Hub 4CH ช่อง SDA_IN' },
  },
  {
    id: 'v1-w-hub-scl',
    fromPart: 'v1-esp32',
    fromPin: '5',
    toPart: 'v1-i2c-hub',
    toPin: 'in_scl',
    color: C.yellow,
    net: 'I2C_SCL (GPIO5)',
    group: 'i2c',
    lift: 0.56,
    signalKind: 'scl',
    label: { en: 'ESP32-C3 GPIO5 (SCL) → I2C Hub 4CH SCL_IN', th: 'ESP32-C3 GPIO5 (SCL) → I2C Hub 4CH ช่อง SCL_IN' },
  },

  // Hub Port 1 -> MPU6050 Thigh (0x68)
  {
    id: 'v1-w-p1-vcc',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p1_vcc',
    toPart: 'v1-mpu-thigh',
    toPin: 'vcc',
    color: C.red,
    net: '+3.3V (Port 1)',
    group: 'i2c',
    lift: 0.56,
    signalKind: 'power-3v3',
    label: { en: 'I2C Hub Port 1 (3.3V) → MPU6050 Thigh VCC', th: 'I2C Hub พอร์ต 1 (3.3V) → MPU6050 ต้นขา VCC' },
  },
  {
    id: 'v1-w-p1-gnd',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p1_gnd',
    toPart: 'v1-mpu-thigh',
    toPin: 'gnd',
    color: C.black,
    net: 'GND (Port 1)',
    group: 'i2c',
    lift: 0.48,
    signalKind: 'gnd',
    label: { en: 'I2C Hub Port 1 (GND) → MPU6050 Thigh GND', th: 'I2C Hub พอร์ต 1 (GND) → MPU6050 ต้นขา GND' },
  },
  {
    id: 'v1-w-p1-sda',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p1_sda',
    toPart: 'v1-mpu-thigh',
    toPin: 'sda',
    color: C.orange,
    net: 'I2C_SDA → 0x68',
    group: 'i2c',
    lift: 0.52,
    signalKind: 'sda',
    label: { en: 'I2C Hub Port 1 (SDA) → MPU6050 Thigh (0x68) SDA', th: 'I2C Hub พอร์ต 1 (SDA) → MPU6050 ต้นขา (0x68) SDA' },
  },
  {
    id: 'v1-w-p1-scl',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p1_scl',
    toPart: 'v1-mpu-thigh',
    toPin: 'scl',
    color: C.yellow,
    net: 'I2C_SCL → 0x68',
    group: 'i2c',
    lift: 0.58,
    signalKind: 'scl',
    label: { en: 'I2C Hub Port 1 (SCL) → MPU6050 Thigh (0x68) SCL', th: 'I2C Hub พอร์ต 1 (SCL) → MPU6050 ต้นขา (0x68) SCL' },
  },

  // Hub Port 2 -> MPU6050 Shin (0x69)
  {
    id: 'v1-w-p2-vcc',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p2_vcc',
    toPart: 'v1-mpu-shin',
    toPin: 'vcc',
    color: C.red,
    net: '+3.3V (Port 2)',
    group: 'i2c',
    lift: 0.5,
    signalKind: 'power-3v3',
    label: { en: 'I2C Hub Port 2 (3.3V) → MPU6050 Shin VCC', th: 'I2C Hub พอร์ต 2 (3.3V) → MPU6050 หน้าแข้ง VCC' },
  },
  {
    id: 'v1-w-p2-gnd',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p2_gnd',
    toPart: 'v1-mpu-shin',
    toPin: 'gnd',
    color: C.black,
    net: 'GND (Port 2)',
    group: 'i2c',
    lift: 0.42,
    signalKind: 'gnd',
    label: { en: 'I2C Hub Port 2 (GND) → MPU6050 Shin GND', th: 'I2C Hub พอร์ต 2 (GND) → MPU6050 หน้าแข้ง GND' },
  },
  {
    id: 'v1-w-p2-sda',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p2_sda',
    toPart: 'v1-mpu-shin',
    toPin: 'sda',
    color: C.orange,
    net: 'I2C_SDA → 0x69',
    group: 'i2c',
    lift: 0.46,
    signalKind: 'sda',
    label: { en: 'I2C Hub Port 2 (SDA) → MPU6050 Shin (0x69) SDA', th: 'I2C Hub พอร์ต 2 (SDA) → MPU6050 หน้าแข้ง (0x69) SDA' },
  },
  {
    id: 'v1-w-p2-scl',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p2_scl',
    toPart: 'v1-mpu-shin',
    toPin: 'scl',
    color: C.yellow,
    net: 'I2C_SCL → 0x69',
    group: 'i2c',
    lift: 0.52,
    signalKind: 'scl',
    label: { en: 'I2C Hub Port 2 (SCL) → MPU6050 Shin (0x69) SCL', th: 'I2C Hub พอร์ต 2 (SCL) → MPU6050 หน้าแข้ง (0x69) SCL' },
  },

  // Hub Port 3 -> AS5600 Rotary (0x36)
  {
    id: 'v1-w-p3-vcc',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p3_vcc',
    toPart: 'v1-as5600',
    toPin: 'vcc',
    color: C.red,
    net: '+3.3V (Port 3)',
    group: 'i2c',
    lift: 0.52,
    signalKind: 'power-3v3',
    label: { en: 'I2C Hub Port 3 (3.3V) → AS5600 (0x36) VDD', th: 'I2C Hub พอร์ต 3 (3.3V) → AS5600 (0x36) VDD' },
  },
  {
    id: 'v1-w-p3-gnd',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p3_gnd',
    toPart: 'v1-as5600',
    toPin: 'gnd',
    color: C.black,
    net: 'GND (Port 3)',
    group: 'i2c',
    lift: 0.44,
    signalKind: 'gnd',
    label: { en: 'I2C Hub Port 3 (GND) → AS5600 (0x36) GND', th: 'I2C Hub พอร์ต 3 (GND) → AS5600 (0x36) GND' },
  },
  {
    id: 'v1-w-p3-sda',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p3_sda',
    toPart: 'v1-as5600',
    toPin: 'sda',
    color: C.orange,
    net: 'I2C_SDA → 0x36',
    group: 'i2c',
    lift: 0.48,
    signalKind: 'sda',
    label: { en: 'I2C Hub Port 3 (SDA) → AS5600 (0x36) SDA', th: 'I2C Hub พอร์ต 3 (SDA) → AS5600 (0x36) SDA' },
  },
  {
    id: 'v1-w-p3-scl',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p3_scl',
    toPart: 'v1-as5600',
    toPin: 'scl',
    color: C.yellow,
    net: 'I2C_SCL → 0x36',
    group: 'i2c',
    lift: 0.54,
    signalKind: 'scl',
    label: { en: 'I2C Hub Port 3 (SCL) → AS5600 (0x36) SCL', th: 'I2C Hub พอร์ต 3 (SCL) → AS5600 (0x36) SCL' },
  },

  // Hub Port 4 -> OLED SSD1306 (0x3C)
  {
    id: 'v1-w-p4-vcc',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p4_vcc',
    toPart: 'v1-oled',
    toPin: 'vcc',
    color: C.red,
    net: '+3.3V (Port 4)',
    group: 'i2c',
    lift: 0.52,
    signalKind: 'power-3v3',
    label: { en: 'I2C Hub Port 4 (3.3V) → OLED SSD1306 (0x3C) VCC', th: 'I2C Hub พอร์ต 4 (3.3V) → จอ OLED (0x3C) VCC' },
  },
  {
    id: 'v1-w-p4-gnd',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p4_gnd',
    toPart: 'v1-oled',
    toPin: 'gnd',
    color: C.black,
    net: 'GND (Port 4)',
    group: 'i2c',
    lift: 0.44,
    signalKind: 'gnd',
    label: { en: 'I2C Hub Port 4 (GND) → OLED SSD1306 (0x3C) GND', th: 'I2C Hub พอร์ต 4 (GND) → จอ OLED (0x3C) GND' },
  },
  {
    id: 'v1-w-p4-sda',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p4_sda',
    toPart: 'v1-oled',
    toPin: 'sda',
    color: C.orange,
    net: 'I2C_SDA → 0x3C',
    group: 'i2c',
    lift: 0.48,
    signalKind: 'sda',
    label: { en: 'I2C Hub Port 4 (SDA) → OLED SSD1306 (0x3C) SDA', th: 'I2C Hub พอร์ต 4 (SDA) → จอ OLED (0x3C) SDA' },
  },
  {
    id: 'v1-w-p4-scl',
    fromPart: 'v1-i2c-hub',
    fromPin: 'p4_scl',
    toPart: 'v1-oled',
    toPin: 'scl',
    color: C.yellow,
    net: 'I2C_SCL → 0x3C',
    group: 'i2c',
    lift: 0.54,
    signalKind: 'scl',
    label: { en: 'I2C Hub Port 4 (SCL) → OLED SSD1306 (0x3C) SCL', th: 'I2C Hub พอร์ต 4 (SCL) → จอ OLED (0x3C) SCL' },
  },

  // ============================================================
  // 3. I2C ADDRESS & DIRECTION STRAPS (3 wires)
  // ============================================================
  {
    id: 'v1-w-ad0-thigh',
    fromPart: 'v1-mpu-thigh',
    fromPin: 'ad0',
    toPart: 'v1-mpu-thigh',
    toPin: 'gnd',
    color: C.black,
    net: 'AD0_THIGH=GND (0x68)',
    group: 'ad0',
    lift: 0.28,
    signalKind: 'ad0',
    label: { en: 'MPU6050 Thigh AD0 → GND (locks 0x68)', th: 'MPU6050 ต้นขา AD0 → GND (ล็อกแอดเดรส 0x68)' },
  },
  {
    id: 'v1-w-ad0-shin',
    fromPart: 'v1-mpu-shin',
    fromPin: 'ad0',
    toPart: 'v1-mpu-shin',
    toPin: 'vcc',
    color: C.purple,
    net: 'AD0_SHIN=3.3V (0x69)',
    group: 'ad0',
    lift: 0.3,
    signalKind: 'ad0',
    label: { en: 'MPU6050 Shin AD0 → 3.3V (locks 0x69)', th: 'MPU6050 หน้าแข้ง AD0 → 3.3V (ล็อกแอดเดรส 0x69)' },
  },
  {
    id: 'v1-w-as-dir',
    fromPart: 'v1-as5600',
    fromPin: 'dir',
    toPart: 'v1-as5600',
    toPin: 'gnd',
    color: C.teal,
    net: 'AS5600_DIR=GND',
    group: 'ad0',
    lift: 0.25,
    signalKind: 'ad0',
    label: { en: 'AS5600 DIR → GND (CW increases Level 1→12)', th: 'AS5600 DIR → GND (หมุนตามเข็มเพิ่มระดับ 1→12)' },
  },

  // ============================================================
  // 4. V1 SAFETY INTERLOCKS: Emergency Release (GPIO2) + Hall Detent A3144 (GPIO3) (5 wires)
  // ============================================================
  {
    id: 'v1-w-emerg-sig',
    fromPart: 'v1-esp32',
    fromPin: '2',
    toPart: 'v1-emerg-sw',
    toPin: 'sig',
    color: C.crimson,
    net: 'GPIO2_E_RELEASE',
    group: 'safety',
    lift: 0.54,
    signalKind: 'emergency',
    label: { en: 'ESP32-C3 GPIO2 → Emergency Release Switch SIG', th: 'ESP32-C3 GPIO2 → สวิตช์ปลดฉุกเฉิน SIG' },
  },
  {
    id: 'v1-w-emerg-gnd',
    fromPart: 'v1-emerg-sw',
    fromPin: 'gnd',
    toPart: 'v1-esp32',
    toPin: 'GND',
    color: C.black,
    net: 'GND',
    group: 'safety',
    lift: 0.42,
    signalKind: 'gnd',
    label: { en: 'Emergency Release Switch GND → Common GND', th: 'สวิตช์ปลดฉุกเฉิน GND → กราวด์ร่วม' },
  },
  {
    id: 'v1-w-hall-out',
    fromPart: 'v1-esp32',
    fromPin: '3',
    toPart: 'v1-hall-detent',
    toPin: 'out',
    color: C.purple,
    net: 'GPIO3_HALL_DETENT',
    group: 'safety',
    lift: 0.56,
    signalKind: 'hall',
    label: { en: 'ESP32-C3 GPIO3 → A3144 Hall Detent Lock OUT', th: 'ESP32-C3 GPIO3 → เซนเซอร์ล็อก Hall Detent A3144 OUT' },
  },
  {
    id: 'v1-w-hall-vcc',
    fromPart: 'v1-esp32',
    fromPin: '3V3',
    toPart: 'v1-hall-detent',
    toPin: 'vcc',
    color: C.red,
    net: '+3.3V',
    group: 'safety',
    lift: 0.5,
    signalKind: 'power-3v3',
    label: { en: '3.3V Rail → A3144 Hall Detent Sensor VCC', th: 'ไฟ 3.3V → เซนเซอร์ Hall Detent A3144 VCC' },
  },
  {
    id: 'v1-w-hall-gnd',
    fromPart: 'v1-hall-detent',
    fromPin: 'gnd',
    toPart: 'v1-esp32',
    toPin: 'GND',
    color: C.black,
    net: 'GND',
    group: 'safety',
    lift: 0.44,
    signalKind: 'gnd',
    label: { en: 'A3144 Hall Detent Sensor GND → Common GND', th: 'เซนเซอร์ Hall Detent A3144 GND → กราวด์ร่วม' },
  },

  // ============================================================
  // 5. BATTERY TELEMETRY: VBAT Divider 100kΩ / 100kΩ → GPIO0 ADC1 (3 wires)
  // ============================================================
  {
    id: 'v1-w-vbat-vin',
    fromPart: 'v1-buck-boost',
    fromPin: 'vin',
    toPart: 'v1-vbat-div',
    toPin: 'vin',
    color: C.orange,
    net: 'VBAT_SW (3.0–4.2V)',
    group: 'vbat',
    lift: 0.48,
    signalKind: 'vbat',
    label: { en: 'Switched Battery (VBAT_SW) → VBAT Divider VIN', th: 'ไฟแบตหลังสวิตช์ (VBAT_SW) → โมดูลแบ่งแรงดัน VIN' },
  },
  {
    id: 'v1-w-vbat-adc',
    fromPart: 'v1-vbat-div',
    fromPin: 'vout',
    toPart: 'v1-esp32',
    toPin: '0',
    color: C.teal,
    net: 'GPIO0_ADC1 (VBAT/2)',
    group: 'vbat',
    lift: 0.52,
    signalKind: 'vbat',
    label: { en: 'VBAT Divider VOUT (1.5–2.1V) → ESP32-C3 GPIO0', th: 'จุดหารครึ่ง VBAT/2 (1.5–2.1V) → ESP32-C3 GPIO0' },
  },
  {
    id: 'v1-w-vbat-gnd',
    fromPart: 'v1-vbat-div',
    fromPin: 'gnd',
    toPart: 'v1-buck-boost',
    toPin: 'gnd_in',
    color: C.black,
    net: 'GND (CRITICAL!)',
    group: 'vbat',
    lift: 0.36,
    signalKind: 'gnd',
    label: { en: 'VBAT Divider GND → Common GND (prevents 4.2V hazard)', th: 'VBAT Divider GND → กราวด์ร่วม (ห้ามหลุดเด็ดขาด!)' },
  },

  // ============================================================
  // 6. USER I/O: Calibration Button (GPIO10) + Status LED (GPIO6 + 220 Ω) (5 wires)
  // ============================================================
  {
    id: 'v1-w-calib-sig',
    fromPart: 'v1-esp32',
    fromPin: '10',
    toPart: 'v1-calib-btn',
    toPin: 'sig',
    color: C.blue,
    net: 'GPIO10_CALIB',
    group: 'io',
    lift: 0.56,
    signalKind: 'button',
    label: { en: 'ESP32-C3 GPIO10 → 0° Calibration Push Button', th: 'ESP32-C3 GPIO10 → ปุ่มกดตั้งศูนย์ 0°' },
  },
  {
    id: 'v1-w-calib-gnd',
    fromPart: 'v1-calib-btn',
    fromPin: 'gnd',
    toPart: 'v1-esp32',
    toPin: 'GND',
    color: C.black,
    net: 'GND',
    group: 'io',
    lift: 0.46,
    signalKind: 'gnd',
    label: { en: 'Calibration Button GND → Common GND', th: 'ปุ่มกดตั้งศูนย์ GND → กราวด์ร่วม' },
  },
  {
    id: 'v1-w-led-r1',
    fromPart: 'v1-esp32',
    fromPin: '6',
    toPart: 'v1-res-220',
    toPin: 'a',
    color: C.green,
    net: 'GPIO6_LED',
    group: 'io',
    lift: 0.52,
    signalKind: 'led',
    label: { en: 'ESP32-C3 GPIO6 → 220 Ω Resistor', th: 'ESP32-C3 GPIO6 → ตัวต้านทาน 220 Ω' },
  },
  {
    id: 'v1-w-led-r2',
    fromPart: 'v1-res-220',
    fromPin: 'b',
    toPart: 'v1-status-led',
    toPin: 'anode',
    color: C.green,
    net: 'LED_ANODE (+)',
    group: 'io',
    lift: 0.36,
    signalKind: 'led',
    label: { en: '220 Ω Resistor → Status LED Anode (+)', th: 'ตัวต้านทาน 220 Ω → ขา Anode (+) LED สถานะ' },
  },
  {
    id: 'v1-w-led-gnd',
    fromPart: 'v1-status-led',
    fromPin: 'cathode',
    toPart: 'v1-esp32',
    toPin: 'GND',
    color: C.black,
    net: 'GND',
    group: 'io',
    lift: 0.48,
    signalKind: 'gnd',
    label: { en: 'Status LED Cathode (−) → Common GND', th: 'ขา Cathode (−) LED สถานะ → กราวด์ร่วม' },
  },
]

export function getGenuFlexV1WiresForPart(partId: GenuFlexV1BoardPartId): GenuFlexV1WireSpec[] {
  return GENUFLEX_V1_WIRES.filter((w) => w.fromPart === partId || w.toPart === partId)
}

export function getGenuFlexV1WiresForWearPart(wearPartId: GenuFlexWearPartId): GenuFlexV1WireSpec[] {
  const boardIds = new Set(GENUFLEX_V1_PARTS.filter((p) => p.wearPartId === wearPartId).map((p) => p.id))
  return GENUFLEX_V1_WIRES.filter((w) => boardIds.has(w.fromPart) || boardIds.has(w.toPart))
}

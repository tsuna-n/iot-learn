/**
 * LabDrawer — Sidebar IoT Hardware LAB Catalog Flyout
 * Lets users browse IoT hardware with illustrated hardware thumbnails (<img>),
 * Thai/English component names (ชื่อ), exact part/model numbers (รุ่น),
 * search & category filtering, and 1-click summoning directly onto the 3D Lab bench.
 */

import { useMemo, useState } from 'react'
import { useSandboxStore } from '../../store/useSandboxStore.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'

export type LabCategory = 'all' | 'led' | 'passive' | 'sensor' | 'display' | 'actuator'

export interface LabHardwareItem {
  key: string
  definitionId: string
  name: string
  model: string
  spec: string
  category: Exclude<LabCategory, 'all'>
  props?: Record<string, unknown>
  thumbSvg: string
}

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`
}

function ledThumb(hex: string, glow: string): string {
  return svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
      <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
      <circle cx="40" cy="30" r="21" fill="${glow}" opacity="0.22"/>
      <path d="M33 49v20M47 49v16" stroke="#8a929e" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M26 42h28v6H26z" fill="${hex}" stroke="#192030" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M29 42V30a11 11 0 0 1 22 0v12z" fill="${hex}" stroke="#192030" stroke-width="2.4" stroke-linejoin="round"/>
      <ellipse cx="35" cy="26" rx="2.6" ry="5" fill="#ffffff" opacity="0.55" transform="rotate(-14 35 26)"/>
    </svg>
  `)
}

function resistorThumb(b1: string, b2: string, b3: string): string {
  return svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
      <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
      <path d="M8 40h13M59 40h13" stroke="#8a929e" stroke-width="3.5" stroke-linecap="round"/>
      <rect x="20" y="29" width="40" height="22" rx="9" fill="#e6cfa4" stroke="#192030" stroke-width="2.4"/>
      <rect x="27" y="30" width="4.5" height="20" fill="${b1}"/>
      <rect x="34.5" y="30" width="4.5" height="20" fill="${b2}"/>
      <rect x="42" y="30" width="4.5" height="20" fill="${b3}"/>
      <rect x="50" y="30" width="3.8" height="20" fill="#d4a738"/>
    </svg>
  `)
}

const LAB_CATALOG: LabHardwareItem[] = [
  {
    key: 'led-red',
    definitionId: 'led',
    name: 'หลอดไฟ LED สีแดง 5 มม.',
    model: 'LED-5MM-RD',
    spec: '2.0V · 15mA',
    category: 'led',
    props: { color: '#e8392e' },
    thumbSvg: ledThumb('#e8392e', '#ff4d42'),
  },
  {
    key: 'led-green',
    definitionId: 'led',
    name: 'หลอดไฟ LED สีเขียว 5 มม.',
    model: 'LED-5MM-GN',
    spec: '2.2V · 15mA',
    category: 'led',
    props: { color: '#22c55e' },
    thumbSvg: ledThumb('#22c55e', '#4ade80'),
  },
  {
    key: 'led-blue',
    definitionId: 'led',
    name: 'หลอดไฟ LED สีน้ำเงิน 5 มม.',
    model: 'LED-5MM-BL',
    spec: '3.0V · 15mA',
    category: 'led',
    props: { color: '#2b7de9' },
    thumbSvg: ledThumb('#2b7de9', '#60a5fa'),
  },
  {
    key: 'led-yellow',
    definitionId: 'led',
    name: 'หลอดไฟ LED สีเหลือง 5 มม.',
    model: 'LED-5MM-YL',
    spec: '2.1V · 15mA',
    category: 'led',
    props: { color: '#f59e0b' },
    thumbSvg: ledThumb('#f59e0b', '#fbbf24'),
  },
  {
    key: 'rgb-led',
    definitionId: 'rgb-led',
    name: 'หลอดไฟ RGB LED 4 ขา',
    model: 'KY-RGB-CC5',
    spec: 'Common Cathode · PWM',
    category: 'led',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <path d="M28 50v18M36 50v21M44 50v18M52 50v16" stroke="#8a929e" stroke-width="2.6" stroke-linecap="round"/>
        <defs><linearGradient id="rgb" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e8392e"/><stop offset="50%" stop-color="#22c55e"/><stop offset="100%" stop-color="#2b7de9"/></linearGradient></defs>
        <path d="M26 42h28v7H26z" fill="#eae5db" stroke="#192030" stroke-width="2.3"/>
        <path d="M29 42V29a11 11 0 0 1 22 0v13z" fill="url(#rgb)" stroke="#192030" stroke-width="2.3"/>
      </svg>
    `),
  },
  {
    key: 'neopixel-ring',
    definitionId: 'neopixel-ring',
    name: 'วงแหวนไฟ NeoPixel 12 ดวง',
    model: 'WS2812B-12R',
    spec: '5V · Single-Wire RMT',
    category: 'led',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <circle cx="40" cy="40" r="24" fill="none" stroke="#253047" stroke-width="11"/>
        <circle cx="40" cy="40" r="29.5" fill="none" stroke="#192030" stroke-width="2"/>
        <circle cx="40" cy="40" r="18.5" fill="none" stroke="#192030" stroke-width="2"/>
        <circle cx="40" cy="16" r="3.4" fill="#e8392e"/><circle cx="57" cy="23" r="3.4" fill="#f59e0b"/>
        <circle cx="64" cy="40" r="3.4" fill="#22c55e"/><circle cx="57" cy="57" r="3.4" fill="#06b6d4"/>
        <circle cx="40" cy="64" r="3.4" fill="#3b82f6"/><circle cx="23" cy="57" r="3.4" fill="#8b5cf6"/>
        <circle cx="16" cy="40" r="3.4" fill="#ec4899"/><circle cx="23" cy="23" r="3.4" fill="#f97316"/>
      </svg>
    `),
  },
  {
    key: 'res-220',
    definitionId: 'resistor',
    name: 'ตัวต้านทาน 220 Ω (กัน LED ขาด)',
    model: 'CF-220R 1/4W',
    spec: '±5% · แดง-แดง-น้ำตาล',
    category: 'passive',
    props: { ohms: 220 },
    thumbSvg: resistorThumb('#d64a3a', '#d64a3a', '#7a5034'),
  },
  {
    key: 'res-330',
    definitionId: 'resistor',
    name: 'ตัวต้านทาน 330 Ω',
    model: 'CF-330R 1/4W',
    spec: '±5% · ส้ม-ส้ม-น้ำตาล',
    category: 'passive',
    props: { ohms: 330 },
    thumbSvg: resistorThumb('#ea7a28', '#ea7a28', '#7a5034'),
  },
  {
    key: 'res-1k',
    definitionId: 'resistor',
    name: 'ตัวต้านทาน 1 kΩ',
    model: 'CF-1K0 1/4W',
    spec: '±5% · น้ำตาล-ดำ-แดง',
    category: 'passive',
    props: { ohms: 1000 },
    thumbSvg: resistorThumb('#7a5034', '#222630', '#d64a3a'),
  },
  {
    key: 'res-10k',
    definitionId: 'resistor',
    name: 'ตัวต้านทาน 10 kΩ (Pull-Up / Divider)',
    model: 'CF-10K 1/4W',
    spec: '±5% · น้ำตาล-ดำ-ส้ม',
    category: 'passive',
    props: { ohms: 10000 },
    thumbSvg: resistorThumb('#7a5034', '#222630', '#ea7a28'),
  },
  {
    key: 'ultrasonic',
    definitionId: 'ultrasonic',
    name: 'เซ็นเซอร์วัดระยะอัลตราโซนิก',
    model: 'HC-SR04P (3.3V)',
    spec: '2–400 cm · TRIG/ECHO',
    category: 'sensor',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="10" y="21" width="60" height="32" rx="4" fill="#33509a" stroke="#192030" stroke-width="2.4"/>
        <circle cx="26" cy="37" r="11" fill="#e2e1dc" stroke="#192030" stroke-width="2.2"/>
        <circle cx="26" cy="37" r="7" fill="#3b3e48"/>
        <circle cx="54" cy="37" r="11" fill="#e2e1dc" stroke="#192030" stroke-width="2.2"/>
        <circle cx="54" cy="37" r="7" fill="#3b3e48"/>
        <path d="M31 53v11M37 53v11M43 53v11M49 53v11" stroke="#dcbf74" stroke-width="2.8" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    key: 'potentiometer',
    definitionId: 'potentiometer',
    name: 'ตัวต้านทานปรับค่าได้ (ลูกบิด)',
    model: 'B10K Rotary 10kΩ',
    spec: '0–3.3V Analog ADC',
    category: 'sensor',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="18" y="20" width="44" height="40" rx="6" fill="#2b5aa8" stroke="#192030" stroke-width="2.4"/>
        <circle cx="40" cy="38" r="14" fill="#2c3242" stroke="#192030" stroke-width="2.4"/>
        <line x1="40" y1="38" x2="49" y2="28" stroke="#f4efe3" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M28 60v9M40 60v9M52 60v9" stroke="#dcbf74" stroke-width="2.8" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    key: 'ldr',
    definitionId: 'ldr',
    name: 'เซ็นเซอร์วัดความสว่าง (LDR)',
    model: 'GL5528 Photoresistor',
    spec: '5mm · Analog Light',
    category: 'sensor',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <path d="M33 48v19M47 48v19" stroke="#8a929e" stroke-width="3" stroke-linecap="round"/>
        <circle cx="40" cy="32" r="16" fill="#e6cfa4" stroke="#192030" stroke-width="2.4"/>
        <path d="M29 27h22M29 33h22M29 39h22" stroke="#c84b31" stroke-width="2.6" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    key: 'ir-sensor',
    definitionId: 'ir-sensor',
    name: 'เซ็นเซอร์ลำแสงอินฟราเรด',
    model: 'IR-940 Break-Beam',
    spec: 'Digital Active-LOW',
    category: 'sensor',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="13" y="22" width="13" height="36" rx="3" fill="#252936" stroke="#192030" stroke-width="2.2"/>
        <rect x="54" y="22" width="13" height="36" rx="3" fill="#252936" stroke="#192030" stroke-width="2.2"/>
        <line x1="27" y1="36" x2="53" y2="36" stroke="#ef4444" stroke-width="3" stroke-dasharray="4 3"/>
      </svg>
    `),
  },
  {
    key: 'reed-switch',
    definitionId: 'reed-switch',
    name: 'สวิตช์แม่เหล็ก (เปิด-ปิดประตู)',
    model: 'MC-38 Reed Switch',
    spec: 'Normally Open · PULLUP',
    category: 'sensor',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="16" y="24" width="48" height="14" rx="7" fill="#bae6fd" stroke="#192030" stroke-width="2.2"/>
        <line x1="26" y1="31" x2="54" y2="31" stroke="#475569" stroke-width="2.6"/>
        <rect x="24" y="47" width="32" height="13" rx="3" fill="#d64a3a" stroke="#192030" stroke-width="2.2"/>
      </svg>
    `),
  },
  {
    key: 'keypad',
    definitionId: 'keypad',
    name: 'แป้นกดรหัสเมทริกซ์ 4×3',
    model: 'KP-4X3 Membrane',
    spec: '12 Keys · 7 GPIOs',
    category: 'sensor',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="18" y="13" width="44" height="54" rx="6" fill="#2c3242" stroke="#192030" stroke-width="2.4"/>
        <g fill="#f4efe3">
          <rect x="24" y="20" width="9" height="8" rx="1.5"/><rect x="35.5" y="20" width="9" height="8" rx="1.5"/><rect x="47" y="20" width="9" height="8" rx="1.5"/>
          <rect x="24" y="31" width="9" height="8" rx="1.5"/><rect x="35.5" y="31" width="9" height="8" rx="1.5"/><rect x="47" y="31" width="9" height="8" rx="1.5"/>
          <rect x="24" y="42" width="9" height="8" rx="1.5"/><rect x="35.5" y="42" width="9" height="8" rx="1.5"/><rect x="47" y="42" width="9" height="8" rx="1.5"/>
          <rect x="24" y="53" width="9" height="8" rx="1.5" fill="#d64a3a"/><rect x="35.5" y="53" width="9" height="8" rx="1.5"/><rect x="47" y="53" width="9" height="8" rx="1.5" fill="#3fae6a"/>
        </g>
      </svg>
    `),
  },
  {
    key: 'oled',
    definitionId: 'oled',
    name: 'จอแสดงผล OLED 0.96 นิ้ว I2C',
    model: 'SSD1306 128×64',
    spec: '3.3V · SDA 21 / SCL 22',
    category: 'display',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="14" y="60" width="52" height="8" rx="2" fill="#c9a26e" stroke="#192030" stroke-width="2"/>
        <rect x="17" y="16" width="46" height="44" rx="4" fill="#1e3a5c" stroke="#192030" stroke-width="2.4"/>
        <rect x="22" y="26" width="36" height="24" rx="2" fill="#0d1016"/>
        <rect x="25" y="29" width="18" height="3" fill="#fde047"/>
        <rect x="25" y="36" width="26" height="6" fill="#38bdf8"/>
      </svg>
    `),
  },
  {
    key: 'lcd',
    definitionId: 'lcd',
    name: 'จอตัวอักษร LCD 16×2 I2C',
    model: 'HD44780 + PCF8574',
    spec: '5V · 16 Col × 2 Row',
    category: 'display',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="9" y="21" width="62" height="38" rx="4" fill="#2f8f5b" stroke="#192030" stroke-width="2.4"/>
        <rect x="16" y="28" width="48" height="24" rx="2" fill="#9bd866" stroke="#192030" stroke-width="2"/>
        <line x1="21" y1="36" x2="55" y2="36" stroke="#1f3b22" stroke-width="2.5"/>
        <line x1="21" y1="44" x2="46" y2="44" stroke="#1f3b22" stroke-width="2.5"/>
      </svg>
    `),
  },
  {
    key: 'servo',
    definitionId: 'servo',
    name: 'เซอร์โวมอเตอร์ 180°',
    model: 'SG90 Micro Servo 9g',
    spec: '5V · 50Hz PWM',
    category: 'actuator',
    props: { mode: 'gate' },
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="15" y="32" width="50" height="7" rx="2" fill="#3f67c4" stroke="#192030" stroke-width="2.2"/>
        <rect x="22" y="28" width="36" height="36" rx="4" fill="#3f67c4" stroke="#192030" stroke-width="2.4"/>
        <circle cx="47" cy="24" r="6" fill="#3f67c4" stroke="#192030" stroke-width="2.2"/>
        <rect x="44" y="13" width="24" height="8" rx="4" fill="#f4efe3" stroke="#192030" stroke-width="2.2"/>
        <text x="40" y="51" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="11" fill="#f4efe3">SG90</text>
      </svg>
    `),
  },
  {
    key: 'buzzer',
    definitionId: 'buzzer',
    name: 'ลำโพงเสียงเตือน Piezo Buzzer',
    model: 'TMB12A05 Passive',
    spec: '3.3V · PWM Tone',
    category: 'actuator',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <circle cx="40" cy="40" r="23" fill="#25272f" stroke="#192030" stroke-width="2.6"/>
        <circle cx="40" cy="40" r="6" fill="#0d0f17" stroke="#525866" stroke-width="1.8"/>
        <path d="M25 36v8M21 40h8" stroke="#e9e4d8" stroke-width="2.4" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    key: 'relay',
    definitionId: 'relay',
    name: 'โมดูลรีเลย์ 1 ช่อง 5V',
    model: 'SRD-05VDC-SL-C',
    spec: '10A 250VAC · 3.3V Trigger',
    category: 'actuator',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="12" y="20" width="56" height="40" rx="5" fill="#253047" stroke="#192030" stroke-width="2.4"/>
        <rect x="22" y="26" width="26" height="28" rx="3" fill="#3474d6" stroke="#192030" stroke-width="2.2"/>
        <rect x="52" y="26" width="12" height="28" rx="2" fill="#2f8f5b" stroke="#192030" stroke-width="2"/>
        <circle cx="17" cy="52" r="3" fill="#e8392e"/>
      </svg>
    `),
  },
  {
    key: 'dc-motor',
    definitionId: 'dc-motor',
    name: 'มอเตอร์เกียร์ TT พร้อมล้อยาง',
    model: 'TT-130 Gearmotor',
    spec: '3–6V · ใช้ผ่าน H-Bridge',
    category: 'actuator',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="11" y="31" width="32" height="18" rx="3" fill="#f2c23a" stroke="#192030" stroke-width="2.2"/>
        <circle cx="52" cy="40" r="19" fill="#2a2c33" stroke="#192030" stroke-width="2.4"/>
        <circle cx="52" cy="40" r="11" fill="#f2c23a" stroke="#192030" stroke-width="2"/>
        <circle cx="52" cy="40" r="3.5" fill="#7a5a12"/>
      </svg>
    `),
  },
  {
    key: 'h-bridge',
    definitionId: 'h-bridge',
    name: 'บอร์ดขับมอเตอร์ H-Bridge',
    model: 'L9110S / L298N Dual',
    spec: '2-Ch · PWM + Direction',
    category: 'actuator',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="14" y="18" width="52" height="44" rx="5" fill="#253047" stroke="#192030" stroke-width="2.4"/>
        <rect x="26" y="27" width="16" height="26" rx="2" fill="#1e222b" stroke="#64748b" stroke-width="1.5"/>
        <rect x="48" y="23" width="12" height="15" rx="2" fill="#2f8f5b" stroke="#192030" stroke-width="2"/>
        <rect x="48" y="42" width="12" height="15" rx="2" fill="#2f8f5b" stroke="#192030" stroke-width="2"/>
      </svg>
    `),
  },
  {
    key: 'water-pump',
    definitionId: 'water-pump',
    name: 'ปั๊มน้ำขนาดเล็ก DC',
    model: 'JT-100 Mini 5V Pump',
    spec: '3–5V · 180mA',
    category: 'actuator',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="22" y="28" width="34" height="32" rx="8" fill="#e9e4d8" stroke="#192030" stroke-width="2.4"/>
        <rect x="35" y="15" width="8" height="14" rx="2" fill="#38bdf8" stroke="#192030" stroke-width="2"/>
        <circle cx="39" cy="44" r="7" fill="#3d6fc4" stroke="#192030" stroke-width="2"/>
      </svg>
    `),
  },
  {
    key: 'stepper',
    definitionId: 'stepper',
    name: 'สเต็ปเปอร์มอเตอร์ความละเอียดสูง',
    model: '28BYJ-48 + ULN2003',
    spec: '5V · 2048 Steps/Rev',
    category: 'actuator',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <circle cx="40" cy="42" r="20" fill="#d9d6cf" stroke="#192030" stroke-width="2.4"/>
        <rect x="28" y="16" width="24" height="10" rx="2" fill="#3f67c4" stroke="#192030" stroke-width="2"/>
        <circle cx="40" cy="42" r="5" fill="#dcbf74" stroke="#192030" stroke-width="2"/>
      </svg>
    `),
  },
]

const CATEGORY_TABS: Array<{ id: LabCategory; label: string }> = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'led', label: 'ไฟ LED' },
  { id: 'passive', label: 'ตัวต้านทาน' },
  { id: 'sensor', label: 'เซ็นเซอร์' },
  { id: 'display', label: 'จอแสดงผล' },
  { id: 'actuator', label: 'มอเตอร์/เสียง' },
]

export function LabDrawer() {
  const [category, setCategory] = useState<LabCategory>('all')
  const [query, setQuery] = useState('')
  const [recentAddedKey, setRecentAddedKey] = useState<string | null>(null)

  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const sandboxComponents = useSandboxStore((s) => s.components)
  const enterBlankBench = useSandboxStore((s) => s.enterBlankBench)
  const cloneFromLesson = useSandboxStore((s) => s.cloneFromLesson)
  const addComponent = useSandboxStore((s) => s.addComponent)

  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const setActiveDrawer = useSimulatorStore((s) => s.setActiveDrawer)
  const setSelectedComponent = useSimulatorStore((s) => s.setSelectedComponent)
  const dispatchCamera = useSimulatorStore((s) => s.dispatchCamera)

  const filteredItems = useMemo(() => {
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

  const countsByDef = useMemo(() => {
    const map = new Map<string, number>()
    for (const c of sandboxComponents) {
      map.set(c.definitionId, (map.get(c.definitionId) ?? 0) + 1)
    }
    return map
  }, [sandboxComponents])

  const handleSummonPart = (item: LabHardwareItem) => {
    if (!sandboxMode) {
      cloneFromLesson(activeLessonId, boardVariant)
    }
    const newId = addComponent(item.definitionId, item.props, boardVariant)
    setSelectedComponent(newId)
    setRecentAddedKey(item.key)
    dispatchCamera('reset')
  }

  return (
    <aside
      className="flyout stage-drawer lab-drawer"
      data-kind="lab"
      style={{ ['--top' as string]: '18px' }}
      aria-label="IoT Lab Hardware Catalog"
    >
      <header className="flyout-head">
        <h2>IoT Lab Catalog</h2>
        <span>{filteredItems.length} รุ่น</span>
        <button
          type="button"
          className="mini-close-btn"
          onClick={() => setActiveDrawer('none')}
          aria-label="Close IoT Lab drawer"
        >
          ×
        </button>
      </header>

      <div className="lab-drawer-bar">
        <button
          type="button"
          className="lab-bar-btn"
          onClick={() => {
            enterBlankBench(boardVariant)
            dispatchCamera('reset')
          }}
        >
          เริ่มบอร์ดเปล่า
        </button>
        <button
          type="button"
          className="lab-bar-btn"
          onClick={() => {
            cloneFromLesson(activeLessonId, boardVariant)
            dispatchCamera('reset')
          }}
        >
          คัดลอกบทเรียน
        </button>
        <button
          type="button"
          className="lab-bar-btn is-accent"
          onClick={() => {
            if (!sandboxMode) cloneFromLesson(activeLessonId, boardVariant)
            setActiveDrawer('none')
          }}
        >
          ไปต่อสาย 3D →
        </button>
      </div>

      <div className="lab-search-wrap">
        <input
          type="search"
          className="lab-search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ค้นหาชื่อ หรือ รุ่น (เช่น SG90, HC-SR04, OLED)..."
          aria-label="ค้นหาอุปกรณ์ IoT"
        />
      </div>

      <div className="lab-cat-pills" role="tablist" aria-label="หมวดหมู่อุปกรณ์ IoT">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={category === tab.id}
            className={category === tab.id ? 'is-active' : undefined}
            onClick={() => setCategory(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <ul className="lab-catalog-list">
        {filteredItems.map((item) => {
          const onBenchCount = sandboxMode ? (countsByDef.get(item.definitionId) ?? 0) : 0
          const justAdded = recentAddedKey === item.key
          return (
            <li key={item.key} className="lab-part-card">
              <img
                className="lab-part-img"
                src={item.thumbSvg}
                alt={`${item.name} (${item.model})`}
                width={54}
                height={54}
                loading="lazy"
              />
              <div className="lab-part-meta">
                <strong className="lab-part-name">{item.name}</strong>
                <div className="lab-part-model-row">
                  <span className="lab-model-badge">รุ่น {item.model}</span>
                  <small className="lab-part-spec">{item.spec}</small>
                </div>
              </div>
              <button
                type="button"
                className={`lab-summon-btn${justAdded ? ' is-added' : ''}`}
                onClick={() => handleSummonPart(item)}
                title={`เรียก ${item.name} (${item.model}) ลงบนบอร์ด 3D`}
              >
                {justAdded ? '✓ เพิ่มอีก' : '+ เรียกต่อ'}
                {onBenchCount > 0 && <em className="lab-count-pill">×{onBenchCount}</em>}
              </button>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}

/**
 * Shared IoT Hardware Catalog for Free IoT Lab ("เรียกอุปกรณ์ แล้วต่อสายเอง")
 * Contains illustrated hardware SVG thumbnails, Thai/English names, part/model numbers,
 * electrical specs, and category metadata used by SandboxPanel & LabDrawer.
 */

export type LabCategory = 'all' | 'led' | 'passive' | 'sensor' | 'display' | 'actuator' | 'power'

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

export const LAB_CATALOG: LabHardwareItem[] = [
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
    name: 'โคมไฟ RGB Mood Lamp (4 ขา)',
    model: 'RGB Mood Lamp',
    spec: 'Common Cathode · R/G/B PWM',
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
    name: 'เซ็นเซอร์ลำแสงเลเซอร์ + ตัวรับ',
    model: 'KY-008 Laser Beam',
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
    model: 'KP-4X3 Matrix',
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
    key: 'touch-pad',
    definitionId: 'touch-pad',
    name: 'แป้นสัมผัสคาปาซิทีฟ (Touch Keys)',
    model: 'ESP32 Touch Piano',
    spec: '3.3V · touchRead() Copper Pads',
    category: 'sensor',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="10" y="22" width="60" height="36" rx="5" fill="#253047" stroke="#192030" stroke-width="2.2"/>
        <rect x="15" y="28" width="11" height="24" rx="2" fill="#d48a4c" stroke="#192030" stroke-width="1.6"/>
        <rect x="29" y="28" width="11" height="24" rx="2" fill="#d48a4c" stroke="#192030" stroke-width="1.6"/>
        <rect x="43" y="28" width="11" height="24" rx="2" fill="#d48a4c" stroke="#192030" stroke-width="1.6"/>
        <rect x="57" y="28" width="8" height="24" rx="2" fill="#d48a4c" stroke="#192030" stroke-width="1.6"/>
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
    model: 'NEMA 17 + A4988',
    spec: '1.8° · 200 Steps/Rev',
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
  {
    key: 'solar-panel',
    definitionId: 'solar-panel',
    name: 'แผงโซลาร์เซลล์ตามแสงอาทิตย์',
    model: 'PV-SG90 Solar Tracker',
    spec: '5V Servo · Dual LDR',
    category: 'actuator',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="16" y="18" width="48" height="30" rx="3" fill="#243a75" stroke="#192030" stroke-width="2.4"/>
        <line x1="32" y1="18" x2="32" y2="48" stroke="#8eb2e6" stroke-width="1.6"/>
        <line x1="48" y1="18" x2="48" y2="48" stroke="#8eb2e6" stroke-width="1.6"/>
        <line x1="16" y1="33" x2="64" y2="33" stroke="#8eb2e6" stroke-width="1.6"/>
        <rect x="36" y="48" width="8" height="14" fill="#3f67c4" stroke="#192030" stroke-width="2"/>
        <rect x="22" y="61" width="36" height="6" rx="2" fill="#c9a26e" stroke="#192030" stroke-width="2"/>
      </svg>
    `),
  },
  // ============================================================================
  // SmartGrip & Power Electronics Hardware Kit (13 new Lab components)
  // ============================================================================
  {
    key: 'rgb-led-ca',
    definitionId: 'rgb-led-ca',
    name: 'หลอด RGB LED 4 ขา (Common-Anode)',
    model: 'RGB-5MM-CA',
    spec: '+3.3V Common · Active-LOW PWM',
    category: 'led',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <path d="M28 49v16M36 49v22M44 49v16M52 49v14" stroke="#8a929e" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M36 49v22" stroke="#d4a84f" stroke-width="2.8" stroke-linecap="round"/>
        <defs><linearGradient id="rgbca" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e8392e"/><stop offset="50%" stop-color="#22c55e"/><stop offset="100%" stop-color="#2b7de9"/></linearGradient></defs>
        <path d="M26 42h28v7H26z" fill="#ece7de" stroke="#192030" stroke-width="2.2"/>
        <path d="M29 42V28a11 11 0 0 1 22 0v14z" fill="url(#rgbca)" stroke="#192030" stroke-width="2.2"/>
      </svg>
    `),
  },
  {
    key: 'res-100',
    definitionId: 'resistor',
    name: 'ตัวต้านทาน 100 Ω (Gate MOSFET)',
    model: 'CF-100R 1/4W',
    spec: '±5% · น้ำตาล-ดำ-น้ำตาล',
    category: 'passive',
    props: { ohms: 100 },
    thumbSvg: resistorThumb('#7a5034', '#222630', '#7a5034'),
  },
  {
    key: 'res-100k',
    definitionId: 'resistor',
    name: 'ตัวต้านทาน 100 kΩ (Gate / แบ่งแรงดันแบต)',
    model: 'CF-100K 1/4W',
    spec: '±5% · น้ำตาล-ดำ-เหลือง',
    category: 'passive',
    props: { ohms: 100000 },
    thumbSvg: resistorThumb('#7a5034', '#222630', '#eab308'),
  },
  {
    key: 'schottky-1n5819',
    definitionId: 'schottky-1n5819',
    name: 'ไดโอดชอตต์กีกันไฟย้อน 1N5819',
    model: '1N5819 DO-41',
    spec: '40V 1A · Flyback (แถบเงิน Cathode)',
    category: 'passive',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <path d="M8 40h14M58 40h14" stroke="#8a929e" stroke-width="3.4" stroke-linecap="round"/>
        <rect x="21" y="30" width="38" height="20" rx="4" fill="#1e2430" stroke="#192030" stroke-width="2.2"/>
        <rect x="46" y="31" width="7" height="18" fill="#d8dee6"/>
      </svg>
    `),
  },
  {
    key: 'fsr-sensor',
    definitionId: 'fsr-sensor',
    name: 'เซ็นเซอร์วัดแรงกด FSR ทรงกลม',
    model: 'FSR402 (18.3 mm)',
    spec: 'Analog Force · ใช้ร่วมกับ 10 kΩ',
    category: 'sensor',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="33" y="49" width="14" height="22" rx="2" fill="#d89b44" stroke="#192030" stroke-width="2"/>
        <circle cx="40" cy="33" r="20" fill="#d89b44" stroke="#192030" stroke-width="2.2"/>
        <circle cx="40" cy="33" r="15" fill="#332b24"/>
        <path d="M29 27h22M29 33h22M29 39h22" stroke="#c99b5b" stroke-width="2.4" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    key: 'tactile-button',
    definitionId: 'tactile-button',
    name: 'ปุ่มกด Tactile Switch 4 ขา',
    model: 'B3F 6×6 mm',
    spec: 'Momentary · INPUT_PULLUP',
    category: 'sensor',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <path d="M16 30h8M16 50h8M56 30h8M56 50h8" stroke="#8a929e" stroke-width="3.2" stroke-linecap="round"/>
        <rect x="22" y="22" width="36" height="36" rx="5" fill="#cfd6df" stroke="#192030" stroke-width="2.4"/>
        <circle cx="40" cy="40" r="11" fill="#f86b1d" stroke="#192030" stroke-width="2.2"/>
      </svg>
    `),
  },
  {
    key: 'ao3400-mosfet',
    definitionId: 'ao3400-mosfet',
    name: 'ทรานซิสเตอร์ AO3400 N-MOSFET',
    model: 'AO3400 SOT-23',
    spec: '30V 5.7A · 3.3V Logic-Level Gate',
    category: 'actuator',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="17" y="17" width="46" height="46" rx="6" fill="#1f5e4d" stroke="#192030" stroke-width="2.4"/>
        <rect x="30" y="31" width="20" height="16" rx="2" fill="#1b202b" stroke="#cbd5e1" stroke-width="1.5"/>
        <circle cx="40" cy="23" r="3.5" fill="#d4a84f"/><circle cx="26" cy="56" r="3.5" fill="#d4a84f"/><circle cx="54" cy="56" r="3.5" fill="#d4a84f"/>
      </svg>
    `),
  },
  {
    key: 'coin-vibe-motor',
    definitionId: 'coin-vibe-motor',
    name: 'มอเตอร์สั่นสะเทือนแบบเหรียญ 3V',
    model: 'ERM 1027 Coin Motor',
    spec: '3.0V · ~78mA · ขับผ่าน MOSFET',
    category: 'actuator',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <path d="M34 58v12" stroke="#dc4a38" stroke-width="3" stroke-linecap="round"/>
        <path d="M46 58v12" stroke="#2d70c4" stroke-width="3" stroke-linecap="round"/>
        <circle cx="40" cy="36" r="22" fill="#cfd6df" stroke="#192030" stroke-width="2.4"/>
        <circle cx="40" cy="36" r="6" fill="#525c6e"/>
      </svg>
    `),
  },
  {
    key: 'esp32-c3-super-mini',
    definitionId: 'esp32-c3-super-mini',
    name: 'บอร์ด ESP32-C3 Super Mini (16 ขา)',
    model: 'ESP32-C3 SuperMini',
    spec: 'RISC-V 160MHz · 3.3V · ADC1',
    category: 'power',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="22" y="13" width="36" height="54" rx="4" fill="#1c2434" stroke="#192030" stroke-width="2.2"/>
        <rect x="31" y="10" width="18" height="10" rx="2" fill="#cfd6df" stroke="#192030" stroke-width="1.8"/>
        <rect x="32" y="32" width="16" height="16" rx="2" fill="#2d3748" stroke="#94a3b8" stroke-width="1.4"/>
        <rect x="31" y="57" width="18" height="6" rx="1" fill="#c94b38"/>
        <path d="M26 24v34M54 24v34" stroke="#d4a84f" stroke-width="3" stroke-dasharray="2 3"/>
      </svg>
    `),
  },
  {
    key: 'battery-18650',
    definitionId: 'battery-18650',
    name: 'แบตเตอรี่ลิเธียม 18650 (3.7V)',
    model: 'INR18650 2600mAh',
    spec: '3.0–4.2V · ต่อผ่าน TP4056 เท่านั้น',
    category: 'power',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="12" y="28" width="52" height="24" rx="5" fill="#2587b3" stroke="#192030" stroke-width="2.4"/>
        <rect x="64" y="34" width="6" height="12" rx="2" fill="#cfd6df" stroke="#192030" stroke-width="2"/>
        <rect x="54" y="29" width="6" height="22" fill="#e8392e"/>
        <text x="34" y="44" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="11" fill="#fff">18650</text>
      </svg>
    `),
  },
  {
    key: 'tp4056-module',
    definitionId: 'tp4056-module',
    name: 'บอร์ดชาร์จ + ป้องกัน TP4056 USB-C',
    model: 'TP4056 + DW01A',
    spec: '5V USB-C · Protected OUT+/−',
    category: 'power',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="14" y="22" width="52" height="36" rx="4" fill="#1d4f8c" stroke="#192030" stroke-width="2.4"/>
        <rect x="10" y="31" width="12" height="18" rx="2" fill="#cfd6df" stroke="#192030" stroke-width="2"/>
        <rect x="34" y="32" width="14" height="14" rx="2" fill="#1b202b"/>
        <circle cx="28" cy="30" r="3" fill="#ef4444"/><circle cx="28" cy="50" r="3" fill="#38bdf8"/>
      </svg>
    `),
  },
  {
    key: 'buck-boost-3v3',
    definitionId: 'buck-boost-3v3',
    name: 'โมดูลแปลงไฟ 3.3V Buck-Boost',
    model: 'DC-DC 3.3V Reg',
    spec: '2.5–5.5V → 3.3V คงที่',
    category: 'power',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="14" y="23" width="52" height="34" rx="4" fill="#1b6b58" stroke="#192030" stroke-width="2.4"/>
        <rect x="26" y="31" width="16" height="18" rx="2" fill="#38404d" stroke="#192030" stroke-width="1.8"/>
        <circle cx="56" cy="40" r="4" fill="#22c55e"/>
      </svg>
    `),
  },
  {
    key: 'slide-switch',
    definitionId: 'slide-switch',
    name: 'สวิตช์เลื่อนเปิด-ปิด (ON/OFF)',
    model: 'SS-12D00 SPDT',
    spec: 'ตัดต่อไฟ OUT+ → 3.3V Reg',
    category: 'power',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <path d="M26 52v14M40 52v14M54 52v14" stroke="#8a929e" stroke-width="3" stroke-linecap="round"/>
        <rect x="16" y="32" width="48" height="20" rx="3" fill="#cfd6df" stroke="#192030" stroke-width="2.4"/>
        <rect x="42" y="18" width="14" height="16" rx="2" fill="#232a36" stroke="#192030" stroke-width="2.2"/>
      </svg>
    `),
  },
  // ============================================================================
  // GENU-Flex Rehabilitation & I2C Sensing Hardware Kit (5 new Lab components)
  // ============================================================================
  {
    key: 'mpu6050-module',
    definitionId: 'mpu6050-module',
    name: 'เซ็นเซอร์วัดความเอียง 6 แกน MPU6050 (IMU)',
    model: 'MPU6050 GY-521',
    spec: '3.3V I2C · AD0=GND(0x68) / 3V3(0x69)',
    category: 'sensor',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="14" y="18" width="52" height="38" rx="4" fill="#1d4f8c" stroke="#192030" stroke-width="2.4"/>
        <rect x="32" y="29" width="16" height="16" rx="2" fill="#1b202b" stroke="#94a3b8" stroke-width="1.4"/>
        <circle cx="22" cy="26" r="3" fill="#22c55e"/>
        <path d="M20 56v11M30 56v11M40 56v11M50 56v11M60 56v11" stroke="#d4a84f" stroke-width="2.8" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    key: 'as5600-module',
    definitionId: 'as5600-module',
    name: 'เซ็นเซอร์แม่เหล็กวัดมุมหมุน AS5600 (12-Bit)',
    model: 'AS5600 Rotary 0x36',
    spec: '3.3V I2C · 0x36 · แม่เหล็กขั้วข้าง 12 ระดับ',
    category: 'sensor',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="16" y="14" width="48" height="44" rx="5" fill="#f1f5f9" stroke="#192030" stroke-width="2.4"/>
        <circle cx="40" cy="34" r="13" fill="#dc4a38" stroke="#192030" stroke-width="2"/>
        <path d="M40 21 A13 13 0 0 1 40 47 Z" fill="#2d70c4" stroke="#192030" stroke-width="1.6"/>
        <path d="M20 58v10M30 58v10M40 58v10M50 58v10M60 58v10" stroke="#d4a84f" stroke-width="2.8" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    key: 'res-4k7',
    definitionId: 'resistor',
    name: 'ตัวต้านทาน 4.7 kΩ (I2C Pull-Up)',
    model: 'CF-4K7 1/4W',
    spec: '±5% · เหลือง-ม่วง-แดง',
    category: 'passive',
    props: { ohms: 4700 },
    thumbSvg: resistorThumb('#eab308', '#8b5cf6', '#d64a3a'),
  },
  {
    key: 'capacitor-100uf',
    definitionId: 'capacitor-100uf',
    name: 'ตัวเก็บประจุ 100 µF 16V (กันไฟตก Wi-Fi)',
    model: 'ECAP-100uF 16V',
    spec: 'Electrolytic · ขาบวก(+) / แถบขาวลบ(−)',
    category: 'passive',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <path d="M33 50v20M47 50v15" stroke="#8a929e" stroke-width="3.2" stroke-linecap="round"/>
        <rect x="25" y="16" width="30" height="36" rx="6" fill="#1e293b" stroke="#192030" stroke-width="2.4"/>
        <rect x="44" y="18" width="9" height="32" rx="2" fill="#cbd5e1"/>
        <text x="48.5" y="38" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="13" fill="#1e293b">−</text>
      </svg>
    `),
  },
  {
    key: 'capacitor-100nf',
    definitionId: 'capacitor-100nf',
    name: 'ตัวเก็บประจุเซรามิก 0.1 µF (104 Bypass)',
    model: 'MLCC-104 50V',
    spec: 'Non-Polarized · กรองไฟ 3.3V / ADC',
    category: 'passive',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <path d="M33 48v20M47 48v20" stroke="#8a929e" stroke-width="3" stroke-linecap="round"/>
        <circle cx="40" cy="34" r="16" fill="#eab308" stroke="#192030" stroke-width="2.4"/>
        <text x="40" y="39" text-anchor="middle" font-family="monospace" font-weight="800" font-size="12" fill="#192030">104</text>
      </svg>
    `),
  },
  // ============================================================================
  // GENU-Flex V1 IoT Lab Hardware Expansion (5 new Lab components -> 50 total)
  // ============================================================================
  {
    key: 'lipo-battery-3v7',
    definitionId: 'lipo-battery-3v7',
    name: 'แบตเตอรี่ Li-Po 3.7V แบบซอง (Pouch Cell)',
    model: 'LP-603450 1000mAh',
    spec: '3.0–4.2V · ต่อผ่าน Divider/TP4056',
    category: 'power',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="18" y="16" width="44" height="44" rx="5" fill="#cbd5e1" stroke="#192030" stroke-width="2.4"/>
        <rect x="20" y="51" width="40" height="7" rx="2" fill="#d97706"/>
        <path d="M34 60v11" stroke="#dc4a38" stroke-width="3" stroke-linecap="round"/>
        <path d="M46 60v11" stroke="#1f2937" stroke-width="3" stroke-linecap="round"/>
        <text x="40" y="38" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="11" fill="#1e293b">Li-Po</text>
        <text x="40" y="48" text-anchor="middle" font-family="monospace" font-weight="700" font-size="9" fill="#475569">3.7V</text>
      </svg>
    `),
  },
  {
    key: 'vbat-divider-module',
    definitionId: 'vbat-divider-module',
    name: 'โมดูลแบ่งแรงดันวัดแบต 100kΩ/100kΩ → ADC',
    model: 'VBAT-DIV-100K',
    spec: 'VBAT/2 (1.5–2.1V) · ต้องต่อ GND ร่วม',
    category: 'power',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="14" y="18" width="52" height="38" rx="5" fill="#0f766e" stroke="#192030" stroke-width="2.4"/>
        <rect x="22" y="28" width="14" height="10" rx="2" fill="#1e293b" stroke="#94a3b8" stroke-width="1.2"/>
        <rect x="44" y="28" width="14" height="10" rx="2" fill="#1e293b" stroke="#94a3b8" stroke-width="1.2"/>
        <circle cx="22" cy="48" r="3" fill="#4ade80"/>
        <path d="M26 56v12M40 56v12M54 56v12" stroke="#d4a84f" stroke-width="2.8" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    key: 'emergency-release-switch',
    definitionId: 'emergency-release-switch',
    name: 'สวิตช์ปลดแรงต้านฉุกเฉิน (Limit/Micro Switch)',
    model: 'KW12-E-STOP',
    spec: 'Active-LOW · ปลดแรงต้านฉุกเฉิน',
    category: 'sensor',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="16" y="28" width="48" height="28" rx="5" fill="#991b1b" stroke="#192030" stroke-width="2.4"/>
        <rect x="24" y="24" width="32" height="18" rx="3" fill="#1f2937" stroke="#192030" stroke-width="2"/>
        <line x1="20" y1="18" x2="58" y2="25" stroke="#e2e8f0" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="20" cy="18" r="4.5" fill="#f8fafc" stroke="#192030" stroke-width="2"/>
        <path d="M30 56v12M50 56v12" stroke="#d4a84f" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    key: 'hall-detent-sensor',
    definitionId: 'hall-detent-sensor',
    name: 'เซ็นเซอร์ Hall ตรวจล็อกร่องแรงต้าน A3144',
    model: 'A3144-DETENT',
    spec: '3.3V Digital · ตรวจร่องล็อก 1–12',
    category: 'sensor',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="16" y="20" width="48" height="36" rx="5" fill="#1e293b" stroke="#192030" stroke-width="2.4"/>
        <rect x="33" y="14" width="14" height="15" rx="2" fill="#0f172a" stroke="#64748b" stroke-width="1.6"/>
        <circle cx="54" cy="30" r="3.5" fill="#38bdf8"/>
        <path d="M26 56v12M40 56v12M54 56v12" stroke="#d4a84f" stroke-width="2.8" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    key: 'i2c-hub-4ch',
    definitionId: 'i2c-hub-4ch',
    name: 'บอร์ดแยกบัส I2C 4 ช่อง (3.3V Hub)',
    model: 'I2C-HUB-4CH',
    spec: '3.3V SDA/SCL · 0x68/69/36/3C',
    category: 'sensor',
    thumbSvg: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="#fbf6ec"/>
        <rect x="12" y="18" width="56" height="40" rx="5" fill="#4338ca" stroke="#192030" stroke-width="2.4"/>
        <rect x="18" y="29" width="9" height="14" rx="2" fill="#f1f5f9"/>
        <rect x="30" y="29" width="9" height="14" rx="2" fill="#f1f5f9"/>
        <rect x="42" y="29" width="9" height="14" rx="2" fill="#f1f5f9"/>
        <rect x="54" y="29" width="9" height="14" rx="2" fill="#f1f5f9"/>
        <path d="M22 58v10M34 58v10M46 58v10M58 58v10" stroke="#d4a84f" stroke-width="2.6" stroke-linecap="round"/>
      </svg>
    `),
  },
]

export const LAB_CATEGORY_TABS: Array<{ id: LabCategory; label: string }> = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'led', label: 'ไฟ LED' },
  { id: 'passive', label: 'ตัวต้านทาน/ไดโอด' },
  { id: 'sensor', label: 'เซ็นเซอร์/ปุ่ม' },
  { id: 'display', label: 'จอแสดงผล' },
  { id: 'actuator', label: 'มอเตอร์/MOSFET' },
  { id: 'power', label: 'บอร์ด/จ่ายไฟ' },
]

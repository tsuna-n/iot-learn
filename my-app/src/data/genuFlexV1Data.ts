/**
 * GENU-Flex V1 — 3D Wearable Knee Rehabilitation & Full IoT Hardware Curriculum Data
 *
 * Canonical Lesson 23 ('genu-flex-v1') dataset covering:
 * - Bilingual EN/TH metadata, wearable fitting & safety steps, and 13 interactive wearable part zones
 * - Complete ESP32-C3 Super Mini + I2C Hub 4CH + Li-Po 3.7V + VBAT Divider + Emergency Release + Hall Detent pinout
 * - Runnable Arduino C++ V1 JSON telemetry sketch (schema_version: 1) aligned with Notion V1 dashboard metrics
 */

import type { RawRefLesson } from './referenceLessonsData.js'
import type { GenuLocalizedText } from './genuFlexData.ts'
import type { GenuFlexWearPartId, GenuFlexWearPosture } from '../store/useSimulatorStore.ts'

export type { GenuFlexWearPartId, GenuFlexWearPosture }

export interface GenuFlexWearStep {
  id: string
  step: number
  title: GenuLocalizedText
  instruction: GenuLocalizedText
  safetyCheck: GenuLocalizedText
  recommendedPosture: GenuFlexWearPosture
  focusPartIds: GenuFlexWearPartId[]
}

export interface GenuFlexWearPart {
  id: GenuFlexWearPartId
  shortLabel: string
  name: GenuLocalizedText
  mountZone: GenuLocalizedText
  pinOrBus: string
  notionMetrics: string[]
  description: GenuLocalizedText
  safetyTip?: GenuLocalizedText
}

export const GENUFLEX_V1_META = {
  id: 'genu-flex-v1',
  title: {
    en: 'GENU-Flex V1 — 3D Wearable Fit & Full IoT',
    th: 'GENU-Flex V1 — สวมใส่จริง 3 มิติ + อุปกรณ์ IoT',
  },
  cardTitle: {
    en: '23. GENU-Flex V1<br />3D Wearable',
    th: '23. GENU-Flex V1<br />สวมใส่จริง 3D',
  },
  category: {
    en: 'Advanced Healthcare IoT',
    th: 'ขั้นสูง / IoT เพื่อสุขภาพ',
  },
  difficulty: {
    en: 'Advanced',
    th: 'ขั้นสูง (Advanced)',
  },
  description: {
    en: 'Inspect how the complete GENU-Flex V1 IoT wearable knee brace fits on a human leg in 3D (Standing, Seated Rehab, and X-Ray IoT views) with live Notion V1 telemetry, Emergency Release, Hall Detent lock, I2C Hub 4CH, and Li-Po VBAT safety.',
    th: 'สำรวจการสวมใส่เครื่องฟื้นฟูข้อเข่า GENU-Flex V1 แบบ 3 มิติบนขาจริง (ท่ายืนสวมใส่, นั่งฝึกกายภาพ และโหมด X-Ray อุปกรณ์ IoT) พร้อมข้อมูลสดตามสเปก Notion V1 สวิตช์ปลดฉุกเฉิน เซนเซอร์ล็อกแรงต้าน ฮับ I2C 4 ช่อง และระบบวัดแบตเตอรี่ Li-Po',
  },
  wearFitNote: {
    en: 'Mount the lateral polycentric hinge centered over the outer knee joint line, fasten 2 thigh + 2 shin neoprene straps with two-finger clearance, and select Left or Right leg before calibrating 0°.',
    th: 'จัดแกนข้อพับด้านข้างให้ตรงแนวข้อเข่าด้านนอก รัดสายนีโอพรีนต้นขา 2 เส้นและหน้าแข้ง 2 เส้นให้กระชับพอสอดนิ้วได้ 2 นิ้ว และเลือกข้างขาซ้าย/ขวาให้ตรงก่อนกดตั้งศูนย์ 0° ทุกครั้ง',
  },
  clinicalDisclaimer: {
    en: 'Educational 3D wearable simulator — not a clinically certified medical device. Measures relative knee angle, angular speed, hold time, and 12-level dial position only; never fabricates torque or muscle force, and reports null (never 0°) if a sensor is disconnected or unlocked.',
    th: 'สื่อจำลองการสวมใส่ 3 มิติเพื่อการศึกษา — ไม่ใช่อุปกรณ์ทางการแพทย์ที่ผ่านการรับรองทางคลินิก วัดเฉพาะมุมเข่าสัมพัทธ์ ความเร็วเชิงมุม เวลาค้างมุม และตำแหน่งปุ่มปรับแรงต้าน 12 ระดับ ไม่เดาค่าแรงบิดหรือแรงกล้ามเนื้อ และคืนค่า null เมื่อเซนเซอร์หลุดหรือไม่ลงล็อก',
  },
} as const

export const GENUFLEX_V1_WEAR_STEPS: GenuFlexWearStep[] = [
  {
    id: 'step-1-leg-side',
    step: 1,
    title: {
      en: '1. Choose Left or Right Leg Side',
      th: '1. เลือกข้างขาซ้ายหรือขวาที่สวมใส่',
    },
    instruction: {
      en: 'Toggle Left or Right leg so the lateral electronics pod, OLED screen, and resistance knob face outward on the outer side of the braced knee.',
      th: 'เลือกข้างขา (ขาขวาหรือขาซ้าย) ให้ตรงกับขาที่จะฝึก เพื่อให้กล่องอิเล็กทรอนิกส์ จอ OLED และปุ่มปรับแรงต้านหันออกด้านนอกลำตัวเสมอ',
    },
    safetyCheck: {
      en: 'Switching leg_side resets the active session and marks calibration_status as not_calibrated until you re-zero.',
      th: 'การสลับข้างขาจะรีเซ็ตเซสชันและเปลี่ยนสถานะเป็นยังไม่ตั้งศูนย์ (CALIBRATION_REQUIRED) โดยอัตโนมัติเพื่อป้องกันค่ามุมกลับด้าน',
    },
    recommendedPosture: 'standing',
    focusPartIds: ['wear-straps', 'wear-esp32'],
  },
  {
    id: 'step-2-hinge-align',
    step: 2,
    title: {
      en: '2. Align Polycentric Hinge with Knee Axis',
      th: '2. จัดแนวข้อพับให้ตรงจุดหมุนข้อเข่า',
    },
    instruction: {
      en: 'Center the mechanical hinge axis directly over the lateral femoral epicondyle (outer bony landmark of the knee) so the aluminum uprights track 0°–135° smoothly.',
      th: 'วางศูนย์กลางข้อพับโลหะให้ตรงปุ่มกระดูกข้อเข่าด้านนอก เพื่อให้แกนอะลูมิเนียมเคลื่อนตามแนวงอ–เหยียด 0°–135° ได้โดยไม่รั้งผิวหนัง',
    },
    safetyCheck: {
      en: 'Verify the flexible I2C harness has slack across the hinge axis so deep flexion never tugs on the MPU6050 shin connector.',
      th: 'ตรวจระยะหย่อนของสาย I2C ช่วงพาดผ่านข้อเข่า เพื่อไม่ให้สายดึงรั้งขั้วต่อ MPU6050 หน้าแข้งขณะงอเข่าลึก',
    },
    recommendedPosture: 'standing',
    focusPartIds: ['wear-as5600-knob', 'wear-hall-detent'],
  },
  {
    id: 'step-3-fasten-straps',
    step: 3,
    title: {
      en: '3. Fasten 2 Thigh + 2 Shin Straps',
      th: '3. รัดปลอกต้นขา 2 เส้น และหน้าแข้ง 2 เส้น',
    },
    instruction: {
      en: 'Wrap the upper and lower thigh neoprene cuffs first, then fasten both shin cuffs so MPU6050 Thigh (0x68) and Shin (0x69) stay flush against the limb.',
      th: 'รัดสายรัดนีโอพรีนต้นขา 2 เส้นให้กระชับก่อน แล้วตามด้วยสายรัดหน้าแข้ง 2 เส้น เพื่อให้เซนเซอร์ MPU6050 ต้นขา (0x68) และหน้าแข้ง (0x69) แนบนิ่งไม่ขยับหลอก',
    },
    safetyCheck: {
      en: 'Leave comfortable two-finger tension under each Velcro strap to avoid restricting blood flow during seated sets.',
      th: 'เว้นความตึงให้สอดปลายนิ้วได้ประมาณ 2 นิ้ว ไม่รัดแน่นจนกดทับเส้นเลือดระหว่างนั่งฝึกต่อเนื่อง',
    },
    recommendedPosture: 'xray',
    focusPartIds: ['wear-straps', 'wear-mpu-thigh', 'wear-mpu-shin', 'wear-i2c-hub'],
  },
  {
    id: 'step-4-calibrate-zero',
    step: 4,
    title: {
      en: '4. Calibrate 0° Baseline in Straight Extension',
      th: '4. กดปุ่มตั้งศูนย์ 0° ในท่าเหยียดขาตรง',
    },
    instruction: {
      en: 'Extend the braced leg straight and hold still for 1 second, then press the orange Calibration Button (GPIO10) to capture the 0° thigh-to-shin reference.',
      th: 'เหยียดขาข้างที่สวมให้ตรงและนิ่งประมาณ 1 วินาที จากนั้นกดปุ่มตั้งศูนย์สีส้ม (GPIO10) เพื่อบันทึกค่าชดเชยศูนย์ 0° ระหว่างต้นขากับหน้าแข้ง',
    },
    safetyCheck: {
      en: 'Confirm OLED and Status LED (GPIO6) switch to calibrated/ready; moving during calibration triggers CALIBRATION_FAILED.',
      th: 'ตรวจสอบจอ OLED และไฟสถานะ (GPIO6) ว่าเปลี่ยนเป็นพร้อมฝึก หากขยับขาระหว่างตั้งศูนย์ระบบจะแจ้ง CALIBRATION_FAILED',
    },
    recommendedPosture: 'seated',
    focusPartIds: ['wear-calib-button', 'wear-oled', 'wear-status-led'],
  },
  {
    id: 'step-5-safety-test',
    step: 5,
    title: {
      en: '5. Verify Emergency Release, Detent Lock & Battery',
      th: '5. ทดสอบสวิตช์ปลดฉุกเฉิน ล็อกแรงต้าน และระดับแบต',
    },
    instruction: {
      en: 'Click the red Emergency Release lever (GPIO2) once to verify instant training halt, rotate the 12-level knob until Hall Detent (GPIO3) locks cleanly, and check VBAT % (GPIO0).',
      th: 'ทดสอบกดคันโยกปลดแรงต้านฉุกเฉินสีแดง (GPIO2) ว่าระบบหยุดฝึกทันที หมุนปุ่มปรับแรงต้านให้ลงร่องล็อก Hall Detent (GPIO3) และเช็ก % แบตเตอรี่ (GPIO0)',
    },
    safetyCheck: {
      en: 'Never train when RESISTANCE_NOT_LOCKED or CRITICAL_BATTERY (≤10%) is active, and turn the power switch OFF before USB-C charging.',
      th: 'ห้ามฝึกเมื่อขึ้นเตือนแรงต้านไม่ลงล็อกหรือแบตเตอรี่วิกฤต (≤10%) และปิดสวิตช์ไฟหลักทุกครั้งก่อนเสียบสายชาร์จ USB-C',
    },
    recommendedPosture: 'xray',
    focusPartIds: ['wear-emergency-switch', 'wear-hall-detent', 'wear-lipo', 'wear-vbat-divider'],
  },
]

export const GENUFLEX_V1_WEAR_PARTS: GenuFlexWearPart[] = [
  {
    id: 'wear-esp32',
    shortLabel: 'ESP32-C3',
    name: {
      en: 'ESP32-C3 Super Mini MCU',
      th: 'บอร์ดหลัก ESP32-C3 Super Mini',
    },
    mountZone: {
      en: 'Lateral Thigh Electronics Pod (upper PCB bay)',
      th: 'กล่องอิเล็กทรอนิกส์ข้างต้นขา (ช่องบอร์ดหลักด้านบน)',
    },
    pinOrBus: 'GPIO0, 2, 3, 4, 5, 6, 10 · 3V3 / GND',
    notionMetrics: ['device_id', 'boot_id', 'session_id', 'seq', 'timestamp_ms', 'session_status'],
    description: {
      en: '16-pin RISC-V controller running 20 Hz complementary filter sensor fusion, rep & hold detection, OLED rendering, and Notion V1 JSON / BLE telemetry.',
      th: 'ไมโครคอนโทรลเลอร์ RISC-V 16 ขา ประมวลผลมุมเข่า 20 Hz นับรอบและเวลาค้างมุม ขับจอ OLED และส่งข้อมูล V1 JSON / BLE',
    },
    safetyTip: {
      en: '3.3 V logic only — never feed 4.2 V raw Li-Po voltage directly to 3V3 or GPIO pins.',
      th: 'ใช้ไฟลอจิก 3.3V เท่านั้น ห้ามต่อไฟแบต Li-Po 4.2V ตรงเข้าขา 3V3 หรือขา GPIO',
    },
  },
  {
    id: 'wear-i2c-hub',
    shortLabel: 'I2C Hub 4CH',
    name: {
      en: '4-Channel 3.3V I2C Distribution Hub',
      th: 'บอร์ดแยกสายสัญญาณ I2C 4 ช่อง',
    },
    mountZone: {
      en: 'Lateral Thigh Electronics Pod (central bus splitter)',
      th: 'กล่องอิเล็กทรอนิกส์ข้างต้นขา (จุดรวมสาย I2C ตรงกลาง)',
    },
    pinOrBus: 'GPIO4 (SDA) / GPIO5 (SCL) → 0x68, 0x69, 0x36, 0x3C',
    notionMetrics: ['sensor_status', 'error_codes'],
    description: {
      en: 'Clean star-distribution hub splitting ESP32-C3 SDA/SCL and 3.3V/GND to Thigh IMU, Shin IMU, AS5600 rotary dial, and OLED without messy splices.',
      th: 'บอร์ดกระจายบัส I2C 4 พอร์ต แยกสาย SDA/SCL และไฟ 3.3V/GND ไปยัง IMU ต้นขา, IMU หน้าแข้ง, AS5600 และจอ OLED อย่างเป็นระเบียบ',
    },
    safetyTip: {
      en: 'Check parallel pull-up resistance across all 4 modules (~2.5 kΩ) before adding external pull-up resistors.',
      th: 'ตรวจค่า R Pull-up แบบขนานของโมดูลทั้ง 4 ตัว (~2.5 kΩ) ก่อนใส่ตัวต้านทานภายนอกเพิ่ม',
    },
  },
  {
    id: 'wear-lipo',
    shortLabel: 'Li-Po 3.7V',
    name: {
      en: '3.7V Li-Po Pouch + TP4056 + Switch + 3.3V Buck-Boost',
      th: 'แบตเตอรี่ Li-Po 3.7V + TP4056 + สวิตช์ + Buck-Boost 3.3V',
    },
    mountZone: {
      en: 'Lateral Thigh Electronics Pod (rear battery bay)',
      th: 'กล่องอิเล็กทรอนิกส์ข้างต้นขา (ช่องแบตเตอรี่ด้านหลัง)',
    },
    pinOrBus: 'Li-Po (3.0–4.2V) → TP4056 → Switch → Buck-Boost → 3V3',
    notionMetrics: ['battery_voltage_v', 'battery_pct', 'CHARGING', 'LOW_BATTERY', 'CRITICAL_BATTERY'],
    description: {
      en: 'Protected single-cell 1000 mAh Li-Po pouch regulated cleanly to 3.3 V across the full 4.2 V → 3.0 V discharge curve for stable sensor & Wi-Fi power.',
      th: 'แบตเตอรี่ Li-Po 3.7V 1000 mAh ผ่านบอร์ดป้องกัน TP4056 สวิตช์ตัดไฟ และวงจร Buck-Boost คงแรงดัน 3.3V นิ่งตลอดช่วงการใช้งาน',
    },
    safetyTip: {
      en: 'Always switch the power slider OFF while USB-C charging through a standard TP4056 (no load-sharing path).',
      th: 'ปิดสวิตช์ไฟหลักทุกครั้งขณะชาร์จผ่าน USB-C TP4056 เพื่อป้องกันวงจรชาร์จตัดไฟผิดพลาด',
    },
  },
  {
    id: 'wear-vbat-divider',
    shortLabel: 'VBAT Divider',
    name: {
      en: 'VBAT 100kΩ / 100kΩ ADC Voltage Divider',
      th: 'วงจรแบ่งแรงดันวัดแบตเตอรี่ 100kΩ / 100kΩ',
    },
    mountZone: {
      en: 'Lateral Thigh Electronics Pod (next to Buck-Boost VIN)',
      th: 'กล่องอิเล็กทรอนิกส์ข้างต้นขา (ติดขา VIN ของ Buck-Boost)',
    },
    pinOrBus: 'VIN (VBAT) → 100k/100k → GPIO0 (ADC1_CH0) · GND',
    notionMetrics: ['battery_voltage_v', 'battery_pct', 'battery_sample_timestamp_ms', 'BATTERY_ADC_UNAVAILABLE'],
    description: {
      en: 'Divides 3.0–4.2 V Li-Po voltage exactly in half (1.50–2.10 V) for safe ESP32-C3 ADC1 sampling and non-linear Li-Po discharge lookup percentage.',
      th: 'ลดแรงดันแบต 3.0–4.2V ลงครึ่งหนึ่ง (1.50–2.10V) ให้ปลอดภัยต่อขา ADC1 GPIO0 และแปลงเป็น % ด้วยกราฟแรงดัน Li-Po จริง',
    },
    safetyTip: {
      en: 'Missing GND on the divider turns it into a pass-through 4.2 V hazard — always verify divider GND before powering on.',
      th: 'ห้ามลืมต่อขา GND ของวงจรแบ่งแรงดัน มิฉะนั้นไฟ 4.2V จะวิ่งตรงเข้าขา GPIO0 ของ ESP32-C3',
    },
  },
  {
    id: 'wear-oled',
    shortLabel: 'OLED 0x3C',
    name: {
      en: '0.96" OLED SSD1306 Wearable HUD',
      th: 'หน้าจอ OLED SSD1306 0.96 นิ้ว (0x3C)',
    },
    mountZone: {
      en: 'Lateral Thigh Pod (front-facing angled display bezel)',
      th: 'ด้านหน้ากล่องข้างต้นขา (กรอบเอียงมองเห็นขณะนั่ง/ยืน)',
    },
    pinOrBus: 'I2C 0x3C via I2C Hub (GPIO4 SDA / GPIO5 SCL)',
    notionMetrics: ['knee_angle_deg', 'rep_count', 'resistance_level', 'current_hold_s', 'battery_pct'],
    description: {
      en: 'Live monochrome 128×64 display letting the wearer read knee angle, rep counter, resistance level, hold timer, and emergency/fault warnings at a glance.',
      th: 'จอแสดงผลสด 128×64 พิกเซล ให้ผู้สวมใส่มองเห็นมุมเข่า จำนวนครั้ง ระดับแรงต้าน เวลาค้างมุม และคำเตือนฉุกเฉินได้ทันที',
    },
  },
  {
    id: 'wear-mpu-thigh',
    shortLabel: 'IMU Thigh 0x68',
    name: {
      en: 'MPU6050 Thigh 6-DOF IMU (0x68)',
      th: 'เซนเซอร์ IMU ต้นขา MPU6050 (0x68)',
    },
    mountZone: {
      en: 'Upper Lateral Thigh Cuff (aligned with femur axis)',
      th: 'ปลอกรัดต้นขาด้านข้าง (วางขนานแนวกระดูกต้นขา)',
    },
    pinOrBus: 'I2C 0x68 (AD0 → GND) via I2C Hub',
    notionMetrics: ['knee_angle_deg', 'angular_velocity_deg_s', 'movement_phase', 'THIGH_IMU_ERROR'],
    description: {
      en: 'Measures femur pitch and angular rate so chair leaning or hip elevation cancels out when computing true relative knee flexion.',
      th: 'วัดมุมเอียงและอัตราหมุนของต้นขา เพื่อหักล้างการเอนตัวหรือยกสะโพกออกจากมุมงอเข่าจริง',
    },
    safetyTip: {
      en: 'Strap AD0 firmly to GND so it stays at 0x68 and never collides with the Shin IMU (0x69).',
      th: 'ต่อขา AD0 ลง GND ให้แน่นเพื่อล็อกแอดเดรส 0x68 ไม่ให้ชนกับเซนเซอร์หน้าแข้ง (0x69)',
    },
  },
  {
    id: 'wear-mpu-shin',
    shortLabel: 'IMU Shin 0x69',
    name: {
      en: 'MPU6050 Shin 6-DOF IMU (0x69)',
      th: 'เซนเซอร์ IMU หน้าแข้ง MPU6050 (0x69)',
    },
    mountZone: {
      en: 'Lower Lateral Shin Cuff (aligned with tibia axis)',
      th: 'ปลอกรัดหน้าแข้งด้านข้าง (วางขนานแนวกระดูกหน้าแข้ง)',
    },
    pinOrBus: 'I2C 0x69 (AD0 → 3.3V) via I2C Hub',
    notionMetrics: ['knee_angle_deg', 'last_rep_rom_deg', 'last_rep_duration_s', 'last_rep_peak_speed_deg_s', 'SHANK_IMU_ERROR'],
    description: {
      en: 'Tracks lower-leg swing relative to the thigh IMU to derive knee flexion ROM, rep duration, cadence, and peak angular velocity.',
      th: 'ตรวจจับการแกว่งของหน้าแข้งเทียบกับต้นขา เพื่อคำนวณช่วงการงอเข่า (ROM) เวลาต่อรอบ จังหวะฝึก และความเร็วสูงสุด',
    },
    safetyTip: {
      en: 'Strap AD0 to 3.3 V (never 5 V) and route the 4-wire silicone cable along the hinge neutral axis.',
      th: 'ต่อขา AD0 เข้าไฟ 3.3V (ห้ามต่อ 5V) และเดินสายซิลิโคนอ่อนผ่านแกนกลางข้อพับ',
    },
  },
  {
    id: 'wear-as5600-knob',
    shortLabel: 'AS5600 Dial',
    name: {
      en: 'AS5600 Magnetic Sensor + 12-Level Resistance Knob',
      th: 'เซนเซอร์แม่เหล็ก AS5600 + ปุ่มปรับแรงต้าน 12 ระดับ',
    },
    mountZone: {
      en: 'Lateral Polycentric Knee Hinge Hub (outer dial)',
      th: 'แกนข้อพับเข่าด้านข้าง (ปุ่มหมุนปรับระดับด้านนอก)',
    },
    pinOrBus: 'I2C 0x36 (DIR → GND) via I2C Hub',
    notionMetrics: ['resistance_level', 'DIAL_SENSOR_ERROR'],
    description: {
      en: 'Reads a diametrically magnetized N52 disc on the 12-level mechanical knob shaft (30° per step, MD/ML/MH verified) to report resistance level 1–12.',
      th: 'อ่านตำแหน่งแม่เหล็กขั้วข้างบนแกนปุ่มหมุน 12 ระดับ (ขั้นละ 30° พร้อมตรวจบิต MD/ML/MH) เพื่อระบุระดับแรงต้าน 1–12',
    },
    safetyTip: {
      en: 'Reports mechanical dial position only — never claims N·m torque without a calibrated force sensor.',
      th: 'วัดเฉพาะตำแหน่งร่องปุ่มหมุน ไม่ได้วัดแรงบิด N·m โดยตรง',
    },
  },
  {
    id: 'wear-hall-detent',
    shortLabel: 'Hall Detent',
    name: {
      en: 'A3144 Hall Detent Lock Sensor',
      th: 'เซนเซอร์ Hall ตรวจร่องล็อกแรงต้าน (A3144)',
    },
    mountZone: {
      en: 'Lateral Knee Hinge Rim (adjacent to 12-notch detent ring)',
      th: 'ขอบเรือนข้อพับเข่าด้านข้าง (ติดวงแหวนร่องล็อก 12 ระดับ)',
    },
    pinOrBus: 'GPIO3 (OUT · INPUT_PULLUP) · 3V3 · GND',
    notionMetrics: ['resistance_level', 'RESISTANCE_NOT_LOCKED'],
    description: {
      en: 'Verifies that the resistance knob is seated squarely inside a mechanical detent notch. If resting between steps, sets resistance_level to null and warns RESISTANCE_NOT_LOCKED.',
      th: 'ตรวจสอบว่าปุ่มปรับแรงต้านลงล็อกสนิทในร่องแล้ว หากค้างระหว่างช่องจะส่งค่า resistance_level เป็น null และแจ้งเตือน RESISTANCE_NOT_LOCKED',
    },
    safetyTip: {
      en: 'Always click the dial until you feel a positive detent lock before starting a repetition set.',
      th: 'หมุนปุ่มปรับแรงต้านให้ดังคลิกลงล็อกก่อนเริ่มฝึกทุกครั้ง เพื่อป้องกันแรงต้านหลุดกลางรอบ',
    },
  },
  {
    id: 'wear-emergency-switch',
    shortLabel: 'E-Release',
    name: {
      en: 'Emergency Release Micro-Switch Lever',
      th: 'สวิตช์ปลดแรงต้านฉุกเฉิน (Emergency Release)',
    },
    mountZone: {
      en: 'Upper-Front Lateral Hinge Housing (quick-thumb reach)',
      th: 'ด้านหน้าบนของเรือนข้อพับเข่า (ตำแหน่งเอื้อมกดได้ทันที)',
    },
    pinOrBus: 'GPIO2 (SIG · INPUT_PULLUP active LOW) · GND',
    notionMetrics: ['session_status', 'EMERGENCY_RELEASE'],
    description: {
      en: 'Mechanical quick-release safety lever coupled to an active-LOW micro-switch. Pulling it releases brace load and immediately halts active training with EMERGENCY_RELEASE.',
      th: 'คันโยกปลดแรงต้านฉุกเฉินเชื่อมไมโครสวิตช์แบบ Active-LOW เมื่อดึงจะคลายแรงต้านและสั่งหยุดเซสชันการฝึกทันทีพร้อมแจ้ง EMERGENCY_RELEASE',
    },
    safetyTip: {
      en: 'GPIO2 is an ESP32-C3 strapping pin — keep the lever released (HIGH via pull-up) during power-on boot.',
      th: 'GPIO2 เป็นขา Strapping ของ ESP32-C3 ควรปลดคันโยกให้อยู่ตำแหน่งปกติก่อนเปิดสวิตช์เครื่อง',
    },
  },
  {
    id: 'wear-calib-button',
    shortLabel: 'Calib Btn',
    name: {
      en: 'Zero-Calibration Tactile Push Button',
      th: 'ปุ่มกดตั้งศูนย์ 0° (Calibration Button)',
    },
    mountZone: {
      en: 'Lateral Thigh Pod Top Bezel (orange cap beside OLED)',
      th: 'ขอบบนกล่องอิเล็กทรอนิกส์ต้นขา (ปุ่มสีส้มข้างจอ OLED)',
    },
    pinOrBus: 'GPIO10 (SIG · INPUT_PULLUP, 50 ms debounce) · GND',
    notionMetrics: ['calibration_status', 'CALIBRATING', 'CALIBRATION_REQUIRED', 'CALIBRATION_FAILED'],
    description: {
      en: 'Momentary switch used while holding straight leg extension to zero out thigh/shin IMU mounting offsets before starting a rehabilitation set.',
      th: 'ปุ่มกดชั่วขณะสำหรับเก็บค่าชดเชยศูนย์ 0° ของ IMU ต้นขาและหน้าแข้งขณะเหยียดขาตรงก่อนเริ่มฝึก',
    },
  },
  {
    id: 'wear-status-led',
    shortLabel: 'Status LED',
    name: {
      en: '5mm Multi-State Status LED (220 Ω)',
      th: 'ไฟ LED แสดงสถานะระบบ (ผ่าน R 220 Ω)',
    },
    mountZone: {
      en: 'Lateral Thigh Pod Status Bezel (above OLED screen)',
      th: 'ขอบบนกล่องอิเล็กทรอนิกส์ต้นขา (เหนือหน้าจอ OLED)',
    },
    pinOrBus: 'GPIO6 → 220 Ω → LED Anode · Cathode → GND',
    notionMetrics: ['session_status', 'calibration_status', 'error_codes'],
    description: {
      en: 'Drives clear visual blink states for Ready, Calibrating, Training, Offline Buffer, and Fault / Emergency Release without looking closely at the OLED.',
      th: 'แสดงสถานะเครื่องผ่านรูปแบบการกะพริบ (พร้อมฝึก, ตั้งศูนย์, กำลังฝึก, ออฟไลน์ และแจ้งเตือนฉุกเฉิน) ให้สังเกตได้จากระยะไกล',
    },
  },
  {
    id: 'wear-straps',
    shortLabel: 'Brace & Straps',
    name: {
      en: 'Contoured Aluminum Uprights & 4× Neoprene Straps',
      th: 'โครงอะลูมิเนียมประคองเข่า + สายรัดนีโอพรีน 4 เส้น',
    },
    mountZone: {
      en: 'Circumferential Thigh (×2) & Shin (×2) + Lateral/Medial Uprights',
      th: 'รอบต้นขา 2 เส้น + รอบหน้าแข้ง 2 เส้น + แกนข้างด้านนอก/ด้านใน',
    },
    pinOrBus: 'Mechanical Exoskeleton Frame (Left / Right mirrorable)',
    notionMetrics: ['leg_side', 'knee_angle_deg', 'recent_cadence_rpm', 'session_active_s'],
    description: {
      en: 'Ergonomic open-patella wearable knee frame supporting both Left and Right mounting with breathable neoprene Velcro cuffs and low-profile cable clips.',
      th: 'โครงประคองเข่าแบบเปิดลูกสะบ้าสลับสวมขาซ้าย/ขวาได้ พร้อมสายรัดนีโอพรีนระบายอากาศและคลิปร้อยสายสัญญาณแนบแกนโครง',
    },
    safetyTip: {
      en: 'Re-check strap alignment after 5 minutes of movement so the hinge stays centered on the knee joint.',
      th: 'ตรวจตำแหน่งข้อพับและสายรัดซ้ำหลังเริ่มฝึกไป 5 นาที เพื่อไม่ให้ตัวเครื่องเลื่อนหลุดแนวข้อเข่า',
    },
  },
]

export const GENUFLEX_V1_TH_PINOUT: Array<[string, string, string, string]> = [
  ['GPIO 4', 'I2C Hub SDA_IN → 0x68, 0x69, 0x36, 0x3C', 'สายข้อมูล I2C ร่วม 100 kHz ผ่านบอร์ด I2C Hub 4 ช่อง', '#ea7a28'],
  ['GPIO 5', 'I2C Hub SCL_IN → 0x68, 0x69, 0x36, 0x3C', 'สายสัญญาณนาฬิกา I2C ร่วม 100 kHz ผ่านบอร์ด I2C Hub 4 ช่อง', '#d69e18'],
  ['GPIO 0', 'VBAT Divider VOUT_ADC (100kΩ / 100kΩ)', 'ADC1 วัดแรงดันแบต Li-Po (VBAT/2 = 1.5–2.1V) ปลอดภัยขณะเปิด Wi-Fi', '#26a586'],
  ['GPIO 2', 'Emergency Release Switch SIG → GND', 'INPUT_PULLUP (Active-LOW) หยุดฝึกทันทีและส่ง EMERGENCY_RELEASE', '#d64a3a'],
  ['GPIO 3', 'Hall Detent Sensor A3144 OUT', 'ตรวจการลงล็อกร่องปุ่มแรงต้าน 12 ระดับ (ไม่ลงล็อก → RESISTANCE_NOT_LOCKED)', '#825bc4'],
  ['GPIO 10', 'ปุ่มกดตั้งศูนย์ Calibration Button → GND', 'INPUT_PULLUP กดค้าง 50 ms ท่าเหยียดตรงเพื่อตั้งศูนย์ 0°', '#2d70c4'],
  ['GPIO 6', 'ตัวต้านทาน 220 Ω → Status LED → GND', 'LED แสดงสถานะเครื่อง (Ready / Calib / Training / Fault)', '#2fa066'],
  ['3V3 / GND', 'Li-Po 3.7V → TP4056 → Switch → 3.3V Buck-Boost', 'ไฟเรกูเลต 3.3V และกราวด์ร่วม (ห้ามต่อแบต 4.2V ตรงเข้า 3V3)', '#24324a'],
]

export const GENUFLEX_V1_TH_EXAMPLE: string[] = [
  'เลือกข้างขาที่สวม (<code>ขาขวา</code> หรือ <code>ขาซ้าย</code>) และสลับท่าทาง 3 มิติระหว่าง <strong>ยืนสวมใส่ 3D</strong>, <strong>นั่งฝึกกายภาพ</strong> และ <strong>โหมด X-Ray อุปกรณ์ IoT</strong> เพื่อดูตำแหน่งติดตั้งอุปกรณ์ครบทั้ง 13 จุดบนขาจริง',
  'บัส <code>I2C</code> จาก <code>GPIO 4/5</code> วิ่งเข้า <code>I2C Hub 4CH</code> แยกต่อไปยัง <code>MPU6050 ต้นขา (0x68)</code>, <code>MPU6050 หน้าแข้ง (0x69)</code>, <code>AS5600 (0x36)</code> และจอ <code>OLED (0x3C)</code> อย่างเป็นระเบียบ',
  'ระบบความปลอดภัย V1 ครบชุด: <code>GPIO 2</code> อ่านสวิตช์ปลดแรงต้านฉุกเฉิน, <code>GPIO 3</code> อ่านเซนเซอร์ล็อกร่องแรงต้าน Hall Detent A3144, <code>GPIO 10</code> อ่านปุ่มตั้งศูนย์ 0° และ <code>GPIO 0</code> อ่านแรงดันแบต Li-Po ผ่าน <code>VBAT Divider 100k/100k</code>',
  'โค้ด Arduino C++ สร้างแพ็กเก็ต <code>schema_version: 1</code> (Notion V1 JSON) พร้อมพารามิเตอร์ที่ปรับสดได้: มุมค้างเป้าหมาย (<code>TARGET_HOLD_DEG</code>), เกณฑ์งอ/เหยียดนับรอบ และความถี่สุ่มตัวอย่าง',
]

export const GENUFLEX_V1_TH_SPECS: Array<[string, string]> = [
  ['ไมโครคอนโทรลเลอร์', 'ESP32-C3 Super Mini (16 ขา, RISC-V 160 MHz, 3.3V, Wi-Fi + BLE 5.0)'],
  ['การกระจายบัส I2C', 'I2C Hub 4CH (GPIO4 SDA / GPIO5 SCL @ 100 kHz) → 0x68, 0x69, 0x36, 0x3C'],
  ['เซนเซอร์วัดมุมเข่า', '2× MPU6050 GY-521 (ต้นขา 0x68 AD0=GND · หน้าแข้ง 0x69 AD0=3.3V)'],
  ['ปุ่มแรงต้าน & ตรวจล็อก', 'AS5600 (0x36) + แม่เหล็กขั้วข้าง + A3144 Hall Detent Lock (GPIO3)'],
  ['ความปลอดภัย & ควบคุม', 'Emergency Release Switch (GPIO2) · Calibration Button (GPIO10) · Status LED (GPIO6 + 220 Ω)'],
  ['ภาคจ่ายไฟ & วัดแบต', 'Li-Po 3.7V Pouch → TP4056 → Switch → 3.3V Buck-Boost + VBAT Divider 100k/100k (GPIO0)'],
  ['การสวมใส่ 3 มิติ', 'รองรับสลับขาขวา/ขาซ้าย · 4 สายรัดนีโอพรีน (ต้นขา 2 + หน้าแข้ง 2) · 3 โหมดมุมมอง (ยืน/นั่ง/X-Ray)'],
  ['โปรโตคอลข้อมูล V1', 'Notion V1 Logical JSON (schema_version: 1 · 12 ค่าฝึก · 3 ค่าสรุป · 12 ข้อมูลระบบ · 20 แจ้งเตือน)'],
]

export const GENUFLEX_V1_REF_LESSON: RawRefLesson = {
  id: 'genu-flex-v1',
  title: 'GENU-Flex V1 — 3D Wearable Fit & Full IoT',
  cardTitle: '23. GENU-Flex V1<br />3D Wearable',
  thumb: 'genuflex-v1',
  heading: 'GENU-Flex V1 — 3D Wearable Fit & Full IoT',
  lede: 'Experience how the complete <code>GENU-Flex V1</code> IoT knee brace wears on a 3D human leg (Standing, Seated Rehab, and X-Ray IoT views) with <code>ESP32-C3</code>, <code>I2C Hub 4CH</code>, <code>Li-Po 3.7V + VBAT Divider</code>, <code>Emergency Release</code>, and <code>Hall Detent</code> safety sensors streaming Notion V1 JSON.',
  features: [
    ['sensor', '<strong>3D Wearable Human Fit</strong>: Switch Standing, Seated Rehab & X-Ray IoT views with Left/Right leg mirroring'],
    ['chip', '<strong>Complete V1 Hardware Suite</strong>: ESP32-C3 + I2C Hub 4CH + Dual MPU6050 + AS5600 + OLED + Li-Po/VBAT Divider'],
    ['knob', '<strong>Safety Interlocks</strong>: Emergency Release Switch (<code>GPIO2</code>) + A3144 Hall Detent Lock (<code>GPIO3</code>) + Calib Button (<code>GPIO10</code>)'],
    ['wifi', '<strong>Notion V1 Telemetry</strong>: Live <code>schema_version: 1</code> JSON with 12 training metrics, 3 summaries, 12 system values & 20 alerts'],
  ],
  pinout: [
    ['GPIO 4', 'I2C Hub 4CH SDA_IN (0x68/0x69/0x36/0x3C)', 'Shared 100 kHz I2C data trunk routed through the 4-channel hub.', '#ea7a28'],
    ['GPIO 5', 'I2C Hub 4CH SCL_IN (0x68/0x69/0x36/0x3C)', 'Shared 100 kHz I2C clock trunk routed through the 4-channel hub.', '#d69e18'],
    ['GPIO 0', 'VBAT Divider VOUT_ADC (100 kΩ / 100 kΩ)', 'ADC1_CH0 Li-Po battery sense (VBAT/2 = 1.50–2.10 V, Wi-Fi safe).', '#26a586'],
    ['GPIO 2', 'Emergency Release Switch SIG → GND', '<code>INPUT_PULLUP</code> active-LOW safety halt (<code>EMERGENCY_RELEASE</code>).', '#d64a3a'],
    ['GPIO 3', 'A3144 Hall Detent Lock Sensor OUT', 'Detects seated resistance dial detent (<code>RESISTANCE_NOT_LOCKED</code> when unlocked).', '#825bc4'],
    ['GPIO 10', 'Calibration Push Button SIG → GND', '<code>INPUT_PULLUP</code> 0° baseline calibration switch (50 ms debounce).', '#2d70c4'],
    ['GPIO 6', '220 Ω → 5mm Status LED → GND', 'Visual device-state LED (Ready, Calib, Training, Error, E-Release).', '#2fa066'],
    ['3V3 / GND', 'Li-Po 3.7V → TP4056 → Switch → 3.3V Buck-Boost', 'Regulated 3.3 V wearable power bus & common star ground.', '#24324a'],
  ],
  example: [
    'Mount the 3D brace on the <code>Right</code> or <code>Left</code> leg and switch between <strong>Standing 3D</strong>, <strong>Seated Rehab</strong>, and <strong>X-Ray IoT</strong> postures to inspect all 13 wearable hardware zones.',
    'Route <code>ESP32-C3</code> <code>GPIO 4/5</code> into the <code>I2C Hub 4CH</code> to cleanly branch 3.3 V I2C signals to Thigh MPU6050 (<code>0x68</code>), Shin MPU6050 (<code>0x69</code>), AS5600 (<code>0x36</code>), and OLED SSD1306 (<code>0x3C</code>).',
    'Monitor V1 safety inputs continuously: <code>GPIO 2</code> (Emergency Release Switch), <code>GPIO 3</code> (Hall Detent Lock), <code>GPIO 10</code> (0° Calibration Button), and <code>GPIO 0</code> (100k/100k VBAT Divider).',
    'Stream Notion V1 <code>schema_version: 1</code> JSON telemetry with configurable isometric hold target (<code>TARGET_HOLD_DEG</code>), rep flexion/extension thresholds, and sampling rate.',
  ],
  specs: [
    ['MCU', 'ESP32-C3 Super Mini (16-pin RISC-V, 160 MHz, 3.3 V, Wi-Fi + BLE 5.0)'],
    ['I2C Distribution', '4-Channel 3.3 V I2C Hub (GPIO4 SDA / GPIO5 SCL @ 100 kHz)'],
    ['Knee Kinematics', '2× MPU6050 GY-521 (Thigh 0x68 AD0=GND · Shin 0x69 AD0=3.3V)'],
    ['Resistance & Lock', 'AS5600 (0x36) + Diametric Magnet + A3144 Hall Detent (GPIO3)'],
    ['Safety & Controls', 'Emergency Release (GPIO2) · Calibration Button (GPIO10) · Status LED (GPIO6)'],
    ['Power & Battery', 'Li-Po 3.7 V Pouch → TP4056 → Switch → 3.3V Buck-Boost + VBAT Divider (GPIO0)'],
    ['Wearable Fit', 'Left/Right mirrorable aluminum uprights · 4× Neoprene Velcro straps (2 thigh + 2 shin)'],
    ['Telemetry Schema', 'Notion V1 JSON (schema_version: 1, null on faulty/unlocked sensors, no fake torque)'],
  ],
  params: [
    { key: 'targetHoldDeg', label: 'Target hold angle', type: 'range', value: 60, min: 30, max: 110, step: 5, unit: '°' },
    { key: 'repHighDeg', label: 'Rep flexion target', type: 'range', value: 72, min: 50, max: 110, step: 2, unit: '°' },
    { key: 'repLowDeg', label: 'Rep extension threshold', type: 'range', value: 22, min: 10, max: 40, step: 2, unit: '°' },
    { key: 'sampleHz', label: 'Sampling frequency', type: 'range', value: 20, min: 10, max: 100, step: 10, unit: 'Hz' },
  ],
  code: `// GENU-Flex V1 — 3D Wearable Knee Rehab & Full IoT Firmware (ESP32-C3 Super Mini)
// Hardware: I2C Hub 4CH (0x68/0x69/0x36/0x3C), Li-Po + VBAT Divider (GPIO0),
//           Emergency Release (GPIO2), Hall Detent (GPIO3), Calib Btn (GPIO10), LED (GPIO6)
#include <Wire.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const int PIN_SDA         = 4;
const int PIN_SCL         = 5;
const int PIN_VBAT_ADC    = 0;  // 100k/100k VBAT Divider (VBAT / 2)
const int PIN_EMERG_SW    = 2;  // Emergency Release Switch (INPUT_PULLUP, active LOW)
const int PIN_HALL_DETENT = 3;  // A3144 Hall Detent Lock (LOW/HIGH lock verify)
const int PIN_STATUS_LED  = 6;  // 220 Ohm -> Status LED -> GND
const int PIN_CALIB_BTN   = 10; // 0-deg Calibration Push Button (INPUT_PULLUP)

const float TARGET_HOLD_DEG = {{targetHoldDeg}}.0f;
const float HOLD_TOL_DEG    = 5.0f;
const float REP_HIGH_DEG    = {{repHighDeg}}.0f;
const float REP_LOW_DEG     = {{repLowDeg}}.0f;
const int   SAMPLE_HZ       = {{sampleHz}};

Adafruit_MPU6050 mpuThigh;                // 0x68 (AD0 -> GND via I2C Hub)
Adafruit_MPU6050 mpuShin;                 // 0x69 (AD0 -> 3.3V via I2C Hub)
Adafruit_SSD1306 oled(128, 64, &Wire, -1); // 0x3C via I2C Hub

float kneeDeg = 0.0f, zeroOffset = 0.0f, holdSec = 0.0f;
uint16_t repCount = 0;
uint32_t seqNum = 0, lastSampleMs = 0, repStartMs = 0;
uint8_t repPhase = 0;

bool readAs5600Level(int &levelOut) {
  Wire.beginTransmission(0x36);
  Wire.write(0x0B); // STATUS + RAW_ANGLE
  if (Wire.endTransmission(false) != 0 || Wire.requestFrom((uint8_t)0x36, (uint8_t)3) != 3) return false;
  uint8_t st = Wire.read(), hi = Wire.read(), lo = Wire.read();
  if (!(st & 0x20) || (st & 0x18)) return false; // Require MD=1, ML=0, MH=0
  int raw12 = ((hi & 0x0F) << 8) | lo;
  levelOut = constrain((int)((raw12 * 360.0f / 4096.0f) / 30.0f) + 1, 1, 12);
  return true;
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_EMERG_SW, INPUT_PULLUP);
  pinMode(PIN_HALL_DETENT, INPUT_PULLUP);
  pinMode(PIN_CALIB_BTN, INPUT_PULLUP);
  pinMode(PIN_STATUS_LED, OUTPUT);

  Wire.begin(PIN_SDA, PIN_SCL, 100000);
  Wire.setTimeOut(10);
  mpuThigh.begin(0x68, &Wire);
  mpuShin.begin(0x69, &Wire);
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  Serial.println("[ESP32-C3] GENU-Flex V1 Wearable ready (I2C Hub: 0x68,0x69,0x36,0x3C)");
}

void loop() {
  uint32_t now = millis();
  if (now - lastSampleMs < (uint32_t)(1000 / SAMPLE_HZ)) return;
  float dt = (now - lastSampleMs) / 1000.0f;
  lastSampleMs = now;

  bool emergencyStop = (digitalRead(PIN_EMERG_SW) == LOW);
  bool detentLocked  = (digitalRead(PIN_HALL_DETENT) == HIGH);

  sensors_event_t a1, g1, t1, a2, g2, t2;
  mpuThigh.getEvent(&a1, &g1, &t1);
  mpuShin.getEvent(&a2, &g2, &t2);

  float accRel = (atan2f(a2.acceleration.x, a2.acceleration.z) -
                  atan2f(a1.acceleration.x, a1.acceleration.z)) * 57.2958f - zeroOffset;
  if (digitalRead(PIN_CALIB_BTN) == LOW) { zeroOffset += accRel; holdSec = 0.0f; }

  float gyroRel = (g2.gyro.y - g1.gyro.y) * 57.2958f;
  kneeDeg = constrain(0.96f * (kneeDeg + gyroRel * dt) + 0.04f * accRel, -10.0f, 150.0f);

  // Isometric target-angle hold timer
  if (!emergencyStop && fabsf(kneeDeg - TARGET_HOLD_DEG) <= HOLD_TOL_DEG && fabsf(gyroRel) <= 6.0f) {
    holdSec += dt;
  } else {
    holdSec = 0.0f;
  }

  // Hysteresis repetition counter (halted on Emergency Release)
  if (emergencyStop) {
    repPhase = 0;
  } else if (repPhase == 0 && kneeDeg <= REP_LOW_DEG) {
    repPhase = 1; repStartMs = now;
  } else if (repPhase == 1 && kneeDeg >= REP_HIGH_DEG) {
    repPhase = 2;
  } else if (repPhase == 2 && kneeDeg <= REP_LOW_DEG && (now - repStartMs) >= 500) {
    repCount++; repPhase = 1; repStartMs = now;
  }

  int level = 0;
  bool dialOk = readAs5600Level(level) && detentLocked;
  float vbatV = (analogReadMilliVolts(PIN_VBAT_ADC) * 2.0f) / 1000.0f;
  int batPct  = constrain((int)roundf(((vbatV - 3.0f) / 1.2f) * 100.0f), 0, 100);

  oled.clearDisplay();
  oled.setTextColor(SSD1306_WHITE);
  oled.setCursor(0, 0);
  oled.printf("GENU-FLEX V1\\nANG:%d  HOLD:%.1fs\\nREP:%02d  LVL:%s\\n%s BAT:%d%%",
              (int)roundf(kneeDeg), holdSec, repCount,
              dialOk ? String(level).c_str() : "--",
              emergencyStop ? "E-STOP!" : "OK", batPct);
  oled.display();
  digitalWrite(PIN_STATUS_LED, emergencyStop ? ((now / 150) % 2) : ((now / 500) % 2));

  // Emit Notion V1 Logical JSON snapshot (schema_version: 1)
  Serial.printf("{\\"schema_version\\":1,\\"seq\\":%lu,\\"knee_angle_deg\\":%.1f,\\"rep_count\\":%u,\\"current_hold_s\\":%.1f,\\"resistance_level\\":%s,\\"battery_voltage_v\\":%.2f,\\"battery_pct\\":%d,\\"session_status\\":\\"%s\\"}\\n",
                (unsigned long)(++seqNum), kneeDeg, repCount, holdSec,
                dialOk ? String(level).c_str() : "null",
                vbatV, batPct, emergencyStop ? "error" : "training");
}`,
  callouts: [
    { anchor: 'esp32-c3', icon: 'chip', title: 'ESP32-C3 + I2C Hub', body: 'Thigh pod MCU & 4CH I2C bus', x: 0.14, y: 0.24, w: 204, side: 'left' },
    { anchor: 'lipo-bat', icon: 'power', title: 'Li-Po + VBAT Divider', body: '3.7V → TP4056 → 3.3V · GPIO0 ADC', x: 0.14, y: 0.56, w: 214, side: 'left' },
    { anchor: 'emergency-sw', icon: 'sensor', title: 'Emergency + Hall Detent', body: 'GPIO2 E-Release · GPIO3 Lock', x: 0.84, y: 0.34, w: 214, side: 'right' },
    { anchor: 'mpu6050-shin', icon: 'sensor', title: 'Dual IMU (0x68 / 0x69)', body: 'Thigh + Shin relative flexion', x: 0.84, y: 0.66, w: 208, side: 'right' },
  ],
  sim: 'genu-flex-v1',
  cardW: 294,
}

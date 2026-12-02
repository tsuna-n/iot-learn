/**
 * GENU-Flex — Complete Educational Curriculum, Hardware Specifications & Arduino C++ Firmware
 *
 * Aligns verified upstream specifications from https://github.com/tsuna-n/GENU-Flex
 * (ESP32-C3, SDA=GPIO4, SCL=GPIO5, AS5600 0x36 reg 0x0B MD/ML/MH validation, 12-bit wraparound,
 * rep counter timing, Wi-Fi HTTPS JSON schema + legacy 18-byte BLE v1 frame) with the full
 * 15-stage interactive dual-MPU6050 + AS5600 + OLED SSD1306 educational workbench.
 */

import type { RawRefLesson } from './referenceLessonsData.js'
import type { GenuFlexViewMode } from '../engine/genuFlexSim.ts'

export interface GenuLocalizedText {
  en: string
  th: string
}

export function pickGenuLang(text: GenuLocalizedText, lang: string): string {
  return lang === 'th' ? text.th : text.en
}

export interface GenuFlexStage {
  id: string
  number: number
  title: GenuLocalizedText
  recommendedView: GenuFlexViewMode
  focusComponentIds: string[]
  demoCaption: GenuLocalizedText
  objectives: GenuLocalizedText[]
  components: GenuLocalizedText[]
  wiringExplanation: GenuLocalizedText
  pinoutSummary: string[]
  algorithmExplanation: GenuLocalizedText
  commonMistakes: GenuLocalizedText[]
  practicalExercise: GenuLocalizedText
  arduinoCode: string
}

export const GENUFLEX_META = {
  id: 'genu-flex',
  title: {
    en: 'GENU-Flex — Smart Knee Rehabilitation',
    th: 'GENU-Flex — อุปกรณ์ฟื้นฟูข้อเข่าอัจฉริยะ',
  },
  cardTitle: {
    en: '22. GENU-Flex<br />Knee Rehab',
    th: '22. GENU-Flex<br />ฟื้นฟูข้อเข่า',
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
    en: 'Build a smart knee rehabilitation device using ESP32-C3, dual IMU sensors, magnetic rotary position sensing and real-time telemetry.',
    th: 'สร้างอุปกรณ์ฟื้นฟูข้อเข่าอัจฉริยะด้วย ESP32-C3 เซนเซอร์ IMU คู่ ตัววัดตำแหน่งแม่เหล็ก AS5600 จอ OLED และระบบส่งข้อมูลเรียลไทม์',
  },
  enclosureNote: {
    en: 'Enclosure internal dimensions (155 × 38 × 42 mm) are proposed educational dimensions — upstream tsuna-n/GENU-Flex has not yet frozen final mechanical CAD.',
    th: 'ขนาดภายในกล่อง 155 × 38 × 42 มม. เป็นขนาดอ้างอิงเพื่อการศึกษา เนื่องจากคลังต้นฉบับ tsuna-n/GENU-Flex ยังไม่ได้กำหนดแบบ CAD สุดท้าย',
  },
  clinicalDisclaimer: {
    en: 'Educational simulator — not a clinically validated medical rehabilitation device. Dual MPU6050 + AS5600 measures joint angle kinematics and rotary dial position only; it does not measure quadriceps/hamstring EMG activation, muscle force, joint torque (torqueNm: null), or calories.',
    th: 'สื่อจำลองเพื่อการศึกษา — ไม่ใช่อุปกรณ์กายภาพบำบัดที่ผ่านการรับรองทางคลินิก ชุด MPU6050 คู่ + AS5600 วัดมุมเข่าและตำแหน่งปุ่มหมุนเท่านั้น ไม่ได้วัดคลื่นกล้ามเนื้อ (EMG) แรงกล้ามเนื้อ แรงบิด (torqueNm: null) หรือแคลอรี',
  },
  simulatorNotice: {
    en: 'Behavioral browser simulation (not real Xtensa/RISC-V compilation). Simulated telemetry uses simulated: true and is never sent to any production database.',
    th: 'การจำลองพฤติกรรมในเบราว์เซอร์ (ไม่ได้คอมไพล์เฟิร์มแวร์จริงลงชิป) ข้อมูลจำลองระบุ simulated: true และไม่ส่งเข้าฐานข้อมูลจริง',
  },
} as const

export const GENUFLEX_STAGES: GenuFlexStage[] = [
  {
    id: 'stage-1-intro',
    number: 1,
    title: {
      en: '1. Introduction to GENU-Flex',
      th: '1. แนะนำระบบ GENU-Flex',
    },
    recommendedView: 'assembled',
    focusComponentIds: ['knee-mechanism', 'enclosure-shell', 'human-leg'],
    demoCaption: {
      en: 'Inspect the complete knee brace mounted on the articulated thigh, knee joint, and lower leg with thigh/shin IMUs, 12-level resistance knob, and live OLED enclosure.',
      th: 'สำรวจโครงสร้างเครื่องฟื้นฟูข้อเข่าแบบประกอบสมบูรณ์บนขาจำลอง พร้อมสายรัดต้นขา/หน้าแข้ง ปุ่มปรับแรงต้าน 12 ระดับ และกล่องอิเล็กทรอนิกส์พร้อมจอ OLED',
    },
    objectives: [
      {
        en: 'Understand the electromechanical architecture of GENU-Flex and how sensors map to anatomical motion.',
        th: 'เข้าใจสถาปัตยกรรมเชิงกลและอิเล็กทรอนิกส์ของ GENU-Flex และการวัดการเคลื่อนไหวของข้อเข่า',
      },
      {
        en: 'Distinguish verified upstream GENU-Flex firmware contracts from educational dual-IMU additions.',
        th: 'แยกแยะสเปกที่ยืนยันในโค้ดต้นฉบับ GENU-Flex ออกจากส่วนขยายชุด dual-IMU เพื่อการศึกษา',
      },
      {
        en: 'Recognize what dual IMUs + AS5600 can measure (angles, velocity, dial level) vs cannot measure (torque, EMG, calories).',
        th: 'เข้าใจขอบเขตที่เซนเซอร์วัดได้ (มุม, ความเร็วเชิงมุม, ระดับปุ่มหมุน) และสิ่งที่วัดไม่ได้ (แรงบิด, EMG, แคลอรี)',
      },
    ],
    components: [
      { en: 'ESP32-C3 Super Mini (16-pin RISC-V)', th: 'ESP32-C3 Super Mini (16 ขา)' },
      { en: '2× MPU6050 GY-521 (Thigh + Shin)', th: 'MPU6050 GY-521 2 ตัว (ต้นขา + หน้าแข้ง)' },
      { en: 'AS5600 + Diametric Magnet + 12-Level Knob', th: 'AS5600 + แม่เหล็กขั้วข้าง + ปุ่มหมุน 12 ระดับ' },
      { en: 'OLED SSD1306 0.96" + 18650 Power Chain', th: 'จอ OLED SSD1306 0.96" + ชุดจ่ายไฟ 18650' },
    ],
    wiringExplanation: {
      en: 'All four digital peripherals share one 3.3 V I2C bus (GPIO4 SDA, GPIO5 SCL) while GPIO3 reads the calibration switch, GPIO6 drives the status LED, and GPIO0 optionally monitors battery voltage through a 100 kΩ / 100 kΩ divider.',
      th: 'อุปกรณ์ดิจิทัลทั้ง 4 ตัวใช้บัส I2C 3.3V ร่วมกัน (GPIO4 SDA, GPIO5 SCL) โดย GPIO3 อ่านปุ่มสอบเทียบ GPIO6 ขับ LED สถานะ และ GPIO0 อ่านแรงดันแบตเตอรี่ผ่านวงจรแบ่งแรงดัน 100 kΩ / 100 kΩ',
    },
    pinoutSummary: [
      'GPIO4 → I2C SDA (0x68, 0x69, 0x36, 0x3C)',
      'GPIO5 → I2C SCL (100 kHz)',
      'GPIO3 → Calibration Button (INPUT_PULLUP)',
      'GPIO6 → 220 Ω → Status LED → GND',
      'GPIO0 → Battery Divider (100k/100k)',
    ],
    algorithmExplanation: {
      en: 'GENU-Flex separates sensing into two independent pipelines: (1) Thigh & Shin IMUs feed a complementary filter to compute relative knee flexion angle, velocity, and repetitions; (2) AS5600 reads the 12-bit magnetic shaft angle to identify mechanical resistance Levels 1–12 without fabricating torque.',
      th: 'ระบบแบ่งการประมวลผลเป็น 2 สายงานชัดเจน: (1) IMU ต้นขาและหน้าแข้งผ่าน Complementary Filter เพื่อคำนวณมุมงอเข่าสัมพัทธ์ ความเร็ว และจำนวนครั้ง (2) AS5600 อ่านค่ามุมแม่เหล็ก 12 บิตเพื่อระบุระดับปุ่มปรับแรงต้าน 1–12 โดยไม่เดาค่าแรงบิด',
    },
    commonMistakes: [
      {
        en: 'Assuming the AS5600 rotary knob position directly measures muscle torque or calories without a calibrated load cell.',
        th: 'เข้าใจผิดว่าค่า AS5600 จากปุ่มปรับแรงต้านสามารถคำนวณแรงบิดกล้ามเนื้อหรือแคลอรีได้โดยไม่มีโหลดเซลล์',
      },
      {
        en: 'Treating an educational knee-angle prototype as a clinically validated medical device.',
        th: 'นำต้นแบบเพื่อการศึกษาไปใช้วินิจฉัยหรือบำบัดทางการแพทย์โดยไม่ได้ผ่านการรับรองทางคลินิก',
      },
    ],
    practicalExercise: {
      en: 'Switch through all 6 3D views (Assembled, Exploded, Wiring, Mechanical, Sensors, Interactive) and drag the Knee Angle slider from 10° to 100° to see the articulated leg and 3D OLED update together.',
      th: 'ลองสลับมุมมอง 3 มิติครบทั้ง 6 โหมด และเลื่อนแถบมุมข้อเข่าจาก 10° ถึง 100° เพื่อดูขาจำลองและหน้าจอ OLED 3 มิติตอบสนองพร้อมกัน',
    },
    arduinoCode: `// Stage 1: GENU-Flex Hardware Architecture & Pin Map (ESP32-C3 Super Mini)
#include <Arduino.h>
#include <Wire.h>

constexpr int PIN_I2C_SDA   = 4;  // Matches tsuna-n/GENU-Flex GENU_I2C_SDA
constexpr int PIN_I2C_SCL   = 5;  // Matches tsuna-n/GENU-Flex GENU_I2C_SCL
constexpr int PIN_CALIB_BTN = 3;  // Active-LOW momentary button (INPUT_PULLUP)
constexpr int PIN_STATUS_LED= 6;  // Status LED via 220 Ohm -> GND
constexpr int PIN_VBAT_ADC  = 0;  // Optional 100k/100k battery divider

constexpr uint8_t ADDR_MPU_THIGH = 0x68; // AD0 -> GND
constexpr uint8_t ADDR_MPU_SHIN  = 0x69; // AD0 -> 3.3V
constexpr uint8_t ADDR_AS5600    = 0x36; // Magnetic rotary dial sensor
constexpr uint8_t ADDR_OLED      = 0x3C; // SSD1306 128x64 OLED

void setup() {
  Serial.begin(115200);
  pinMode(PIN_CALIB_BTN, INPUT_PULLUP);
  pinMode(PIN_STATUS_LED, OUTPUT);
  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL, 100000);
  Wire.setTimeOut(10);
  Serial.println("GENU-Flex ESP32-C3 educational workbench ready.");
}

void loop() {
  digitalWrite(PIN_STATUS_LED, (millis() / 500) % 2);
  delay(50);
}`,
  },
  {
    id: 'stage-2-esp32c3-i2c',
    number: 2,
    title: {
      en: '2. ESP32-C3 and I2C Communication',
      th: '2. ESP32-C3 และการสื่อสารบัส I2C',
    },
    recommendedView: 'wiring',
    focusComponentIds: ['esp32-c3', 'mpu6050-thigh', 'mpu6050-shin', 'as5600', 'oled-ssd1306'],
    demoCaption: {
      en: 'Flat electronics workbench showing ESP32-C3 GPIO4 (SDA) and GPIO5 (SCL) branching to all four 3.3 V I2C peripherals with shared ground.',
      th: 'ผังบอร์ดกางเรียบแสดงขา GPIO4 (SDA) และ GPIO5 (SCL) ของ ESP32-C3 ต่อขนานไปยังอุปกรณ์ I2C ทั้ง 4 ตัวพร้อมกราวด์ร่วม',
    },
    objectives: [
      {
        en: 'Select safe ESP32-C3 Super Mini GPIOs while avoiding strapping pins (GPIO2, 8, 9) and USB D−/D+ (GPIO18, 19).',
        th: 'เลือกขา GPIO ที่ปลอดภัยบน ESP32-C3 โดยหลีกเลี่ยงขา Strapping (GPIO2, 8, 9) และขา USB (GPIO18, 19)',
      },
      {
        en: 'Scan the I2C bus at 100 kHz and verify unique 7-bit addresses (0x36, 0x3C, 0x68, 0x69).',
        th: 'สแกนบัส I2C ความเร็ว 100 kHz เพื่อตรวจสอบแอดเดรสทั้ง 4 ตัว (0x36, 0x3C, 0x68, 0x69)',
      },
      {
        en: 'Calculate combined parallel pull-up resistance across multiple breakout modules before adding external resistors.',
        th: 'คำนวณความต้านทาน Pull-up แบบขนานของโมดูลหลายตัวก่อนพิจารณาใส่ตัวต้านทานภายนอกเพิ่ม',
      },
    ],
    components: [
      { en: 'ESP32-C3 Super Mini (GPIO4 SDA, GPIO5 SCL)', th: 'ESP32-C3 Super Mini (GPIO4 SDA, GPIO5 SCL)' },
      { en: '4× 3.3 V I2C Breakout Modules', th: 'โมดูล I2C 3.3V จำนวน 4 ตัว' },
      { en: '0.1 µF Ceramic Decoupling Capacitor', th: 'ตัวเก็บประจุเซรามิก 0.1 µF ลดสัญญาณรบกวน' },
    ],
    wiringExplanation: {
      en: 'Wire all SDA pins together to GPIO4 (orange) and all SCL pins together to GPIO5 (yellow). Every breakout already has on-board pull-ups (typically 4.7 kΩ–10 kΩ): four 10 kΩ modules in parallel equal 2.5 kΩ, so check boards before adding external 4.7 kΩ pull-ups.',
      th: 'ต่อขา SDA ของทุกโมดูลรวมเข้า GPIO4 (สีส้ม) และขา SCL รวมเข้า GPIO5 (สีเหลือง) โมดูลส่วนใหญ่มี R Pull-up 4.7k–10k ในตัวอยู่แล้ว หากต่อขนาน 4 ตัวจะได้ ~2.5 kΩ จึงควรตรวจบอร์ดก่อนใส่ R ภายนอกเพิ่ม',
    },
    pinoutSummary: [
      'GPIO4 → SDA Bus (MPU1, MPU2, AS5600, OLED)',
      'GPIO5 → SCL Bus (100 kHz, 10 ms timeout)',
      '3V3 → All I2C VCC pins',
      'GND → Common Ground star rail',
    ],
    algorithmExplanation: {
      en: 'An I2C bus scanner probes addresses 0x08..0x77 with Wire.beginTransmission(addr) and Wire.endTransmission(). A return code of 0 confirms an ACK; non-zero indicates NACK, timeout, or bus contention. Wire.setTimeOut(10) prevents a disconnected sensor from hanging the control loop.',
      th: 'ตัวสแกน I2C จะส่งคำสั่งเริ่มต้นไปยังแอดเดรส 0x08..0x77 หากคืนค่า 0 แสดงว่าอุปกรณ์ตอบกลับ (ACK) และต้องตั้ง Wire.setTimeOut(10) เพื่อป้องกันโปรแกรมค้างเมื่อสายหลุด',
    },
    commonMistakes: [
      {
        en: 'Adding extra 4.7 kΩ pull-ups when 4 modules already have on-board pull-ups, overloading I2C open-drain sink drivers.',
        th: 'ใส่ R Pull-up 4.7 kΩ เพิ่มทั้งที่โมดูลทั้ง 4 ตัวมี R ในตัวอยู่แล้ว ทำให้กระแส sink บนสาย SDA/SCL สูงเกินไป',
      },
      {
        en: 'Swapping SDA and SCL or forgetting common GND between the sensors and ESP32-C3.',
        th: 'ต่อสลับขา SDA/SCL หรือลืมต่อ GND ร่วมระหว่างเซนเซอร์กับบอร์ด ESP32-C3',
      },
    ],
    practicalExercise: {
      en: 'Open Tuning & Faults, toggle "Add Extra 4.7k Pull-ups" to see parallel resistance drop below 1.8 kΩ, then disconnect a sensor to inspect the live I2C bus scanner status.',
      th: 'เปิดแผง Tuning & Faults ลองเปิด "Add Extra 4.7k Pull-ups" เพื่อดูค่าความต้านทานขนานที่ต่ำเกินไป และลองถอดเซนเซอร์เพื่อสังเกตผลการสแกน I2C',
    },
    arduinoCode: `// Stage 2: ESP32-C3 I2C Bus Scanner (SDA=GPIO4, SCL=GPIO5, 100 kHz)
#include <Wire.h>

void setup() {
  Serial.begin(115200);
  Wire.begin(4, 5, 100000);
  Wire.setTimeOut(10); // Prevent loop freeze on loose wire
  Serial.println("Scanning I2C bus on SDA=GPIO4, SCL=GPIO5...");
}

void loop() {
  int found = 0;
  for (uint8_t addr = 0x08; addr <= 0x77; addr++) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() == 0) {
      Serial.printf("  ACK at 0x%02X\\n", addr);
      found++;
    }
  }
  Serial.printf("Found %d/4 expected devices (0x36, 0x3C, 0x68, 0x69).\\n", found);
  delay(2000);
}`,
  },
  {
    id: 'stage-3-mpu6050',
    number: 3,
    title: {
      en: '3. Understanding MPU6050',
      th: '3. ทำความเข้าใจเซนเซอร์ MPU6050',
    },
    recommendedView: 'sensors',
    focusComponentIds: ['mpu6050-thigh'],
    demoCaption: {
      en: 'Translucent sensor-placement view revealing the Thigh MPU6050 GY-521 module and its local X/Y/Z coordinate axes aligned with the femur.',
      th: 'มุมมองโปร่งใสแสดงตำแหน่งติดตั้ง MPU6050 บนต้นขาพร้อมแกนพิกัด X/Y/Z ที่วางขนานแนวกระดูกต้นขา',
    },
    objectives: [
      {
        en: 'Read 3-axis accelerometer (g) and 3-axis gyroscope (°/s) measurements from MPU6050 over I2C.',
        th: 'อ่านค่าความเร่ง 3 แกน (g) และไจโรสโคป 3 แกน (°/s) จาก MPU6050 ผ่าน I2C',
      },
      {
        en: 'Understand why accelerometers suffer from dynamic vibration noise while gyroscopes suffer from integration drift.',
        th: 'เข้าใจว่าทำไม Accelerometer ไวต่อแรงสั่นสะเทือน ในขณะที่ Gyroscope เกิดค่าคลาดเคลื่อนสะสม (Drift)',
      },
    ],
    components: [
      { en: 'MPU6050 GY-521 (6-DOF MEMS IMU)', th: 'MPU6050 GY-521 (IMU 6 แกน)' },
      { en: 'ESP32-C3 Super Mini', th: 'ESP32-C3 Super Mini' },
    ],
    wiringExplanation: {
      en: 'Connect GY-521 VCC to regulated 3.3 V, GND to common GND, SDA to GPIO4, SCL to GPIO5, and tie AD0 to GND so its I2C address is 0x68.',
      th: 'ต่อ GY-521 ขา VCC เข้า 3.3V, GND เข้ากราวด์ร่วม, SDA เข้า GPIO4, SCL เข้า GPIO5 และต่อขา AD0 ลง GND เพื่อให้ได้แอดเดรส 0x68',
    },
    pinoutSummary: [
      'MPU1 VCC → 3.3V',
      'MPU1 GND → GND',
      'MPU1 SDA → GPIO4',
      'MPU1 SCL → GPIO5',
      'MPU1 AD0 → GND (0x68)',
    ],
    algorithmExplanation: {
      en: 'Wake the MPU6050 by writing 0x00 to PWR_MGMT_1 (0x6B). Burst-read 14 bytes starting at ACCEL_XOUT_H (0x3B): ±2g scale = 16384 LSB/g, ±250°/s gyro scale = 131 LSB/(°/s). Static tilt pitch = atan2(ax, az) × 180 / π.',
      th: 'ปลุก MPU6050 ด้วยการเขียน 0x00 ไปยังรีจิสเตอร์ PWR_MGMT_1 (0x6B) แล้วอ่านข้อมูล 14 ไบต์ตั้งแต่ 0x3B โดยสเกล ±2g = 16384 LSB/g และ ±250°/s = 131 LSB/(°/s) คำนวณมุมเอียงจาก atan2(ax, az) × 180 / π',
    },
    commonMistakes: [
      {
        en: 'Forgetting to clear the SLEEP bit in PWR_MGMT_1 (0x6B), causing all readings to remain 0.',
        th: 'ลืมปลดโหมด Sleep ที่รีจิสเตอร์ 0x6B ทำให้ค่าที่อ่านได้เป็น 0 ตลอดเวลา',
      },
      {
        en: 'Using a single raw accelerometer axis (e.g., ax) instead of atan2(ax, az) with both sensors.',
        th: 'นำค่าแกนเดียวของ Accelerometer มาแปลงเป็นมุมเข่าโดยตรงแทนการใช้ atan2 และความต่างระหว่าง 2 เซนเซอร์',
      },
    ],
    practicalExercise: {
      en: 'Open the Live Dashboard and raise Sensor Noise to 50% while watching the noisy accelerometer pitch vs smooth complementary filter curve.',
      th: 'เปิด Dashboard แล้วปรับสัญญาณรบกวนเซนเซอร์เป็น 50% เพื่อสังเกตความแตกต่างระหว่างค่าดิบกับค่าที่ผ่านฟิลเตอร์',
    },
    arduinoCode: `// Stage 3: Reading Single MPU6050 (0x68) with Adafruit_MPU6050
#include <Wire.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_Sensor.h>

Adafruit_MPU6050 mpuThigh;

void setup() {
  Serial.begin(115200);
  Wire.begin(4, 5, 100000);
  if (!mpuThigh.begin(0x68, &Wire)) {
    Serial.println("ERROR: Thigh MPU6050 (0x68) not found!");
    while (true) delay(100);
  }
  mpuThigh.setAccelerometerRange(MPU6050_RANGE_2_G);
  mpuThigh.setGyroRange(MPU6050_RANGE_250_DEG);
  mpuThigh.setFilterBandwidth(MPU6050_BAND_21_HZ);
}

void loop() {
  sensors_event_t a, g, temp;
  mpuThigh.getEvent(&a, &g, &temp);
  float pitchDeg = atan2f(a.acceleration.x, a.acceleration.z) * 57.2958f;
  Serial.printf("Thigh a=(%.2f,%.2f,%.2f) m/s2 gy=%.1f deg/s pitch=%.1f deg\\n",
                a.acceleration.x, a.acceleration.y, a.acceleration.z,
                g.gyro.y * 57.2958f, pitchDeg);
  delay(50);
}`,
  },
  {
    id: 'stage-4-dual-mpu6050',
    number: 4,
    title: {
      en: '4. Connecting Two MPU6050 Sensors',
      th: '4. การต่อ MPU6050 สองตัวบนบัส I2C เดียวกัน',
    },
    recommendedView: 'wiring',
    focusComponentIds: ['mpu6050-thigh', 'mpu6050-shin'],
    demoCaption: {
      en: 'Inspect the AD0 address strapping wires: Thigh MPU6050 AD0 connects to GND (0x68) while Shin MPU6050 AD0 connects to 3.3 V (0x69).',
      th: 'สังเกตสายกำหนดแอดเดรส AD0: MPU6050 ต้นขาต่อ AD0 ลง GND (0x68) ส่วน MPU6050 หน้าแข้งต่อ AD0 เข้า 3.3V (0x69)',
    },
    objectives: [
      {
        en: 'Prevent I2C address collisions using the MPU6050 AD0 pin (LOW = 0x68, HIGH = 0x69).',
        th: 'ป้องกันการชนกันของแอดเดรส I2C ด้วยขา AD0 (LOW = 0x68, HIGH = 0x69)',
      },
      {
        en: 'Verify simultaneous polling of both Thigh (0x68) and Shin (0x69) IMUs on one bus.',
        th: 'ตรวจสอบการอ่านค่าพร้อมกันของ IMU ต้นขา (0x68) และหน้าแข้ง (0x69) บนบัสเดียว',
      },
    ],
    components: [
      { en: 'MPU6050 #1 Thigh (AD0 → GND = 0x68)', th: 'MPU6050 #1 ต้นขา (AD0 → GND = 0x68)' },
      { en: 'MPU6050 #2 Shin (AD0 → 3.3V = 0x69)', th: 'MPU6050 #2 หน้าแข้ง (AD0 → 3.3V = 0x69)' },
    ],
    wiringExplanation: {
      en: 'Never leave AD0 floating! Explicitly strap Thigh MPU6050 AD0 to GND (black wire → 0x68) and Shin MPU6050 AD0 to 3.3 V (purple/red strap → 0x69). Both share SDA (GPIO4), SCL (GPIO5), 3.3 V, and GND.',
      th: 'ห้ามปล่อยขา AD0 ลอยไว้เด็ดขาด! ต้องต่อ AD0 ของตัวต้นขาลง GND (0x68) และตัวหน้าแข้งเข้า 3.3V (0x69) โดยใช้สาย SDA/SCL/3.3V/GND ร่วมกัน',
    },
    pinoutSummary: [
      'MPU1 (Thigh) AD0 → GND ⇒ 0x68',
      'MPU2 (Shin) AD0 → 3.3V ⇒ 0x69',
      'Shared SDA → GPIO4, SCL → GPIO5',
    ],
    algorithmExplanation: {
      en: 'Initialize two separate Adafruit_MPU6050 instances with addresses 0x68 and 0x69 on the same Wire object. Read both within the same 50 ms frame so time skew between thigh and shin samples stays under 2 ms.',
      th: 'สร้างออบเจ็กต์ Adafruit_MPU6050 แยก 2 ตัวที่แอดเดรส 0x68 และ 0x69 บน Wire เดียวกัน แล้วอ่านค่าติดกันในรอบ 50 ms เพื่อให้เวลาห่างระหว่างต้นขากับหน้าแข้งน้อยกว่า 2 ms',
    },
    commonMistakes: [
      {
        en: 'Leaving both GY-521 AD0 pins pulled to GND (default on most boards), causing an immediate 0x68 I2C collision.',
        th: 'ลืมต่อ AD0 ของตัวที่สองเข้า 3.3V ทำให้บอร์ดทั้งคู่ตอบที่ 0x68 ชนกันทันที',
      },
      {
        en: 'Wiring AD0 to 5 V instead of 3.3 V, risking damage to the 3.3 V MPU6050 logic input.',
        th: 'ต่อ AD0 เข้าไฟ 5V แทนที่จะเป็น 3.3V ซึ่งอาจทำให้ชิป MPU6050 เสียหายได้',
      },
    ],
    practicalExercise: {
      en: 'Click "Simulate AD0 Conflict" in Tuning & Faults to trigger a real 0x68/0x68 bus collision: watch the 3D OLED show the I2C error and GPIO6 flash the SOS pattern, then clear the fault.',
      th: 'กดปุ่ม "AD0 Conflict" ในแผง Tuning & Faults เพื่อจำลองแอดเดรสชนกัน 0x68/0x68 สังเกตหน้าจอ OLED ขึ้น Error และไฟ LED กะพริบเตือน แล้วแก้กลับให้ปกติ',
    },
    arduinoCode: `// Stage 4: Dual MPU6050 on Single I2C Bus (0x68 Thigh + 0x69 Shin)
#include <Wire.h>
#include <Adafruit_MPU6050.h>

Adafruit_MPU6050 mpuThigh;
Adafruit_MPU6050 mpuShin;

void setup() {
  Serial.begin(115200);
  Wire.begin(4, 5, 100000);
  Wire.setTimeOut(10);

  bool ok1 = mpuThigh.begin(0x68, &Wire); // AD0 -> GND
  bool ok2 = mpuShin.begin(0x69, &Wire);  // AD0 -> 3.3V
  if (!ok1 || !ok2) {
    Serial.printf("IMU init failed: thigh(0x68)=%d shin(0x69)=%d\\n", ok1, ok2);
  } else {
    Serial.println("Both IMUs online: 0x68 (Thigh) & 0x69 (Shin).");
  }
}

void loop() {
  sensors_event_t a1, g1, t1, a2, g2, t2;
  mpuThigh.getEvent(&a1, &g1, &t1);
  mpuShin.getEvent(&a2, &g2, &t2);
  Serial.printf("T_ax=%.2f S_ax=%.2f\\n", a1.acceleration.x, a2.acceleration.x);
  delay(50);
}`,
  },
  {
    id: 'stage-5-as5600',
    number: 5,
    title: {
      en: '5. Understanding AS5600',
      th: '5. ทำความเข้าใจเซนเซอร์แม่เหล็ก AS5600',
    },
    recommendedView: 'mechanical',
    focusComponentIds: ['as5600', 'diametric-magnet', 'resistance-knob'],
    demoCaption: {
      en: 'Close-up on the 12-level mechanical resistance knob coupled to the diametrically magnetized N/S magnet suspended ~1.5 mm directly above the AS5600 IC.',
      th: 'มุมมองเจาะลึกกลไกปุ่มปรับแรงต้าน 12 ระดับที่ต่อแกนกับแม่เหล็กขั้วข้าง (N/S) เหนือชิป AS5600 ห่างประมาณ 1.5 มม.',
    },
    objectives: [
      {
        en: 'Understand why AS5600 requires a diametrically magnetized magnet (N/S across diameter, not axial top/bottom).',
        th: 'เข้าใจว่าทำไม AS5600 ต้องใช้แม่เหล็กแบบขั้วข้าง (Diametrically Magnetized) ไม่ใช่แม่เหล็กขั้วบน-ล่าง',
      },
      {
        en: 'Verify magnet status register 0x0B (MD=1, ML=0, MH=0) before trusting 12-bit RAW_ANGLE (0–4095) — matching GENU-Flex firmware.',
        th: 'ตรวจสอบรีจิสเตอร์สถานะ 0x0B (MD=1, ML=0, MH=0) ก่อนนำค่า 12 บิต (0–4095) ไปใช้งานเหมือนเฟิร์มแวร์จริง',
      },
      {
        en: 'Map 12-bit rotary angle with wraparound handling into 12 discrete mechanical resistance levels (1–12).',
        th: 'แปลงมุมหมุน 12 บิตพร้อมจัดการการวนรอบ (4095→0) เป็นระดับแรงต้านเชิงกล 1–12',
      },
    ],
    components: [
      { en: 'AS5600 Magnetic Rotary Breakout (0x36)', th: 'บอร์ดเซนเซอร์ AS5600 (0x36)' },
      { en: 'Diametrically Magnetized N52 Magnet', th: 'แม่เหล็กขั้วข้าง (Diametric Magnet)' },
      { en: '12-Level Resistance Adjustment Knob', th: 'ปุ่มหมุนปรับแรงต้าน 12 ระดับ' },
    ],
    wiringExplanation: {
      en: 'Wire AS5600 VDD to 3.3 V, GND to GND, SDA to GPIO4, SCL to GPIO5, and DIR to GND (clockwise increasing). Keep the magnet concentric within ±0.5 mm and 1.0–2.5 mm above the IC.',
      th: 'ต่อ AS5600 ขา VDD→3.3V, GND→GND, SDA→GPIO4, SCL→GPIO5 และ DIR→GND วางแม่เหล็กให้ตรงศูนย์กลางชิป (±0.5 มม.) สูงห่าง 1.0–2.5 มม.',
    },
    pinoutSummary: [
      'AS5600 VDD → 3.3V',
      'AS5600 GND & DIR → GND',
      'AS5600 SDA → GPIO4 (0x36)',
      'AS5600 SCL → GPIO5',
    ],
    algorithmExplanation: {
      en: 'Read 3 consecutive bytes from register 0x0B (STATUS, RAW_ANGLE_HI, RAW_ANGLE_LO) exactly as in tsuna-n/GENU-Flex genu_sensors.h. Reject reading if !(status & 0x20) or (status & 0x18). Unwrap `(raw - zeroRaw + 4096) % 4096`, convert to 0–360°, and divide into 12 sectors of 30° each.',
      th: 'อ่าน 3 ไบต์ต่อเนื่องจากรีจิสเตอร์ 0x0B (STATUS, RAW_HI, RAW_LO) เหมือนใน genu_sensors.h ตรวจเงื่อนไข !(status & 0x20) || (status & 0x18) เพื่อตัดค่าผิดพลาด แล้วคำนวณ `(raw - zero + 4096) % 4096` แบ่งเป็น 12 ช่วง ช่วงละ 30°',
    },
    commonMistakes: [
      {
        en: 'Using an axially magnetized magnet — rotating it produces nearly zero magnetic field change on the Hall array.',
        th: 'ใช้แม่เหล็กขั้วบน-ล่างธรรมดา ทำให้เมื่อหมุนแกนแล้วสนามแม่เหล็กไม่เปลี่ยนแปลง ค่ามุมไม่ขยับ',
      },
      {
        en: 'Assuming AS5600 rotary level directly equals joint torque in N·m without a calibrated force sensor.',
        th: 'นำระดับ 1–12 จาก AS5600 ไปแสดงเป็นค่าแรงบิด N·m โดยไม่มีเซนเซอร์วัดแรง',
      },
    ],
    practicalExercise: {
      en: 'Rotate the 12-level resistance knob from Level 1 to Level 12 in the 3D scene or control bar, watch RAW 12-bit counts cross 0–4095, then inject "Detach Magnet" to see MD=0 fault rejection.',
      th: 'หมุนปุ่มปรับแรงต้าน 1–12 บนโมเดล 3 มิติหรือแถบควบคุม สังเกตค่าดิบ 0–4095 แล้วลองกดจำลอง "Detach Magnet" เพื่อดูระบบปฏิเสธค่าเมื่อแม่เหล็กหลุด',
    },
    arduinoCode: `// Stage 5: AS5600 (0x36) Register 0x0B Driver — Matches tsuna-n/GENU-Flex genu_sensors.h
#include <Wire.h>

constexpr uint8_t AS5600_ADDR = 0x36;
constexpr int AS5600_ZERO_RAW = 0;

bool readAs5600Raw(int &rawOut) {
  Wire.beginTransmission(AS5600_ADDR);
  Wire.write(0x0B); // STATUS, RAW_ANGLE_HI, RAW_ANGLE_LO
  if (Wire.endTransmission(false) != 0 || Wire.requestFrom(AS5600_ADDR, uint8_t(3)) != 3) {
    return false;
  }
  uint8_t status = Wire.read();
  uint8_t hi     = Wire.read();
  uint8_t lo     = Wire.read();
  if (!(status & 0x20) || (status & 0x18)) return false; // Require MD=1, ML=0, MH=0
  rawOut = ((hi & 0x0F) << 8) | lo;
  return true;
}

int mapRawToResistanceLevel(int raw, int zeroRaw) {
  int wrapped = (raw - zeroRaw + 4096) % 4096; // Wraparound-safe 4095 -> 0
  float deg = (wrapped * 360.0f) / 4096.0f;
  return constrain(int(deg / 30.0f) + 1, 1, 12);
}`,
  },
  {
    id: 'stage-6-knee-flexion',
    number: 6,
    title: {
      en: '6. Measuring Knee Flexion',
      th: '6. การวัดมุมงอข้อเข่าจาก IMU คู่',
    },
    recommendedView: 'sensors',
    focusComponentIds: ['mpu6050-thigh', 'mpu6050-shin', 'human-leg'],
    demoCaption: {
      en: 'Compare Thigh IMU (0x68) and Shin IMU (0x69) orientation vectors: relative knee flexion equals Shin pitch minus Thigh pitch, independent of posture tilt.',
      th: 'เปรียบเทียบเวกเตอร์มุมของ IMU ต้นขา (0x68) และหน้าแข้ง (0x69): มุมงอเข่าคือผลต่างของมุมทั้งสอง จึงไม่เพี้ยนแม้ผู้ใช้นั่งเอนตัว',
    },
    objectives: [
      {
        en: 'Compute relative joint angle between two rigid body segments (thigh and lower leg).',
        th: 'คำนวณมุมข้อต่อสัมพัทธ์ระหว่างแกนต้นขากับหน้าแข้ง',
      },
      {
        en: 'Compensate for sensor PCB mounting offset and axis sign inversion.',
        th: 'ชดเชยองศาการติดตั้งบอร์ดและทิศทางแกนของเซนเซอร์',
      },
      {
        en: 'Handle angle normalization and ±180° wraparound safely.',
        th: 'จัดการการปรับช่วงมุมและการวนรอบ ±180° อย่างถูกต้อง',
      },
    ],
    components: [
      { en: 'Thigh MPU6050 (0x68)', th: 'MPU6050 ต้นขา (0x68)' },
      { en: 'Shin MPU6050 (0x69)', th: 'MPU6050 หน้าแข้ง (0x69)' },
      { en: 'Thigh & Shin Mounting Straps', th: 'สายรัดต้นขาและหน้าแข้ง' },
    ],
    wiringExplanation: {
      en: 'Mount MPU6050 #1 rigidly on the lateral thigh cuff and MPU6050 #2 on the lateral shin cuff with flexible strain-relieved 4-wire silicone I2C harness crossing the hinge axis.',
      th: 'ยึด MPU6050 #1 บนปลอกรัดต้นขาด้านข้าง และ MPU6050 #2 บนปลอกรัดหน้าแข้ง โดยเดินสาย I2C ซิลิโคนอ่อนผ่านแนวแกนหมุนข้อเข่าเพื่อไม่ให้สายตึงเมื่อพับเข่า',
    },
    pinoutSummary: [
      'Thigh Cuff → MPU6050 0x68 (4-wire I2C)',
      'Shin Cuff → MPU6050 0x69 (4-wire I2C + AD0=3.3V)',
    ],
    algorithmExplanation: {
      en: 'Each IMU computes compensated pitch `θ_i = sign_i * (atan2(ax_i, az_i) - mountOffset_i)`. Relative flexion is `θ_knee = wrap180(θ_shin - θ_thigh) - zeroOffset`. Because thigh pitch cancels out, leaning back in a chair does not corrupt the knee angle!',
      th: 'IMU แต่ละตัวคำนวณมุมเอียงหลังชดเชยการติดตั้ง แล้วนำมาหาผลต่าง `θ_knee = wrap180(θ_shin - θ_thigh) - zeroOffset` ซึ่งค่ามุมเอียงของต้นขาจะหักล้างกันพอดีแม้เปลี่ยนท่านั่ง',
    },
    commonMistakes: [
      {
        en: 'Measuring only the shin IMU relative to gravity — leaning the chair or lifting the thigh creates false knee flexion.',
        th: 'ใช้ IMU ตัวเดียวที่หน้าแข้งเทียบแรงโน้มถ่วง เมื่อผู้ใช้นั่งเอนหรือยกต้นขา ค่ามุมเข่าจะผิดเพี้ยนทันที',
      },
      {
        en: 'Forgetting to wrap `shinPitch - thighPitch` into [-180°, +180°], causing sudden 360° jumps.',
        th: 'ไม่ปรับช่วงมุมผลต่างให้อยู่ใน [-180°, +180°] ทำให้เกิดอาการตัวเลขกระโดด 360°',
      },
    ],
    practicalExercise: {
      en: 'Switch to Mechanical or Interactive view and drag the lower leg directly with your mouse/finger from full extension (0°) to deep flexion (120°) while comparing Thigh vs Shin IMU pitch.',
      th: 'สลับไปโหมด Mechanical หรือ Interactive แล้วลากขาส่วนล่างโดยตรงบนหน้าจอ 3 มิติตั้งแต่ 0° ถึง 120° พร้อมสังเกตมุมของ IMU ทั้งสองตัว',
    },
    arduinoCode: `// Stage 6: Relative Knee Flexion Angle with Orientation & Wraparound Compensation
float wrap180(float deg) {
  while (deg > 180.0f)  deg -= 360.0f;
  while (deg < -180.0f) deg += 360.0f;
  return deg;
}

float computeRelativeKneeDeg(
  float thighAx, float thighAz, float thighOffsetDeg,
  float shinAx,  float shinAz,  float shinOffsetDeg,
  int shinAxisSign, float zeroBaselineDeg
) {
  float thighPitch = wrap180(atan2f(thighAx, thighAz) * 57.2958f - thighOffsetDeg);
  float shinPitch  = wrap180(shinAxisSign * wrap180(atan2f(shinAx, shinAz) * 57.2958f - shinOffsetDeg));
  return wrap180(shinPitch - thighPitch) - zeroBaselineDeg;
}`,
  },
  {
    id: 'stage-7-calibration',
    number: 7,
    title: {
      en: '7. Sensor Calibration',
      th: '7. การสอบเทียบเซนเซอร์ (Calibration)',
    },
    recommendedView: 'interactive',
    focusComponentIds: ['calib-button', 'oled-ssd1306', 'status-led'],
    demoCaption: {
      en: 'Click the orange tactile calibration button (GPIO3) in 3D or on the dock while holding neutral extension to zero IMU mounting offsets.',
      th: 'กดปุ่มสอบเทียบสีส้ม (GPIO3) บนตัวเครื่อง 3 มิติหรือแผงควบคุมขณะที่เหยียดขาตรงเพื่อตั้งค่าศูนย์อ้างอิง',
    },
    objectives: [
      {
        en: 'Wire a debounced active-LOW calibration button on GPIO3 with internal pull-up.',
        th: 'ต่อปุ่มกดสอบเทียบแบบ Active-LOW ที่ขา GPIO3 โดยใช้ INPUT_PULLUP พร้อม Debounce',
      },
      {
        en: 'Capture resting extension zero baseline and verify OLED/LED calibration feedback.',
        th: 'บันทึกค่าชดเชยฐาน 0° ขณะเหยียดขา และตรวจสอบการแจ้งเตือนบนจอ OLED และ LED สถานะ',
      },
    ],
    components: [
      { en: '6×6 mm Tactile Push Button (GPIO3)', th: 'ปุ่มกด Tactile 6×6 มม. (GPIO3)' },
      { en: 'Status LED (GPIO6) + OLED SSD1306', th: 'LED สถานะ (GPIO6) + จอ OLED' },
    ],
    wiringExplanation: {
      en: 'Connect one side of the calibration push button to GPIO3 and the diagonal pin to GND. Enable `pinMode(3, INPUT_PULLUP)` so idle = HIGH (3.3 V) and pressed = LOW (0 V).',
      th: 'ต่อขาปุ่มกดด้านหนึ่งเข้า GPIO3 และขาฝั่งทแยงลง GND ตั้งโหมด `INPUT_PULLUP` เพื่อให้สถานะปกติเป็น HIGH และเมื่อกดเป็น LOW',
    },
    pinoutSummary: ['GPIO3 → Tactile Button → GND (INPUT_PULLUP, 50 ms debounce)'],
    algorithmExplanation: {
      en: 'After 50 ms debounce confirms a genuine press, average N samples of `shinPitch - thighPitch` while the user holds neutral extension (0°), store the offset in `zeroAngleOffsetDeg`, flash GPIO6 rapidly, and display `CALIBRATING...` on the OLED.',
      th: 'เมื่อ Debounce ครบ 50 ms จะเก็บค่าเฉลี่ยผลต่างมุมขณะเหยียดขาตรงไว้เป็น `zeroAngleOffsetDeg` พร้อมกะพริบไฟ GPIO6 ถี่และขึ้นข้อความ `CALIBRATING...` บนจอ OLED',
    },
    commonMistakes: [
      {
        en: 'Calibrating while the knee is already bent or moving, introducing a permanent offset error.',
        th: 'กดสอบเทียบขณะที่งอเข่าหรือขากำลังขยับ ทำให้ค่าศูนย์คลาดเคลื่อนตลอดทั้งเซสชัน',
      },
      {
        en: 'Skipping software debounce so mechanical switch bounce triggers multiple false calibrations.',
        th: 'ไม่ทำ Debounce ทำให้หน้าสัมผัสปุ่มสั่นแล้วสั่งสอบเทียบซ้ำหลายครั้ง',
      },
    ],
    practicalExercise: {
      en: 'Move the leg to 0°, click the 3D orange Calibration button, and observe the Serial Monitor log `[CAL] GPIO3 LOW -> Baseline zeroed` and OLED confirmation.',
      th: 'ปรับขาไปที่ 0° กดปุ่มสอบเทียบสีส้มบนโมเดล 3 มิติ แล้วดูข้อความ `[CAL]` ใน Serial Monitor และหน้าจอ OLED',
    },
    arduinoCode: `// Stage 7: Debounced Calibration Button (GPIO3) & Zero Offset Capture
constexpr int PIN_CALIB_BTN = 3;
float zeroAngleOffsetDeg = 0.0f;
uint32_t pressStartMs = 0;
bool calibHandled = false;

void pollCalibrationButton(float currentRawRelativeDeg) {
  if (digitalRead(PIN_CALIB_BTN) == LOW) {
    if (pressStartMs == 0) pressStartMs = millis();
    if (!calibHandled && (millis() - pressStartMs >= 50)) {
      zeroAngleOffsetDeg = currentRawRelativeDeg; // Neutral extension = 0 deg
      calibHandled = true;
      Serial.printf("[CAL] Zero baseline captured: offset=%.2f deg\\n", zeroAngleOffsetDeg);
    }
  } else {
    pressStartMs = 0;
    calibHandled = false;
  }
}`,
  },
  {
    id: 'stage-8-complementary-filter',
    number: 8,
    title: {
      en: '8. Complementary Filtering',
      th: '8. ฟิลเตอร์ผสมสัญญาณ (Complementary Filter)',
    },
    recommendedView: 'sensors',
    focusComponentIds: ['mpu6050-thigh', 'mpu6050-shin', 'esp32-c3'],
    demoCaption: {
      en: 'Fuse high-frequency relative gyroscope rate with low-frequency gravity accelerometer angle for smooth, drift-free knee angle tracking.',
      th: 'ผสานความเร็วเชิงมุมจาก Gyroscope กับมุมแรงโน้มถ่วงจาก Accelerometer เพื่อให้ได้มุมเข่าที่นุ่มนวลและไม่ลอย',
    },
    objectives: [
      {
        en: 'Implement the discrete complementary filter `θ[k] = α(θ[k-1] + ω_rel·Δt) + (1-α)θ_acc`.',
        th: 'เขียนสมการ Complementary Filter `θ[k] = α(θ[k-1] + ω_rel·Δt) + (1-α)θ_acc`',
      },
      {
        en: 'Tune filter weight α (0.80–0.99) and sampling rate (10–100 Hz) to balance noise rejection vs lag.',
        th: 'ปรับจูนค่า α (0.80–0.99) และความถี่สุ่มตัวอย่าง (10–100 Hz) เพื่อสมดุลระหว่างความนิ่งกับความไว',
      },
    ],
    components: [
      { en: 'Dual MPU6050 (Accel + Gyro)', th: 'MPU6050 คู่ (Accel + Gyro)' },
      { en: 'ESP32-C3 Floating-Point Pipeline', th: 'หน่วยประมวลผลบน ESP32-C3' },
    ],
    wiringExplanation: {
      en: 'No additional wiring is required — both accelerometer and gyroscope registers are burst-read in the same 14-byte I2C transaction per MPU6050.',
      th: 'ไม่ต้องต่อสายเพิ่ม เพราะค่าความเร่งและไจโรสโคปอ่านได้พร้อมกันในชุดข้อมูล I2C 14 ไบต์ของแต่ละโมดูล',
    },
    pinoutSummary: ['I2C 100 kHz burst read (0x3B..0x48) at 20 Hz (50 ms)'],
    algorithmExplanation: {
      en: 'The gyroscope integrates fast angular changes accurately over short intervals (`α = 0.96`), while the accelerometer gently corrects long-term gyro drift (`1 - α = 0.04`). Wrap the correction error `shortestDelta(θ_acc, θ_pred)` before weighting!',
      th: 'Gyroscope ช่วยติดตามการขยับเร็วได้อย่างแม่นยำในระยะสั้น (น้ำหนัก α = 0.96) ขณะที่ Accelerometer คอยดึงมุมกลับไม่ให้ลอยในระยะยาว (น้ำหนัก 1-α = 0.04)',
    },
    commonMistakes: [
      {
        en: 'Using a hardcoded `dt` instead of measuring actual `dt = (now - lastMicros) * 1e-6f`.',
        th: 'ใช้ค่า `dt` คงที่โดยไม่วัดเวลาจริงจาก `micros()` ทำให้มุมรวมจากไจโรเพี้ยนเมื่อเวลา loop เปลี่ยน',
      },
      {
        en: 'Setting α = 0.9999 so drift takes minutes to recover, or α = 0.50 so impact noise leaks straight through.',
        th: 'ตั้งค่า α สูงเกินไปจนแก้การลอยช้า หรือต่ำเกินไปจนสัญญาณสั่นสะเทือนทะลุเข้ามา',
      },
    ],
    practicalExercise: {
      en: 'Start Auto Demo, open the Live Dashboard, increase Noise to 45%, and adjust Filter α between 0.80 and 0.98 while comparing Ground Truth (dashed) vs Filtered Estimate (solid).',
      th: 'เปิด Auto Demo และ Dashboard เพิ่ม Noise เป็น 45% แล้วลองปรับ Filter α ระหว่าง 0.80–0.98 เพื่อเปรียบเทียบเส้น Ground Truth กับเส้นฟิลเตอร์',
    },
    arduinoCode: `// Stage 8: Complementary Filter for Relative Knee Flexion
float filteredKneeDeg = 0.0f;
const float ALPHA = 0.96f; // High-pass gyro weight + low-pass accel weight

float updateComplementaryFilter(float accRelDeg, float relGyroDegS, float dtSec) {
  float predicted = filteredKneeDeg + relGyroDegS * dtSec;
  float err = accRelDeg - predicted;
  while (err > 180.0f)  err -= 360.0f;
  while (err < -180.0f) err += 360.0f;
  filteredKneeDeg = constrain(predicted + (1.0f - ALPHA) * err, -10.0f, 180.0f);
  return filteredKneeDeg;
}`,
  },
  {
    id: 'stage-9-rep-detection',
    number: 9,
    title: {
      en: '9. Repetition Detection',
      th: '9. การตรวจจับและนับจำนวนครั้ง (Repetition State Machine)',
    },
    recommendedView: 'mechanical',
    focusComponentIds: ['knee-mechanism', 'human-leg'],
    demoCaption: {
      en: 'Watch the knee cycle smoothly through Extension Ready (≤22°) → Peak Flexion (≥72°) → Return to Extension (≤22°) with hysteresis and ≥500 ms validation.',
      th: 'สังเกตวงจรการนับรอบ: เตรียมพร้อมเหยียดขา (≤22°) → งอถึงเป้าหมาย (≥72°) → กลับสู่ท่าเหยียด (≤22°) พร้อม Hysteresis และตรวจเวลาขั้นต่ำ 500 ms',
    },
    objectives: [
      {
        en: 'Design a 3-state repetition detector (`idle` → `ready_low` → `flexed_high` → count).',
        th: 'ออกแบบ State Machine 3 สถานะสำหรับนับรอบการออกกำลังกายอย่างแม่นยำ',
      },
      {
        en: 'Prevent double-counting near thresholds using hysteresis bands and minimum cycle duration (≥500 ms, matching GENU-Flex `GenuRepCounter`).',
        th: 'ป้องกันการนับซ้ำบริเวณจุดตัดด้วย Hysteresis และเวลาครบรอบขั้นต่ำ ≥500 ms ตาม `GenuRepCounter` ในโค้ดจริง',
      },
    ],
    components: [
      { en: 'Filtered Knee Angle Stream', th: 'สัญญาณมุมเข่าที่ผ่านฟิลเตอร์แล้ว' },
      { en: 'OLED Counter & Dashboard History', th: 'ตัวนับบนจอ OLED และประวัติรอบใน Dashboard' },
    ],
    wiringExplanation: {
      en: 'Repetition detection runs purely in firmware on the filtered angle stream and invalidates any partial repetition immediately if an I2C sensor error occurs.',
      th: 'การนับรอบทำงานในเฟิร์มแวร์จากค่ามุมที่ผ่านฟิลเตอร์ และจะยกเลิกรอบที่ค้างอยู่ทันทีหากเกิดข้อผิดพลาด I2C',
    },
    pinoutSummary: ['Software FSM: low=22°, high=72°, hysteresis=4°, minCycle=500 ms'],
    algorithmExplanation: {
      en: 'Matching `GenuRepCounter` in `tsuna-n/GENU-Flex/firmware/genu_esp32_c3/genu_sensor_math.h`: Phase 0 waits until angle ≤ low (22°); Phase 1 waits until angle ≥ high + hyst/2 (74°); Phase 2 completes a rep when returning ≤ low − hyst/2 (20°) AND duration ≥ 500 ms AND ROM ≥ 30°.',
      th: 'อ้างอิงจาก `GenuRepCounter` ใน `genu_sensor_math.h`: เฟส 0 รอจนเหยียด ≤22°, เฟส 1 รอจนงอ ≥74°, เฟส 2 เมื่อเหยียดกลับ ≤20° และใช้เวลา ≥500 ms พร้อม ROM ≥30° จึงเพิ่มตัวนับ 1 ครั้ง',
    },
    commonMistakes: [
      {
        en: 'Counting whenever angle crosses a single threshold (e.g. `angle > 70`), which counts sensor jitter as dozens of false reps.',
        th: 'ใช้เงื่อนไข `if (angle > 70) reps++` แบบง่าย ทำให้สัญญาณรบกวนแถว 70° ถูกนับเป็นหลายสิบครั้ง',
      },
      {
        en: 'Not invalidating an in-progress repetition when a sensor disconnects mid-movement.',
        th: 'ไม่รีเซ็ตเฟสเมื่อเซนเซอร์หลุดระหว่างงอเข่า ทำให้เกิดการนับผิดพลาดเมื่อสัญญาณกลับมา',
      },
    ],
    practicalExercise: {
      en: 'Click "Start Exercise" + "Auto Demo" and watch Reps increment cleanly on both the 3D OLED screen and the Dashboard Repetition History chart.',
      th: 'กด "Start Exercise" และ "Auto Demo" แล้วสังเกตตัวนับครั้งที่เพิ่มขึ้นพร้อมกันบนหน้าจอ OLED 3 มิติและกราฟประวัติรอบใน Dashboard',
    },
    arduinoCode: `// Stage 9: Repetition State Machine with Hysteresis (aligned with GENU-Flex genu_sensor_math.h)
class GenuRepDetector {
  uint8_t phase = 0; // 0=idle, 1=ready_low, 2=flexed_high
  uint32_t startMs = 0;
  float cycleMin = 180.0f, cycleMax = 0.0f;
  uint16_t count = 0;
public:
  void invalidate() { phase = 0; }
  uint16_t update(float angle, float lowDeg, float highDeg, float hystDeg, uint32_t nowMs) {
    if (!isfinite(angle) || lowDeg >= highDeg) { invalidate(); return count; }
    cycleMin = min(cycleMin, angle);
    cycleMax = max(cycleMax, angle);
    if (phase == 0 && angle <= lowDeg) {
      phase = 1; startMs = nowMs; cycleMin = cycleMax = angle;
    } else if (phase == 1 && angle >= highDeg + hystDeg * 0.5f) {
      phase = 2;
    } else if (phase == 2 && angle <= lowDeg - hystDeg * 0.5f) {
      if ((nowMs - startMs) >= 500 && (cycleMax - cycleMin) >= 30.0f) count++;
      phase = 1; startMs = nowMs; cycleMin = cycleMax = angle;
    }
    return count;
  }
};`,
  },
  {
    id: 'stage-10-oled',
    number: 10,
    title: {
      en: '10. OLED Integration',
      th: '10. การเชื่อมต่อจอ OLED SSD1306',
    },
    recommendedView: 'assembled',
    focusComponentIds: ['oled-ssd1306', 'status-led'],
    demoCaption: {
      en: 'Zoom in on the enclosure window: the 0.96" SSD1306 OLED renders live angle, repetition count, resistance level, battery %, and fault states directly on the 3D screen.',
      th: 'ซูมดูหน้าต่างบนกล่องอุปกรณ์: จอ OLED SSD1306 0.96" แสดงมุมเข่า จำนวนครั้ง ระดับแรงต้าน เปอร์เซ็นต์แบตเตอรี่ และสถานะผิดพลาดแบบเรียลไทม์บนหน้าจอ 3 มิติจริง',
    },
    objectives: [
      {
        en: 'Drive a 128×64 SSD1306 I2C OLED (0x3C) on the shared GPIO4/GPIO5 bus using Adafruit_GFX & Adafruit_SSD1306.',
        th: 'ควบคุมจอ OLED SSD1306 128×64 (0x3C) บนบัส I2C เดียวกันด้วยไลบรารี Adafruit_GFX และ Adafruit_SSD1306',
      },
      {
        en: 'Synchronize OLED screen views and GPIO6 Status LED from one unified device state machine.',
        th: 'เชื่อมหน้าจอ OLED และ LED สถานะ (GPIO6) ให้ทำงานจาก State Machine เดียวกัน',
      },
    ],
    components: [
      { en: 'OLED SSD1306 0.96" 128×64 I2C (0x3C)', th: 'จอ OLED SSD1306 0.96" 128×64 (0x3C)' },
      { en: 'Status LED + 220 Ω Resistor (GPIO6)', th: 'LED สถานะ + ตัวต้านทาน 220 Ω (GPIO6)' },
    ],
    wiringExplanation: {
      en: 'Connect OLED VCC→3.3V, GND→GND, SCL→GPIO5, SDA→GPIO4. Check pin order on your physical OLED module — some cheap modules swap VCC and GND!',
      th: 'ต่อจอ OLED: VCC→3.3V, GND→GND, SCL→GPIO5, SDA→GPIO4 และต้องตรวจลำดับขาบนบอร์ดจริงเสมอเพราะบางรุ่นสลับขา VCC กับ GND',
    },
    pinoutSummary: [
      'OLED VCC → 3.3V, GND → GND',
      'OLED SCL → GPIO5, SDA → GPIO4 (0x3C)',
      'GPIO6 → 220 Ω → Status LED → GND',
    ],
    algorithmExplanation: {
      en: 'Throttle OLED redraws to 5–10 Hz (~120 ms interval) rather than every sensor sample so I2C bus bandwidth remains available for the 20 Hz dual-IMU and AS5600 reads. Drive OLED screens directly from `DeviceState` (OFF, CALIBRATING, SENSOR_ERROR, RUNNING, IDLE).',
      th: 'จำกัดความถี่การวาดจอ OLED ไว้ที่ 5–10 Hz เพื่อไม่ให้แย่งแบนด์วิดท์บัส I2C จากการอ่าน IMU และ AS5600 ที่ 20 Hz โดยแสดงผลตามสถานะของ DeviceState',
    },
    commonMistakes: [
      {
        en: 'Redrawing the entire 1 KB framebuffer every millisecond, saturating the 100 kHz I2C bus and starving the IMUs.',
        th: 'สั่ง display.display() ถี่เกินไปทุกมิลลิวินาที ทำให้บัส I2C 100 kHz เต็มและอ่าน IMU ช้าลง',
      },
      {
        en: 'Assuming every 0.96" OLED has GND-VCC-SCL-SDA order without checking silkscreen labels first.',
        th: 'ไม่ดูอักษรบนแผ่นปริ้นต์จอ OLED ก่อนต่อไฟ ซึ่งบางล็อตสลับ VCC-GND ทำให้จอไหม้ได้',
      },
    ],
    practicalExercise: {
      en: 'Rotate the camera to view the 3D OLED screen up close, trigger Calibration, then test "Disconnect Shin IMU" to see the screen switch cleanly to error diagnostics.',
      th: 'หมุนกล้องเข้ามาดูหน้าจอ OLED 3 มิติใกล้ ๆ ลองกดสอบเทียบ แล้วลองกดจำลองถอด IMU หน้าแข้งเพื่อดูข้อความแจ้งเตือนบนจอ OLED',
    },
    arduinoCode: `// Stage 10: Live SSD1306 0.96" OLED Telemetry Display (0x3C)
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 oled(128, 64, &Wire, -1);

void renderOledHud(float angleDeg, int reps, int targetReps, int level, int batPct, bool sensorErr) {
  oled.clearDisplay();
  oled.setTextColor(SSD1306_WHITE);
  oled.setTextSize(1);
  oled.setCursor(0, 0);
  oled.println(sensorErr ? "GENU-FLEX  [ERR]" : "GENU-FLEX");
  oled.drawFastHLine(0, 10, 128, SSD1306_WHITE);
  oled.setCursor(0, 16);
  oled.printf("ANGLE: %02d DEG\\n", (int)roundf(angleDeg));
  oled.printf("REP:   %02d/%02d\\n", reps, targetReps);
  oled.printf("LEVEL: %02d\\n", level);
  oled.printf("BAT:   %02d%%\\n", batPct);
  oled.display();
}`,
  },
  {
    id: 'stage-11-power',
    number: 11,
    title: {
      en: '11. Battery and Power Management',
      th: '11. แบตเตอรี่และการจัดการภาคจ่ายไฟ',
    },
    recommendedView: 'exploded',
    focusComponentIds: ['battery-18650', 'tp4056', 'slide-switch', 'buck-boost-3v3', 'cap-bulk-100uf', 'res-vbat-top'],
    demoCaption: {
      en: 'Inspect the complete portable power stage: 18650 cell → protected TP4056 USB-C → 2-pin ON/OFF slide switch → 3.3 V buck-boost regulator + decoupling capacitors + GPIO0 battery divider.',
      th: 'ตรวจสอบภาคจ่ายไฟพกพาครบชุด: แบต 18650 → บอร์ดชาร์จป้องกัน TP4056 → สวิตช์เปิด-ปิด → บั๊ก-บูสต์ 3.3V + คาปาซิเตอร์กรองไฟ + วงจรแบ่งแรงดันวัดแบตที่ GPIO0',
    },
    objectives: [
      {
        en: 'Trace the safe Li-ion power path and understand why raw 4.2 V 18650 voltage must NEVER touch ESP32-C3 3V3.',
        th: 'ไล่วงจรไฟ Li-ion อย่างปลอดภัย และเข้าใจว่าเหตุใดห้ามต่อไฟ 4.2V จาก 18650 เข้าขา 3V3 ของ ESP32-C3 โดยตรง',
      },
      {
        en: 'Size the 3.3 V buck-boost converter for ESP32-C3 Wi-Fi TX current bursts (~350 mA peak) and inspect USB-C charge/operate safety.',
        th: 'เลือกขนาดกระแสของ Buck-Boost 3.3V ให้รองรับพีค Wi-Fi TX (~350 mA) และเข้าใจข้อควรระวังเมื่อเสียบชาร์จ USB-C',
      },
      {
        en: 'Design a 100 kΩ / 100 kΩ voltage divider + 0.1 µF filter capacitor for optional battery monitoring on GPIO0.',
        th: 'ออกแบบวงจรแบ่งแรงดัน 100 kΩ / 100 kΩ + C 0.1 µF สำหรับอ่านระดับแบตเตอรี่ที่ขา GPIO0',
      },
    ],
    components: [
      { en: '18650 Li-Ion Cell (3.0–4.2 V)', th: 'แบตเตอรี่ 18650 (3.0–4.2V)' },
      { en: 'Protected TP4056 USB-C Module (DW01A+FS8205A)', th: 'โมดูลชาร์จ TP4056 USB-C พร้อมวงจรป้องกัน' },
      { en: '2-Pin ON/OFF Slide Switch', th: 'สวิตช์เลื่อน ON/OFF 2 ขา' },
      { en: '3.3 V Buck-Boost Converter (≥600 mA)', th: 'โมดูล Buck-Boost 3.3V (≥600 mA)' },
      { en: '100 µF + 0.1 µF Decoupling Caps & 2× 100 kΩ Resistors', th: 'C 100 µF + 0.1 µF และ R 100 kΩ จำนวน 2 ตัว' },
    ],
    wiringExplanation: {
      en: 'Wire 18650 (+)→TP4056 B+, 18650 (−)→B−. Take protected power from OUT+ through the 2-pin Slide Switch to Buck-Boost VIN, and OUT− to Buck-Boost GND. Place 100 µF + 0.1 µF across 3.3 V/GND near ESP32-C3. Optionally divide switched VBAT with two 100 kΩ resistors into GPIO0.',
      th: 'ต่อแบต 18650 เข้า B+/B− ของ TP4056 นำไฟป้องกันจาก OUT+ ผ่านสวิตช์เลื่อนเข้า VIN ของ Buck-Boost 3.3V และใส่ C 100 µF + 0.1 µF ใกล้ขา 3V3/GND เพื่อรับไฟกระชากช่วงส่ง Wi-Fi',
    },
    pinoutSummary: [
      '18650 → TP4056 B+/B−',
      'TP4056 OUT+ → Slide Switch → Buck-Boost VIN',
      'Buck-Boost VOUT (3.3V) → ESP32-C3 3V3 + All Modules',
      'VBAT → 100 kΩ → GPIO0 → 100 kΩ → GND (+0.1 µF)',
    ],
    algorithmExplanation: {
      en: 'With two equal 100 kΩ resistors, `V_gpio0 = V_bat / 2` (1.50 V–2.10 V), safely inside ESP32-C3 ADC1 range while drawing only ~20 µA. Recover `V_bat = 2.0 * (analogReadMilliVolts(0) / 1000.0)` and map 3.0 V..4.2 V to 0..100%.',
      th: 'ตัวต้านทาน 100 kΩ สองตัวจะหารแรงดันแบตเหลือครึ่งหนึ่ง (1.50–2.10V) ปลอดภัยต่อขา ADC1 ของ ESP32-C3 และกินกระแสเพียง ~20 µA แล้วคูณกลับด้วย 2 เพื่อคำนวณเปอร์เซ็นต์แบตเตอรี่',
    },
    commonMistakes: [
      {
        en: 'Connecting 18650 directly to ESP32-C3 3V3 (exceeds 3.6 V absolute maximum and destroys the chip!).',
        th: 'ต่อแบต 18650 (4.2V) เข้าขา 3V3 โดยตรง เกินพิกัด 3.6V ทำให้ชิป ESP32-C3 พังทันที',
      },
      {
        en: 'Running the ESP32-C3 while charging through a plain TP4056 (no load-sharing power-path MOSFET), preventing proper charge termination.',
        th: 'เปิดเครื่องใช้งานพร้อมเสียบสายชาร์จบน TP4056 ทั่วไปที่ไม่มีวงจร Power-Path ทำให้ระบบตัดไฟชาร์จทำงานผิดพลาด',
      },
      {
        en: 'Plugging ESP32-C3 USB-C and external 3.3 V regulator simultaneously without Schottky diode isolation or unplugging battery power.',
        th: 'เสียบ USB-C ของ ESP32-C3 พร้อมจ่ายไฟ 3.3V จากเรกูเลเตอร์ภายนอกโดยไม่มีการแยกแหล่งจ่ายไฟ',
      },
    ],
    practicalExercise: {
      en: 'Click "Plug USB-C Charger" while Power is ON to observe the TP4056 simultaneous charge/operate warning banner, then switch Power OFF to charge safely!',
      th: 'ลองกด "Plug USB-C Charger" ขณะเปิดสวิตช์ไฟอยู่เพื่อดูแถบคำเตือน TP4056 แล้วลองปิดสวิตช์ไฟเพื่อให้ชาร์จได้อย่างปลอดภัย',
    },
    arduinoCode: `// Stage 11: Optional Battery Voltage Monitoring via GPIO0 (100k / 100k Divider)
constexpr int PIN_VBAT_ADC = 0;

float readBatteryVolts() {
  uint32_t mvSum = 0;
  for (int i = 0; i < 16; i++) mvSum += analogReadMilliVolts(PIN_VBAT_ADC);
  float vNode = (mvSum / 16.0f) / 1000.0f;
  return vNode * 2.0f; // 100k / 100k divider ratio = 0.5
}

int batteryVoltsToPercent(float vBat) {
  return constrain((int)roundf((vBat - 3.0f) / 1.2f * 100.0f), 0, 100);
}`,
  },
  {
    id: 'stage-12-wifi-ble',
    number: 12,
    title: {
      en: '12. Wi-Fi and BLE Communication',
      th: '12. การสื่อสาร Wi-Fi และ BLE (3 สถานการณ์)',
    },
    recommendedView: 'assembled',
    focusComponentIds: ['esp32-c3', 'oled-ssd1306'],
    demoCaption: {
      en: 'Test all 3 operating scenarios — Home Wi-Fi, Client Wi-Fi (GENU-SETUP AP + BLE), and Offline local ring-buffer storage with automatic reconnection sync.',
      th: 'ทดสอบการสื่อสารทั้ง 3 สถานการณ์: Home Wi-Fi, Client Wi-Fi (ตั้งค่าผ่าน GENU-SETUP AP + BLE) และ Offline ที่เก็บลงบัฟเฟอร์แล้วซิงก์อัตโนมัติเมื่อต่อเน็ตใหม่',
    },
    objectives: [
      {
        en: 'Understand the real tsuna-n/GENU-Flex Wi-Fi HTTPS ingestion schema (`POST /api/iot/readings`) and legacy 18-byte BLE v1 frame.',
        th: 'เข้าใจโครงสร้าง JSON ของ `POST /api/iot/readings` และเฟรมไบนารี BLE v1 ขนาด 18 ไบต์จากโค้ดต้นฉบับ GENU-Flex',
      },
      {
        en: 'Buffer telemetry cleanly during Wi-Fi outages (60-sample RAM queue) and synchronize in batches on reconnect.',
        th: 'เก็บข้อมูลลงบัฟเฟอร์ (60 ตัวอย่าง) ระหว่างสัญญาณหลุด และส่งซิงก์เป็นชุดเมื่อเชื่อมต่อกลับมา',
      },
    ],
    components: [
      { en: 'ESP32-C3 2.4 GHz Wi-Fi + BLE 5.0 Ceramic Antenna', th: 'สายอากาศเซรามิก 2.4 GHz Wi-Fi + BLE 5.0 บน ESP32-C3' },
      { en: 'NVS Preferences + Local Ring Buffer', th: 'หน่วยความจำ NVS และคิวบัฟเฟอร์ใน RAM' },
    ],
    wiringExplanation: {
      en: 'Keep the ESP32-C3 ceramic 2.4 GHz antenna clear of metal brace struts and battery cells (at least 8–10 mm clearance inside the PLA enclosure nose) for strong Wi-Fi/BLE RSSI.',
      th: 'จัดวางส่วนสายอากาศเซรามิกของ ESP32-C3 ให้ห่างจากโครงอะลูมิเนียมและก้อนแบต 18650 อย่างน้อย 8–10 มม. บริเวณส่วนหัวกล่อง PLA เพื่อไม่ให้สัญญาณ Wi-Fi/BLE อับ',
    },
    pinoutSummary: [
      'Wi-Fi 2.4 GHz WPA2 HTTPS (CA-verified TLS)',
      'Local AP: GENU-SETUP-xxxx @ http://192.168.4.1',
      'BLE v1 Service: 6e400001-b5a3-f393-e0a9-e50e24dcca9e',
    ],
    algorithmExplanation: {
      en: 'Matching `tsuna-n/GENU-Flex/firmware/genu_esp32_c3/genu_iot.h`: sensors poll at 20 Hz while a background FreeRTOS task buffers up to 60 snapshots and uploads 5-sample JSON batches every 5 s with `torqueNm: null` and `simulated: true` in bench mode. Never call `tls.setInsecure()` in production.',
      th: 'อ้างอิงจาก `genu_iot.h`: ลูปเซนเซอร์อ่านที่ 20 Hz ส่วนทาสก์ FreeRTOS เก็บลงคิว 60 ตัวอย่างและส่งชุดละ 5 รายการทุก 5 วินาที พร้อมตรวจสอบใบรับรอง TLS (ไม่ใช้ setInsecure) และตั้ง `simulated: true` ในโหมดทดสอบ',
    },
    commonMistakes: [
      {
        en: 'Calling `WiFiClientSecure::setInsecure()` or embedding cloud admin keys directly in ESP32 firmware.',
        th: 'ใช้ `setInsecure()` ข้ามการตรวจ TLS หรือฝังคีย์แอดมินของฐานข้อมูลไว้ในเฟิร์มแวร์',
      },
      {
        en: 'Dropping all session readings when Wi-Fi disconnects instead of buffering locally and syncing upon recovery.',
        th: 'ทิ้งข้อมูลทันทีที่ Wi-Fi หลุด แทนที่จะเก็บลงคิวชั่วคราวแล้วส่งต่อเมื่อเชื่อมกลับได้',
      },
    ],
    practicalExercise: {
      en: 'In Tuning & Faults, switch to "Offline" (or click "Drop Connection"), let 5+ samples buffer, then switch back to "Home Wi-Fi" and watch the buffer flush and synchronize in the Dashboard!',
      th: 'ในแผง Tuning & Faults สลับเป็น "Offline" หรือกด "Drop Connection" รอให้ข้อมูลสะสมในบัฟเฟอร์ 5+ รายการ แล้วสลับกลับเป็น "Home Wi-Fi" เพื่อดูการซิงก์อัตโนมัติใน Dashboard',
    },
    arduinoCode: `// Stage 12: GENU-Flex Wi-Fi HTTPS Telemetry + BLE v1 Frame (Educational Simulation)
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <BLEDevice.h>
#include <BLEServer.h>

// Verified GENU-Flex BLE v1 UUIDs (docs/esp32-c3-ble.md)
#define GENU_SVC_UUID  "6e400001-b5a3-f393-e0a9-e50e24dcca9e"
#define GENU_CHAR_UUID "6e400003-b5a3-f393-e0a9-e50e24dcca9e"

// Build JSON matching POST /api/iot/readings (torqueNm=null, simulated=true for lab)
String buildTelemetryJson(const char* devId, uint32_t seq, float angleDeg, int reps, int batPct) {
  char buf[256];
  snprintf(buf, sizeof(buf),
    "{\\"deviceId\\":\\"%s\\",\\"firmwareVersion\\":\\"3.0.0-edu\\",\\"readings\\":[{\\"sequence\\":%lu,"
    "\\"kneeAngleDeg\\":%.1f,\\"torqueNm\\":null,\\"repCount\\":%d,\\"batteryPercent\\":%d,\\"simulated\\":true}]}",
    devId, (unsigned long)seq, angleDeg, reps, batPct);
  return String(buf);
}`,
  },
  {
    id: 'stage-13-assembly',
    number: 13,
    title: {
      en: '13. Complete GENU-Flex Assembly',
      th: '13. การประกอบ GENU-Flex ครบชุด',
    },
    recommendedView: 'exploded',
    focusComponentIds: ['enclosure-shell', 'knee-mechanism', 'straps-assembly', 'resistance-knob'],
    demoCaption: {
      en: 'Inspect how the 155 × 38 × 42 mm (proposed educational) 3D-printed enclosure mounts onto the lateral brace upright with straps, hinge alignment, and strain-relieved sensor cables.',
      th: 'ดูโครงสร้างการประกอบกล่องพิมพ์ 3 มิติ (ขนาดอ้างอิง 155 × 38 × 42 มม.) เข้ากับแกนข้อพับเข่า สายรัดต้นขา/หน้าแข้ง และการเดินสายเซนเซอร์อย่างเป็นระเบียบ',
    },
    objectives: [
      {
        en: 'Verify mechanical alignment of the knee brace hinge axis with the anatomical femoral condyle axis.',
        th: 'ตรวจสอบการวางแกนหมุนข้อพับให้ตรงกับแนวแกนข้อเข่าทางกายวิภาค',
      },
      {
        en: 'Pack the 18650 cell, TP4056, Buck-Boost, ESP32-C3, and OLED inside the 3D-printed enclosure with safe thermal & RF clearance.',
        th: 'จัดวางแบต 18650, TP4056, Buck-Boost, ESP32-C3 และ OLED ในกล่องพิมพ์ 3 มิติอย่างปลอดภัยและไม่บังสายอากาศ',
      },
    ],
    components: [
      { en: '3D-Printed Enclosure (proposed 155 × 38 × 42 mm)', th: 'กล่องพิมพ์ 3 มิติ (ขนาดอ้างอิง 155 × 38 × 42 มม.)' },
      { en: 'Dual-Upright Knee Rehab Frame & Hinge', th: 'โครงเฟรมข้อพับฟื้นฟูข้อเข่า' },
      { en: 'Thigh & Shin Velcro Straps', th: 'สายรัดต้นขาและหน้าแข้ง' },
      { en: '12-Level Mechanical Resistance Assembly', th: 'ชุดกลไกปรับแรงต้าน 12 ระดับ' },
    ],
    wiringExplanation: {
      en: 'Use flexible 26–28 AWG silicone wire for the remote Thigh and Shin MPU6050 harnesses with a service loop at the knee hinge so repetitive flexion never fatigues solder joints.',
      th: 'ใช้สายซิลิโคนอ่อน 26–28 AWG พร้อมเผื่อห่วงโค้งตรงจุดพับเข่าสำหรับเดินสายไปยัง MPU6050 ต้นขาและหน้าแข้ง เพื่อป้องกันจุดบัดกรีขาดเมื่อพับเข่าซ้ำ ๆ',
    },
    pinoutSummary: [
      'Proposed internal bay: 155 × 38 × 42 mm (PLA/PETG)',
      'OLED viewport + GPIO3 button + USB-C slot + Slide Switch cutout',
    ],
    algorithmExplanation: {
      en: 'After physical assembly, perform a two-point check: verify 0° full extension after calibration and check 90° against a goniometer to verify mounting offset compensation and AS5600 Level 1..12 detent alignment.',
      th: 'หลังประกอบเสร็จให้ตรวจสอบ 2 จุด: เหยียดขาตรง 0° หลังสอบเทียบ และงอเข่าที่ 90° เทียบกับไม้โปรแทรกเตอร์วัดมุมข้อต่อ (Goniometer) พร้อมตรวจตำแหน่งปุ่มหมุนระดับ 1–12',
    },
    commonMistakes: [
      {
        en: 'Pinching thin I2C sensor wires inside the hinge gear or running rigid solid-core wire across the bending knee joint.',
        th: 'หนีบสาย I2C ในกลไกข้อพับหรือใช้สายแกนแข็งเดินข้ามจุดพับเข่าจนสายหักใน',
      },
      {
        en: 'Blocking the USB-C charging slot or placing the 18650 cell loose without mechanical retention.',
        th: 'วางแบต 18650 หลวมไม่มีแท่นยึด หรือปิดบังช่องเสียบชาร์จ USB-C ของ TP4056',
      },
    ],
    practicalExercise: {
      en: 'Click "Explode" in the bottom viewbar to open the Wire-by-Wire Assembly Inspector and step through all 5 subsystems (Power, I2C, AD0, I/O, Battery ADC).',
      th: 'กดปุ่ม "แยกชิ้นส่วน (Explode)" ที่แถบด้านล่างเพื่อเปิดคู่มือไล่สายทีละเส้นครบทั้ง 5 ระบบย่อย',
    },
    arduinoCode: `// Stage 13: Pre-Assembly Hardware Self-Test Checklist
#include <Wire.h>

void runSelfTest() {
  const uint8_t addrs[] = {0x68, 0x69, 0x36, 0x3C};
  const char* names[]   = {"MPU6050 Thigh", "MPU6050 Shin", "AS5600 Rotary", "OLED SSD1306"};
  Serial.println("=== GENU-Flex Post-Assembly Self-Test ===");
  for (int i = 0; i < 4; i++) {
    Wire.beginTransmission(addrs[i]);
    bool ok = (Wire.endTransmission() == 0);
    Serial.printf("  [%s] %-14s (0x%02X)\\n", ok ? "PASS" : "FAIL", names[i], addrs[i]);
  }
}`,
  },
  {
    id: 'stage-14-dashboard',
    number: 14,
    title: {
      en: '14. Real-Time Dashboard',
      th: '14. แดชบอร์ดติดตามผลแบบเรียลไทม์',
    },
    recommendedView: 'interactive',
    focusComponentIds: ['oled-ssd1306', 'esp32-c3'],
    demoCaption: {
      en: 'Open the Live Rehabilitation Dashboard to visualize live knee angle, velocity, acceleration, repetition history, ROM per repetition, and honest metric provenance.',
      th: 'เปิดแดชบอร์ดฟื้นฟูข้อเข่าแบบเรียลไทม์เพื่อดูกราฟมุมเข่า ความเร็วเชิงมุม ความเร่งเชิงมุม ประวัติรอบ และช่วงการเคลื่อนไหว (ROM) ต่อรอบ',
    },
    objectives: [
      {
        en: 'Track real-time kinematic metrics: current/min/max angle, ROM, angular velocity, angular acceleration, and rep history.',
        th: 'ติดตามค่าจลนศาสตร์แบบเรียลไทม์: มุมปัจจุบัน/ต่ำสุด/สูงสุด, ROM, ความเร็วเชิงมุม, ความเร่งเชิงมุม และประวัติรอบ',
      },
      {
        en: 'Clearly label Measured (simulated hardware), Derived (filtered), and Unavailable (`torqueNm: null`) metrics.',
        th: 'ระบุที่มาของค่าอย่างโปร่งใสระหว่างค่าที่วัดได้ (จำลอง), ค่าที่คำนวณอนุพันธ์ และค่าที่ไม่มีเซนเซอร์ (`torqueNm: null`)',
      },
    ],
    components: [
      { en: 'Live Telemetry Stream (JSON + BLE v1 Hex)', th: 'สตรีมข้อมูล Telemetry (JSON + BLE v1 Hex)' },
      { en: '5 Real-Time SVG Kinematics Charts', th: 'กราฟ SVG แบบเรียลไทม์ 5 ชุด' },
    ],
    wiringExplanation: {
      en: 'The browser dashboard receives deterministic state updates synchronized with the 3D scene and OLED — no external paid API or production database writes occur.',
      th: 'แดชบอร์ดรับข้อมูลจำลองที่ซิงก์กับฉาก 3 มิติและจอ OLED ในเบราว์เซอร์โดยตรง ไม่ต้องใช้ API แบบเสียเงินและไม่เขียนข้อมูลลงฐานข้อมูลจริง',
    },
    pinoutSummary: [
      'Charts: Angle(t), ω(t), α(t), Rep History, ROM/Rep',
      'Scientific boundary: No EMG, force, torque, or calorie claims',
    ],
    algorithmExplanation: {
      en: 'Range of Motion is computed strictly as `ROM = maxAngle - minAngle` (matching `tsuna-n/GENU-Flex/docs/dashboard-layout.md`). Velocity `ω = dθ/dt` and acceleration `α = dω/dt` use light exponential smoothing to suppress finite-difference noise.',
      th: 'คำนวณ ROM = มุมสูงสุด − มุมต่ำสุด (ตรงตามเอกสาร GENU-Flex) ส่วนความเร็วเชิงมุมและควาเร่งเชิงมุมผ่านการกรองความถี่ต่ำเล็กน้อยเพื่อลดการกระโดดจากอนุพันธ์เชิงตัวเลข',
    },
    commonMistakes: [
      {
        en: 'Displaying fabricated quadriceps/hamstring % activation, muscle torque, or calorie counters from IMU + rotary dial sensors alone.',
        th: 'สร้างตัวเลข % การทำงานของกล้ามเนื้อ แรงบิด หรือแคลอรีขึ้นมาแสดงทั้งที่ไม่มีเซนเซอร์วัดแรงหรือ EMG',
      },
    ],
    practicalExercise: {
      en: 'Click "📊 Dashboard" in the bottom control bar while Auto Demo runs for 3+ repetitions and inspect all 5 real-time charts plus the live JSON & 18-byte BLE v1 telemetry preview.',
      th: 'กดปุ่ม "📊 Dashboard" ขณะเปิด Auto Demo ให้ครบอย่างน้อย 3 รอบ เพื่อดูกราฟทั้ง 5 ชุดและตัวอย่างแพ็กเก็ต JSON + BLE v1 18 ไบต์',
    },
    arduinoCode: `// Stage 14: Streaming Structured Telemetry for Live Rehabilitation Dashboard
void printDashboardCsv(uint32_t ms, float angleDeg, float velDegS, float accDegS2,
                       int reps, int level, int batPct) {
  // Format readable in Serial Plotter / Web Dashboard (no fabricated torque/EMG)
  Serial.printf("T=%lu,ANG=%.1f,VEL=%.1f,ACC=%.1f,REP=%d,LVL=%d,BAT=%d,TORQUE=null\\n",
                (unsigned long)ms, angleDeg, velDegS, accDegS2, reps, level, batPct);
}`,
  },
  {
    id: 'stage-15-final-exercise',
    number: 15,
    title: {
      en: '15. Final Interactive Exercise',
      th: '15. แบบฝึกหัดโต้ตอบครบวงจร',
    },
    recommendedView: 'interactive',
    focusComponentIds: ['human-leg', 'resistance-knob', 'oled-ssd1306', 'calib-button'],
    demoCaption: {
      en: 'Put everything together: calibrate at 0°, dial your target resistance level (1–12), start a guided rehabilitation session, test offline recovery, and review your full ROM analytics!',
      th: 'รวมทุกองค์ความรู้: สอบเทียบที่ 0° ปรับแรงต้าน 1–12 เริ่มเซสชันการฝึก ลองทดสอบระบบออฟไลน์-ซิงก์กลับ แล้วสรุปผล ROM บนแดชบอร์ด',
    },
    objectives: [
      {
        en: 'Execute a complete end-to-end calibration → exercise → telemetry → recovery workflow.',
        th: 'ปฏิบัติครบขั้นตอนตั้งแต่สอบเทียบ → ออกกำลังกาย → ส่งข้อมูล → ทดสอบการกู้คืนสัญญาณ',
      },
      {
        en: 'Verify every safety and scientific honesty boundary of the GENU-Flex system.',
        th: 'ตรวจสอบความปลอดภัยด้านไฟฟ้าและขอบเขตความถูกต้องทางวิทยาศาสตร์ของระบบ GENU-Flex',
      },
    ],
    components: [
      { en: 'Full Assembled GENU-Flex Hardware & 3D Leg', th: 'ชุด GENU-Flex ประกอบสมบูรณ์พร้อมขา 3 มิติ' },
      { en: 'Interactive Controls, OLED & Live Dashboard', th: 'แผงควบคุม จอ OLED และแดชบอร์ดเรียลไทม์' },
    ],
    wiringExplanation: {
      en: 'Verify all 4 I2C devices ACK cleanly (0x68, 0x69, 0x36, 0x3C), USB-C charger is unplugged during battery operation, and GPIO6 LED pulses steadily while the session runs.',
      th: 'ตรวจให้แน่ใจว่าอุปกรณ์ I2C ทั้ง 4 ตัวตอบ ACK ครบ (0x68, 0x69, 0x36, 0x3C) ไม่ได้เสียบชาร์จ USB-C ขณะเปิดเครื่อง และไฟ LED ที่ GPIO6 กะพริบจังหวะปกติขณะฝึก',
    },
    pinoutSummary: [
      'Complete verified pinout: GPIO4/5 I2C · GPIO3 Calib · GPIO6 LED · GPIO0 VBAT',
    ],
    algorithmExplanation: {
      en: 'The complete firmware integrates a 20 Hz sensor acquisition & complementary filter loop, hysteresis repetition detector, 5 Hz OLED & GPIO6 state machine, and 1 Hz buffered HTTPS/BLE telemetry task.',
      th: 'เฟิร์มแวร์สมบูรณ์รวมลูปอ่านเซนเซอร์และ Complementary Filter ที่ 20 Hz, ตัวนับรอบแบบ Hysteresis, จอ OLED + LED State Machine และระบบส่ง/บัฟเฟอร์ข้อมูล HTTPS/BLE ที่ 1 Hz เข้าด้วยกัน',
    },
    commonMistakes: [
      {
        en: 'Forgetting to stop/save the session or neglecting to turn the slide switch OFF before plugging in the TP4056 USB-C cable.',
        th: 'ลืมกดจบเซสชัน หรือลืมปิดสวิตช์เลื่อนก่อนเสียบสายชาร์จ USB-C เข้าบอร์ด TP4056',
      },
    ],
    practicalExercise: {
      en: 'Challenge: (1) Set Knee to 0° & press Calibrate; (2) Set Resistance Knob to Level 6; (3) Click Start Exercise & complete 5 full reps (drag the 3D leg or use Auto Demo); (4) Drop Wi-Fi mid-session and reconnect to watch local buffer sync; (5) Open Dashboard to inspect your per-rep ROM chart!',
      th: 'ภารกิจท้าทาย: (1) ปรับเข่า 0° แล้วกดสอบเทียบ (2) หมุนปุ่มแรงต้านไปที่ระดับ 6 (3) กดเริ่มฝึกและทำครบ 5 ครั้ง (ลากขา 3 มิติหรือใช้ Auto Demo) (4) ลองตัดสัญญาณ Wi-Fi แล้วต่อใหม่ดูการซิงก์ (5) เปิด Dashboard ดูกราฟ ROM ต่อรอบ!',
    },
    arduinoCode: `// Stage 15: Complete Integrated GENU-Flex Educational Firmware (ESP32-C3)
// Libraries: Wire, Adafruit_MPU6050, Adafruit_GFX, Adafruit_SSD1306, WiFi, HTTPClient
#include <Wire.h>
#include <WiFi.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

constexpr int PIN_SDA = 4, PIN_SCL = 5, PIN_BTN = 3, PIN_LED = 6, PIN_VBAT = 0;
constexpr uint8_t ADDR_THIGH = 0x68, ADDR_SHIN = 0x69, ADDR_AS5600 = 0x36, ADDR_OLED = 0x3C;

Adafruit_MPU6050 mpuThigh, mpuShin;
Adafruit_SSD1306 oled(128, 64, &Wire, -1);

float kneeAngleDeg = 0.0f, zeroOffsetDeg = 0.0f;
uint16_t repCount = 0;
uint8_t repPhase = 0;
uint32_t repStartMs = 0, lastLoopMs = 0, lastOledMs = 0;

bool readAs5600Level(int &rawOut, int &lvlOut) {
  Wire.beginTransmission(ADDR_AS5600);
  Wire.write(0x0B);
  if (Wire.endTransmission(false) != 0 || Wire.requestFrom(ADDR_AS5600, uint8_t(3)) != 3) return false;
  uint8_t st = Wire.read(), hi = Wire.read(), lo = Wire.read();
  if (!(st & 0x20) || (st & 0x18)) return false;
  rawOut = ((hi & 0x0F) << 8) | lo;
  lvlOut = constrain((int)((rawOut * 360.0f / 4096.0f) / 30.0f) + 1, 1, 12);
  return true;
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_BTN, INPUT_PULLUP);
  pinMode(PIN_LED, OUTPUT);
  Wire.begin(PIN_SDA, PIN_SCL, 100000);
  Wire.setTimeOut(10);
  mpuThigh.begin(ADDR_THIGH, &Wire);
  mpuShin.begin(ADDR_SHIN, &Wire);
  oled.begin(SSD1306_SWITCHCAPVCC, ADDR_OLED);
  Serial.println("[GENU-Flex] Ready (Educational Dual-IMU + AS5600 + OLED)");
}

void loop() {
  uint32_t now = millis();
  if (now - lastLoopMs < 50) return; // 20 Hz
  float dt = (now - lastLoopMs) / 1000.0f;
  lastLoopMs = now;

  sensors_event_t a1, g1, t1, a2, g2, t2;
  mpuThigh.getEvent(&a1, &g1, &t1);
  mpuShin.getEvent(&a2, &g2, &t2);
  float relAcc = (atan2f(a2.acceleration.x, a2.acceleration.z) -
                  atan2f(a1.acceleration.x, a1.acceleration.z)) * 57.2958f - zeroOffsetDeg;
  float relGyro = (g2.gyro.y - g1.gyro.y) * 57.2958f;
  kneeAngleDeg = constrain(0.96f * (kneeAngleDeg + relGyro * dt) + 0.04f * relAcc, -10.0f, 180.0f);

  int rawAs = 0, level = 1;
  bool asOk = readAs5600Level(rawAs, level);
  int batPct = constrain((int)roundf(((analogReadMilliVolts(PIN_VBAT) * 2.0f / 1000.0f) - 3.0f) / 1.2f * 100.0f), 0, 100);

  if (now - lastOledMs >= 150) {
    lastOledMs = now;
    oled.clearDisplay();
    oled.setTextColor(SSD1306_WHITE);
    oled.setCursor(0, 0);
    oled.printf("GENU-FLEX\\nANGLE: %d DEG\\nREP: %02d/15\\nLEVEL: %02d\\nBAT: %d%%",
                (int)roundf(kneeAngleDeg), repCount, asOk ? level : 0, batPct);
    oled.display();
  }
  digitalWrite(PIN_LED, (now / 500) % 2);
}`,
  },
]

export const GENUFLEX_TH_PINOUT: Array<[string, string, string, string]> = [
  ['GPIO 4', 'บัส I2C SDA (MPU1, MPU2, AS5600, OLED)', 'สายข้อมูล I2C ร่วม 100 kHz (ตรงกับโค้ด GENU-Flex)', '#ea7a28'],
  ['GPIO 5', 'บัส I2C SCL (MPU1, MPU2, AS5600, OLED)', 'สายสัญญาณนาฬิกา I2C ร่วม 100 kHz', '#d69e18'],
  ['AD0 (MPU1)', 'GND (MPU6050 ต้นขา)', 'กำหนดแอดเดรส I2C เป็น 0x68', '#24324a'],
  ['AD0 (MPU2)', '3.3V (MPU6050 หน้าแข้ง)', 'กำหนดแอดเดรส I2C เป็น 0x69 ป้องกันแอดเดรสชนกัน', '#825bc4'],
  ['GPIO 3', 'ปุ่มสอบเทียบ (Tactile) → GND', 'INPUT_PULLUP กดเพื่อตั้งค่าศูนย์ 0° (Debounce 50 ms)', '#2d70c4'],
  ['GPIO 6', 'ตัวต้านทาน 220 Ω → LED สถานะ → GND', 'LED แสดงสถานะระบบ (Boot/Calib/Run/Error)', '#2fa066'],
  ['GPIO 0', 'วงจรแบ่งแรงดัน 100 kΩ / 100 kΩ (VBAT/2)', 'ADC1 เสริมสำหรับวัดระดับแบตเตอรี่ 18650 (+C 0.1 µF)', '#26a586'],
  ['3V3 / GND', 'เอาต์พุต Buck-Boost 3.3V & กราวด์ร่วม', 'ไฟเรกูเลต 3.3V (จาก 18650→TP4056→สวิตช์→3.3V)', '#d64a3a'],
]

export const GENUFLEX_TH_EXAMPLE: string[] = [
  'เริ่มระบบ I2C ที่ขา <code>GPIO 4</code> (SDA) และ <code>GPIO 5</code> (SCL) ความเร็ว 100 kHz พร้อม <code>Wire.setTimeOut(10)</code> เพื่อสแกนอุปกรณ์ทั้ง 4 ตัว: <code>0x68</code> (MPU6050 ต้นขา), <code>0x69</code> (MPU6050 หน้าแข้ง), <code>0x36</code> (AS5600) และ <code>0x3C</code> (OLED SSD1306)',
  'คำนวณมุมเอียงของต้นขาและหน้าแข้งพร้อมชดเชยองศาการติดตั้ง แล้วหาค่ามุมงอเข่าสัมพัทธ์ผ่าน Complementary Filter (น้ำหนัก Gyro <code>α = 0.96</code>)',
  'อ่านรีจิสเตอร์ <code>0x0B</code> ของ AS5600 ตรวจบิตสถานะแม่เหล็ก <code>MD=1, ML=0, MH=0</code> แล้วแปลงค่า 12 บิต (0–4095) แบบรองรับการวนรอบเป็นระดับแรงต้าน 1–12 โดยไม่แอบอ้างเป็นค่าแรงบิด',
  'ใช้ State Machine พร้อม Hysteresis และเวลาครบรอบ ≥500 ms ในการนับจำนวนครั้ง พร้อมอัปเดตหน้าจอ 3D OLED, LED สถานะ และส่ง/บัฟเฟอร์ Telemetry แบบจำลอง',
]

export const GENUFLEX_TH_SPECS: Array<[string, string]> = [
  ['ไมโครคอนโทรลเลอร์', 'ESP32-C3 Super Mini (16 ขา, RISC-V 160 MHz, 3.3V, 4 MB Flash)'],
  ['เซนเซอร์วัดมุมเข่า', '2× MPU6050 GY-521 (ต้นขา 0x68 AD0=GND · หน้าแข้ง 0x69 AD0=3.3V)'],
  ['เซนเซอร์ระดับแรงต้าน', 'AS5600 (0x36) + แม่เหล็กขั้วข้างบนแกนปุ่มหมุน 12 ระดับ (วัดตำแหน่ง ไม่ใช่วัดแรง)'],
  ['จอแสดงผล & LED', 'OLED SSD1306 0.96" 128×64 (0x3C) + LED สถานะ (GPIO6 + 220 Ω)'],
  ['ปุ่มกด & วัดแบต', 'ปุ่มสอบเทียบ GPIO3 (INPUT_PULLUP) · วงจรแบ่งแรงดัน 100k/100k ที่ GPIO0'],
  ['ภาคจ่ายไฟพกพา', '18650 (3.0–4.2V) → TP4056 USB-C (DW01A) → สวิตช์ 2 ขา → Buck-Boost 3.3V'],
  ['ขนาดกล่องอ้างอิง', '155 × 38 × 42 มม. (ขนาดอ้างอิงเพื่อการศึกษา — คลัง GENU-Flex ยังไม่ล็อก CAD)'],
  ['การเชื่อมต่อ IoT', 'Home Wi-Fi / Client Wi-Fi (HTTPS JSON) / BLE v1 18-byte / โหมดออฟไลน์คิว 60 ชุด'],
]

export const GENUFLEX_REF_LESSON: RawRefLesson = {
  id: 'genu-flex',
  title: 'GENU-Flex — Smart Knee Rehabilitation',
  cardTitle: '22. GENU-Flex<br />Knee Rehab',
  thumb: 'genuflex',
  heading: 'GENU-Flex — Smart Knee Rehabilitation',
  lede: 'Build a smart knee rehabilitation device using <code>ESP32-C3</code>, dual <code>MPU6050</code> IMUs (<code>0x68</code>/<code>0x69</code>), an <code>AS5600</code> magnetic rotary dial sensor (<code>0x36</code>), live 3D <code>SSD1306 OLED</code>, and real-time Wi-Fi/BLE telemetry.',
  features: [
    ['chip', '<strong>ESP32-C3 Super Mini</strong> on <code>GPIO4</code> (SDA) & <code>GPIO5</code> (SCL) polling dual MPU6050 + AS5600 + OLED'],
    ['sensor', '<strong>Relative Dual-IMU Kinematics</strong> with complementary filter, mounting compensation & wraparound'],
    ['knob', '<strong>AS5600 12-Level Dial</strong> reading 12-bit rotary position (MD/ML/MH checked — never faking torque)'],
    ['wifi', '<strong>3 IoT Modes</strong>: Home Wi-Fi, Client Wi-Fi + BLE v1 18-byte frame, and Offline RAM ring-buffer sync'],
  ],
  pinout: [
    ['GPIO 4', 'I2C SDA Bus (MPU1, MPU2, AS5600, OLED)', 'Shared 100 kHz I2C data line (matches GENU-Flex firmware).', '#ea7a28'],
    ['GPIO 5', 'I2C SCL Bus (MPU1, MPU2, AS5600, OLED)', 'Shared 100 kHz I2C clock line (check module pull-ups).', '#d69e18'],
    ['AD0 (MPU1)', 'GND (Thigh MPU6050)', 'Straps Thigh IMU to I2C address <code>0x68</code>.', '#24324a'],
    ['AD0 (MPU2)', '3.3V (Shin MPU6050)', 'Straps Shin IMU to I2C address <code>0x69</code> (no collision).', '#825bc4'],
    ['GPIO 3', 'Calibration Push Button → GND', '<code>INPUT_PULLUP</code> zeroing baseline (50 ms debounce).', '#2d70c4'],
    ['GPIO 6', '220 Ω → Status LED → GND', 'State-machine LED (Power, Calib, Run, Conn, Error).', '#2fa066'],
    ['GPIO 0', '100 kΩ / 100 kΩ VBAT Divider (+0.1 µF)', 'Optional ADC1 battery voltage monitor (V_bat / 2).', '#26a586'],
    ['3V3 / GND', '3.3V Buck-Boost VOUT & Common GND', 'Regulated 3.3 V rail from 18650 → TP4056 → Switch → Buck-Boost.', '#d64a3a'],
  ],
  example: [
    'Initialize shared I2C on <code>GPIO 4</code> (SDA) & <code>GPIO 5</code> (SCL) at 100 kHz with <code>Wire.setTimeOut(10)</code> and verify ACKs at <code>0x68</code>, <code>0x69</code>, <code>0x36</code>, and <code>0x3C</code>.',
    'Compute relative flexion angle from Thigh (<code>0x68</code>) and Shin (<code>0x69</code>) IMUs using orientation compensation and a complementary filter (<code>α = 0.96</code>).',
    'Read AS5600 register <code>0x0B</code> (verifying <code>MD=1</code>, <code>ML=0</code>, <code>MH=0</code>) and map 12-bit rotary position with wraparound handling into mechanical resistance Levels 1–12.',
    'Detect valid repetitions via a hysteresis state machine (≥500 ms cycle), render real-time 3D OLED telemetry, and buffer/sync simulated JSON + BLE v1 packets across Wi-Fi/Offline modes.',
  ],
  specs: [
    ['MCU', 'ESP32-C3 Super Mini (16-pin RISC-V, 160 MHz, 3.3 V, 4 MB Flash)'],
    ['Knee Kinematics', '2× MPU6050 GY-521 (Thigh 0x68 AD0=GND · Shin 0x69 AD0=3.3V)'],
    ['Resistance Dial', 'AS5600 (0x36) + Diametric Magnet (12-bit position → Levels 1–12, NOT torque)'],
    ['Display & LED', 'OLED SSD1306 0.96" 128×64 (0x3C) + Status LED (GPIO6 + 220 Ω)'],
    ['Controls & ADC', 'Calibration Button (GPIO3 INPUT_PULLUP) · Optional 100k/100k VBAT (GPIO0)'],
    ['Power Circuit', '18650 → Protected TP4056 USB-C → 2-Pin Switch → 3.3V Buck-Boost (≥600 mA)'],
    ['Enclosure (Edu)', 'Proposed internal 155 × 38 × 42 mm (unverified in upstream GENU-Flex CAD)'],
    ['IoT Telemetry', 'Home Wi-Fi / Client Wi-Fi HTTPS JSON (torqueNm: null) + BLE v1 + Offline queue'],
  ],
  params: [
    { key: 'alphaPct', label: 'Complementary filter α (%)', type: 'range', value: 96, min: 80, max: 99, step: 1, unit: '%' },
    { key: 'repHighDeg', label: 'Rep flexion target', type: 'range', value: 72, min: 50, max: 110, step: 2, unit: '°' },
    { key: 'repLowDeg', label: 'Rep extension threshold', type: 'range', value: 22, min: 10, max: 40, step: 2, unit: '°' },
    { key: 'sampleHz', label: 'Sampling frequency', type: 'range', value: 20, min: 10, max: 100, step: 10, unit: 'Hz' },
  ],
  code: `// GENU-Flex — Smart Knee Rehabilitation (ESP32-C3 Educational Firmware)
// Aligns I2C (GPIO4/5), AS5600 (0x36 reg 0x0B) & JSON telemetry with tsuna-n/GENU-Flex
#include <Wire.h>
#include <WiFi.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const int PIN_SDA = 4, PIN_SCL = 5;
const int PIN_CALIB_BTN = 3, PIN_STATUS_LED = 6, PIN_VBAT_ADC = 0;

const float FILTER_ALPHA = {{alphaPct}} / 100.0f;
const float REP_HIGH_DEG = {{repHighDeg}}.0f;
const float REP_LOW_DEG  = {{repLowDeg}}.0f;
const int   SAMPLE_HZ    = {{sampleHz}};

Adafruit_MPU6050 mpuThigh; // 0x68 (AD0 -> GND)
Adafruit_MPU6050 mpuShin;  // 0x69 (AD0 -> 3.3V)
Adafruit_SSD1306 oled(128, 64, &Wire, -1); // 0x3C

float kneeDeg = 0.0f, zeroOffset = 0.0f;
uint16_t repCount = 0;
uint8_t repPhase = 0;
uint32_t lastSampleMs = 0, repStartMs = 0;

bool readAs5600(int &raw12, int &level) {
  Wire.beginTransmission(0x36);
  Wire.write(0x0B); // STATUS + RAW_ANGLE (GENU-Flex verified register)
  if (Wire.endTransmission(false) != 0 || Wire.requestFrom((uint8_t)0x36, (uint8_t)3) != 3) return false;
  uint8_t st = Wire.read(), hi = Wire.read(), lo = Wire.read();
  if (!(st & 0x20) || (st & 0x18)) return false; // Require MD=1, reject ML/MH
  raw12 = ((hi & 0x0F) << 8) | lo;
  level = constrain((int)((raw12 * 360.0f / 4096.0f) / 30.0f) + 1, 1, 12);
  return true;
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_CALIB_BTN, INPUT_PULLUP);
  pinMode(PIN_STATUS_LED, OUTPUT);
  Wire.begin(PIN_SDA, PIN_SCL, 100000);
  Wire.setTimeOut(10);
  mpuThigh.begin(0x68, &Wire);
  mpuShin.begin(0x69, &Wire);
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  Serial.println("[ESP32-C3] GENU-Flex ready @ 115200 baud (0x68, 0x69, 0x36, 0x3C)");
}

void loop() {
  uint32_t now = millis();
  if (now - lastSampleMs < (uint32_t)(1000 / SAMPLE_HZ)) return;
  float dt = (now - lastSampleMs) / 1000.0f;
  lastSampleMs = now;

  sensors_event_t a1, g1, t1, a2, g2, t2;
  mpuThigh.getEvent(&a1, &g1, &t1);
  mpuShin.getEvent(&a2, &g2, &t2);

  float accRel = (atan2f(a2.acceleration.x, a2.acceleration.z) -
                  atan2f(a1.acceleration.x, a1.acceleration.z)) * 57.2958f - zeroOffset;
  if (digitalRead(PIN_CALIB_BTN) == LOW) zeroOffset += accRel;

  float gyroRel = (g2.gyro.y - g1.gyro.y) * 57.2958f;
  kneeDeg = constrain(FILTER_ALPHA * (kneeDeg + gyroRel * dt) + (1.0f - FILTER_ALPHA) * accRel, -10.0f, 180.0f);

  if (repPhase == 0 && kneeDeg <= REP_LOW_DEG) { repPhase = 1; repStartMs = now; }
  else if (repPhase == 1 && kneeDeg >= REP_HIGH_DEG) repPhase = 2;
  else if (repPhase == 2 && kneeDeg <= REP_LOW_DEG && (now - repStartMs) >= 500) { repCount++; repPhase = 1; repStartMs = now; }

  int asRaw = 0, level = 0;
  readAs5600(asRaw, level);
  int batPct = constrain((int)roundf(((analogReadMilliVolts(PIN_VBAT_ADC) * 2.0f / 1000.0f) - 3.0f) / 1.2f * 100.0f), 0, 100);

  oled.clearDisplay();
  oled.setTextColor(SSD1306_WHITE);
  oled.setCursor(0, 0);
  oled.printf("GENU-FLEX\\nANGLE: %d DEG\\nREP: %02d/15\\nLEVEL: %02d\\nBAT: %d%%",
              (int)roundf(kneeDeg), repCount, level, batPct);
  oled.display();
  digitalWrite(PIN_STATUS_LED, (now / 500) % 2);
  Serial.printf("ANG=%.1f REP=%u AS5600=%d(L%d) BAT=%d%%\\n", kneeDeg, repCount, asRaw, level, batPct);
}`,
  callouts: [
    { anchor: 'esp32-c3', icon: 'chip', title: 'ESP32-C3 Super Mini', body: '16-pin RISC-V · I2C GPIO4/5', x: 0.14, y: 0.25, w: 196, side: 'left' },
    { anchor: 'mpu6050-thigh', icon: 'sensor', title: 'MPU6050 Thigh (0x68)', body: 'AD0→GND lateral femur IMU', x: 0.14, y: 0.55, w: 204, side: 'left' },
    { anchor: 'mpu6050-shin', icon: 'sensor', title: 'MPU6050 Shin (0x69)', body: 'AD0→3.3V lateral tibia IMU', x: 0.84, y: 0.65, w: 204, side: 'right' },
    { anchor: 'as5600', icon: 'knob', title: 'AS5600 + 12-Lvl Knob', body: '0x36 rotary position (not torque)', x: 0.84, y: 0.35, w: 210, side: 'right' },
  ],
  sim: 'genu-flex',
  cardW: 282,
}

/**
 * SmartGrip — Complete Bilingual (English + Thai) Educational Curriculum,
 * Arduino-ESP32 3.x Examples, Pinout, Specifications, and Reference Lesson Payload.
 */

import type { RawRefLesson } from './referenceLessonsData.d.ts'
import type { SmartGripViewMode } from '../engine/smartGripSim.ts'

export interface BilingualText {
  en: string
  th: string
}

export interface SmartGripSection {
  id: string
  number: number
  title: BilingualText
  recommendedView: SmartGripViewMode
  focusComponentIds: string[]
  highlightGroup: 'all' | 'fsr' | 'rgb' | 'motor' | 'button' | 'power' | 'enclosure'
  demoCaption: BilingualText
  objectives: BilingualText[]
  components: BilingualText[]
  wiringExplanation: BilingualText
  commonMistakes: BilingualText[]
  practicalExercise: BilingualText
  arduinoCode: string
}

export function pickLang(text: BilingualText, lang: string): string {
  return lang === 'th' ? text.th : text.en
}

export const SMARTGRIP_META = {
  id: 'smartgrip',
  refId: 'smartgrip',
  title: {
    en: 'SmartGrip — Smart Hand Grip Trainer',
    th: 'SmartGrip — อุปกรณ์ฝึกแรงบีบมืออัจฉริยะ',
  },
  cardTitle: {
    en: '21. SmartGrip<br />Grip Trainer',
    th: '21. SmartGrip<br />ฝึกแรงบีบมือ',
  },
  category: {
    en: 'Advanced / Healthcare IoT',
    th: 'ขั้นสูง / IoT เพื่อสุขภาพ',
  },
  difficulty: {
    en: 'Advanced',
    th: 'ขั้นสูง',
  },
  description: {
    en: 'Build an interactive hand-grip monitoring device using ESP32-C3, force sensors, RGB feedback and a vibration motor.',
    th: 'สร้างอุปกรณ์ติดตามแรงบีบมือแบบโต้ตอบด้วย ESP32-C3 เซนเซอร์วัดแรงกด FSR ไฟแสดงผล RGB และมอเตอร์สั่นสะเทือน',
  },
  medicalDisclaimer: {
    en: 'Educational prototype: FSR readings show relative grip effort (%) and are not medically calibrated force measurements (N / kgf).',
    th: 'ต้นแบบเพื่อการศึกษา: ค่าจากเซนเซอร์ FSR แสดงระดับความพยายามในการบีบแบบสัมพัทธ์ (%) ไม่ใช่เครื่องวัดแรงทางการแพทย์ที่สอบเทียบหน่วยนิวตันหรือกิโลกรัมแรง',
  },
  simulatorNotice: {
    en: 'Behavioral Simulator: Parameters in the Arduino C++ sketch drive the deterministic browser model directly; arbitrary C++ edits are not compiled to RISC-V machine code in the browser.',
    th: 'โหมดจำลองเชิงพฤติกรรม: ค่าพารามิเตอร์ในโค้ด Arduino C++ จะส่งผลต่อแบบจำลองในเบราว์เซอร์โดยตรง ไม่ได้คอมไพล์เป็นเฟิร์มแวร์ RISC-V จริงในเบราว์เซอร์',
  },
}

/**
 * Full SmartGrip Arduino-ESP32 3.x sketch template with inline editable tokens.
 * Compatible with ESP32-C3 Super Mini + Arduino-ESP32 core 3.x (analogWrite / LEDC).
 */
export const SMARTGRIP_COMPLETE_CODE_TEMPLATE = `// SmartGrip — Smart Hand Grip Trainer (ESP32-C3 Super Mini · Arduino-ESP32 3.x)
const int PIN_FSR[3] = {0, 1, 3};       // ADC1_CH0, CH1, CH3 (3.3V -> FSR -> ADC -> 10k -> GND)
const int PIN_R = 4, PIN_G = 5, PIN_B = 6; // Common-Anode RGB LED via 220 Ohm each
const int PIN_MOTOR = 7;                // GPIO7 -> 100 Ohm -> AO3400 Gate (100k to GND)
const int PIN_CAL = 10;                 // Calibration tactile button -> GND (INPUT_PULLUP)

const int GREEN_MIN = {{greenMin}};     // 35–79% -> Green LED
const int RED_MIN = {{redMin}};         // 80–100% -> Red LED + Vibration motor
const int HYST = {{hysteresis}};        // Hysteresis (%) prevents zone chatter
const float ALPHA = 0.{{smoothPct}};    // EMA smoothing factor (0.28)
const bool COMMON_ANODE = true;         // Active-LOW PWM sinks current into GPIO

float smoothed[3] = {0, 0, 0};
float baseline[3] = {120, 140, 105};
int zone = 0;                           // 0=Blue, 1=Green, 2=Red
int reps = 0, peakGrip = 0;
bool squeezing = false;
unsigned long lastCalMs = 0, gripStartMs = 0;

void writeRgb(uint8_t r, uint8_t g, uint8_t b) {
  analogWrite(PIN_R, COMMON_ANODE ? 255 - r : r);
  analogWrite(PIN_G, COMMON_ANODE ? 255 - g : g);
  analogWrite(PIN_B, COMMON_ANODE ? 255 - b : b);
}

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);             // 0..4095 on ESP32-C3 ADC1
  pinMode(PIN_R, OUTPUT);
  pinMode(PIN_G, OUTPUT);
  pinMode(PIN_B, OUTPUT);
  pinMode(PIN_MOTOR, OUTPUT);
  digitalWrite(PIN_MOTOR, LOW);         // Keep AO3400 MOSFET OFF at boot
  pinMode(PIN_CAL, INPUT_PULLUP);
  Serial.println("[ESP32-C3] SmartGrip Ready");
}

void loop() {
  // 1. Read & smooth all 3 FSR voltage dividers
  float pctSum = 0;
  const float weight[3] = {0.35f, 0.40f, 0.25f};
  for (int i = 0; i < 3; i++) {
    int raw = analogRead(PIN_FSR[i]);
    smoothed[i] = ALPHA * raw + (1.0f - ALPHA) * smoothed[i];
    float span = max(400.0f, 3760.0f - baseline[i]);
    float pct = constrain(((smoothed[i] - baseline[i]) / span) * 100.0f, 0.0f, 100.0f);
    pctSum += pct * weight[i];
  }
  int grip = (int)roundf(pctSum);
  if (grip > peakGrip) peakGrip = grip;

  // 2. Debounced baseline calibration on GPIO10
  if (digitalRead(PIN_CAL) == LOW && millis() - lastCalMs > 300) {
    for (int i = 0; i < 3; i++) baseline[i] = smoothed[i];
    lastCalMs = millis();
    Serial.println("[CAL] Zero baseline updated");
  }

  // 3. Hysteresis zone feedback (Blue -> Green -> Red + Vibration)
  if (zone == 2 && grip < RED_MIN - HYST) zone = (grip >= GREEN_MIN - HYST) ? 1 : 0;
  else if (zone == 1 && grip >= RED_MIN) zone = 2;
  else if (zone == 1 && grip < GREEN_MIN - HYST) zone = 0;
  else if (zone == 0 && grip >= RED_MIN) zone = 2;
  else if (zone == 0 && grip >= GREEN_MIN) zone = 1;

  if (zone == 0) writeRgb(0, 96, 255);        // Blue (0–34%)
  else if (zone == 1) writeRgb(24, 230, 108); // Green (35–79%)
  else writeRgb(255, 42, 32);                 // Red (80–100%)
  digitalWrite(PIN_MOTOR, zone == 2 ? HIGH : LOW);

  // 4. Debounced repetition detection
  if (!squeezing && grip >= GREEN_MIN) { squeezing = true; gripStartMs = millis(); }
  if (squeezing && grip <= max(5, GREEN_MIN - HYST * 2)) {
    if (millis() - gripStartMs >= 180) reps++;
    squeezing = false;
  }

  Serial.printf("FSR=[%d,%d,%d] Grip=%d%% Peak=%d%% Reps=%d\\n",
    (int)smoothed[0], (int)smoothed[1], (int)smoothed[2], grip, peakGrip, reps);
  delay(50);
}`

export const SMARTGRIP_SECTIONS: SmartGripSection[] = [
  {
    id: 'meet-smartgrip',
    number: 1,
    title: { en: '1. Meet SmartGrip', th: '1. รู้จักกับ SmartGrip' },
    recommendedView: 'assembled',
    focusComponentIds: ['enclosure-front', 'eva-pad-1', 'esp32-c3', 'rgb-led'],
    highlightGroup: 'enclosure',
    demoCaption: {
      en: 'Inspect the assembled handheld grip trainer with contoured EVA finger pads, top RGB diffuser, calibration button, and power slide switch.',
      th: 'สำรวจตัวเครื่อง SmartGrip ที่ประกอบสมบูรณ์พร้อมแผ่นรองนิ้ว EVA ช่องกระจายแสง RGB ด้านบน ปุ่มสอบเทียบ และสวิตช์เปิด-ปิด',
    },
    objectives: [
      {
        en: 'Understand the system architecture of a handheld Healthcare IoT grip rehabilitation trainer.',
        th: 'เข้าใจสถาปัตยกรรมระบบของอุปกรณ์ฝึกแรงบีบมือ IoT เพื่อการฟื้นฟูสุขภาพ',
      },
      {
        en: 'Identify how 3 force-sensitive resistors, RGB light, and haptic vibration form a closed biofeedback loop.',
        th: 'ระบุวิธีที่เซนเซอร์ FSR 3 ตัว ไฟ RGB และมอเตอร์สั่นทำงานร่วมกันเป็นระบบป้อนกลับแบบเรียลไทม์',
      },
    ],
    components: [
      { en: 'ESP32-C3 Super Mini (16-pin RISC-V MCU)', th: 'บอร์ด ESP32-C3 Super Mini (16 ขา, RISC-V)' },
      { en: '3D-printed split grip enclosure + contoured EVA grip pads', th: 'เคสพิมพ์ 3 มิติแบบประกบ + แผ่นรองนิ้ว EVA' },
      { en: '3× Round FSR sensors, 4-pin RGB LED, 3V coin vibration motor', th: 'เซนเซอร์ FSR ทรงกลม 3 ตัว, ไฟ RGB 4 ขา, มอเตอร์สั่นแบบเหรียญ 3V' },
      { en: '18650 Li-ion cell, TP4056 USB-C, Slide Switch, 3.3V Buck-Boost', th: 'แบตเตอรี่ 18650, บอร์ดชาร์จ TP4056, สวิตช์เลื่อน, ตัวแปลงไฟ 3.3V Buck-Boost' },
    ],
    wiringExplanation: {
      en: 'SmartGrip separates sensing (GPIO0/1/3), visual feedback (GPIO4/5/6), safe high-current actuation (GPIO7 via AO3400 MOSFET), calibration input (GPIO10), and regulated 3.3 V battery power so the ESP32-C3 never faces overvoltage or motor current overload.',
      th: 'SmartGrip แยกวงจรรับแรงกด (GPIO0/1/3) ไฟแสดงผล (GPIO4/5/6) การขับมอเตอร์อย่างปลอดภัย (GPIO7 ผ่าน AO3400 MOSFET) ปุ่มตั้งค่าเริ่มต้น (GPIO10) และภาคจ่ายไฟ 3.3V คงที่ ออกจากกันอย่างเป็นระบบ',
    },
    commonMistakes: [
      {
        en: 'Treating raw FSR readings as medical-grade Newtons or kgf without a load cell — FSRs only measure relative effort (%).',
        th: 'นำค่าดิบจาก FSR ไปอ้างอิงเป็นแรงทางการแพทย์ (นิวตัน/กก.) โดยตรง — FSR เหมาะกับการวัดระดับความพยายามสัมพัทธ์ (%) เท่านั้น',
      },
      {
        en: 'Placing the ESP32-C3 ceramic antenna directly against the metal 18650 cell instead of keeping clearance at the top/front.',
        th: 'วางเสาอากาศเซรามิกของ ESP32-C3 แนบติดตัวถังโลหะของแบตเตอรี่ 18650 ซึ่งจะลดสัญญาณไร้สาย',
      },
    ],
    practicalExercise: {
      en: 'Switch between Assembled and Exploded views, click at least 4 internal components to inspect their specs and pin connections, then start a test squeeze.',
      th: 'สลับระหว่างมุมมอง Assembled และ Exploded คลิกดูอุปกรณ์ภายในอย่างน้อย 4 ชิ้นเพื่อตรวจดูขาต่อสาย จากนั้นทดลองบีบจำลอง',
    },
    arduinoCode: `// Section 1: ESP32-C3 Super Mini Pin Allocation Check
const int FSR1 = 0, FSR2 = 1, FSR3 = 3; // ADC1 channels (skips strapping GPIO2)
const int RGB_R = 4, RGB_G = 5, RGB_B = 6;
const int MOTOR_GATE = 7;
const int CAL_BTN = 10;                 // Skips strapping GPIO8 & GPIO9

void setup() {
  Serial.begin(115200);
  Serial.println("SmartGrip System Architecture Ready (ESP32-C3)");
}
void loop() { delay(1000); }`,
  },
  {
    id: 'understand-fsr',
    number: 2,
    title: { en: '2. Understand FSR force sensors', th: '2. ทำความเข้าใจเซนเซอร์วัดแรงกด FSR' },
    recommendedView: 'exploded',
    focusComponentIds: ['fsr-1', 'fsr-2', 'fsr-3', 'eva-pad-1', 'eva-pad-2', 'eva-pad-3'],
    highlightGroup: 'fsr',
    demoCaption: {
      en: 'Press the 3D EVA finger pads or adjust FSR1–FSR3 sliders to watch FSR resistance drop non-linearly as grip force increases.',
      th: 'กดแผ่นรองนิ้ว 3 มิติหรือปรับสไลเดอร์ FSR1–FSR3 เพื่อสังเกตค่าความต้านทานที่ลดลงแบบไม่เป็นเชิงเส้นเมื่อแรงกดเพิ่มขึ้น',
    },
    objectives: [
      {
        en: 'Explain how interdigitated carbon traces inside a polymer thick-film FSR lower resistance under force.',
        th: 'อธิบายหลักการทำงานของลายคาร์บอนภายในแผ่น FSR ที่ทำให้ความต้านทานลดลงเมื่อถูกกด',
      },
      {
        en: 'Recognize why EVA foam distribution pads improve repeatability across Index, Middle, and Ring fingers.',
        th: 'เข้าใจว่าทำไมแผ่นโฟม EVA จึงช่วยกระจายแรงกดให้สม่ำเสมอทั่วเซนเซอร์นิ้วชี้ นิ้วกลาง และนิ้วนาง',
      },
    ],
    components: [
      { en: '3× Round FSR402-style force sensors (18.3 mm active zone)', th: 'เซนเซอร์ FSR ทรงกลม 3 ตัว (พื้นที่รับแรง 18.3 มม.)' },
      { en: '3× Contoured EVA foam pressure-distribution pads', th: 'แผ่นรองนิ้วโฟม EVA กระจายแรงกด 3 ชิ้น' },
    ],
    wiringExplanation: {
      en: 'FSR sensors are non-polarized two-terminal resistive devices. One pin connects to regulated 3.3 V; the second pin feeds the ADC divider node. Keep solder joints brief or use crimp connectors because high heat melts the polyester tail.',
      th: 'FSR เป็นตัวต้านทานเปลี่ยนค่าตามแรงกดที่ไม่มีขั้ว ขาหนึ่งต่อเข้าไฟ 3.3V และอีกขาต่อเข้าจุดแบ่งแรงดัน ADC ควรใช้หัวต่อแบบย้ำ (crimp) แทนการบัดกรีนาน ๆ เพราะแผ่นฟิล์มละลายง่าย',
    },
    commonMistakes: [
      {
        en: 'Bending the FSR flexible tail sharply at 90°, which cracks the printed silver ink conductors.',
        th: 'พับหางสายแพของ FSR หักมุม 90 องศา จนลายหมึกนำไฟฟ้าด้านในขาด',
      },
      {
        en: 'Applying point loads directly to the rim of the sensing circle instead of distributing load with an EVA puck.',
        th: 'กดลงตรงขอบเซนเซอร์แทนการกระจายแรงผ่านแผ่นรอง EVA ทำให้ค่าที่อ่านได้ไม่สม่ำเสมอ',
      },
    ],
    practicalExercise: {
      en: 'Press only the Index finger (FSR1) pad in Interactive View and compare individual finger % vs combined weighted grip %.',
      th: 'ลองกดเฉพาะนิ้วชี้ (FSR1) ในมุมมอง Interactive แล้วเปรียบเทียบค่า % ของแต่ละนิ้วกับค่าแรงบีบรวม',
    },
    arduinoCode: `// Section 2: Estimating FSR Resistance from 12-bit ADC
const int PIN_FSR1 = 0;
const float R_PULLDOWN = 10000.0f; // 10 kOhm pull-down

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
}

void loop() {
  int adc = analogRead(PIN_FSR1);
  float v = (adc / 4095.0f) * 3.3f;
  float rFsr = (v > 0.01f) ? R_PULLDOWN * (3.3f - v) / v : 2000000.0f;
  Serial.printf("ADC=%d  V=%.2fV  R_FSR=%.0f Ohm\\n", adc, v, rFsr);
  delay(150);
}`,
  },
  {
    id: 'voltage-dividers',
    number: 3,
    title: { en: '3. Build voltage dividers', th: '3. สร้างวงจรแบ่งแรงดัน (Voltage Divider)' },
    recommendedView: 'wiring',
    focusComponentIds: ['fsr-1', 'fsr-2', 'fsr-3', 'res-10k-1', 'res-10k-2', 'res-10k-3'],
    highlightGroup: 'fsr',
    demoCaption: {
      en: 'Trace each 3.3V → FSR → ADC node → 10 kΩ → GND branch in Complete Wiring View.',
      th: 'ไล่เส้นทางวงจร 3.3V → FSR → จุดอ่าน ADC → 10 kΩ → GND ทั้ง 3 ช่องในมุมมอง Complete Wiring',
    },
    objectives: [
      {
        en: 'Convert variable FSR resistance into a 0–3.3 V analog voltage readable by the ESP32-C3 ADC.',
        th: 'แปลงการเปลี่ยนแปลงความต้านทานของ FSR เป็นแรงดันแอนะล็อก 0–3.3V ที่ขา ADC อ่านได้',
      },
      {
        en: 'Select a 10 kΩ pull-down resistor (Brown-Black-Orange-Gold) to maximize mid-grip voltage sensitivity.',
        th: 'เลือกตัวต้านทานพูลดาวน์ 10 kΩ (น้ำตาล-ดำ-ส้ม-ทอง) เพื่อให้ได้ช่วงแรงดันที่ละเอียดที่สุดช่วงบีบปานกลาง',
      },
    ],
    components: [
      { en: '3× Round FSR sensors', th: 'เซนเซอร์ FSR ทรงกลม 3 ตัว' },
      { en: '3× 10 kΩ ¼W resistors (Brown–Black–Orange–Gold)', th: 'ตัวต้านทาน 10 kΩ จำนวน 3 ตัว (แถบสี น้ำตาล-ดำ-ส้ม-ทอง)' },
    ],
    wiringExplanation: {
      en: 'Each finger channel uses an independent voltage divider: 3.3 V → FSR → ADC junction → 10 kΩ → GND. FSR1 taps GPIO0, FSR2 taps GPIO1, and FSR3 taps GPIO3. With no press, the 10 kΩ pulls the ADC cleanly near 0 V.',
      th: 'แต่ละนิ้วใช้วงจรแบ่งแรงดันแยกอิสระ: 3.3V → FSR → จุดต่อ ADC → 10 kΩ → GND โดย FSR1 ต่อ GPIO0, FSR2 ต่อ GPIO1 และ FSR3 ต่อ GPIO3 เมื่อไม่กด 10 kΩ จะดึงแรงดันลงใกล้ 0V',
    },
    commonMistakes: [
      {
        en: 'Sharing one 10 kΩ resistor across all three FSRs — this couples all three fingers into a single node.',
        th: 'ใช้ตัวต้านทาน 10 kΩ ตัวเดียวร่วมกันทั้ง 3 FSR ทำให้สัญญาณทั้ง 3 นิ้วยุ่งปนกันและแยกนิ้วไม่ได้',
      },
      {
        en: 'Connecting the FSR divider to 5 V instead of 3.3 V, which exceeds the ESP32-C3 3.3 V ADC limit.',
        th: 'ต่อวงจรแบ่งแรงดันเข้าไฟ 5V แทน 3.3V ซึ่งเกินพิกัดขา ADC ของ ESP32-C3 และอาจทำให้ชิปเสียหาย',
      },
    ],
    practicalExercise: {
      en: 'In Complete Wiring View, click each 10 kΩ resistor (R1–R3) to highlight its divider wire to GPIO0, GPIO1, and GPIO3.',
      th: 'ในมุมมอง Complete Wiring คลิกที่ตัวต้านทาน 10 kΩ แต่ละตัว (R1–R3) เพื่อดูไฮไลต์สายสัญญาณไปยัง GPIO0, GPIO1 และ GPIO3',
    },
    arduinoCode: `// Section 3: Verify All Three 10 kOhm Voltage Dividers
const int PINS[3] = {0, 1, 3}; // FSR1=GPIO0, FSR2=GPIO1, FSR3=GPIO3

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
}

void loop() {
  for (int i = 0; i < 3; i++) {
    int raw = analogRead(PINS[i]);
    float volts = raw * (3.3f / 4095.0f);
    Serial.printf("FSR%d(GPIO%d)=%4d (%.2fV)  ", i + 1, PINS[i], raw, volts);
  }
  Serial.println();
  delay(120);
}`,
  },
  {
    id: 'read-analog',
    number: 4,
    title: { en: '4. Read analog signals', th: '4. อ่านสัญญาณแอนะล็อกและกรองสัญญาณรบกวน' },
    recommendedView: 'interactive',
    focusComponentIds: ['esp32-c3', 'fsr-1', 'fsr-2', 'fsr-3'],
    highlightGroup: 'fsr',
    demoCaption: {
      en: 'Watch live 12-bit ADC values (0–4095) smooth out via exponential moving average (EMA) as you squeeze.',
      th: 'ดูค่า ADC 12 บิต (0–4095) แบบเรียลไทม์ที่ผ่านตัวกรอง EMA เพื่อลดการกระเพื่อมของสัญญาณขณะบีบ',
    },
    objectives: [
      {
        en: 'Configure ESP32-C3 12-bit ADC1 channels (GPIO0, GPIO1, GPIO3) that remain reliable even if Wi-Fi/BLE is enabled later.',
        th: 'ตั้งค่าขา ADC1 ความละเอียด 12 บิต (GPIO0, GPIO1, GPIO3) บน ESP32-C3 ซึ่งทำงานได้เสถียรแม้เปิด Wi-Fi/BLE',
      },
      {
        en: 'Apply Exponential Moving Average (EMA) filtering to eliminate ADC jitter while keeping response snappy.',
        th: 'ประยุกต์ใช้ตัวกรอง Exponential Moving Average (EMA) เพื่อลดสัญญาณรบกวนโดยยังคงการตอบสนองที่รวดเร็ว',
      },
    ],
    components: [
      { en: 'ESP32-C3 Super Mini (ADC1_CH0, CH1, CH3)', th: 'ESP32-C3 Super Mini (ช่อง ADC1_CH0, CH1, CH3)' },
      { en: '3× FSR voltage divider channels', th: 'วงจรแบ่งแรงดัน FSR ทั้ง 3 ช่อง' },
    ],
    wiringExplanation: {
      en: 'GPIO0 (ADC1_CH0), GPIO1 (ADC1_CH1), and GPIO3 (ADC1_CH3) sit adjacent along the right header of the ESP32-C3 Super Mini. Notice GPIO2 is intentionally skipped because it is a boot strapping pin.',
      th: 'GPIO0, GPIO1 และ GPIO3 อยู่เรียงกันบนแถวขาด้านขวาของ ESP32-C3 Super Mini โดยจงใจเว้น GPIO2 เพราะเป็นขา Strapping ที่อาจกระทบการบูต',
    },
    commonMistakes: [
      {
        en: 'Using GPIO2 (strapping pin) or GPIO5 (ADC2, conflicts with Wi-Fi) for analog force inputs.',
        th: 'เลือกใช้ GPIO2 (ขา Strapping) หรือ GPIO5 (ADC2 ที่ชนกับ Wi-Fi) สำหรับรับสัญญาณแอนะล็อก',
      },
      {
        en: 'Using an overly small EMA alpha (e.g. 0.02) which causes sluggish grip tracking and missed fast reps.',
        th: 'ตั้งค่าสัมประสิทธิ์ EMA ต่ำเกินไป (เช่น 0.02) ทำให้ค่าตอบสนองช้าและนับจำนวนครั้งการบีบพลาด',
      },
    ],
    practicalExercise: {
      en: 'Click the inline smoothing parameter in the Code Panel to adjust ALPHA and observe how quickly the smoothed grip bar reacts to sudden squeezes.',
      th: 'คลิกที่ค่าพารามิเตอร์การกรองสัญญาณในหน้าต่างโค้ดแล้วทดสอบบีบเร็ว ๆ เพื่อดูความแตกต่างของความเร็วในการตอบสนอง',
    },
    arduinoCode: `// Section 4: EMA Sensor Smoothing on ESP32-C3 ADC1
const int PIN_FSR[3] = {0, 1, 3};
const float ALPHA = 0.28f;
float ema[3] = {0, 0, 0};

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
}

void loop() {
  for (int i = 0; i < 3; i++) {
    int raw = analogRead(PIN_FSR[i]);
    ema[i] = ALPHA * raw + (1.0f - ALPHA) * ema[i];
  }
  Serial.printf("Smoothed: %.0f, %.0f, %.0f\\n", ema[0], ema[1], ema[2]);
  delay(40);
}`,
  },
  {
    id: 'configure-rgb',
    number: 5,
    title: { en: '5. Configure RGB feedback', th: '5. ตั้งค่าไฟแสดงผล RGB แบบ Common-Anode' },
    recommendedView: 'wiring',
    focusComponentIds: ['rgb-led', 'res-220-r', 'res-220-g', 'res-220-b', 'esp32-c3'],
    highlightGroup: 'rgb',
    demoCaption: {
      en: 'Inspect the Common-Anode 4-pin RGB LED with dedicated 220 Ω current-limiting resistors on GPIO4 (R), GPIO5 (G), and GPIO6 (B).',
      th: 'ตรวจสอบไฟ RGB LED 4 ขาแบบ Common-Anode พร้อมตัวต้านทานจำกัดกระแส 220 Ω แยกทุกสีบน GPIO4 (R), GPIO5 (G) และ GPIO6 (B)',
    },
    objectives: [
      {
        en: 'Wire a 4-pin Common-Anode RGB LED with one 220 Ω series resistor per color cathode.',
        th: 'ต่อหลอด RGB LED 4 ขาแบบ Common-Anode โดยใช้ตัวต้านทาน 220 Ω แยกแต่ละขาแคโทด (R, G, B)',
      },
      {
        en: 'Understand active-LOW PWM inversion (duty = 255 - brightness) for Common-Anode LEDs and threshold hysteresis.',
        th: 'เข้าใจการกลับค่า PWM แบบ Active-LOW (duty = 255 - brightness) สำหรับ Common-Anode และการใช้ Hysteresis กันไฟกะพริบ',
      },
    ],
    components: [
      { en: '1× 4-pin 5 mm RGB LED (Common-Anode default)', th: 'หลอด RGB LED 5 มม. 4 ขา (ค่าเริ่มต้น Common-Anode)' },
      { en: '3× 220 Ω ¼W resistors (Red–Red–Brown–Gold)', th: 'ตัวต้านทาน 220 Ω จำนวน 3 ตัว (แถบสี แดง-แดง-น้ำตาล-ทอง)' },
    ],
    wiringExplanation: {
      en: 'Connect the longest pin (Common Anode +) directly to the regulated 3.3 V rail. Connect R cathode → 220 Ω → GPIO4, G cathode → 220 Ω → GPIO5, and B cathode → 220 Ω → GPIO6. Pulling a GPIO LOW sinks ~1.5–6 mA safely.',
      th: 'ต่อขาที่ยาวที่สุด (Common Anode +) เข้ากับไฟ 3.3V ส่วนขา R, G, B ต่อผ่านตัวต้านทาน 220 Ω แยกกันไปยัง GPIO4, GPIO5 และ GPIO6 ตามลำดับ เมื่อขา GPIO เป็น LOW กระแสจะไหลครบวงจรอย่างปลอดภัย',
    },
    commonMistakes: [
      {
        en: 'Using only one 220 Ω resistor on the common anode pin — red has a lower forward voltage (~2.0 V) and steals current, dimming green and blue.',
        th: 'ใส่ตัวต้านทาน 220 Ω ตัวเดียวที่ขา Common — ทำให้สีแดงซึ่งมีแรงดันตกคร่อมต่ำกว่าดึงกระแสไปหมดจนสีเขียวและน้ำเงินหรี่ลง',
      },
      {
        en: 'Forgetting to invert PWM values for Common-Anode LEDs, which turns colors upside-down (writing 255 turns the LED OFF!).',
        th: 'ลืมกลับค่า PWM สำหรับหลอด Common-Anode ทำให้สีแสดงผลสลับด้าน (ส่งค่า 255 หลอดกลับดับ)',
      },
    ],
    practicalExercise: {
      en: 'Drag the Master Grip slider across 0% → 35% → 80% and verify Blue (0–34%), Green (35–79%), and Red (80–100%) transitions with hysteresis.',
      th: 'เลื่อนสไลเดอร์แรงบีบผ่าน 0% → 35% → 80% แล้วสังเกตการเปลี่ยนสี น้ำเงิน (0–34%), เขียว (35–79%), แดง (80–100%) พร้อมช่วง Hysteresis',
    },
    arduinoCode: `// Section 5: Common-Anode RGB Zone Feedback (GPIO4, GPIO5, GPIO6)
const int PIN_R = 4, PIN_G = 5, PIN_B = 6;
const bool COMMON_ANODE = true;

void setRgb(uint8_t r, uint8_t g, uint8_t b) {
  analogWrite(PIN_R, COMMON_ANODE ? 255 - r : r);
  analogWrite(PIN_G, COMMON_ANODE ? 255 - g : g);
  analogWrite(PIN_B, COMMON_ANODE ? 255 - b : b);
}

void setup() {
  pinMode(PIN_R, OUTPUT); pinMode(PIN_G, OUTPUT); pinMode(PIN_B, OUTPUT);
}

void loop() {
  setRgb(0, 96, 255);   delay(700); // Blue: light grip (0-34%)
  setRgb(24, 230, 108); delay(700); // Green: target zone (35-79%)
  setRgb(255, 42, 32);  delay(700); // Red: peak effort (80-100%)
}`,
  },
  {
    id: 'drive-motor',
    number: 6,
    title: { en: '6. Drive a vibration motor safely', th: '6. ขับมอเตอร์สั่นอย่างปลอดภัยด้วย MOSFET' },
    recommendedView: 'wiring',
    focusComponentIds: ['mosfet-ao3400', 'res-100', 'res-100k', 'diode-1n5819', 'coin-motor', 'esp32-c3'],
    highlightGroup: 'motor',
    demoCaption: {
      en: 'Inspect the low-side AO3400 N-MOSFET stage, 100 Ω gate resistor, 100 kΩ pull-down, and 1N5819 Schottky flyback diode protecting GPIO7.',
      th: 'ตรวจสอบวงจรขับมอเตอร์ด้วย AO3400 N-MOSFET ตัวต้านทาน 100 Ω, 100 kΩ และไดโอดกันไฟย้อน 1N5819 ที่ป้องกันขา GPIO7',
    },
    objectives: [
      {
        en: 'Explain why a 70–90 mA coin vibration motor must NEVER be driven directly by an ESP32-C3 GPIO pin.',
        th: 'อธิบายได้ว่าทำไมห้ามต่อมอเตอร์สั่น (กินกระแส 70–90 mA) เข้าขา GPIO ของ ESP32-C3 โดยตรง',
      },
      {
        en: 'Wire an AO3400 logic-level N-MOSFET low-side switch with gate resistor, pull-down resistor, and reverse-biased 1N5819 flyback diode.',
        th: 'ต่อวงจรสวิตช์ Low-side ด้วย AO3400 N-MOSFET พร้อมตัวต้านทาน 100 Ω, 100 kΩ และไดโอด 1N5819 แบบไบแอสกลับ',
      },
    ],
    components: [
      { en: '1× AO3400 Logic-Level N-MOSFET (SOT-23, Vgs(th) ≈ 1.0 V)', th: 'AO3400 N-MOSFET ชนิด Logic-Level (SOT-23)' },
      { en: '1× 100 Ω gate resistor + 1× 100 kΩ gate pull-down resistor', th: 'ตัวต้านทาน 100 Ω (เกต) + 100 kΩ (พูลดาวน์)' },
      { en: '1× 1N5819 Schottky flyback diode + 1× 3V coin vibration motor', th: 'ไดโอดชอตต์กี 1N5819 + มอเตอร์สั่นแบบเหรียญ 3V' },
    ],
    wiringExplanation: {
      en: 'GPIO7 → 100 Ω → AO3400 Gate; 100 kΩ from Gate → GND keeps the motor OFF during boot. AO3400 Source → GND; Drain → Motor (−). Motor (+) connects to the regulated 3.3 V rail. Place 1N5819 across the motor with its silver cathode band toward +3.3 V.',
      th: 'ต่อ GPIO7 → 100 Ω → ขา Gate ของ AO3400 และต่อ 100 kΩ จาก Gate ลง GND เพื่อกันมอเตอร์หมุนเองตอนบูต ต่อขา Source ลง GND ขา Drain เข้าขั้วลบมอเตอร์ ขั้วบวกมอเตอร์เข้าไฟ 3.3V และคร่อม 1N5819 โดยหันแถบสีเงิน (Cathode) ไปทาง +3.3V',
    },
    commonMistakes: [
      {
        en: 'Connecting the vibration motor directly to GPIO7 — exceeds pin current limit and injects inductive voltage spikes into the MCU.',
        th: 'ต่อมอเตอร์สั่นเข้าขา GPIO7 โดยตรง — เกินพิกัดกระแสของขาและเกิดแรงดันไฟกระชากย้อนทำลายชิป',
      },
      {
        en: 'Installing the 1N5819 diode backwards (cathode to Drain) — creates a direct dead short across the 3.3 V rail as soon as the MOSFET switches ON!',
        th: 'ใส่ไดโอด 1N5819 กลับด้าน (แถบเงินไปทาง Drain) — จะเกิดไฟฟ้าลัดวงจรทันทีที่ MOSFET เปิดทำงาน!',
      },
      {
        en: 'Omitting the 100 kΩ Gate-to-GND pull-down resistor, causing the motor to buzz uncontrollably while ESP32-C3 resets.',
        th: 'ลืมใส่ตัวต้านทาน 100 kΩ จาก Gate ลง GND ทำให้มอเตอร์สั่นค้างขณะบอร์ดรีเซ็ต',
      },
    ],
    practicalExercise: {
      en: 'Squeeze above 80% to watch GPIO7 drive the AO3400 gate HIGH, energize the coin motor, then release below 76% to observe the 1N5819 flyback clamping pulse.',
      th: 'บีบให้เกิน 80% เพื่อดู GPIO7 สั่งงาน AO3400 ให้มอเตอร์สั่น จากนั้นปล่อยต่ำกว่า 76% เพื่อสังเกตจังหวะไดโอด 1N5819 ดูดซับไฟย้อน',
    },
    arduinoCode: `// Section 6: Safe Low-Side MOSFET Vibration Motor Control
const int PIN_MOTOR_GATE = 7; // Via 100 Ohm to AO3400 Gate (100k to GND)

void setup() {
  pinMode(PIN_MOTOR_GATE, OUTPUT);
  digitalWrite(PIN_MOTOR_GATE, LOW); // Safe OFF state
}

void loop() {
  // Short 250ms haptic pulse when peak threshold is reached
  digitalWrite(PIN_MOTOR_GATE, HIGH);
  delay(250);
  digitalWrite(PIN_MOTOR_GATE, LOW); // 1N5819 clamps inductive kickback
  delay(1250);
}`,
  },
  {
    id: 'calibrate-sensors',
    number: 7,
    title: { en: '7. Calibrate sensors', th: '7. สอบเทียบค่าเริ่มต้น (Baseline Calibration)' },
    recommendedView: 'interactive',
    focusComponentIds: ['calib-button', 'esp32-c3', 'fsr-1', 'fsr-2', 'fsr-3'],
    highlightGroup: 'button',
    demoCaption: {
      en: 'Click the 3D Calibration Button (or press Calibrate in the bench bar) to zero out resting EVA foam preload on GPIO10.',
      th: 'คลิกปุ่มสอบเทียบบนโมเดล 3 มิติ (หรือปุ่ม Calibrate) เพื่อบันทึกค่าแรงกดตั้งต้นของโฟม EVA ผ่านขา GPIO10',
    },
    objectives: [
      {
        en: 'Wire a 4-pin tactile switch to GPIO10 using the ESP32-C3 internal pull-up resistor (INPUT_PULLUP).',
        th: 'ต่อสวิตช์กดติดปล่อยดับ 4 ขาเข้ากับ GPIO10 โดยใช้ตัวต้านทานพูลอัปภายในชิป (INPUT_PULLUP)',
      },
      {
        en: 'Capture resting baseline ADC offsets after debouncing so EVA grip preload reads as a clean 0%.',
        th: 'จับค่าฐาน ADC ตั้งต้นพร้อมตัดสัญญาณเด้งของปุ่ม (Debounce) เพื่อให้แรงกดค้างจากโฟม EVA อ่านค่าเป็น 0% อย่างแม่นยำ',
      },
    ],
    components: [
      { en: '1× 4-pin 6×6 mm tactile push button', th: 'ปุ่มกด Tactile 4 ขา ขนาด 6×6 มม. 1 ตัว' },
      { en: 'ESP32-C3 GPIO10 (INPUT_PULLUP) + GND', th: 'ขา GPIO10 ของ ESP32-C3 (INPUT_PULLUP) และ GND' },
    ],
    wiringExplanation: {
      en: 'Wire one side of the 4-pin tactile button to GPIO10 and the opposite switched pair to GND. Because pairs on each side are internally shorted, always wire across the switch bridge (diagonally across pins 1 & 3).',
      th: 'ต่อขาหนึ่งของปุ่มกด 4 ขาเข้ากับ GPIO10 และขาฝั่งตรงข้ามลง GND โดยแนะนำให้ต่อแบบทแยงมุมเพื่อให้มั่นใจว่าผ่านหน้าสัมผัสสวิตช์จริง ไม่ได้ต่อลงคู่ขาที่เชื่อมถึงกันอยู่แล้ว',
    },
    commonMistakes: [
      {
        en: 'Connecting GPIO10 and GND to two legs that are permanently joined inside the 4-pin switch — GPIO10 stays stuck LOW.',
        th: 'ต่อ GPIO10 และ GND เข้ากับคู่ขาที่เชื่อมถึงกันอยู่แล้วภายในปุ่ม 4 ขา ทำให้ปุ่มเหมือนถูกกดค้างตลอดเวลา',
      },
      {
        en: 'Calibrating while squeezing hard, which raises the baseline offset and makes light grips unreadable.',
        th: 'กดปุ่มสอบเทียบขณะที่ยังออกแรงบีบค้างไว้ ทำให้ค่าฐานสูงผิดปกติและวัดแรงบีบเบาไม่ได้',
      },
    ],
    practicalExercise: {
      en: 'Set a slight resting preload (~10%) on the FSR sliders, press the 3D Calibration Button, and verify normalized Grip % zeroes cleanly to 0%.',
      th: 'ลองปรับแรงกดค้างไว้เล็กน้อย (~10%) จากนั้นกดปุ่ม Calibration บนโมเดล 3 มิติ แล้วตรวจสอบว่าค่า Grip % ถูกรีเซ็ตเป็น 0%',
    },
    arduinoCode: `// Section 7: Debounced Baseline Calibration on GPIO10
const int PIN_CAL = 10;
const int PIN_FSR[3] = {0, 1, 3};
int baseline[3] = {0, 0, 0};
unsigned long pressStart = 0;

void setup() {
  Serial.begin(115200);
  pinMode(PIN_CAL, INPUT_PULLUP); // HIGH idle, LOW when pressed
}

void loop() {
  if (digitalRead(PIN_CAL) == LOW) {
    if (pressStart == 0) pressStart = millis();
    if (millis() - pressStart >= 50) { // 50ms debounce
      for (int i = 0; i < 3; i++) baseline[i] = analogRead(PIN_FSR[i]);
      Serial.printf("Calibrated: [%d, %d, %d]\\n", baseline[0], baseline[1], baseline[2]);
      while (digitalRead(PIN_CAL) == LOW) delay(10);
      pressStart = 0;
    }
  } else {
    pressStart = 0;
  }
}`,
  },
  {
    id: 'assemble-power',
    number: 8,
    title: { en: '8. Assemble the power circuit', th: '8. ประกอบวงจรภาคจ่ายไฟแบตเตอรี่อย่างปลอดภัย' },
    recommendedView: 'wiring',
    focusComponentIds: ['battery-18650', 'tp4056', 'slide-switch', 'buck-boost-3v3'],
    highlightGroup: 'power',
    demoCaption: {
      en: 'Trace the safe power chain: 18650 (3.0–4.2V) → Protected TP4056 → ON/OFF Slide Switch → 3.3V Buck-Boost → Common 3.3V & GND bus.',
      th: 'ไล่วงจรจ่ายไฟที่ปลอดภัย: แบตเตอรี่ 18650 → บอร์ดป้องกัน TP4056 → สวิตช์เปิด-ปิด → ตัวแปลงไฟ 3.3V Buck-Boost → รางไฟ 3.3V และกราวด์ร่วม',
    },
    objectives: [
      {
        en: 'Route an 18650 Li-ion cell through a protected TP4056 module (DW01A + FS8205A) and a 3.3 V buck-boost regulator.',
        th: 'ต่อวงจรแบตเตอรี่ลิเธียม 18650 ผ่านบอร์ดป้องกัน TP4056 และตัวควบคุมแรงดัน 3.3V Buck-Boost',
      },
      {
        en: 'Understand why a 3.3 V buck-boost maintains steady ADC reference across 4.2 V → 3.0 V discharge AND why TP4056 lacks simultaneous charge-and-operate load sharing.',
        th: 'เข้าใจเหตุผลที่ต้องใช้ Buck-Boost 3.3V เพื่อรักษาความแม่นยำของ ADC ตลอดช่วง 4.2V–3.0V และข้อควรระวังเรื่องการไม่ใช้งานขณะชาร์จผ่าน TP4056',
      },
    ],
    components: [
      { en: '1× 18650 Li-ion Battery (3.7 V nominal, 3.0–4.2 V)', th: 'แบตเตอรี่ลิเธียมไอออน 18650 (3.7V, ช่วง 3.0–4.2V)' },
      { en: '1× Protected TP4056 USB-C module (OUT+/OUT− protection)', th: 'บอร์ดชาร์จพร้อมวงจรป้องกัน TP4056 USB-C' },
      { en: '1× ON/OFF Slide Switch + 1× 3.3 V Buck-Boost Regulator', th: 'สวิตช์เลื่อนเปิด-ปิด + โมดูลแปลงไฟ 3.3V Buck-Boost' },
    ],
    wiringExplanation: {
      en: 'Battery (+)/(−) → TP4056 B+/B−. Protected TP4056 OUT+ → Slide Switch COM; Switch ON → Buck-Boost VIN. TP4056 OUT− → Buck-Boost GND → Star GND. Buck-Boost VOUT (regulated 3.3 V) feeds ESP32-C3 3V3, FSR dividers, RGB Common Anode, and 3V Coin Motor (+).',
      th: 'ต่อแบตเตอรี่เข้า B+/B− ของ TP4056 จากนั้นนำไฟจาก OUT+ (ผ่านวงจรป้องกันแล้ว) ผ่านสวิตช์เลื่อนเข้า VIN ของ Buck-Boost 3.3V และนำ VOUT (3.3V คงที่) จ่ายให้ ESP32-C3, FSR, RGB และมอเตอร์ 3V โดยเชื่อมกราวด์ทั้งหมดเข้าด้วยกัน',
    },
    commonMistakes: [
      {
        en: 'Connecting raw 18650 voltage (4.2 V when charged) directly to ESP32-C3 3V3 — exceeds the 3.6 V absolute maximum and destroys the MCU!',
        th: 'ต่อไฟตรงจากแบตเตอรี่ 18650 (4.2V) เข้าขา 3V3 ของ ESP32-C3 โดยตรง — แรงดันเกินพิกัด 3.6V ทำให้บอร์ดไหม้ทันที!',
      },
      {
        en: 'Operating the circuit while USB-C is charging on a basic TP4056 without a load-sharing power-path MOSFET (prevents clean charge termination).',
        th: 'เปิดสวิตช์ใช้งานไปพร้อมกับเสียบสายชาร์จ USB-C บน TP4056 ทั่วไปที่ไม่มีวงจร Power-Path (ทำให้ระบบตัดการชาร์จทำงานผิดพลาด)',
      },
      {
        en: 'Tapping load power from B+/B− instead of OUT+/OUT−, bypassing the DW01A over-discharge and short-circuit protection.',
        th: 'ดึงไฟไปใช้งานจากจุด B+/B− แทน OUT+/OUT− ซึ่งเป็นการข้ามวงจรป้องกันแบตเตอรี่เสื่อมและลัดวงจร',
      },
    ],
    practicalExercise: {
      en: 'Toggle the USB-C Charging button while Power Switch is ON to see the TP4056 power-path warning, then switch Power OFF to enter safe charging mode.',
      th: 'ทดลองเปิดปุ่มชาร์จ USB-C ขณะที่สวิตช์เปิดอยู่เพื่อดูคำเตือนความปลอดภัยของ TP4056 จากนั้นปิดสวิตช์เพื่อเข้าสู่โหมดชาร์จอย่างปลอดภัย',
    },
    arduinoCode: `// Section 8: Power-Safe Boot & Optional Battery Telemetry Notes
// IMPORTANT: Never feed 4.2V raw 18650 directly into ESP32-C3 3V3!
// Regulated path: 18650 -> TP4056 OUT+ -> Slide Switch -> 3.3V Buck-Boost -> 3V3 rail.
// Switch Power OFF before plugging USB-C into TP4056 (no power-path MOSFET).

void setup() {
  Serial.begin(115200);
  Serial.println("3.3V Buck-Boost rail stable — ESP32-C3 booted safely.");
}
void loop() { delay(2000); }`,
  },
  {
    id: 'build-complete',
    number: 9,
    title: { en: '9. Build the complete SmartGrip', th: '9. ประกอบระบบ SmartGrip แบบครบวงจร' },
    recommendedView: 'exploded',
    focusComponentIds: ['esp32-c3', 'enclosure-front', 'enclosure-back', 'coin-motor', 'rgb-led'],
    highlightGroup: 'all',
    demoCaption: {
      en: 'Explore the Exploded View to verify mechanical clearances for all 18 hardware parts inside the 3D-printed grip enclosure.',
      th: 'สำรวจมุมมอง Exploded เพื่อตรวจสอบการจัดวางชิ้นส่วนทั้ง 18 รายการภายในเคสพิมพ์ 3 มิติอย่างเป็นระเบียบ',
    },
    objectives: [
      {
        en: 'Integrate sensing, feedback, haptics, calibration, and regulated battery power into a single handheld enclosure.',
        th: 'ผสานระบบรับแรงกด ไฟแสดงผล มอเตอร์สั่น ปุ่มสอบเทียบ และภาคจ่ายไฟเข้าด้วยกันในตัวเครื่องเดียว',
      },
      {
        en: 'Verify every ground return meets at a clean common GND bus and strain-relieve FSR tails inside the front shell.',
        th: 'ตรวจสอบจุดต่อกราวด์ร่วมทั้งหมดและจัดแนวสายแพ FSR ภายในฝาหน้าไม่ให้หักงอ',
      },
    ],
    components: [
      { en: 'All 18 SmartGrip hardware assemblies (see Specifications tab for full BOM)', th: 'อุปกรณ์ครบชุดทั้ง 18 รายการ (ดูรายการวัสดุฉบับเต็มในแท็บ Specifications)' },
    ],
    wiringExplanation: {
      en: 'Mount the 3 FSRs behind the front EVA pads, seat the coin vibration motor firmly against the inner front grip wall for strong haptic transfer, align the RGB LED beneath the top diffuser lens, and place the 18650 + TP4056 + Buck-Boost in the rear battery bay with the slide switch accessible on the side.',
      th: 'ติด FSR ทั้ง 3 ตัวด้านหลังแผ่นรองนิ้ว EVA ยึดมอเตอร์สั่นแนบผนังด้านในเพื่อให้ส่งแรงสั่นถึงฝ่ามือได้ดี จัดหลอด RGB ใต้เลนส์ด้านบน และวางแบตเตอรี่ 18650 + TP4056 + Buck-Boost ในช่องด้านหลังพร้อมสวิตช์ด้านข้าง',
    },
    commonMistakes: [
      {
        en: 'Pinching silicone wires between the front and rear 3D-printed enclosure shells during closure.',
        th: 'ประกอบฝาเคสพิมพ์ 3 มิติหนีบสายไฟจนฉนวนฉีกขาดและเกิดลัดวงจร',
      },
      {
        en: 'Leaving the coin vibration motor floating loosely on wires instead of bonding it to the rigid shell.',
        th: 'ปล่อยมอเตอร์สั่นห้อยลอยไว้กับสายไฟ ทำให้แรงสั่นไม่ส่งผ่านถึงมือผู้ใช้และสายหลุดง่าย',
      },
    ],
    practicalExercise: {
      en: 'Toggle smoothly from Exploded → Complete Wiring → Assembled View and double-check all 8 GPIO pin assignments in the Pinout tab.',
      th: 'สลับมุมมองจาก Exploded → Complete Wiring → Assembled แล้วทวนความถูกต้องของขา GPIO ทั้ง 8 ขาในแท็บ Pinout',
    },
    arduinoCode: SMARTGRIP_COMPLETE_CODE_TEMPLATE.replace(/\{\{greenMin\}\}/g, '35')
      .replace(/\{\{redMin\}\}/g, '80')
      .replace(/\{\{hysteresis\}\}/g, '4')
      .replace(/\{\{smoothPct\}\}/g, '28'),
  },
  {
    id: 'test-exercises',
    number: 10,
    title: { en: '10. Test grip exercises', th: '10. ทดสอบการฝึกแรงบีบมือและติดตามผล' },
    recommendedView: 'interactive',
    focusComponentIds: ['eva-pad-1', 'eva-pad-2', 'eva-pad-3', 'rgb-led', 'coin-motor'],
    highlightGroup: 'all',
    demoCaption: {
      en: 'Start an exercise session, press the 3D FSR finger pads through multiple squeeze-and-release cycles, and watch live reps, peak %, hold duration, RGB & haptic motor in Serial Monitor.',
      th: 'เริ่มรอบการฝึก กดแผ่นเซนเซอร์ 3 มิติสลับบีบและปล่อยหลาย ๆ รอบ แล้วดูจำนวนครั้ง ค่าสูงสุด ระยะเวลาการบีบ ไฟ RGB และมอเตอร์สั่นใน Serial Monitor',
    },
    objectives: [
      {
        en: 'Validate debounced repetition counting, peak grip tracking, and continuous grip hold timing during live operation.',
        th: 'ตรวจสอบความถูกต้องของการนับจำนวนครั้งแบบตัดสัญญาณเด้ง ค่าแรงบีบสูงสุด และระยะเวลาการบีบค้าง',
      },
      {
        en: 'Tune configurable Green and Red thresholds to match beginner vs strength-training profiles.',
        th: 'ปรับค่าขีดแบ่งโซนสีเขียวและสีแดงให้เหมาะกับผู้เริ่มต้นหรือการฝึกเพิ่มความแข็งแรง',
      },
    ],
    components: [
      { en: 'Complete powered SmartGrip unit + Serial Monitor (115200 baud)', th: 'อุปกรณ์ SmartGrip ที่ประกอบสมบูรณ์ + หน้าต่าง Serial Monitor (115200 baud)' },
    ],
    wiringExplanation: {
      en: 'With Power Switch ON and Exercise running, the ESP32-C3 samples GPIO0/1/3 every 50 ms, updates Common-Anode RGB PWM (GPIO4/5/6), triggers the AO3400 MOSFET (GPIO7) at ≥ Red threshold, counts clean debounced reps, and streams telemetry over USB-C Serial at 115200 baud.',
      th: 'เมื่อเปิดสวิตช์และเริ่มฝึก ESP32-C3 จะอ่านค่า GPIO0/1/3 ทุก 50 ms ปรับสีไฟ RGB (GPIO4/5/6) สั่งมอเตอร์สั่นผ่าน AO3400 (GPIO7) เมื่อถึงเกณฑ์สีแดง นับรอบการบีบ และส่งข้อมูลออก Serial ที่ 115200 baud',
    },
    commonMistakes: [
      {
        en: 'Counting a rep on a single noisy spike without hold/release debounce timing.',
        th: 'นับจำนวนครั้งทันทีที่ค่ากระโดดข้ามเกณฑ์เพียงเสี้ยววินาทีโดยไม่หน่วงเวลายืนยันการบีบและปล่อย',
      },
      {
        en: 'Assuming 100% FSR reading equals a clinical dynamometer reading — always report uncalibrated FSR data as relative effort (%).',
        th: 'เข้าใจผิดว่าค่า 100% ของ FSR เทียบเท่าเครื่องวัดแรงบีบมือทางการแพทย์ — ควรระบุชัดเจนเสมอว่าเป็นค่าความพยายามสัมพัทธ์ (%)',
      },
    ],
    practicalExercise: {
      en: 'Click Run Sketch, press Start Exercise, calibrate baseline, complete 3 full squeeze-and-release reps (including 1 peak ≥80% to feel haptic red feedback), and verify Reps = 3 in the telemetry strip and Serial Monitor.',
      th: 'กดรันโค้ด กดเริ่มการฝึก สอบเทียบค่าฐาน ทำการบีบแล้วปล่อยให้ครบ 3 รอบ (รวม 1 รอบที่เกิน 80% เพื่อให้ไฟแดงและมอเตอร์สั่นทำงาน) แล้วตรวจว่าตัวนับขึ้น 3 ครั้งในแถบสถานะและ Serial Monitor',
    },
    arduinoCode: SMARTGRIP_COMPLETE_CODE_TEMPLATE.replace(/\{\{greenMin\}\}/g, '35')
      .replace(/\{\{redMin\}\}/g, '80')
      .replace(/\{\{hysteresis\}\}/g, '4')
      .replace(/\{\{smoothPct\}\}/g, '28'),
  },
]

export const SMARTGRIP_REF_LESSON: RawRefLesson = {
  id: 'smartgrip',
  title: 'SmartGrip — Smart Hand Grip Trainer',
  cardTitle: '21. SmartGrip<br />Grip Trainer',
  cardW: 274,
  thumb: 'smartgrip',
  heading: 'SmartGrip — Smart Hand Grip Trainer',
  lede: 'Build an interactive hand-grip monitoring device using an <b>ESP32-C3 Super Mini</b>, three <b>FSR force sensors</b> with 10 kΩ dividers, <b>Common-Anode RGB</b> feedback, a MOSFET-driven <b>3V coin vibration motor</b>, and a regulated <b>18650</b> power circuit.',
  features: [
    ['sensor', '3× Round FSR voltage dividers on <code>GPIO 0 · 1 · 3</code> (12-bit ADC1)'],
    ['rgb', 'Common-Anode RGB LED on <code>GPIO 4 · 5 · 6</code> (220 Ω per channel, active-LOW PWM)'],
    ['transistor', 'AO3400 N-MOSFET + 100 Ω / 100 kΩ + 1N5819 flyback driving 3V coin motor via <code>GPIO 7</code>'],
    ['bolt', '18650 → Protected TP4056 → Slide Switch → 3.3V Buck-Boost power architecture'],
  ],
  pinout: [
    ['GPIO 0', 'FSR1 (Index) + 10 kΩ → GND', 'ADC1_CH0 analog input (0–4095) from 3.3 V voltage divider.', '#ea7a28'],
    ['GPIO 1', 'FSR2 (Middle) + 10 kΩ → GND', 'ADC1_CH1 analog input (0–4095) from 3.3 V voltage divider.', '#eeb12e'],
    ['GPIO 3', 'FSR3 (Ring) + 10 kΩ → GND', 'ADC1_CH3 analog input (skips boot strapping GPIO 2).', '#27a689'],
    ['GPIO 4', '220 Ω → RGB Red cathode (−)', 'Common-Anode active-LOW PWM (0 = full Red, 255 = OFF).', '#e8392e'],
    ['GPIO 5', '220 Ω → RGB Green cathode (−)', 'Common-Anode active-LOW PWM (0 = full Green, 255 = OFF).', '#22c55e'],
    ['GPIO 6', '220 Ω → RGB Blue cathode (−)', 'Common-Anode active-LOW PWM (0 = full Blue, 255 = OFF).', '#2b7de9'],
    ['GPIO 7', '100 Ω → AO3400 Gate (+100 kΩ → GND)', 'Low-side N-MOSFET switches 3V coin motor (−); 1N5819 clamps kickback.', '#8f45b8'],
    ['GPIO 10', '4-pin Tactile Button → GND', 'INPUT_PULLUP calibration button (press pulls LOW to zero baseline).', '#2c5f9e'],
    ['3V3', '3.3V Buck-Boost VOUT rail', 'Regulated 3.3 V feeds ESP32-C3, FSR dividers, RGB Common Anode (+), Motor (+), 1N5819 cathode.', '#d64a3a'],
    ['GND', 'TP4056 OUT− & Buck-Boost GND', 'Common star ground for ESP32-C3, 3× 10 kΩ, 100 kΩ, MOSFET Source, Calib Button.', '#2f3547'],
  ],
  example: [
    '<code>analogReadResolution(12)</code> reads 0–4095 from <code>GPIO 0, 1, 3</code> (ADC1) across three <code>3.3V → FSR → ADC → 10 kΩ → GND</code> dividers.',
    'Exponential Moving Average (<code>ALPHA</code>) smooths sensor noise; pressing the debounced <code>GPIO 10</code> button captures resting EVA foam preload into <code>baseline[]</code>.',
    'Normalized relative grip effort (%) drives the <b>Common-Anode RGB LED</b> (active-LOW PWM: <code>255 - brightness</code>): 0–34% Blue, 35–79% Green, 80–100% Red with hysteresis.',
    'At ≥ 80% grip, <code>GPIO 7</code> drives the <b>AO3400 N-MOSFET</b> gate HIGH through 100 Ω to energize the 3V coin motor; the <b>1N5819</b> Schottky diode clamps inductive turn-off spikes.',
    'Debounced squeeze-and-release detection counts clean repetitions and streams live ADC, peak grip, reps, LED zone, motor state, and battery voltage at <code>115200</code> baud.',
  ],
  specs: [
    ['MCU', 'ESP32-C3 Super Mini (16-pin, RISC-V 160 MHz, 3.3 V)'],
    ['Force Sensors', '3× Round FSR (18.3 mm) + 3× 10 kΩ pull-down dividers'],
    ['Visual Feedback', '4-pin 5 mm Common-Anode RGB LED + 3× 220 Ω resistors'],
    ['Haptic Stage', '3V Coin Vibration Motor + AO3400 N-MOSFET + 100 Ω / 100 kΩ + 1N5819 Schottky'],
    ['Calibration Input', '4-pin Tactile Switch on GPIO10 (INPUT_PULLUP, 50 ms debounce)'],
    ['Power Chain', '18650 Li-ion (3.7 V) → Protected TP4056 USB-C → Slide Switch → 3.3 V Buck-Boost'],
    ['Enclosure', '3D-printed split grip housing + 3× contoured EVA foam finger pads'],
    ['Difficulty / Domain', 'Advanced · Healthcare IoT (relative effort %; non-medical prototype)'],
  ],
  params: [
    {
      key: 'greenMin',
      part: 'rgb-led',
      label: 'Green zone threshold',
      type: 'range',
      min: 20,
      max: 60,
      step: 5,
      value: 35,
      unit: '%',
    },
    {
      key: 'redMin',
      part: 'coin-motor',
      label: 'Red + Vibration threshold',
      type: 'range',
      min: 65,
      max: 95,
      step: 5,
      value: 80,
      unit: '%',
    },
    {
      key: 'hysteresis',
      part: 'rgb-led',
      label: 'Zone hysteresis',
      type: 'range',
      min: 1,
      max: 10,
      step: 1,
      value: 4,
      unit: '%',
    },
    {
      key: 'smoothPct',
      part: 'fsr-1',
      label: 'EMA smoothing (0.xx)',
      type: 'range',
      min: 10,
      max: 80,
      step: 2,
      value: 28,
      unit: '',
    },
  ],
  code: SMARTGRIP_COMPLETE_CODE_TEMPLATE,
  callouts: [
    {
      anchor: 'part:esp32-c3',
      icon: 'chip',
      title: 'ESP32-C3 Super Mini',
      body: '16-pin RISC-V MCU.<br />ADC1 on GPIO 0, 1, 3.',
      x: -498,
      y: -330,
      w: 245,
      side: 'right',
      at: 48,
      leg: 30,
      ring: true,
    },
    {
      anchor: 'part:fsr-2',
      icon: 'sensor',
      title: '3× FSR Force Dividers',
      body: '3.3V → FSR → ADC → 10 kΩ → GND.',
      x: 280,
      y: -340,
      w: 248,
      side: 'bottom',
      at: 46,
      leg: 30,
      ring: true,
    },
    {
      anchor: 'part:mosfet-ao3400',
      icon: 'transistor',
      title: 'AO3400 + 1N5819 Motor',
      body: 'GPIO 7 → 100 Ω → Gate.<br />Safe low-side 3V coin drive.',
      x: 270,
      y: 120,
      w: 252,
      side: 'left',
      at: 46,
      leg: 36,
      ring: true,
    },
    {
      anchor: 'part:tp4056',
      icon: 'bolt',
      title: '18650 → 3.3V Buck-Boost',
      body: 'Protected TP4056 + switch.<br />Never feed 4.2V to 3V3!',
      x: -498,
      y: 125,
      w: 250,
      side: 'top',
      at: 140,
      leg: 36,
      ring: true,
    },
  ],
  sim: 'smartgrip',
}

export const SMARTGRIP_TH_PINOUT: Array<[string, string, string, string]> = [
  ['GPIO 0', 'FSR1 (นิ้วชี้) + 10 kΩ → GND', 'อินพุตแอนะล็อก ADC1_CH0 (0–4095) จากวงจรแบ่งแรงดัน 3.3V', '#ea7a28'],
  ['GPIO 1', 'FSR2 (นิ้วกลาง) + 10 kΩ → GND', 'อินพุตแอนะล็อก ADC1_CH1 (0–4095) จากวงจรแบ่งแรงดัน 3.3V', '#eeb12e'],
  ['GPIO 3', 'FSR3 (นิ้วนาง) + 10 kΩ → GND', 'อินพุตแอนะล็อก ADC1_CH3 (เว้นขา Strapping GPIO 2)', '#27a689'],
  ['GPIO 4', '220 Ω → ขาแคโทดสีแดง RGB (−)', 'PWM แบบ Active-LOW สำหรับ Common-Anode (0 = สว่างสุด, 255 = ดับ)', '#e8392e'],
  ['GPIO 5', '220 Ω → ขาแคโทดสีเขียว RGB (−)', 'PWM แบบ Active-LOW สำหรับ Common-Anode (โซนเป้าหมาย 35–79%)', '#22c55e'],
  ['GPIO 6', '220 Ω → ขาแคโทดสีน้ำเงิน RGB (−)', 'PWM แบบ Active-LOW สำหรับ Common-Anode (โซนเริ่มต้น 0–34%)', '#2b7de9'],
  ['GPIO 7', '100 Ω → AO3400 Gate (+100 kΩ → GND)', 'สวิตช์ N-MOSFET ขับมอเตอร์สั่น 3V พร้อมไดโอด 1N5819 กันไฟย้อน', '#8f45b8'],
  ['GPIO 10', 'ปุ่ม Tactile 4 ขา → GND', 'ปุ่มสอบเทียบ INPUT_PULLUP (กดลง LOW เพื่อตั้งค่าฐาน 0%)', '#2c5f9e'],
  ['3V3', 'ขาออก VOUT ของ 3.3V Buck-Boost', 'ไฟคงที่ 3.3V จ่าย ESP32-C3, วงจร FSR, Common Anode RGB (+), มอเตอร์ (+) และ Cathode 1N5819', '#d64a3a'],
  ['GND', 'TP4056 OUT− และ Buck-Boost GND', 'กราวด์ร่วมทั้งหมดสำหรับ ESP32-C3, 10 kΩ×3, 100 kΩ, Source MOSFET และปุ่มสอบเทียบ', '#2f3547'],
]

export const SMARTGRIP_TH_SPECS: Array<[string, string]> = [
  ['ไมโครคอนโทรลเลอร์', 'ESP32-C3 Super Mini (16 ขา, RISC-V 160 MHz, 3.3V)'],
  ['เซนเซอร์วัดแรงกด', 'FSR ทรงกลม 3 ตัว (18.3 มม.) + ตัวต้านทานพูลดาวน์ 10 kΩ จำนวน 3 ตัว'],
  ['ไฟแสดงผล', 'RGB LED 5 มม. 4 ขา (Common-Anode) + ตัวต้านทาน 220 Ω จำนวน 3 ตัว'],
  ['ภาคขับมอเตอร์สั่น', 'มอเตอร์สั่นแบบเหรียญ 3V + AO3400 N-MOSFET + 100 Ω / 100 kΩ + ไดโอด 1N5819'],
  ['ปุ่มสอบเทียบ', 'สวิตช์ Tactile 4 ขา ต่อ GPIO10 (INPUT_PULLUP, Debounce 50 ms)'],
  ['ภาคจ่ายไฟ', 'แบตเตอรี่ 18650 (3.7V) → TP4056 USB-C มีวงจรป้องกัน → สวิตช์เลื่อน → Buck-Boost 3.3V'],
  ['โครงสร้างตัวเครื่อง', 'เคสพิมพ์ 3 มิติแบบประกบ + แผ่นรองนิ้วโฟม EVA 3 โซน'],
  ['ระดับ / หมวดหมู่', 'ขั้นสูง · Healthcare IoT (วัดระดับความพยายามสัมพัทธ์ % เพื่อการศึกษา)'],
]

export const SMARTGRIP_TH_EXAMPLE: string[] = [
  '<code>analogReadResolution(12)</code> อ่านค่า 0–4095 จาก <code>GPIO 0, 1, 3</code> (ADC1) ผ่านวงจรแบ่งแรงดัน <code>3.3V → FSR → ADC → 10 kΩ → GND</code> ทั้ง 3 นิ้้ว',
  'ตัวกรอง EMA (<code>ALPHA</code>) ลดสัญญาณรบกวน และเมื่อกดปุ่ม <code>GPIO 10</code> (มี Debounce 50 ms) จะบันทึกแรงกดเริ่มต้นจากโฟม EVA เป็นค่า <code>baseline[]</code>',
  'ค่าแรงบีบสัมพัทธ์ (%) ควบคุมไฟ <b>RGB Common-Anode</b> (PWM กลับขั้ว <code>255 - brightness</code>): 0–34% น้ำเงิน, 35–79% เขียว, 80–100% แดง พร้อมช่วง Hysteresis',
  'เมื่อแรงบีบ ≥ 80% ขา <code>GPIO 7</code> จะสั่งงาน <b>AO3400 N-MOSFET</b> ผ่าน 100 Ω ให้มอเตอร์สั่น 3V ทำงาน และไดโอด <b>1N5819</b> คอยดูดซับไฟย้อนเมื่อหยุดสั่น',
  'ระบบตรวจจับรอบการบีบและปล่อยแบบมี Debounce จะนับจำนวนครั้งและส่งข้อมูลสดออก Serial Monitor ที่ <code>115200</code> baud',
]

/**
 * Live Free-Wiring Sandbox Circuit Evaluator & Arduino Sketch Generator
 * Traces real electrical connectivity across user-placed wires, breadboard strips,
 * and series resistors so toggling any ESP32 GPIO (LOW / HIGH / BLINK / PWM)
 * actually drives the exact 3D LEDs, buzzers, servos, motors, and relays wired to it.
 */

import type { ComponentInstance } from './types.ts'
import type { SceneWireSpec } from './circuitGraph.ts'
import {
  BREADBOARD_LAYOUT,
  componentRegistry,
  getBreadboardHoleNetKey,
  getBreadboardPinContacts,
} from './componentRegistry.ts'
import { normalizePinId } from './esp32Pinout.ts'
import type { GenuFlexAlertCode, GenuFlexSensorStatusMap } from './genuFlexSim.ts'
import type { SandboxPinDrive } from './sandboxSketchEngine.ts'

export type SandboxGpioMode = 'LOW' | 'HIGH' | 'BLINK' | 'PWM'
export type BreadboardNetPowerState = '5v' | '3v3' | 'gpio-high' | 'gpio-low' | 'gnd' | 'signal' | 'fault'

export interface SandboxComponentLiveState {
  energized: boolean
  intensity: number // 0..1
  drivenByPin: string | null
  angle?: number
  frequency?: number
  currentMa?: number
}

export interface ConnectedGpioSummary {
  pin: string
  mode: SandboxGpioMode
  pwm: number
  isHigh: boolean
  targets: string[]
}

export interface SandboxLiveEvaluation {
  componentStates: Record<string, SandboxComponentLiveState>
  breadboardNetStates: Record<string, BreadboardNetPowerState>
  connectedGpios: ConnectedGpioSummary[]
  anyActive: boolean
  onboardLed: boolean
  statusSummary: string
  activeAngle: number
  activeFrequency: number
}

export interface SandboxTemplate {
  id:
    | 'blank'
    | 'traffic-light'
    | 'alarm-buzzer'
    | 'servo-indicator'
    | 'smartgrip-lab'
    | 'genuflex-lab'
    | 'genuflex-v1-iot'
  name: string
  badge: string
  description: string
  components: ComponentInstance[]
  wires: SceneWireSpec[]
  defaultGpioModes: Record<string, SandboxGpioMode>
  defaultGpioPwm: Record<string, number>
}

const BB_Y = BREADBOARD_LAYOUT.topY
const TPL_BB_X = 2.2
const TPL_BB_Z = 0.2

function tplBbPos(colCenter: number, row: keyof typeof BREADBOARD_LAYOUT.rowZ) {
  return {
    x: Number((TPL_BB_X + (colCenter - 12) * BREADBOARD_LAYOUT.pitch).toFixed(3)),
    y: BB_Y,
    z: Number((TPL_BB_Z + BREADBOARD_LAYOUT.rowZ[row]).toFixed(3)),
  }
}

function makeBaseBench(): ComponentInstance[] {
  return [
    {
      id: 'esp32-1',
      definitionId: 'esp32',
      transform: { position: { x: -4.65, y: 0, z: 0.4 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
      properties: {},
    },
    {
      id: 'bb-1',
      definitionId: 'breadboard',
      transform: { position: { x: TPL_BB_X, y: 0, z: TPL_BB_Z }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
      properties: {},
    },
  ]
}

export const SANDBOX_TEMPLATES: SandboxTemplate[] = [
  {
    id: 'blank',
    name: 'บอร์ดเปล่า',
    badge: 'Blank',
    description: 'ESP32 + Breadboard เปล่า เริ่มต่อเองตั้งแต่ศูนย์',
    components: makeBaseBench(),
    wires: [],
    defaultGpioModes: {},
    defaultGpioPwm: {},
  },
  {
    id: 'traffic-light',
    name: 'ไฟจราจร 3 สี',
    badge: '3 LEDs',
    description: 'LED แดง/เหลือง/เขียว + ตัวต้านทาน 220Ω ต่อเข้า GPIO 18, 19, 21',
    components: [
      ...makeBaseBench(),
      { id: 'resistor-1', definitionId: 'resistor', transform: { position: tplBbPos(5, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 220 } },
      { id: 'resistor-2', definitionId: 'resistor', transform: { position: tplBbPos(12, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 220 } },
      { id: 'resistor-3', definitionId: 'resistor', transform: { position: tplBbPos(19, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 220 } },
      { id: 'led-1', definitionId: 'led', transform: { position: tplBbPos(5.5, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { color: '#e8392e', ledIndex: 0 } },
      { id: 'led-2', definitionId: 'led', transform: { position: tplBbPos(12.5, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { color: '#f59e0b', ledIndex: 1 } },
      { id: 'led-3', definitionId: 'led', transform: { position: tplBbPos(19.5, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { color: '#22c55e', ledIndex: 0 } },
    ],
    wires: [
      { id: 'tpl-w1', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'resistor-1', toPinId: 'a', color: '#dc4a38', lift: 1.45 },
      { id: 'tpl-w2', fromComponentId: 'resistor-1', fromPinId: 'b', toComponentId: 'led-1', toPinId: 'anode', color: '#dc4a38', lift: 0.55 },
      { id: 'tpl-w3', fromComponentId: 'esp32-1', fromPinId: '19', toComponentId: 'resistor-2', toPinId: 'a', color: '#e0ab24', lift: 1.7 },
      { id: 'tpl-w4', fromComponentId: 'resistor-2', fromPinId: 'b', toComponentId: 'led-2', toPinId: 'anode', color: '#e0ab24', lift: 0.55 },
      { id: 'tpl-w5', fromComponentId: 'esp32-1', fromPinId: '21', toComponentId: 'resistor-3', toPinId: 'a', color: '#389861', lift: 1.95 },
      { id: 'tpl-w6', fromComponentId: 'resistor-3', fromPinId: 'b', toComponentId: 'led-3', toPinId: 'anode', color: '#389861', lift: 0.55 },
      { id: 'tpl-w7', fromComponentId: 'esp32-1', fromPinId: 'GND', toComponentId: 'bb-1', toPinId: 'top_neg1', color: '#2c3138', lift: 1.05 },
      { id: 'tpl-w8', fromComponentId: 'led-1', fromPinId: 'cathode', toComponentId: 'bb-1', toPinId: 'top_neg5', color: '#2c3138', lift: 0.55 },
      { id: 'tpl-w9', fromComponentId: 'led-2', fromPinId: 'cathode', toComponentId: 'bb-1', toPinId: 'top_neg10', color: '#2c3138', lift: 0.55 },
      { id: 'tpl-w10', fromComponentId: 'led-3', fromPinId: 'cathode', toComponentId: 'bb-1', toPinId: 'top_neg20', color: '#2c3138', lift: 0.55 },
    ],
    defaultGpioModes: { '18': 'HIGH', '19': 'BLINK', '21': 'HIGH' },
    defaultGpioPwm: {},
  },
  {
    id: 'alarm-buzzer',
    name: 'LED + เสียงเตือน',
    badge: 'Alarm',
    description: 'LED แดง (GPIO 18) + Piezo Buzzer (GPIO 25) ทดลองส่งสัญญาณเตือน',
    components: [
      ...makeBaseBench(),
      { id: 'resistor-1', definitionId: 'resistor', transform: { position: tplBbPos(6, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 220 } },
      { id: 'led-1', definitionId: 'led', transform: { position: tplBbPos(6.5, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { color: '#e8392e', ledIndex: 0 } },
      { id: 'buzzer-1', definitionId: 'buzzer', transform: { position: tplBbPos(16, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
    ],
    wires: [
      { id: 'tpl-b1', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'resistor-1', toPinId: 'a', color: '#ea7a28', lift: 1.45 },
      { id: 'tpl-b2', fromComponentId: 'resistor-1', fromPinId: 'b', toComponentId: 'led-1', toPinId: 'anode', color: '#ea7a28', lift: 0.55 },
      { id: 'tpl-b3', fromComponentId: 'esp32-1', fromPinId: '25', toComponentId: 'buzzer-1', toPinId: 'pos', color: '#825bc4', lift: 1.85 },
      { id: 'tpl-b4', fromComponentId: 'esp32-1', fromPinId: 'GND', toComponentId: 'bb-1', toPinId: 'top_neg1', color: '#2c3138', lift: 1.05 },
      { id: 'tpl-b5', fromComponentId: 'led-1', fromPinId: 'cathode', toComponentId: 'bb-1', toPinId: 'top_neg5', color: '#2c3138', lift: 0.55 },
      { id: 'tpl-b6', fromComponentId: 'buzzer-1', fromPinId: 'neg', toComponentId: 'bb-1', toPinId: 'top_neg19', color: '#2c3138', lift: 0.6 },
    ],
    defaultGpioModes: { '18': 'BLINK', '25': 'BLINK' },
    defaultGpioPwm: {},
  },
  {
    id: 'servo-indicator',
    name: 'Servo + ไฟสถานะ',
    badge: 'Motion',
    description: 'SG90 Servo (GPIO 13) ปรับองศาด้วย PWM + LED เขียว (GPIO 18)',
    components: [
      ...makeBaseBench(),
      { id: 'resistor-1', definitionId: 'resistor', transform: { position: tplBbPos(6, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 220 } },
      { id: 'led-1', definitionId: 'led', transform: { position: tplBbPos(6.5, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { color: '#22c55e', ledIndex: 0 } },
      { id: 'servo-1', definitionId: 'servo', transform: { position: { x: 2.2, y: 0, z: -3.45 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { mode: 'gate' } },
    ],
    wires: [
      { id: 'tpl-s1', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'resistor-1', toPinId: 'a', color: '#389861', lift: 1.45 },
      { id: 'tpl-s2', fromComponentId: 'resistor-1', fromPinId: 'b', toComponentId: 'led-1', toPinId: 'anode', color: '#389861', lift: 0.55 },
      { id: 'tpl-s3', fromComponentId: 'esp32-1', fromPinId: '13', toComponentId: 'servo-1', toPinId: 'sig', color: '#ea7a28', lift: 1.7 },
      { id: 'tpl-s4', fromComponentId: 'esp32-1', fromPinId: 'VIN', toComponentId: 'servo-1', toPinId: 'vcc', color: '#dc4a38', lift: 1.9 },
      { id: 'tpl-s5', fromComponentId: 'esp32-1', fromPinId: 'GND', toComponentId: 'bb-1', toPinId: 'top_neg1', color: '#2c3138', lift: 1.05 },
      { id: 'tpl-s6', fromComponentId: 'led-1', fromPinId: 'cathode', toComponentId: 'bb-1', toPinId: 'top_neg5', color: '#2c3138', lift: 0.55 },
      { id: 'tpl-s7', fromComponentId: 'servo-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'top_neg14', color: '#2c3138', lift: 1.1 },
    ],
    defaultGpioModes: { '18': 'HIGH', '13': 'PWM' },
    defaultGpioPwm: { '13': 60 },
  },
  {
    id: 'smartgrip-lab',
    name: 'SmartGrip Lab (FSR + RGB + MOSFET)',
    badge: 'SmartGrip',
    description: 'วงจรฝึกต่อ SmartGrip ครบชุด: FSR+10kΩ · RGB Common-Anode+220Ω · AO3400 MOSFET+1N5819+มอเตอร์สั่น 3V',
    components: [
      ...makeBaseBench(),
      { id: 'resistor-fsr', definitionId: 'resistor', transform: { position: tplBbPos(5, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 10000 } },
      { id: 'resistor-rgb-g', definitionId: 'resistor', transform: { position: tplBbPos(12, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 220 } },
      { id: 'resistor-rgb-r', definitionId: 'resistor', transform: { position: tplBbPos(19, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 220 } },
      { id: 'resistor-gate', definitionId: 'resistor', transform: { position: tplBbPos(12, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 100 } },
      { id: 'resistor-pd', definitionId: 'resistor', transform: { position: tplBbPos(19, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 100000 } },
      { id: 'fsr-1', definitionId: 'fsr-sensor', transform: { position: { x: -1.4, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'rgb-1', definitionId: 'rgb-led-ca', transform: { position: { x: 0.7, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'mosfet-1', definitionId: 'ao3400-mosfet', transform: { position: { x: 2.6, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'diode-1', definitionId: 'schottky-1n5819', transform: { position: { x: 4.3, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'motor-1', definitionId: 'coin-vibe-motor', transform: { position: { x: 5.7, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
    ],
    wires: [
      // Regulated 3.3V & GND rails
      { id: 'tpl-sg1', fromComponentId: 'esp32-1', fromPinId: '3V3', toComponentId: 'bb-1', toPinId: 'top_pos1', color: '#dc4a38', lift: 1.25 },
      { id: 'tpl-sg2', fromComponentId: 'esp32-1', fromPinId: 'GND', toComponentId: 'bb-1', toPinId: 'top_neg1', color: '#2c3138', lift: 1.0 },
      // FSR voltage divider: 3.3V -> FSR -> GPIO4 ADC -> 10kΩ -> GND
      { id: 'tpl-sg3', fromComponentId: 'fsr-1', fromPinId: 'p1', toComponentId: 'bb-1', toPinId: 'top_pos4', color: '#dc4a38', lift: 1.1 },
      { id: 'tpl-sg4', fromComponentId: 'fsr-1', fromPinId: 'p2', toComponentId: 'resistor-fsr', toPinId: 'a', color: '#ea7a28', lift: 1.35 },
      { id: 'tpl-sg5', fromComponentId: 'esp32-1', fromPinId: '4', toComponentId: 'resistor-fsr', toPinId: 'a', color: '#e0ab24', lift: 1.6 },
      { id: 'tpl-sg6', fromComponentId: 'resistor-fsr', fromPinId: 'b', toComponentId: 'bb-1', toPinId: 'top_neg8', color: '#2c3138', lift: 0.65 },
      // Common-Anode RGB LED: +3.3V anode + 220Ω per cathode (GPIO5 Green, GPIO19 Red)
      { id: 'tpl-sg7', fromComponentId: 'rgb-1', fromPinId: 'anode', toComponentId: 'bb-1', toPinId: 'top_pos10', color: '#dc4a38', lift: 1.15 },
      { id: 'tpl-sg8', fromComponentId: 'esp32-1', fromPinId: '5', toComponentId: 'resistor-rgb-g', toPinId: 'a', color: '#389861', lift: 1.75 },
      { id: 'tpl-sg9', fromComponentId: 'resistor-rgb-g', fromPinId: 'b', toComponentId: 'rgb-1', toPinId: 'g', color: '#389861', lift: 1.15 },
      { id: 'tpl-sg10', fromComponentId: 'esp32-1', fromPinId: '19', toComponentId: 'resistor-rgb-r', toPinId: 'a', color: '#dc4a38', lift: 1.9 },
      { id: 'tpl-sg11', fromComponentId: 'resistor-rgb-r', fromPinId: 'b', toComponentId: 'rgb-1', toPinId: 'r', color: '#dc4a38', lift: 1.2 },
      // Low-side AO3400 N-MOSFET motor driver + 100Ω gate + 100kΩ pull-down + 1N5819 flyback
      { id: 'tpl-sg12', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'resistor-gate', toPinId: 'a', color: '#825bc4', lift: 2.05 },
      { id: 'tpl-sg13', fromComponentId: 'resistor-gate', fromPinId: 'b', toComponentId: 'mosfet-1', toPinId: 'gate', color: '#825bc4', lift: 1.15 },
      { id: 'tpl-sg14', fromComponentId: 'mosfet-1', fromPinId: 'gate', toComponentId: 'resistor-pd', toPinId: 'a', color: '#64748b', lift: 1.05 },
      { id: 'tpl-sg15', fromComponentId: 'resistor-pd', fromPinId: 'b', toComponentId: 'bb-1', toPinId: 'top_neg21', color: '#2c3138', lift: 0.6 },
      { id: 'tpl-sg16', fromComponentId: 'mosfet-1', fromPinId: 'source', toComponentId: 'bb-1', toPinId: 'top_neg19', color: '#2c3138', lift: 1.05 },
      { id: 'tpl-sg17', fromComponentId: 'mosfet-1', fromPinId: 'drain', toComponentId: 'motor-1', toPinId: 'neg', color: '#2d70c4', lift: 0.95 },
      { id: 'tpl-sg18', fromComponentId: 'motor-1', fromPinId: 'pos', toComponentId: 'bb-1', toPinId: 'top_pos20', color: '#dc4a38', lift: 1.15 },
      { id: 'tpl-sg19', fromComponentId: 'diode-1', fromPinId: 'anode', toComponentId: 'motor-1', toPinId: 'neg', color: '#2d70c4', lift: 0.7 },
      { id: 'tpl-sg20', fromComponentId: 'diode-1', fromPinId: 'cathode', toComponentId: 'motor-1', toPinId: 'pos', color: '#dc4a38', lift: 0.85 },
    ],
    defaultGpioModes: { '4': 'LOW', '5': 'LOW', '18': 'HIGH', '19': 'HIGH' },
    defaultGpioPwm: {},
  },
  {
    id: 'genuflex-lab',
    name: 'GENU-Flex Lab (2× MPU6050 + AS5600 + OLED)',
    badge: 'GENU-Flex',
    description: 'วงจร GENU-Flex ครบชุด: บัส I2C (GPIO4/5) ต่อ MPU6050 ต้นขา (0x68) + หน้าแข้ง (0x69) + AS5600 (0x36) + OLED (0x3C) + C 100µF/0.1µF + LED/ปุ่มสอบเทียบ',
    components: [
      ...makeBaseBench(),
      { id: 'mpu-thigh', definitionId: 'mpu6050-module', transform: { position: { x: -1.4, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'mpu-shin', definitionId: 'mpu6050-module', transform: { position: { x: 0.7, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'as5600-1', definitionId: 'as5600-module', transform: { position: { x: 2.8, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'oled-1', definitionId: 'oled', transform: { position: { x: 5.0, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'resistor-led', definitionId: 'resistor', transform: { position: tplBbPos(13, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 220 } },
      { id: 'led-status', definitionId: 'led', transform: { position: tplBbPos(17.5, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { color: '#22c55e', ledIndex: 0 } },
      { id: 'cap-100uf', definitionId: 'capacitor-100uf', transform: { position: tplBbPos(20.5, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'cap-100nf', definitionId: 'capacitor-100nf', transform: { position: tplBbPos(20.5, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'btn-calib', definitionId: 'tactile-button', transform: { position: { x: -0.6, y: 0, z: 3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
    ],
    wires: [
      // Regulated 3.3V & common GND rails
      { id: 'tpl-gf1', fromComponentId: 'esp32-1', fromPinId: '3V3', toComponentId: 'bb-1', toPinId: 'top_pos1', color: '#dc4a38', lift: 1.2 },
      { id: 'tpl-gf2', fromComponentId: 'esp32-1', fromPinId: 'GND', toComponentId: 'bb-1', toPinId: 'top_neg1', color: '#2c3138', lift: 1.0 },
      // Shared I2C Bus on Breadboard Columns 5 (SDA=GPIO4) & 8 (SCL=GPIO5)
      { id: 'tpl-gf3', fromComponentId: 'esp32-1', fromPinId: '4', toComponentId: 'bb-1', toPinId: 'a5', color: '#ea7a28', lift: 1.5 },
      { id: 'tpl-gf4', fromComponentId: 'esp32-1', fromPinId: '5', toComponentId: 'bb-1', toPinId: 'a8', color: '#e0ab24', lift: 1.7 },
      // Thigh MPU6050 #1 (AD0 -> GND = 0x68)
      { id: 'tpl-gf5', fromComponentId: 'mpu-thigh', fromPinId: 'vcc', toComponentId: 'bb-1', toPinId: 'top_pos3', color: '#dc4a38', lift: 1.1 },
      { id: 'tpl-gf6', fromComponentId: 'mpu-thigh', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'top_neg3', color: '#2c3138', lift: 0.95 },
      { id: 'tpl-gf7', fromComponentId: 'mpu-thigh', fromPinId: 'ad0', toComponentId: 'bb-1', toPinId: 'top_neg4', color: '#2c3138', lift: 0.85 },
      { id: 'tpl-gf8', fromComponentId: 'mpu-thigh', fromPinId: 'sda', toComponentId: 'bb-1', toPinId: 'b5', color: '#ea7a28', lift: 1.35 },
      { id: 'tpl-gf9', fromComponentId: 'mpu-thigh', fromPinId: 'scl', toComponentId: 'bb-1', toPinId: 'b8', color: '#e0ab24', lift: 1.45 },
      // Shin MPU6050 #2 (AD0 -> 3.3V = 0x69)
      { id: 'tpl-gf10', fromComponentId: 'mpu-shin', fromPinId: 'vcc', toComponentId: 'bb-1', toPinId: 'top_pos7', color: '#dc4a38', lift: 1.1 },
      { id: 'tpl-gf11', fromComponentId: 'mpu-shin', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'top_neg7', color: '#2c3138', lift: 0.95 },
      { id: 'tpl-gf12', fromComponentId: 'mpu-shin', fromPinId: 'ad0', toComponentId: 'bb-1', toPinId: 'top_pos8', color: '#825bc4', lift: 0.9 },
      { id: 'tpl-gf13', fromComponentId: 'mpu-shin', fromPinId: 'sda', toComponentId: 'bb-1', toPinId: 'c5', color: '#ea7a28', lift: 1.3 },
      { id: 'tpl-gf14', fromComponentId: 'mpu-shin', fromPinId: 'scl', toComponentId: 'bb-1', toPinId: 'c8', color: '#e0ab24', lift: 1.4 },
      // AS5600 Rotary Magnetic Sensor (0x36)
      { id: 'tpl-gf15', fromComponentId: 'as5600-1', fromPinId: 'vcc', toComponentId: 'bb-1', toPinId: 'top_pos11', color: '#dc4a38', lift: 1.1 },
      { id: 'tpl-gf16', fromComponentId: 'as5600-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'top_neg11', color: '#2c3138', lift: 0.95 },
      { id: 'tpl-gf17', fromComponentId: 'as5600-1', fromPinId: 'sda', toComponentId: 'bb-1', toPinId: 'd5', color: '#ea7a28', lift: 1.5 },
      { id: 'tpl-gf18', fromComponentId: 'as5600-1', fromPinId: 'scl', toComponentId: 'bb-1', toPinId: 'd8', color: '#e0ab24', lift: 1.6 },
      // OLED SSD1306 0.96" (0x3C)
      { id: 'tpl-gf19', fromComponentId: 'oled-1', fromPinId: 'vcc', toComponentId: 'bb-1', toPinId: 'top_pos15', color: '#dc4a38', lift: 1.15 },
      { id: 'tpl-gf20', fromComponentId: 'oled-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'top_neg15', color: '#2c3138', lift: 1.0 },
      { id: 'tpl-gf21', fromComponentId: 'oled-1', fromPinId: 'sda', toComponentId: 'bb-1', toPinId: 'e5', color: '#ea7a28', lift: 1.65 },
      { id: 'tpl-gf22', fromComponentId: 'oled-1', fromPinId: 'scl', toComponentId: 'bb-1', toPinId: 'e8', color: '#e0ab24', lift: 1.75 },
      // Status LED (GPIO 18 -> 220Ω -> Green LED -> GND) & Calibration Button (GPIO 19 -> GND)
      { id: 'tpl-gf23', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'resistor-led', toPinId: 'a', color: '#389861', lift: 1.9 },
      { id: 'tpl-gf24', fromComponentId: 'resistor-led', fromPinId: 'b', toComponentId: 'led-status', toPinId: 'anode', color: '#389861', lift: 0.65 },
      { id: 'tpl-gf25', fromComponentId: 'led-status', fromPinId: 'cathode', toComponentId: 'bb-1', toPinId: 'top_neg17', color: '#2c3138', lift: 0.6 },
      { id: 'tpl-gf26', fromComponentId: 'esp32-1', fromPinId: '19', toComponentId: 'btn-calib', toPinId: 'sig', color: '#2d70c4', lift: 1.35 },
      { id: 'tpl-gf27', fromComponentId: 'btn-calib', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'top_neg23', color: '#2c3138', lift: 1.2 },
      // Power Rail Decoupling Capacitors (100 µF + 0.1 µF across 3.3V & GND)
      { id: 'tpl-gf28', fromComponentId: 'cap-100uf', fromPinId: 'pos', toComponentId: 'bb-1', toPinId: 'top_pos20', color: '#dc4a38', lift: 0.6 },
      { id: 'tpl-gf29', fromComponentId: 'cap-100uf', fromPinId: 'neg', toComponentId: 'bb-1', toPinId: 'top_neg21', color: '#2c3138', lift: 0.55 },
      { id: 'tpl-gf30', fromComponentId: 'cap-100nf', fromPinId: 'a', toComponentId: 'bb-1', toPinId: 'top_pos22', color: '#dc4a38', lift: 0.65 },
      { id: 'tpl-gf31', fromComponentId: 'cap-100nf', fromPinId: 'b', toComponentId: 'bb-1', toPinId: 'top_neg22', color: '#2c3138', lift: 0.55 },
    ],
    defaultGpioModes: { '4': 'HIGH', '5': 'HIGH', '18': 'BLINK', '19': 'LOW' },
    defaultGpioPwm: {},
  },
  {
    id: 'genuflex-v1-iot',
    name: 'GENU-Flex V1 IoT ครบชุดตาม Notion',
    badge: 'GENU-Flex V1',
    description:
      'ครบชุด Notion V1: I2C Hub 4ch + 2× MPU6050 (0x68/0x69) + AS5600 (0x36) + OLED (0x3C) + Li-Po 3.7V + VBAT Divider (GPIO0) + E-Release (GPIO2) + Hall Detent (GPIO3) + Status LED (GPIO18) + ปุ่มตั้งศูนย์ (GPIO19)',
    components: [
      ...makeBaseBench(),
      { id: 'i2c-hub-1', definitionId: 'i2c-hub-4ch', transform: { position: { x: -2.8, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'mpu-thigh', definitionId: 'mpu6050-module', transform: { position: { x: -0.9, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'mpu-shin', definitionId: 'mpu6050-module', transform: { position: { x: 0.9, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'as5600-1', definitionId: 'as5600-module', transform: { position: { x: 2.8, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'oled-1', definitionId: 'oled', transform: { position: { x: 4.9, y: 0, z: -3.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'lipo-1', definitionId: 'lipo-battery-3v7', transform: { position: { x: -4.4, y: 0, z: 3.65 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'vbat-div-1', definitionId: 'vbat-divider-module', transform: { position: { x: -2.5, y: 0, z: 3.55 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'estop-1', definitionId: 'emergency-release-switch', transform: { position: { x: -0.7, y: 0, z: 3.55 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'hall-1', definitionId: 'hall-detent-sensor', transform: { position: { x: 1.1, y: 0, z: 3.55 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'btn-calib', definitionId: 'tactile-button', transform: { position: { x: 2.9, y: 0, z: 3.55 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'resistor-led', definitionId: 'resistor', transform: { position: tplBbPos(13, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 220 } },
      { id: 'led-status', definitionId: 'led', transform: { position: tplBbPos(17.5, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { color: '#22c55e', ledIndex: 0 } },
      { id: 'cap-100uf', definitionId: 'capacitor-100uf', transform: { position: tplBbPos(20.5, 'h'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
      { id: 'cap-100nf', definitionId: 'capacitor-100nf', transform: { position: tplBbPos(20.5, 'c'), rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
    ],
    wires: [
      // Regulated 3.3V & common GND rails (bridged top <-> bottom rails)
      { id: 'tpl-gv1', fromComponentId: 'esp32-1', fromPinId: '3V3', toComponentId: 'bb-1', toPinId: 'top_pos1', color: '#dc4a38', lift: 1.2 },
      { id: 'tpl-gv2', fromComponentId: 'esp32-1', fromPinId: 'GND', toComponentId: 'bb-1', toPinId: 'top_neg1', color: '#2c3138', lift: 1.0 },
      { id: 'tpl-gv3', fromComponentId: 'bb-1', fromPinId: 'top_pos23', toComponentId: 'bb-1', toPinId: 'bot_pos23', color: '#dc4a38', lift: 0.45 },
      { id: 'tpl-gv4', fromComponentId: 'bb-1', fromPinId: 'top_neg23', toComponentId: 'bb-1', toPinId: 'bot_neg23', color: '#2c3138', lift: 0.45 },
      // I2C 4-Channel Hub (GPIO4 SDA, GPIO5 SCL -> Hub -> Columns 5 & 8)
      { id: 'tpl-gv5', fromComponentId: 'i2c-hub-1', fromPinId: 'vcc', toComponentId: 'bb-1', toPinId: 'top_pos2', color: '#dc4a38', lift: 1.1 },
      { id: 'tpl-gv6', fromComponentId: 'i2c-hub-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'top_neg2', color: '#2c3138', lift: 0.95 },
      { id: 'tpl-gv7', fromComponentId: 'esp32-1', fromPinId: '4', toComponentId: 'i2c-hub-1', toPinId: 'sda_in', color: '#ea7a28', lift: 1.55 },
      { id: 'tpl-gv8', fromComponentId: 'esp32-1', fromPinId: '5', toComponentId: 'i2c-hub-1', toPinId: 'scl_in', color: '#e0ab24', lift: 1.75 },
      { id: 'tpl-gv9', fromComponentId: 'i2c-hub-1', fromPinId: 'sda_out', toComponentId: 'bb-1', toPinId: 'a5', color: '#ea7a28', lift: 1.4 },
      { id: 'tpl-gv10', fromComponentId: 'i2c-hub-1', fromPinId: 'scl_out', toComponentId: 'bb-1', toPinId: 'a8', color: '#e0ab24', lift: 1.5 },
      // Thigh MPU6050 (AD0 -> GND = 0x68)
      { id: 'tpl-gv11', fromComponentId: 'mpu-thigh', fromPinId: 'vcc', toComponentId: 'bb-1', toPinId: 'top_pos3', color: '#dc4a38', lift: 1.1 },
      { id: 'tpl-gv12', fromComponentId: 'mpu-thigh', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'top_neg3', color: '#2c3138', lift: 0.95 },
      { id: 'tpl-gv13', fromComponentId: 'mpu-thigh', fromPinId: 'ad0', toComponentId: 'bb-1', toPinId: 'top_neg4', color: '#2c3138', lift: 0.85 },
      { id: 'tpl-gv14', fromComponentId: 'mpu-thigh', fromPinId: 'sda', toComponentId: 'bb-1', toPinId: 'b5', color: '#ea7a28', lift: 1.3 },
      { id: 'tpl-gv15', fromComponentId: 'mpu-thigh', fromPinId: 'scl', toComponentId: 'bb-1', toPinId: 'b8', color: '#e0ab24', lift: 1.4 },
      // Shin MPU6050 (AD0 -> 3.3V = 0x69)
      { id: 'tpl-gv16', fromComponentId: 'mpu-shin', fromPinId: 'vcc', toComponentId: 'bb-1', toPinId: 'top_pos7', color: '#dc4a38', lift: 1.1 },
      { id: 'tpl-gv17', fromComponentId: 'mpu-shin', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'top_neg7', color: '#2c3138', lift: 0.95 },
      { id: 'tpl-gv18', fromComponentId: 'mpu-shin', fromPinId: 'ad0', toComponentId: 'bb-1', toPinId: 'top_pos8', color: '#825bc4', lift: 0.9 },
      { id: 'tpl-gv19', fromComponentId: 'mpu-shin', fromPinId: 'sda', toComponentId: 'bb-1', toPinId: 'c5', color: '#ea7a28', lift: 1.3 },
      { id: 'tpl-gv20', fromComponentId: 'mpu-shin', fromPinId: 'scl', toComponentId: 'bb-1', toPinId: 'c8', color: '#e0ab24', lift: 1.4 },
      // AS5600 Rotary Magnetic Sensor (0x36)
      { id: 'tpl-gv21', fromComponentId: 'as5600-1', fromPinId: 'vcc', toComponentId: 'bb-1', toPinId: 'top_pos11', color: '#dc4a38', lift: 1.1 },
      { id: 'tpl-gv22', fromComponentId: 'as5600-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'top_neg11', color: '#2c3138', lift: 0.95 },
      { id: 'tpl-gv23', fromComponentId: 'as5600-1', fromPinId: 'sda', toComponentId: 'bb-1', toPinId: 'd5', color: '#ea7a28', lift: 1.5 },
      { id: 'tpl-gv24', fromComponentId: 'as5600-1', fromPinId: 'scl', toComponentId: 'bb-1', toPinId: 'd8', color: '#e0ab24', lift: 1.6 },
      // OLED SSD1306 (0x3C)
      { id: 'tpl-gv25', fromComponentId: 'oled-1', fromPinId: 'vcc', toComponentId: 'bb-1', toPinId: 'top_pos15', color: '#dc4a38', lift: 1.15 },
      { id: 'tpl-gv26', fromComponentId: 'oled-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'top_neg15', color: '#2c3138', lift: 1.0 },
      { id: 'tpl-gv27', fromComponentId: 'oled-1', fromPinId: 'sda', toComponentId: 'bb-1', toPinId: 'e5', color: '#ea7a28', lift: 1.65 },
      { id: 'tpl-gv28', fromComponentId: 'oled-1', fromPinId: 'scl', toComponentId: 'bb-1', toPinId: 'e8', color: '#e0ab24', lift: 1.75 },
      // Li-Po 3.7V -> VBAT Divider (100k/100k) -> GPIO0 ADC
      { id: 'tpl-gv29', fromComponentId: 'lipo-1', fromPinId: 'pos', toComponentId: 'vbat-div-1', toPinId: 'vbat_in', color: '#dc4a38', lift: 0.85 },
      { id: 'tpl-gv30', fromComponentId: 'lipo-1', fromPinId: 'neg', toComponentId: 'bb-1', toPinId: 'bot_neg2', color: '#2c3138', lift: 0.85 },
      { id: 'tpl-gv31', fromComponentId: 'vbat-div-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'bot_neg4', color: '#2c3138', lift: 0.85 },
      { id: 'tpl-gv32', fromComponentId: 'vbat-div-1', fromPinId: 'vout_adc', toComponentId: 'esp32-1', toPinId: '0', color: '#825bc4', lift: 1.45 },
      // Emergency Release Switch (GPIO2) & Hall Detent Lock Sensor (GPIO3)
      { id: 'tpl-gv33', fromComponentId: 'estop-1', fromPinId: 'sig', toComponentId: 'esp32-1', toPinId: '2', color: '#dc4a38', lift: 1.5 },
      { id: 'tpl-gv34', fromComponentId: 'estop-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'bot_neg8', color: '#2c3138', lift: 0.85 },
      { id: 'tpl-gv35', fromComponentId: 'hall-1', fromPinId: 'vcc', toComponentId: 'bb-1', toPinId: 'bot_pos11', color: '#dc4a38', lift: 0.9 },
      { id: 'tpl-gv36', fromComponentId: 'hall-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'bot_neg11', color: '#2c3138', lift: 0.85 },
      { id: 'tpl-gv37', fromComponentId: 'hall-1', fromPinId: 'out', toComponentId: 'esp32-1', toPinId: '3', color: '#2d70c4', lift: 1.6 },
      // Status LED (GPIO18) & Calibration Button (GPIO19)
      { id: 'tpl-gv38', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'resistor-led', toPinId: 'a', color: '#389861', lift: 1.9 },
      { id: 'tpl-gv39', fromComponentId: 'resistor-led', fromPinId: 'b', toComponentId: 'led-status', toPinId: 'anode', color: '#389861', lift: 0.65 },
      { id: 'tpl-gv40', fromComponentId: 'led-status', fromPinId: 'cathode', toComponentId: 'bb-1', toPinId: 'top_neg17', color: '#2c3138', lift: 0.6 },
      { id: 'tpl-gv41', fromComponentId: 'esp32-1', fromPinId: '19', toComponentId: 'btn-calib', toPinId: 'sig', color: '#2d70c4', lift: 1.35 },
      { id: 'tpl-gv42', fromComponentId: 'btn-calib', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'bot_neg15', color: '#2c3138', lift: 0.9 },
      // Decoupling Capacitors (100µF + 0.1µF)
      { id: 'tpl-gv43', fromComponentId: 'cap-100uf', fromPinId: 'pos', toComponentId: 'bb-1', toPinId: 'top_pos20', color: '#dc4a38', lift: 0.6 },
      { id: 'tpl-gv44', fromComponentId: 'cap-100uf', fromPinId: 'neg', toComponentId: 'bb-1', toPinId: 'top_neg21', color: '#2c3138', lift: 0.55 },
      { id: 'tpl-gv45', fromComponentId: 'cap-100nf', fromPinId: 'a', toComponentId: 'bb-1', toPinId: 'top_pos22', color: '#dc4a38', lift: 0.65 },
      { id: 'tpl-gv46', fromComponentId: 'cap-100nf', fromPinId: 'b', toComponentId: 'bb-1', toPinId: 'top_neg22', color: '#2c3138', lift: 0.55 },
    ],
    defaultGpioModes: { '0': 'LOW', '2': 'HIGH', '3': 'HIGH', '4': 'HIGH', '5': 'HIGH', '18': 'BLINK', '19': 'LOW' },
    defaultGpioPwm: {},
  },
]

function breadboardNetKey(compId: string, pinId: string): string {
  return getBreadboardHoleNetKey(compId, pinId)
}

function pinNodeKey(comp: ComponentInstance, pinId: string): string {
  if (comp.definitionId === 'breadboard') return breadboardNetKey(comp.id, pinId)
  if (comp.definitionId === 'esp32') return `${comp.id}:${normalizePinId(pinId)}`
  return `${comp.id}:${pinId}`
}

class UnionFind {
  parent = new Map<string, string>()

  find(x: string): string {
    if (!this.parent.has(x)) this.parent.set(x, x)
    const p = this.parent.get(x)!
    if (p !== x) {
      const r = this.find(p)
      this.parent.set(x, r)
      return r
    }
    return x
  }

  union(a: string, b: string) {
    const ra = this.find(a)
    const rb = this.find(b)
    if (ra !== rb) this.parent.set(ra, rb)
  }
}

export function evaluateSandboxCircuit(
  components: ComponentInstance[],
  wires: SceneWireSpec[],
  gpioModes: Record<string, SandboxGpioMode>,
  gpioPwm: Record<string, number>,
  elapsedMs: number,
  safeToPower: boolean,
  running: boolean,
  customPinDrives?: Record<string, SandboxPinDrive> | null,
): SandboxLiveEvaluation {
  const compMap = new Map(components.map((c) => [c.id, c]))
  const uf = new UnionFind()
  const wiredBbNets = new Set<string>()

  for (const w of wires) {
    const a = compMap.get(w.fromComponentId)
    const b = compMap.get(w.toComponentId)
    if (!a || !b) continue
    const kA = pinNodeKey(a, w.fromPinId)
    const kB = pinNodeKey(b, w.toPinId)
    if (a.definitionId === 'breadboard') wiredBbNets.add(kA)
    if (b.definitionId === 'breadboard') wiredBbNets.add(kB)
    uf.union(kA, kB)
  }

  // Union physical breadboard socket contacts for through-hole components sitting on breadboard holes
  const bbContacts = getBreadboardPinContacts(components)
  for (const contact of bbContacts) {
    const pKey = pinNodeKey(contact.component, contact.pinId)
    const bbKey = breadboardNetKey(contact.breadboardId, contact.holeId)
    uf.union(pKey, bbKey)
  }

  // Also build a signal-propagation UF that bridges series resistors (a <-> b) so GPIO -> R -> LED resolves cleanly
  const signalUf = new UnionFind()
  for (const w of wires) {
    const a = compMap.get(w.fromComponentId)
    const b = compMap.get(w.toComponentId)
    if (!a || !b) continue
    signalUf.union(pinNodeKey(a, w.fromPinId), pinNodeKey(b, w.toPinId))
  }
  for (const contact of bbContacts) {
    signalUf.union(
      pinNodeKey(contact.component, contact.pinId),
      breadboardNetKey(contact.breadboardId, contact.holeId),
    )
  }

  // Track lowest series resistor value per bridged net.
  // Only bridge low-impedance series resistors (<= 2.2 kΩ, e.g. 100Ω/220Ω/330Ω/1kΩ)
  // so 10 kΩ dividers and 100 kΩ MOSFET pull-down resistors do NOT short GPIO nets to GND.
  const resistorOhmsByRoot = new Map<string, number>()
  for (const c of components) {
    if (c.definitionId === 'resistor') {
      const ohms = Number(c.properties.ohms ?? 220)
      if (ohms <= 2200) {
        const aKey = `${c.id}:a`
        const bKey = `${c.id}:b`
        signalUf.union(aKey, bKey)
        const root = signalUf.find(aKey)
        resistorOhmsByRoot.set(root, ohms)
      }
    }
  }

  const esp = components.find((c) => c.definitionId === 'esp32')
  const gndRoots = new Set<string>()
  const vccRoots = new Set<string>()
  const gpioRoots = new Map<string, string>() // pinNum -> signalUf root
  const connectedPins = new Set<string>()
  const v33Roots = new Set<string>()

  if (esp) {
    for (const g of ['GND', 'GND_L', 'GND_R']) {
      gndRoots.add(uf.find(`${esp.id}:${g}`))
      gndRoots.add(signalUf.find(`${esp.id}:${g}`))
    }
    v33Roots.add(signalUf.find(`${esp.id}:3V3`))
    for (const p of ['3V3', 'VIN', '5V']) {
      vccRoots.add(signalUf.find(`${esp.id}:${p}`))
    }
    for (const w of wires) {
      if (w.fromComponentId === esp.id) {
        const norm = normalizePinId(w.fromPinId)
        if (/^\d+$/.test(norm)) {
          connectedPins.add(norm)
          gpioRoots.set(norm, signalUf.find(`${esp.id}:${norm}`))
        }
      }
      if (w.toComponentId === esp.id) {
        const norm = normalizePinId(w.toPinId)
        if (/^\d+$/.test(norm)) {
          connectedPins.add(norm)
          gpioRoots.set(norm, signalUf.find(`${esp.id}:${norm}`))
        }
      }
    }
  }

  // Pass 0: bridge powered 4-channel I2C hubs (sda_in <-> sda_out, scl_in <-> scl_out) before I2C sensor evaluation
  for (const c of components) {
    if (c.definitionId !== 'i2c-hub-4ch') continue
    const vccRoot = signalUf.find(`${c.id}:vcc`)
    const gndRoot = uf.find(`${c.id}:gnd`)
    if (v33Roots.has(vccRoot) && gndRoots.has(gndRoot)) {
      signalUf.union(`${c.id}:sda_in`, `${c.id}:sda_out`)
      signalUf.union(`${c.id}:scl_in`, `${c.id}:scl_out`)
    }
  }

  const blinkPhase = Math.floor(elapsedMs / 500) % 2 === 0

  const isGpioHigh = (
    pin: string,
  ): { high: boolean; intensity: number; duty: number; mode: SandboxGpioMode; frequency?: number; angle?: number } => {
    if (!running || !safeToPower) return { high: false, intensity: 0, duty: 0, mode: 'LOW' }
    if (customPinDrives) {
      const custom = customPinDrives[pin]
      if (!custom) return { high: false, intensity: 0, duty: 0, mode: 'LOW' }
      return {
        high: custom.high,
        intensity: custom.intensity,
        duty: custom.duty,
        mode: custom.mode,
        frequency: custom.frequency,
        angle: custom.angle,
      }
    }
    const mode = gpioModes[pin] ?? 'HIGH'
    const duty = Math.max(0, Math.min(100, gpioPwm[pin] ?? 50))
    if (mode === 'LOW') return { high: false, intensity: 0, duty: 0, mode }
    if (mode === 'HIGH') return { high: true, intensity: 1, duty: 100, mode }
    if (mode === 'BLINK') {
      return { high: blinkPhase, intensity: blinkPhase ? 1 : 0, duty: blinkPhase ? 100 : 0, mode }
    }
    // PWM
    return { high: duty > 0, intensity: duty / 100, duty, mode }
  }

  const findDrivingGpioForRoot = (root: string): string | null => {
    const targetRoot = signalUf.find(root)
    for (const [pin, r] of gpioRoots.entries()) {
      if (signalUf.find(r) === targetRoot) return pin
    }
    return null
  }

  const componentStates: Record<string, SandboxComponentLiveState> = {}
  const gpioTargetMap = new Map<string, string[]>()
  for (const pin of connectedPins) {
    gpioTargetMap.set(pin, [])
  }

  let anyActive = false
  let activeAngle = 0
  let activeFrequency = 0
  const activeMosfetDrainNets = new Map<string, { pin: string; intensity: number }>()

  // Pass 1: evaluate AO3400 N-MOSFET low-side switches first so motors wired to their Drain see live conduction
  for (const c of components) {
    if (c.definitionId !== 'ao3400-mosfet') continue
    const label = componentRegistry.get(c.definitionId)?.shortLabel ?? c.definitionId
    const gateRoot = signalUf.find(`${c.id}:gate`)
    const sourceRoot = uf.find(`${c.id}:source`)
    const drainRoot = uf.find(`${c.id}:drain`)
    const hasGround = gndRoots.has(sourceRoot)
    const drivingPin = findDrivingGpioForRoot(gateRoot)
    if (drivingPin) gpioTargetMap.get(drivingPin)?.push(`${label} (${c.id})`)

    let energized = false
    let intensity = 0
    if (running && safeToPower && hasGround && drivingPin) {
      const drv = isGpioHigh(drivingPin)
      energized = drv.high
      intensity = drv.intensity
      if (energized) {
        anyActive = true
        activeMosfetDrainNets.set(drainRoot, { pin: drivingPin, intensity })
      }
    }
    componentStates[c.id] = { energized, intensity, drivenByPin: drivingPin }
  }

  for (const c of components) {
    if (
      c.definitionId === 'esp32' ||
      c.definitionId === 'breadboard' ||
      c.definitionId === 'resistor' ||
      c.definitionId === 'ao3400-mosfet'
    ) {
      continue
    }

    const label = componentRegistry.get(c.definitionId)?.shortLabel ?? c.definitionId

    if (c.definitionId === 'coin-vibe-motor') {
      const posRoot = uf.find(`${c.id}:pos`)
      const negRoot = uf.find(`${c.id}:neg`)
      const powered = vccRoots.has(signalUf.find(`${c.id}:pos`)) || vccRoots.has(posRoot)
      const mosfetDrive = activeMosfetDrainNets.get(negRoot)
      const directGnd = gndRoots.has(negRoot)
      const energized = Boolean(running && safeToPower && powered && (mosfetDrive || directGnd))
      const intensity = energized ? (mosfetDrive ? mosfetDrive.intensity : 1) : 0
      const drivingPin = mosfetDrive?.pin ?? null
      if (drivingPin) gpioTargetMap.get(drivingPin)?.push(`${label} (${c.id})`)
      if (energized) anyActive = true
      componentStates[c.id] = { energized, intensity, drivenByPin: drivingPin, currentMa: energized ? 78 : 0 }
    } else if (c.definitionId === 'rgb-led-ca') {
      const anodeRoot = signalUf.find(`${c.id}:anode`)
      const hasAnode = vccRoots.has(anodeRoot)
      let energized = false
      let maxIntensity = 0
      let firstPin: string | null = null
      for (const ch of ['r', 'g', 'b'] as const) {
        const chRoot = signalUf.find(`${c.id}:${ch}`)
        const dp = findDrivingGpioForRoot(chRoot)
        if (dp) {
          if (!firstPin) firstPin = dp
          gpioTargetMap.get(dp)?.push(`${label} ${ch.toUpperCase()} (${c.id})`)
          if (running && safeToPower && hasAnode) {
            const drv = isGpioHigh(dp)
            // Common-Anode is active-LOW: GPIO LOW sinks current (100% on); PWM inverts duty
            const sinkIntensity = drv.high ? Math.max(0, 1 - drv.intensity) : 1
            if (sinkIntensity > 0.05) {
              energized = true
              maxIntensity = Math.max(maxIntensity, sinkIntensity)
            }
          }
        } else if (running && safeToPower && hasAnode && gndRoots.has(chRoot)) {
          energized = true
          maxIntensity = 1
        }
      }
      if (energized) anyActive = true
      componentStates[c.id] = { energized, intensity: maxIntensity, drivenByPin: firstPin }
    } else if (c.definitionId === 'fsr-sensor') {
      const p1Root = signalUf.find(`${c.id}:p1`)
      const p2Root = signalUf.find(`${c.id}:p2`)
      const adcPin = findDrivingGpioForRoot(p2Root)
      if (adcPin) gpioTargetMap.get(adcPin)?.push(`${label} (${c.id})`)
      const energized = Boolean(running && safeToPower && vccRoots.has(p1Root))
      componentStates[c.id] = { energized, intensity: energized ? 0.8 : 0, drivenByPin: adcPin }
    } else if (c.definitionId === 'i2c-hub-4ch') {
      const vccRoot = signalUf.find(`${c.id}:vcc`)
      const gndRoot = uf.find(`${c.id}:gnd`)
      const sdaPin = findDrivingGpioForRoot(signalUf.find(`${c.id}:sda_in`))
      const sclPin = findDrivingGpioForRoot(signalUf.find(`${c.id}:scl_in`))
      if (sdaPin) gpioTargetMap.get(sdaPin)?.push(`${label} SDA (${c.id})`)
      if (sclPin) gpioTargetMap.get(sclPin)?.push(`${label} SCL (${c.id})`)
      const energized = Boolean(running && safeToPower && v33Roots.has(vccRoot) && gndRoots.has(gndRoot))
      if (energized) anyActive = true
      componentStates[c.id] = { energized, intensity: energized ? 1 : 0, drivenByPin: sdaPin ?? sclPin, currentMa: energized ? 1.2 : 0 }
    } else if (c.definitionId === 'lipo-battery-3v7') {
      const posWired = wires.some((w) => (w.fromComponentId === c.id && w.fromPinId === 'pos') || (w.toComponentId === c.id && w.toPinId === 'pos'))
      const negRoot = uf.find(`${c.id}:neg`)
      const energized = Boolean(running && safeToPower && posWired && gndRoots.has(negRoot))
      if (energized) anyActive = true
      componentStates[c.id] = { energized, intensity: energized ? 1 : 0, drivenByPin: null }
    } else if (c.definitionId === 'vbat-divider-module') {
      const gndRoot = uf.find(`${c.id}:gnd`)
      const vbatWired = wires.some((w) => (w.fromComponentId === c.id && w.fromPinId === 'vbat_in') || (w.toComponentId === c.id && w.toPinId === 'vbat_in'))
      const adcPin = findDrivingGpioForRoot(signalUf.find(`${c.id}:vout_adc`))
      if (adcPin) gpioTargetMap.get(adcPin)?.push(`${label} ADC (${c.id})`)
      const energized = Boolean(running && safeToPower && gndRoots.has(gndRoot) && vbatWired && adcPin)
      if (energized) anyActive = true
      componentStates[c.id] = { energized, intensity: energized ? 1 : 0, drivenByPin: adcPin, currentMa: energized ? 0.02 : 0 }
    } else if (c.definitionId === 'emergency-release-switch') {
      const gndRoot = uf.find(`${c.id}:gnd`)
      const sigPin = findDrivingGpioForRoot(signalUf.find(`${c.id}:sig`))
      if (sigPin) gpioTargetMap.get(sigPin)?.push(`${label} (${c.id})`)
      const energized = Boolean(running && safeToPower && sigPin && gndRoots.has(gndRoot))
      if (energized) anyActive = true
      componentStates[c.id] = { energized, intensity: energized ? 1 : 0, drivenByPin: sigPin }
    } else if (c.definitionId === 'hall-detent-sensor') {
      const vccRoot = signalUf.find(`${c.id}:vcc`)
      const gndRoot = uf.find(`${c.id}:gnd`)
      const outPin = findDrivingGpioForRoot(signalUf.find(`${c.id}:out`))
      if (outPin) gpioTargetMap.get(outPin)?.push(`${label} (${c.id})`)
      const energized = Boolean(running && safeToPower && v33Roots.has(vccRoot) && gndRoots.has(gndRoot))
      if (energized) anyActive = true
      componentStates[c.id] = { energized, intensity: energized ? 1 : 0, drivenByPin: outPin, currentMa: energized ? 4.0 : 0 }
    } else if (c.definitionId === 'mpu6050-module' || c.definitionId === 'as5600-module' || c.definitionId === 'oled') {
      const vccRoot = signalUf.find(`${c.id}:vcc`)
      const gndRoot = uf.find(`${c.id}:gnd`)
      const sdaPin = findDrivingGpioForRoot(signalUf.find(`${c.id}:sda`))
      const sclPin = findDrivingGpioForRoot(signalUf.find(`${c.id}:scl`))
      if (sdaPin) gpioTargetMap.get(sdaPin)?.push(`${label} SDA (${c.id})`)
      if (sclPin) gpioTargetMap.get(sclPin)?.push(`${label} SCL (${c.id})`)
      const energized = Boolean(running && safeToPower && vccRoots.has(vccRoot) && gndRoots.has(gndRoot))
      if (energized) anyActive = true
      componentStates[c.id] = {
        energized,
        intensity: energized ? 1 : 0,
        drivenByPin: sdaPin ?? sclPin,
        currentMa: energized
          ? c.definitionId === 'mpu6050-module'
            ? 3.8
            : c.definitionId === 'as5600-module'
              ? 6.5
              : 18
          : 0,
      }
    } else if (c.definitionId === 'capacitor-100uf' || c.definitionId === 'capacitor-100nf') {
      const pA = c.definitionId === 'capacitor-100uf' ? 'pos' : 'a'
      const pB = c.definitionId === 'capacitor-100uf' ? 'neg' : 'b'
      const rA = uf.find(`${c.id}:${pA}`)
      const rB = uf.find(`${c.id}:${pB}`)
      const energized = Boolean(
        running &&
          safeToPower &&
          ((vccRoots.has(rA) && gndRoots.has(rB)) || (vccRoots.has(rB) && gndRoots.has(rA))),
      )
      componentStates[c.id] = { energized, intensity: energized ? 1 : 0, drivenByPin: null }
    } else if (c.definitionId === 'led') {
      const anodeRoot = signalUf.find(`${c.id}:anode`)
      const cathodeRoot = signalUf.find(`${c.id}:cathode`)
      const hasGround = gndRoots.has(cathodeRoot) || gndRoots.has(uf.find(`${c.id}:cathode`))
      const drivingPin = findDrivingGpioForRoot(anodeRoot)
      const directVcc = vccRoots.has(anodeRoot)

      if (drivingPin) gpioTargetMap.get(drivingPin)?.push(`${label} (${c.id})`)

      let energized = false
      let intensity = 0
      const ohms = resistorOhmsByRoot.get(anodeRoot) ?? 220
      const currentFactor = ohms <= 330 ? 1 : ohms <= 2000 ? 0.42 : 0.16
      const currentMa = ohms > 0 ? Number(((3.3 - 2.0) / ohms * 1000).toFixed(2)) : 0

      if (running && safeToPower && hasGround) {
        if (drivingPin) {
          const drv = isGpioHigh(drivingPin)
          energized = drv.high
          intensity = drv.intensity * currentFactor
        } else if (directVcc) {
          energized = true
          intensity = currentFactor
        }
      }
      if (energized) anyActive = true
      componentStates[c.id] = { energized, intensity, drivenByPin: drivingPin, currentMa }
    } else if (c.definitionId === 'buzzer') {
      const posRoot = signalUf.find(`${c.id}:pos`)
      const negRoot = signalUf.find(`${c.id}:neg`)
      const hasGround = gndRoots.has(negRoot)
      const drivingPin = findDrivingGpioForRoot(posRoot)
      if (drivingPin) gpioTargetMap.get(drivingPin)?.push(`${label} (${c.id})`)

      let energized = false
      let frequency = 0
      if (running && safeToPower && hasGround && drivingPin) {
        const drv = isGpioHigh(drivingPin)
        energized = drv.high
        frequency = energized
          ? (drv.frequency !== undefined && drv.frequency > 0 ? drv.frequency : Math.round(320 + drv.duty * 8.8))
          : 0
      }
      if (energized) {
        anyActive = true
        activeFrequency = frequency
      }
      componentStates[c.id] = { energized, intensity: energized ? 1 : 0, drivenByPin: drivingPin, frequency }
    } else if (c.definitionId === 'servo') {
      const sigRoot = signalUf.find(`${c.id}:sig`)
      const gndRoot = signalUf.find(`${c.id}:gnd`)
      const vccRoot = signalUf.find(`${c.id}:vcc`)
      const powered = gndRoots.has(gndRoot) && vccRoots.has(vccRoot)
      const drivingPin = findDrivingGpioForRoot(sigRoot)
      if (drivingPin) gpioTargetMap.get(drivingPin)?.push(`${label} (${c.id})`)

      let angle = 0
      let energized = false
      if (running && safeToPower && powered && drivingPin) {
        if (customPinDrives) {
          const drv = isGpioHigh(drivingPin)
          if (drv.angle !== undefined) {
            angle = Math.max(0, Math.min(180, Math.round(drv.angle)))
            energized = angle > 0
          } else if (drv.mode === 'PWM') {
            angle = Math.round((drv.duty / 100) * 180)
            energized = drv.duty > 0
          } else if (drv.high) {
            angle = 90
            energized = true
          }
        } else {
          const mode = gpioModes[drivingPin] ?? 'PWM'
          const duty = Math.max(0, Math.min(100, gpioPwm[drivingPin] ?? 50))
          if (mode === 'HIGH') {
            angle = 90
            energized = true
          } else if (mode === 'BLINK') {
            angle = blinkPhase ? 90 : 0
            energized = blinkPhase
          } else if (mode === 'PWM') {
            angle = Math.round((duty / 100) * 180)
            energized = duty > 0
          }
        }
      }
      if (energized) anyActive = true
      activeAngle = angle
      componentStates[c.id] = { energized, intensity: energized ? 1 : 0, drivenByPin: drivingPin, angle }
    } else {
      // Generic actuators (relay, dc-motor, water-pump, neopixel-ring, rgb-led, etc.)
      const def = componentRegistry.get(c.definitionId)
      let drivingPin: string | null = null
      for (const p of def?.pins ?? []) {
        const r = signalUf.find(`${c.id}:${p.id}`)
        const dp = findDrivingGpioForRoot(r)
        if (dp) {
          drivingPin = dp
          gpioTargetMap.get(dp)?.push(`${label} (${c.id})`)
          break
        }
      }
      const drv = drivingPin ? isGpioHigh(drivingPin) : { high: false, intensity: 0, duty: 0 }
      if (drv.high) anyActive = true
      componentStates[c.id] = {
        energized: drv.high,
        intensity: drv.intensity,
        drivenByPin: drivingPin,
        ...(c.definitionId === 'solar-panel'
          ? { angle: drv.high ? Math.round(20 + drv.intensity * 140) : 90 }
          : {}),
      }
    }
  }

  const connectedGpios: ConnectedGpioSummary[] = Array.from(connectedPins)
    .sort((a, b) => Number(a) - Number(b))
    .map((pin) => {
      const drv = isGpioHigh(pin)
      const mode = customPinDrives ? drv.mode : (gpioModes[pin] ?? 'HIGH')
      const pwm = customPinDrives ? drv.duty : (gpioPwm[pin] ?? 50)
      return {
        pin,
        mode,
        pwm,
        isHigh: drv.high,
        targets: gpioTargetMap.get(pin) ?? [],
      }
    })

  const onboardLed =
    running &&
    safeToPower &&
    (customPinDrives && customPinDrives['2']
      ? customPinDrives['2'].high
      : connectedPins.has('2')
        ? isGpioHigh('2').high
        : blinkPhase)

  // Compute live electrical state of every breadboard rail & 5-hole strip for real-time 3D visualization
  const breadboardNetStates: Record<string, BreadboardNetPowerState> = {}
  const directGndRoots = new Set<string>()
  const direct3v3Roots = new Set<string>()
  const direct5vRoots = new Set<string>()
  const directGpioByRoot = new Map<string, string>()

  if (esp) {
    for (const g of ['GND', 'GND_L', 'GND_R']) directGndRoots.add(uf.find(`${esp.id}:${g}`))
    direct3v3Roots.add(uf.find(`${esp.id}:3V3`))
    for (const p of ['VIN', '5V']) direct5vRoots.add(uf.find(`${esp.id}:${p}`))
    for (const pin of connectedPins) {
      directGpioByRoot.set(uf.find(`${esp.id}:${pin}`), pin)
    }
  }

  for (const c of components) {
    if (c.definitionId !== 'breadboard') continue
    const candidateNets = [
      `${c.id}:rail_top_pos`,
      `${c.id}:rail_top_neg`,
      `${c.id}:rail_bot_pos`,
      `${c.id}:rail_bot_neg`,
    ]
    for (let col = 1; col <= BREADBOARD_LAYOUT.cols; col++) {
      candidateNets.push(`${c.id}:col_${col}_front`, `${c.id}:col_${col}_back`)
    }
    for (const netKey of candidateNets) {
      const root = uf.find(netKey)
      const sigRoot = signalUf.find(netKey)
      const has5v = direct5vRoots.has(root)
      const has3v3 = direct3v3Roots.has(root)
      const hasGnd = directGndRoots.has(root)
      const directGpio = directGpioByRoot.get(root)
      const bridgedGpio = findDrivingGpioForRoot(sigRoot)
      const isWired = wiredBbNets.has(netKey) || root !== netKey

      if (!safeToPower && ((hasGnd && (has5v || has3v3)) || (has5v && has3v3))) {
        breadboardNetStates[netKey] = 'fault'
      } else if (has5v) {
        breadboardNetStates[netKey] = '5v'
      } else if (has3v3) {
        breadboardNetStates[netKey] = '3v3'
      } else if (hasGnd) {
        breadboardNetStates[netKey] = 'gnd'
      } else if (directGpio) {
        breadboardNetStates[netKey] = isGpioHigh(directGpio).high ? 'gpio-high' : 'gpio-low'
      } else if (isWired && bridgedGpio && isGpioHigh(bridgedGpio).high) {
        breadboardNetStates[netKey] = 'gpio-high'
      } else if (isWired && (vccRoots.has(sigRoot) && running && safeToPower)) {
        breadboardNetStates[netKey] = '3v3'
      } else if (isWired) {
        breadboardNetStates[netKey] = 'signal'
      }
    }
  }

  const statusSummary = !safeToPower
    ? 'ตัดไฟอัตโนมัติ (พบการต่อผิด)'
    : !running
      ? `พร้อมทดลอง · ${connectedGpios.length} GPIO เชื่อมต่อ`
      : connectedGpios.length === 0
        ? 'กำลังทำงาน · ต่อสายเข้าขา GPIO เพื่อสั่งงาน'
        : connectedGpios
            .map((g) => `IO${g.pin}:${g.mode === 'PWM' ? `${g.pwm}%` : g.isHigh ? 'HIGH' : 'LOW'}`)
            .slice(0, 3)
            .join(' · ')

  return {
    componentStates,
    breadboardNetStates,
    connectedGpios,
    anyActive,
    onboardLed,
    statusSummary,
    activeAngle,
    activeFrequency,
  }
}

export type GenuFlexLabSubsystemStatus = 'ok' | 'error' | 'unavailable'

export interface GenuFlexLabReadiness {
  hasGenuFlexHardware: boolean
  powered: boolean
  i2cHubActive: boolean
  subsystems: {
    thighImu: GenuFlexLabSubsystemStatus
    shinImu: GenuFlexLabSubsystemStatus
    as5600: GenuFlexLabSubsystemStatus
    oled: GenuFlexLabSubsystemStatus
    batteryAdc: GenuFlexLabSubsystemStatus
    emergencySwitch: GenuFlexLabSubsystemStatus
    detentLock: GenuFlexLabSubsystemStatus
    calibButton: GenuFlexLabSubsystemStatus
    statusLed: GenuFlexLabSubsystemStatus
  }
  sensorStatus: GenuFlexSensorStatusMap
  measurableMetrics: string[]
  unavailableMetrics: string[]
  errorCodes: GenuFlexAlertCode[]
  detectedPins: {
    sdaPin: string | null
    sclPin: string | null
    vbatAdcPin: string | null
    emergencyPin: string | null
    detentPin: string | null
    calibPin: string | null
    statusLedPin: string | null
  }
}

const GENUFLEX_LAB_DEFS = new Set([
  'mpu6050-module',
  'as5600-module',
  'lipo-battery-3v7',
  'vbat-divider-module',
  'emergency-release-switch',
  'hall-detent-sensor',
  'i2c-hub-4ch',
])

export function evaluateGenuFlexLabReadiness(
  components: ComponentInstance[],
  wires: SceneWireSpec[],
  gpioModes: Record<string, SandboxGpioMode>,
  safeToPower: boolean,
  running: boolean,
): GenuFlexLabReadiness {
  const hasGenuFlexHardware = components.some((c) => GENUFLEX_LAB_DEFS.has(c.definitionId))
  const compMap = new Map(components.map((c) => [c.id, c]))
  const uf = new UnionFind()
  const signalUf = new UnionFind()
  const wiredPinSet = new Set<string>()

  for (const w of wires) {
    const a = compMap.get(w.fromComponentId)
    const b = compMap.get(w.toComponentId)
    if (!a || !b) continue
    const kA = pinNodeKey(a, w.fromPinId)
    const kB = pinNodeKey(b, w.toPinId)
    uf.union(kA, kB)
    signalUf.union(kA, kB)
    wiredPinSet.add(`${a.id}:${w.fromPinId}`)
    wiredPinSet.add(`${b.id}:${w.toPinId}`)
  }

  const bbContacts = getBreadboardPinContacts(components)
  for (const contact of bbContacts) {
    const pKey = pinNodeKey(contact.component, contact.pinId)
    const bbKey = breadboardNetKey(contact.breadboardId, contact.holeId)
    uf.union(pKey, bbKey)
    signalUf.union(pKey, bbKey)
    wiredPinSet.add(`${contact.component.id}:${contact.pinId}`)
  }

  for (const c of components) {
    if (c.definitionId === 'resistor') {
      const ohms = Number(c.properties.ohms ?? 220)
      if (ohms <= 2200) {
        signalUf.union(`${c.id}:a`, `${c.id}:b`)
      }
    }
  }

  const esp = components.find((c) => c.definitionId === 'esp32')
  const gndRoots = new Set<string>()
  const v33Roots = new Set<string>()
  const gpioRoots = new Map<string, string>()

  if (esp) {
    for (const g of ['GND', 'GND_L', 'GND_R']) {
      gndRoots.add(uf.find(`${esp.id}:${g}`))
      gndRoots.add(signalUf.find(`${esp.id}:${g}`))
    }
    v33Roots.add(signalUf.find(`${esp.id}:3V3`))
    for (const w of wires) {
      if (w.fromComponentId === esp.id) {
        const norm = normalizePinId(w.fromPinId)
        if (/^\d+$/.test(norm)) gpioRoots.set(norm, signalUf.find(`${esp.id}:${norm}`))
      }
      if (w.toComponentId === esp.id) {
        const norm = normalizePinId(w.toPinId)
        if (/^\d+$/.test(norm)) gpioRoots.set(norm, signalUf.find(`${esp.id}:${norm}`))
      }
    }
  }

  // Pass 0: bridge powered 4-channel I2C hubs (sda_in <-> sda_out, scl_in <-> scl_out)
  let i2cHubActive = false
  for (const c of components) {
    if (c.definitionId !== 'i2c-hub-4ch') continue
    const hubVcc = v33Roots.has(signalUf.find(`${c.id}:vcc`))
    const hubGnd = gndRoots.has(uf.find(`${c.id}:gnd`))
    if (hubVcc && hubGnd && safeToPower) {
      signalUf.union(`${c.id}:sda_in`, `${c.id}:sda_out`)
      signalUf.union(`${c.id}:scl_in`, `${c.id}:scl_out`)
      i2cHubActive = true
    }
  }

  const findGpioForRoot = (root: string): string | null => {
    const targetRoot = signalUf.find(root)
    for (const [pin, r] of gpioRoots.entries()) {
      if (signalUf.find(r) === targetRoot) return pin
    }
    return null
  }

  let sdaPin: string | null = null
  let sclPin: string | null = null
  let vbatAdcPin: string | null = null
  let emergencyPin: string | null = null
  let detentPin: string | null = null
  let calibPin: string | null = null
  let statusLedPin: string | null = null

  // 1. Dual MPU6050 IMUs (0x68 Thigh, 0x69 Shin)
  const mpuChecks = components
    .filter((c) => c.definitionId === 'mpu6050-module')
    .map((c) => {
      const ad0High = v33Roots.has(signalUf.find(`${c.id}:ad0`))
      const hasVcc = v33Roots.has(signalUf.find(`${c.id}:vcc`))
      const hasGnd = gndRoots.has(uf.find(`${c.id}:gnd`))
      const sda = findGpioForRoot(signalUf.find(`${c.id}:sda`))
      const scl = findGpioForRoot(signalUf.find(`${c.id}:scl`))
      if (sda && !sdaPin) sdaPin = sda
      if (scl && !sclPin) sclPin = scl
      const wiredOk = Boolean(hasVcc && hasGnd && sda && scl && sda !== scl && safeToPower)
      return { comp: c, addr: ad0High ? ('0x69' as const) : ('0x68' as const), wiredOk }
    })

  const mpus0x68 = mpuChecks.filter((m) => m.addr === '0x68')
  const mpus0x69 = mpuChecks.filter((m) => m.addr === '0x69')
  let thighImu: GenuFlexLabSubsystemStatus = 'unavailable'
  let shinImu: GenuFlexLabSubsystemStatus = 'unavailable'

  if (mpus0x68.length >= 2) {
    thighImu = 'error'
    shinImu = 'error'
  } else if (mpus0x69.length >= 2) {
    thighImu = mpus0x68.length === 1 ? (mpus0x68[0].wiredOk ? 'ok' : 'error') : 'unavailable'
    shinImu = 'error'
  } else {
    if (mpus0x68.length === 1) thighImu = mpus0x68[0].wiredOk ? 'ok' : 'error'
    if (mpus0x69.length === 1) shinImu = mpus0x69[0].wiredOk ? 'ok' : 'error'
  }

  // 2. AS5600 Rotary Magnetic Sensor (0x36)
  const asComps = components.filter((c) => c.definitionId === 'as5600-module')
  let as5600: GenuFlexLabSubsystemStatus = 'unavailable'
  if (asComps.length > 0) {
    as5600 = asComps.some((c) => {
      const hasVcc = v33Roots.has(signalUf.find(`${c.id}:vcc`))
      const hasGnd = gndRoots.has(uf.find(`${c.id}:gnd`))
      const sda = findGpioForRoot(signalUf.find(`${c.id}:sda`))
      const scl = findGpioForRoot(signalUf.find(`${c.id}:scl`))
      if (sda && !sdaPin) sdaPin = sda
      if (scl && !sclPin) sclPin = scl
      return hasVcc && hasGnd && sda && scl && sda !== scl && safeToPower
    })
      ? 'ok'
      : 'error'
  }

  // 3. OLED SSD1306 (0x3C)
  const oledComps = components.filter((c) => c.definitionId === 'oled')
  let oled: GenuFlexLabSubsystemStatus = 'unavailable'
  if (oledComps.length > 0) {
    oled = oledComps.some((c) => {
      const hasVcc = v33Roots.has(signalUf.find(`${c.id}:vcc`))
      const hasGnd = gndRoots.has(uf.find(`${c.id}:gnd`))
      const sda = findGpioForRoot(signalUf.find(`${c.id}:sda`))
      const scl = findGpioForRoot(signalUf.find(`${c.id}:scl`))
      if (sda && !sdaPin) sdaPin = sda
      if (scl && !sclPin) sclPin = scl
      return hasVcc && hasGnd && sda && scl && sda !== scl && safeToPower
    })
      ? 'ok'
      : 'error'
  }

  // 4. VBAT ADC Divider (`vbat-divider-module` or manual 100k/100k divider)
  const dividerComps = components.filter((c) => c.definitionId === 'vbat-divider-module')
  let batteryAdc: GenuFlexLabSubsystemStatus = 'unavailable'
  if (dividerComps.length > 0) {
    batteryAdc = dividerComps.some((c) => {
      const hasGnd = gndRoots.has(uf.find(`${c.id}:gnd`))
      const adc = findGpioForRoot(signalUf.find(`${c.id}:vout_adc`))
      const hasVbatIn = wiredPinSet.has(`${c.id}:vbat_in`)
      if (adc && !vbatAdcPin) vbatAdcPin = adc
      return hasGnd && Boolean(adc) && hasVbatIn && safeToPower
    })
      ? 'ok'
      : 'error'
  } else {
    const hiResistors = components.filter(
      (c) => c.definitionId === 'resistor' && Number(c.properties.ohms ?? 220) >= 10000,
    )
    if (hiResistors.length >= 2) {
      const hasGndRes = hiResistors.some(
        (r) => gndRoots.has(uf.find(`${r.id}:a`)) || gndRoots.has(uf.find(`${r.id}:b`)),
      )
      for (const r of hiResistors) {
        const gA = findGpioForRoot(signalUf.find(`${r.id}:a`))
        const gB = findGpioForRoot(signalUf.find(`${r.id}:b`))
        if (gA || gB) {
          vbatAdcPin = gA ?? gB
          break
        }
      }
      if (hasGndRes && vbatAdcPin && safeToPower) batteryAdc = 'ok'
    }
  }

  // 5. Emergency Release Micro Switch
  const estopComps = components.filter((c) => c.definitionId === 'emergency-release-switch')
  let emergencySwitch: GenuFlexLabSubsystemStatus = 'unavailable'
  if (estopComps.length > 0) {
    emergencySwitch = estopComps.some((c) => {
      const hasGnd = gndRoots.has(uf.find(`${c.id}:gnd`))
      const sig = findGpioForRoot(signalUf.find(`${c.id}:sig`))
      if (sig && !emergencyPin) emergencyPin = sig
      return hasGnd && Boolean(sig) && safeToPower
    })
      ? 'ok'
      : 'error'
  }

  // 6. Hall Detent Lock Sensor
  const hallComps = components.filter((c) => c.definitionId === 'hall-detent-sensor')
  let detentLock: GenuFlexLabSubsystemStatus = 'unavailable'
  if (hallComps.length > 0) {
    detentLock = hallComps.some((c) => {
      const hasVcc = v33Roots.has(signalUf.find(`${c.id}:vcc`))
      const hasGnd = gndRoots.has(uf.find(`${c.id}:gnd`))
      const out = findGpioForRoot(signalUf.find(`${c.id}:out`))
      if (out && !detentPin) detentPin = out
      return hasVcc && hasGnd && Boolean(out) && safeToPower
    })
      ? 'ok'
      : 'error'
  }

  // 7. Calibration Tactile Button
  const btnComps = components.filter((c) => c.definitionId === 'tactile-button')
  let calibButton: GenuFlexLabSubsystemStatus = 'unavailable'
  if (btnComps.length > 0) {
    calibButton = btnComps.some((c) => {
      const hasGnd = gndRoots.has(uf.find(`${c.id}:gnd`))
      const sig = findGpioForRoot(signalUf.find(`${c.id}:sig`))
      if (sig && !calibPin) calibPin = sig
      return hasGnd && Boolean(sig) && safeToPower
    })
      ? 'ok'
      : 'error'
  }

  // 8. Status LED
  const ledComps = components.filter((c) => c.definitionId === 'led')
  let statusLed: GenuFlexLabSubsystemStatus = 'unavailable'
  if (ledComps.length > 0) {
    statusLed = ledComps.some((c) => {
      const hasGnd = gndRoots.has(uf.find(`${c.id}:cathode`))
      const gpio = findGpioForRoot(signalUf.find(`${c.id}:anode`))
      const direct3v3 = v33Roots.has(signalUf.find(`${c.id}:anode`))
      if (gpio && !statusLedPin) statusLedPin = gpio
      return hasGnd && (Boolean(gpio) || direct3v3) && safeToPower
    })
      ? 'ok'
      : 'error'
  }

  const imusReady = thighImu === 'ok' && shinImu === 'ok'
  const emergencyTriggered = Boolean(emergencyPin && gpioModes[emergencyPin] === 'LOW')
  const detentUnlocked = Boolean(detentPin && gpioModes[detentPin] === 'LOW')

  const measurableMetrics: string[] = []
  const unavailableMetrics: string[] = []
  const imuMetricNames = [
    'knee_angle_deg',
    'rep_count',
    'last_rep_rom_deg',
    'last_rep_duration_s',
    'angular_velocity_deg_s',
    'current_hold_s',
    'movement_phase',
    'recent_cadence_rpm',
    'last_rep_peak_speed_deg_s',
  ]
  for (const m of imuMetricNames) {
    if (imusReady) measurableMetrics.push(m)
    else unavailableMetrics.push(m)
  }
  if (as5600 === 'ok' && !detentUnlocked) measurableMetrics.push('resistance_level')
  else unavailableMetrics.push('resistance_level')

  if (safeToPower) measurableMetrics.push('session_active_s')
  else unavailableMetrics.push('session_active_s')

  if (batteryAdc === 'ok') measurableMetrics.push('battery_pct')
  else unavailableMetrics.push('battery_pct')

  const errorCodes: GenuFlexAlertCode[] = []
  if (hasGenuFlexHardware) {
    if (thighImu !== 'ok') errorCodes.push('THIGH_IMU_ERROR')
    if (shinImu !== 'ok') errorCodes.push('SHANK_IMU_ERROR')
    if (as5600 !== 'ok') errorCodes.push('DIAL_SENSOR_ERROR')
    if (batteryAdc !== 'ok') errorCodes.push('BATTERY_ADC_UNAVAILABLE')
    if (calibButton !== 'ok') errorCodes.push('CALIBRATION_REQUIRED')
    if (emergencyTriggered) errorCodes.push('EMERGENCY_RELEASE')
    if (detentUnlocked) errorCodes.push('RESISTANCE_NOT_LOCKED')
  }

  return {
    hasGenuFlexHardware,
    powered: running && safeToPower,
    i2cHubActive,
    subsystems: {
      thighImu,
      shinImu,
      as5600,
      oled,
      batteryAdc,
      emergencySwitch,
      detentLock,
      calibButton,
      statusLed,
    },
    sensorStatus: {
      thigh_imu: thighImu,
      shank_imu: shinImu,
      dial: as5600,
      battery_adc: batteryAdc,
    },
    measurableMetrics,
    unavailableMetrics,
    errorCodes,
    detectedPins: {
      sdaPin,
      sclPin,
      vbatAdcPin,
      emergencyPin,
      detentPin,
      calibPin,
      statusLedPin,
    },
  }
}

export function generateSandboxSketch(
  connectedGpios: ConnectedGpioSummary[],
  components?: ComponentInstance[],
  wires?: SceneWireSpec[],
): string {
  if (components && wires && components.length > 0) {
    const readiness = evaluateGenuFlexLabReadiness(components, wires, {}, true, true)
    if (readiness.hasGenuFlexHardware) {
      const sda = readiness.detectedPins.sdaPin ?? '4'
      const scl = readiness.detectedPins.sclPin ?? '5'
      const vbat = readiness.detectedPins.vbatAdcPin ?? '0'
      const estop = readiness.detectedPins.emergencyPin ?? '2'
      const detent = readiness.detectedPins.detentPin ?? '3'
      const calib = readiness.detectedPins.calibPin ?? '19'
      const led = readiness.detectedPins.statusLedPin ?? '18'

      return `// GENU-Flex V1 IoT — Auto-generated from Free IoT Lab Wiring
// Subsystems: Thigh(0x68)=${readiness.subsystems.thighImu} | Shin(0x69)=${readiness.subsystems.shinImu} | AS5600(0x36)=${readiness.subsystems.as5600} | OLED(0x3C)=${readiness.subsystems.oled} | VBAT=${readiness.subsystems.batteryAdc}
#include <Wire.h>

constexpr int PIN_I2C_SDA = ${sda};
constexpr int PIN_I2C_SCL = ${scl};
constexpr int PIN_VBAT_ADC = ${vbat};       // 100k/100k divider -> VBAT / 2
constexpr int PIN_EMERGENCY_SW = ${estop}; // Active-LOW Emergency Release
constexpr int PIN_HALL_DETENT = ${detent}; // A3144 Detent Lock Sensor
constexpr int PIN_CALIB_BTN = ${calib};    // INPUT_PULLUP Baseline Zero
constexpr int PIN_STATUS_LED = ${led};

void setup() {
  Serial.begin(115200);
  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL, 100000);
  pinMode(PIN_EMERGENCY_SW, INPUT_PULLUP);
  pinMode(PIN_HALL_DETENT, INPUT_PULLUP);
  pinMode(PIN_CALIB_BTN, INPUT_PULLUP);
  pinMode(PIN_STATUS_LED, OUTPUT);
  analogReadResolution(12);
  Serial.println("{\\"schema_version\\":1,\\"message_type\\":\\"status_changed\\",\\"session_status\\":\\"ready\\"}");
}

void loop() {
  bool eStop = digitalRead(PIN_EMERGENCY_SW) == LOW;
  bool detentLocked = digitalRead(PIN_HALL_DETENT) == HIGH;
  float vbat = (analogRead(PIN_VBAT_ADC) / 4095.0f) * 3.3f * 2.0f;
  digitalWrite(PIN_STATUS_LED, eStop ? LOW : HIGH);

  Serial.print("{\\"schema_version\\":1,\\"message_type\\":\\"live\\",\\"vbat_v\\":");
  Serial.print(vbat, 2);
  Serial.print(",\\"resistance_locked\\":");
  Serial.print(detentLocked ? "true" : "false");
  Serial.print(",\\"emergency_release\\":");
  Serial.print(eStop ? "true" : "false");
  Serial.println("}");
  delay(50); // 20 Hz GENU-Flex sampling
}`
    }
  }

  if (connectedGpios.length === 0) {
    return `// Free IoT Lab — Auto-generated ESP32 Sketch
// ต่อสายจากขา GPIO ของ ESP32 ไปยัง LED / Buzzer / Servo
// โค้ด Arduino C++ จะถูกสร้างให้อัตโนมัติตามวงจรที่คุณต่อ

void setup() {
  Serial.begin(115200);
  Serial.println("IoT Lab Ready — wire any GPIO pin!");
}

void loop() {
  delay(500);
}`
  }

  const decls = connectedGpios.map((g) => {
    const comment = g.targets.length > 0 ? ` // -> ${g.targets.join(', ')}` : ''
    return `const int PIN_IO${g.pin} = ${g.pin};${comment}`
  })

  const setups = connectedGpios.map((g) => `  pinMode(PIN_IO${g.pin}, OUTPUT);`)

  const hasBlink = connectedGpios.some((g) => g.mode === 'BLINK')
  const loopLines: string[] = []
  for (const g of connectedGpios) {
    if (g.mode === 'HIGH') {
      loopLines.push(`  digitalWrite(PIN_IO${g.pin}, HIGH);`)
    } else if (g.mode === 'LOW') {
      loopLines.push(`  digitalWrite(PIN_IO${g.pin}, LOW);`)
    } else if (g.mode === 'PWM') {
      const duty255 = Math.round((g.pwm / 100) * 255)
      loopLines.push(`  analogWrite(PIN_IO${g.pin}, ${duty255}); // ${g.pwm}% duty`)
    } else if (g.mode === 'BLINK') {
      loopLines.push(`  digitalWrite(PIN_IO${g.pin}, HIGH);`)
    }
  }
  if (hasBlink) {
    loopLines.push(`  delay(500);`)
    for (const g of connectedGpios.filter((x) => x.mode === 'BLINK')) {
      loopLines.push(`  digitalWrite(PIN_IO${g.pin}, LOW);`)
    }
    loopLines.push(`  delay(500);`)
  } else {
    loopLines.push(`  delay(200);`)
  }

  return `// Free IoT Lab — Auto-generated from your custom wiring
${decls.join('\n')}

void setup() {
  Serial.begin(115200);
${setups.join('\n')}
  Serial.println("Custom IoT circuit active!");
}

void loop() {
${loopLines.join('\n')}
}`
}

/**
 * Reusable IoT Component Registry
 * Covers all 23+ required electronic components + interactive lesson props.
 */

import type { ComponentCategory, ComponentDefinition, PinDefinition } from './types.ts'
import { ESP32_VARIANTS, getEsp32PinLocalPosition } from './esp32Pinout.ts'

export interface RichComponentDefinition extends ComponentDefinition {
  shortLabel: string
  specs: Array<{ label: string; value: string }>
  interactive?: boolean
}

const esp32Pins: PinDefinition[] = ESP32_VARIANTS['esp32-wroom-32'].pins.map((p) => ({
  id: p.id,
  label: p.label,
  direction: p.capabilities.includes('ground')
    ? 'ground'
    : p.capabilities.includes('power')
      ? 'power'
      : p.inputOnly
        ? 'input'
        : 'bidirectional',
  position: getEsp32PinLocalPosition(p.id),
  metadata: { gpio: p.gpio, notes: p.notes, strapping: p.strapping },
}))

// Breadboard terminal helper (columns 1..30 along X, rails & rows along Z)
export function getBreadboardHoleLocal(col: number, row: string): { x: number; y: number; z: number } {
  const x = -3.7 + (col - 1) * 0.255
  const rowMap: Record<string, number> = {
    top_neg: -1.78,
    top_pos: -1.52,
    a: -1.08,
    b: -0.82,
    c: -0.56,
    d: -0.30,
    e: -0.04,
    f: 0.36,
    g: 0.62,
    h: 0.88,
    i: 1.14,
    j: 1.40,
    bot_pos: 1.72,
    bot_neg: 1.98,
  }
  return { x, y: 0.46, z: rowMap[row] ?? 0 }
}

const breadboardPins: PinDefinition[] = []
for (let c = 1; c <= 30; c++) {
  for (const r of ['top_neg', 'top_pos', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'bot_pos', 'bot_neg']) {
    breadboardPins.push({
      id: `${r}${c}`,
      label: `${r.toUpperCase()}${c}`,
      direction: r.includes('neg') ? 'ground' : r.includes('pos') ? 'power' : 'bidirectional',
      position: getBreadboardHoleLocal(c, r),
    })
  }
}

export const COMPONENT_DEFINITIONS: RichComponentDefinition[] = [
  {
    id: 'esp32',
    name: 'ESP32-WROOM-32 DevKit',
    shortLabel: 'ESP32',
    category: 'microcontroller',
    description: 'Dual-core 240 MHz Wi-Fi & Bluetooth microcontroller with USB-C, 3.3 V AMS1117 regulator, CP2102 serial bridge, and onboard GPIO 2 blue LED.',
    pins: esp32Pins,
    model: { type: 'procedural', generator: 'esp32' },
    boundingBox: { min: { x: -2.8, y: 0, z: -1.4 }, max: { x: 2.8, y: 0.8, z: 1.4 } },
    tags: ['mcu', 'wifi', 'bluetooth', 'gpio', 'adc', 'pwm', 'touch'],
    specs: [
      { label: 'CPU', value: 'Dual-core Xtensa LX6 @ 240 MHz' },
      { label: 'Logic level', value: '3.3 V (never feed 5 V into GPIOs)' },
      { label: 'Wireless', value: '802.11 b/g/n Wi-Fi + BT 4.2 Classic / BLE' },
      { label: 'ADC / Touch', value: '12-bit ADC (0–4095), 10 capacitive touch pins' },
    ],
  },
  {
    id: 'breadboard',
    name: 'Solderless Breadboard (400/830pt)',
    shortLabel: 'Breadboard',
    category: 'breadboard',
    description: 'Holes in each vertical group of five are connected underneath; red (+) and blue (−) power rails run along the edges.',
    pins: breadboardPins,
    model: { type: 'procedural', generator: 'breadboard' },
    boundingBox: { min: { x: -4.1, y: 0, z: -2.2 }, max: { x: 4.1, y: 0.48, z: 2.2 } },
    tags: ['prototyping', 'rails', 'connections'],
    specs: [
      { label: 'Pitch', value: '2.54 mm (0.1 inch)' },
      { label: 'Tie strips', value: '30 columns × 2 strips (a–e, f–j)' },
      { label: 'Power rails', value: 'Dual + / − buses along top and bottom' },
    ],
  },
  {
    id: 'led',
    name: '5 mm LED',
    shortLabel: 'LED',
    category: 'led',
    description: 'Light-emitting diode that illuminates when current flows from the long leg (anode +) to the short leg (cathode −) through a current-limiting resistor.',
    pins: [
      { id: 'anode', label: 'Anode (+)', direction: 'input', position: { x: -0.13, y: 0, z: 0 } },
      { id: 'cathode', label: 'Cathode (−)', direction: 'ground', position: { x: 0.13, y: 0, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'led' },
    boundingBox: { min: { x: -0.25, y: 0, z: -0.25 }, max: { x: 0.25, y: 1.0, z: 0.25 } },
    defaultProperties: { color: '#ef4444' },
    tags: ['output', 'light', 'digital', 'pwm'],
    specs: [
      { label: 'Forward voltage', value: '1.8 V – 2.2 V (red/yellow), 3.0 V (green/blue)' },
      { label: 'Safe current', value: '10 – 20 mA (always use 220–330 Ω resistor)' },
    ],
  },
  {
    id: 'rgb-led',
    name: 'Common-Cathode RGB LED',
    shortLabel: 'RGB LED',
    category: 'led',
    description: 'Three LED dies (Red, Green, Blue) inside one diffused dome. PWM duty cycles blend millions of shades.',
    pins: [
      { id: 'r', label: 'Red (R)', direction: 'input', position: { x: -0.35, y: 0, z: 0 } },
      { id: 'gnd', label: 'Cathode (−)', direction: 'ground', position: { x: -0.12, y: 0, z: 0 } },
      { id: 'g', label: 'Green (G)', direction: 'input', position: { x: 0.12, y: 0, z: 0 } },
      { id: 'b', label: 'Blue (B)', direction: 'input', position: { x: 0.35, y: 0, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'rgb-led' },
    boundingBox: { min: { x: -0.55, y: 0, z: -0.55 }, max: { x: 0.55, y: 1.3, z: 0.55 } },
    tags: ['output', 'pwm', 'color'],
    specs: [
      { label: 'Channels', value: '3 × 8-bit LEDC PWM (R, G, B)' },
      { label: 'Topology', value: 'Common cathode (shared GND)' },
    ],
  },
  {
    id: 'resistor',
    name: 'Axial Resistor (220 Ω / 330 Ω / 10 kΩ)',
    shortLabel: 'Resistor',
    category: 'passive',
    description: 'Limits electric current through LEDs and forms voltage dividers with analog sensors like photoresistors.',
    pins: [
      { id: 'a', label: 'Lead A', direction: 'bidirectional', position: { x: -0.52, y: 0, z: 0 } },
      { id: 'b', label: 'Lead B', direction: 'bidirectional', position: { x: 0.52, y: 0, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'resistor' },
    boundingBox: { min: { x: -0.55, y: 0, z: -0.16 }, max: { x: 0.55, y: 0.35, z: 0.16 } },
    defaultProperties: { ohms: 330 },
    tags: ['passive', 'current-limit', 'divider'],
    specs: [
      { label: 'Power rating', value: '1/4 W (0.25 W)' },
      { label: 'Tolerance', value: '±5% (gold band)' },
    ],
  },
  {
    id: 'potentiometer',
    name: '10 kΩ Rotary Potentiometer',
    shortLabel: 'Potentiometer',
    category: 'sensor',
    description: 'Variable resistor acting as an adjustable voltage divider between 3.3 V and GND. Turn the knob to change the analog wiper voltage.',
    pins: [
      { id: 'vcc', label: '3V3', direction: 'power', position: { x: -0.26, y: 0, z: 0.45 } },
      { id: 'wiper', label: 'Wiper (ADC)', direction: 'output', position: { x: 0, y: 0, z: 0.45 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.26, y: 0, z: 0.45 } },
    ],
    model: { type: 'procedural', generator: 'potentiometer' },
    boundingBox: { min: { x: -0.6, y: 0, z: -0.6 }, max: { x: 0.6, y: 1.15, z: 0.6 } },
    interactive: true,
    tags: ['analog', 'input', 'knob', 'adc'],
    specs: [
      { label: 'Resistance', value: '10 kΩ linear taper (B10K)' },
      { label: 'Output range', value: '0 V – 3.3 V (ADC 0–4095)' },
    ],
  },
  {
    id: 'ldr',
    name: 'Photoresistor (LDR)',
    shortLabel: 'LDR Sensor',
    category: 'sensor',
    description: 'Light-dependent resistor whose resistance drops in bright light and rises in darkness. Paired with a 10 kΩ resistor to feed an ADC pin.',
    pins: [
      { id: 'a', label: 'Lead A', direction: 'bidirectional', position: { x: -0.18, y: 0, z: 0 } },
      { id: 'b', label: 'Lead B', direction: 'bidirectional', position: { x: 0.18, y: 0, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'ldr' },
    boundingBox: { min: { x: -0.35, y: 0, z: -0.35 }, max: { x: 0.35, y: 0.7, z: 0.35 } },
    tags: ['sensor', 'light', 'analog'],
    specs: [
      { label: 'Dark resistance', value: '> 1 MΩ' },
      { label: 'Bright resistance', value: '~ 1–5 kΩ' },
    ],
  },
  {
    id: 'ultrasonic',
    name: 'HC-SR04 Ultrasonic Sensor',
    shortLabel: 'HC-SR04',
    category: 'sensor',
    description: 'Emits a 40 kHz sound burst from TRIG and measures the echo round-trip pulse width on ECHO to compute distance in centimeters.',
    pins: [
      { id: 'vcc', label: 'VCC', direction: 'power', position: { x: -0.39, y: 0, z: 0 } },
      { id: 'trig', label: 'TRIG', direction: 'input', position: { x: -0.13, y: 0, z: 0 } },
      { id: 'echo', label: 'ECHO', direction: 'output', position: { x: 0.13, y: 0, z: 0 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.39, y: 0, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'ultrasonic' },
    boundingBox: { min: { x: -1.15, y: 0, z: -0.45 }, max: { x: 1.15, y: 1.1, z: 0.45 } },
    tags: ['sensor', 'distance', 'sonar', 'radar'],
    specs: [
      { label: 'Range', value: '2 cm – 400 cm' },
      { label: 'Logic note', value: 'Use 3.3 V variant (HC-SR04P) or ECHO voltage divider' },
    ],
  },
  {
    id: 'oled',
    name: '0.96" I2C OLED Display (SSD1306)',
    shortLabel: 'OLED Display',
    category: 'display',
    description: 'Crisp 128×64 monochrome OLED screen driven over two-wire I2C (SDA GPIO 21, SCL GPIO 22).',
    pins: [
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: -0.39, y: 0, z: -0.62 } },
      { id: 'vcc', label: '3V3', direction: 'power', position: { x: -0.13, y: 0, z: -0.62 } },
      { id: 'scl', label: 'SCL', direction: 'input', position: { x: 0.13, y: 0, z: -0.62 } },
      { id: 'sda', label: 'SDA', direction: 'bidirectional', position: { x: 0.39, y: 0, z: -0.62 } },
    ],
    model: { type: 'procedural', generator: 'oled' },
    boundingBox: { min: { x: -0.95, y: 0, z: -0.75 }, max: { x: 0.95, y: 0.45, z: 0.75 } },
    tags: ['display', 'i2c', 'screen'],
    specs: [
      { label: 'Resolution', value: '128 × 64 pixels' },
      { label: 'Interface', value: 'I2C (0x3C), 3.3 V native' },
    ],
  },
  {
    id: 'lcd',
    name: '16×2 Character LCD Module',
    shortLabel: '16×2 LCD',
    category: 'display',
    description: 'Backlit green 16-column × 2-row character display showing PIN entry status and system messages.',
    pins: [
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: -0.45, y: 0, z: 0.7 } },
      { id: 'vcc', label: '5V', direction: 'power', position: { x: -0.15, y: 0, z: 0.7 } },
      { id: 'sda', label: 'SDA', direction: 'bidirectional', position: { x: 0.15, y: 0, z: 0.7 } },
      { id: 'scl', label: 'SCL', direction: 'input', position: { x: 0.45, y: 0, z: 0.7 } },
    ],
    model: { type: 'procedural', generator: 'lcd' },
    boundingBox: { min: { x: -1.45, y: 0, z: -0.75 }, max: { x: 1.45, y: 0.5, z: 0.75 } },
    tags: ['display', 'lcd', 'status'],
    specs: [
      { label: 'Format', value: '16 characters × 2 lines' },
      { label: 'Controller', value: 'HD44780 with I2C backpack' },
    ],
  },
  {
    id: 'servo',
    name: 'SG90 Micro Servo Motor',
    shortLabel: 'Servo Motor',
    category: 'actuator',
    description: 'Geared position-controlled actuator rotating 0°–180° in response to a 50 Hz PWM signal (1.0–2.0 ms pulse width).',
    pins: [
      { id: 'sig', label: 'Signal (PWM)', direction: 'input', position: { x: -0.25, y: 0.1, z: 0.45 } },
      { id: 'vcc', label: '5V', direction: 'power', position: { x: 0, y: 0.1, z: 0.45 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.25, y: 0.1, z: 0.45 } },
    ],
    model: { type: 'procedural', generator: 'servo' },
    boundingBox: { min: { x: -0.6, y: 0, z: -0.35 }, max: { x: 0.6, y: 1.1, z: 0.35 } },
    tags: ['actuator', 'pwm', 'motion', 'angle'],
    specs: [
      { label: 'Control signal', value: '50 Hz PWM (1000–2000 µs)' },
      { label: 'Range', value: '0° – 180° (use external 5 V supply)' },
    ],
  },
  {
    id: 'stepper',
    name: '28BYJ-48 Stepper Motor',
    shortLabel: 'Stepper Motor',
    category: 'actuator',
    description: 'Precision brushless motor moving in discrete angular steps for accurate positioning.',
    pins: [
      { id: 'in1', label: 'IN1', direction: 'input', position: { x: -0.3, y: 0.1, z: 0.55 } },
      { id: 'in2', label: 'IN2', direction: 'input', position: { x: -0.1, y: 0.1, z: 0.55 } },
      { id: 'in3', label: 'IN3', direction: 'input', position: { x: 0.1, y: 0.1, z: 0.55 } },
      { id: 'in4', label: 'IN4', direction: 'input', position: { x: 0.3, y: 0.1, z: 0.55 } },
    ],
    model: { type: 'procedural', generator: 'stepper' },
    boundingBox: { min: { x: -0.65, y: 0, z: -0.65 }, max: { x: 0.65, y: 0.9, z: 0.65 } },
    tags: ['actuator', 'motion', 'precision'],
    specs: [
      { label: 'Step angle', value: '5.625° / 64 gear ratio (2048 steps/rev)' },
      { label: 'Driver', value: 'ULN2003 Darlington array' },
    ],
  },
  {
    id: 'dc-motor',
    name: 'DC Gearmotor & Wheel',
    shortLabel: 'DC Motor',
    category: 'actuator',
    description: 'Brushed DC gearmotor with rubber wheel whose speed is controlled by PWM duty cycle through an H-bridge.',
    pins: [
      { id: 'pos', label: 'Motor +', direction: 'input', position: { x: -0.85, y: 0.35, z: -0.15 } },
      { id: 'neg', label: 'Motor −', direction: 'input', position: { x: -0.85, y: 0.35, z: 0.15 } },
    ],
    model: { type: 'procedural', generator: 'dc-motor' },
    boundingBox: { min: { x: -1.1, y: 0, z: -0.8 }, max: { x: 1.1, y: 1.4, z: 0.8 } },
    tags: ['actuator', 'pwm', 'wheel', 'motion'],
    specs: [
      { label: 'Supply', value: '3 V – 6 V via H-bridge (never direct from GPIO)' },
      { label: 'Speed control', value: '2 kHz 8-bit LEDC PWM' },
    ],
  },
  {
    id: 'h-bridge',
    name: 'L298N / TB6612 H-Bridge Driver',
    shortLabel: 'H-Bridge',
    category: 'actuator',
    description: 'Dual H-bridge motor driver that amplifies low-current ESP32 logic signals to drive high-current DC motors in both directions.',
    pins: [
      { id: 'pwm', label: 'ENA / PWM', direction: 'input', position: { x: -0.5, y: 0.25, z: 0.72 } },
      { id: 'in1', label: 'IN1', direction: 'input', position: { x: -0.17, y: 0.25, z: 0.72 } },
      { id: 'in2', label: 'IN2', direction: 'input', position: { x: 0.17, y: 0.25, z: 0.72 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.5, y: 0.25, z: 0.72 } },
      { id: 'out1', label: 'OUT1', direction: 'output', position: { x: 0.72, y: 0.25, z: -0.2 } },
      { id: 'out2', label: 'OUT2', direction: 'output', position: { x: 0.72, y: 0.25, z: 0.2 } },
    ],
    model: { type: 'procedural', generator: 'h-bridge' },
    boundingBox: { min: { x: -0.85, y: 0, z: -0.85 }, max: { x: 0.85, y: 0.9, z: 0.85 } },
    tags: ['driver', 'motor', 'power'],
    specs: [
      { label: 'Max current', value: '1.2 A – 2 A per channel' },
      { label: 'Inputs', value: 'PWM speed + 2 direction pins + common GND' },
    ],
  },
  {
    id: 'ir-sensor',
    name: 'IR Break-Beam Sensor Pair',
    shortLabel: 'IR Barrier',
    category: 'sensor',
    description: 'Infrared emitter and receiver pair. When an object interrupts the beam, the receiver pulls its digital output LOW.',
    pins: [
      { id: 'out', label: 'OUT', direction: 'output', position: { x: 0, y: 0.2, z: 0.85 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.25, y: 0.2, z: 0.85 } },
    ],
    model: { type: 'procedural', generator: 'ir-sensor' },
    boundingBox: { min: { x: -0.4, y: 0, z: -1.1 }, max: { x: 0.4, y: 1.0, z: 1.1 } },
    interactive: true,
    tags: ['sensor', 'optical', 'gate', 'barrier'],
    specs: [
      { label: 'Wavelength', value: '940 nm infrared (eye-safe)' },
      { label: 'Output', value: 'Active-LOW with INPUT_PULLUP on GPIO 23' },
    ],
  },
  {
    id: 'relay',
    name: 'MOSFET / Relay Driver Module',
    shortLabel: 'Relay / MOSFET',
    category: 'actuator',
    description: 'Isolates and switches higher-current loads like water pumps using a 3.3 V ESP32 control signal and flyback diode protection.',
    pins: [
      { id: 'sig', label: 'IN', direction: 'input', position: { x: -0.35, y: 0.2, z: 0.45 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0, y: 0.2, z: 0.45 } },
      { id: 'vcc', label: 'VCC', direction: 'power', position: { x: 0.35, y: 0.2, z: 0.45 } },
      { id: 'out', label: 'LOAD', direction: 'output', position: { x: 0.55, y: 0.3, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'relay' },
    boundingBox: { min: { x: -0.65, y: 0, z: -0.55 }, max: { x: 0.65, y: 0.75, z: 0.55 } },
    tags: ['power', 'switch', 'driver'],
    specs: [
      { label: 'Trigger', value: '3.3 V logic-level gate' },
      { label: 'Protection', value: 'Integrated flyback diode for inductive loads' },
    ],
  },
  {
    id: 'water-pump',
    name: 'Submersible Mini Water Pump',
    shortLabel: 'Water Pump',
    category: 'actuator',
    description: 'Low-voltage DC centrifugal pump delivering water through silicone tubing when soil moisture drops below the lower threshold.',
    pins: [
      { id: 'pos', label: 'Pump +', direction: 'input', position: { x: -0.5, y: 0.2, z: 0.4 } },
      { id: 'neg', label: 'Pump −', direction: 'ground', position: { x: -0.5, y: 0.2, z: -0.4 } },
    ],
    model: { type: 'procedural', generator: 'water-pump' },
    boundingBox: { min: { x: -0.7, y: 0, z: -0.55 }, max: { x: 0.7, y: 1.0, z: 0.55 } },
    tags: ['actuator', 'pump', 'irrigation'],
    specs: [
      { label: 'Voltage', value: '3 V – 5 V external supply (150–300 mA)' },
      { label: 'Hysteresis', value: 'Starts dry (<35%), stops hydrated' },
    ],
  },
  {
    id: 'keypad',
    name: '4×3 Matrix Keypad',
    shortLabel: 'Keypad 4×3',
    category: 'sensor',
    description: 'Twelve momentary switches arranged in 4 rows and 3 columns so 7 GPIOs can scan all 12 keys.',
    pins: [
      { id: 'r1', label: 'R1', direction: 'bidirectional', position: { x: -0.75, y: 0.1, z: 1.1 } },
      { id: 'r2', label: 'R2', direction: 'bidirectional', position: { x: -0.5, y: 0.1, z: 1.1 } },
      { id: 'r3', label: 'R3', direction: 'bidirectional', position: { x: -0.25, y: 0.1, z: 1.1 } },
      { id: 'r4', label: 'R4', direction: 'bidirectional', position: { x: 0, y: 0.1, z: 1.1 } },
      { id: 'c1', label: 'C1', direction: 'bidirectional', position: { x: 0.25, y: 0.1, z: 1.1 } },
      { id: 'c2', label: 'C2', direction: 'bidirectional', position: { x: 0.5, y: 0.1, z: 1.1 } },
      { id: 'c3', label: 'C3', direction: 'bidirectional', position: { x: 0.75, y: 0.1, z: 1.1 } },
    ],
    model: { type: 'procedural', generator: 'keypad' },
    boundingBox: { min: { x: -0.95, y: 0, z: -1.15 }, max: { x: 0.95, y: 0.4, z: 1.15 } },
    interactive: true,
    tags: ['input', 'matrix', 'lock'],
    specs: [
      { label: 'Matrix', value: '4 rows × 3 columns (1–9, *, 0, #)' },
      { label: 'Pins used', value: '7 GPIOs (open-drain scan + INPUT_PULLUP)' },
    ],
  },
  {
    id: 'solar-panel',
    name: 'Tiltable Model Solar Panel',
    shortLabel: 'Solar Panel',
    category: 'power',
    description: 'Photovoltaic cell array mounted on a servo shaft, tilted toward the brightest light angle measured by dual LDR sensors.',
    pins: [
      { id: 'sig', label: 'Servo PWM', direction: 'input', position: { x: -0.3, y: 0.15, z: 0.4 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.3, y: 0.15, z: 0.4 } },
    ],
    model: { type: 'procedural', generator: 'solar-panel' },
    boundingBox: { min: { x: -1.1, y: 0, z: -0.8 }, max: { x: 1.1, y: 1.9, z: 0.8 } },
    tags: ['energy', 'servo', 'control-loop'],
    specs: [
      { label: 'Tracking span', value: '10° – 170° with dead-zone hysteresis' },
      { label: 'Sensors', value: 'Left & Right LDR voltage dividers (GPIO 34/35)' },
    ],
  },
  {
    id: 'buzzer',
    name: 'Passive Piezo Buzzer',
    shortLabel: 'Piezo Buzzer',
    category: 'actuator',
    description: 'Piezoelectric ceramic disc that vibrates at the exact square-wave frequency driven by tone() / LEDC PWM.',
    pins: [
      { id: 'pos', label: 'Signal (+)', direction: 'input', position: { x: -0.22, y: 0, z: 0 } },
      { id: 'neg', label: 'GND (−)', direction: 'ground', position: { x: 0.22, y: 0, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'buzzer' },
    boundingBox: { min: { x: -0.55, y: 0, z: -0.55 }, max: { x: 0.55, y: 0.55, z: 0.55 } },
    tags: ['audio', 'pwm', 'siren', 'piano'],
    specs: [
      { label: 'Type', value: 'Passive piezo (requires AC/PWM tone signal)' },
      { label: 'Frequency range', value: '180 Hz – 2000 Hz' },
    ],
  },
  {
    id: 'reed-switch',
    name: 'Magnetic Reed Switch & Fridge Door',
    shortLabel: 'Reed Switch',
    category: 'sensor',
    description: 'Hermetically sealed glass switch with ferromagnetic reeds. Closed when the door magnet is nearby, springing open (HIGH via INPUT_PULLUP) when the door opens.',
    pins: [
      { id: 'a', label: 'Switch A', direction: 'bidirectional', position: { x: -0.35, y: 0.1, z: 0.65 } },
      { id: 'b', label: 'Switch B', direction: 'ground', position: { x: 0.35, y: 0.1, z: 0.65 } },
    ],
    model: { type: 'procedural', generator: 'reed-switch' },
    boundingBox: { min: { x: -1.1, y: 0, z: -0.9 }, max: { x: 1.1, y: 2.2, z: 0.9 } },
    interactive: true,
    tags: ['sensor', 'magnetic', 'door', 'digital-in'],
    specs: [
      { label: 'Contact', value: 'Normally Open (NO), magnet closes contact' },
      { label: 'Wiring', value: 'Between GPIO 23 and GND with INPUT_PULLUP' },
    ],
  },
  {
    id: 'neopixel-ring',
    name: '12-LED WS2812B NeoPixel Ring',
    shortLabel: 'NeoPixel Ring',
    category: 'led',
    description: 'Chain of 12 individually addressable RGB LEDs controlled by a single timed data wire via ESP32 RMT peripheral.',
    pins: [
      { id: 'din', label: 'DIN', direction: 'input', position: { x: -0.3, y: 0, z: 0.25 } },
      { id: 'vcc', label: '5V', direction: 'power', position: { x: 0, y: 0, z: 0.25 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.3, y: 0, z: 0.25 } },
    ],
    model: { type: 'procedural', generator: 'neopixel-ring' },
    boundingBox: { min: { x: -1.25, y: 0, z: -0.35 }, max: { x: 1.25, y: 2.4, z: 0.35 } },
    tags: ['led', 'addressable', 'rmt', 'ws2812'],
    specs: [
      { label: 'LEDs', value: '12 × WS2812B (24-bit GRB per pixel)' },
      { label: 'Data protocol', value: '800 kHz single-wire RMT + 5 V level shifter' },
    ],
  },
  {
    id: 'wire',
    name: 'Dupont Jumper Wires',
    shortLabel: 'Jumper Wires',
    category: 'connector',
    description: 'Color-coded flexible stranded jumpers connecting ESP32 header pins to breadboard tie-points and external modules.',
    pins: [
      { id: 'a', label: 'End A', direction: 'bidirectional', position: { x: -0.5, y: 0, z: 0 } },
      { id: 'b', label: 'End B', direction: 'bidirectional', position: { x: 0.5, y: 0, z: 0 } },
    ],
    model: { type: 'procedural', generator: 'wire' },
    boundingBox: { min: { x: -0.5, y: 0, z: -0.1 }, max: { x: 0.5, y: 0.5, z: 0.1 } },
    tags: ['connector', 'wiring'],
    specs: [
      { label: 'Color convention', value: 'Red = 3.3V/5V, Black = GND, Orange/Yellow/Green/Blue = GPIO' },
    ],
  },
  // Interactive lesson prop components
  {
    id: 'touch-pad',
    name: 'Copper Capacitive Touch Pads (4×)',
    shortLabel: 'Touch Pads',
    category: 'sensor',
    description: 'Four copper foil pads wired to ESP32 capacitive touch pins (GPIO 4, 13, 14, 32). A fingertip increases capacitance and drops touchRead().',
    pins: [
      { id: 'p1', label: 'Pad 1 (GPIO 4)', direction: 'output', position: { x: -1.2, y: 0.05, z: 0.4 } },
      { id: 'p2', label: 'Pad 2 (GPIO 13)', direction: 'output', position: { x: -0.4, y: 0.05, z: 0.4 } },
      { id: 'p3', label: 'Pad 3 (GPIO 14)', direction: 'output', position: { x: 0.4, y: 0.05, z: 0.4 } },
      { id: 'p4', label: 'Pad 4 (GPIO 32)', direction: 'output', position: { x: 1.2, y: 0.05, z: 0.4 } },
    ],
    model: { type: 'procedural', generator: 'touch-pad' },
    boundingBox: { min: { x: -1.6, y: 0, z: -0.5 }, max: { x: 1.6, y: 0.25, z: 0.5 } },
    interactive: true,
    tags: ['touch', 'capacitive', 'piano'],
    specs: [
      { label: 'Notes', value: 'C4 (262 Hz), D4 (294 Hz), E4 (330 Hz), F4 (349 Hz)' },
    ],
  },
  {
    id: 'phone',
    name: 'Wireless Controller Phone',
    shortLabel: 'Phone',
    category: 'wireless',
    description: 'Companion smartphone connecting to the ESP32 over Wi-Fi soft-AP HTTP or Bluetooth Classic SPP terminal.',
    pins: [],
    model: { type: 'procedural', generator: 'phone' },
    boundingBox: { min: { x: -0.65, y: 0, z: -1.2 }, max: { x: 0.65, y: 0.2, z: 1.2 } },
    interactive: true,
    tags: ['wireless', 'wifi', 'bluetooth'],
    specs: [
      { label: 'Protocols', value: 'HTTP over Wi-Fi AP / Bluetooth Classic SPP' },
    ],
  },
  {
    id: 'robot-arm',
    name: '2-DOF Pick-and-Place Robot Arm',
    shortLabel: 'Robot Arm',
    category: 'actuator',
    description: 'Articulated desktop robotic arm driven by a base yaw servo (GPIO 18) and gripper servo (GPIO 19) to pick and place a target block.',
    pins: [
      { id: 'base', label: 'Base PWM', direction: 'input', position: { x: -0.3, y: 0.1, z: 0.7 } },
      { id: 'grip', label: 'Grip PWM', direction: 'input', position: { x: 0.3, y: 0.1, z: 0.7 } },
    ],
    model: { type: 'procedural', generator: 'robot-arm' },
    boundingBox: { min: { x: -1.8, y: 0, z: -1.8 }, max: { x: 1.8, y: 2.2, z: 1.8 } },
    tags: ['robotics', 'servo', 'motion'],
    specs: [
      { label: 'Axes', value: 'Base sweep (40°–125°) + Gripper (35°–70°)' },
    ],
  },
  {
    id: 'plant-pot',
    name: 'Potted Plant & Moisture Probe',
    shortLabel: 'Soil & Plant',
    category: 'sensor',
    description: 'Terracotta pot with capacitive soil moisture probe connected to GPIO 34 and silicone water delivery tube.',
    pins: [
      { id: 'aout', label: 'AOUT (ADC)', direction: 'output', position: { x: -0.3, y: 0.8, z: 0.5 } },
      { id: 'gnd', label: 'GND', direction: 'ground', position: { x: 0.1, y: 0.8, z: 0.5 } },
    ],
    model: { type: 'procedural', generator: 'plant-pot' },
    boundingBox: { min: { x: -0.9, y: 0, z: -0.9 }, max: { x: 0.9, y: 2.2, z: 0.9 } },
    interactive: true,
    tags: ['sensor', 'moisture', 'plant'],
    specs: [
      { label: 'Output', value: '0 – 3.3 V analog moisture voltage' },
    ],
  },
  {
    id: 'obstacle',
    name: 'Target Obstacle / Vehicle',
    shortLabel: 'Target',
    category: 'sensor',
    description: 'Movable ultrasonic target block or miniature vehicle used to test echo distance, parking occupancy, and radar sweeps.',
    pins: [],
    model: { type: 'procedural', generator: 'obstacle' },
    boundingBox: { min: { x: -0.7, y: 0, z: -0.5 }, max: { x: 0.7, y: 1.0, z: 0.5 } },
    interactive: true,
    tags: ['target', 'ultrasonic', 'draggable'],
    specs: [
      { label: 'Interaction', value: 'Drag in 3D or use bench slider to vary distance' },
    ],
  },
]

const registryMap = new Map<string, RichComponentDefinition>(
  COMPONENT_DEFINITIONS.map((def) => [def.id, def]),
)

export const componentRegistry = {
  definitions: registryMap,
  all(): RichComponentDefinition[] {
    return Array.from(registryMap.values())
  },
  get(id: string): RichComponentDefinition | undefined {
    return registryMap.get(id)
  },
  getByCategory(category: ComponentCategory): RichComponentDefinition[] {
    return this.all().filter((d) => d.category === category)
  },
  register(def: RichComponentDefinition): void {
    registryMap.set(def.id, def)
  },
}

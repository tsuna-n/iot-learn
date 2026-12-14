/**
 * Declarative 3D Scene, Pinout, Callout, Schematic, and Interactive Parameter Definitions
 * for all 20 Learn ESP32 lessons.
 *
 * Coordinates use Three.js right-handed world space (Y-up, 1 unit ~ 1 cm):
 * - ESP32 DevKit sits on the left (-4.2, 0, 0.8)
 * - Solderless Breadboard sits center-right (2.2, 0, 0) with top surface at y = 0.46
 */

import type { ComponentInstance, Vector3 } from './types.ts'
import type { PinoutEntry, SceneWireSpec } from './circuitGraph.ts'
import type { Esp32Variant } from './esp32Pinout.ts'

export interface CalloutSpec {
  id: string
  position: Vector3
  title: string
  subtitle: string
  color: string
  componentId?: string
}

export interface SchematicBranch {
  pin: string
  color: string
  elements: Array<{
    kind: 'resistor' | 'led' | 'switch' | 'sensor' | 'actuator' | 'ic' | 'gnd' | 'vcc'
    label: string
    sublabel?: string
    color?: string
  }>
}

export interface SchematicSpec {
  boardLabel: string
  branches: SchematicBranch[]
  notes: string[]
}

export interface EditableSketchParam {
  key: string
  label: string
  tokenPattern: string // exact numeric literal token in sketch to highlight/replace
  defaultValue: number
  min: number
  max: number
  step: number
  unit: string
}

export interface LessonSceneConfig {
  lessonId: string
  number: number
  shortTitle: string
  referenceTitle: string
  simulation: string
  targetBoard?: Esp32Variant
  requiresWifi?: boolean
  requiresBluetoothClassic?: boolean
  requiresTouch?: boolean
  overviewBullets: string[]
  exampleNotes: string[]
  specifications: Array<{ label: string; value: string }>
  components: ComponentInstance[]
  wires: SceneWireSpec[]
  pinout: PinoutEntry[]
  callouts: CalloutSpec[]
  schematic: SchematicSpec
  editableParams: EditableSketchParam[]
  cameraView?: { target: [number, number, number]; zoom: number }
}

function inst(
  id: string,
  definitionId: string,
  x: number,
  y: number,
  z: number,
  ry = 0,
  properties: Record<string, unknown> = {},
  scale = 1,
): ComponentInstance {
  return {
    id,
    definitionId,
    transform: {
      position: { x, y, z },
      rotation: { x: 0, y: ry, z: 0 },
      scale: { x: scale, y: scale, z: scale },
    },
    properties,
  }
}

const BASE_ESP32 = () => inst('esp32-1', 'esp32', -4.2, 0, 0.4, 0)
const BASE_BREADBOARD = () => inst('bb-1', 'breadboard', 2.2, 0, 0.2, 0)
const BB_Y = 0.46

const WIRE_COLORS = {
  red: '#dc4a38',
  black: '#2c3138',
  orange: '#ea7a28',
  yellow: '#e0ab24',
  green: '#389861',
  blue: '#2d70c4',
  purple: '#825bc4',
  white: '#ddd7c8',
}

export const LESSON_SCENES: LessonSceneConfig[] = [
  // 1. Meet the ESP32
  {
    lessonId: 'meet-esp32',
    number: 1,
    shortTitle: 'Meet the ESP32',
    referenceTitle: 'Meet the ESP32',
    simulation: 'board',
    overviewBullets: [
      'Dual-core Xtensa LX6 running up to 240 MHz with Wi-Fi and Bluetooth on one chip',
      'USB-C supplies 5 V (VIN); the onboard AMS1117 regulator steps it down to 3.3 V',
      'Every GPIO pin uses 3.3 V logic — never feed 5 V directly into an ESP32 input',
    ],
    exampleNotes: [
      'Click Run sketch to stream a 1-second uptime heartbeat in the Serial Monitor.',
      'Watch the onboard blue LED on GPIO 2 pulse along with the board heartbeat.',
    ],
    specifications: [
      { label: 'Module', value: 'ESP32-WROOM-32 (4 MB Flash)' },
      { label: 'Logic Voltage', value: '3.3 V regulated (5 V USB-C input)' },
      { label: 'Serial Baud', value: '115200 bps via CP2102 USB-UART' },
      { label: 'Onboard LED', value: 'GPIO 2 (active HIGH)' },
    ],
    components: [inst('esp32-1', 'esp32', 0, 0, 0, 0)],
    wires: [],
    pinout: [
      { pin: 'GPIO 2', dotColor: WIRE_COLORS.blue, connectsTo: 'On-board blue LED', whatItDoes: 'Status LED controllable from your sketch.', capability: 'digital-out', componentId: 'esp32-1' },
      { pin: 'GPIO 0', dotColor: WIRE_COLORS.orange, connectsTo: 'BOOT tactile button', whatItDoes: 'Pulled HIGH; press to pull LOW for flashing.', capability: 'digital-in', componentId: 'esp32-1' },
      { pin: 'EN', dotColor: WIRE_COLORS.purple, connectsTo: 'Reset button', whatItDoes: 'Pull LOW to restart the sketch from setup().', capability: 'digital-in', componentId: 'esp32-1' },
      { pin: '3V3', dotColor: WIRE_COLORS.red, connectsTo: 'Regulated 3.3 V rail', whatItDoes: 'Supplies 3.3 V to sensors and breadboard logic.', capability: 'power', componentId: 'esp32-1' },
      { pin: 'VIN', dotColor: WIRE_COLORS.yellow, connectsTo: 'USB-C 5 V bus', whatItDoes: '5 V power from USB before the 3.3 V regulator.', capability: 'power', componentId: 'esp32-1' },
      { pin: 'GND', dotColor: WIRE_COLORS.black, connectsTo: 'Common Ground (0 V)', whatItDoes: 'Reference return path for every circuit.', capability: 'ground', componentId: 'esp32-1' },
    ],
    callouts: [
      { id: 'c-mcu', position: { x: 1.5, y: 1.15, z: -2.0 }, title: 'ESP32-WROOM-32', subtitle: 'Dual 240 MHz cores + Wi-Fi & BT', color: WIRE_COLORS.blue, componentId: 'esp32-1' },
      { id: 'c-usb', position: { x: -2.35, y: 0.35, z: 1.75 }, title: 'USB-C Port', subtitle: '5 V power, flashing & Serial Monitor', color: WIRE_COLORS.orange, componentId: 'esp32-1' },
      { id: 'c-led', position: { x: -1.65, y: 0.9, z: -2.15 }, title: 'Blue LED (GPIO 2)', subtitle: 'Pulses with the running sketch', color: WIRE_COLORS.blue, componentId: 'esp32-1' },
      { id: 'c-pins', position: { x: 1.35, y: 0.25, z: 2.15 }, title: 'GPIO Headers', subtitle: '3.3 V digital, PWM, ADC & Touch', color: WIRE_COLORS.green, componentId: 'esp32-1' },
    ],
    schematic: {
      boardLabel: 'ESP32 DevKit',
      branches: [
        { pin: 'GPIO 2', color: WIRE_COLORS.blue, elements: [{ kind: 'resistor', label: '1 kΩ' }, { kind: 'led', label: 'Blue LED', color: '#3b82f6' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'VIN (5V)', color: WIRE_COLORS.red, elements: [{ kind: 'ic', label: 'AMS1117', sublabel: '5V → 3.3V' }, { kind: 'vcc', label: '3V3' }] },
        { pin: 'EN / GPIO 0', color: WIRE_COLORS.orange, elements: [{ kind: 'switch', label: 'EN & BOOT' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: [
        'All components in Lesson 1 are already integrated on the DevKit PCB — no external wiring needed.',
        'USB-C feeds 5 V into the AMS1117 regulator to generate 3.3 V for the ESP32.',
      ],
    },
    editableParams: [],
  },

  // 2. Flash two LEDs
  {
    lessonId: 'flash-two-leds',
    number: 2,
    shortTitle: 'Flash two LEDs',
    referenceTitle: 'Flash two LEDs',
    simulation: 'blink',
    overviewBullets: [
      'Digital outputs toggle cleanly between LOW (0 V) and HIGH (3.3 V)',
      'Each LED requires its own 330 Ω resistor to cap current near 5–8 mA',
      'Click the 500 ms delay inside the sketch to change the alternation speed live',
    ],
    exampleNotes: [
      'Try lowering delay(500) to 200 ms or raising it to 1200 ms and watch the 3D LEDs respond.',
    ],
    specifications: [
      { label: 'Outputs', value: 'GPIO 18 (Red LED), GPIO 19 (Green LED)' },
      { label: 'Series Resistors', value: '2 × 330 Ω (1/4 W)' },
      { label: 'Cycle Period', value: '2 × delay ms (default 1000 ms)' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('res-1', 'resistor', 0.9, BB_Y, 0.85, Math.PI / 2, { ohms: 330 }),
      inst('res-2', 'resistor', 2.4, BB_Y, 0.85, Math.PI / 2, { ohms: 330 }),
      inst('led-red', 'led', 0.9, BB_Y, -0.35, 0, { color: '#ef4444', ledIndex: 0 }),
      inst('led-green', 'led', 2.4, BB_Y, -0.35, 0, { color: '#22c55e', ledIndex: 1 }),
    ],
    wires: [
      { id: 'w-g18', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'res-1', toPinId: 'a', color: WIRE_COLORS.orange, lift: 1.5, label: 'GPIO 18' },
      { id: 'w-g19', fromComponentId: 'esp32-1', fromPinId: '19', toComponentId: 'res-2', toPinId: 'a', color: WIRE_COLORS.yellow, lift: 1.75, label: 'GPIO 19' },
      { id: 'w-r1-l1', fromComponentId: 'res-1', fromPinId: 'b', toComponentId: 'led-red', toPinId: 'anode', color: WIRE_COLORS.red, lift: 0.4 },
      { id: 'w-r2-l2', fromComponentId: 'res-2', fromPinId: 'b', toComponentId: 'led-green', toPinId: 'anode', color: WIRE_COLORS.green, lift: 0.4 },
      { id: 'w-l1-gnd', fromComponentId: 'led-red', fromPinId: 'cathode', toComponentId: 'bb-1', toPinId: 'top_neg12', color: WIRE_COLORS.black, lift: 0.5 },
      { id: 'w-l2-gnd', fromComponentId: 'led-green', fromPinId: 'cathode', toComponentId: 'bb-1', toPinId: 'top_neg18', color: WIRE_COLORS.black, lift: 0.5 },
      { id: 'w-gnd', fromComponentId: 'esp32-1', fromPinId: 'GND_L', toComponentId: 'bb-1', toPinId: 'top_neg4', color: WIRE_COLORS.black, lift: 1.35, label: 'GND' },
    ],
    pinout: [
      { pin: 'GPIO 18', dotColor: WIRE_COLORS.orange, connectsTo: '330 Ω → Red LED (+)', whatItDoes: 'Alternates HIGH/LOW opposite GPIO 19.', capability: 'digital-out', componentId: 'led-red' },
      { pin: 'GPIO 19', dotColor: WIRE_COLORS.yellow, connectsTo: '330 Ω → Green LED (+)', whatItDoes: 'Illuminates green LED when red is off.', capability: 'digital-out', componentId: 'led-green' },
      { pin: 'GND', dotColor: WIRE_COLORS.black, connectsTo: '− rail → both cathodes', whatItDoes: 'Common return path to ESP32 ground.', capability: 'ground', componentId: 'bb-1' },
    ],
    callouts: [
      { id: 'c-leds', position: { x: 1.65, y: 1.5, z: -0.35 }, title: 'Two LEDs', subtitle: 'Take turns — never lit together', color: WIRE_COLORS.red, componentId: 'led-red' },
      { id: 'c-res', position: { x: 1.65, y: 0.9, z: 0.95 }, title: '330 Ω Resistors', subtitle: 'Limit LED current safely', color: WIRE_COLORS.orange, componentId: 'res-1' },
      { id: 'c-gpio', position: { x: -3.2, y: 1.1, z: -1.1 }, title: 'GPIO 18 · GPIO 19', subtitle: 'Independent digital outputs', color: WIRE_COLORS.yellow, componentId: 'esp32-1' },
    ],
    schematic: {
      boardLabel: 'ESP32',
      branches: [
        { pin: 'GPIO 18', color: WIRE_COLORS.orange, elements: [{ kind: 'resistor', label: '330 Ω' }, { kind: 'led', label: 'Red LED', color: '#ef4444' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 19', color: WIRE_COLORS.yellow, elements: [{ kind: 'resistor', label: '330 Ω' }, { kind: 'led', label: 'Green LED', color: '#22c55e' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['Only one output pin is HIGH at a time; both cathodes return to the shared GND rail.'],
    },
    editableParams: [
      { key: 'blinkDelay', label: 'Blink delay', tokenPattern: '500', defaultValue: 500, min: 100, max: 2000, step: 100, unit: 'ms' },
    ],
  },

  // 3. Guard the fridge
  {
    lessonId: 'fridge-alarm',
    number: 3,
    shortTitle: 'Fridge alarm',
    referenceTitle: 'Guard the fridge',
    simulation: 'switch',
    overviewBullets: [
      'A magnet on the door holds the normally-open reed switch closed while the door is shut',
      'INPUT_PULLUP pulls GPIO 23 HIGH (~3.3 V) the moment the door opens and breaks contact',
      'Click the 3D fridge door directly (or use the bench switch) to test the magnetic reed sensor',
    ],
    exampleNotes: [
      'While closed, GPIO 23 is shorted to GND (LOW). Opening the door lets the internal pull-up read HIGH.',
    ],
    specifications: [
      { label: 'Input Pin', value: 'GPIO 23 (INPUT_PULLUP)' },
      { label: 'Alarm Output', value: 'GPIO 18 → 330 Ω → Red Alarm LED' },
      { label: 'Sensor', value: 'Normally-Open glass magnetic reed switch' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('reed-1', 'reed-switch', 3.3, BB_Y, -0.45, 0),
      inst('res-1', 'resistor', 0.3, BB_Y, 0.75, Math.PI / 2, { ohms: 330 }),
      inst('led-alarm', 'led', 0.3, BB_Y, -0.35, 0, { color: '#ef4444', ledIndex: 0 }),
    ],
    wires: [
      { id: 'w-reed-sig', fromComponentId: 'esp32-1', fromPinId: '23', toComponentId: 'reed-1', toPinId: 'a', color: WIRE_COLORS.green, lift: 1.75, label: 'GPIO 23' },
      { id: 'w-reed-gnd', fromComponentId: 'reed-1', fromPinId: 'b', toComponentId: 'bb-1', toPinId: 'bot_neg24', color: WIRE_COLORS.black, lift: 0.55 },
      { id: 'w-led-sig', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'res-1', toPinId: 'a', color: WIRE_COLORS.red, lift: 1.5, label: 'GPIO 18' },
      { id: 'w-res-led', fromComponentId: 'res-1', fromPinId: 'b', toComponentId: 'led-alarm', toPinId: 'anode', color: WIRE_COLORS.orange, lift: 0.4 },
      { id: 'w-led-gnd', fromComponentId: 'led-alarm', fromPinId: 'cathode', toComponentId: 'bb-1', toPinId: 'top_neg9', color: WIRE_COLORS.black, lift: 0.45 },
      { id: 'w-gnd', fromComponentId: 'esp32-1', fromPinId: 'GND_L', toComponentId: 'bb-1', toPinId: 'bot_neg4', color: WIRE_COLORS.black, lift: 1.25 },
    ],
    pinout: [
      { pin: 'GPIO 23', dotColor: WIRE_COLORS.green, connectsTo: 'Reed switch terminal A', whatItDoes: 'INPUT_PULLUP: LOW when shut, HIGH when door opens.', capability: 'input-pullup', componentId: 'reed-1' },
      { pin: 'GPIO 18', dotColor: WIRE_COLORS.red, connectsTo: '330 Ω → Red Alarm LED', whatItDoes: 'Turns ON when door is left open.', capability: 'digital-out', componentId: 'led-alarm' },
      { pin: 'GND', dotColor: WIRE_COLORS.black, connectsTo: 'Reed switch B + LED (−)', whatItDoes: 'Pulls GPIO 23 LOW while magnet closes reed.', capability: 'ground', componentId: 'bb-1' },
    ],
    callouts: [
      { id: 'c-fridge', position: { x: 3.3, y: 2.35, z: -0.45 }, title: 'Fridge & Reed Switch', subtitle: 'Click door to open / close magnet', color: WIRE_COLORS.green, componentId: 'reed-1' },
      { id: 'c-alarm', position: { x: 0.3, y: 1.45, z: -0.35 }, title: 'Alarm LED', subtitle: 'Lights when GPIO 23 reads HIGH', color: WIRE_COLORS.red, componentId: 'led-alarm' },
    ],
    schematic: {
      boardLabel: 'ESP32',
      branches: [
        { pin: 'GPIO 23', color: WIRE_COLORS.green, elements: [{ kind: 'switch', label: 'Reed Switch', sublabel: 'INPUT_PULLUP' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 18', color: WIRE_COLORS.red, elements: [{ kind: 'resistor', label: '330 Ω' }, { kind: 'led', label: 'Alarm LED', color: '#ef4444' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['Internal pull-up prevents a floating pin when the magnetic door switch opens.'],
    },
    editableParams: [
      { key: 'alarmDelay', label: 'Alarm delay', tokenPattern: '3000', defaultValue: 3000, min: 0, max: 10000, step: 500, unit: 'ms' },
    ],
  },

  // 4. Use Wi-Fi
  {
    lessonId: 'wifi-switch',
    number: 4,
    shortTitle: 'Use Wi-Fi',
    referenceTitle: 'Use Wi-Fi',
    simulation: 'wifi',
    requiresWifi: true,
    overviewBullets: [
      'WiFi.softAP() turns the ESP32 into its own local 2.4 GHz access point (192.168.4.1)',
      'An embedded HTTP WebServer serves a toggle form and switches GPIO 18 on POST /toggle',
      'Click the 3D smartphone screen or the bench toggle to send a simulated HTTP request',
    ],
    exampleNotes: [
      'Simulation models the soft-AP toggle flow behaviorally; no real Wi-Fi packets are transmitted by your browser.',
    ],
    specifications: [
      { label: 'Mode', value: 'Wi-Fi SoftAP (802.11 b/g/n 2.4 GHz)' },
      { label: 'Default AP IP', value: '192.168.4.1 (HTTP port 80)' },
      { label: 'Controlled Load', value: 'GPIO 18 → 330 Ω → LED' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('res-1', 'resistor', 0.8, BB_Y, 0.75, Math.PI / 2, { ohms: 330 }),
      inst('led-1', 'led', 0.8, BB_Y, -0.35, 0, { color: '#f59e0b', ledIndex: 0 }),
      inst('phone-1', 'phone', 3.5, BB_Y, 0.1, -0.25, { mode: 'wifi' }),
    ],
    wires: [
      { id: 'w-g18', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'res-1', toPinId: 'a', color: WIRE_COLORS.orange, lift: 1.5 },
      { id: 'w-r-l', fromComponentId: 'res-1', fromPinId: 'b', toComponentId: 'led-1', toPinId: 'anode', color: WIRE_COLORS.yellow, lift: 0.4 },
      { id: 'w-l-g', fromComponentId: 'led-1', fromPinId: 'cathode', toComponentId: 'bb-1', toPinId: 'top_neg12', color: WIRE_COLORS.black, lift: 0.45 },
      { id: 'w-gnd', fromComponentId: 'esp32-1', fromPinId: 'GND_L', toComponentId: 'bb-1', toPinId: 'top_neg4', color: WIRE_COLORS.black, lift: 1.2 },
    ],
    pinout: [
      { pin: 'GPIO 18', dotColor: WIRE_COLORS.orange, connectsTo: '330 Ω → Amber LED (+)', whatItDoes: 'Toggled remotely via HTTP POST /toggle.', capability: 'digital-out', componentId: 'led-1' },
      { pin: 'GND', dotColor: WIRE_COLORS.black, connectsTo: 'LED cathode (−)', whatItDoes: 'Ground return.', capability: 'ground', componentId: 'bb-1' },
    ],
    callouts: [
      { id: 'c-ap', position: { x: -3.2, y: 1.2, z: 0.4 }, title: 'Wi-Fi SoftAP', subtitle: 'SSID: ESP32-Lab · 192.168.4.1', color: WIRE_COLORS.orange, componentId: 'esp32-1' },
      { id: 'c-phone', position: { x: 3.5, y: 1.1, z: 0.1 }, title: 'Browser Client', subtitle: 'Click phone to POST /toggle', color: WIRE_COLORS.blue, componentId: 'phone-1' },
    ],
    schematic: {
      boardLabel: 'ESP32 (Wi-Fi AP)',
      branches: [
        { pin: '2.4 GHz RF', color: WIRE_COLORS.blue, elements: [{ kind: 'ic', label: 'WebServer', sublabel: 'POST /toggle' }] },
        { pin: 'GPIO 18', color: WIRE_COLORS.orange, elements: [{ kind: 'resistor', label: '330 Ω' }, { kind: 'led', label: 'LED', color: '#f59e0b' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['The HTTP server runs directly on the ESP32; no external router is required in SoftAP mode.'],
    },
    editableParams: [],
  },

  // 5. Sound a siren
  {
    lessonId: 'piezo-siren',
    number: 5,
    shortTitle: 'Sound a siren',
    referenceTitle: 'Sound a siren',
    simulation: 'buzzer',
    overviewBullets: [
      'A passive piezo disc bends each time a square wave switches polarity, pushing air to create sound',
      'Higher square-wave frequency produces higher pitch (180 Hz to 1980 Hz)',
      'A 220 Ω resistor protects GPIO 25 from capacitive surge currents',
    ],
    exampleNotes: [
      'Move the Pitch slider while running to sweep the frequency and watch the 3D acoustic waves accelerate.',
    ],
    specifications: [
      { label: 'Output Pin', value: 'GPIO 25 (tone / LEDC square wave)' },
      { label: 'Series Resistor', value: '220 Ω' },
      { label: 'Frequency Span', value: '180 Hz – 1980 Hz' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('res-1', 'resistor', 0.6, BB_Y, 0.75, Math.PI / 2, { ohms: 220 }),
      inst('buzzer-1', 'buzzer', 2.6, BB_Y, -0.1, 0),
    ],
    wires: [
      { id: 'w-g25', fromComponentId: 'esp32-1', fromPinId: '25', toComponentId: 'res-1', toPinId: 'a', color: WIRE_COLORS.orange, lift: 1.5 },
      { id: 'w-r-bz', fromComponentId: 'res-1', fromPinId: 'b', toComponentId: 'buzzer-1', toPinId: 'pos', color: WIRE_COLORS.yellow, lift: 0.7 },
      { id: 'w-bz-g', fromComponentId: 'buzzer-1', fromPinId: 'neg', toComponentId: 'bb-1', toPinId: 'top_neg22', color: WIRE_COLORS.black, lift: 0.6 },
      { id: 'w-gnd', fromComponentId: 'esp32-1', fromPinId: 'GND_L', toComponentId: 'bb-1', toPinId: 'top_neg4', color: WIRE_COLORS.black, lift: 1.3 },
    ],
    pinout: [
      { pin: 'GPIO 25', dotColor: WIRE_COLORS.orange, connectsTo: '220 Ω → Piezo (+)', whatItDoes: 'Generates variable-frequency square wave via tone().', capability: 'pwm', componentId: 'buzzer-1' },
      { pin: 'GND', dotColor: WIRE_COLORS.black, connectsTo: 'Piezo (−)', whatItDoes: 'Return ground path.', capability: 'ground', componentId: 'bb-1' },
    ],
    callouts: [
      { id: 'c-bz', position: { x: 2.6, y: 1.3, z: -0.1 }, title: 'Passive Piezo', subtitle: 'Vibrates at tone() frequency', color: WIRE_COLORS.purple, componentId: 'buzzer-1' },
      { id: 'c-g25', position: { x: -4.2, y: 1.1, z: 1.2 }, title: 'GPIO 25 · PWM', subtitle: 'Square-wave tone output', color: WIRE_COLORS.orange, componentId: 'esp32-1' },
    ],
    schematic: {
      boardLabel: 'ESP32',
      branches: [
        { pin: 'GPIO 25', color: WIRE_COLORS.orange, elements: [{ kind: 'resistor', label: '220 Ω' }, { kind: 'actuator', label: 'Piezo Disc', sublabel: '180–1980 Hz' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['Use a transistor driver if substituting a high-current active buzzer module.'],
    },
    editableParams: [],
  },

  // 6. Build a mini piano
  {
    lessonId: 'touch-piano',
    number: 6,
    shortTitle: 'Mini piano',
    referenceTitle: 'Build a mini piano',
    simulation: 'touch',
    requiresTouch: true,
    overviewBullets: [
      'Classic ESP32 has 10 built-in capacitive touch channels (T0–T9) that detect a fingertip without buttons',
      'Touching a copper pad increases capacitance, dropping touchRead() below the threshold (30)',
      'Each pad maps to a musical note (C4 262 Hz, D4 294 Hz, E4 330 Hz, F4 349 Hz) on GPIO 25',
    ],
    exampleNotes: [
      'Click the 3D copper touch pads or the bench piano keys while running. Note: ESP32-C3 lacks capacitive touch hardware.',
    ],
    specifications: [
      { label: 'Touch Inputs', value: 'GPIO 4 (T0), 13 (T4), 14 (T6), 32 (T9)' },
      { label: 'Audio Output', value: 'GPIO 25 → 220 Ω → Piezo' },
      { label: 'Notes', value: 'C4 (262), D4 (294), E4 (330), F4 (349) Hz' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('pads-1', 'touch-pad', 1.8, BB_Y, -0.55, 0),
      inst('res-1', 'resistor', 0.2, BB_Y, 0.95, 0, { ohms: 220 }),
      inst('buzzer-1', 'buzzer', 3.4, BB_Y, 0.9, 0),
    ],
    wires: [
      { id: 'w-t1', fromComponentId: 'esp32-1', fromPinId: '4', toComponentId: 'pads-1', toPinId: 'p1', color: WIRE_COLORS.orange, lift: 1.5 },
      { id: 'w-t2', fromComponentId: 'esp32-1', fromPinId: '13', toComponentId: 'pads-1', toPinId: 'p2', color: WIRE_COLORS.yellow, lift: 1.65 },
      { id: 'w-t3', fromComponentId: 'esp32-1', fromPinId: '14', toComponentId: 'pads-1', toPinId: 'p3', color: WIRE_COLORS.green, lift: 1.8 },
      { id: 'w-t4', fromComponentId: 'esp32-1', fromPinId: '32', toComponentId: 'pads-1', toPinId: 'p4', color: WIRE_COLORS.blue, lift: 1.95 },
      { id: 'w-bz', fromComponentId: 'esp32-1', fromPinId: '25', toComponentId: 'res-1', toPinId: 'a', color: WIRE_COLORS.purple, lift: 1.4 },
      { id: 'w-r-bz', fromComponentId: 'res-1', fromPinId: 'b', toComponentId: 'buzzer-1', toPinId: 'pos', color: WIRE_COLORS.purple, lift: 0.6 },
      { id: 'w-gnd', fromComponentId: 'buzzer-1', fromPinId: 'neg', toComponentId: 'bb-1', toPinId: 'bot_neg26', color: WIRE_COLORS.black, lift: 0.45 },
    ],
    pinout: [
      { pin: 'GPIO 4 / 13 / 14 / 32', dotColor: WIRE_COLORS.orange, connectsTo: '4 Copper Touch Pads', whatItDoes: 'Capacitive touchRead() inputs for C4–F4.', capability: 'touch', componentId: 'pads-1' },
      { pin: 'GPIO 25', dotColor: WIRE_COLORS.purple, connectsTo: '220 Ω → Piezo', whatItDoes: 'Plays matching note frequency.', capability: 'pwm', componentId: 'buzzer-1' },
      { pin: 'GND', dotColor: WIRE_COLORS.black, connectsTo: 'Piezo (−)', whatItDoes: 'Ground return.', capability: 'ground', componentId: 'bb-1' },
    ],
    callouts: [
      { id: 'c-pads', position: { x: 1.8, y: 1.0, z: -0.55 }, title: '4 Copper Touch Pads', subtitle: 'Click pads C4 · D4 · E4 · F4', color: WIRE_COLORS.yellow, componentId: 'pads-1' },
      { id: 'c-bz', position: { x: 3.4, y: 1.15, z: 0.9 }, title: 'Piezo Speaker', subtitle: 'Plays active pitch', color: WIRE_COLORS.purple, componentId: 'buzzer-1' },
    ],
    schematic: {
      boardLabel: 'ESP32 (Touch)',
      branches: [
        { pin: 'GPIO 4,13,14,32', color: WIRE_COLORS.orange, elements: [{ kind: 'sensor', label: '4× Copper Pads', sublabel: 'touchRead < 30' }] },
        { pin: 'GPIO 25', color: WIRE_COLORS.purple, elements: [{ kind: 'resistor', label: '220 Ω' }, { kind: 'actuator', label: 'Piezo' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['Keep touch wires short to minimize stray capacitance. Classic ESP32 only (not ESP32-C3).'],
    },
    editableParams: [],
  },

  // 7. Fill a ring of LEDs
  {
    lessonId: 'led-ring-gauge',
    number: 7,
    shortTitle: 'Fill a ring',
    referenceTitle: 'Fill a ring of LEDs',
    simulation: 'ring',
    overviewBullets: [
      'A 10 kΩ potentiometer divides 3.3 V into a smooth analog voltage read by 12-bit ADC1 on GPIO 34',
      'ESP32 RMT peripheral transmits precise 800 kHz pulses on GPIO 18 to address all 12 WS2812 pixels',
      'Sweep the potentiometer knob to fill the NeoPixel ring from 0 to 12 glowing LEDs',
    ],
    exampleNotes: [
      'GPIO 34 is ADC1 (input-only) so it stays reliable even if Wi-Fi is enabled later.',
    ],
    specifications: [
      { label: 'Analog Input', value: 'GPIO 34 (12-bit ADC1, 0–4095)' },
      { label: 'Data Output', value: 'GPIO 18 (RMT 800 kHz WS2812 protocol)' },
      { label: 'Ring', value: '12 × WS2812B addressable RGB pixels (5 V + level shifter)' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('pot-1', 'potentiometer', 0.1, BB_Y, 0.7, 0),
      inst('ring-1', 'neopixel-ring', 3.1, BB_Y, -0.2, 0),
    ],
    wires: [
      { id: 'w-pot-vcc', fromComponentId: 'esp32-1', fromPinId: '3V3', toComponentId: 'pot-1', toPinId: 'vcc', color: WIRE_COLORS.red, lift: 1.4 },
      { id: 'w-pot-adc', fromComponentId: 'esp32-1', fromPinId: '34', toComponentId: 'pot-1', toPinId: 'wiper', color: WIRE_COLORS.orange, lift: 1.65 },
      { id: 'w-pot-gnd', fromComponentId: 'pot-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'bot_neg10', color: WIRE_COLORS.black, lift: 0.45 },
      { id: 'w-ring-din', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'ring-1', toPinId: 'din', color: WIRE_COLORS.green, lift: 1.8 },
      { id: 'w-ring-vcc', fromComponentId: 'esp32-1', fromPinId: 'VIN', toComponentId: 'ring-1', toPinId: 'vcc', color: WIRE_COLORS.red, lift: 2.0 },
      { id: 'w-ring-gnd', fromComponentId: 'ring-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'top_neg24', color: WIRE_COLORS.black, lift: 0.5 },
      { id: 'w-gnd', fromComponentId: 'esp32-1', fromPinId: 'GND_L', toComponentId: 'bb-1', toPinId: 'bot_neg4', color: WIRE_COLORS.black, lift: 1.2 },
    ],
    pinout: [
      { pin: 'GPIO 34', dotColor: WIRE_COLORS.orange, connectsTo: 'Potentiometer wiper', whatItDoes: 'Reads 0–3.3 V analog knob position (ADC1).', capability: 'adc1', componentId: 'pot-1' },
      { pin: 'GPIO 18', dotColor: WIRE_COLORS.green, connectsTo: 'Level shifter → Ring DIN', whatItDoes: 'Sends timed WS2812 GRB frames via RMT.', capability: 'digital-out', componentId: 'ring-1' },
      { pin: '3V3 / VIN', dotColor: WIRE_COLORS.red, connectsTo: 'Pot (3.3 V) · Ring (5 V)', whatItDoes: 'Pot stays safely at 3.3 V; ring runs from 5 V.', capability: 'power', componentId: 'esp32-1' },
    ],
    callouts: [
      { id: 'c-pot', position: { x: 0.1, y: 1.6, z: 0.7 }, title: '10 kΩ Potentiometer', subtitle: 'Feeds 0–3.3 V into GPIO 34', color: WIRE_COLORS.orange, componentId: 'pot-1' },
      { id: 'c-ring', position: { x: 3.1, y: 2.65, z: -0.2 }, title: 'WS2812 LED Ring', subtitle: '12 addressable RGB pixels', color: WIRE_COLORS.purple, componentId: 'ring-1' },
    ],
    schematic: {
      boardLabel: 'ESP32',
      branches: [
        { pin: 'GPIO 34', color: WIRE_COLORS.orange, elements: [{ kind: 'sensor', label: '10 kΩ Pot', sublabel: '3V3 – Wiper – GND' }] },
        { pin: 'GPIO 18', color: WIRE_COLORS.green, elements: [{ kind: 'ic', label: '74AHCT125', sublabel: '3.3V→5V' }, { kind: 'led', label: '12× WS2812', color: '#22c55e' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['Always power the potentiometer from 3V3 (never 5 V) so GPIO 34 never exceeds 3.3 V.'],
    },
    editableParams: [],
  },

  // 8. Make a mood lamp
  {
    lessonId: 'rgb-mood-lamp',
    number: 8,
    shortTitle: 'Mood lamp',
    referenceTitle: 'Make a mood lamp',
    simulation: 'rgb',
    overviewBullets: [
      'Three independent 5 kHz LEDC PWM channels (GPIO 18, 19, 21) control Red, Green, and Blue brightness',
      'Turning the potentiometer crossfades blue → violet → crimson inside a frosted diffuser dome',
      'Separate 330 Ω resistors ensure balanced current across all three color channels',
    ],
    exampleNotes: [
      'Observe the live PWM duty cycles in the Pinout / Telemetry panel as you sweep the Color blend slider.',
    ],
    specifications: [
      { label: 'PWM Channels', value: 'GPIO 18 (R), GPIO 19 (G), GPIO 21 (B) @ 5 kHz 8-bit' },
      { label: 'Analog Input', value: 'GPIO 34 (10 kΩ Potentiometer)' },
      { label: 'LED Type', value: 'Common-cathode diffused RGB LED' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('pot-1', 'potentiometer', -0.1, BB_Y, 0.75, 0),
      inst('res-r', 'resistor', 2.0, BB_Y, 0.85, Math.PI / 2, { ohms: 330 }),
      inst('res-g', 'resistor', 2.6, BB_Y, 0.85, Math.PI / 2, { ohms: 330 }),
      inst('res-b', 'resistor', 3.2, BB_Y, 0.85, Math.PI / 2, { ohms: 330 }),
      inst('rgb-1', 'rgb-led', 2.6, BB_Y, -0.35, 0),
    ],
    wires: [
      { id: 'w-pot', fromComponentId: 'esp32-1', fromPinId: '34', toComponentId: 'pot-1', toPinId: 'wiper', color: WIRE_COLORS.orange, lift: 1.5 },
      { id: 'w-r', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'res-r', toPinId: 'a', color: WIRE_COLORS.red, lift: 1.65 },
      { id: 'w-g', fromComponentId: 'esp32-1', fromPinId: '19', toComponentId: 'res-g', toPinId: 'a', color: WIRE_COLORS.green, lift: 1.85 },
      { id: 'w-b', fromComponentId: 'esp32-1', fromPinId: '21', toComponentId: 'res-b', toPinId: 'a', color: WIRE_COLORS.blue, lift: 2.05 },
      { id: 'w-rr', fromComponentId: 'res-r', fromPinId: 'b', toComponentId: 'rgb-1', toPinId: 'r', color: WIRE_COLORS.red, lift: 0.45 },
      { id: 'w-rg', fromComponentId: 'res-g', fromPinId: 'b', toComponentId: 'rgb-1', toPinId: 'g', color: WIRE_COLORS.green, lift: 0.45 },
      { id: 'w-rb', fromComponentId: 'res-b', fromPinId: 'b', toComponentId: 'rgb-1', toPinId: 'b', color: WIRE_COLORS.blue, lift: 0.45 },
      { id: 'w-gnd', fromComponentId: 'rgb-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'top_neg19', color: WIRE_COLORS.black, lift: 0.5 },
    ],
    pinout: [
      { pin: 'GPIO 18 / 19 / 21', dotColor: WIRE_COLORS.purple, connectsTo: '3 × 330 Ω → R / G / B', whatItDoes: '8-bit LEDC PWM brightness per color channel.', capability: 'pwm', componentId: 'rgb-1' },
      { pin: 'GPIO 34', dotColor: WIRE_COLORS.orange, connectsTo: 'Potentiometer wiper', whatItDoes: 'Selects blend hue from 0 to 100%.', capability: 'adc1', componentId: 'pot-1' },
      { pin: 'GND', dotColor: WIRE_COLORS.black, connectsTo: 'Common cathode (−)', whatItDoes: 'Shared return path for all three LED dies.', capability: 'ground', componentId: 'bb-1' },
    ],
    callouts: [
      { id: 'c-rgb', position: { x: 2.6, y: 1.75, z: -0.35 }, title: 'RGB Mood Lamp', subtitle: 'Mixes R · G · B PWM channels', color: WIRE_COLORS.purple, componentId: 'rgb-1' },
      { id: 'c-pot', position: { x: -0.1, y: 1.5, z: 0.75 }, title: 'Color Knob', subtitle: 'Sweep blue → violet → red', color: WIRE_COLORS.orange, componentId: 'pot-1' },
    ],
    schematic: {
      boardLabel: 'ESP32 (LEDC PWM)',
      branches: [
        { pin: 'GPIO 18 (R)', color: WIRE_COLORS.red, elements: [{ kind: 'resistor', label: '330 Ω' }, { kind: 'led', label: 'Red', color: '#ef4444' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 19 (G)', color: WIRE_COLORS.green, elements: [{ kind: 'resistor', label: '330 Ω' }, { kind: 'led', label: 'Green', color: '#22c55e' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 21 (B)', color: WIRE_COLORS.blue, elements: [{ kind: 'resistor', label: '330 Ω' }, { kind: 'led', label: 'Blue', color: '#3b82f6' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 34', color: WIRE_COLORS.orange, elements: [{ kind: 'sensor', label: '10 kΩ Pot' }] },
      ],
      notes: ['PWM modulates average power at 5 kHz — faster than the eye can perceive flicker.'],
    },
    editableParams: [],
  },

  // 9. Light up in the dark
  {
    lessonId: 'night-light',
    number: 9,
    shortTitle: 'Table lamp',
    referenceTitle: 'Light up in the dark',
    simulation: 'light',
    overviewBullets: [
      'A photoresistor (LDR) and 10 kΩ fixed resistor create a light-sensitive voltage divider at GPIO 34',
      'As ambient light drops, LDR resistance climbs, pulling GPIO 34 voltage downward below the DARK threshold',
      'Click the DARK threshold (1500) in the sketch to tune when the warm night lamp switches on',
    ],
    exampleNotes: [
      'Slide Room light below ~30% (or adjust the DARK constant in code) to watch the scene dim and the lamp glow.',
    ],
    specifications: [
      { label: 'Voltage Divider', value: '3V3 → LDR → GPIO 34 → 10 kΩ → GND' },
      { label: 'Lamp Output', value: 'GPIO 18 → 330 Ω → Warm Yellow LED' },
      { label: 'Default Threshold', value: 'ADC < 1230 (~1200 lux)' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('ldr-1', 'ldr', 0.9, BB_Y, -0.35, 0),
      inst('res-div', 'resistor', 0.9, BB_Y, 0.85, Math.PI / 2, { ohms: 10000 }),
      inst('res-led', 'resistor', 2.9, BB_Y, 0.85, Math.PI / 2, { ohms: 330 }),
      inst('led-night', 'led', 2.9, BB_Y, -0.35, 0, { color: '#facc15', ledIndex: 0 }),
    ],
    wires: [
      { id: 'w-ldr-3v3', fromComponentId: 'esp32-1', fromPinId: '3V3', toComponentId: 'ldr-1', toPinId: 'a', color: WIRE_COLORS.red, lift: 1.55 },
      { id: 'w-ldr-div', fromComponentId: 'ldr-1', fromPinId: 'b', toComponentId: 'res-div', toPinId: 'a', color: WIRE_COLORS.yellow, lift: 0.45 },
      { id: 'w-adc', fromComponentId: 'esp32-1', fromPinId: '34', toComponentId: 'res-div', toPinId: 'a', color: WIRE_COLORS.orange, lift: 1.7 },
      { id: 'w-div-gnd', fromComponentId: 'res-div', fromPinId: 'b', toComponentId: 'bb-1', toPinId: 'bot_neg12', color: WIRE_COLORS.black, lift: 0.45 },
      { id: 'w-led', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'res-led', toPinId: 'a', color: WIRE_COLORS.green, lift: 1.85 },
      { id: 'w-r-l', fromComponentId: 'res-led', fromPinId: 'b', toComponentId: 'led-night', toPinId: 'anode', color: WIRE_COLORS.yellow, lift: 0.45 },
      { id: 'w-l-gnd', fromComponentId: 'led-night', fromPinId: 'cathode', toComponentId: 'bb-1', toPinId: 'top_neg22', color: WIRE_COLORS.black, lift: 0.45 },
    ],
    pinout: [
      { pin: 'GPIO 34', dotColor: WIRE_COLORS.orange, connectsTo: 'LDR / 10 kΩ midpoint', whatItDoes: 'Measures ambient brightness as 0–4095 ADC.', capability: 'adc1', componentId: 'ldr-1' },
      { pin: 'GPIO 18', dotColor: WIRE_COLORS.green, connectsTo: '330 Ω → Warm LED', whatItDoes: 'Switches ON when ADC falls below DARK.', capability: 'digital-out', componentId: 'led-night' },
      { pin: '3V3 / GND', dotColor: WIRE_COLORS.red, connectsTo: 'Divider rails', whatItDoes: 'Biases the LDR voltage divider safely at 3.3 V.', capability: 'power', componentId: 'esp32-1' },
    ],
    callouts: [
      { id: 'c-ldr', position: { x: 0.9, y: 1.25, z: -0.35 }, title: 'Photoresistor (LDR)', subtitle: 'Resistance rises in darkness', color: WIRE_COLORS.yellow, componentId: 'ldr-1' },
      { id: 'c-lamp', position: { x: 2.9, y: 1.45, z: -0.35 }, title: 'Night Lamp LED', subtitle: 'Auto-illuminates when dark', color: WIRE_COLORS.orange, componentId: 'led-night' },
    ],
    schematic: {
      boardLabel: 'ESP32',
      branches: [
        { pin: 'GPIO 34', color: WIRE_COLORS.orange, elements: [{ kind: 'sensor', label: 'LDR', sublabel: 'to 3V3' }, { kind: 'resistor', label: '10 kΩ' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 18', color: WIRE_COLORS.green, elements: [{ kind: 'resistor', label: '330 Ω' }, { kind: 'led', label: 'Warm LED', color: '#facc15' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['Higher room brightness lowers LDR resistance, raising voltage at GPIO 34.'],
    },
    editableParams: [
      { key: 'darkThreshold', label: 'DARK threshold', tokenPattern: '1000', defaultValue: 1000, min: 200, max: 2400, step: 50, unit: 'ADC' },
    ],
  },

  // 10. Distance meter
  {
    lessonId: 'distance-meter',
    number: 10,
    shortTitle: 'Distance meter',
    referenceTitle: 'Distance meter',
    simulation: 'distance',
    overviewBullets: [
      'A 10 µs pulse on TRIG fires a 40 kHz ultrasonic burst; ECHO stays HIGH for the echo round-trip time',
      'Dividing microseconds by 58 converts speed of sound (~343 m/s) round-trip time into centimeters',
      'An I2C OLED display (GPIO 21 SDA / GPIO 22 SCL) shows live distance in centimeters',
    ],
    exampleNotes: [
      'Use the Obstacle distance slider to move the 3D target block closer and read the live OLED display.',
    ],
    specifications: [
      { label: 'Ultrasonic Pins', value: 'GPIO 26 (TRIG out), GPIO 27 (ECHO in, 3.3 V safe)' },
      { label: 'Display', value: 'SSD1306 0.96" I2C OLED (SDA 21, SCL 22)' },
      { label: 'Formula', value: 'distance_cm = pulse_us / 58.0' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('oled-1', 'oled', 0.2, BB_Y, 0.35, 0),
      inst('sonar-1', 'ultrasonic', 2.8, BB_Y, -1.05, 0),
      inst('target-1', 'obstacle', 2.8, BB_Y, 1.35, 0, { variant: 'box' }),
    ],
    wires: [
      { id: 'w-trig', fromComponentId: 'esp32-1', fromPinId: '26', toComponentId: 'sonar-1', toPinId: 'trig', color: WIRE_COLORS.yellow, lift: 1.85 },
      { id: 'w-echo', fromComponentId: 'esp32-1', fromPinId: '27', toComponentId: 'sonar-1', toPinId: 'echo', color: WIRE_COLORS.green, lift: 1.65 },
      { id: 'w-svcc', fromComponentId: 'esp32-1', fromPinId: '3V3', toComponentId: 'sonar-1', toPinId: 'vcc', color: WIRE_COLORS.red, lift: 1.95 },
      { id: 'w-sgnd', fromComponentId: 'sonar-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'top_neg24', color: WIRE_COLORS.black, lift: 0.5 },
      { id: 'w-sda', fromComponentId: 'esp32-1', fromPinId: '21', toComponentId: 'oled-1', toPinId: 'sda', color: WIRE_COLORS.blue, lift: 1.45 },
      { id: 'w-scl', fromComponentId: 'esp32-1', fromPinId: '22', toComponentId: 'oled-1', toPinId: 'scl', color: WIRE_COLORS.white, lift: 1.3 },
    ],
    pinout: [
      { pin: 'GPIO 26', dotColor: WIRE_COLORS.yellow, connectsTo: 'HC-SR04 TRIG', whatItDoes: 'Emits 10 µs trigger pulse.', capability: 'digital-out', componentId: 'sonar-1' },
      { pin: 'GPIO 27', dotColor: WIRE_COLORS.green, connectsTo: 'HC-SR04 ECHO (3.3 V)', whatItDoes: 'Measures echo round-trip duration.', capability: 'digital-in', componentId: 'sonar-1' },
      { pin: 'GPIO 21 / 22', dotColor: WIRE_COLORS.blue, connectsTo: 'OLED SDA / SCL', whatItDoes: 'I2C bus displaying measured cm.', capability: 'i2c', componentId: 'oled-1' },
    ],
    callouts: [
      { id: 'c-sonar', position: { x: 2.8, y: 1.6, z: -1.05 }, title: 'HC-SR04 Ultrasonic', subtitle: '40 kHz time-of-flight sensor', color: WIRE_COLORS.blue, componentId: 'sonar-1' },
      { id: 'c-oled', position: { x: 0.2, y: 1.15, z: 0.35 }, title: 'I2C OLED Display', subtitle: 'Live distance readout in cm', color: WIRE_COLORS.green, componentId: 'oled-1' },
    ],
    schematic: {
      boardLabel: 'ESP32',
      branches: [
        { pin: 'GPIO 26 / 27', color: WIRE_COLORS.yellow, elements: [{ kind: 'sensor', label: 'HC-SR04', sublabel: 'TRIG / ECHO' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 21 / 22', color: WIRE_COLORS.blue, elements: [{ kind: 'ic', label: 'SSD1306 OLED', sublabel: 'I2C 0x3C' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['Use a 3.3 V ultrasonic variant (HC-SR04P) or a resistor divider on ECHO so 5 V never hits GPIO 27.'],
    },
    editableParams: [],
  },

  // 11. Drive a wheel
  {
    lessonId: 'motor-wheel',
    number: 11,
    shortTitle: 'Drive a wheel',
    referenceTitle: 'Drive a wheel',
    simulation: 'motor',
    overviewBullets: [
      'ESP32 GPIOs can only source ~12–20 mA; an H-bridge driver supplies the high current a DC motor requires',
      'GPIO 19 & GPIO 21 set rotation direction while GPIO 18 varies speed via 2 kHz LEDC PWM',
      'Adjust the Throttle slider to spin the 3D rubber wheel faster or bring it to a halt',
    ],
    exampleNotes: [
      'Notice the wheel RPM scales smoothly with PWM duty cycle from 0% to 100%.',
    ],
    specifications: [
      { label: 'PWM Speed', value: 'GPIO 18 (2 kHz 8-bit LEDC)' },
      { label: 'Direction Pins', value: 'GPIO 19 (IN1 = HIGH), GPIO 21 (IN2 = LOW)' },
      { label: 'Driver', value: 'H-Bridge (L298N / TB6612) with external motor supply' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('pot-1', 'potentiometer', -0.4, BB_Y, 0.8, 0),
      inst('hbridge-1', 'h-bridge', 1.4, BB_Y, -0.1, 0),
      inst('motor-1', 'dc-motor', 4.1, 0.0, 0.0, 0),
    ],
    wires: [
      { id: 'w-pwm', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'hbridge-1', toPinId: 'pwm', color: WIRE_COLORS.orange, lift: 1.5 },
      { id: 'w-in1', fromComponentId: 'esp32-1', fromPinId: '19', toComponentId: 'hbridge-1', toPinId: 'in1', color: WIRE_COLORS.yellow, lift: 1.7 },
      { id: 'w-in2', fromComponentId: 'esp32-1', fromPinId: '21', toComponentId: 'hbridge-1', toPinId: 'in2', color: WIRE_COLORS.blue, lift: 1.9 },
      { id: 'w-pot', fromComponentId: 'esp32-1', fromPinId: '34', toComponentId: 'pot-1', toPinId: 'wiper', color: WIRE_COLORS.green, lift: 1.4 },
      { id: 'w-m1', fromComponentId: 'hbridge-1', fromPinId: 'out1', toComponentId: 'motor-1', toPinId: 'pos', color: WIRE_COLORS.red, lift: 0.6 },
      { id: 'w-m2', fromComponentId: 'hbridge-1', fromPinId: 'out2', toComponentId: 'motor-1', toPinId: 'neg', color: WIRE_COLORS.black, lift: 0.6 },
    ],
    pinout: [
      { pin: 'GPIO 18', dotColor: WIRE_COLORS.orange, connectsTo: 'H-Bridge ENA (PWM)', whatItDoes: 'Controls motor speed (0–100% duty).', capability: 'pwm', componentId: 'hbridge-1' },
      { pin: 'GPIO 19 / 21', dotColor: WIRE_COLORS.yellow, connectsTo: 'H-Bridge IN1 / IN2', whatItDoes: 'Sets forward spin (HIGH / LOW).', capability: 'digital-out', componentId: 'hbridge-1' },
      { pin: 'GPIO 34', dotColor: WIRE_COLORS.green, connectsTo: 'Throttle potentiometer', whatItDoes: 'Reads analog throttle setting.', capability: 'adc1', componentId: 'pot-1' },
    ],
    callouts: [
      { id: 'c-hb', position: { x: 1.4, y: 1.45, z: -0.1 }, title: 'H-Bridge Driver', subtitle: 'Handles high motor current', color: WIRE_COLORS.red, componentId: 'hbridge-1' },
      { id: 'c-mot', position: { x: 4.1, y: 1.6, z: 0.0 }, title: 'DC Gearmotor', subtitle: 'Speed tracks PWM duty cycle', color: WIRE_COLORS.yellow, componentId: 'motor-1' },
    ],
    schematic: {
      boardLabel: 'ESP32',
      branches: [
        { pin: 'GPIO 18,19,21', color: WIRE_COLORS.orange, elements: [{ kind: 'ic', label: 'H-Bridge', sublabel: 'PWM + DIR' }, { kind: 'actuator', label: 'DC Motor', sublabel: '6V Supply' }] },
        { pin: 'GPIO 34', color: WIRE_COLORS.green, elements: [{ kind: 'sensor', label: 'Throttle Pot' }] },
      ],
      notes: ['Always join motor supply GND with ESP32 GND while keeping motor +V separate from 3V3.'],
    },
    editableParams: [],
  },

  // 12. Laser barrier gate
  {
    lessonId: 'beam-barrier',
    number: 12,
    shortTitle: 'Barrier gate',
    referenceTitle: 'Laser barrier gate',
    simulation: 'gate',
    overviewBullets: [
      'An eye-safe 940 nm IR break-beam sensor watches the lane; interrupting the beam pulls GPIO 23 LOW',
      'A 50 Hz PWM signal on GPIO 18 drives an SG90 micro servo to lift the striped barrier arm to 90°',
      'Click the IR barrier or toggle Beam blocked to send a vehicle through the gate',
    ],
    exampleNotes: [
      'Notice the red beam breaks when the vehicle enters and the boom lifts cleanly to 90°.',
    ],
    specifications: [
      { label: 'Break-Beam Input', value: 'GPIO 23 (INPUT_PULLUP, active LOW)' },
      { label: 'Servo Signal', value: 'GPIO 18 (50 Hz 14-bit LEDC PWM)' },
      { label: 'Barrier Angles', value: '0° (lowered) / 90° (raised)' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('servo-gate', 'servo', 0.8, BB_Y, 0.25, 0, { mode: 'gate' }),
      inst('ir-1', 'ir-sensor', 3.4, BB_Y, 0.0, 0),
    ],
    wires: [
      { id: 'w-srv', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'servo-gate', toPinId: 'sig', color: WIRE_COLORS.orange, lift: 1.55 },
      { id: 'w-srv-v', fromComponentId: 'esp32-1', fromPinId: 'VIN', toComponentId: 'servo-gate', toPinId: 'vcc', color: WIRE_COLORS.red, lift: 1.75 },
      { id: 'w-ir', fromComponentId: 'esp32-1', fromPinId: '23', toComponentId: 'ir-1', toPinId: 'out', color: WIRE_COLORS.green, lift: 1.9 },
      { id: 'w-ir-g', fromComponentId: 'ir-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'bot_neg25', color: WIRE_COLORS.black, lift: 0.45 },
      { id: 'w-gnd', fromComponentId: 'servo-gate', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'bot_neg12', color: WIRE_COLORS.black, lift: 0.45 },
    ],
    pinout: [
      { pin: 'GPIO 23', dotColor: WIRE_COLORS.green, connectsTo: 'IR Receiver OUT', whatItDoes: 'Reads LOW when a vehicle blocks the beam.', capability: 'input-pullup', componentId: 'ir-1' },
      { pin: 'GPIO 18', dotColor: WIRE_COLORS.orange, connectsTo: 'SG90 Servo Signal', whatItDoes: 'Drives barrier boom between 0° and 90°.', capability: 'pwm', componentId: 'servo-gate' },
      { pin: 'VIN / GND', dotColor: WIRE_COLORS.red, connectsTo: 'Servo 5 V & Ground', whatItDoes: 'Powers servo motor (use external 5 V for multiple servos).', capability: 'power', componentId: 'esp32-1' },
    ],
    callouts: [
      { id: 'c-boom', position: { x: 1.5, y: 1.65, z: 0.25 }, title: 'Servo Barrier Boom', subtitle: 'Rotates 0° → 90° on GPIO 18', color: WIRE_COLORS.orange, componentId: 'servo-gate' },
      { id: 'c-ir', position: { x: 3.4, y: 1.4, z: 0.0 }, title: 'IR Break-Beam', subtitle: 'Click to block / clear beam', color: WIRE_COLORS.red, componentId: 'ir-1' },
    ],
    schematic: {
      boardLabel: 'ESP32',
      branches: [
        { pin: 'GPIO 23', color: WIRE_COLORS.green, elements: [{ kind: 'sensor', label: 'IR Receiver', sublabel: 'Active LOW' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 18', color: WIRE_COLORS.orange, elements: [{ kind: 'actuator', label: 'SG90 Servo', sublabel: '50 Hz PWM' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['Use eye-safe IR LED break-beam modules rather than visible lasers in classroom setups.'],
    },
    editableParams: [],
  },

  // 13. Talk over Bluetooth
  {
    lessonId: 'bluetooth-switch',
    number: 13,
    shortTitle: 'Talk over Bluetooth',
    referenceTitle: 'Talk over Bluetooth',
    simulation: 'bluetooth',
    requiresBluetoothClassic: true,
    overviewBullets: [
      'Classic ESP32 supports Bluetooth Serial Port Profile (SPP) for cable-free UART commands',
      'Sending ASCII "1" turns GPIO 18 HIGH and "0" turns it LOW — zero Wi-Fi router needed',
      'Note: ESP32-C3 and ESP32-S3 only have BLE 5.0 and do not support Bluetooth Classic SPP',
    ],
    exampleNotes: [
      'Click the 3D Bluetooth terminal phone or use the Remote LED toggle to transmit "1" / "0".',
    ],
    specifications: [
      { label: 'Protocol', value: 'Bluetooth 4.2 Classic SPP (Classic ESP32 only)' },
      { label: 'Device Name', value: 'ESP32-Lab' },
      { label: 'Output', value: 'GPIO 18 → 330 Ω → Blue/Amber LED' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('res-1', 'resistor', 0.8, BB_Y, 0.75, Math.PI / 2, { ohms: 330 }),
      inst('led-1', 'led', 0.8, BB_Y, -0.35, 0, { color: '#38bdf8', ledIndex: 0 }),
      inst('phone-1', 'phone', 3.5, BB_Y, 0.1, -0.25, { mode: 'bluetooth' }),
    ],
    wires: [
      { id: 'w-g18', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'res-1', toPinId: 'a', color: WIRE_COLORS.blue, lift: 1.5 },
      { id: 'w-r-l', fromComponentId: 'res-1', fromPinId: 'b', toComponentId: 'led-1', toPinId: 'anode', color: WIRE_COLORS.blue, lift: 0.4 },
      { id: 'w-l-g', fromComponentId: 'led-1', fromPinId: 'cathode', toComponentId: 'bb-1', toPinId: 'top_neg12', color: WIRE_COLORS.black, lift: 0.45 },
      { id: 'w-gnd', fromComponentId: 'esp32-1', fromPinId: 'GND_L', toComponentId: 'bb-1', toPinId: 'top_neg4', color: WIRE_COLORS.black, lift: 1.2 },
    ],
    pinout: [
      { pin: 'GPIO 18', dotColor: WIRE_COLORS.blue, connectsTo: '330 Ω → LED (+)', whatItDoes: 'Switches HIGH on "1", LOW on "0".', capability: 'digital-out', componentId: 'led-1' },
      { pin: 'GND', dotColor: WIRE_COLORS.black, connectsTo: 'LED cathode (−)', whatItDoes: 'Ground return.', capability: 'ground', componentId: 'bb-1' },
    ],
    callouts: [
      { id: 'c-bt', position: { x: -3.2, y: 1.2, z: 0.4 }, title: 'Bluetooth SPP', subtitle: 'Classic ESP32 only (no C3/S3)', color: WIRE_COLORS.blue, componentId: 'esp32-1' },
      { id: 'c-phone', position: { x: 3.5, y: 1.1, z: 0.1 }, title: 'SPP Terminal', subtitle: 'Click to send "1" / "0"', color: WIRE_COLORS.purple, componentId: 'phone-1' },
    ],
    schematic: {
      boardLabel: 'ESP32 (BT Classic)',
      branches: [
        { pin: 'BT SPP', color: WIRE_COLORS.blue, elements: [{ kind: 'ic', label: 'BluetoothSerial', sublabel: 'RX "1" / "0"' }] },
        { pin: 'GPIO 18', color: WIRE_COLORS.blue, elements: [{ kind: 'resistor', label: '330 Ω' }, { kind: 'led', label: 'LED', color: '#38bdf8' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['Switch board variant in Settings to ESP32-C3 to see how the validator flags BT Classic incompatibility.'],
    },
    editableParams: [],
  },

  // 14. Board to board
  {
    lessonId: 'espnow-pair',
    number: 14,
    shortTitle: 'Board to board',
    referenceTitle: 'Board to board',
    simulation: 'espnow',
    requiresWifi: true,
    overviewBullets: [
      'ESP-NOW lets two ESP32 boards exchange low-latency packets (up to 250 bytes) directly peer-to-peer',
      'No Wi-Fi router, credentials, or external GPIO wiring required',
      'Toggle Send packet to watch a simulated radio packet arc from Board A to Board B',
    ],
    exampleNotes: [
      'Simulated radio arc illustrates peer-to-peer broadcast framing; real hardware uses MAC-layer 2.4 GHz frames.',
    ],
    specifications: [
      { label: 'Protocol', value: 'Espressif ESP-NOW (2.4 GHz peer-to-peer)' },
      { label: 'Max Payload', value: '250 bytes per frame (~1 ms latency)' },
      { label: 'Hardware', value: '2 × ESP32 DevKit boards' },
    ],
    components: [
      inst('esp32-1', 'esp32', -3.6, 0, 0.2, 0.15, { role: 'sender' }),
      inst('esp32-2', 'esp32', 3.6, 0, -0.2, -0.15, { role: 'receiver' }),
    ],
    wires: [],
    pinout: [
      { pin: 'GPIO 2', dotColor: WIRE_COLORS.blue, connectsTo: 'Onboard LED (Sender/Receiver)', whatItDoes: 'Flashes on packet transmission & acknowledgment.', capability: 'digital-out', componentId: 'esp32-1' },
      { pin: '2.4 GHz RF', dotColor: WIRE_COLORS.orange, connectsTo: 'Peer ESP32 Board B', whatItDoes: 'Direct MAC-layer ESP-NOW packet link.', componentId: 'esp32-2' },
    ],
    callouts: [
      { id: 'c-ba', position: { x: -3.6, y: 1.15, z: 0.2 }, title: 'Board A · Sender', subtitle: 'esp_now_send() broadcast', color: WIRE_COLORS.orange, componentId: 'esp32-1' },
      { id: 'c-bb', position: { x: 3.6, y: 1.15, z: -0.2 }, title: 'Board B · Receiver', subtitle: 'Triggers recv callback + LED', color: WIRE_COLORS.blue, componentId: 'esp32-2' },
    ],
    schematic: {
      boardLabel: 'Board A (ESP32)',
      branches: [
        { pin: 'ESP-NOW', color: WIRE_COLORS.orange, elements: [{ kind: 'ic', label: '2.4 GHz Peer Link', sublabel: 'No Router' }, { kind: 'ic', label: 'Board B (ESP32)', sublabel: 'onRecv() ACK' }] },
      ],
      notes: ['No GPIO wires needed. Add peer MAC encryption before sending sensitive data on real hardware.'],
    },
    editableParams: [],
  },

  // 15. Smart parking bay
  {
    lessonId: 'parking-bay',
    number: 15,
    shortTitle: 'Smart parking bay',
    referenceTitle: 'Smart parking bay',
    simulation: 'parking',
    overviewBullets: [
      'HC-SR04 measures the distance to a vehicle entering the marked parking stall',
      'When distance drops below 30 cm, GPIO 18 turns RED (occupied); otherwise GPIO 19 stays GREEN (clear)',
      'Move the Car distance slider to drive the 3D car into and out of the bay',
    ],
    exampleNotes: [
      'The 30 cm threshold matches the Arduino sketch directly: cm < 30 → Red, cm >= 30 → Green.',
    ],
    specifications: [
      { label: 'Sensor', value: 'HC-SR04 (TRIG GPIO 26, ECHO GPIO 27)' },
      { label: 'Indicators', value: 'GPIO 18 (Red Occupied), GPIO 19 (Green Clear)' },
      { label: 'Threshold', value: '30 cm bay occupancy cutoff' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('res-r', 'resistor', -0.4, BB_Y, 0.9, Math.PI / 2, { ohms: 330 }),
      inst('res-g', 'resistor', 0.35, BB_Y, 0.9, Math.PI / 2, { ohms: 330 }),
      inst('led-occ', 'led', -0.4, BB_Y, -0.15, 0, { color: '#ef4444', ledIndex: 0 }),
      inst('led-clr', 'led', 0.35, BB_Y, -0.15, 0, { color: '#22c55e', ledIndex: 1 }),
      inst('sonar-1', 'ultrasonic', 3.0, BB_Y, -1.15, 0),
      inst('car-1', 'obstacle', 3.0, 0, 3.65, 0, { variant: 'car' }),
    ],
    wires: [
      { id: 'w-trig', fromComponentId: 'esp32-1', fromPinId: '26', toComponentId: 'sonar-1', toPinId: 'trig', color: WIRE_COLORS.yellow, lift: 1.95 },
      { id: 'w-echo', fromComponentId: 'esp32-1', fromPinId: '27', toComponentId: 'sonar-1', toPinId: 'echo', color: WIRE_COLORS.green, lift: 1.75 },
      { id: 'w-red', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'res-r', toPinId: 'a', color: WIRE_COLORS.red, lift: 1.45 },
      { id: 'w-grn', fromComponentId: 'esp32-1', fromPinId: '19', toComponentId: 'res-g', toPinId: 'a', color: WIRE_COLORS.green, lift: 1.6 },
      { id: 'w-rr', fromComponentId: 'res-r', fromPinId: 'b', toComponentId: 'led-occ', toPinId: 'anode', color: WIRE_COLORS.red, lift: 0.4 },
      { id: 'w-rg', fromComponentId: 'res-g', fromPinId: 'b', toComponentId: 'led-clr', toPinId: 'anode', color: WIRE_COLORS.green, lift: 0.4 },
    ],
    pinout: [
      { pin: 'GPIO 26 / 27', dotColor: WIRE_COLORS.yellow, connectsTo: 'HC-SR04 TRIG / ECHO', whatItDoes: 'Measures distance from wall to car bumper.', capability: 'digital-out', componentId: 'sonar-1' },
      { pin: 'GPIO 18', dotColor: WIRE_COLORS.red, connectsTo: '330 Ω → Red LED', whatItDoes: 'HIGH when bay occupied (< 30 cm).', capability: 'digital-out', componentId: 'led-occ' },
      { pin: 'GPIO 19', dotColor: WIRE_COLORS.green, connectsTo: '330 Ω → Green LED', whatItDoes: 'HIGH when bay clear (>= 30 cm).', capability: 'digital-out', componentId: 'led-clr' },
    ],
    callouts: [
      { id: 'c-car', position: { x: 3.0, y: 1.0, z: 3.65 }, title: 'Smart Parking Bay', subtitle: '< 30 cm switches Red / Green', color: WIRE_COLORS.blue, componentId: 'car-1' },
      { id: 'c-st', position: { x: 0.0, y: 1.45, z: -0.15 }, title: 'Occupancy LEDs', subtitle: 'Red = Occupied · Green = Clear', color: WIRE_COLORS.red, componentId: 'led-occ' },
    ],
    schematic: {
      boardLabel: 'ESP32',
      branches: [
        { pin: 'GPIO 26 / 27', color: WIRE_COLORS.yellow, elements: [{ kind: 'sensor', label: 'HC-SR04', sublabel: '< 30 cm?' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 18', color: WIRE_COLORS.red, elements: [{ kind: 'resistor', label: '330 Ω' }, { kind: 'led', label: 'Red (Busy)', color: '#ef4444' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 19', color: WIRE_COLORS.green, elements: [{ kind: 'resistor', label: '330 Ω' }, { kind: 'led', label: 'Green (Free)', color: '#22c55e' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['Checks cm > 0 before illuminating LEDs so an echo timeout does not show a false occupancy.'],
    },
    editableParams: [],
  },

  // 16. Automatic water pump
  {
    lessonId: 'automatic-pump',
    number: 16,
    shortTitle: 'Water pump',
    referenceTitle: 'Automatic water pump',
    simulation: 'pump',
    overviewBullets: [
      'A capacitive soil moisture probe outputs an analog voltage read by ADC1 on GPIO 34',
      'GPIO 18 drives a logic-level MOSFET/relay module with flyback protection to switch the water pump safely',
      'Lower Soil moisture below 35% to start the pump and watch animated water droplets hydrate the plant',
    ],
    exampleNotes: [
      'Hysteresis thresholds (dry vs wet) prevent rapid pump chattering around the moisture boundary.',
    ],
    specifications: [
      { label: 'Moisture Sensor', value: 'GPIO 34 (3.3 V capacitive ADC1)' },
      { label: 'Pump Driver', value: 'GPIO 18 → Logic MOSFET / Relay + Flyback Diode' },
      { label: 'Trigger Point', value: 'Starts below 35% moisture' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('relay-1', 'relay', 0.1, BB_Y, 0.55, 0),
      inst('pump-1', 'water-pump', 1.8, BB_Y, 0.65, 0),
      inst('plant-1', 'plant-pot', 3.6, BB_Y, -0.35, 0),
    ],
    wires: [
      { id: 'w-probe', fromComponentId: 'esp32-1', fromPinId: '34', toComponentId: 'plant-1', toPinId: 'aout', color: WIRE_COLORS.orange, lift: 2.0 },
      { id: 'w-rel', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'relay-1', toPinId: 'sig', color: WIRE_COLORS.blue, lift: 1.5 },
      { id: 'w-rel-p', fromComponentId: 'relay-1', fromPinId: 'out', toComponentId: 'pump-1', toPinId: 'pos', color: WIRE_COLORS.red, lift: 0.6 },
      { id: 'w-pgnd', fromComponentId: 'pump-1', fromPinId: 'neg', toComponentId: 'bb-1', toPinId: 'top_neg18', color: WIRE_COLORS.black, lift: 0.5 },
      { id: 'w-rgnd', fromComponentId: 'relay-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'bot_neg10', color: WIRE_COLORS.black, lift: 0.45 },
    ],
    pinout: [
      { pin: 'GPIO 34', dotColor: WIRE_COLORS.orange, connectsTo: 'Soil probe AOUT', whatItDoes: 'Reads soil dryness (higher ADC = drier).', capability: 'adc1', componentId: 'plant-1' },
      { pin: 'GPIO 18', dotColor: WIRE_COLORS.blue, connectsTo: 'MOSFET / Relay IN', whatItDoes: 'Energizes pump when soil moisture < 35%.', capability: 'digital-out', componentId: 'relay-1' },
      { pin: 'GND', dotColor: WIRE_COLORS.black, connectsTo: 'Shared driver & sensor GND', whatItDoes: 'Common ground with external pump supply.', capability: 'ground', componentId: 'bb-1' },
    ],
    callouts: [
      { id: 'c-plant', position: { x: 3.6, y: 2.35, z: -0.35 }, title: 'Moisture Probe & Plant', subtitle: 'Soil color darkens as moisture rises', color: WIRE_COLORS.green, componentId: 'plant-1' },
      { id: 'c-pump', position: { x: 1.8, y: 1.45, z: 0.65 }, title: 'Water Pump + Relay', subtitle: 'Driven safely via MOSFET gate', color: WIRE_COLORS.blue, componentId: 'pump-1' },
    ],
    schematic: {
      boardLabel: 'ESP32',
      branches: [
        { pin: 'GPIO 34', color: WIRE_COLORS.orange, elements: [{ kind: 'sensor', label: 'Moisture Probe', sublabel: '3.3 V ADC' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 18', color: WIRE_COLORS.blue, elements: [{ kind: 'ic', label: 'MOSFET Driver', sublabel: '+ Flyback' }, { kind: 'actuator', label: 'DC Water Pump' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['Never power a water pump directly from an ESP32 pin — inductive kickback can damage the chip.'],
    },
    editableParams: [
      { key: 'dryThreshold', label: 'Low water cutoff', tokenPattern: '25', defaultValue: 25, min: 10, max: 60, step: 5, unit: '%' },
    ],
  },

  // 17. Keypad door lock
  {
    lessonId: 'keypad-lock',
    number: 17,
    shortTitle: 'Keypad lock',
    referenceTitle: 'Keypad door lock',
    simulation: 'keypad',
    overviewBullets: [
      'A 4×3 matrix keypad connects 12 keys using only 7 GPIOs (4 open-drain rows + 3 INPUT_PULLUP columns)',
      'Entering the PIN sequence 1-2-3-4 triggers GPIO 25 to rotate the lock servo 90° and slide the deadbolt open',
      'Watch the 16×2 LCD display update live as you press keys on the bench keypad or 3D keys',
    ],
    exampleNotes: [
      'Press Run, then tap 1 · 2 · 3 · 4 to retract the servo lock bolt. Tap Clear to re-lock.',
    ],
    specifications: [
      { label: 'Rows R1–R4', value: 'GPIO 13, 14, 18, 19 (OUTPUT_OPEN_DRAIN)' },
      { label: 'Cols C1–C3', value: 'GPIO 21, 22, 23 (INPUT_PULLUP)' },
      { label: 'Lock Actuator', value: 'GPIO 25 → SG90 Lock Servo (0° locked / 90° open)' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('lcd-1', 'lcd', 0.2, BB_Y, -0.75, 0),
      inst('keypad-1', 'keypad', 2.4, BB_Y, 0.25, 0),
      inst('servo-lock', 'servo', 4.5, BB_Y, -0.25, 0, { mode: 'lock' }),
    ],
    wires: [
      { id: 'w-r1', fromComponentId: 'esp32-1', fromPinId: '13', toComponentId: 'keypad-1', toPinId: 'r1', color: WIRE_COLORS.orange, lift: 1.55 },
      { id: 'w-r2', fromComponentId: 'esp32-1', fromPinId: '14', toComponentId: 'keypad-1', toPinId: 'r2', color: WIRE_COLORS.yellow, lift: 1.7 },
      { id: 'w-c1', fromComponentId: 'esp32-1', fromPinId: '21', toComponentId: 'keypad-1', toPinId: 'c1', color: WIRE_COLORS.green, lift: 1.85 },
      { id: 'w-srv', fromComponentId: 'esp32-1', fromPinId: '25', toComponentId: 'servo-lock', toPinId: 'sig', color: WIRE_COLORS.blue, lift: 2.1 },
      { id: 'w-lcd', fromComponentId: 'esp32-1', fromPinId: '22', toComponentId: 'lcd-1', toPinId: 'scl', color: WIRE_COLORS.white, lift: 1.4 },
    ],
    pinout: [
      { pin: 'GPIO 13 / 14 / 18 / 19', dotColor: WIRE_COLORS.orange, connectsTo: 'Keypad Rows R1–R4', whatItDoes: 'Driven LOW one row at a time during matrix scan.', capability: 'digital-out', componentId: 'keypad-1' },
      { pin: 'GPIO 21 / 22 / 23', dotColor: WIRE_COLORS.green, connectsTo: 'Keypad Cols C1–C3', whatItDoes: 'INPUT_PULLUP detects which column was pressed.', capability: 'input-pullup', componentId: 'keypad-1' },
      { pin: 'GPIO 25', dotColor: WIRE_COLORS.blue, connectsTo: 'Lock Servo Signal', whatItDoes: 'Rotates 90° to unlock when code 1234 matches.', capability: 'pwm', componentId: 'servo-lock' },
    ],
    callouts: [
      { id: 'c-kp', position: { x: 2.4, y: 1.05, z: 0.25 }, title: '4×3 Matrix Keypad', subtitle: 'Enter 1-2-3-4 to unlock', color: WIRE_COLORS.orange, componentId: 'keypad-1' },
      { id: 'c-lcd', position: { x: 0.2, y: 1.15, z: -0.75 }, title: '16×2 LCD Display', subtitle: 'Shows PIN status & UNLOCKED', color: WIRE_COLORS.green, componentId: 'lcd-1' },
      { id: 'c-bolt', position: { x: 4.5, y: 1.45, z: -0.25 }, title: 'Deadbolt Servo', subtitle: 'GPIO 25 retracts latch', color: WIRE_COLORS.blue, componentId: 'servo-lock' },
    ],
    schematic: {
      boardLabel: 'ESP32',
      branches: [
        { pin: 'GPIO 13,14,18,19', color: WIRE_COLORS.orange, elements: [{ kind: 'sensor', label: '4×3 Keypad', sublabel: 'Cols 21,22,23' }] },
        { pin: 'GPIO 25', color: WIRE_COLORS.blue, elements: [{ kind: 'actuator', label: 'Lock Servo', sublabel: 'PIN == 1234' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['Open-drain row scanning prevents electrical shorts if two keys in different rows are pressed simultaneously.'],
    },
    editableParams: [],
  },

  // 18. Sun-tracking solar panel
  {
    lessonId: 'solar-tracker',
    number: 18,
    shortTitle: 'Solar tracker',
    referenceTitle: 'Sun-tracking solar panel',
    simulation: 'solar',
    overviewBullets: [
      'Two photoresistors on GPIO 34 and GPIO 35 compare east vs. west light intensity',
      'A proportional dead-zone control loop turns the GPIO 18 servo toward the brighter sensor',
      'Sweep the Sun position slider to move the glowing sun across the sky and watch the solar panel track it',
    ],
    exampleNotes: [
      'A ±150 ADC dead-zone keeps the servo calm when both LDRs receive balanced sunlight.',
    ],
    specifications: [
      { label: 'Dual Sensors', value: 'GPIO 34 (Left LDR) & GPIO 35 (Right LDR, ADC1)' },
      { label: 'Tracker Servo', value: 'GPIO 18 (50 Hz PWM, 10°–170°)' },
      { label: 'Control Law', value: 'Differential dead-zone feedback loop' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('ldr-l', 'ldr', 0.2, BB_Y, -0.55, 0),
      inst('ldr-r', 'ldr', 0.2, BB_Y, 0.75, 0),
      inst('solar-1', 'solar-panel', 2.9, BB_Y, 0.1, 0),
    ],
    wires: [
      { id: 'w-l1', fromComponentId: 'esp32-1', fromPinId: '34', toComponentId: 'ldr-l', toPinId: 'a', color: WIRE_COLORS.orange, lift: 1.55 },
      { id: 'w-l2', fromComponentId: 'esp32-1', fromPinId: '35', toComponentId: 'ldr-r', toPinId: 'a', color: WIRE_COLORS.yellow, lift: 1.75 },
      { id: 'w-srv', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'solar-1', toPinId: 'sig', color: WIRE_COLORS.blue, lift: 1.9 },
      { id: 'w-sgnd', fromComponentId: 'solar-1', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'bot_neg22', color: WIRE_COLORS.black, lift: 0.45 },
    ],
    pinout: [
      { pin: 'GPIO 34 / 35', dotColor: WIRE_COLORS.orange, connectsTo: 'Left & Right LDR Dividers', whatItDoes: 'Compares light balance across both sides.', capability: 'adc1', componentId: 'ldr-l' },
      { pin: 'GPIO 18', dotColor: WIRE_COLORS.blue, connectsTo: 'Solar Tracker Servo', whatItDoes: 'Tilts panel from 10° to 170° toward peak light.', capability: 'pwm', componentId: 'solar-1' },
    ],
    callouts: [
      { id: 'c-sol', position: { x: 2.9, y: 2.35, z: 0.1 }, title: 'Solar Array + Servo', subtitle: 'Tilts dynamically toward the sun', color: WIRE_COLORS.blue, componentId: 'solar-1' },
      { id: 'c-ldrs', position: { x: 0.2, y: 1.25, z: 0.1 }, title: 'Dual LDR Sensors', subtitle: 'GPIO 34 vs GPIO 35 difference', color: WIRE_COLORS.yellow, componentId: 'ldr-l' },
    ],
    schematic: {
      boardLabel: 'ESP32',
      branches: [
        { pin: 'GPIO 34', color: WIRE_COLORS.orange, elements: [{ kind: 'sensor', label: 'Left LDR' }, { kind: 'resistor', label: '10 kΩ' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 35', color: WIRE_COLORS.yellow, elements: [{ kind: 'sensor', label: 'Right LDR' }, { kind: 'resistor', label: '10 kΩ' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 18', color: WIRE_COLORS.blue, elements: [{ kind: 'actuator', label: 'Tracker Servo', sublabel: '10°–170°' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['Both GPIO 34 and GPIO 35 are input-only ADC1 pins — ideal for dual analog sensor comparisons.'],
    },
    editableParams: [],
  },

  // 19. Ultrasonic radar
  {
    lessonId: 'ultrasonic-radar',
    number: 19,
    shortTitle: 'Radar',
    referenceTitle: 'Ultrasonic radar',
    simulation: 'radar',
    overviewBullets: [
      'Mounting an HC-SR04 atop a sweeping SG90 servo turns a 1D rangefinder into a 140° polar scanner',
      'At each angle step, the ESP32 streams "angle,distance" CSV pairs over Serial for radar plotting',
      'Move Target angle while running to watch the sweeping 3D radar beam lock onto the target blip',
    ],
    exampleNotes: [
      'Watch the Serial Monitor stream live angle,distance telemetry as the ultrasonic head sweeps.',
    ],
    specifications: [
      { label: 'Sweep Servo', value: 'GPIO 18 (20° to 160° continuous sweep)' },
      { label: 'Ultrasonic', value: 'GPIO 26 (TRIG) / GPIO 27 (ECHO)' },
      { label: 'Telemetry', value: 'CSV angle,cm over 115200 baud Serial' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('servo-radar', 'servo', 2.4, BB_Y, -0.5, 0, { mode: 'radar' }),
      inst('sonar-radar', 'ultrasonic', 2.4, BB_Y + 0.95, -0.5, 0, { mountedOnRadar: true }),
    ],
    wires: [
      { id: 'w-srv', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'servo-radar', toPinId: 'sig', color: WIRE_COLORS.orange, lift: 1.65 },
      { id: 'w-trig', fromComponentId: 'esp32-1', fromPinId: '26', toComponentId: 'sonar-radar', toPinId: 'trig', color: WIRE_COLORS.yellow, lift: 2.15 },
      { id: 'w-echo', fromComponentId: 'esp32-1', fromPinId: '27', toComponentId: 'sonar-radar', toPinId: 'echo', color: WIRE_COLORS.green, lift: 2.35 },
      { id: 'w-gnd', fromComponentId: 'servo-radar', fromPinId: 'gnd', toComponentId: 'bb-1', toPinId: 'top_neg18', color: WIRE_COLORS.black, lift: 0.45 },
    ],
    pinout: [
      { pin: 'GPIO 18', dotColor: WIRE_COLORS.orange, connectsTo: 'Radar Sweep Servo', whatItDoes: 'Sweeps sensor back and forth 20°–160°.', capability: 'pwm', componentId: 'servo-radar' },
      { pin: 'GPIO 26 / 27', dotColor: WIRE_COLORS.yellow, connectsTo: 'HC-SR04 TRIG / ECHO', whatItDoes: 'Measures echo distance at each sweep angle.', capability: 'digital-out', componentId: 'sonar-radar' },
    ],
    callouts: [
      { id: 'c-rad', position: { x: 2.4, y: 2.35, z: -0.5 }, title: 'Sweeping Radar Head', subtitle: 'Servo + HC-SR04 polar scanner', color: WIRE_COLORS.green, componentId: 'sonar-radar' },
    ],
    schematic: {
      boardLabel: 'ESP32',
      branches: [
        { pin: 'GPIO 18', color: WIRE_COLORS.orange, elements: [{ kind: 'actuator', label: 'Sweep Servo', sublabel: '20°–160°' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 26 / 27', color: WIRE_COLORS.yellow, elements: [{ kind: 'sensor', label: 'HC-SR04', sublabel: 'Polar Echo' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['Pair each ultrasonic ping with its servo angle to map obstacles in 2D polar coordinates.'],
    },
    editableParams: [
      { key: 'sweepDelay', label: 'Step delay', tokenPattern: '12', defaultValue: 12, min: 5, max: 40, step: 1, unit: 'ms' },
    ],
  },

  // 20. Pick and place
  {
    lessonId: 'pick-and-place',
    number: 20,
    shortTitle: 'Pick and place',
    referenceTitle: 'Pick and place',
    simulation: 'robot',
    overviewBullets: [
      'Two coordinated servos — Base (GPIO 18) and Gripper (GPIO 19) — execute an automated pick-and-place routine',
      'Timed state transitions open the jaws, sweep to the pickup cube, grip securely, swing to the tray, and release',
      'Pause to manually jog the arm angle with the slider, or Run to watch the full robotic sequence',
    ],
    exampleNotes: [
      'Multi-servo robotics require a dedicated external 5 V power supply capable of 1–2 A peak stall current.',
    ],
    specifications: [
      { label: 'Base Axis', value: 'GPIO 18 (50 Hz PWM, 40° pickup → 125° drop)' },
      { label: 'Gripper Axis', value: 'GPIO 19 (50 Hz PWM, 70° open / 35° grip)' },
      { label: 'Power', value: 'External 5 V servo supply with shared GND' },
    ],
    components: [
      BASE_ESP32(),
      BASE_BREADBOARD(),
      inst('robot-1', 'robot-arm', 2.4, BB_Y, 0.0, 0),
    ],
    wires: [
      { id: 'w-base', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'robot-1', toPinId: 'base', color: WIRE_COLORS.orange, lift: 1.65 },
      { id: 'w-grip', fromComponentId: 'esp32-1', fromPinId: '19', toComponentId: 'robot-1', toPinId: 'grip', color: WIRE_COLORS.yellow, lift: 1.85 },
      { id: 'w-gnd', fromComponentId: 'esp32-1', fromPinId: 'GND_L', toComponentId: 'bb-1', toPinId: 'bot_neg6', color: WIRE_COLORS.black, lift: 1.25 },
    ],
    pinout: [
      { pin: 'GPIO 18', dotColor: WIRE_COLORS.orange, connectsTo: 'Base Yaw Servo', whatItDoes: 'Rotates arm between Pick (40°) and Place (125°).', capability: 'pwm', componentId: 'robot-1' },
      { pin: 'GPIO 19', dotColor: WIRE_COLORS.yellow, connectsTo: 'Gripper Servo', whatItDoes: 'Opens (70°) and closes (35°) gripper jaws.', capability: 'pwm', componentId: 'robot-1' },
      { pin: 'GND', dotColor: WIRE_COLORS.black, connectsTo: 'External 5 V Servo Supply GND', whatItDoes: 'Shared PWM signal reference.', capability: 'ground', componentId: 'bb-1' },
    ],
    callouts: [
      { id: 'c-arm', position: { x: 2.4, y: 2.55, z: 0.0 }, title: '2-DOF Robot Arm', subtitle: 'Coordinated Base + Gripper servos', color: WIRE_COLORS.orange, componentId: 'robot-1' },
    ],
    schematic: {
      boardLabel: 'ESP32',
      branches: [
        { pin: 'GPIO 18', color: WIRE_COLORS.orange, elements: [{ kind: 'actuator', label: 'Base Servo', sublabel: '40° ↔ 125°' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 19', color: WIRE_COLORS.yellow, elements: [{ kind: 'actuator', label: 'Gripper Servo', sublabel: '35° ↔ 70°' }, { kind: 'gnd', label: 'GND' }] },
      ],
      notes: ['Verify mechanical travel limits before attaching servo horns to avoid stalling the gears.'],
    },
    editableParams: [],
  },
  // 21. SmartGrip — Smart Hand Grip Trainer
  {
    lessonId: 'smartgrip',
    number: 21,
    shortTitle: 'SmartGrip Trainer',
    referenceTitle: 'SmartGrip — Smart Hand Grip Trainer',
    simulation: 'smartgrip',
    targetBoard: 'esp32-c3',
    overviewBullets: [
      'ESP32-C3 Super Mini reads three round FSR voltage dividers (3.3V → FSR → ADC → 10 kΩ → GND) on GPIO 0, 1, and 3',
      'Common-Anode RGB LED on GPIO 4, 5, 6 (220 Ω per channel, active-LOW PWM) provides Blue/Green/Red grip zone feedback with hysteresis',
      'Low-side AO3400 N-MOSFET (GPIO 7 → 100 Ω → Gate, 100 kΩ → GND) + 1N5819 flyback diode safely drives the 3V coin vibration motor',
      'Regulated battery architecture: 18650 → Protected TP4056 USB-C → ON/OFF Slide Switch → 3.3V Buck-Boost → Common 3.3V & GND',
    ],
    exampleNotes: [
      'Explore all 4 3D views (Assembled, Exploded, Complete Wiring, Interactive) and work through the 10 step-by-step guided sections.',
      'Press the 3D EVA finger pads or adjust FSR1–FSR3 controls, calibrate zero baseline via GPIO 10, and watch live Serial Monitor telemetry.',
    ],
    specifications: [
      { label: 'MCU', value: 'ESP32-C3 Super Mini (16-pin RISC-V, 160 MHz, 3.3 V)' },
      { label: 'Sensors', value: '3× Round FSR402-class sensors + 3× 10 kΩ voltage dividers' },
      { label: 'Feedback', value: '4-pin Common-Anode RGB LED (3× 220 Ω) + 3V Coin Vibration Motor' },
      { label: 'Motor Driver', value: 'AO3400 N-MOSFET + 100 Ω Gate + 100 kΩ Pull-down + 1N5819 Schottky' },
      { label: 'Calibration', value: '4-pin Tactile Switch on GPIO 10 (INPUT_PULLUP, 50 ms debounce)' },
      { label: 'Power Circuit', value: '18650 (3.7 V) → Protected TP4056 → Slide Switch → 3.3 V Buck-Boost' },
    ],
    components: [
      inst('esp32-c3', 'esp32-c3-super-mini', 0, 0.25, 0, 0),
      inst('fsr-1', 'fsr-sensor', -4.2, 0.08, -1.6, 0),
      inst('fsr-2', 'fsr-sensor', -4.2, 0.08, 0.2, 0),
      inst('fsr-3', 'fsr-sensor', -4.2, 0.08, 2.0, 0),
      inst('res-10k-1', 'resistor', -2.3, 0.14, -1.6, 0, { ohms: 10000 }),
      inst('res-10k-2', 'resistor', -2.3, 0.14, 0.2, 0, { ohms: 10000 }),
      inst('res-10k-3', 'resistor', -2.3, 0.14, 2.0, 0, { ohms: 10000 }),
      inst('rgb-led', 'rgb-led-ca', 2.8, 0.12, -2.4, 0),
      inst('res-220-r', 'resistor', 1.6, 0.14, -1.4, 0, { ohms: 220 }),
      inst('res-220-g', 'resistor', 1.6, 0.14, -2.0, 0, { ohms: 220 }),
      inst('res-220-b', 'resistor', 1.6, 0.14, -2.6, 0, { ohms: 220 }),
      inst('res-100', 'resistor', 1.7, 0.14, 0.4, 0, { ohms: 100 }),
      inst('res-100k', 'resistor', 2.6, 0.14, 1.4, 0, { ohms: 100000 }),
      inst('mosfet-ao3400', 'ao3400-mosfet', 3.0, 0.1, 0.5, 0),
      inst('diode-1n5819', 'schottky-1n5819', 4.3, 0.14, -0.3, 0),
      inst('coin-motor', 'coin-vibe-motor', 4.6, 0.08, 0.8, 0),
      inst('calib-button', 'tactile-button', -1.8, 0.1, 3.2, 0),
      inst('battery-18650', 'battery-18650', -2.4, 0.1, -3.8, 0),
      inst('tp4056', 'tp4056-module', 0.2, 0.1, -3.8, 0),
      inst('slide-switch', 'slide-switch', 2.1, 0.1, -3.8, 0),
      inst('buck-boost-3v3', 'buck-boost-3v3', 3.8, 0.1, -3.8, 0),
      inst('enclosure', 'grip-enclosure', 0, 0, 0, 0),
      inst('eva-padding', 'eva-padding', -4.2, 0.2, 0.2, 0),
    ],
    wires: [
      // Power chain: 18650 -> TP4056 -> Slide Switch -> 3.3V Buck-Boost -> ESP32-C3 3V3 / GND
      { id: 'sg-bat-pos', fromComponentId: 'battery-18650', fromPinId: 'pos', toComponentId: 'tp4056', toPinId: 'b_pos', color: WIRE_COLORS.red, lift: 0.6 },
      { id: 'sg-bat-neg', fromComponentId: 'battery-18650', fromPinId: 'neg', toComponentId: 'tp4056', toPinId: 'b_neg', color: WIRE_COLORS.black, lift: 0.5 },
      { id: 'sg-tp-sw', fromComponentId: 'tp4056', fromPinId: 'out_pos', toComponentId: 'slide-switch', toPinId: 'com', color: WIRE_COLORS.red, lift: 0.6 },
      { id: 'sg-sw-reg', fromComponentId: 'slide-switch', fromPinId: 'on', toComponentId: 'buck-boost-3v3', toPinId: 'vin', color: WIRE_COLORS.orange, lift: 0.6 },
      { id: 'sg-tp-gnd', fromComponentId: 'tp4056', fromPinId: 'out_neg', toComponentId: 'buck-boost-3v3', toPinId: 'gnd_in', color: WIRE_COLORS.black, lift: 0.5 },
      { id: 'sg-reg-3v3', fromComponentId: 'buck-boost-3v3', fromPinId: 'vout', toComponentId: 'esp32-c3', toPinId: '3V3', color: WIRE_COLORS.red, lift: 0.9 },
      { id: 'sg-reg-gnd', fromComponentId: 'buck-boost-3v3', fromPinId: 'gnd_out', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.7 },

      // FSR1, FSR2, FSR3 voltage dividers: 3.3V -> FSR -> ADC (GPIO0, 1, 3) -> 10kOhm -> GND
      { id: 'sg-fsr1-vcc', fromComponentId: 'esp32-c3', fromPinId: '3V3', toComponentId: 'fsr-1', toPinId: 'p1', color: WIRE_COLORS.red, lift: 0.8 },
      { id: 'sg-fsr2-vcc', fromComponentId: 'esp32-c3', fromPinId: '3V3', toComponentId: 'fsr-2', toPinId: 'p1', color: WIRE_COLORS.red, lift: 0.8 },
      { id: 'sg-fsr3-vcc', fromComponentId: 'esp32-c3', fromPinId: '3V3', toComponentId: 'fsr-3', toPinId: 'p1', color: WIRE_COLORS.red, lift: 0.8 },
      { id: 'sg-fsr1-sig', fromComponentId: 'fsr-1', fromPinId: 'p2', toComponentId: 'res-10k-1', toPinId: 'a', color: WIRE_COLORS.orange, lift: 0.5 },
      { id: 'sg-fsr1-adc', fromComponentId: 'res-10k-1', fromPinId: 'a', toComponentId: 'esp32-c3', toPinId: '0', color: WIRE_COLORS.orange, lift: 0.7 },
      { id: 'sg-fsr1-gnd', fromComponentId: 'res-10k-1', fromPinId: 'b', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.5 },
      { id: 'sg-fsr2-sig', fromComponentId: 'fsr-2', fromPinId: 'p2', toComponentId: 'res-10k-2', toPinId: 'a', color: WIRE_COLORS.yellow, lift: 0.5 },
      { id: 'sg-fsr2-adc', fromComponentId: 'res-10k-2', fromPinId: 'a', toComponentId: 'esp32-c3', toPinId: '1', color: WIRE_COLORS.yellow, lift: 0.7 },
      { id: 'sg-fsr2-gnd', fromComponentId: 'res-10k-2', fromPinId: 'b', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.5 },
      { id: 'sg-fsr3-sig', fromComponentId: 'fsr-3', fromPinId: 'p2', toComponentId: 'res-10k-3', toPinId: 'a', color: WIRE_COLORS.green, lift: 0.5 },
      { id: 'sg-fsr3-adc', fromComponentId: 'res-10k-3', fromPinId: 'a', toComponentId: 'esp32-c3', toPinId: '3', color: WIRE_COLORS.green, lift: 0.7 },
      { id: 'sg-fsr3-gnd', fromComponentId: 'res-10k-3', fromPinId: 'b', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.5 },

      // Common-Anode RGB LED + 3x 220Ohm on GPIO4, 5, 6
      { id: 'sg-rgb-anode', fromComponentId: 'buck-boost-3v3', fromPinId: 'vout', toComponentId: 'rgb-led', toPinId: 'anode', color: WIRE_COLORS.red, lift: 0.8 },
      { id: 'sg-rgb-r1', fromComponentId: 'esp32-c3', fromPinId: '4', toComponentId: 'res-220-r', toPinId: 'a', color: WIRE_COLORS.red, lift: 0.6 },
      { id: 'sg-rgb-r2', fromComponentId: 'res-220-r', fromPinId: 'b', toComponentId: 'rgb-led', toPinId: 'r', color: WIRE_COLORS.red, lift: 0.6 },
      { id: 'sg-rgb-g1', fromComponentId: 'esp32-c3', fromPinId: '5', toComponentId: 'res-220-g', toPinId: 'a', color: WIRE_COLORS.green, lift: 0.7 },
      { id: 'sg-rgb-g2', fromComponentId: 'res-220-g', fromPinId: 'b', toComponentId: 'rgb-led', toPinId: 'g', color: WIRE_COLORS.green, lift: 0.6 },
      { id: 'sg-rgb-b1', fromComponentId: 'esp32-c3', fromPinId: '6', toComponentId: 'res-220-b', toPinId: 'a', color: WIRE_COLORS.blue, lift: 0.75 },
      { id: 'sg-rgb-b2', fromComponentId: 'res-220-b', fromPinId: 'b', toComponentId: 'rgb-led', toPinId: 'b', color: WIRE_COLORS.blue, lift: 0.6 },

      // Motor MOSFET Stage: GPIO7 -> 100Ohm -> Gate (+ 100kOhm -> GND), Source -> GND, Drain -> Motor(-), Motor(+) -> 3.3V, 1N5819 flyback
      { id: 'sg-mot-g1', fromComponentId: 'esp32-c3', fromPinId: '7', toComponentId: 'res-100', toPinId: 'a', color: WIRE_COLORS.purple, lift: 0.7 },
      { id: 'sg-mot-g2', fromComponentId: 'res-100', fromPinId: 'b', toComponentId: 'mosfet-ao3400', toPinId: 'gate', color: WIRE_COLORS.purple, lift: 0.5 },
      { id: 'sg-mot-pd1', fromComponentId: 'mosfet-ao3400', fromPinId: 'gate', toComponentId: 'res-100k', toPinId: 'a', color: WIRE_COLORS.purple, lift: 0.45 },
      { id: 'sg-mot-pd2', fromComponentId: 'res-100k', fromPinId: 'b', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.5 },
      { id: 'sg-mot-src', fromComponentId: 'mosfet-ao3400', fromPinId: 'source', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.5 },
      { id: 'sg-mot-drn', fromComponentId: 'mosfet-ao3400', fromPinId: 'drain', toComponentId: 'coin-motor', toPinId: 'neg', color: WIRE_COLORS.blue, lift: 0.55 },
      { id: 'sg-mot-pos', fromComponentId: 'buck-boost-3v3', fromPinId: 'vout', toComponentId: 'coin-motor', toPinId: 'pos', color: WIRE_COLORS.red, lift: 0.85 },
      { id: 'sg-dio-a', fromComponentId: 'coin-motor', fromPinId: 'neg', toComponentId: 'diode-1n5819', toPinId: 'anode', color: WIRE_COLORS.blue, lift: 0.45 },
      { id: 'sg-dio-k', fromComponentId: 'coin-motor', fromPinId: 'pos', toComponentId: 'diode-1n5819', toPinId: 'cathode', color: WIRE_COLORS.red, lift: 0.45 },

      // Calibration Button: GPIO10 -> Tactile Switch -> GND
      { id: 'sg-cal-sig', fromComponentId: 'esp32-c3', fromPinId: '10', toComponentId: 'calib-button', toPinId: 'sig', color: WIRE_COLORS.blue, lift: 0.7 },
      { id: 'sg-cal-gnd', fromComponentId: 'calib-button', fromPinId: 'gnd', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.5 },
    ],
    pinout: [
      { pin: 'GPIO 0', dotColor: WIRE_COLORS.orange, connectsTo: 'FSR1 + 10 kΩ → GND', whatItDoes: 'ADC1_CH0 analog input (0–4095).', capability: 'adc1', componentId: 'fsr-1' },
      { pin: 'GPIO 1', dotColor: WIRE_COLORS.yellow, connectsTo: 'FSR2 + 10 kΩ → GND', whatItDoes: 'ADC1_CH1 analog input (0–4095).', capability: 'adc1', componentId: 'fsr-2' },
      { pin: 'GPIO 3', dotColor: WIRE_COLORS.green, connectsTo: 'FSR3 + 10 kΩ → GND', whatItDoes: 'ADC1_CH3 analog input (skips GPIO 2).', capability: 'adc1', componentId: 'fsr-3' },
      { pin: 'GPIO 4', dotColor: WIRE_COLORS.red, connectsTo: '220 Ω → RGB Red (−)', whatItDoes: 'Common-Anode active-LOW Red PWM.', capability: 'pwm', componentId: 'rgb-led' },
      { pin: 'GPIO 5', dotColor: WIRE_COLORS.green, connectsTo: '220 Ω → RGB Green (−)', whatItDoes: 'Common-Anode active-LOW Green PWM.', capability: 'pwm', componentId: 'rgb-led' },
      { pin: 'GPIO 6', dotColor: WIRE_COLORS.blue, connectsTo: '220 Ω → RGB Blue (−)', whatItDoes: 'Common-Anode active-LOW Blue PWM.', capability: 'pwm', componentId: 'rgb-led' },
      { pin: 'GPIO 7', dotColor: WIRE_COLORS.purple, connectsTo: '100 Ω → AO3400 Gate (+100 kΩ → GND)', whatItDoes: 'Low-side MOSFET gate driving 3V coin motor.', capability: 'digital-out', componentId: 'mosfet-ao3400' },
      { pin: 'GPIO 10', dotColor: WIRE_COLORS.blue, connectsTo: 'Tactile Button → GND', whatItDoes: 'INPUT_PULLUP calibration button.', capability: 'input-pullup', componentId: 'calib-button' },
      { pin: '3V3', dotColor: WIRE_COLORS.red, connectsTo: '3.3V Buck-Boost VOUT', whatItDoes: 'Regulated 3.3 V power rail for MCU, FSRs, RGB(+), Motor(+).', capability: 'power', componentId: 'buck-boost-3v3' },
      { pin: 'GND', dotColor: WIRE_COLORS.black, connectsTo: 'TP4056 OUT− & Common GND', whatItDoes: 'Common reference return for all stages.', capability: 'ground', componentId: 'tp4056' },
    ],
    callouts: [
      { id: 'c-c3', position: { x: 0, y: 0.9, z: 0 }, title: 'ESP32-C3 Super Mini', subtitle: '16-pin RISC-V · ADC1 + PWM', color: WIRE_COLORS.blue, componentId: 'esp32-c3' },
      { id: 'c-fsr', position: { x: -4.2, y: 0.7, z: 0.2 }, title: '3× FSR Force Dividers', subtitle: '3.3V → FSR → ADC → 10 kΩ → GND', color: WIRE_COLORS.orange, componentId: 'fsr-2' },
      { id: 'c-mot', position: { x: 3.8, y: 0.7, z: 0.6 }, title: 'AO3400 + 1N5819 Motor', subtitle: 'Safe low-side 3V coin drive', color: WIRE_COLORS.purple, componentId: 'mosfet-ao3400' },
      { id: 'c-pwr', position: { x: 0.2, y: 0.7, z: -3.8 }, title: '18650 → TP4056 → 3.3V', subtitle: 'Protected regulated power rail', color: WIRE_COLORS.red, componentId: 'tp4056' },
    ],
    schematic: {
      boardLabel: 'ESP32-C3 Super Mini',
      branches: [
        { pin: 'GPIO 0/1/3', color: WIRE_COLORS.orange, elements: [{ kind: 'sensor', label: '3× FSR' }, { kind: 'resistor', label: '3× 10 kΩ' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 4/5/6', color: WIRE_COLORS.red, elements: [{ kind: 'resistor', label: '3× 220 Ω' }, { kind: 'led', label: 'RGB (CA)', color: '#22c55e' }, { kind: 'vcc', label: '3.3V' }] },
        { pin: 'GPIO 7', color: WIRE_COLORS.purple, elements: [{ kind: 'resistor', label: '100 Ω / 100 kΩ' }, { kind: 'ic', label: 'AO3400' }, { kind: 'actuator', label: '3V Motor + 1N5819' }] },
        { pin: 'GPIO 10', color: WIRE_COLORS.blue, elements: [{ kind: 'switch', label: 'Calib Btn' }, { kind: 'gnd', label: 'GND' }] },
        { pin: '3V3 / GND', color: WIRE_COLORS.red, elements: [{ kind: 'ic', label: '18650 → TP4056 → Sw → 3.3V' }] },
      ],
      notes: [
        'Never connect the 3V coin motor directly to GPIO 7 — always switch via AO3400 N-MOSFET with 1N5819 flyback diode.',
        'Never feed raw 18650 battery voltage (up to 4.2 V) directly to ESP32-C3 3V3 — always use the 3.3 V buck-boost regulator.',
        'Turn the slide switch OFF while USB-C charging through a standard TP4056 (no load-sharing power-path MOSFET).',
      ],
    },
    editableParams: [
      { key: 'greenMin', label: 'Green zone threshold', tokenPattern: '35', defaultValue: 35, min: 20, max: 60, step: 5, unit: '%' },
      { key: 'redMin', label: 'Red + Vibration threshold', tokenPattern: '80', defaultValue: 80, min: 65, max: 95, step: 5, unit: '%' },
      { key: 'hysteresis', label: 'Zone hysteresis', tokenPattern: '4', defaultValue: 4, min: 1, max: 10, step: 1, unit: '%' },
      { key: 'smoothPct', label: 'EMA smoothing (0.xx)', tokenPattern: '28', defaultValue: 28, min: 10, max: 80, step: 2, unit: '' },
    ],
  },
  // 22. GENU-Flex — Smart Knee Rehabilitation
  {
    lessonId: 'genu-flex',
    number: 22,
    shortTitle: 'GENU-Flex Rehab',
    referenceTitle: 'GENU-Flex — Smart Knee Rehabilitation',
    simulation: 'genu-flex',
    targetBoard: 'esp32-c3',
    requiresWifi: true,
    overviewBullets: [
      'ESP32-C3 Super Mini polls dual MPU6050 IMUs (Thigh 0x68 AD0=GND, Shin 0x69 AD0=3.3V), AS5600 (0x36), and SSD1306 OLED (0x3C) on GPIO4 (SDA) & GPIO5 (SCL)',
      'Complementary filter computes relative knee flexion angle, angular velocity, angular acceleration, and hysteresis-validated repetitions without raw single-axis shortcuts',
      'AS5600 with diametrically magnetized magnet reports 12-bit rotary position (MD/ML/MH checked) mapped to mechanical resistance Levels 1–12 (not force/torque)',
      'Safe portable power: 18650 → Protected TP4056 USB-C → 2-Pin Switch → 3.3V Buck-Boost + decoupling caps + optional GPIO0 100k/100k battery divider',
    ],
    exampleNotes: [
      'Explore all 6 3D views (Assembled, Exploded, Wiring, Mechanical, Sensors, Interactive) and work through all 15 guided learning stages.',
      'Drag the lower leg directly in 3D, click the 12-level resistance knob, trigger GPIO3 calibration, inspect live 3D OLED + Dashboard charts, and test Wi-Fi/BLE/Offline sync.',
    ],
    specifications: [
      { label: 'MCU', value: 'ESP32-C3 Super Mini (16-pin RISC-V, 160 MHz, 3.3 V, Wi-Fi + BLE 5.0)' },
      { label: 'Dual IMUs', value: '2× MPU6050 GY-521 (Thigh 0x68 AD0→GND · Shin 0x69 AD0→3.3V)' },
      { label: 'Rotary Sensor', value: 'AS5600 (0x36) + Diametric Magnet → Levels 1–12 (position only)' },
      { label: 'Display & I/O', value: 'OLED SSD1306 0.96" (0x3C) · Button GPIO3 · Status LED GPIO6 (220 Ω)' },
      { label: 'Battery Monitor', value: 'Optional GPIO0 100 kΩ / 100 kΩ voltage divider + 0.1 µF cap' },
      { label: 'Power Circuit', value: '18650 (3.7 V) → Protected TP4056 → 2-Pin Switch → 3.3 V Buck-Boost' },
      { label: 'Enclosure (Edu)', value: 'Proposed internal 155 × 38 × 42 mm (unfrozen in upstream GENU-Flex CAD)' },
    ],
    components: [
      inst('esp32-c3', 'esp32-c3-super-mini', 0, 0.25, 0, 0),
      inst('mpu6050-thigh', 'mpu6050-module', -2.8, 0.12, -1.3, 0),
      inst('mpu6050-shin', 'mpu6050-module', -2.8, 0.12, 1.3, 0),
      inst('as5600', 'as5600-module', 2.4, 0.12, -1.3, 0),
      inst('diametric-magnet', 'diametric-magnet', 2.4, 0.55, -1.3, 0),
      inst('oled-ssd1306', 'oled', 2.4, 0.12, 1.3, 0),
      inst('calib-button', 'tactile-button', 0.8, 0.12, 1.8, 0),
      inst('status-led', 'led', -1.2, 0.12, 1.8, 0, { color: '#22c55e' }),
      inst('res-led-220', 'resistor', -1.2, 0.14, 1.0, 0, { ohms: 220 }),
      inst('res-vbat-top', 'resistor', 1.2, 0.14, 0.5, 0, { ohms: 100000 }),
      inst('res-vbat-bot', 'resistor', 1.2, 0.14, 1.0, 0, { ohms: 100000 }),
      inst('cap-bulk-100uf', 'capacitor-100uf', 0.8, 0.08, -0.8, 0),
      inst('cap-decouple-100nf', 'capacitor-100nf', 1.4, 0.08, -0.8, 0),
      inst('battery-18650', 'battery-18650', -2.2, 0.12, -2.8, 0),
      inst('tp4056', 'tp4056-module', -0.2, 0.12, -2.8, 0),
      inst('slide-switch', 'slide-switch', 1.2, 0.12, -2.8, 0),
      inst('buck-boost-3v3', 'buck-boost-3v3', 2.5, 0.12, -2.8, 0),
      inst('genu-enclosure', 'genu-enclosure', 0, 0, 0, 0),
      inst('knee-brace', 'knee-brace-assembly', 0, 0, 0, 0),
    ],
    wires: [
      // Power chain
      { id: 'gf-bat-pos', fromComponentId: 'battery-18650', fromPinId: 'pos', toComponentId: 'tp4056', toPinId: 'b_pos', color: WIRE_COLORS.red, lift: 0.5 },
      { id: 'gf-bat-neg', fromComponentId: 'battery-18650', fromPinId: 'neg', toComponentId: 'tp4056', toPinId: 'b_neg', color: WIRE_COLORS.black, lift: 0.45 },
      { id: 'gf-tp-sw', fromComponentId: 'tp4056', fromPinId: 'out_pos', toComponentId: 'slide-switch', toPinId: 'com', color: WIRE_COLORS.red, lift: 0.5 },
      { id: 'gf-sw-reg', fromComponentId: 'slide-switch', fromPinId: 'on', toComponentId: 'buck-boost-3v3', toPinId: 'vin', color: WIRE_COLORS.orange, lift: 0.5 },
      { id: 'gf-tp-gnd', fromComponentId: 'tp4056', fromPinId: 'out_neg', toComponentId: 'buck-boost-3v3', toPinId: 'gnd_in', color: WIRE_COLORS.black, lift: 0.4 },
      { id: 'gf-reg-3v3', fromComponentId: 'buck-boost-3v3', fromPinId: 'vout', toComponentId: 'esp32-c3', toPinId: '3V3', color: WIRE_COLORS.red, lift: 0.7 },
      { id: 'gf-reg-gnd', fromComponentId: 'buck-boost-3v3', fromPinId: 'gnd_out', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.6 },
      { id: 'gf-cap100-p', fromComponentId: 'esp32-c3', fromPinId: '3V3', toComponentId: 'cap-bulk-100uf', toPinId: 'pos', color: WIRE_COLORS.red, lift: 0.4 },
      { id: 'gf-cap100-n', fromComponentId: 'cap-bulk-100uf', fromPinId: 'neg', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.35 },
      { id: 'gf-cap104-a', fromComponentId: 'cap-bulk-100uf', fromPinId: 'pos', toComponentId: 'cap-decouple-100nf', toPinId: 'a', color: WIRE_COLORS.red, lift: 0.3 },
      { id: 'gf-cap104-b', fromComponentId: 'cap-decouple-100nf', fromPinId: 'b', toComponentId: 'cap-bulk-100uf', toPinId: 'neg', color: WIRE_COLORS.black, lift: 0.25 },
      // Shared I2C Bus (GPIO4 SDA, GPIO5 SCL)
      { id: 'gf-mpu1-vcc', fromComponentId: 'esp32-c3', fromPinId: '3V3', toComponentId: 'mpu6050-thigh', toPinId: 'vcc', color: WIRE_COLORS.red, lift: 0.65 },
      { id: 'gf-mpu1-gnd', fromComponentId: 'esp32-c3', fromPinId: 'GND', toComponentId: 'mpu6050-thigh', toPinId: 'gnd', color: WIRE_COLORS.black, lift: 0.55 },
      { id: 'gf-mpu1-sda', fromComponentId: 'esp32-c3', fromPinId: '4', toComponentId: 'mpu6050-thigh', toPinId: 'sda', color: WIRE_COLORS.orange, lift: 0.6 },
      { id: 'gf-mpu1-scl', fromComponentId: 'esp32-c3', fromPinId: '5', toComponentId: 'mpu6050-thigh', toPinId: 'scl', color: WIRE_COLORS.yellow, lift: 0.62 },
      { id: 'gf-mpu1-ad0', fromComponentId: 'mpu6050-thigh', fromPinId: 'ad0', toComponentId: 'mpu6050-thigh', toPinId: 'gnd', color: WIRE_COLORS.black, lift: 0.3 },
      { id: 'gf-mpu2-vcc', fromComponentId: 'mpu6050-thigh', fromPinId: 'vcc', toComponentId: 'mpu6050-shin', toPinId: 'vcc', color: WIRE_COLORS.red, lift: 0.55 },
      { id: 'gf-mpu2-gnd', fromComponentId: 'mpu6050-thigh', fromPinId: 'gnd', toComponentId: 'mpu6050-shin', toPinId: 'gnd', color: WIRE_COLORS.black, lift: 0.5 },
      { id: 'gf-mpu2-sda', fromComponentId: 'mpu6050-thigh', fromPinId: 'sda', toComponentId: 'mpu6050-shin', toPinId: 'sda', color: WIRE_COLORS.orange, lift: 0.52 },
      { id: 'gf-mpu2-scl', fromComponentId: 'mpu6050-thigh', fromPinId: 'scl', toComponentId: 'mpu6050-shin', toPinId: 'scl', color: WIRE_COLORS.yellow, lift: 0.54 },
      { id: 'gf-mpu2-ad0', fromComponentId: 'mpu6050-shin', fromPinId: 'ad0', toComponentId: 'mpu6050-shin', toPinId: 'vcc', color: WIRE_COLORS.purple, lift: 0.32 },
      { id: 'gf-as-vcc', fromComponentId: 'esp32-c3', fromPinId: '3V3', toComponentId: 'as5600', toPinId: 'vcc', color: WIRE_COLORS.red, lift: 0.65 },
      { id: 'gf-as-gnd', fromComponentId: 'esp32-c3', fromPinId: 'GND', toComponentId: 'as5600', toPinId: 'gnd', color: WIRE_COLORS.black, lift: 0.55 },
      { id: 'gf-as-sda', fromComponentId: 'esp32-c3', fromPinId: '4', toComponentId: 'as5600', toPinId: 'sda', color: WIRE_COLORS.orange, lift: 0.6 },
      { id: 'gf-as-scl', fromComponentId: 'esp32-c3', fromPinId: '5', toComponentId: 'as5600', toPinId: 'scl', color: WIRE_COLORS.yellow, lift: 0.62 },
      { id: 'gf-as-dir', fromComponentId: 'as5600', fromPinId: 'dir', toComponentId: 'as5600', toPinId: 'gnd', color: WIRE_COLORS.green, lift: 0.28 },
      { id: 'gf-oled-vcc', fromComponentId: 'as5600', fromPinId: 'vcc', toComponentId: 'oled-ssd1306', toPinId: 'vcc', color: WIRE_COLORS.red, lift: 0.55 },
      { id: 'gf-oled-gnd', fromComponentId: 'as5600', fromPinId: 'gnd', toComponentId: 'oled-ssd1306', toPinId: 'gnd', color: WIRE_COLORS.black, lift: 0.5 },
      { id: 'gf-oled-sda', fromComponentId: 'as5600', fromPinId: 'sda', toComponentId: 'oled-ssd1306', toPinId: 'sda', color: WIRE_COLORS.orange, lift: 0.52 },
      { id: 'gf-oled-scl', fromComponentId: 'as5600', fromPinId: 'scl', toComponentId: 'oled-ssd1306', toPinId: 'scl', color: WIRE_COLORS.yellow, lift: 0.54 },
      // Calibration Button (GPIO3), Status LED (GPIO6 + 220 Ohm), Battery Divider (GPIO0)
      { id: 'gf-btn-sig', fromComponentId: 'esp32-c3', fromPinId: '3', toComponentId: 'calib-button', toPinId: 'sig', color: WIRE_COLORS.blue, lift: 0.5 },
      { id: 'gf-btn-gnd', fromComponentId: 'calib-button', fromPinId: 'gnd', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.45 },
      { id: 'gf-led-r1', fromComponentId: 'esp32-c3', fromPinId: '6', toComponentId: 'res-led-220', toPinId: 'a', color: WIRE_COLORS.green, lift: 0.5 },
      { id: 'gf-led-r2', fromComponentId: 'res-led-220', fromPinId: 'b', toComponentId: 'status-led', toPinId: 'anode', color: WIRE_COLORS.green, lift: 0.35 },
      { id: 'gf-led-gnd', fromComponentId: 'status-led', fromPinId: 'cathode', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.45 },
      { id: 'gf-vbat-top', fromComponentId: 'buck-boost-3v3', fromPinId: 'vin', toComponentId: 'res-vbat-top', toPinId: 'a', color: WIRE_COLORS.orange, lift: 0.55 },
      { id: 'gf-vbat-mid', fromComponentId: 'res-vbat-top', fromPinId: 'b', toComponentId: 'res-vbat-bot', toPinId: 'a', color: WIRE_COLORS.green, lift: 0.32 },
      { id: 'gf-vbat-adc', fromComponentId: 'res-vbat-top', fromPinId: 'b', toComponentId: 'esp32-c3', toPinId: '0', color: WIRE_COLORS.green, lift: 0.48 },
      { id: 'gf-vbat-gnd', fromComponentId: 'res-vbat-bot', fromPinId: 'b', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.45 },
    ],
    pinout: [
      { pin: 'GPIO 4', dotColor: WIRE_COLORS.orange, connectsTo: 'I2C SDA (MPU1, MPU2, AS5600, OLED)', whatItDoes: 'Shared 100 kHz I2C data bus (verified GENU-Flex pin).', capability: 'i2c', componentId: 'mpu6050-thigh' },
      { pin: 'GPIO 5', dotColor: WIRE_COLORS.yellow, connectsTo: 'I2C SCL (MPU1, MPU2, AS5600, OLED)', whatItDoes: 'Shared 100 kHz I2C clock bus (check module pull-ups).', capability: 'i2c', componentId: 'as5600' },
      { pin: 'GPIO 3', dotColor: WIRE_COLORS.blue, connectsTo: 'Calibration Push Button → GND', whatItDoes: 'INPUT_PULLUP zeroing button (50 ms debounce).', capability: 'input-pullup', componentId: 'calib-button' },
      { pin: 'GPIO 6', dotColor: WIRE_COLORS.green, connectsTo: '220 Ω → Status LED → GND', whatItDoes: 'State-machine LED (Power/Calib/Run/Conn/Error).', capability: 'digital-out', componentId: 'status-led' },
      { pin: 'GPIO 0', dotColor: WIRE_COLORS.green, connectsTo: '100 kΩ / 100 kΩ VBAT Divider', whatItDoes: 'Optional ADC1 battery monitor (VBAT / 2, Wi-Fi safe).', capability: 'adc1', componentId: 'res-vbat-top' },
      { pin: '3V3', dotColor: WIRE_COLORS.red, connectsTo: '3.3V Buck-Boost VOUT + Decoupling Caps', whatItDoes: 'Regulated 3.3 V power rail for MCU, IMUs, AS5600, OLED.', capability: 'power', componentId: 'buck-boost-3v3' },
      { pin: 'GND', dotColor: WIRE_COLORS.black, connectsTo: 'TP4056 OUT− & Common GND', whatItDoes: 'Common ground + MPU6050 #1 AD0→GND (0x68).', capability: 'ground', componentId: 'tp4056' },
    ],
    callouts: [
      { id: 'c-c3', position: { x: 0, y: 0.9, z: 0 }, title: 'ESP32-C3 Super Mini', subtitle: '16-pin RISC-V · I2C GPIO4/5', color: WIRE_COLORS.blue, componentId: 'esp32-c3' },
      { id: 'c-mpu1', position: { x: -2.8, y: 0.7, z: -1.3 }, title: 'MPU6050 Thigh (0x68)', subtitle: 'AD0→GND femur IMU', color: WIRE_COLORS.orange, componentId: 'mpu6050-thigh' },
      { id: 'c-mpu2', position: { x: -2.8, y: 0.7, z: 1.3 }, title: 'MPU6050 Shin (0x69)', subtitle: 'AD0→3.3V tibia IMU', color: WIRE_COLORS.purple, componentId: 'mpu6050-shin' },
      { id: 'c-as', position: { x: 2.4, y: 0.8, z: -1.3 }, title: 'AS5600 + Magnet (0x36)', subtitle: '12-bit rotary dial 1–12', color: WIRE_COLORS.green, componentId: 'as5600' },
      { id: 'c-oled', position: { x: 2.4, y: 0.7, z: 1.3 }, title: 'OLED SSD1306 (0x3C)', subtitle: 'Live 128×64 telemetry HUD', color: WIRE_COLORS.blue, componentId: 'oled-ssd1306' },
    ],
    schematic: {
      boardLabel: 'ESP32-C3 Super Mini',
      branches: [
        { pin: 'GPIO 4/5', color: WIRE_COLORS.orange, elements: [{ kind: 'sensor', label: 'MPU1 (0x68)' }, { kind: 'sensor', label: 'MPU2 (0x69)' }, { kind: 'sensor', label: 'AS5600 (0x36)' }, { kind: 'ic', label: 'OLED (0x3C)' }] },
        { pin: 'GPIO 3', color: WIRE_COLORS.blue, elements: [{ kind: 'switch', label: 'Calib Btn' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 6', color: WIRE_COLORS.green, elements: [{ kind: 'resistor', label: '220 Ω' }, { kind: 'led', label: 'Status LED', color: '#22c55e' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 0', color: WIRE_COLORS.green, elements: [{ kind: 'resistor', label: '100k/100k VBAT' }, { kind: 'gnd', label: 'GND' }] },
        { pin: '3V3 / GND', color: WIRE_COLORS.red, elements: [{ kind: 'ic', label: '18650→TP4056→Sw→3.3V' }] },
      ],
      notes: [
        'Tie Thigh MPU6050 AD0 to GND (0x68) and Shin MPU6050 AD0 to 3.3 V (0x69) to avoid I2C address collisions.',
        'AS5600 (0x36) measures rotary dial position (Levels 1–12), NOT joint torque or muscle force.',
        'Never connect raw 18650 voltage (4.2 V) directly to ESP32-C3 3V3; switch power OFF while USB-C charging on a plain TP4056.',
      ],
    },
    editableParams: [
      { key: 'alphaPct', label: 'Complementary filter α (%)', tokenPattern: '96', defaultValue: 96, min: 80, max: 99, step: 1, unit: '%' },
      { key: 'repHighDeg', label: 'Rep flexion target', tokenPattern: '72', defaultValue: 72, min: 50, max: 110, step: 2, unit: '°' },
      { key: 'repLowDeg', label: 'Rep extension threshold', tokenPattern: '22', defaultValue: 22, min: 10, max: 40, step: 2, unit: '°' },
      { key: 'sampleHz', label: 'Sampling frequency', tokenPattern: '20', defaultValue: 20, min: 10, max: 100, step: 10, unit: 'Hz' },
    ],
  },
  // 23. GENU-Flex V1 — 3D Wearable Fit & Full IoT
  {
    lessonId: 'genu-flex-v1',
    number: 23,
    shortTitle: 'GENU-Flex V1 3D',
    referenceTitle: 'GENU-Flex V1 — 3D Wearable Fit & Full IoT',
    simulation: 'genu-flex-v1',
    targetBoard: 'esp32-c3',
    requiresWifi: true,
    overviewBullets: [
      'Full 3D human lower-body wearable stage (Standing, Seated Rehab, X-Ray IoT) with Left/Right leg mirroring and 13 interactive hardware zones',
      'ESP32-C3 Super Mini connects via I2C Hub 4CH (GPIO4 SDA, GPIO5 SCL) to Thigh MPU6050 (0x68), Shin MPU6050 (0x69), AS5600 (0x36), and OLED SSD1306 (0x3C)',
      'Dedicated V1 safety interlocks: Emergency Release Switch (GPIO2), A3144 Hall Detent Lock Sensor (GPIO3), 0° Calibration Button (GPIO10), and Status LED (GPIO6)',
      'Li-Po 3.7V Pouch → Protected TP4056 → Slide Switch → 3.3V Buck-Boost + 100kΩ/100kΩ VBAT Divider (GPIO0) streaming Notion V1 JSON (schema_version: 1)',
    ],
    exampleNotes: [
      'Switch between Standing 3D, Seated Rehab, and X-Ray IoT modes to inspect how every sensor, strap, cable, and safety switch sits on a real human leg.',
      'Test Left/Right leg mirroring, click the Emergency Release lever or 12-level resistance dial in 3D, and open the live Notion V1 Dashboard to verify all 12 training values and 20 alerts.',
    ],
    specifications: [
      { label: 'MCU', value: 'ESP32-C3 Super Mini (16-pin RISC-V, 160 MHz, 3.3 V, Wi-Fi + BLE 5.0)' },
      { label: 'I2C Distribution', value: 'I2C Hub 4CH (GPIO4 SDA / GPIO5 SCL) → 0x68, 0x69, 0x36, 0x3C' },
      { label: 'Dual IMUs', value: '2× MPU6050 GY-521 (Thigh 0x68 AD0→GND · Shin 0x69 AD0→3.3V)' },
      { label: 'Dial & Lock', value: 'AS5600 (0x36) + Diametric Magnet + A3144 Hall Detent (GPIO3)' },
      { label: 'Safety & UI', value: 'Emergency Release (GPIO2) · Calib Button (GPIO10) · Status LED (GPIO6 + 220 Ω)' },
      { label: 'Power & VBAT', value: 'Li-Po 3.7V Pouch → TP4056 → Switch → 3.3V Buck-Boost + VBAT Divider (GPIO0)' },
      { label: 'Wearable Fit', value: 'Left/Right mirrorable uprights + 4× neoprene straps (2 thigh, 2 shin)' },
    ],
    components: [
      inst('esp32-c3', 'esp32-c3-super-mini', 0, 0.25, 0, 0),
      inst('i2c-hub', 'i2c-hub-4ch', 0, 0.14, -1.6, 0),
      inst('mpu6050-thigh', 'mpu6050-module', -2.8, 0.12, -1.3, 0),
      inst('mpu6050-shin', 'mpu6050-module', -2.8, 0.12, 1.3, 0),
      inst('as5600', 'as5600-module', 2.4, 0.12, -1.3, 0),
      inst('diametric-magnet', 'diametric-magnet', 2.4, 0.55, -1.3, 0),
      inst('oled-ssd1306', 'oled', 2.4, 0.12, 1.3, 0),
      inst('lipo-bat', 'lipo-battery-3v7', -2.6, 0.12, -3.0, 0),
      inst('tp4056', 'tp4056-module', -0.4, 0.12, -3.0, 0),
      inst('slide-switch', 'slide-switch', 1.1, 0.12, -3.0, 0),
      inst('buck-boost-3v3', 'buck-boost-3v3', 2.6, 0.12, -3.0, 0),
      inst('vbat-divider', 'vbat-divider-module', 1.6, 0.12, 0.2, 0),
      inst('emergency-sw', 'emergency-release-switch', -1.8, 0.12, 2.2, 0),
      inst('hall-detent', 'hall-detent-sensor', 0.2, 0.12, 2.2, 0),
      inst('calib-button', 'tactile-button', 1.6, 0.12, 2.2, 0),
      inst('status-led', 'led', -1.2, 0.12, 1.1, 0, { color: '#22c55e' }),
      inst('res-led-220', 'resistor', -1.2, 0.14, 0.2, 0, { ohms: 220 }),
    ],
    wires: [
      // Power Chain: Li-Po 3.7V -> TP4056 -> Slide Switch -> 3.3V Buck-Boost -> ESP32-C3
      { id: 'v1-bat-pos', fromComponentId: 'lipo-bat', fromPinId: 'pos', toComponentId: 'tp4056', toPinId: 'b_pos', color: WIRE_COLORS.red, lift: 0.5 },
      { id: 'v1-bat-neg', fromComponentId: 'lipo-bat', fromPinId: 'neg', toComponentId: 'tp4056', toPinId: 'b_neg', color: WIRE_COLORS.black, lift: 0.45 },
      { id: 'v1-tp-sw', fromComponentId: 'tp4056', fromPinId: 'out_pos', toComponentId: 'slide-switch', toPinId: 'com', color: WIRE_COLORS.red, lift: 0.5 },
      { id: 'v1-sw-reg', fromComponentId: 'slide-switch', fromPinId: 'on', toComponentId: 'buck-boost-3v3', toPinId: 'vin', color: WIRE_COLORS.orange, lift: 0.5 },
      { id: 'v1-tp-gnd', fromComponentId: 'tp4056', fromPinId: 'out_neg', toComponentId: 'buck-boost-3v3', toPinId: 'gnd_in', color: WIRE_COLORS.black, lift: 0.4 },
      { id: 'v1-reg-3v3', fromComponentId: 'buck-boost-3v3', fromPinId: 'vout', toComponentId: 'esp32-c3', toPinId: '3V3', color: WIRE_COLORS.red, lift: 0.7 },
      { id: 'v1-reg-gnd', fromComponentId: 'buck-boost-3v3', fromPinId: 'gnd_out', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.6 },

      // VBAT Divider 100k/100k -> GPIO 0
      { id: 'v1-vbat-in', fromComponentId: 'vbat-divider', fromPinId: 'vbat_in', toComponentId: 'buck-boost-3v3', toPinId: 'vin', color: WIRE_COLORS.orange, lift: 0.65 },
      { id: 'v1-vbat-adc', fromComponentId: 'vbat-divider', fromPinId: 'vout_adc', toComponentId: 'esp32-c3', toPinId: '0', color: WIRE_COLORS.green, lift: 0.5 },
      { id: 'v1-vbat-gnd', fromComponentId: 'vbat-divider', fromPinId: 'gnd', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.45 },

      // I2C Hub 4CH Trunk: ESP32-C3 GPIO4 (SDA) / GPIO5 (SCL) + 3V3 / GND
      { id: 'v1-hub-vcc', fromComponentId: 'i2c-hub', fromPinId: 'vcc', toComponentId: 'esp32-c3', toPinId: '3V3', color: WIRE_COLORS.red, lift: 0.55 },
      { id: 'v1-hub-gnd', fromComponentId: 'i2c-hub', fromPinId: 'gnd', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.5 },
      { id: 'v1-hub-sda', fromComponentId: 'i2c-hub', fromPinId: 'sda_in', toComponentId: 'esp32-c3', toPinId: '4', color: WIRE_COLORS.orange, lift: 0.6 },
      { id: 'v1-hub-scl', fromComponentId: 'i2c-hub', fromPinId: 'scl_in', toComponentId: 'esp32-c3', toPinId: '5', color: WIRE_COLORS.yellow, lift: 0.62 },

      // MPU6050 Thigh (0x68, AD0 -> GND) via I2C Hub
      { id: 'v1-mpu1-vcc', fromComponentId: 'mpu6050-thigh', fromPinId: 'vcc', toComponentId: 'esp32-c3', toPinId: '3V3', color: WIRE_COLORS.red, lift: 0.65 },
      { id: 'v1-mpu1-gnd', fromComponentId: 'mpu6050-thigh', fromPinId: 'gnd', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.55 },
      { id: 'v1-mpu1-sda', fromComponentId: 'mpu6050-thigh', fromPinId: 'sda', toComponentId: 'i2c-hub', toPinId: 'sda_out', color: WIRE_COLORS.orange, lift: 0.58 },
      { id: 'v1-mpu1-scl', fromComponentId: 'mpu6050-thigh', fromPinId: 'scl', toComponentId: 'i2c-hub', toPinId: 'scl_out', color: WIRE_COLORS.yellow, lift: 0.6 },
      { id: 'v1-mpu1-ad0', fromComponentId: 'mpu6050-thigh', fromPinId: 'ad0', toComponentId: 'mpu6050-thigh', toPinId: 'gnd', color: WIRE_COLORS.black, lift: 0.3 },

      // MPU6050 Shin (0x69, AD0 -> VCC) via I2C Hub
      { id: 'v1-mpu2-vcc', fromComponentId: 'mpu6050-shin', fromPinId: 'vcc', toComponentId: 'esp32-c3', toPinId: '3V3', color: WIRE_COLORS.red, lift: 0.65 },
      { id: 'v1-mpu2-gnd', fromComponentId: 'mpu6050-shin', fromPinId: 'gnd', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.55 },
      { id: 'v1-mpu2-sda', fromComponentId: 'mpu6050-shin', fromPinId: 'sda', toComponentId: 'i2c-hub', toPinId: 'sda_out', color: WIRE_COLORS.orange, lift: 0.58 },
      { id: 'v1-mpu2-scl', fromComponentId: 'mpu6050-shin', fromPinId: 'scl', toComponentId: 'i2c-hub', toPinId: 'scl_out', color: WIRE_COLORS.yellow, lift: 0.6 },
      { id: 'v1-mpu2-ad0', fromComponentId: 'mpu6050-shin', fromPinId: 'ad0', toComponentId: 'mpu6050-shin', toPinId: 'vcc', color: WIRE_COLORS.purple, lift: 0.32 },

      // AS5600 Rotary Dial (0x36, DIR -> GND) via I2C Hub
      { id: 'v1-as-vcc', fromComponentId: 'as5600', fromPinId: 'vcc', toComponentId: 'esp32-c3', toPinId: '3V3', color: WIRE_COLORS.red, lift: 0.65 },
      { id: 'v1-as-gnd', fromComponentId: 'as5600', fromPinId: 'gnd', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.55 },
      { id: 'v1-as-sda', fromComponentId: 'as5600', fromPinId: 'sda', toComponentId: 'i2c-hub', toPinId: 'sda_out', color: WIRE_COLORS.orange, lift: 0.58 },
      { id: 'v1-as-scl', fromComponentId: 'as5600', fromPinId: 'scl', toComponentId: 'i2c-hub', toPinId: 'scl_out', color: WIRE_COLORS.yellow, lift: 0.6 },
      { id: 'v1-as-dir', fromComponentId: 'as5600', fromPinId: 'dir', toComponentId: 'as5600', toPinId: 'gnd', color: WIRE_COLORS.green, lift: 0.28 },

      // OLED SSD1306 (0x3C) via I2C Hub
      { id: 'v1-oled-vcc', fromComponentId: 'oled-ssd1306', fromPinId: 'vcc', toComponentId: 'esp32-c3', toPinId: '3V3', color: WIRE_COLORS.red, lift: 0.65 },
      { id: 'v1-oled-gnd', fromComponentId: 'oled-ssd1306', fromPinId: 'gnd', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.55 },
      { id: 'v1-oled-sda', fromComponentId: 'oled-ssd1306', fromPinId: 'sda', toComponentId: 'i2c-hub', toPinId: 'sda_out', color: WIRE_COLORS.orange, lift: 0.58 },
      { id: 'v1-oled-scl', fromComponentId: 'oled-ssd1306', fromPinId: 'scl', toComponentId: 'i2c-hub', toPinId: 'scl_out', color: WIRE_COLORS.yellow, lift: 0.6 },

      // Emergency Release Switch (GPIO2), Hall Detent Sensor (GPIO3), Calib Button (GPIO10), Status LED (GPIO6 + 220 Ohm)
      { id: 'v1-emg-sig', fromComponentId: 'emergency-sw', fromPinId: 'sig', toComponentId: 'esp32-c3', toPinId: '2', color: WIRE_COLORS.red, lift: 0.55 },
      { id: 'v1-emg-gnd', fromComponentId: 'emergency-sw', fromPinId: 'gnd', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.48 },
      { id: 'v1-hall-vcc', fromComponentId: 'hall-detent', fromPinId: 'vcc', toComponentId: 'esp32-c3', toPinId: '3V3', color: WIRE_COLORS.red, lift: 0.55 },
      { id: 'v1-hall-gnd', fromComponentId: 'hall-detent', fromPinId: 'gnd', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.48 },
      { id: 'v1-hall-out', fromComponentId: 'hall-detent', fromPinId: 'out', toComponentId: 'esp32-c3', toPinId: '3', color: WIRE_COLORS.purple, lift: 0.52 },
      { id: 'v1-cal-sig', fromComponentId: 'calib-button', fromPinId: 'sig', toComponentId: 'esp32-c3', toPinId: '10', color: WIRE_COLORS.blue, lift: 0.52 },
      { id: 'v1-cal-gnd', fromComponentId: 'calib-button', fromPinId: 'gnd', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.46 },
      { id: 'v1-led-r1', fromComponentId: 'esp32-c3', fromPinId: '6', toComponentId: 'res-led-220', toPinId: 'a', color: WIRE_COLORS.green, lift: 0.5 },
      { id: 'v1-led-r2', fromComponentId: 'res-led-220', fromPinId: 'b', toComponentId: 'status-led', toPinId: 'anode', color: WIRE_COLORS.green, lift: 0.35 },
      { id: 'v1-led-gnd', fromComponentId: 'status-led', fromPinId: 'cathode', toComponentId: 'esp32-c3', toPinId: 'GND', color: WIRE_COLORS.black, lift: 0.45 },
    ],
    pinout: [
      { pin: 'GPIO 4', dotColor: WIRE_COLORS.orange, connectsTo: 'I2C Hub 4CH SDA_IN (0x68/69/36/3C)', whatItDoes: 'Shared 100 kHz I2C data trunk through the 4-channel hub.', capability: 'i2c', componentId: 'i2c-hub' },
      { pin: 'GPIO 5', dotColor: WIRE_COLORS.yellow, connectsTo: 'I2C Hub 4CH SCL_IN (0x68/69/36/3C)', whatItDoes: 'Shared 100 kHz I2C clock trunk through the 4-channel hub.', capability: 'i2c', componentId: 'i2c-hub' },
      { pin: 'GPIO 0', dotColor: WIRE_COLORS.green, connectsTo: 'VBAT Divider VOUT_ADC (100k/100k)', whatItDoes: 'ADC1 Li-Po battery sense (1.50–2.10 V safe with Wi-Fi).', capability: 'adc1', componentId: 'vbat-divider' },
      { pin: 'GPIO 2', dotColor: WIRE_COLORS.red, connectsTo: 'Emergency Release Switch → GND', whatItDoes: 'Active-LOW INPUT_PULLUP safety stop (EMERGENCY_RELEASE).', capability: 'input-pullup', componentId: 'emergency-sw' },
      { pin: 'GPIO 3', dotColor: WIRE_COLORS.purple, connectsTo: 'A3144 Hall Detent Lock Sensor OUT', whatItDoes: 'Verifies 12-level resistance knob detent lock.', capability: 'input-pullup', componentId: 'hall-detent' },
      { pin: 'GPIO 10', dotColor: WIRE_COLORS.blue, connectsTo: 'Calibration Push Button → GND', whatItDoes: 'INPUT_PULLUP 0° baseline calibration button (50 ms debounce).', capability: 'input-pullup', componentId: 'calib-button' },
      { pin: 'GPIO 6', dotColor: WIRE_COLORS.green, connectsTo: '220 Ω → Status LED → GND', whatItDoes: 'Multi-state visual LED (Ready/Calib/Run/E-Stop).', capability: 'digital-out', componentId: 'status-led' },
      { pin: '3V3', dotColor: WIRE_COLORS.red, connectsTo: '3.3V Buck-Boost VOUT', whatItDoes: 'Regulated 3.3 V rail from Li-Po → TP4056 → Switch → Buck-Boost.', capability: 'power', componentId: 'buck-boost-3v3' },
      { pin: 'GND', dotColor: WIRE_COLORS.black, connectsTo: 'TP4056 OUT− & Common Star Ground', whatItDoes: 'Shared ground for MCU, I2C Hub, VBAT Divider, and safety switches.', capability: 'ground', componentId: 'tp4056' },
    ],
    callouts: [
      { id: 'c-v1-c3', position: { x: 0, y: 0.9, z: 0 }, title: 'ESP32-C3 + I2C Hub', subtitle: 'Thigh pod MCU & 4CH I2C distribution', color: WIRE_COLORS.blue, componentId: 'esp32-c3' },
      { id: 'c-v1-pwr', position: { x: -1.4, y: 0.7, z: -3.0 }, title: 'Li-Po 3.7V + VBAT Divider', subtitle: 'TP4056 → Switch → 3.3V · GPIO0 ADC', color: WIRE_COLORS.red, componentId: 'lipo-bat' },
      { id: 'c-v1-emg', position: { x: -1.8, y: 0.7, z: 2.2 }, title: 'Emergency Release (GPIO2)', subtitle: 'Instant safety training halt', color: WIRE_COLORS.red, componentId: 'emergency-sw' },
      { id: 'c-v1-hall', position: { x: 0.2, y: 0.7, z: 2.2 }, title: 'Hall Detent A3144 (GPIO3)', subtitle: 'Detects 12-level dial lock state', color: WIRE_COLORS.purple, componentId: 'hall-detent' },
      { id: 'c-v1-imu', position: { x: -2.8, y: 0.7, z: 0.0 }, title: 'Dual MPU6050 (0x68/0x69)', subtitle: 'Thigh + Shin relative knee flexion', color: WIRE_COLORS.orange, componentId: 'mpu6050-thigh' },
    ],
    schematic: {
      boardLabel: 'ESP32-C3 Super Mini',
      branches: [
        { pin: 'GPIO 4/5', color: WIRE_COLORS.orange, elements: [{ kind: 'ic', label: 'I2C Hub 4CH' }, { kind: 'sensor', label: 'MPU 0x68/69' }, { kind: 'sensor', label: 'AS5600 0x36' }, { kind: 'ic', label: 'OLED 0x3C' }] },
        { pin: 'GPIO 0', color: WIRE_COLORS.green, elements: [{ kind: 'resistor', label: 'VBAT 100k/100k' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 2', color: WIRE_COLORS.red, elements: [{ kind: 'switch', label: 'E-Release Sw' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 3', color: WIRE_COLORS.purple, elements: [{ kind: 'sensor', label: 'Hall Detent A3144' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 10', color: WIRE_COLORS.blue, elements: [{ kind: 'switch', label: 'Calib Btn' }, { kind: 'gnd', label: 'GND' }] },
        { pin: 'GPIO 6', color: WIRE_COLORS.green, elements: [{ kind: 'resistor', label: '220 Ω' }, { kind: 'led', label: 'Status LED', color: '#22c55e' }, { kind: 'gnd', label: 'GND' }] },
        { pin: '3V3 / GND', color: WIRE_COLORS.red, elements: [{ kind: 'ic', label: 'Li-Po→TP4056→Sw→3.3V' }] },
      ],
      notes: [
        'Route ESP32-C3 GPIO4/5 into the 4-Channel I2C Hub to feed Thigh MPU6050 (0x68), Shin MPU6050 (0x69), AS5600 (0x36), and OLED (0x3C) cleanly.',
        'Keep VBAT Divider GND connected at all times so 4.2 V Li-Po never bypasses directly into GPIO0.',
        'Emergency Release (GPIO2) halts training immediately; Hall Detent (GPIO3) sets resistance_level to null if the dial sits between notches.',
      ],
    },
    editableParams: [
      { key: 'targetHoldDeg', label: 'Target hold angle', tokenPattern: '60', defaultValue: 60, min: 30, max: 110, step: 5, unit: '°' },
      { key: 'repHighDeg', label: 'Rep flexion target', tokenPattern: '72', defaultValue: 72, min: 50, max: 110, step: 2, unit: '°' },
      { key: 'repLowDeg', label: 'Rep extension threshold', tokenPattern: '22', defaultValue: 22, min: 10, max: 40, step: 2, unit: '°' },
      { key: 'sampleHz', label: 'Sampling frequency', tokenPattern: '20', defaultValue: 20, min: 10, max: 100, step: 10, unit: 'Hz' },
    ],
  },
]

export const LESSON_SCENE_MAP = new Map<string, LessonSceneConfig>(
  LESSON_SCENES.map((scene) => [scene.lessonId, scene]),
)

export function getLessonScene(lessonId: string): LessonSceneConfig {
  return LESSON_SCENE_MAP.get(lessonId) ?? LESSON_SCENES[0]
}

/**
 * Live Free-Wiring Sandbox Circuit Evaluator & Arduino Sketch Generator
 * Traces real electrical connectivity across user-placed wires, breadboard strips,
 * and series resistors so toggling any ESP32 GPIO (LOW / HIGH / BLINK / PWM)
 * actually drives the exact 3D LEDs, buzzers, servos, motors, and relays wired to it.
 */

import type { ComponentInstance } from './types.ts'
import type { SceneWireSpec } from './circuitGraph.ts'
import { componentRegistry } from './componentRegistry.ts'
import { normalizePinId } from './esp32Pinout.ts'

export type SandboxGpioMode = 'LOW' | 'HIGH' | 'BLINK' | 'PWM'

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
  connectedGpios: ConnectedGpioSummary[]
  anyActive: boolean
  onboardLed: boolean
  statusSummary: string
  activeAngle: number
  activeFrequency: number
}

export interface SandboxTemplate {
  id: 'blank' | 'traffic-light' | 'alarm-buzzer' | 'servo-indicator'
  name: string
  badge: string
  description: string
  components: ComponentInstance[]
  wires: SceneWireSpec[]
  defaultGpioModes: Record<string, SandboxGpioMode>
  defaultGpioPwm: Record<string, number>
}

const BB_Y = 0.46

function makeBaseBench(): ComponentInstance[] {
  return [
    {
      id: 'esp32-1',
      definitionId: 'esp32',
      transform: { position: { x: -4.2, y: 0, z: 0.4 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
      properties: {},
    },
    {
      id: 'bb-1',
      definitionId: 'breadboard',
      transform: { position: { x: 2.2, y: 0, z: 0.2 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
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
      { id: 'resistor-1', definitionId: 'resistor', transform: { position: { x: 0.4, y: BB_Y, z: 0.65 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 220 } },
      { id: 'resistor-2', definitionId: 'resistor', transform: { position: { x: 2.1, y: BB_Y, z: 0.65 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 220 } },
      { id: 'resistor-3', definitionId: 'resistor', transform: { position: { x: 3.8, y: BB_Y, z: 0.65 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 220 } },
      { id: 'led-1', definitionId: 'led', transform: { position: { x: 0.4, y: BB_Y, z: -0.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { color: '#e8392e', ledIndex: 0 } },
      { id: 'led-2', definitionId: 'led', transform: { position: { x: 2.1, y: BB_Y, z: -0.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { color: '#f59e0b', ledIndex: 1 } },
      { id: 'led-3', definitionId: 'led', transform: { position: { x: 3.8, y: BB_Y, z: -0.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { color: '#22c55e', ledIndex: 0 } },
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
      { id: 'resistor-1', definitionId: 'resistor', transform: { position: { x: 0.6, y: BB_Y, z: 0.65 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 220 } },
      { id: 'led-1', definitionId: 'led', transform: { position: { x: 0.6, y: BB_Y, z: -0.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { color: '#e8392e', ledIndex: 0 } },
      { id: 'buzzer-1', definitionId: 'buzzer', transform: { position: { x: 3.1, y: BB_Y, z: -0.1 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: {} },
    ],
    wires: [
      { id: 'tpl-b1', fromComponentId: 'esp32-1', fromPinId: '18', toComponentId: 'resistor-1', toPinId: 'a', color: '#ea7a28', lift: 1.45 },
      { id: 'tpl-b2', fromComponentId: 'resistor-1', fromPinId: 'b', toComponentId: 'led-1', toPinId: 'anode', color: '#ea7a28', lift: 0.55 },
      { id: 'tpl-b3', fromComponentId: 'esp32-1', fromPinId: '25', toComponentId: 'buzzer-1', toPinId: 'pos', color: '#825bc4', lift: 1.85 },
      { id: 'tpl-b4', fromComponentId: 'esp32-1', fromPinId: 'GND', toComponentId: 'bb-1', toPinId: 'top_neg1', color: '#2c3138', lift: 1.05 },
      { id: 'tpl-b5', fromComponentId: 'led-1', fromPinId: 'cathode', toComponentId: 'bb-1', toPinId: 'top_neg5', color: '#2c3138', lift: 0.55 },
      { id: 'tpl-b6', fromComponentId: 'buzzer-1', fromPinId: 'neg', toComponentId: 'bb-1', toPinId: 'top_neg18', color: '#2c3138', lift: 0.6 },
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
      { id: 'resistor-1', definitionId: 'resistor', transform: { position: { x: 0.6, y: BB_Y, z: 0.65 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { ohms: 220 } },
      { id: 'led-1', definitionId: 'led', transform: { position: { x: 0.6, y: BB_Y, z: -0.35 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { color: '#22c55e', ledIndex: 0 } },
      { id: 'servo-1', definitionId: 'servo', transform: { position: { x: 2.2, y: 0, z: -2.65 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, properties: { mode: 'gate' } },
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
]

function breadboardNetKey(compId: string, pinId: string): string {
  if (pinId.startsWith('top_neg')) return `${compId}:rail_top_neg`
  if (pinId.startsWith('top_pos')) return `${compId}:rail_top_pos`
  if (pinId.startsWith('bot_neg')) return `${compId}:rail_bot_neg`
  if (pinId.startsWith('bot_pos')) return `${compId}:rail_bot_pos`
  const match = /^([a-j])(\d+)$/i.exec(pinId)
  if (match) {
    const half = match[1].toLowerCase() <= 'e' ? 'top' : 'bot'
    return `${compId}:col_${match[2]}_${half}`
  }
  return `${compId}:${pinId}`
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
): SandboxLiveEvaluation {
  const compMap = new Map(components.map((c) => [c.id, c]))
  const uf = new UnionFind()

  for (const w of wires) {
    const a = compMap.get(w.fromComponentId)
    const b = compMap.get(w.toComponentId)
    if (!a || !b) continue
    uf.union(pinNodeKey(a, w.fromPinId), pinNodeKey(b, w.toPinId))
  }

  // Also build a signal-propagation UF that bridges series resistors (a <-> b) so GPIO -> R -> LED resolves cleanly
  const signalUf = new UnionFind()
  for (const w of wires) {
    const a = compMap.get(w.fromComponentId)
    const b = compMap.get(w.toComponentId)
    if (!a || !b) continue
    signalUf.union(pinNodeKey(a, w.fromPinId), pinNodeKey(b, w.toPinId))
  }

  // Track lowest series resistor value per bridged net
  const resistorOhmsByRoot = new Map<string, number>()
  for (const c of components) {
    if (c.definitionId === 'resistor') {
      const aKey = `${c.id}:a`
      const bKey = `${c.id}:b`
      signalUf.union(aKey, bKey)
      const root = signalUf.find(aKey)
      const ohms = Number(c.properties.ohms ?? 220)
      resistorOhmsByRoot.set(root, ohms)
    }
  }

  const esp = components.find((c) => c.definitionId === 'esp32')
  const gndRoots = new Set<string>()
  const vccRoots = new Set<string>()
  const gpioRoots = new Map<string, string>() // pinNum -> signalUf root
  const connectedPins = new Set<string>()

  if (esp) {
    for (const g of ['GND', 'GND_L', 'GND_R']) {
      gndRoots.add(uf.find(`${esp.id}:${g}`))
      gndRoots.add(signalUf.find(`${esp.id}:${g}`))
    }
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

  const blinkPhase = Math.floor(elapsedMs / 500) % 2 === 0

  const isGpioHigh = (pin: string): { high: boolean; intensity: number; duty: number } => {
    if (!running || !safeToPower) return { high: false, intensity: 0, duty: 0 }
    const mode = gpioModes[pin] ?? 'HIGH'
    const duty = Math.max(0, Math.min(100, gpioPwm[pin] ?? 50))
    if (mode === 'LOW') return { high: false, intensity: 0, duty: 0 }
    if (mode === 'HIGH') return { high: true, intensity: 1, duty: 100 }
    if (mode === 'BLINK') return { high: blinkPhase, intensity: blinkPhase ? 1 : 0, duty: blinkPhase ? 100 : 0 }
    // PWM
    return { high: duty > 0, intensity: duty / 100, duty }
  }

  const findDrivingGpioForRoot = (root: string): string | null => {
    for (const [pin, r] of gpioRoots.entries()) {
      if (r === root) return pin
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

  for (const c of components) {
    if (c.definitionId === 'esp32' || c.definitionId === 'breadboard' || c.definitionId === 'resistor') continue

    const label = componentRegistry.get(c.definitionId)?.shortLabel ?? c.definitionId

    if (c.definitionId === 'led') {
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
        frequency = energized ? Math.round(320 + drv.duty * 8.8) : 0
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
      const mode = gpioModes[pin] ?? 'HIGH'
      const pwm = gpioPwm[pin] ?? 50
      const drv = isGpioHigh(pin)
      return {
        pin,
        mode,
        pwm,
        isHigh: drv.high,
        targets: gpioTargetMap.get(pin) ?? [],
      }
    })

  const onboardLed = running && safeToPower && (connectedPins.has('2') ? isGpioHigh('2').high : blinkPhase)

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
    connectedGpios,
    anyActive,
    onboardLed,
    statusSummary,
    activeAngle,
    activeFrequency,
  }
}

export function generateSandboxSketch(
  connectedGpios: ConnectedGpioSummary[],
): string {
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

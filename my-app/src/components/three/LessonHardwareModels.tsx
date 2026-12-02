/**
 * LessonHardwareModels — Unified 3D IoT Hardware Renderers for Free IoT Lab & Scene3D
 * Instantiates the EXACT procedural Lesson 3D models from referenceStage/stageEngine.js
 * (identical to all 20 Lessons from https://learn-esp32.vercel.app/), scaled cleanly from
 * millimeters to scene centimeters and aligned 1:1 with componentRegistry.ts & esp32Pinout.ts.
 */

import { useEffect, useMemo, useRef } from 'react'
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { BREADBOARD_LAYOUT } from '../../engine/componentRegistry.ts'
import { ESP32_PIN_LAYOUT, ESP32_VARIANTS, type Esp32PinSpec } from '../../engine/esp32Pinout.ts'
import type { SimulationSnapshot } from '../../engine/simulationEngine.ts'
import type { SandboxComponentLiveState } from '../../engine/sandboxRuntime.ts'
import type { ComponentInstance } from '../../engine/types.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { useSandboxStore } from '../../store/useSandboxStore.ts'
import {
  createBreadboard,
  createBuzzer,
  createDcMotor,
  createEsp32Board,
  createFridge,
  createHBridge,
  createKeypad,
  createLaserModule,
  createLaserReceiver,
  createLcdModule,
  createLdr,
  createLed,
  createMoodLamp,
  createNemaStepper,
  createNeoPixelRing,
  createObstacleCar,
  createObstacleProp,
  createOled,
  createPhone,
  createPotentiometer,
  createRelay,
  createResistor,
  createServo,
  createSolarPanel,
  createStepperArm,
  createStepperDriver,
  createTouchPiano,
  createUltrasonic,
  createWaterPump,
  createWaterTank,
  disposeObject3D,
  drawLcdText,
  drawOledDistance,
  drawPhoneScreen,
  setFridgeDoorAngle,
  setLaserLength,
  setLaserReceiverLit,
  setLedColor,
  setMoodLampRgb,
  setNeoPixel,
  setRelayState,
  setServoAngle,
  setSolarAngle,
  setSolarLight,
  setWaterPumpLamp,
  setWaterTankLevel,
} from './referenceStage/stageEngine.js'

export interface LessonModelProps {
  instance: ComponentInstance
  snapshot: SimulationSnapshot
  selected: boolean
  hovered: boolean
  sandboxLive?: SandboxComponentLiveState
}

/* ── Shared Shadows, Selection Halo & Resistor Band Helpers ─────────────── */

function enableShadows(root: THREE.Object3D, receive = true) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !obj.userData?.noShadow) {
      obj.castShadow = true
      obj.receiveShadow = receive
    }
  })
}

function applyIo2Led(led: THREE.MeshStandardMaterial | undefined, on: boolean) {
  if (!led) return
  led.emissiveIntensity = on ? 1.8 : 0.12
  const glow = led.userData?.glow as THREE.Sprite | undefined
  if (glow && glow.material instanceof THREE.SpriteMaterial) {
    glow.material.opacity = on ? 0.72 : 0
  }
}

function applyLedGlow(model: THREE.Group, color: string, lit: boolean, intensity: number) {
  setLedColor(model, color)
  const light = model.userData?.light as
    | { lens: THREE.MeshStandardMaterial; glow: THREE.Sprite }
    | undefined
  if (!light) return
  light.lens.emissiveIntensity = lit ? 0.3 + intensity * 1.45 : 0.05
  if (light.glow.material instanceof THREE.SpriteMaterial) {
    light.glow.material.opacity = lit ? 0.2 + intensity * 0.65 : 0
  }
}

function applyMoodLampState(model: THREE.Group, on: boolean, intensity: number, r: number, g: number, b: number) {
  const light = model.userData?.light as
    | { lens: THREE.MeshStandardMaterial; glow: THREE.Sprite; base: THREE.Color; hue: THREE.Color }
    | undefined
  if (!light) return
  if (on) {
    setMoodLampRgb(model, Math.max(1, r), Math.max(1, g), Math.max(1, b))
    light.lens.color.copy(light.base).lerp(light.hue, 0.72 * intensity)
    light.lens.emissiveIntensity = 0.25 + 0.75 * intensity
    if (light.glow.material instanceof THREE.SpriteMaterial) {
      light.glow.material.opacity = 0.2 + 0.45 * intensity
    }
  } else {
    light.lens.color.copy(light.base)
    light.lens.emissive.set('#000000')
    light.lens.emissiveIntensity = 0.05
    if (light.glow.material instanceof THREE.SpriteMaterial) {
      light.glow.material.opacity = 0
    }
  }
}

function applyKnobLerp(model: THREE.Group, input: number) {
  const knob = model.userData?.knob as THREE.Object3D | undefined
  if (!knob) return
  const target = ((input / 100) * 2 - 1) * ((135 * Math.PI) / 180)
  knob.rotation.y = THREE.MathUtils.lerp(knob.rotation.y, -target, 0.18)
}

function applyOledSandbox(model: THREE.Group, active: boolean) {
  const scr = model.userData?.screen as
    | { canvas: HTMLCanvasElement; tex: THREE.CanvasTexture }
    | undefined
  if (!scr) return
  const ctx = scr.canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#05070b'
  ctx.fillRect(0, 0, scr.canvas.width, scr.canvas.height)
  ctx.fillStyle = active ? '#38bdf8' : '#7ea8c4'
  ctx.font = '700 28px "JetBrains Mono", monospace'
  ctx.textBaseline = 'top'
  ctx.fillText('ESP32 I2C OLED', 12, 16)
  ctx.fillStyle = '#d8f1ff'
  ctx.font = '700 40px "JetBrains Mono", monospace'
  ctx.fillText(active ? 'SIGNAL OK' : 'STANDBY', 12, 62)
  scr.tex.needsUpdate = true
}

function applyRotorSpin(model: THREE.Group, delta: number, speed: number) {
  const rotor = model.userData?.rotor as THREE.Object3D | undefined
  if (rotor) rotor.rotation.x += delta * speed
}

function applyWheelSpin(model: THREE.Group, delta: number, speed: number) {
  const wheel = model.userData?.wheel as THREE.Object3D | undefined
  if (wheel) wheel.rotation.z -= delta * speed
}

function applyObjectVisibility(obj: THREE.Object3D, visible: boolean) {
  obj.visible = visible
}

function applyPumpIdle(model: THREE.Group, pumping: boolean) {
  setWaterPumpLamp(model, pumping)
  const pump = model.userData?.pump as
    | { body: THREE.Group; fan: THREE.Group; blur: THREE.Mesh }
    | undefined
  if (!pump || pumping) return
  pump.body.position.set(0, 0, 0)
  if (pump.blur.material instanceof THREE.MeshBasicMaterial) {
    pump.blur.material.opacity = 0
  }
}

function applyPumpTick(model: THREE.Group, elapsed: number, delta: number) {
  const pump = model.userData?.pump as
    | { body: THREE.Group; fan: THREE.Group; blur: THREE.Mesh }
    | undefined
  if (!pump) return
  pump.fan.rotation.x += delta * 20
  if (pump.blur.material instanceof THREE.MeshBasicMaterial) {
    pump.blur.material.opacity = 0.38
  }
  pump.body.position.set(Math.sin(elapsed * 55) * 0.14, 0, Math.cos(elapsed * 48) * 0.14)
}

function SelectionRing({ radius = 0.85, visible }: { radius?: number; visible: boolean }) {
  const ref = useRef<THREE.Mesh | null>(null)
  useEffect(() => {
    ref.current?.layers.set(1)
  }, [visible])
  if (!visible) return null
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
      <ringGeometry args={[radius, radius + 0.09, 40]} />
      <meshBasicMaterial color="#f86b1d" transparent opacity={0.78} side={THREE.DoubleSide} />
    </mesh>
  )
}

function ohmsToStageBands(ohms: number): [string, string, string, string] {
  const val = Math.max(10, Math.round(ohms))
  if (val === 220) return ['red', 'red', 'brown', 'gold']
  if (val === 330) return ['orange', 'orange', 'brown', 'gold']
  if (val === 1000) return ['brown', 'black', 'red', 'gold']
  if (val === 4700) return ['yellow', 'violet', 'red', 'gold']
  if (val === 10000) return ['brown', 'black', 'orange', 'gold']
  if (val === 470) return ['yellow', 'orange', 'brown', 'gold']
  const digits = ['black', 'brown', 'red', 'orange', 'yellow', 'yellow', 'orange', 'red', 'brown', 'black']
  const str = String(val)
  const d1 = digits[Number(str[0]) || 1]
  const d2 = digits[Number(str[1]) || 0]
  const mult = Math.max(0, Math.min(4, str.length - 2))
  return [d1, d2, digits[mult], 'gold']
}

/* ── External Pin-Number Pill Strips for ESP32 in Sandbox Wiring Mode ───── */

function shortPinLabel(pin: Esp32PinSpec, variantId: string): string {
  if (pin.id === 'GND_L' || pin.id === 'GND') return 'GND'
  if (pin.id === 'VIN') return variantId === 'esp32-c3' ? '5V' : 'VIN'
  if (pin.id === '3V3') return '3V3'
  if (pin.id === 'EN') return 'EN'
  if (pin.label.startsWith('TX')) return 'TX'
  if (pin.label.startsWith('RX')) return 'RX'
  if (pin.gpio !== undefined) return String(pin.gpio)
  return pin.id
}

function pinBadgeColors(pin: Esp32PinSpec): { bg: string; border: string; fg: string } {
  if (pin.capabilities.includes('power')) {
    return { bg: '#d93829', border: '#7f1d1d', fg: '#ffffff' }
  }
  if (pin.capabilities.includes('ground')) {
    return { bg: '#1e293b', border: '#0f172a', fg: '#ffffff' }
  }
  if (pin.id === 'EN' || pin.label.startsWith('TX') || pin.label.startsWith('RX')) {
    return { bg: '#4338ca', border: '#1e1b4b', fg: '#ffffff' }
  }
  return { bg: '#fffdf8', border: '#192030', fg: '#0f172a' }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function makePinStripTex(
  pins: Esp32PinSpec[],
  side: 'left' | 'right',
  variantId: string,
): THREE.CanvasTexture {
  const w = 1024
  const h = 210
  const scale = 2
  const canvas = document.createElement('canvas')
  canvas.width = w * scale
  canvas.height = h * scale
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  ctx.clearRect(0, 0, w, h)

  const pcbEdgeY = side === 'right' ? h - 3 : 3
  const innerRowY = side === 'right' ? h - 59 : 59
  const outerRowY = side === 'right' ? 52 : h - 52
  const pillW = 86
  const pillH = 66
  const leftEdgeX = ESP32_PIN_LAYOUT.offsetX - ESP32_PIN_LAYOUT.stripWidth / 2

  for (const pin of pins) {
    const worldX = ESP32_PIN_LAYOUT.startX + pin.row * ESP32_PIN_LAYOUT.pitch
    const px = ((worldX - leftEdgeX) / ESP32_PIN_LAYOUT.stripWidth) * w
    const isOuter = pin.row % 2 === 1
    const targetY = isOuter ? outerRowY : innerRowY
    const colors = pinBadgeColors(pin)

    ctx.strokeStyle = isOuter ? 'rgba(25, 32, 48, 0.58)' : 'rgba(25, 32, 48, 0.82)'
    ctx.lineWidth = 3.2
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(px, pcbEdgeY)
    ctx.lineTo(px, targetY)
    ctx.stroke()

    ctx.fillStyle = colors.bg === '#fffdf8' ? '#192030' : colors.bg
    ctx.beginPath()
    ctx.arc(px, pcbEdgeY, 5, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const pin of pins) {
    const worldX = ESP32_PIN_LAYOUT.startX + pin.row * ESP32_PIN_LAYOUT.pitch
    const px = ((worldX - leftEdgeX) / ESP32_PIN_LAYOUT.stripWidth) * w
    const cy = pin.row % 2 === 1 ? outerRowY : innerRowY
    const text = shortPinLabel(pin, variantId)
    const colors = pinBadgeColors(pin)
    const rx = px - pillW / 2
    const ry = cy - pillH / 2

    ctx.fillStyle = 'rgba(20, 26, 44, 0.16)'
    drawRoundedRect(ctx, rx + 2, ry + 3.5, pillW, pillH, 14)
    ctx.fill()

    ctx.fillStyle = colors.bg
    drawRoundedRect(ctx, rx, ry, pillW, pillH, 14)
    ctx.fill()
    ctx.strokeStyle = colors.border
    ctx.lineWidth = 3.8
    ctx.stroke()

    const fontSize = text.length >= 3 ? 34 : 43
    ctx.fillStyle = colors.fg
    ctx.font = `800 ${fontSize}px "IBM Plex Mono", "Barlow Semi Condensed", sans-serif`
    ctx.fillText(text, px, cy + 1)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 16
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.needsUpdate = true
  return tex
}

/* ── 1. ESP32-WROOM-32 DevKit (Exact Lesson createEsp32Board) ───────────── */

export function LessonEsp32Model({ snapshot, selected, hovered }: LessonModelProps) {
  const { gl } = useThree()
  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const variant = ESP32_VARIANTS[boardVariant]
  const io2On = Boolean(snapshot.running && snapshot.onboardLed)
  const rightStripRef = useRef<THREE.Mesh | null>(null)
  const leftStripRef = useRef<THREE.Mesh | null>(null)

  const board = useMemo(() => {
    const built = createEsp32Board(gl)
    enableShadows(built.root, false)
    return built
  }, [gl])

  useEffect(() => {
    return () => disposeObject3D(board.root)
  }, [board])

  useEffect(() => {
    applyIo2Led(board.leds?.LED, io2On)
  }, [board, io2On])

  const leftPins = useMemo(
    () => variant.pins.filter((p) => p.side === 'left').sort((a, b) => a.row - b.row),
    [variant],
  )
  const rightPins = useMemo(
    () => variant.pins.filter((p) => p.side === 'right').sort((a, b) => a.row - b.row),
    [variant],
  )

  const rightStripTex = useMemo(
    () => makePinStripTex(rightPins, 'right', variant.id),
    [rightPins, variant.id],
  )
  const leftStripTex = useMemo(
    () => makePinStripTex(leftPins, 'left', variant.id),
    [leftPins, variant.id],
  )

  useEffect(() => {
    return () => {
      rightStripTex.dispose()
      leftStripTex.dispose()
    }
  }, [rightStripTex, leftStripTex])

  useEffect(() => {
    rightStripRef.current?.layers.set(1)
    leftStripRef.current?.layers.set(1)
  }, [boardVariant, sandboxMode])

  return (
    <group>
      <primitive
        object={board.root}
        position={[ESP32_PIN_LAYOUT.offsetX, ESP32_PIN_LAYOUT.offsetY, 0]}
        rotation={[0, Math.PI / 2, 0]}
        scale={ESP32_PIN_LAYOUT.scale}
      />

      {sandboxMode && (
        <>
          <mesh
            ref={rightStripRef}
            position={[ESP32_PIN_LAYOUT.offsetX, 0.22, -ESP32_PIN_LAYOUT.stripCenterZ]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={4}
          >
            <planeGeometry args={[ESP32_PIN_LAYOUT.stripWidth, ESP32_PIN_LAYOUT.stripDepth]} />
            <meshBasicMaterial map={rightStripTex} transparent alphaTest={0.02} depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh
            ref={leftStripRef}
            position={[ESP32_PIN_LAYOUT.offsetX, 0.22, ESP32_PIN_LAYOUT.stripCenterZ]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={4}
          >
            <planeGeometry args={[ESP32_PIN_LAYOUT.stripWidth, ESP32_PIN_LAYOUT.stripDepth]} />
            <meshBasicMaterial map={leftStripTex} transparent alphaTest={0.02} depthWrite={false} toneMapped={false} />
          </mesh>
        </>
      )}

      <SelectionRing radius={3.2} visible={selected || hovered} />
    </group>
  )
}

/* ── 2. Solderless Breadboard (Exact Lesson createBreadboard) ───────────── */

export function LessonBreadboardModel({ selected, hovered }: LessonModelProps) {
  const model = useMemo(() => {
    const g = createBreadboard()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  return (
    <group>
      {/* Exact 1:1 uniform Lessons scale (0.108 mm -> scene units, identical to Lesson ESP32) */}
      <primitive
        object={model}
        position={[0, BREADBOARD_LAYOUT.offsetY, 0]}
        scale={BREADBOARD_LAYOUT.scale}
      />
      <SelectionRing radius={4.3} visible={selected || hovered} />
    </group>
  )
}

/* ── 3. 5 mm LED (Exact Lesson createLed) ───────────────────────────────── */

export function LessonLedModel({ instance, snapshot, selected, hovered, sandboxLive }: LessonModelProps) {
  const ledColorOverrides = useSimulatorStore((s) => s.ledColorOverrides)
  const baseColor = String(instance.properties.color ?? '#e8392e')
  const color = ledColorOverrides[instance.id] ?? baseColor
  const ledIdx = Number(instance.properties.ledIndex ?? 0)
  const lit = sandboxLive
    ? sandboxLive.energized
    : Boolean(snapshot.running && (snapshot.leds[ledIdx] ?? snapshot.active))
  const intensity = sandboxLive ? sandboxLive.intensity : lit ? 1 : 0

  const model = useMemo(() => {
    const g = createLed('#e8392e', { height: 7 })
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useEffect(() => {
    applyLedGlow(model, color, lit, intensity)
  }, [model, color, lit, intensity])

  return (
    <group>
      {/* Uniform 0.108 scale: legs at ±1.27 mm * 0.108 = ±0.1372 (exact 1 breadboard column pitch!) */}
      <primitive object={model} scale={BREADBOARD_LAYOUT.scale} />
      <SelectionRing radius={0.44} visible={selected || hovered} />
    </group>
  )
}

/* ── 4. RGB LED / Mood Lamp (Exact Lesson createMoodLamp) ───────────────── */

export function LessonRgbLedModel({ snapshot, selected, hovered, sandboxLive }: LessonModelProps) {
  const on = sandboxLive ? sandboxLive.energized : Boolean(snapshot.running && snapshot.active)
  const intensity = sandboxLive ? sandboxLive.intensity : on ? 1 : 0

  const model = useMemo(() => {
    const g = createMoodLamp()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useEffect(() => {
    const tmp = new THREE.Color(sandboxLive ? '#d946ef' : snapshot.color || '#d946ef')
    const r = Math.round(tmp.r * 255)
    const g = Math.round(tmp.g * 255)
    const b = Math.round(tmp.b * 255)
    applyMoodLampState(model, on, intensity, r, g, b)
  }, [model, on, intensity, sandboxLive, snapshot.color])

  return (
    <group>
      <primitive object={model} position={[0, 0, -0.15]} rotation={[0, -Math.PI / 2, 0]} scale={0.052} />
      <SelectionRing radius={0.78} visible={selected || hovered} />
    </group>
  )
}

/* ── 5. Axial Resistor (Exact Lesson createResistor) ────────────────────── */

export function LessonResistorModel({ instance, selected, hovered }: LessonModelProps) {
  const ohms = Number(instance.properties.ohms ?? 220)
  const bandsKey = ohmsToStageBands(ohms).join(',')

  const model = useMemo(() => {
    const bands = bandsKey.split(',') as [string, string, string, string]
    const g = createResistor(bands, 10.16, { lift: 3.4, name: `${ohms} Ω resistor` })
    enableShadows(g, true)
    return g
  }, [bandsKey, ohms])

  useEffect(() => () => disposeObject3D(model), [model])

  return (
    <group>
      {/* Uniform 0.108 scale: span 10.16 mm * 0.108 = 1.0973 -> leads at ±0.5486 (exact 4 breadboard columns!) */}
      <primitive object={model} scale={BREADBOARD_LAYOUT.scale} />
      <SelectionRing radius={0.62} visible={selected || hovered} />
    </group>
  )
}

/* ── 6. 10 kΩ Rotary Potentiometer (Exact Lesson createPotentiometer) ───── */

export function LessonPotentiometerModel({ snapshot, selected, hovered }: LessonModelProps) {
  const setInput = useSimulatorStore((s) => s.setInput)

  const model = useMemo(() => {
    const g = createPotentiometer()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useFrame(() => {
    applyKnobLerp(model, snapshot.input)
  })

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    const next = (Math.round(snapshot.input / 15) * 15 + 15) % 105
    setInput(Math.min(100, next))
  }

  return (
    <group onClick={onClick}>
      <primitive object={model} rotation={[0, Math.PI, 0]} scale={0.072} />
      <SelectionRing radius={0.82} visible={selected || hovered} />
    </group>
  )
}

/* ── 7. Light Sensor / LDR (Exact Lesson createLdr) ─────────────────────── */

export function LessonLdrModel({ selected, hovered }: LessonModelProps) {
  const model = useMemo(() => {
    const g = createLdr()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  return (
    <group>
      <primitive object={model} scale={0.072} />
      <SelectionRing radius={0.78} visible={selected || hovered} />
    </group>
  )
}

/* ── 8. HC-SR04P Ultrasonic Sensor (Exact Lesson createUltrasonic) ──────── */

export function LessonUltrasonicModel({ selected, hovered }: LessonModelProps) {
  const model = useMemo(() => {
    const g = createUltrasonic({ withLabel: true })
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  return (
    <group>
      {/* Rotated +90° on X just like BoardStage so transducers face forward and pins drop to y=0 */}
      <primitive object={model} position={[0, 1.04, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.064} />
      <SelectionRing radius={1.25} visible={selected || hovered} />
    </group>
  )
}

/* ── 9. 0.96" I2C OLED Display (Exact Lesson createOled) ────────────────── */

export function LessonOledModel({ snapshot, selected, hovered, sandboxLive }: LessonModelProps) {
  const model = useMemo(() => {
    const g = createOled({ big: false })
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  const active = sandboxLive ? sandboxLive.energized : snapshot.running
  const distCm = Math.round(snapshot.distance || 24)

  useEffect(() => {
    if (sandboxLive) {
      applyOledSandbox(model, active)
      return
    }
    drawOledDistance(model, active ? distCm : 24, 50)
  }, [model, active, distCm, sandboxLive])

  return (
    <group>
      <primitive object={model} scale={0.068} />
      <SelectionRing radius={1.1} visible={selected || hovered} />
    </group>
  )
}

/* ── 10. 16×2 I2C LCD Module (Lesson-Styled createLcdModule) ────────────── */

export function LessonLcdModel({ snapshot, selected, hovered, sandboxLive }: LessonModelProps) {
  const model = useMemo(() => {
    const g = createLcdModule()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  const active = sandboxLive ? sandboxLive.energized : snapshot.active

  useEffect(() => {
    if (sandboxLive) {
      drawLcdText(model, active ? 'ESP32 LAB LIVE' : 'I2C LCD 16x2', active ? 'POWERED · 0x27' : 'READY TO WIRE', active)
    } else {
      drawLcdText(
        model,
        snapshot.active ? 'ACCESS GRANTED' : 'ENTER PIN CODE',
        snapshot.active ? 'LOCK: OPEN' : `PIN: ${(snapshot.code || '').padEnd(4, '_')}`,
        snapshot.active,
      )
    }
  }, [model, active, sandboxLive, snapshot.active, snapshot.code])

  return (
    <group>
      <primitive object={model} scale={0.056} />
      <SelectionRing radius={1.45} visible={selected || hovered} />
    </group>
  )
}

/* ── 11. SG90 Micro Servo (Exact Lesson createServo) ────────────────────── */

export function LessonServoModel({ snapshot, selected, hovered, sandboxLive }: LessonModelProps) {
  const currentAngleRef = useRef(90)
  const targetAngle = sandboxLive
    ? sandboxLive.angle !== undefined
      ? sandboxLive.angle
      : sandboxLive.energized
        ? 145
        : 20
    : snapshot.angle

  const model = useMemo(() => {
    const g = createServo()
    enableShadows(g, true)
    setServoAngle(g, 90)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useFrame(() => {
    currentAngleRef.current = THREE.MathUtils.lerp(currentAngleRef.current, targetAngle, 0.16)
    setServoAngle(model, currentAngleRef.current)
  })

  return (
    <group>
      <primitive object={model} scale={0.066} />
      <SelectionRing radius={0.95} visible={selected || hovered} />
    </group>
  )
}

/* ── 12. NEMA 17 Stepper Motor + A4988 Driver (Exact Lesson 19 Models) ──── */

export function LessonStepperModel({ snapshot, selected, hovered, sandboxLive }: LessonModelProps) {
  const active = sandboxLive ? sandboxLive.energized : Boolean(snapshot.running && snapshot.active)
  const speed = sandboxLive ? Math.max(0.4, sandboxLive.intensity) * 2.6 : active ? 2.0 : 0

  const model = useMemo(() => {
    const group = new THREE.Group()
    const motor = createNemaStepper()
    motor.position.set(4, 0, -4)
    const driver = createStepperDriver()
    driver.position.set(-22, 0, 14)
    group.add(motor, driver)
    group.userData.rotor = motor.userData.rotor
    enableShadows(group, true)
    return group
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useFrame((_, delta) => {
    if (!active) return
    applyRotorSpin(model, delta, speed)
  })

  return (
    <group>
      <primitive object={model} scale={0.044} />
      <SelectionRing radius={1.05} visible={selected || hovered} />
    </group>
  )
}

/* ── 13. TT Gearmotor & Wheel (Exact Lesson createDcMotor) ──────────────── */

export function LessonDcMotorModel({ snapshot, selected, hovered, sandboxLive }: LessonModelProps) {
  const active = sandboxLive
    ? sandboxLive.energized
    : Boolean(snapshot.running && snapshot.speed > 0)
  const speed = sandboxLive
    ? sandboxLive.energized
      ? Math.max(0.35, sandboxLive.intensity) * 9.5
      : 0
    : snapshot.running
      ? (snapshot.speed / 100) * 10
      : 0

  const model = useMemo(() => {
    const g = createDcMotor()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useFrame((_, delta) => {
    if (!active) return
    applyWheelSpin(model, delta, speed)
  })

  return (
    <group>
      <primitive object={model} position={[0.25, 0, -0.35]} scale={0.046} />
      <SelectionRing radius={1.3} visible={selected || hovered} />
    </group>
  )
}

/* ── 14. L9110S H-Bridge Motor Driver (Exact Lesson createHBridge) ──────── */

export function LessonHBridgeModel({ selected, hovered }: LessonModelProps) {
  const model = useMemo(() => {
    const g = createHBridge()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  return (
    <group>
      <primitive object={model} scale={0.064} />
      <SelectionRing radius={1.05} visible={selected || hovered} />
    </group>
  )
}

/* ── 15. Laser / IR Break-Beam Sensor Pair (Exact Lesson Nm + Rm) ───────── */

export function LessonIrSensorModel({ snapshot, selected, hovered, sandboxLive }: LessonModelProps) {
  const setInput = useSimulatorStore((s) => s.setInput)
  const blocked = sandboxLive ? sandboxLive.energized : snapshot.active

  const { group, laser, receiver, car } = useMemo(() => {
    const root = new THREE.Group()
    const emitter = createLaserModule()
    emitter.position.set(0, 0, 18)
    const rx = createLaserReceiver()
    rx.position.set(0, 0, -18)
    const carProp = createObstacleCar()
    carProp.scale.setScalar(0.7)
    carProp.rotation.y = Math.PI / 2
    carProp.position.set(0, 0, 0)
    carProp.visible = false
    root.add(emitter, rx, carProp)
    enableShadows(root, true)
    return { group: root, laser: emitter, receiver: rx, car: carProp }
  }, [])

  useEffect(() => () => disposeObject3D(group), [group])

  useEffect(() => {
    setLaserLength(laser, blocked ? 14 : 36)
    setLaserReceiverLit(receiver, !blocked)
    applyObjectVisibility(car, blocked)
  }, [laser, receiver, car, blocked])

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    setInput(blocked ? 0 : 100)
  }

  return (
    <group onClick={onClick}>
      <primitive object={group} scale={0.048} />
      <SelectionRing radius={1.25} visible={selected || hovered} />
    </group>
  )
}

/* ── 16. 1-Channel 5V Relay Module (Exact Lesson createRelay) ───────────── */

export function LessonRelayModel({ snapshot, selected, hovered, sandboxLive }: LessonModelProps) {
  const active = sandboxLive ? sandboxLive.energized : Boolean(snapshot.running && snapshot.active)

  const model = useMemo(() => {
    const g = createRelay()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useEffect(() => {
    setRelayState(model, active)
  }, [model, active])

  return (
    <group>
      <primitive object={model} scale={0.048} />
      <SelectionRing radius={1.1} visible={selected || hovered} />
    </group>
  )
}

/* ── 17. Water Pump (Exact Lesson createWaterPump) ──────────────────────── */

export function LessonWaterPumpModel({ snapshot, selected, hovered, sandboxLive }: LessonModelProps) {
  const pumping = sandboxLive
    ? sandboxLive.energized
    : Boolean(snapshot.running && snapshot.active)

  const model = useMemo(() => {
    const g = createWaterPump()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useEffect(() => {
    applyPumpIdle(model, pumping)
  }, [model, pumping])

  useFrame(({ clock }, delta) => {
    if (!pumping) return
    applyPumpTick(model, clock.elapsedTime, delta)
  })

  return (
    <group>
      <primitive object={model} scale={0.046} />
      <SelectionRing radius={1.2} visible={selected || hovered} />
    </group>
  )
}

/* ── 18. 3×4 Matrix Keypad (Exact Lesson createKeypad) ──────────────────── */

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']

export function LessonKeypadModel({ snapshot, selected, hovered }: LessonModelProps) {
  const pressDigit = useSimulatorStore((s) => s.pressKeypadDigit)

  const model = useMemo(() => {
    const g = createKeypad()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useEffect(() => {
    const keys = model.userData?.keys as Array<{ tile: THREE.Group; y0: number }> | undefined
    if (!keys) return
    keys.forEach((k, idx) => {
      const pressed = snapshot.running && snapshot.code.includes(KEYPAD_DIGITS[idx])
      k.tile.position.y = k.y0 - (pressed ? 0.7 : 0)
    })
  }, [model, snapshot.running, snapshot.code])

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    const idx = e.object.userData?.keyIndex
    if (typeof idx === 'number') {
      e.stopPropagation()
      const keyChar = KEYPAD_DIGITS[idx]
      if (/^\d$/.test(keyChar)) pressDigit(keyChar)
    }
  }

  return (
    <group onClick={onClick}>
      <primitive object={model} scale={0.048} />
      <SelectionRing radius={1.35} visible={selected || hovered} />
    </group>
  )
}

/* ── 19. Sun-Tracking Solar Panel (Exact Lesson createSolarPanel) ───────── */

export function LessonSolarPanelModel({ snapshot, selected, hovered, sandboxLive }: LessonModelProps) {
  const currentAngleRef = useRef(90)
  const targetAngle = sandboxLive?.angle ?? snapshot.angle

  const model = useMemo(() => {
    const g = createSolarPanel()
    enableShadows(g, true)
    setSolarAngle(g, 90)
    setSolarLight(g, 0.85, 0.85, 0.7)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useFrame(() => {
    currentAngleRef.current = THREE.MathUtils.lerp(currentAngleRef.current, targetAngle, 0.14)
    setSolarAngle(model, currentAngleRef.current)
    const bright = sandboxLive ? (sandboxLive.energized ? 0.95 : 0.45) : 0.85
    setSolarLight(model, bright, bright, bright)
  })

  return (
    <group>
      <primitive object={model} position={[0, 0, -0.25]} scale={0.044} />
      <SelectionRing radius={1.3} visible={selected || hovered} />
    </group>
  )
}

/* ── 20. Passive Piezo Buzzer (Exact Lesson createBuzzer) ───────────────── */

export function LessonBuzzerModel({ snapshot, selected, hovered, sandboxLive }: LessonModelProps) {
  const waveRef = useRef<THREE.Mesh | null>(null)
  const buzzing = sandboxLive
    ? sandboxLive.energized
    : Boolean(snapshot.running && (snapshot.frequency ?? 0) > 0)

  const model = useMemo(() => {
    const g = createBuzzer()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useEffect(() => {
    waveRef.current?.layers.set(1)
  }, [buzzing])

  useFrame(({ clock }) => {
    if (!waveRef.current || !buzzing) return
    const p = (clock.elapsedTime * 2.8) % 1
    const s = 0.65 + p * 1.45
    waveRef.current.scale.set(s, s, 1)
    const mat = waveRef.current.material as THREE.MeshBasicMaterial
    mat.opacity = (1 - p) * 0.78
  })

  return (
    <group>
      <primitive object={model} position={[0, 0.03, 0]} scale={0.072} />
      {buzzing && (
        <mesh ref={waveRef} position={[0, 0.88, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, 0.5, 32]} />
          <meshBasicMaterial color="#f86b1d" transparent opacity={0.75} side={THREE.DoubleSide} />
        </mesh>
      )}
      <SelectionRing radius={0.68} visible={selected || hovered} />
    </group>
  )
}

/* ── 21. Magnetic Reed Switch & Fridge (Exact Lesson createFridge) ──────── */

export function LessonReedSwitchModel({ snapshot, selected, hovered, sandboxLive }: LessonModelProps) {
  const setInput = useSimulatorStore((s) => s.setInput)
  const isOpen = sandboxLive ? sandboxLive.energized : snapshot.active
  const angleRef = useRef(0)

  const model = useMemo(() => {
    const g = createFridge()
    enableShadows(g, true)
    setFridgeDoorAngle(g, 0)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useFrame(() => {
    const target = isOpen ? 58 : 0
    angleRef.current = THREE.MathUtils.lerp(angleRef.current, target, 0.14)
    setFridgeDoorAngle(model, angleRef.current)
  })

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    setInput(isOpen ? 0 : 100)
  }

  return (
    <group onClick={onClick}>
      <primitive object={model} scale={0.044} />
      <SelectionRing radius={1.25} visible={selected || hovered} />
    </group>
  )
}

/* ── 22. 12-LED WS2812B NeoPixel Ring (Exact Lesson createNeoPixelRing) ─── */

export function LessonNeoPixelRingModel({ snapshot, selected, hovered, sandboxLive }: LessonModelProps) {
  const active = sandboxLive ? sandboxLive.energized : Boolean(snapshot.running)
  const colorObj = useMemo(() => new THREE.Color(), [])

  const model = useMemo(() => {
    const g = createNeoPixelRing()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useFrame(({ clock }) => {
    const count = 12
    const litCount = sandboxLive
      ? sandboxLive.energized
        ? Math.max(1, Math.round(sandboxLive.intensity * count))
        : 0
      : active
        ? Math.max(1, Math.round((snapshot.input / 100) * count))
        : 0

    for (let i = 0; i < count; i++) {
      if (i < litCount) {
        const hue = ((i / count) + (active ? clock.elapsedTime * 0.15 : 0)) % 1
        colorObj.setHSL(hue, 0.9, 0.55)
        setNeoPixel(model, i, colorObj, 0.9)
      } else {
        setNeoPixel(model, i, null, 0)
      }
    }
  })

  return (
    <group>
      <primitive object={model} position={[0, 0.16, 0]} scale={0.062} />
      <SelectionRing radius={1.25} visible={selected || hovered} />
    </group>
  )
}

/* ── 23. Capacitive Touch Pads (Exact Lesson createTouchPiano) ──────────── */

export function LessonTouchPadModel({ snapshot, selected, hovered }: LessonModelProps) {
  const setInput = useSimulatorStore((s) => s.setInput)

  const model = useMemo(() => {
    const g = createTouchPiano()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useEffect(() => {
    const keys = model.userData?.keys as
      | Array<{ tile: THREE.Group; y0: number; pad?: THREE.MeshStandardMaterial }>
      | undefined
    if (!keys) return
    keys.forEach((k, idx) => {
      const lit = snapshot.running && snapshot.active && snapshot.note === (idx % 4) + 1
      k.tile.position.y = k.y0 - (lit ? 0.8 : 0)
      if (k.pad) k.pad.emissiveIntensity = lit ? 0.85 : 0.02
    })
  }, [model, snapshot.running, snapshot.active, snapshot.note])

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    const idx = e.object.userData?.keyIndex
    if (typeof idx === 'number') {
      e.stopPropagation()
      const note = (idx % 4) + 1
      setInput(snapshot.note === note ? 0 : note)
    }
  }

  return (
    <group onClick={onClick}>
      <primitive object={model} scale={0.044} />
      <SelectionRing radius={1.7} visible={selected || hovered} />
    </group>
  )
}

/* ── 24. Wireless Phone Controller (Exact Lesson createPhone) ───────────── */

export function LessonPhoneModel({ instance, snapshot, selected, hovered }: LessonModelProps) {
  const setInput = useSimulatorStore((s) => s.setInput)
  const mode = String(instance.properties.mode ?? 'wifi')
  const on = snapshot.running && snapshot.active

  const model = useMemo(() => {
    const g = createPhone()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useEffect(() => {
    drawPhoneScreen(model, {
      mode: mode === 'bluetooth' ? 'bt' : 'wifi',
      online: true,
      lit: on,
      name: mode === 'bluetooth' ? 'ESP32-BT' : 'ESP32-Lab',
      lines: [
        [on ? 'ON' : 'OFF', true],
        [on ? 'LED ON' : 'READY', false],
      ],
    })
  }, [model, mode, on])

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    setInput(snapshot.input >= 50 ? 0 : 100)
  }

  return (
    <group onClick={onClick}>
      <primitive object={model} scale={0.062} />
      <SelectionRing radius={1.25} visible={selected || hovered} />
    </group>
  )
}

/* ── 25. Linear Stepper Pick-and-Place Arm (Exact Lesson createStepperArm) */

export function LessonRobotArmModel({ selected, hovered }: LessonModelProps) {
  const model = useMemo(() => {
    const g = createStepperArm()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  return (
    <group>
      <primitive object={model} position={[1.4, 0, 0]} scale={0.024} />
      <SelectionRing radius={1.65} visible={selected || hovered} />
    </group>
  )
}

/* ── 26. Water Tank & Level Prop (Exact Lesson createWaterTank) ─────────── */

export function LessonPlantPotModel({ snapshot, selected, hovered }: LessonModelProps) {
  const model = useMemo(() => {
    const g = createWaterTank()
    enableShadows(g, true)
    return g
  }, [])

  useEffect(() => () => disposeObject3D(model), [model])

  useEffect(() => {
    const level = Math.max(0.1, Math.min(0.95, snapshot.input / 100))
    setWaterTankLevel(model, level)
  }, [model, snapshot.input])

  return (
    <group>
      <primitive object={model} scale={0.044} />
      <SelectionRing radius={1.15} visible={selected || hovered} />
    </group>
  )
}

/* ── 27. Ultrasonic Target Obstacle / Car (Exact Lesson createObstacleProp) */

export function LessonObstacleModel({ instance, selected, hovered }: LessonModelProps) {
  const kind = (instance.properties.kind as 'car' | 'box' | 'ball' | 'wall' | undefined) ?? 'car'

  const model = useMemo(() => {
    const g = createObstacleProp(kind)
    enableShadows(g, true)
    return g
  }, [kind])

  useEffect(() => () => disposeObject3D(model), [model])

  return (
    <group>
      <primitive object={model} scale={0.052} />
      <SelectionRing radius={0.95} visible={selected || hovered} />
    </group>
  )
}

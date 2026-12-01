/**
 * Reusable 3D IoT Component Library (Three.js / React Three Fiber)
 * Implements procedural, shadow-casting, simulation-driven 3D models for all 23+ components.
 * Uses InstancedMesh for repeated pins/breadboard holes and useFrame for zero-re-render animations.
 */

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { SimulationSnapshot } from '../../engine/simulationEngine.ts'
import type { ComponentInstance } from '../../engine/types.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { InkSurface } from './InkSurface.tsx'
import { ParkingCar } from './ParkingCar.tsx'
import { SonarGrilles } from './SonarGrilles.tsx'
import { GlbModel } from './GlbModel.tsx'
import { MODEL_PATHS } from './modelPaths.ts'

export interface ModelRenderProps {
  instance: ComponentInstance
  snapshot: SimulationSnapshot
  selected: boolean
  hovered: boolean
}

let sharedGlowTexture: THREE.CanvasTexture | null = null
function getGlowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  if (sharedGlowTexture) return sharedGlowTexture
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')
  if (!ctx) return null
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 63)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.28, 'rgba(255,255,255,0.52)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  sharedGlowTexture = new THREE.CanvasTexture(c)
  return sharedGlowTexture
}

/** Layer-1 soft glow sprite so emissive LED halos never trigger black ink outlines */
function GlowSprite({
  color,
  position,
  scale = 1.25,
  opacity = 0.72,
}: {
  color: string
  position: [number, number, number]
  scale?: number
  opacity?: number
}) {
  const spriteRef = useRef<THREE.Sprite | null>(null)
  const tex = useMemo(() => getGlowTexture(), [])

  useEffect(() => {
    spriteRef.current?.layers.set(1)
  }, [])

  if (!tex || opacity <= 0.01) return null
  return (
    <sprite ref={spriteRef} position={position} scale={[scale, scale, 1]}>
      <spriteMaterial
        map={tex}
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
      />
    </sprite>
  )
}

function SelectionHalo({ radius = 1.1, visible }: { radius?: number; visible: boolean }) {
  const ringRef = useRef<THREE.Mesh | null>(null)
  useEffect(() => {
    ringRef.current?.layers.set(1)
  }, [visible])

  if (!visible) return null
  return (
    <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
      <ringGeometry args={[radius * 0.88, radius, 40]} />
      <meshBasicMaterial color="#f86b1d" transparent opacity={0.82} side={THREE.DoubleSide} />
    </mesh>
  )
}

/** 1. ESP32-WROOM-32 DevKit (Studio PBR GLB + dynamic PWR red & GPIO 2 blue SMD LEDs with Layer-1 glow) */
function Esp32Model({ instance, snapshot, selected, hovered }: ModelRenderProps) {
  const isReceiver = instance.properties.role === 'receiver'
  const ledLit = isReceiver ? Boolean(snapshot.running && snapshot.active) : snapshot.onboardLed

  return (
    <group>
      <GlbModel url={MODEL_PATHS.esp32} />
      {/* Onboard Red PWR SMD LED */}
      <mesh position={[-1.35, 0.258, 0.52]}>
        <boxGeometry args={[0.13, 0.075, 0.095]} />
        <InkSurface
          color="#e8392e"
          emissive="#e8392e"
          emissiveIntensity={1.2}
          roughness={0.25}
        />
      </mesh>
      <GlowSprite color="#ff5442" position={[-1.35, 0.34, 0.52]} scale={0.62} opacity={0.34} />

      {/* Dynamic Onboard GPIO 2 Blue SMD LED */}
      <mesh position={[-1.35, 0.258, -0.58]}>
        <boxGeometry args={[0.14, 0.08, 0.1]} />
        <InkSurface
          color={ledLit ? '#38bdf8' : '#263a48'}
          emissive={ledLit ? '#38bdf8' : '#000000'}
          emissiveIntensity={ledLit ? 2.6 : 0}
          roughness={0.22}
        />
      </mesh>
      {ledLit && (
        <GlowSprite color="#4fd1ff" position={[-1.35, 0.36, -0.58]} scale={0.95} opacity={0.68} />
      )}
      <SelectionHalo radius={3.1} visible={selected || hovered} />
    </group>
  )
}

/** 2. Solderless Breadboard (Studio PBR GLB with crisp rails, row/col silkscreen & sockets) */
function BreadboardModel({ selected, hovered }: ModelRenderProps) {
  return (
    <group>
      <GlbModel url={MODEL_PATHS.breadboard} />
      <SelectionHalo radius={4.5} visible={selected || hovered} />
    </group>
  )
}

/** 3. 5mm LED — Lathed studio-grade epoxy profile matching learn-esp32.vercel.app
 * Supports live color customization and Ohm's-law brightness driven by resistorOhms! */
function LedModel({ instance, snapshot, selected, hovered }: ModelRenderProps) {
  const colorOverride = useSimulatorStore((s) => s.ledColorOverrides[instance.id])
  const resistorOhms = useSimulatorStore((s) => s.resistorOhms)
  const color = colorOverride ?? String(instance.properties.color ?? '#e8392e')
  const ledIndex = Number(instance.properties.ledIndex ?? 0)
  const lit = Boolean(snapshot.running && snapshot.leds[ledIndex])

  // Ohm's law brightness factor: 220 Ω (~6mA) = 1.0, 1 kΩ (~1.3mA) = 0.42, 10 kΩ (~0.13mA) = 0.14
  const currentFactor = resistorOhms <= 330 ? 1 : resistorOhms <= 2000 ? 0.42 : 0.14

  const domeGeometry = useMemo(() => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.285, 0),
      new THREE.Vector2(0.285, 0.105),
      new THREE.Vector2(0.242, 0.105),
      new THREE.Vector2(0.242, 0.54),
    ]
    for (let i = 1; i <= 14; i++) {
      const a = (i / 14) * (Math.PI / 2)
      pts.push(new THREE.Vector2(Math.cos(a) * 0.242, 0.54 + Math.sin(a) * 0.242))
    }
    return new THREE.LatheGeometry(pts, 40)
  }, [])

  useEffect(() => () => domeGeometry.dispose(), [domeGeometry])

  return (
    <group>
      {/* Metallic square-section anode & cathode leads aligned to exact componentRegistry pins (-0.13 / +0.13) */}
      <mesh position={[-0.13, 0.22, 0]} castShadow>
        <boxGeometry args={[0.048, 0.44, 0.048]} />
        <InkSurface color="#d2cfc8" roughness={0.34} metalness={0.62} />
      </mesh>
      <mesh position={[0.13, 0.2, 0]} castShadow>
        <boxGeometry args={[0.048, 0.4, 0.048]} />
        <InkSurface color="#d2cfc8" roughness={0.34} metalness={0.62} />
      </mesh>
      {/* Lathed 5mm translucent epoxy lens */}
      <mesh position={[0, 0.42, 0]} geometry={domeGeometry} castShadow>
        <InkSurface
          color={color}
          roughness={0.22}
          metalness={0.0}
          emissive={color}
          emissiveIntensity={lit ? 2.1 * currentFactor : 0.06}
        />
      </mesh>
      {/* Layer-1 radial glow sprite (no ink outline around glow!) */}
      {lit && (
        <GlowSprite
          color={color}
          position={[0, 0.88, 0]}
          scale={1.55 * (0.65 + 0.35 * currentFactor)}
          opacity={0.78 * currentFactor}
        />
      )}
      <SelectionHalo radius={0.48} visible={selected || hovered} />
    </group>
  )
}

/** 4. RGB Mood Lamp LED */
function RgbLedModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const lit = snapshot.running
  const col = lit ? snapshot.color : '#d7d3e3'
  return (
    <group>
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.05, 0.28, 1.05]} />
        <InkSurface color="#c8945e" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.82, 0]} castShadow>
        <sphereGeometry args={[0.56, 32, 24]} />
        <InkSurface
          color={col}
          roughness={0.26}
          metalness={0.0}
          emissive={lit ? col : '#000000'}
          emissiveIntensity={lit ? 1.5 : 0}
        />
      </mesh>
      {lit && <GlowSprite color={col} position={[0, 0.85, 0]} scale={2.4} opacity={0.55} />}
      <SelectionHalo radius={0.85} visible={selected || hovered} />
    </group>
  )
}

const BAND_COLORS: Record<string, string> = {
  black: '#2b2b2b',
  brown: '#7a4a2a',
  red: '#d0412f',
  orange: '#e8892f',
  yellow: '#efc540',
  gold: '#c9a54a',
}

function bandsForOhms(ohms: number): [string, string, string, string] {
  if (ohms >= 10000) return ['brown', 'black', 'orange', 'gold']
  if (ohms >= 1000) return ['brown', 'black', 'red', 'gold']
  if (ohms === 330) return ['orange', 'orange', 'brown', 'gold']
  return ['red', 'red', 'brown', 'gold']
}

/** 5. Axial Color-Banded Resistor — Lathed dogbone ceramic body with live 4-band color code */
function ResistorModel({ instance, selected, hovered }: ModelRenderProps) {
  const storeOhms = useSimulatorStore((s) => s.resistorOhms)
  const baseOhms = Number(instance.properties.ohms ?? 220)
  // For standard LED current-limiting resistors (220/330 Ω), reflect the interactive storeOhms selection live
  const effectiveOhms = baseOhms <= 470 ? storeOhms : baseOhms
  const bands = bandsForOhms(effectiveOhms)

  const { bodyGeo, leadLeftGeo, leadRightGeo } = useMemo(() => {
    const profile = [
      [0, -0.34],
      [0.075, -0.335],
      [0.125, -0.3],
      [0.13, -0.2],
      [0.106, -0.15],
      [0.106, 0.15],
      [0.13, 0.2],
      [0.125, 0.3],
      [0.075, 0.335],
      [0, 0.34],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    const body = new THREE.LatheGeometry(profile, 32)

    const makeLead = (sign: -1 | 1) => {
      const path = new THREE.CurvePath<THREE.Vector3>()
      const lift = 0.28
      const span = 0.56
      const p0 = new THREE.Vector3(sign * 0.31, lift, 0)
      const p1 = new THREE.Vector3(sign * (span - 0.07), lift, 0)
      const pCorner = new THREE.Vector3(sign * span, lift, 0)
      const p2 = new THREE.Vector3(sign * span, lift - 0.07, 0)
      const p3 = new THREE.Vector3(sign * span, -0.02, 0)
      path.add(new THREE.LineCurve3(p0, p1))
      path.add(new THREE.QuadraticBezierCurve3(p1, pCorner, p2))
      path.add(new THREE.LineCurve3(p2, p3))
      return new THREE.TubeGeometry(path, 20, 0.026, 8, false)
    }

    return { bodyGeo: body, leadLeftGeo: makeLead(-1), leadRightGeo: makeLead(1) }
  }, [])

  useEffect(() => {
    return () => {
      bodyGeo.dispose()
      leadLeftGeo.dispose()
      leadRightGeo.dispose()
    }
  }, [bodyGeo, leadLeftGeo, leadRightGeo])

  const bandOffsets = [-0.2, -0.1, 0, 0.19]

  return (
    <group>
      {/* Dogbone tan ceramic body */}
      <mesh position={[0, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} geometry={bodyGeo} castShadow>
        <InkSurface color="#e6cfa4" roughness={0.54} metalness={0.02} />
      </mesh>
      {/* 4 Live Resistor Color-Code Bands */}
      {bands.map((bandName, idx) => {
        const x = bandOffsets[idx]
        const r = Math.abs(x) > 0.16 ? 0.132 : 0.111
        return (
          <mesh key={idx} position={[x, 0.28, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[r, r, 0.048, 28, 1, true]} />
            <InkSurface
              color={BAND_COLORS[bandName] ?? '#2b2b2b'}
              roughness={bandName === 'gold' ? 0.34 : 0.48}
              metalness={bandName === 'gold' ? 0.65 : 0.04}
            />
          </mesh>
        )
      })}
      {/* Bent axial tinned-copper leads */}
      <mesh geometry={leadLeftGeo} castShadow>
        <InkSurface color="#d4d0c8" roughness={0.32} metalness={0.68} />
      </mesh>
      <mesh geometry={leadRightGeo} castShadow>
        <InkSurface color="#d4d0c8" roughness={0.32} metalness={0.68} />
      </mesh>
      <SelectionHalo radius={0.6} visible={selected || hovered} />
    </group>
  )
}

/** 6. Interactive Rotary Potentiometer (Blender CAD base + animated knurled knob) */
function PotentiometerModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const knobRef = useRef<THREE.Group | null>(null)
  const setInput = useSimulatorStore((s) => s.setInput)

  useFrame(() => {
    if (!knobRef.current) return
    const targetRad = -((snapshot.input - 50) / 50) * 2.35
    knobRef.current.rotation.y = THREE.MathUtils.lerp(knobRef.current.rotation.y, targetRad, 0.2)
  })

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    const next = (Math.round(snapshot.input / 15) * 15 + 15) % 105
    setInput(Math.min(100, next))
  }

  return (
    <group onClick={onClick}>
      <GlbModel url={MODEL_PATHS.potentiometerBody} />
      <group ref={knobRef} position={[0, 0.46, 0]}>
        <mesh position={[0, 0.30, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.38, 0.58, 28]} />
          <InkSurface color="#1f242b" />
        </mesh>
        <mesh position={[0, 0.60, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.32, 0.04, 28]} />
          <InkSurface color="#d2d7dc" />
        </mesh>
        <mesh position={[0, 0.625, -0.13]}>
          <boxGeometry args={[0.065, 0.025, 0.28]} />
          <InkSurface color="#e8621a" />
        </mesh>
      </group>
      <SelectionHalo radius={0.75} visible={selected || hovered} />
    </group>
  )
}

/** 7. Photoresistor (LDR) (Blender CAD GLB) */
function LdrModel({ selected, hovered }: ModelRenderProps) {
  return (
    <group>
      <GlbModel url={MODEL_PATHS.ldr} />
      <SelectionHalo radius={0.45} visible={selected || hovered} />
    </group>
  )
}

/** 8. HC-SR04 Ultrasonic Sensor (Blender CAD GLB + animated sonar wave) */
function UltrasonicModel({ instance, snapshot, selected, hovered }: ModelRenderProps) {
  const waveRef = useRef<THREE.Mesh | null>(null)
  const headRef = useRef<THREE.Group | null>(null)
  const mountedOnRadar = Boolean(instance.properties.mountedOnRadar)

  useFrame(({ clock }) => {
    if (waveRef.current && snapshot.running) {
      const p = (clock.elapsedTime * 1.4) % 1
      waveRef.current.position.z = 0.55 + p * 1.65
      const s = 0.45 + p * 1.15
      waveRef.current.scale.set(s, s, 1)
      const mat = waveRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = (1 - p) * 0.55
    }
    if (headRef.current && mountedOnRadar) {
      const rad = THREE.MathUtils.degToRad(snapshot.radarSweep - 90)
      headRef.current.rotation.y = -rad
    }
  })

  return (
    <group ref={headRef}>
      <GlbModel url={MODEL_PATHS.ultrasonic} />
      <SonarGrilles />
      {snapshot.running && (
        <mesh ref={waveRef} position={[0, 0.54, 0.75]}>
          <ringGeometry args={[0.35, 0.42, 28]} />
          <meshBasicMaterial color={snapshot.detected || snapshot.radarHit ? '#ef682e' : '#38bdf8'} transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
      )}
      <SelectionHalo radius={1.25} visible={selected || hovered} />
    </group>
  )
}

/** 9. 0.96" I2C OLED Display with Live Canvas Texture */
function OledModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const matRef = useRef<THREE.MeshBasicMaterial | null>(null)
  const texRef = useRef<THREE.CanvasTexture | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 128
    const tex = new THREE.CanvasTexture(c)
    canvasRef.current = c
    texRef.current = tex
    if (matRef.current) {
      matRef.current.map = tex
      matRef.current.needsUpdate = true
    }
    return () => {
      tex.dispose()
      texRef.current = null
      canvasRef.current = null
    }
  }, [])

  useEffect(() => {
    const c = canvasRef.current
    const tex = texRef.current
    if (!c || !tex) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#091822'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.fillStyle = '#38bdf8'
    ctx.font = 'bold 18px monospace'
    ctx.fillText('HC-SR04 RANGE', 22, 34)
    ctx.fillStyle = '#e0f7ff'
    ctx.font = 'bold 46px monospace'
    ctx.fillText(snapshot.running ? `${snapshot.distance} cm` : '-- cm', 22, 92)
    ctx.fillStyle = snapshot.detected ? '#f97316' : '#34d399'
    ctx.font = '16px monospace'
    ctx.fillText(snapshot.running ? (snapshot.detected ? 'TARGET CLOSE' : 'CLEAR') : 'PAUSED', 22, 118)
    tex.needsUpdate = true
  }, [snapshot.running, snapshot.distance, snapshot.detected])

  return (
    <group>
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.85, 0.24, 1.42]} />
        <InkSurface color="#1b2638" />
      </mesh>
      <mesh position={[0, 0.27, 0.08]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.54, 0.96]} />
        <meshBasicMaterial ref={matRef} color="#ffffff" />
      </mesh>
      <SelectionHalo radius={1.1} visible={selected || hovered} />
    </group>
  )
}

/** 10. 16x2 Character LCD Display with Live Canvas Texture */
function LcdModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const matRef = useRef<THREE.MeshBasicMaterial | null>(null)
  const texRef = useRef<THREE.CanvasTexture | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const c = document.createElement('canvas')
    c.width = 320
    c.height = 120
    const tex = new THREE.CanvasTexture(c)
    canvasRef.current = c
    texRef.current = tex
    if (matRef.current) {
      matRef.current.map = tex
      matRef.current.needsUpdate = true
    }
    return () => {
      tex.dispose()
      texRef.current = null
      canvasRef.current = null
    }
  }, [])

  useEffect(() => {
    const c = canvasRef.current
    const tex = texRef.current
    if (!c || !tex) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = snapshot.active ? '#bef264' : '#96cf6c'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.fillStyle = '#1b3620'
    ctx.font = 'bold 24px monospace'
    ctx.fillText(snapshot.active ? 'ACCESS GRANTED' : 'ENTER PIN CODE', 18, 46)
    ctx.font = 'bold 34px monospace'
    ctx.fillText(snapshot.active ? 'LOCK: OPEN' : `PIN: ${(snapshot.code || '').padEnd(4, '_')}`, 18, 96)
    tex.needsUpdate = true
  }, [snapshot.active, snapshot.code])

  return (
    <group>
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 0.28, 1.38]} />
        <InkSurface color="#245d44" />
      </mesh>
      <mesh position={[0, 0.31, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.28, 0.96]} />
        <meshBasicMaterial ref={matRef} color="#ffffff" />
      </mesh>
      <SelectionHalo radius={1.4} visible={selected || hovered} />
    </group>
  )
}

/** 11. SG90 Servo Motor (supports Gate Boom, Lock Deadbolt, and Radar Sweep) */
function ServoModel({ instance, snapshot, selected, hovered }: ModelRenderProps) {
  const mode = String(instance.properties.mode ?? 'standard')
  const armRef = useRef<THREE.Group | null>(null)
  const radarBeamRef = useRef<THREE.Group | null>(null)

  useFrame(() => {
    if (mode === 'gate' && armRef.current) {
      const targetZ = THREE.MathUtils.degToRad(snapshot.angle)
      armRef.current.rotation.z = THREE.MathUtils.lerp(armRef.current.rotation.z, targetZ, 0.16)
    } else if (mode === 'lock' && armRef.current) {
      const targetX = snapshot.active ? 0.65 : 0
      armRef.current.position.x = THREE.MathUtils.lerp(armRef.current.position.x, targetX, 0.16)
    } else if (mode === 'radar' && radarBeamRef.current) {
      const rad = THREE.MathUtils.degToRad(snapshot.radarSweep - 90)
      radarBeamRef.current.rotation.y = -rad
    }
  })

  const targetAngleRad = THREE.MathUtils.degToRad(snapshot.input * 1.8 - 90)
  const blipX = Math.sin(-targetAngleRad) * 2.1
  const blipZ = Math.cos(-targetAngleRad) * 2.1

  return (
    <group>
      {/* SG90 CAD Body GLB */}
      <GlbModel url={MODEL_PATHS.servoSg90} />

      {mode === 'gate' && (
        <group ref={armRef} position={[0.2, 0.88, 0.34]}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} position={[0.22 + i * 0.42, 0, 0]} castShadow>
              <boxGeometry args={[0.42, 0.14, 0.12]} />
              <InkSurface color={i % 2 === 0 ? '#dc3e2e' : '#faf6ee'} />
            </mesh>
          ))}
        </group>
      )}

      {mode === 'lock' && (
        <group ref={armRef} position={[0, 0.56, 0]}>
          <mesh position={[0.72, 0, 0]} castShadow>
            <boxGeometry args={[1.15, 0.24, 0.26]} />
            <InkSurface color="#cbd2d9" />
          </mesh>
        </group>
      )}

      {mode === 'radar' && (
        <group position={[0, 0.04, 0]}>
          {/* Green translucent 180-deg radar polar fan */}
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.8, 36, 0, Math.PI]} />
            <meshBasicMaterial color="#22c55e" transparent opacity={0.14} side={THREE.DoubleSide} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.72, 2.8, 36, 1, 0, Math.PI]} />
            <meshBasicMaterial color="#22c55e" transparent opacity={0.55} side={THREE.DoubleSide} />
          </mesh>
          {/* Sweeping radar line */}
          <group ref={radarBeamRef}>
            <mesh position={[0, 0.03, 1.38]}>
              <boxGeometry args={[0.07, 0.03, 2.76]} />
              <meshBasicMaterial color="#16a34a" />
            </mesh>
          </group>
          {/* Target blip */}
          <mesh position={[blipX, 0.22, blipZ]} castShadow>
            <sphereGeometry args={[snapshot.radarHit ? 0.26 : 0.16, 16, 16]} />
            <InkSurface crease={false}
              color="#ea580c"
              emissive={snapshot.radarHit ? '#f97316' : '#000'}
              emissiveIntensity={snapshot.radarHit ? 2.2 : 0}
            />
          </mesh>
        </group>
      )}
      <SelectionHalo radius={0.95} visible={selected || hovered} />
    </group>
  )
}

/** 12. 28BYJ-48 Stepper Motor (Blender CAD GLB) */
function StepperModel({ selected, hovered }: ModelRenderProps) {
  return (
    <group>
      <GlbModel url={MODEL_PATHS.stepper} />
      <SelectionHalo radius={0.8} visible={selected || hovered} />
    </group>
  )
}

/** 13. DC Gearmotor & Spinning Wheel (Blender CAD TT gearmotor + animated wheel) */
function DcMotorModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const wheelRef = useRef<THREE.Group | null>(null)

  useFrame((_, rawDelta) => {
    if (!wheelRef.current || !snapshot.running) return
    const dt = Math.min(rawDelta, 0.05)
    wheelRef.current.rotation.z -= (snapshot.speed / 100) * 14 * dt
  })

  return (
    <group>
      <GlbModel url={MODEL_PATHS.dcMotor} />
      {/* Rubber Tire + Rim + Orange Spokes */}
      <group ref={wheelRef} position={[0.15, 0.72, 0.52]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.72, 0.72, 0.34, 32]} />
          <InkSurface color="#202429" />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.02]}>
          <cylinderGeometry args={[0.48, 0.48, 0.35, 28]} />
          <InkSurface color="#efeae0" />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI) / 4]} position={[0, 0, 0.19]}>
            <boxGeometry args={[0.88, 0.1, 0.04]} />
            <InkSurface color="#e8621a" />
          </mesh>
        ))}
      </group>
      <SelectionHalo radius={1.25} visible={selected || hovered} />
    </group>
  )
}

/** 14. L298N H-Bridge Driver (Blender CAD GLB with multi-fin heatsink & silkscreen) */
function HBridgeModel({ selected, hovered }: ModelRenderProps) {
  return (
    <group>
      <GlbModel url={MODEL_PATHS.hBridge} />
      <SelectionHalo radius={1.15} visible={selected || hovered} />
    </group>
  )
}

/** 15. IR Break-Beam Sensor Pair + Animated Beam & Car */
function IrSensorModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const setInput = useSimulatorStore((s) => s.setInput)
  const blocked = snapshot.active

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    setInput(blocked ? 0 : 100)
  }

  return (
    <group onClick={onClick}>
      {/* Emitter & Receiver Towers */}
      {[-0.95, 0.95].map((z) => (
        <mesh key={z} position={[0, 0.48, z]} castShadow>
          <boxGeometry args={[0.32, 0.96, 0.32]} />
          <InkSurface color="#232830" />
        </mesh>
      ))}
      {/* Red IR/Laser Beam (hidden when blocked) */}
      {!blocked && (
        <mesh position={[0, 0.68, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.032, 0.032, 1.75, 10]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.85} />
        </mesh>
      )}
      {/* Miniature red car interrupting beam */}
      {blocked && (
        <group rotation-y={Math.PI / 2} scale={0.78}><ParkingCar /></group>
      )}
      <SelectionHalo radius={1.25} visible={selected || hovered} />
    </group>
  )
}

/** 16. Relay / MOSFET Driver Module (Blender CAD GLB + live green status LED) */
function RelayModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const energized = snapshot.running && snapshot.active
  return (
    <group>
      <GlbModel url={MODEL_PATHS.relay} />
      <mesh position={[-0.38, 0.21, -0.24]}>
        <sphereGeometry args={[0.065, 14, 14]} />
        <InkSurface crease={false}
          color={energized ? '#22c55e' : '#365242'}
          emissive={energized ? '#22c55e' : '#000000'}
          emissiveIntensity={energized ? 2.4 : 0}
        />
      </mesh>
      <SelectionHalo radius={0.85} visible={selected || hovered} />
    </group>
  )
}

/** 17. Submersible Water Pump + Silicone Tube + Animated Water Drops */
function WaterPumpModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const dropsRef = useRef<THREE.Group | null>(null)
  const pumping = snapshot.running && snapshot.active

  const tubeGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.85, 0),
      new THREE.Vector3(0.45, 2.05, -0.4),
      new THREE.Vector3(1.25, 1.95, -0.85),
      new THREE.Vector3(1.62, 1.38, -0.95),
    ])
    return new THREE.TubeGeometry(curve, 24, 0.085, 10, false)
  }, [])

  useEffect(() => () => tubeGeom.dispose(), [tubeGeom])

  useFrame(({ clock }) => {
    if (!dropsRef.current || !pumping) return
    dropsRef.current.children.forEach((drop, idx) => {
      const p = (clock.elapsedTime * 1.8 + idx * 0.33) % 1
      drop.position.y = 1.32 - p * 0.65
    })
  })

  return (
    <group>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.48, 0.5, 0.84, 24]} />
        <InkSurface color="#2d6eb8" />
      </mesh>
      <mesh geometry={tubeGeom} castShadow>
        <InkSurface color={pumping ? '#7dd3fc' : '#d5e6ef'} transparent opacity={0.78} />
      </mesh>
      {pumping && (
        <group ref={dropsRef} position={[1.62, 0, -0.95]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[(i - 1) * 0.08, 1.2, 0]}>
              <sphereGeometry args={[0.075, 10, 10]} />
              <InkSurface crease={false} color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.6} />
            </mesh>
          ))}
        </group>
      )}
      <SelectionHalo radius={0.95} visible={selected || hovered} />
    </group>
  )
}

/** 18. Interactive 4x3 Matrix Keypad */
function KeypadModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const pressDigit = useSimulatorStore((s) => s.pressKeypadDigit)
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']

  return (
    <group>
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.85, 0.18, 2.25]} />
        <InkSurface color="#232830" />
      </mesh>
      {keys.map((k, idx) => {
        const col = idx % 3
        const row = Math.floor(idx / 3)
        const pressed = snapshot.running && snapshot.code.includes(k)
        return (
          <mesh
            key={k}
            position={[-0.52 + col * 0.52, pressed ? 0.18 : 0.24, -0.78 + row * 0.52]}
            castShadow
            onClick={(e) => {
              e.stopPropagation()
              if (/^\d$/.test(k)) pressDigit(k)
            }}
          >
            <boxGeometry args={[0.38, 0.12, 0.38]} />
            <InkSurface color={pressed ? '#f08238' : '#f0eadc'} />
          </mesh>
        )
      })}
      <SelectionHalo radius={1.3} visible={selected || hovered} />
    </group>
  )
}

/** 19. Sun-Tracking Solar Panel + Orbiting Sun */
function SolarPanelModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const panelRef = useRef<THREE.Group | null>(null)
  const sunAngle = THREE.MathUtils.degToRad(180 - snapshot.input * 1.8)
  const sunX = Math.cos(sunAngle) * 3.1
  const sunY = 2.6 + Math.sin(sunAngle) * 1.65

  useFrame(() => {
    if (!panelRef.current) return
    const targetTilt = THREE.MathUtils.degToRad((snapshot.angle - 90) * 0.65)
    panelRef.current.rotation.z = THREE.MathUtils.lerp(panelRef.current.rotation.z, -targetTilt, 0.14)
  })

  return (
    <group>
      {/* Servo Pedestal */}
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.78, 0.7, 0.58]} />
        <InkSurface color="#2a68b8" />
      </mesh>
      <mesh position={[0, 0.96, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 0.65, 16]} />
        <InkSurface color="#a6aeb5" />
      </mesh>
      {/* Tilting PV Panel */}
      <group ref={panelRef} position={[0, 1.32, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.1, 1.42]} />
          <InkSurface color="#d2dae2" />
        </mesh>
        <mesh position={[0, 0.055, 0]}>
          <boxGeometry args={[1.94, 0.02, 1.26]} />
          <InkSurface color="#1d3d78" />
        </mesh>
        {[-0.48, 0, 0.48].map((x) => (
          <mesh key={x} position={[x, 0.07, 0]}>
            <boxGeometry args={[0.025, 0.01, 1.26]} />
            <InkSurface color="#8eb2e6" />
          </mesh>
        ))}
      </group>
      {/* Glowing Sun Orb */}
      <mesh position={[sunX, sunY, -1.5]}>
        <sphereGeometry args={[0.42, 20, 20]} />
        <InkSurface crease={false} color="#fbbf24" emissive="#f59e0b" emissiveIntensity={1.6} />
      </mesh>
      <SelectionHalo radius={1.2} visible={selected || hovered} />
    </group>
  )
}

/** 20. Passive Piezo Buzzer + Sound Waves */
function BuzzerModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const wavesRef = useRef<THREE.Group | null>(null)
  const sounding = snapshot.running && (snapshot.kind === 'buzzer' || snapshot.active)

  useFrame(({ clock }) => {
    if (!wavesRef.current || !sounding) return
    const speed = 1.4 + ((snapshot.frequency ?? 440) / 1600) * 2.4
    wavesRef.current.children.forEach((ring, i) => {
      const p = (clock.elapsedTime * speed + i * 0.33) % 1
      ring.position.y = 0.56 + p * 0.95
      const sc = 0.65 + p * 1.45
      ring.scale.set(sc, sc, 1)
      const mat = (ring as THREE.Mesh).material as THREE.MeshBasicMaterial
      mat.opacity = (1 - p) * 0.7
    })
  })

  return (
    <group>
      <GlbModel url={MODEL_PATHS.buzzer} />
      {sounding && (
        <group ref={wavesRef}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.6, 0]}>
              <ringGeometry args={[0.36, 0.43, 28]} />
              <meshBasicMaterial color="#e8621a" transparent opacity={0.6} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </group>
      )}
      <SelectionHalo radius={0.75} visible={selected || hovered} />
    </group>
  )
}

/** 21. Magnetic Reed Switch & Interactive Hinged Fridge Door */
function ReedSwitchModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const doorPivotRef = useRef<THREE.Group | null>(null)
  const setInput = useSimulatorStore((s) => s.setInput)
  const isOpen = snapshot.active

  useFrame(() => {
    if (!doorPivotRef.current) return
    const targetY = isOpen ? -1.25 : 0
    doorPivotRef.current.rotation.y = THREE.MathUtils.lerp(doorPivotRef.current.rotation.y, targetY, 0.14)
  })

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    setInput(isOpen ? 0 : 100)
  }

  return (
    <group onClick={onClick}>
      {/* Fridge Cabinet Body */}
      <mesh position={[0, 0.95, -0.22]} castShadow receiveShadow>
        <boxGeometry args={[1.55, 1.9, 1.05]} />
        <InkSurface color="#f2eee4" />
      </mesh>
      {/* Cool inner recess */}
      <mesh position={[0, 0.95, 0.31]}>
        <boxGeometry args={[1.3, 1.62, 0.06]} />
        <InkSurface color="#cfe7f5" />
      </mesh>
      {/* Hinged Door with Red Magnet */}
      <group ref={doorPivotRef} position={[-0.76, 0.95, 0.34]}>
        <mesh position={[0.76, 0, 0.08]} castShadow>
          <boxGeometry args={[1.54, 1.88, 0.16]} />
          <InkSurface color="#faf7f0" />
        </mesh>
        {/* Handle */}
        <mesh position={[1.38, 0.15, 0.21]} castShadow>
          <boxGeometry args={[0.09, 0.56, 0.1]} />
          <InkSurface color="#4b5563" />
        </mesh>
        {/* Red Bar Magnet on top of door */}
        <mesh position={[0.76, 0.98, 0.06]} castShadow>
          <boxGeometry args={[0.36, 0.14, 0.18]} />
          <InkSurface color="#dc3e2e" />
        </mesh>
      </group>
      {/* Glass Reed Switch Capsule on top of cabinet */}
      <mesh position={[0, 1.96, 0.16]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.085, 0.085, 0.65, 14]} />
        <InkSurface color="#bae6fd" transparent opacity={0.78} />
      </mesh>
      <SelectionHalo radius={1.25} visible={selected || hovered} />
    </group>
  )
}

/** 22. 12-LED WS2812B NeoPixel Ring */
function NeoPixelRingModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const litCount = snapshot.running ? Math.max(0, Math.min(12, snapshot.level)) : 0
  return (
    <group>
      {/* Stand */}
      <mesh position={[0, 0.16, 0]} castShadow>
        <boxGeometry args={[0.92, 0.32, 0.45]} />
        <InkSurface color="#232830" />
      </mesh>
      {/* Ring PCB */}
      <mesh position={[0, 1.32, 0]} castShadow>
        <torusGeometry args={[0.94, 0.16, 12, 36]} />
        <InkSurface crease={false} color="#1f252c" />
      </mesh>
      {/* 12 Individually Addressable Pixels */}
      {Array.from({ length: 12 }, (_, i) => {
        const angle = Math.PI / 2 - (i / 12) * Math.PI * 2
        const px = Math.cos(angle) * 0.94
        const py = 1.32 + Math.sin(angle) * 0.94
        const isLit = i < litCount
        const hue = Math.round(145 - i * 11)
        const col = `hsl(${hue}, 85%, 56%)`
        return (
          <mesh key={i} position={[px, py, 0.15]}>
            <boxGeometry args={[0.2, 0.2, 0.09]} />
            <InkSurface
              color={isLit ? col : '#e5e0d4'}
              emissive={isLit ? col : '#000'}
              emissiveIntensity={isLit ? 2.2 : 0}
            />
          </mesh>
        )
      })}
      <SelectionHalo radius={1.15} visible={selected || hovered} />
    </group>
  )
}

/** 23. Interactive Copper Capacitive Touch Pads (4x) */
function TouchPadModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const setInput = useSimulatorStore((s) => s.setInput)

  return (
    <group>
      {[1, 2, 3, 4].map((note, idx) => {
        const lit = snapshot.running && snapshot.active && snapshot.note === note
        const x = -1.2 + idx * 0.8
        return (
          <mesh
            key={note}
            position={[x, lit ? 0.07 : 0.1, 0]}
            castShadow
            receiveShadow
            onClick={(e) => {
              e.stopPropagation()
              setInput(snapshot.note === note ? 0 : note)
            }}
          >
            <boxGeometry args={[0.64, 0.12, 0.72]} />
            <InkSurface
              color={lit ? '#fbbf24' : '#d48a4c'}
              emissive={lit ? '#f59e0b' : '#000'}
              emissiveIntensity={lit ? 1.1 : 0}
            />
          </mesh>
        )
      })}
      <SelectionHalo radius={1.7} visible={selected || hovered} />
    </group>
  )
}

/** 24. Wireless Smartphone Controller */
function PhoneModel({ instance, snapshot, selected, hovered }: ModelRenderProps) {
  const setInput = useSimulatorStore((s) => s.setInput)
  const mode = String(instance.properties.mode ?? 'wifi')
  const on = snapshot.running && snapshot.active

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    setInput(snapshot.input >= 50 ? 0 : 100)
  }

  return (
    <group onClick={onClick}>
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.16, 2.08]} />
        <InkSurface color="#1f252d" />
      </mesh>
      <mesh position={[0, 0.203, -0.82]}>
        <boxGeometry args={[0.28, 0.012, 0.035]} />
        <meshBasicMaterial color="#283e49" />
      </mesh>
      <mesh position={[0, 0.204, 0.8]}>
        <boxGeometry args={[0.34, 0.012, 0.028]} />
        <meshBasicMaterial color="#425961" />
      </mesh>
      <mesh position={[0, 0.19, 0]}>
        <boxGeometry args={[1.02, 0.02, 1.82]} />
        <InkSurface
          color={on ? '#dbeafe' : '#cbd5e1'}
          emissive={on ? '#60a5fa' : '#000'}
          emissiveIntensity={on ? 0.35 : 0}
        />
      </mesh>
      <mesh position={[0, 0.22, 0.1]}>
        <cylinderGeometry args={[0.32, 0.32, 0.04, 24]} />
        <InkSurface
          color={on ? '#22c55e' : mode === 'bluetooth' ? '#3b82f6' : '#e8621a'}
          emissive={on ? '#22c55e' : '#000'}
          emissiveIntensity={on ? 1.4 : 0}
        />
      </mesh>
      <SelectionHalo radius={1.25} visible={selected || hovered} />
    </group>
  )
}

/** 25. 2-DOF Pick-and-Place Robot Arm */
function RobotArmModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const turretRef = useRef<THREE.Group | null>(null)
  const yawRad = THREE.MathUtils.degToRad((snapshot.angle ?? 90) - 90)
  const carrying = snapshot.running && snapshot.angle > 55 && snapshot.angle < 115

  useFrame(() => {
    if (!turretRef.current) return
    turretRef.current.rotation.y = THREE.MathUtils.lerp(turretRef.current.rotation.y, -yawRad, 0.16)
  })

  return (
    <group>
      {/* Heavy Turret Base */}
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.68, 0.78, 0.56, 24]} />
        <InkSurface color="#2c3a4a" />
      </mesh>
      {/* Drop Tray */}
      <mesh position={[-1.45, 0.08, 0.85]} castShadow receiveShadow>
        <boxGeometry args={[0.95, 0.16, 0.95]} />
        <InkSurface color="#c9935a" />
      </mesh>
      {/* Pickup Cube (when not carried) */}
      {!carrying && (
        <mesh position={[1.4, 0.26, 0.85]} castShadow>
          <boxGeometry args={[0.48, 0.48, 0.48]} />
          <InkSurface color="#e8621a" />
        </mesh>
      )}
      {/* Rotating Arm Assembly */}
      <group ref={turretRef} position={[0, 0.56, 0]}>
        <mesh position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.24, 1.0, 16]} />
          <InkSurface color="#eab308" />
        </mesh>
        {/* Upper Arm */}
        <mesh position={[0, 1.18, 0.52]} rotation={[0.55, 0, 0]} castShadow>
          <boxGeometry args={[0.24, 0.22, 1.25]} />
          <InkSurface color="#eab308" />
        </mesh>
        {/* Forearm */}
        <mesh position={[0, 0.95, 1.38]} rotation={[-0.6, 0, 0]} castShadow>
          <boxGeometry args={[0.2, 0.18, 1.15]} />
          <InkSurface color="#facc15" />
        </mesh>
        {/* Gripper Claws */}
        <group position={[0, 0.48, 1.72]}>
          <mesh position={[-0.18, 0, 0]} castShadow>
            <boxGeometry args={[0.08, 0.34, 0.14]} />
            <InkSurface color="#2c3a4a" />
          </mesh>
          <mesh position={[0.18, 0, 0]} castShadow>
            <boxGeometry args={[0.08, 0.34, 0.14]} />
            <InkSurface color="#2c3a4a" />
          </mesh>
          {carrying && (
            <mesh position={[0, -0.05, 0]} castShadow>
              <boxGeometry args={[0.42, 0.42, 0.42]} />
              <InkSurface color="#e8621a" />
            </mesh>
          )}
        </group>
      </group>
      <SelectionHalo radius={1.65} visible={selected || hovered} />
    </group>
  )
}

/** 26. Potted Plant + Soil Moisture Probe */
function PlantPotModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const wet = snapshot.input / 100
  const soilColor = useMemo(() => {
    const r = Math.round(178 - wet * 94)
    const g = Math.round(134 - wet * 72)
    const b = Math.round(92 - wet * 50)
    return `rgb(${r},${g},${b})`
  }, [wet])

  return (
    <group>
      {/* Terracotta Pot */}
      <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.74, 0.54, 1.12, 24]} />
        <InkSurface color="#c4663c" />
      </mesh>
      {/* Moisture-reactive Soil */}
      <mesh position={[0, 1.11, 0]} receiveShadow>
        <cylinderGeometry args={[0.68, 0.68, 0.06, 24]} />
        <InkSurface color={soilColor} />
      </mesh>
      {/* Capacitive Moisture Probe */}
      <mesh position={[-0.32, 1.38, 0.2]} castShadow>
        <boxGeometry args={[0.26, 0.72, 0.06]} />
        <InkSurface color="#1f6f46" />
      </mesh>
      {/* Lush Plant Leaves */}
      {[
        { pos: [-0.24, 1.56, -0.08] as const, rot: [0.3, 0.4, 0.45] as const },
        { pos: [0.24, 1.62, 0.05] as const, rot: [-0.25, -0.3, -0.5] as const },
        { pos: [0.02, 1.78, -0.15] as const, rot: [-0.35, 0.1, 0.08] as const },
      ].map((leaf, i) => (
        <mesh key={i} position={[leaf.pos[0], leaf.pos[1], leaf.pos[2]]} rotation={[leaf.rot[0], leaf.rot[1], leaf.rot[2]]} castShadow>
          <sphereGeometry args={[0.32, 14, 14]} />
          <InkSurface crease={false} color="#3fa362" />
        </mesh>
      ))}
      <SelectionHalo radius={1.0} visible={selected || hovered} />
    </group>
  )
}

/** 27. Movable Ultrasonic Target Box / Smart Parking Car */
function ObstacleModel({ instance, snapshot, selected, hovered }: ModelRenderProps) {
  const variant = String(instance.properties.variant ?? 'box')
  const groupRef = useRef<THREE.Group | null>(null)

  useFrame(() => {
    if (!groupRef.current) return
    // Map distance (5..120 cm) smoothly to local Z offset (-1.15 .. +1.25)
    const normalized = Math.max(0, Math.min(1, (snapshot.distance - 5) / 100))
    const targetZ = -0.95 + normalized * 1.9
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, 0.18)
  })

  return (
    <group>
      {variant === 'car' && (
        <group position={[0, 0.035, 0]}>
          <mesh position={[0, -0.012, 0]}>
            <boxGeometry args={[1.72, 0.045, 3.7]} />
            <InkSurface color="#46616a" />
          </mesh>
          <mesh position={[-0.78, 0, 0]}>
            <boxGeometry args={[0.035, 0.028, 3.5]} />
            <meshBasicMaterial color="#fff0cd" />
          </mesh>
          <mesh position={[0.78, 0, 0]}>
            <boxGeometry args={[0.035, 0.028, 3.5]} />
            <meshBasicMaterial color="#fff0cd" />
          </mesh>
          <mesh position={[0, 0, -1.73]}>
            <boxGeometry args={[1.56, 0.028, 0.035]} />
            <meshBasicMaterial color="#fff0cd" />
          </mesh>
        </group>
      )}
      <group ref={groupRef} position-y={variant === 'car' ? 0.05 : 0}>
        {variant === 'car' ? (
          <ParkingCar />
        ) : (
          <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.1, 0.96, 0.52]} />
            <InkSurface color="#e68240" />
          </mesh>
        )}
      </group>
      <SelectionHalo radius={0.95} visible={selected || hovered} />
    </group>
  )
}

/** Master Component Dispatcher */
export function Component3D(props: ModelRenderProps) {
  switch (props.instance.definitionId) {
    case 'esp32':
      return <Esp32Model {...props} />
    case 'breadboard':
      return <BreadboardModel {...props} />
    case 'led':
      return <LedModel {...props} />
    case 'rgb-led':
      return <RgbLedModel {...props} />
    case 'resistor':
      return <ResistorModel {...props} />
    case 'potentiometer':
      return <PotentiometerModel {...props} />
    case 'ldr':
      return <LdrModel {...props} />
    case 'ultrasonic':
      return <UltrasonicModel {...props} />
    case 'oled':
      return <OledModel {...props} />
    case 'lcd':
      return <LcdModel {...props} />
    case 'servo':
      return <ServoModel {...props} />
    case 'stepper':
      return <StepperModel {...props} />
    case 'dc-motor':
      return <DcMotorModel {...props} />
    case 'h-bridge':
      return <HBridgeModel {...props} />
    case 'ir-sensor':
      return <IrSensorModel {...props} />
    case 'relay':
      return <RelayModel {...props} />
    case 'water-pump':
      return <WaterPumpModel {...props} />
    case 'keypad':
      return <KeypadModel {...props} />
    case 'solar-panel':
      return <SolarPanelModel {...props} />
    case 'buzzer':
      return <BuzzerModel {...props} />
    case 'reed-switch':
      return <ReedSwitchModel {...props} />
    case 'neopixel-ring':
      return <NeoPixelRingModel {...props} />
    case 'touch-pad':
      return <TouchPadModel {...props} />
    case 'phone':
      return <PhoneModel {...props} />
    case 'robot-arm':
      return <RobotArmModel {...props} />
    case 'plant-pot':
      return <PlantPotModel {...props} />
    case 'obstacle':
      return <ObstacleModel {...props} />
    default:
      return (
        <mesh position={[0, 0.25, 0]} castShadow>
          <boxGeometry args={[0.6, 0.5, 0.6]} />
          <InkSurface color="#8892a0" />
        </mesh>
      )
  }
}

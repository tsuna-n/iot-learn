/**
 * ReferencePropModels — Reference-Faithful Procedural 3D IoT Hardware & Lesson Props
 * Crafted to match https://learn-esp32.vercel.app/'s architectural-illustration 3D aesthetic:
 * - Warm wood stands (#c9a26e), matte charcoal housings (#23262e/#2b2f38), ceramic/ivory surfaces,
 *   satin brass/gold headers (#dcbf74), and crisp high-DPI CanvasTexture legends
 * - Clean faceted/chamfered geometry for Two-Pass Depth+Normal Ink Outline rendering
 * - Layer 1 used strictly for translucent light beams, glass panels, floor radar/pools, and glows
 *   so ink outlines never smudge over glows or glass.
 */

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { SimulationSnapshot } from '../../engine/simulationEngine.ts'
import type { SandboxComponentLiveState } from '../../engine/sandboxRuntime.ts'
import type { ComponentInstance } from '../../engine/types.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { ParkingCar } from './ParkingCar.tsx'

export interface PropModelProps {
  instance: ComponentInstance
  snapshot: SimulationSnapshot
  selected: boolean
  hovered: boolean
  sandboxLive?: SandboxComponentLiveState
}

/* ── Shared Canvas Texture, Glow & Selection Helpers ─────────────────────── */

function makeTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  draw(ctx, w, h)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  tex.needsUpdate = true
  return tex
}

let sharedGlow: THREE.CanvasTexture | null = null
function getGlow(): THREE.CanvasTexture {
  if (!sharedGlow) {
    sharedGlow = makeTex(128, 128, (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 63)
      g.addColorStop(0, 'rgba(255,255,255,1)')
      g.addColorStop(0.32, 'rgba(255,255,255,0.48)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 128, 128)
    })
  }
  return sharedGlow
}

function Layer1Glow({
  position,
  color,
  scale,
  opacity,
}: {
  position: [number, number, number]
  color: string
  scale: number
  opacity: number
}) {
  const ref = useRef<THREE.Sprite | null>(null)
  const tex = useMemo(() => getGlow(), [])
  useEffect(() => {
    ref.current?.layers.set(1)
  }, [])
  if (opacity <= 0.01) return null
  return (
    <sprite ref={ref} position={position} scale={[scale, scale, 1]}>
      <spriteMaterial map={tex} color={color} transparent opacity={opacity} depthWrite={false} />
    </sprite>
  )
}

function PropSelectionRing({ radius = 1.2, visible }: { radius?: number; visible: boolean }) {
  const ref = useRef<THREE.Mesh | null>(null)
  useEffect(() => {
    ref.current?.layers.set(1)
  }, [visible])
  if (!visible) return null
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
      <ringGeometry args={[radius * 0.9, radius, 40]} />
      <meshBasicMaterial color="#f86b1d" transparent opacity={0.8} side={THREE.DoubleSide} />
    </mesh>
  )
}

/* ── 1. Mini Fridge + Magnetic Reed Switch (Lesson 3 — Up() in reference) ── */

export function ReferenceFridgeModel({ snapshot, selected, hovered }: PropModelProps) {
  const setInput = useSimulatorStore((s) => s.setInput)
  const hingeRef = useRef<THREE.Group | null>(null)
  const isOpen = snapshot.active

  useFrame(() => {
    if (!hingeRef.current) return
    const targetRot = isOpen ? -Math.PI * 0.36 : 0
    hingeRef.current.rotation.y = THREE.MathUtils.lerp(hingeRef.current.rotation.y, targetRot, 0.14)
  })

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    setInput(isOpen ? 0 : 100)
  }

  // Scaled cleanly to cm world space matching reference Up() proportions (3.8 x 5.0 x 3.2)
  const W = 3.6
  const H = 4.6
  const D = 3.0

  return (
    <group onClick={onClick}>
      {/* Dark plinth base */}
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[W - 0.2, 0.3, D - 0.2]} />
        <meshStandardMaterial color="#5b606b" roughness={0.6} />
      </mesh>
      {/* Cream cabinet bottom, back, sides, top */}
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, 0.2, D]} />
        <meshStandardMaterial color="#f3f2ee" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.5 + (H - 0.5) / 2, -D / 2 + 0.12]} castShadow receiveShadow>
        <boxGeometry args={[W, H - 0.5, 0.24]} />
        <meshStandardMaterial color="#f3f2ee" roughness={0.45} />
      </mesh>
      {[-W / 2 + 0.12, W / 2 - 0.12].map((x, idx) => (
        <mesh key={idx} position={[x, 0.5 + (H - 0.5) / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, H - 0.5, D]} />
          <meshStandardMaterial color="#f3f2ee" roughness={0.45} />
        </mesh>
      ))}
      <mesh position={[0, H - 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, 0.22, D]} />
        <meshStandardMaterial color="#f3f2ee" roughness={0.45} />
      </mesh>
      {/* Cool blue-grey interior back liner & glass shelf */}
      <mesh position={[0, 0.5 + (H - 0.9) / 2, -D / 2 + 0.28]}>
        <boxGeometry args={[W - 0.48, H - 0.9, 0.08]} />
        <meshStandardMaterial color="#dfe7ec" roughness={0.55} />
      </mesh>
      <mesh position={[0, 2.45, -0.08]}>
        <boxGeometry args={[W - 0.5, 0.1, D - 0.65]} />
        <meshStandardMaterial color="#cfe3ee" roughness={0.3} />
      </mesh>
      {/* Milk bottle with blue cap */}
      <mesh position={[-0.95, 1.15, -0.45]} castShadow>
        <cylinderGeometry args={[0.34, 0.34, 1.25, 20]} />
        <meshStandardMaterial color="#fbfbf8" roughness={0.35} />
      </mesh>
      <mesh position={[-0.95, 1.88, -0.45]} castShadow>
        <cylinderGeometry args={[0.19, 0.21, 0.24, 16]} />
        <meshStandardMaterial color="#3d6fc4" roughness={0.4} />
      </mesh>
      {/* Two red apples */}
      {[
        [0.38, 0.2],
        [0.98, -0.25],
      ].map(([ax, az], idx) => (
        <mesh key={idx} position={[ax, 0.82, az]} castShadow>
          <sphereGeometry args={[0.32, 16, 14]} />
          <meshStandardMaterial color="#d8443a" roughness={0.4} />
        </mesh>
      ))}
      {/* Orange soda can on upper shelf */}
      <mesh position={[-0.55, 2.88, -0.35]} castShadow>
        <cylinderGeometry args={[0.32, 0.32, 0.76, 18]} />
        <meshStandardMaterial color="#f0a53a" roughness={0.4} />
      </mesh>
      {/* Warm interior ceiling light (glows when door opens) */}
      <mesh position={[0, H - 0.28, -0.5]}>
        <boxGeometry args={[0.95, 0.12, 0.38]} />
        <meshStandardMaterial
          color="#fff6d8"
          roughness={0.4}
          emissive="#ffe9a8"
          emissiveIntensity={isOpen ? 1.5 : 0}
        />
      </mesh>
      {/* Hinged Door + Handle + Top Magnet */}
      <group ref={hingeRef} position={[-W / 2, 0.25, D / 2]}>
        <mesh position={[W / 2, (H - 0.25) / 2, 0.18]} castShadow receiveShadow>
          <boxGeometry args={[W, H - 0.25, 0.36]} />
          <meshStandardMaterial color="#f3f2ee" roughness={0.45} />
        </mesh>
        <mesh position={[W / 2, (H - 0.25) / 2, -0.02]}>
          <boxGeometry args={[W - 0.56, H - 0.95, 0.08]} />
          <meshStandardMaterial color="#dfe7ec" roughness={0.55} />
        </mesh>
        {/* Brushed chrome door handle */}
        <mesh position={[W - 0.38, H * 0.56, 0.48]} castShadow>
          <boxGeometry args={[0.18, 1.65, 0.24]} />
          <meshStandardMaterial color="#c9ccd2" roughness={0.3} metalness={0.6} />
        </mesh>
        {/* Magnet block mounted on top of door */}
        <mesh position={[W * 0.78, H - 0.1, 0.22]} castShadow>
          <boxGeometry args={[0.92, 0.28, 0.28]} />
          <meshStandardMaterial color="#f8f6f0" roughness={0.5} />
        </mesh>
      </group>
      {/* Fixed Reed Switch housing mounted on top of fridge roof */}
      <mesh position={[0.92, H + 0.14, D / 2 - 0.25]} castShadow>
        <boxGeometry args={[0.92, 0.28, 0.36]} />
        <meshStandardMaterial color="#f8f6f0" roughness={0.5} />
      </mesh>
      <PropSelectionRing radius={2.4} visible={selected || hovered} />
    </group>
  )
}

/* ── 2. Smartphone on Wooden Stand (Lessons 4, 13, 15, 16 — ep() + np()) ── */

export function ReferencePhoneModel({ instance, snapshot, selected, hovered }: PropModelProps) {
  const setInput = useSimulatorStore((s) => s.setInput)
  const mode = String(instance.properties.mode ?? 'wifi')
  const screenRef = useRef<THREE.Mesh | null>(null)
  const matRef = useRef<THREE.MeshBasicMaterial | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const texRef = useRef<THREE.CanvasTexture | null>(null)

  useEffect(() => {
    screenRef.current?.layers.set(1)
    const c = document.createElement('canvas')
    c.width = 300
    c.height = 600
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    canvasRef.current = c
    texRef.current = t
    if (matRef.current) {
      matRef.current.map = t
      matRef.current.needsUpdate = true
    }
    return () => {
      t.dispose()
      canvasRef.current = null
      texRef.current = null
    }
  }, [])

  useEffect(() => {
    const c = canvasRef.current
    const t = texRef.current
    if (!c || !t) return
    const ctx = c.getContext('2d')!
    const w = c.width
    const h = c.height

    ctx.fillStyle = '#fbf7ef'
    ctx.fillRect(0, 0, w, h)

    // Top status bar
    ctx.fillStyle = '#1e2433'
    ctx.fillRect(0, 0, w, 54)
    ctx.fillStyle = '#f8fafc'
    ctx.font = '700 22px "Barlow Semi Condensed", sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    const headerLabel =
      mode === 'bluetooth'
        ? 'BT · ESP32-Lamp'
        : mode === 'bay'
          ? 'PARKING BAY'
          : mode === 'tank'
            ? 'WATER TANK'
            : '192.168.4.1'
    ctx.fillText(headerLabel, 20, 28)

    // Status pill dot
    ctx.fillStyle = snapshot.running ? '#34d399' : '#94a3b8'
    ctx.beginPath()
    ctx.arc(w - 26, 28, 8, 0, Math.PI * 2)
    ctx.fill()

    const on = snapshot.running && snapshot.active

    if (mode === 'bay') {
      const occupied = snapshot.distance < 30
      const caution = !occupied && snapshot.distance < 65
      ctx.fillStyle = occupied ? '#ef4444' : caution ? '#f59e0b' : '#22c55e'
      ctx.beginPath()
      ctx.roundRect(24, 110, w - 48, 210, 22)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'center'
      ctx.font = '800 44px "Barlow Semi Condensed", sans-serif'
      ctx.fillText(occupied ? 'TAKEN' : caution ? 'CLOSE' : 'FREE', w / 2, 195)
      ctx.font = '600 28px "IBM Plex Mono", monospace'
      ctx.fillText(`${snapshot.distance} cm`, w / 2, 260)
      ctx.fillStyle = '#475569'
      ctx.font = '600 22px "Barlow Semi Condensed", sans-serif'
      ctx.fillText('Wi-Fi Bay Monitor', w / 2, 390)
    } else if (mode === 'tank') {
      const lvl = Math.max(0, Math.min(100, Math.round(snapshot.input)))
      ctx.fillStyle = '#e2e8f0'
      ctx.beginPath()
      ctx.roundRect(65, 115, 170, 290, 18)
      ctx.fill()
      const fillH = Math.round((lvl / 100) * 278)
      ctx.fillStyle = '#3f97df'
      ctx.beginPath()
      ctx.roundRect(71, 121 + (278 - fillH), 158, fillH, 12)
      ctx.fill()
      ctx.fillStyle = '#1e293b'
      ctx.textAlign = 'center'
      ctx.font = '800 42px "IBM Plex Mono", monospace'
      ctx.fillText(`${lvl}%`, w / 2, 465)
      ctx.fillStyle = on ? '#16a34a' : '#64748b'
      ctx.font = '700 24px "Barlow Semi Condensed", sans-serif'
      ctx.fillText(on ? 'PUMP RUNNING' : 'PUMP IDLE', w / 2, 520)
    } else if (mode === 'bluetooth') {
      // Bluetooth SPP chat bubbles
      const lines: Array<[string, boolean]> = on
        ? [
            ['1', true],
            ['LED ON', false],
          ]
        : [
            ['0', true],
            ['LED OFF', false],
          ]
      lines.forEach(([txt, out], idx) => {
        const y = 110 + idx * 82
        ctx.fillStyle = out ? '#3b82f6' : '#e5dfd3'
        ctx.beginPath()
        ctx.roundRect(out ? w - 165 : 22, y, 142, 56, 16)
        ctx.fill()
        ctx.fillStyle = out ? '#ffffff' : '#1e293b'
        ctx.font = '700 24px "IBM Plex Mono", monospace'
        ctx.textAlign = 'center'
        ctx.fillText(txt, out ? w - 94 : 93, y + 29)
      })
      // Bottom toggle button
      ctx.fillStyle = on ? '#2563eb' : '#f08238'
      ctx.beginPath()
      ctx.roundRect(30, 440, w - 60, 88, 20)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.font = '800 28px "Barlow Semi Condensed", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(on ? 'SEND "0" (OFF)' : 'SEND "1" (ON)', w / 2, 485)
    } else {
      // Wi-Fi web toggle UI
      ctx.fillStyle = on ? '#fef3c7' : '#f1ece1'
      ctx.beginPath()
      ctx.arc(w / 2, 225, 76, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = on ? '#f59e0b' : '#94a3b8'
      ctx.beginPath()
      ctx.arc(w / 2, 225, 42, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = '#1e293b'
      ctx.textAlign = 'center'
      ctx.font = '800 32px "Barlow Semi Condensed", sans-serif'
      ctx.fillText(on ? 'LED IS ON' : 'LED IS OFF', w / 2, 345)

      ctx.fillStyle = on ? '#ef4444' : '#f06a24'
      ctx.beginPath()
      ctx.roundRect(34, 420, w - 68, 92, 22)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.font = '800 30px "Barlow Semi Condensed", sans-serif'
      ctx.fillText(on ? 'TURN OFF' : 'TOGGLE LED', w / 2, 468)
    }

    t.needsUpdate = true
  }, [mode, snapshot.running, snapshot.active, snapshot.distance, snapshot.input])

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    setInput(snapshot.input >= 50 ? 0 : 100)
  }

  const tilt = (26 * Math.PI) / 180

  return (
    <group onClick={onClick}>
      {/* Warm wood desktop easel stand matching reference ep() */}
      <mesh position={[0, 0.13, -0.14]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.26, 0.85]} />
        <meshStandardMaterial color="#d9b98b" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.31, 0.3]} castShadow>
        <boxGeometry args={[1.9, 0.14, 0.14]} />
        <meshStandardMaterial color="#d9b98b" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.05, -0.62]} rotation={[-tilt, 0, 0]} castShadow>
        <boxGeometry args={[1.05, 2.1, 0.22]} />
        <meshStandardMaterial color="#d9b98b" roughness={0.7} />
      </mesh>

      {/* Angled Phone Body + Screen */}
      <group position={[0, 0.26, 0]} rotation={[-tilt, 0, 0]}>
        <mesh position={[0, 2.15, -0.14]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 4.3, 0.26]} />
          <meshStandardMaterial color="#2a2e3a" roughness={0.45} />
        </mesh>
        <mesh ref={screenRef} position={[0, 2.15, 0.01]}>
          <planeGeometry args={[1.96, 3.92]} />
          <meshBasicMaterial ref={matRef} color="#ffffff" />
        </mesh>
      </group>
      <PropSelectionRing radius={1.65} visible={selected || hovered} />
    </group>
  )
}

/* ── 3. 8-Key Copper Capacitive Touch Piano PCB (Lesson 6 — Qf()) ───────── */

const PIANO_NOTES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do']
const PIANO_KEY_COLORS = ['#f7c6c0', '#f9d6b2', '#f7e7a8', '#d3eab9', '#bfe5dc', '#c4d7f2', '#dacdf1', '#f3c7dc']

export function ReferenceTouchPianoModel({ snapshot, selected, hovered }: PropModelProps) {
  const setInput = useSimulatorStore((s) => s.setInput)

  const pcbTex = useMemo(
    () =>
      makeTex(840, 360, (ctx, w, h) => {
        ctx.fillStyle = '#253047'
        ctx.fillRect(0, 0, w, h)
        ctx.strokeStyle = 'rgba(212, 178, 110, 0.55)'
        ctx.lineWidth = 4.5
        for (let i = 0; i < 8; i++) {
          const xTop = w / 2 + (i - 3.5) * 32
          const xBot = w / 2 + (i - 3.5) * 96
          ctx.beginPath()
          ctx.moveTo(xTop, 42)
          ctx.lineTo(xTop, 80)
          ctx.lineTo(xBot, 110)
          ctx.lineTo(xBot, 148)
          ctx.stroke()
        }
        ctx.fillStyle = 'rgba(238,239,238,0.9)'
        ctx.font = '700 22px "Barlow Semi Condensed", sans-serif'
        ctx.fillText('TOUCH PIANO', 28, 34)
      }),
    [],
  )

  const keyTextures = useMemo(
    () =>
      PIANO_NOTES.map((note, idx) =>
        makeTex(110, 240, (ctx, w, h) => {
          ctx.fillStyle = PIANO_KEY_COLORS[idx]
          ctx.fillRect(0, 0, w, h)
          ctx.fillStyle = '#2b3245'
          ctx.font = '700 34px "Barlow Semi Condensed", sans-serif'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(note, w / 2, h - 32)
        }),
      ),
    [],
  )

  useEffect(() => {
    return () => {
      pcbTex.dispose()
      keyTextures.forEach((t) => t.dispose())
    }
  }, [pcbTex, keyTextures])

  const W = 6.9
  const D = 2.85

  return (
    <group>
      {/* Navy Carrier PCB */}
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, 0.16, D]} />
        <meshStandardMaterial attach="material-0" color="#202a3e" roughness={0.6} />
        <meshStandardMaterial attach="material-1" color="#202a3e" roughness={0.6} />
        <meshStandardMaterial attach="material-2" map={pcbTex} roughness={0.6} />
        <meshStandardMaterial attach="material-3" color="#202a3e" roughness={0.6} />
        <meshStandardMaterial attach="material-4" color="#202a3e" roughness={0.6} />
        <meshStandardMaterial attach="material-5" color="#202a3e" roughness={0.6} />
      </mesh>
      {/* 8-pin header bar along back edge */}
      <mesh position={[0, 0.28, -1.12]} castShadow>
        <boxGeometry args={[2.25, 0.24, 0.26]} />
        <meshStandardMaterial color="#1f2129" roughness={0.55} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[(i - 3.5) * 0.255, 0.44, -1.12]}>
          <boxGeometry args={[0.06, 0.36, 0.06]} />
          <meshStandardMaterial color="#dcbf74" roughness={0.3} metalness={0.62} />
        </mesh>
      ))}
      {/* 8 Pastel Rainbow Capacitive Keys with Copper Touch Pads */}
      {PIANO_NOTES.map((note, idx) => {
        const mappedNote = (idx % 4) + 1
        const active = snapshot.running && snapshot.active && snapshot.note === mappedNote
        const x = (idx - 3.5) * 0.8
        return (
          <group
            key={`${note}-${idx}`}
            position={[x, active ? 0.12 : 0.17, 0.32]}
            onClick={(e) => {
              e.stopPropagation()
              setInput(snapshot.note === mappedNote ? 0 : mappedNote)
            }}
          >
            <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.72, 0.2, 1.82]} />
              <meshStandardMaterial attach="material-0" color={PIANO_KEY_COLORS[idx]} roughness={0.5} />
              <meshStandardMaterial attach="material-1" color={PIANO_KEY_COLORS[idx]} roughness={0.5} />
              <meshStandardMaterial attach="material-2" map={keyTextures[idx]} roughness={0.5} />
              <meshStandardMaterial attach="material-3" color={PIANO_KEY_COLORS[idx]} roughness={0.5} />
              <meshStandardMaterial attach="material-4" color={PIANO_KEY_COLORS[idx]} roughness={0.5} />
              <meshStandardMaterial attach="material-5" color={PIANO_KEY_COLORS[idx]} roughness={0.5} />
            </mesh>
            {/* Copper Capacitive Pad */}
            <mesh position={[0, 0.21, -0.2]}>
              <boxGeometry args={[0.46, 0.025, 0.96]} />
              <meshStandardMaterial
                color="#d39a58"
                roughness={0.35}
                metalness={0.65}
                emissive="#ff8a3a"
                emissiveIntensity={active ? 0.85 : 0}
              />
            </mesh>
          </group>
        )
      })}
      <PropSelectionRing radius={3.6} visible={selected || hovered} />
    </group>
  )
}

/* ── 4. RGB Mood Lamp on Wooden Pedestal (Lesson 8 — Bh()) ──────────────── */

export function ReferenceMoodLampModel({ snapshot, selected, hovered }: PropModelProps) {
  const lit = snapshot.running
  const col = lit ? snapshot.color : '#f4f0e8'

  const labelTex = useMemo(
    () =>
      makeTex(120, 260, (ctx, w, h) => {
        ctx.fillStyle = '#c9a26e'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#5a3d22'
        ctx.font = '700 32px "Barlow Semi Condensed", sans-serif'
        ctx.textBaseline = 'middle'
        ;['R', 'G', 'B', 'GND'].forEach((lbl, i) => {
          ctx.fillText(lbl, 12, h / 2 + (i - 1.5) * 60)
        })
      }),
    [],
  )

  useEffect(() => () => labelTex.dispose(), [labelTex])

  return (
    <group>
      {/* Warm wooden pedestal */}
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.8, 0.68, 2.1]} />
        <meshStandardMaterial color="#c9a26e" roughness={0.75} />
      </mesh>
      {/* 4-pin header block on left end of pedestal */}
      <mesh position={[-1.42, 0.8, 0]} castShadow>
        <boxGeometry args={[0.25, 0.24, 1.0]} />
        <meshStandardMaterial color="#1f2129" roughness={0.55} />
      </mesh>
      {[-0.36, -0.12, 0.12, 0.36].map((z, i) => (
        <mesh key={i} position={[-1.42, 0.96, z]}>
          <boxGeometry args={[0.06, 0.35, 0.06]} />
          <meshStandardMaterial color="#dcbf74" roughness={0.3} metalness={0.62} />
        </mesh>
      ))}
      <mesh position={[-1.02, 0.69, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.46, 1.0]} />
        <meshStandardMaterial map={labelTex} roughness={0.7} />
      </mesh>
      {/* Turned wooden collar */}
      <mesh position={[0.55, 0.82, 0]} castShadow>
        <cylinderGeometry args={[0.82, 0.92, 0.3, 36]} />
        <meshStandardMaterial color="#a9834f" roughness={0.6} />
      </mesh>
      {/* Frosted glass mood globe */}
      <mesh position={[0.55, 2.22, 0]} castShadow>
        <sphereGeometry args={[1.34, 40, 28]} />
        <meshStandardMaterial
          color={col}
          roughness={0.62}
          metalness={0.0}
          emissive={lit ? col : '#000000'}
          emissiveIntensity={lit ? 0.95 : 0.04}
        />
      </mesh>
      {lit && <Layer1Glow position={[0.55, 2.22, 0]} color={col} scale={4.6} opacity={0.55} />}
      <PropSelectionRing radius={2.2} visible={selected || hovered} />
    </group>
  )
}

/* ── 5. 3-Button Tactile Control Pad PCB (Lessons 8 & 20 — vm()) ────────── */

export function ReferenceTactilePadModel({ instance, snapshot, selected, hovered }: PropModelProps) {
  const setInput = useSimulatorStore((s) => s.setInput)
  const colors = (instance.properties.colors as string[] | undefined) ?? ['#e3604b', '#3fae6a', '#3d7be0']

  const pcbTex = useMemo(
    () =>
      makeTex(420, 220, (ctx, w, h) => {
        ctx.fillStyle = '#25344f'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = 'rgba(255,255,255,0.88)'
        ctx.font = '700 22px "Barlow Semi Condensed", sans-serif'
        ctx.textAlign = 'center'
        ;['K1', 'K2', 'K3', 'GND'].forEach((lbl, i) => {
          ctx.fillText(lbl, w / 2 + (i - 1.5) * 44, 34)
        })
      }),
    [],
  )
  useEffect(() => () => pcbTex.dispose(), [pcbTex])

  return (
    <group>
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 0.16, 1.8]} />
        <meshStandardMaterial attach="material-0" color="#1e2a40" roughness={0.6} />
        <meshStandardMaterial attach="material-1" color="#1e2a40" roughness={0.6} />
        <meshStandardMaterial attach="material-2" map={pcbTex} roughness={0.6} />
        <meshStandardMaterial attach="material-3" color="#1e2a40" roughness={0.6} />
        <meshStandardMaterial attach="material-4" color="#1e2a40" roughness={0.6} />
        <meshStandardMaterial attach="material-5" color="#1e2a40" roughness={0.6} />
      </mesh>
      {/* 4 header pins */}
      {[-0.39, -0.13, 0.13, 0.39].map((x, i) => (
        <mesh key={i} position={[x, 0.28, -0.68]}>
          <boxGeometry args={[0.055, 0.3, 0.055]} />
          <meshStandardMaterial color="#dcbf74" roughness={0.3} metalness={0.62} />
        </mesh>
      ))}
      {/* 3 Colored Tactile Buttons */}
      {colors.slice(0, 3).map((hex, i) => {
        const bx = (i - 1) * 0.95
        const targetVal = i === 0 ? 15 : i === 1 ? 50 : 88
        const active = Math.abs(snapshot.input - targetVal) < 20
        return (
          <group
            key={i}
            position={[bx, 0.16, 0.24]}
            onClick={(e) => {
              e.stopPropagation()
              setInput(targetVal)
            }}
          >
            <mesh position={[0, 0.09, 0]} castShadow>
              <boxGeometry args={[0.68, 0.18, 0.68]} />
              <meshStandardMaterial color="#2b303c" roughness={0.55} />
            </mesh>
            <mesh position={[0, active ? 0.2 : 0.25, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.26, 0.16, 20]} />
              <meshStandardMaterial color={hex} roughness={0.4} />
            </mesh>
          </group>
        )
      })}
      <PropSelectionRing radius={1.9} visible={selected || hovered} />
    </group>
  )
}

/* ── 6. LDR Sensor Breakout PCB + Sliding Dark Cap (Lesson 9 — Kh() + qh()) ── */

export function ReferenceLdrModuleModel({ snapshot, selected, hovered }: PropModelProps) {
  const capRef = useRef<THREE.Group | null>(null)
  const darkness = 1 - Math.max(0, Math.min(1, snapshot.input / 100))

  const ldrFaceTex = useMemo(
    () =>
      makeTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#d9a35e'
        ctx.fillRect(0, 0, w, h)
        ctx.strokeStyle = '#a8452a'
        ctx.lineWidth = 14
        ctx.lineCap = 'round'
        ctx.beginPath()
        for (let row = 0; row < 5; row++) {
          const y = 44 + row * 42
          if (row % 2 === 0) {
            ctx.moveTo(46, y)
            ctx.lineTo(w - 46, y)
          } else {
            ctx.moveTo(w - 46, y)
            ctx.lineTo(46, y)
          }
        }
        ctx.stroke()
      }),
    [],
  )

  const pcbTex = useMemo(
    () =>
      makeTex(240, 260, (ctx, w, h) => {
        ctx.fillStyle = '#2b3a5c'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = 'rgba(255,255,255,0.9)'
        ctx.font = '700 26px "Barlow Semi Condensed", sans-serif'
        ctx.textAlign = 'center'
        ;['GND', 'OUT', 'VCC'].forEach((lbl, i) => {
          ctx.fillText(lbl, w / 2 + (i - 1) * 62, 34)
        })
      }),
    [],
  )

  useEffect(() => {
    return () => {
      ldrFaceTex.dispose()
      pcbTex.dispose()
    }
  }, [ldrFaceTex, pcbTex])

  useFrame(() => {
    if (!capRef.current) return
    // Slides smoothly over the LDR disc when dark, slides right when bright
    const targetX = (1 - darkness) * 2.15
    const targetY = targetX < 0.8 ? 0.16 : 0
    capRef.current.position.x = THREE.MathUtils.lerp(capRef.current.position.x, targetX, 0.16)
    capRef.current.position.y = THREE.MathUtils.lerp(capRef.current.position.y, targetY, 0.16)
  })

  return (
    <group>
      {/* Blue LDR Sensor PCB */}
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.65, 0.16, 1.95]} />
        <meshStandardMaterial attach="material-0" color="#22304c" roughness={0.6} />
        <meshStandardMaterial attach="material-1" color="#22304c" roughness={0.6} />
        <meshStandardMaterial attach="material-2" map={pcbTex} roughness={0.6} />
        <meshStandardMaterial attach="material-3" color="#22304c" roughness={0.6} />
        <meshStandardMaterial attach="material-4" color="#22304c" roughness={0.6} />
        <meshStandardMaterial attach="material-5" color="#22304c" roughness={0.6} />
      </mesh>
      {/* 3-pin header */}
      {[-0.26, 0, 0.26].map((x, i) => (
        <mesh key={i} position={[x, 0.28, -0.78]}>
          <boxGeometry args={[0.055, 0.3, 0.055]} />
          <meshStandardMaterial color="#dcbf74" roughness={0.3} metalness={0.62} />
        </mesh>
      ))}
      {/* LDR Disc */}
      <mesh position={[0, 0.32, 0.22]} castShadow>
        <cylinderGeometry args={[0.36, 0.36, 0.14, 24]} />
        <meshStandardMaterial attach="material-0" color="#c98d4f" roughness={0.5} />
        <meshStandardMaterial attach="material-1" map={ldrFaceTex} roughness={0.45} />
        <meshStandardMaterial attach="material-2" color="#b97f45" roughness={0.5} />
      </mesh>
      {/* Sliding Dark Shading Cap matching reference qh() */}
      <group ref={capRef} position={[1.4, 0, 0.22]}>
        <mesh position={[0, 0.56, 0]} castShadow>
          <cylinderGeometry args={[0.72, 0.76, 1.12, 28]} />
          <meshStandardMaterial color="#3a3f4b" roughness={0.55} />
        </mesh>
        <mesh position={[0, 1.14, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.16, 18]} />
          <meshStandardMaterial color="#2a2f3a" roughness={0.5} />
        </mesh>
      </group>
      <PropSelectionRing radius={1.6} visible={selected || hovered} />
    </group>
  )
}

/* ── 7. Architectural Table / Night Lamp (Lesson 9 — $h()) ──────────────── */

export function ReferenceDeskLampModel({ snapshot, selected, hovered }: PropModelProps) {
  const lit = Boolean(snapshot.running && snapshot.active)
  const coneRef = useRef<THREE.Mesh | null>(null)
  const poolRef = useRef<THREE.Mesh | null>(null)

  const baseGeo = useMemo(() => {
    const pts = [
      [0, 0],
      [0.52, 0],
      [0.59, 0.05],
      [0.57, 0.15],
      [0.5, 0.24],
      [0.66, 0.46],
      [0.79, 0.78],
      [0.77, 1.1],
      [0.63, 1.38],
      [0.4, 1.58],
      [0.26, 1.69],
      [0.24, 1.8],
      [0, 1.8],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    return new THREE.LatheGeometry(pts, 40)
  }, [])

  useEffect(() => () => baseGeo.dispose(), [baseGeo])

  useEffect(() => {
    coneRef.current?.layers.set(1)
    poolRef.current?.layers.set(1)
  }, [lit])

  return (
    <group>
      {/* Terracotta lathed ceramic base */}
      <mesh geometry={baseGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#d98c5f" roughness={0.32} />
      </mesh>
      {/* Cream ceramic band */}
      <mesh position={[0, 0.93, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.795, 0.036, 8, 40]} />
        <meshStandardMaterial color="#f4ead6" roughness={0.4} />
      </mesh>
      {/* Brass stem & socket */}
      <mesh position={[0, 2.1, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.14, 0.6, 16]} />
        <meshStandardMaterial color="#c9a14a" roughness={0.35} metalness={0.7} />
      </mesh>
      <mesh position={[0, 2.55, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 0.3, 16]} />
        <meshStandardMaterial color="#2b2f38" roughness={0.5} />
      </mesh>
      {/* Bulb */}
      <mesh position={[0, 2.95, 0]}>
        <sphereGeometry args={[0.3, 20, 16]} />
        <meshStandardMaterial
          color="#fff6dc"
          roughness={0.3}
          emissive="#ffd27a"
          emissiveIntensity={lit ? 1.8 : 0.05}
        />
      </mesh>
      {/* Conical Lamp Shade */}
      <mesh position={[0, 3.08, 0]} castShadow>
        <cylinderGeometry args={[0.78, 1.48, 1.38, 40, 1, true]} />
        <meshStandardMaterial
          color="#f4ead6"
          roughness={0.8}
          emissive="#ffc35c"
          emissiveIntensity={lit ? 0.72 : 0}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Top & bottom trim rings */}
      <mesh position={[0, 3.77, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.78, 0.035, 8, 40]} />
        <meshStandardMaterial color="#c9b48a" roughness={0.5} />
      </mesh>
      <mesh position={[0, 2.39, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.48, 0.035, 8, 40]} />
        <meshStandardMaterial color="#c9b48a" roughness={0.5} />
      </mesh>
      {/* Warm translucent light cone & floor pool (Layer 1 — no ink outline) */}
      {lit && (
        <>
          <mesh ref={coneRef} position={[0, 1.2, 0]}>
            <cylinderGeometry args={[1.4, 2.1, 2.38, 36, 1, true]} />
            <meshBasicMaterial color="#ffc53d" transparent opacity={0.18} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh ref={poolRef} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.15, 36]} />
            <meshBasicMaterial color="#ffc84b" transparent opacity={0.22} depthWrite={false} />
          </mesh>
          <Layer1Glow position={[0, 3.05, 0]} color="#ffd27a" scale={3.6} opacity={0.62} />
        </>
      )}
      <PropSelectionRing radius={1.65} visible={selected || hovered} />
    </group>
  )
}

/* ── 8. Vertical 3-LED Traffic Light Module (Lesson 15 — Lp()) ──────────── */

export function ReferenceTrafficLightModel({ snapshot, selected, hovered }: PropModelProps) {
  const running = snapshot.running
  const dist = snapshot.distance
  const redOn = running && dist < 30
  const yellowOn = running && dist >= 30 && dist < 60
  const greenOn = running && dist >= 60

  const leds = [
    { color: '#e8392e', y: 2.55, on: redOn },
    { color: '#f2c23a', y: 1.75, on: yellowOn },
    { color: '#3fbf6a', y: 0.95, on: greenOn },
  ]

  return (
    <group>
      {/* Vertical dark slate PCB */}
      <mesh position={[0, 1.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.05, 2.85, 0.16]} />
        <meshStandardMaterial color="#2c3242" roughness={0.55} />
      </mesh>
      {/* Base header housing & 4 metal pins */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.98, 0.24, 0.24]} />
        <meshStandardMaterial color="#24272f" roughness={0.5} />
      </mesh>
      {[-0.36, -0.12, 0.12, 0.36].map((x, i) => (
        <mesh key={i} position={[x, 0.04, 0]}>
          <boxGeometry args={[0.06, 0.26, 0.06]} />
          <meshStandardMaterial color="#d9d4ca" roughness={0.3} metalness={0.7} />
        </mesh>
      ))}
      {/* Red, Yellow, Green LED domes + bezels */}
      {leds.map((l, idx) => (
        <group key={idx} position={[0, l.y, 0.1]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.3, 0.08, 24]} />
            <meshStandardMaterial color="#e9e4d8" roughness={0.5} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.02]}>
            <sphereGeometry args={[0.25, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial
              color={l.color}
              roughness={0.25}
              emissive={l.color}
              emissiveIntensity={l.on ? 1.85 : 0.06}
            />
          </mesh>
          {l.on && <Layer1Glow position={[0, 0, 0.32]} color={l.color} scale={1.7} opacity={0.72} />}
        </group>
      ))}
      <PropSelectionRing radius={0.95} visible={selected || hovered} />
    </group>
  )
}

/* ── 9. Laser Barrier Gate + Asphalt Road + Car (Lesson 12 — jm/Nm/Rm/Bm) ── */

export function ReferenceLaserGateAssembly({ snapshot, selected, hovered }: PropModelProps) {
  const setInput = useSimulatorStore((s) => s.setInput)
  const blocked = snapshot.active
  const beamRef = useRef<THREE.Mesh | null>(null)
  const carRef = useRef<THREE.Group | null>(null)

  const roadTex = useMemo(
    () =>
      makeTex(640, 260, (ctx, w, h) => {
        ctx.fillStyle = '#545861'
        ctx.fillRect(0, 0, w, h)
        // Subtle dashed centerline
        ctx.strokeStyle = 'rgba(246, 239, 225, 0.72)'
        ctx.lineWidth = 6
        ctx.setLineDash([28, 22])
        ctx.beginPath()
        ctx.moveTo(20, h / 2)
        ctx.lineTo(w - 20, h / 2)
        ctx.stroke()
        // Solid white stop line before barrier
        ctx.setLineDash([])
        ctx.fillStyle = '#f6efe1'
        ctx.fillRect(w * 0.42, 16, 12, h - 32)
      }),
    [],
  )

  useEffect(() => () => roadTex.dispose(), [roadTex])

  useEffect(() => {
    beamRef.current?.layers.set(1)
  }, [blocked])

  useFrame(() => {
    if (!carRef.current) return
    const targetX = blocked ? 0.5 : 3.2
    carRef.current.position.x = THREE.MathUtils.lerp(carRef.current.position.x, targetX, 0.14)
  })

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    setInput(blocked ? 0 : 100)
  }

  return (
    <group onClick={onClick}>
      {/* Asphalt Road Strip */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[12.5, 0.06, 4.0]} />
        <meshStandardMaterial attach="material-0" color="#474b54" roughness={0.85} />
        <meshStandardMaterial attach="material-1" color="#474b54" roughness={0.85} />
        <meshStandardMaterial attach="material-2" map={roadTex} roughness={0.85} />
        <meshStandardMaterial attach="material-3" color="#474b54" roughness={0.85} />
        <meshStandardMaterial attach="material-4" color="#474b54" roughness={0.85} />
        <meshStandardMaterial attach="material-5" color="#474b54" roughness={0.85} />
      </mesh>

      {/* Laser Emitter on Wooden Stand (front side of road, z = +2.55) */}
      <group position={[0.9, 0, 2.55]}>
        <mesh position={[0, 0.14, 0.25]} castShadow receiveShadow>
          <boxGeometry args={[1.45, 0.28, 1.75]} />
          <meshStandardMaterial color="#c9a26e" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.62, 0.65]} castShadow>
          <boxGeometry args={[1.25, 0.66, 0.72]} />
          <meshStandardMaterial color="#2b2f38" roughness={0.6} />
        </mesh>
        {/* Brass KY-008 Laser Barrel */}
        <mesh position={[0, 0.86, -0.05]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.78, 20]} />
          <meshStandardMaterial color="#c9a14a" roughness={0.35} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0.86, -0.46]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.25, 0.25, 0.14, 20]} />
          <meshStandardMaterial color="#2b2f38" roughness={0.5} />
        </mesh>
      </group>

      {/* Laser Receiver Stand (back side of road, z = -2.45) */}
      <group position={[0.9, 0, -2.45]}>
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 0.28, 1.0]} />
          <meshStandardMaterial color="#c9a26e" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.15, -0.12]} castShadow>
          <boxGeometry args={[1.28, 1.85, 0.16]} />
          <meshStandardMaterial color="#22304c" roughness={0.55} />
        </mesh>
        {/* Photodiode Eye */}
        <mesh position={[0, 0.86, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 0.14, 20]} />
          <meshStandardMaterial
            color="#e8392e"
            emissive="#e8392e"
            emissiveIntensity={!blocked ? 1.5 : 0.08}
            roughness={0.3}
          />
        </mesh>
        {!blocked && <Layer1Glow position={[0, 0.86, 0.2]} color="#ff3a26" scale={0.95} opacity={0.75} />}
      </group>

      {/* Red Laser Beam across Road (stops at car when blocked) */}
      <mesh
        ref={beamRef}
        position={[0.9, 0.86, blocked ? 1.1 : 0.02]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <cylinderGeometry args={[0.045, 0.045, blocked ? 2.1 : 4.6, 12]} />
        <meshBasicMaterial color="#ff2c1c" transparent opacity={0.88} />
      </mesh>

      {/* 3D Toy Car driving into the laser beam */}
      <group ref={carRef} position={[3.2, 0.06, 0]} rotation={[0, -Math.PI / 2, 0]} scale={1.15}>
        <ParkingCar />
      </group>

      <PropSelectionRing radius={3.2} visible={selected || hovered} />
    </group>
  )
}

/* ── 10. Automatic Water Tank + Pump + Well + Pipes (Lesson 16 — sp/Cp/Ep) ─ */

export function ReferenceWaterTankModel({ snapshot, selected, hovered }: PropModelProps) {
  const glassRefs = useRef<Array<THREE.Mesh | null>>([])
  const scaleRef = useRef<THREE.Mesh | null>(null)
  const level = Math.max(0.05, Math.min(0.95, snapshot.input / 100))

  const scaleTex = useMemo(
    () =>
      makeTex(120, 420, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h)
        ctx.fillStyle = '#1e293b'
        ctx.font = '700 22px "Barlow Semi Condensed", sans-serif'
        ctx.fillText('HIGH', 14, 52)
        ctx.fillStyle = '#3b82f6'
        ctx.fillRect(14, 66, 86, 4)
        ctx.fillStyle = '#1e293b'
        ctx.fillText('LOW', 14, h - 78)
        ctx.fillStyle = '#ef4444'
        ctx.fillRect(14, h - 64, 86, 4)
      }),
    [],
  )
  useEffect(() => () => scaleTex.dispose(), [scaleTex])

  useEffect(() => {
    glassRefs.current.forEach((m) => m?.layers.set(1))
    scaleRef.current?.layers.set(1)
  }, [])

  const W = 3.4
  const H = 4.2
  const D = 3.4

  return (
    <group>
      {/* Cream base & 4 corner pillars & lid matching sp() */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[W + 0.3, 0.28, D + 0.3]} />
        <meshStandardMaterial color="#e7e2d8" roughness={0.55} />
      </mesh>
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], i) => (
        <mesh key={i} position={[(W / 2) * sx, H / 2, (D / 2) * sz]} castShadow>
          <boxGeometry args={[0.26, H, 0.26]} />
          <meshStandardMaterial color="#e7e2d8" roughness={0.55} />
        </mesh>
      ))}
      <mesh position={[0, H, 0]} castShadow receiveShadow>
        <boxGeometry args={[W + 0.3, 0.26, D + 0.3]} />
        <meshStandardMaterial color="#e7e2d8" roughness={0.55} />
      </mesh>
      {/* Waterproof ultrasonic probe mounted in lid (fp) */}
      <mesh position={[0.45, H + 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.45, 0.45, 0.56, 24]} />
        <meshStandardMaterial color="#23262e" roughness={0.7} />
      </mesh>
      <mesh position={[0.45, H + 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.62, 0.62, 0.16, 24]} />
        <meshStandardMaterial color="#30343e" roughness={0.65} />
      </mesh>
      {/* Translucent Glass Walls (Layer 1) */}
      {[
        { pos: [0, H / 2, D / 2] as const, rot: 0, w: W },
        { pos: [0, H / 2, -D / 2] as const, rot: 0, w: W },
        { pos: [W / 2, H / 2, 0] as const, rot: Math.PI / 2, w: D },
        { pos: [-W / 2, H / 2, 0] as const, rot: Math.PI / 2, w: D },
      ].map((wall, i) => (
        <mesh
          key={i}
          ref={(el) => {
            glassRefs.current[i] = el
          }}
          position={[wall.pos[0], wall.pos[1], wall.pos[2]]}
          rotation={[0, wall.rot, 0]}
        >
          <planeGeometry args={[wall.w, H - 0.3]} />
          <meshStandardMaterial
            color="#d8eef6"
            roughness={0.12}
            transparent
            opacity={0.22}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {/* Live Rising Blue Water Column */}
      <mesh position={[0, 0.28 + ((H - 0.65) * level) / 2, 0]}>
        <boxGeometry args={[W - 0.24, Math.max(0.1, (H - 0.65) * level), D - 0.24]} />
        <meshStandardMaterial color="#3f97df" roughness={0.2} transparent opacity={0.78} />
      </mesh>
      {/* High / Low Level Scale */}
      <mesh ref={scaleRef} position={[W / 2 - 0.72, H / 2, D / 2 + 0.04]}>
        <planeGeometry args={[0.85, H - 0.7]} />
        <meshBasicMaterial map={scaleTex} transparent depthWrite={false} />
      </mesh>
      {/* Side Brass Spout Tap */}
      <mesh position={[W / 2 + 0.28, 0.85, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.65, 16]} />
        <meshStandardMaterial color="#c9a45a" roughness={0.35} metalness={0.6} />
      </mesh>
      <mesh position={[W / 2 + 0.56, 0.68, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.42, 16]} />
        <meshStandardMaterial color="#c9a45a" roughness={0.35} metalness={0.6} />
      </mesh>
      <mesh position={[W / 2 + 0.32, 1.02, 0]} castShadow>
        <boxGeometry args={[0.55, 0.12, 0.12]} />
        <meshStandardMaterial color="#d6574a" roughness={0.5} />
      </mesh>
      <PropSelectionRing radius={2.5} visible={selected || hovered} />
    </group>
  )
}

export function ReferenceSurfacePumpModel({ snapshot, selected, hovered }: PropModelProps) {
  const fanRef = useRef<THREE.Group | null>(null)
  const pumping = Boolean(snapshot.running && snapshot.active)

  const plateTex = useMemo(
    () =>
      makeTex(220, 120, (ctx, w, h) => {
        ctx.fillStyle = '#e9e6df'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#1b2333'
        ctx.font = '700 40px "Barlow Semi Condensed", sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('230 V ~', w / 2, 50)
        ctx.font = '600 32px "Barlow Semi Condensed", sans-serif'
        ctx.fillText('370 W', w / 2, 94)
      }),
    [],
  )
  useEffect(() => () => plateTex.dispose(), [plateTex])

  useFrame((_, delta) => {
    if (fanRef.current && pumping) {
      fanRef.current.rotation.x += delta * 14
    }
  })

  return (
    <group>
      {/* Heavy Slate Base */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.1, 0.28, 2.0]} />
        <meshStandardMaterial color="#4b505c" roughness={0.55} />
      </mesh>
      {/* Blue Motor Feet */}
      {[-0.95, 0.85].map((x, i) => (
        <mesh key={i} position={[x, 0.52, 0]} castShadow>
          <boxGeometry args={[0.45, 0.5, 1.6]} />
          <meshStandardMaterial color="#3266b8" roughness={0.5} />
        </mesh>
      ))}
      {/* Blue Finned Motor Body */}
      <mesh position={[-0.35, 1.32, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.92, 0.92, 2.35, 32]} />
        <meshStandardMaterial color="#3a75cc" roughness={0.45} />
      </mesh>
      {/* Cooling Fins */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[-1.25 + i * 0.36, 1.32, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.98, 0.98, 0.1, 32]} />
          <meshStandardMaterial color="#3a75cc" roughness={0.45} />
        </mesh>
      ))}
      {/* Spinning Orange Fan Assembly at Rear */}
      <group ref={fanRef} position={[-1.72, 1.32, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.22, 16]} />
          <meshStandardMaterial color="#e9e6df" roughness={0.4} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation={[(i / 4) * Math.PI * 2, 0, 0]}>
            <mesh position={[0, 0.45, 0]} rotation={[0, 0.45, 0]}>
              <boxGeometry args={[0.06, 0.68, 0.42]} />
              <meshStandardMaterial color="#ff7a1f" roughness={0.4} emissive="#ff7a1f" emissiveIntensity={0.22} />
            </mesh>
          </group>
        ))}
      </group>
      {/* Brushed Silver Volute Head & Pipe Ports */}
      <mesh position={[1.22, 1.32, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[1.08, 1.08, 0.9, 32]} />
        <meshStandardMaterial color="#c7cbd2" roughness={0.3} metalness={0.6} />
      </mesh>
      <mesh position={[1.22, 2.75, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.95, 20]} />
        <meshStandardMaterial color="#c7cbd2" roughness={0.3} metalness={0.6} />
      </mesh>
      <mesh position={[2.05, 1.32, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.72, 20]} />
        <meshStandardMaterial color="#c7cbd2" roughness={0.3} metalness={0.6} />
      </mesh>
      {/* Top Junction Box + Nameplate + Green Running LED */}
      <mesh position={[-0.5, 2.38, 0]} castShadow>
        <boxGeometry args={[1.1, 0.64, 0.92]} />
        <meshStandardMaterial color="#3a75cc" roughness={0.45} />
      </mesh>
      <mesh position={[-0.5, 2.72, 0.08]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.84, 0.46]} />
        <meshStandardMaterial map={plateTex} roughness={0.55} />
      </mesh>
      <mesh position={[-0.2, 2.4, 0.48]}>
        <sphereGeometry args={[0.15, 16, 12]} />
        <meshStandardMaterial
          color="#3fd27a"
          emissive="#3fd27a"
          emissiveIntensity={pumping ? 1.8 : 0.06}
          roughness={0.25}
        />
      </mesh>
      {pumping && <Layer1Glow position={[-0.2, 2.4, 0.66]} color="#3fd27a" scale={1.1} opacity={0.72} />}
      <PropSelectionRing radius={2.2} visible={selected || hovered} />
    </group>
  )
}

/* ── 11. 4x3 Matrix Keypad PCB (Lesson 17 — Ah()) ───────────────────────── */

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']

export function ReferenceKeypadModel({ snapshot, selected, hovered }: PropModelProps) {
  const pressDigit = useSimulatorStore((s) => s.pressKeypadDigit)

  const keyTextures = useMemo(
    () =>
      KEYPAD_KEYS.map((k) => {
        const accent = k === '*' || k === '#'
        return makeTex(96, 96, (ctx, w, h) => {
          ctx.fillStyle = accent ? '#f0a53a' : '#f1eee7'
          ctx.fillRect(0, 0, w, h)
          ctx.fillStyle = accent ? '#ffffff' : '#1f2433'
          ctx.font = '700 60px "Barlow Semi Condensed", sans-serif'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(k, w / 2, h / 2 + 3)
        })
      }),
    [],
  )

  useEffect(() => () => keyTextures.forEach((t) => t.dispose()), [keyTextures])

  return (
    <group>
      {/* Dark Navy PCB Body */}
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 0.16, 4.4]} />
        <meshStandardMaterial color="#1f2433" roughness={0.6} />
      </mesh>
      {/* 7-pin Header at Top Edge */}
      <mesh position={[0, 0.24, -1.9]} castShadow>
        <boxGeometry args={[1.95, 0.22, 0.26]} />
        <meshStandardMaterial color="#171b27" roughness={0.55} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[(i - 3) * 0.255, 0.4, -1.9]}>
          <boxGeometry args={[0.055, 0.34, 0.055]} />
          <meshStandardMaterial color="#dcbf74" roughness={0.3} metalness={0.62} />
        </mesh>
      ))}
      {/* 12 Tactile Printed Keys */}
      {KEYPAD_KEYS.map((k, idx) => {
        const col = idx % 3
        const row = Math.floor(idx / 3)
        const pressed = snapshot.running && snapshot.code.includes(k)
        return (
          <mesh
            key={k}
            position={[(col - 1) * 0.96, pressed ? 0.19 : 0.25, -1.08 + row * 0.96]}
            castShadow
            onClick={(e) => {
              e.stopPropagation()
              if (/^\d$/.test(k)) pressDigit(k)
            }}
          >
            <boxGeometry args={[0.84, 0.18, 0.84]} />
            <meshStandardMaterial attach="material-0" color="#d9d5cc" roughness={0.5} />
            <meshStandardMaterial attach="material-1" color="#d9d5cc" roughness={0.5} />
            <meshStandardMaterial attach="material-2" map={keyTextures[idx]} roughness={0.48} />
            <meshStandardMaterial attach="material-3" color="#d9d5cc" roughness={0.5} />
            <meshStandardMaterial attach="material-4" color="#d9d5cc" roughness={0.5} />
            <meshStandardMaterial attach="material-5" color="#d9d5cc" roughness={0.5} />
          </mesh>
        )
      })}
      <PropSelectionRing radius={2.4} visible={selected || hovered} />
    </group>
  )
}

/* ── 12. Metal Safe with Gold Bullion & Servo Lock (Lesson 17 — Ph()) ───── */

export function ReferenceSafeBoxModel({ snapshot, selected, hovered }: PropModelProps) {
  const hingeRef = useRef<THREE.Group | null>(null)
  const latchRef = useRef<THREE.Group | null>(null)
  const unlocked = Boolean(snapshot.running && snapshot.active)

  useFrame(() => {
    if (latchRef.current) {
      const targetLatch = unlocked ? -Math.PI / 2 : 0
      latchRef.current.rotation.z = THREE.MathUtils.lerp(latchRef.current.rotation.z, targetLatch, 0.16)
    }
    if (hingeRef.current) {
      const targetDoor = unlocked ? -Math.PI * 0.34 : 0
      hingeRef.current.rotation.y = THREE.MathUtils.lerp(hingeRef.current.rotation.y, targetDoor, 0.12)
    }
  })

  const W = 5.4
  const H = 3.8
  const D = 3.0

  return (
    <group>
      {/* Heavy Dark Base & Steel Body */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, 0.28, D]} />
        <meshStandardMaterial color="#3d434e" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0, H / 2 + 0.14, -D / 2 + 0.12]} castShadow receiveShadow>
        <boxGeometry args={[W, H - 0.28, 0.24]} />
        <meshStandardMaterial color="#68707d" roughness={0.42} metalness={0.4} />
      </mesh>
      {[-W / 2 + 0.12, W / 2 - 0.12].map((x, i) => (
        <mesh key={i} position={[x, H / 2 + 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, H - 0.28, D]} />
          <meshStandardMaterial color="#68707d" roughness={0.42} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, H - 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, 0.28, D]} />
        <meshStandardMaterial color="#68707d" roughness={0.42} metalness={0.4} />
      </mesh>
      {/* Right-side fixed steel panel housing lock servo */}
      <mesh position={[1.65, H / 2 + 0.1, D / 2 - 0.12]} castShadow>
        <boxGeometry args={[2.0, H - 0.45, 0.24]} />
        <meshStandardMaterial color="#68707d" roughness={0.42} metalness={0.4} />
      </mesh>
      {/* 6 Stacked Gold Bullion Bars Inside! */}
      {[
        [-1.85, 0.48, -0.25],
        [-0.9, 0.48, -0.25],
        [0.05, 0.48, -0.25],
        [-1.38, 0.82, -0.25],
        [-0.42, 0.82, -0.25],
        [-0.9, 1.16, -0.25],
      ].map(([gx, gy, gz], i) => (
        <mesh key={i} position={[gx, gy, gz]} castShadow>
          <boxGeometry args={[0.82, 0.32, 1.15]} />
          <meshStandardMaterial color="#e3ad2b" roughness={0.28} metalness={0.78} />
        </mesh>
      ))}
      {/* Hinged Steel Door with Combination Dial & Chrome Bar Handle */}
      <group ref={hingeRef} position={[-W / 2 + 0.18, 0.34, D / 2]}>
        <mesh position={[1.62, (H - 0.65) / 2, 0.14]} castShadow receiveShadow>
          <boxGeometry args={[3.24, H - 0.65, 0.28]} />
          <meshStandardMaterial color="#68707d" roughness={0.42} metalness={0.4} />
        </mesh>
        <mesh position={[1.62, (H - 0.65) / 2, 0.3]}>
          <boxGeometry args={[2.86, H - 1.0, 0.05]} />
          <meshStandardMaterial color="#5b626e" roughness={0.45} metalness={0.4} />
        </mesh>
        {/* Dial + Orange Index Marker */}
        <mesh position={[1.3, 1.95, 0.38]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.56, 0.56, 0.18, 28]} />
          <meshStandardMaterial color="#3d434e" roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[1.3, 2.2, 0.49]}>
          <boxGeometry args={[0.09, 0.32, 0.05]} />
          <meshStandardMaterial color="#f0a53a" roughness={0.4} />
        </mesh>
        {/* Chrome Handle Bar */}
        <mesh position={[2.88, 1.85, 1.1]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.12, 1.7, 16]} />
          <meshStandardMaterial color="#cfd2d8" roughness={0.25} metalness={0.8} />
        </mesh>
        <mesh position={[2.88, 1.85, 1.98]} castShadow>
          <sphereGeometry args={[0.21, 16, 12]} />
          <meshStandardMaterial color="#cfd2d8" roughness={0.25} metalness={0.8} />
        </mesh>
      </group>
      {/* External Servo Lock Bracket & Yellow Latch Horn */}
      <mesh position={[1.85, 1.65, D / 2 + 0.85]} castShadow>
        <boxGeometry args={[1.9, 0.18, 1.8]} />
        <meshStandardMaterial color="#3d434e" roughness={0.5} />
      </mesh>
      <mesh position={[1.85, 2.15, D / 2 + 0.65]} castShadow>
        <boxGeometry args={[0.9, 1.2, 0.68]} />
        <meshStandardMaterial color="#3f67c4" roughness={0.4} />
      </mesh>
      <group ref={latchRef} position={[1.85, 2.2, D / 2 + 1.18]}>
        <mesh position={[-0.78, 0, 0]} castShadow>
          <boxGeometry args={[1.75, 0.32, 0.18]} />
          <meshStandardMaterial color="#f0b53a" roughness={0.45} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.26, 0.26, 0.22, 18]} />
          <meshStandardMaterial color="#3d434e" roughness={0.5} />
        </mesh>
      </group>
      <PropSelectionRing radius={3.2} visible={selected || hovered} />
    </group>
  )
}

/* ── 13. Sun-Tracking Solar Panel + Wooden Track + Sun Lamp (Lesson 18) ─── */

export function ReferenceSolarTrackerModel({ snapshot, selected, hovered }: PropModelProps) {
  const pivotRef = useRef<THREE.Group | null>(null)
  const sunGroupRef = useRef<THREE.Group | null>(null)
  const beamRef = useRef<THREE.Mesh | null>(null)

  const cellTex = useMemo(
    () =>
      makeTex(420, 280, (ctx, w, h) => {
        ctx.fillStyle = '#d5d9de'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#1b3460'
        ctx.fillRect(14, 14, w - 28, h - 28)
        ctx.strokeStyle = 'rgba(218, 226, 240, 0.72)'
        ctx.lineWidth = 3
        for (let c = 1; c < 6; c++) {
          const x = 14 + (c * (w - 28)) / 6
          ctx.beginPath()
          ctx.moveTo(x, 14)
          ctx.lineTo(x, h - 14)
          ctx.stroke()
        }
        for (let r = 1; r < 4; r++) {
          const y = 14 + (r * (h - 28)) / 4
          ctx.beginPath()
          ctx.moveTo(14, y)
          ctx.lineTo(w - 14, y)
          ctx.stroke()
        }
      }),
    [],
  )
  useEffect(() => () => cellTex.dispose(), [cellTex])
  useEffect(() => {
    beamRef.current?.layers.set(1)
  }, [])

  useFrame(() => {
    const sunT = Math.max(0, Math.min(1, snapshot.input / 100))
    const sunX = 4.2 * (1 - 2 * sunT)
    if (sunGroupRef.current) {
      sunGroupRef.current.position.x = THREE.MathUtils.lerp(sunGroupRef.current.position.x, sunX, 0.16)
      sunGroupRef.current.lookAt(0, 2.2, 0)
    }
    if (pivotRef.current) {
      const targetYaw = THREE.MathUtils.degToRad((snapshot.angle - 90) * 0.75)
      pivotRef.current.rotation.y = THREE.MathUtils.lerp(pivotRef.current.rotation.y, -targetYaw, 0.14)
    }
  })

  return (
    <group>
      {/* Wooden Servo Pedestal matching th() */}
      <mesh position={[0, 0.15, 0.3]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.3, 3.8]} />
        <meshStandardMaterial color="#c9a26e" roughness={0.75} />
      </mesh>
      {/* SG90 Servo Body */}
      <mesh position={[0, 1.05, -0.3]} castShadow>
        <boxGeometry args={[1.05, 1.55, 0.85]} />
        <meshStandardMaterial color="#3f67c4" roughness={0.4} />
      </mesh>
      {/* Rotating Solar Panel + Twin LDR Eyes */}
      <group ref={pivotRef} position={[0, 1.9, -0.3]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <boxGeometry args={[0.72, 0.28, 0.28]} />
          <meshStandardMaterial color="#9aa1ab" roughness={0.45} metalness={0.3} />
        </mesh>
        <mesh position={[0, 1.35, 0]} castShadow>
          <boxGeometry args={[3.1, 2.05, 0.16]} />
          <meshStandardMaterial attach="material-0" color="#cfd3d8" roughness={0.35} metalness={0.6} />
          <meshStandardMaterial attach="material-1" color="#cfd3d8" roughness={0.35} metalness={0.6} />
          <meshStandardMaterial attach="material-2" color="#cfd3d8" roughness={0.35} metalness={0.6} />
          <meshStandardMaterial attach="material-3" color="#cfd3d8" roughness={0.35} metalness={0.6} />
          <meshStandardMaterial attach="material-4" map={cellTex} roughness={0.35} />
          <meshStandardMaterial attach="material-5" color="#8b929c" roughness={0.6} />
        </mesh>
        {/* Twin LDR Sensor Head with Center Divider Fin */}
        <mesh position={[0, 2.75, -0.06]} castShadow>
          <boxGeometry args={[1.4, 0.82, 0.34]} />
          <meshStandardMaterial color="#2b2f38" roughness={0.55} />
        </mesh>
        {[-0.36, 0.36].map((ex, i) => (
          <mesh key={i} position={[ex, 2.78, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.1, 20]} />
            <meshStandardMaterial color="#d9a35e" roughness={0.45} />
          </mesh>
        ))}
        <mesh position={[0, 2.75, 0.36]} castShadow>
          <boxGeometry args={[0.08, 0.82, 0.62]} />
          <meshStandardMaterial color="#2b2f38" roughness={0.55} />
        </mesh>
      </group>
      {/* Wooden Sun Track in Front (z = +4.4) */}
      <mesh position={[0, 0.12, 4.4]} castShadow receiveShadow>
        <boxGeometry args={[9.8, 0.24, 1.25]} />
        <meshStandardMaterial color="#c9a26e" roughness={0.75} />
      </mesh>
      {/* Movable Sun Lamp Stand sliding along track */}
      <group ref={sunGroupRef} position={[0, 0.24, 4.4]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <boxGeometry args={[1.2, 0.28, 0.9]} />
          <meshStandardMaterial color="#2b2f38" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.2, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.11, 2.1, 16]} />
          <meshStandardMaterial color="#cfd3d8" roughness={0.35} metalness={0.6} />
        </mesh>
        <mesh position={[0, 2.35, 0]} castShadow>
          <sphereGeometry args={[0.52, 24, 18]} />
          <meshStandardMaterial color="#ffe484" emissive="#ffc53d" emissiveIntensity={1.6} roughness={0.25} />
        </mesh>
        <Layer1Glow position={[0, 2.35, 0]} color="#ffd26a" scale={2.4} opacity={0.65} />
        <mesh ref={beamRef} position={[0, 2.35, 1.8]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.45, 1.45, 3.4, 24, 1, true]} />
          <meshBasicMaterial color="#ffd26a" transparent opacity={0.14} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <PropSelectionRing radius={3.2} visible={selected || hovered} />
    </group>
  )
}

/* ── 14. Ultrasonic Radar Scope + Targets (Lesson 19 — Sh() + box/ball/car) ─ */

export function ReferenceRadarScopeModel({ snapshot, selected, hovered }: PropModelProps) {
  const scopeRef = useRef<THREE.Mesh | null>(null)
  const beamRef = useRef<THREE.Mesh | null>(null)
  const carRef = useRef<THREE.Group | null>(null)

  const scopeTex = useMemo(
    () =>
      makeTex(512, 256, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h)
        const cx = w / 2
        const cy = h - 8
        const rMax = h - 22
        ctx.fillStyle = 'rgba(47, 191, 113, 0.12)'
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.arc(cx, cy, rMax, Math.PI, 0)
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = 'rgba(47, 191, 113, 0.55)'
        ctx.lineWidth = 3
        for (const frac of [0.33, 0.66, 1.0]) {
          ctx.beginPath()
          ctx.arc(cx, cy, rMax * frac, Math.PI, 0)
          ctx.stroke()
        }
        for (const deg of [30, 60, 90, 120, 150]) {
          const a = Math.PI + (deg * Math.PI) / 180
          ctx.beginPath()
          ctx.moveTo(cx, cy)
          ctx.lineTo(cx + Math.cos(a) * rMax, cy + Math.sin(a) * rMax)
          ctx.stroke()
        }
      }),
    [],
  )

  const ballTex = useMemo(
    () =>
      makeTex(256, 128, (ctx, w, h) => {
        const stripes = ['#e3604b', '#f6efe1', '#f0b53a', '#f6efe1', '#3d7be0', '#f6efe1']
        stripes.forEach((c, i) => {
          ctx.fillStyle = c
          ctx.fillRect((i * w) / 6, 0, w / 6 + 1, h)
        })
      }),
    [],
  )

  useEffect(() => {
    return () => {
      scopeTex.dispose()
      ballTex.dispose()
    }
  }, [scopeTex, ballTex])

  useEffect(() => {
    scopeRef.current?.layers.set(1)
    beamRef.current?.layers.set(1)
  }, [])

  useFrame(() => {
    if (beamRef.current) {
      const sweepRad = THREE.MathUtils.degToRad(90 - (snapshot.radarSweep ?? 90))
      beamRef.current.rotation.y = THREE.MathUtils.lerp(beamRef.current.rotation.y, sweepRad, 0.22)
    }
    if (carRef.current) {
      const tx = -4.0 + (snapshot.input / 100) * 8.0
      carRef.current.position.x = THREE.MathUtils.lerp(carRef.current.position.x, tx, 0.16)
    }
  })

  return (
    <group>
      {/* Translucent Green Semi-Circular Floor Radar Scope (Layer 1) */}
      <mesh ref={scopeRef} position={[0, 0.03, 3.2]} rotation={[-Math.PI / 2, 0, Math.PI]}>
        <planeGeometry args={[12.4, 6.2]} />
        <meshBasicMaterial map={scopeTex} transparent depthWrite={false} />
      </mesh>
      {/* Rotating Green Radar Sweep Ray (Layer 1) */}
      {snapshot.running && (
        <group ref={beamRef} position={[0, 0.06, 0.15]}>
          <mesh position={[0, 0, 3.05]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.18, 6.1]} />
            <meshBasicMaterial color={snapshot.radarHit ? '#ef4444' : '#2fbf71'} transparent opacity={0.78} depthWrite={false} />
          </mesh>
        </group>
      )}
      {/* Cardboard Box Target (Left) */}
      <mesh position={[-3.8, 0.85, 3.2]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 1.7, 1.7]} />
        <meshStandardMaterial color="#cfa36c" roughness={0.85} />
      </mesh>
      {/* Striped Beach Ball Target (Right) */}
      <mesh position={[3.6, 0.85, 3.4]} castShadow>
        <sphereGeometry args={[0.85, 24, 18]} />
        <meshStandardMaterial map={ballTex} roughness={0.45} />
      </mesh>
      {/* Asphalt Road & Movable Car Target in Foreground */}
      <mesh position={[0, 0.025, 6.4]} receiveShadow>
        <boxGeometry args={[13.2, 0.05, 2.5]} />
        <meshStandardMaterial color="#545861" roughness={0.85} />
      </mesh>
      <group ref={carRef} position={[0, 0.05, 6.4]} rotation={[0, Math.PI / 2, 0]}>
        <ParkingCar />
      </group>
      <PropSelectionRing radius={3.6} visible={selected || hovered} />
    </group>
  )
}

/* ── 15. NEMA-17 Pick-and-Place Stepper Linear Gantry (Lesson 20 — fg/bg/wg) ─ */

export function ReferencePickAndPlaceModel({ snapshot, selected, hovered }: PropModelProps) {
  const carriageRef = useRef<THREE.Group | null>(null)
  const screwRef = useRef<THREE.Mesh | null>(null)
  const carriedBallRef = useRef<THREE.Mesh | null>(null)

  const nemaTex = useMemo(
    () =>
      makeTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#1e2026'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#e9e4da'
        ctx.fillRect(20, 74, w - 40, 108)
        ctx.fillStyle = '#1e2026'
        ctx.font = '800 40px "Barlow Semi Condensed", sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('NEMA 17', w / 2, 122)
        ctx.font = '600 24px "Barlow Semi Condensed", sans-serif'
        ctx.fillText('1.8° · 200 steps', w / 2, 158)
      }),
    [],
  )
  useEffect(() => () => nemaTex.dispose(), [nemaTex])

  useFrame((_, delta) => {
    const norm = Math.max(0, Math.min(1, (snapshot.angle ?? 90) / 180))
    const targetX = -4.2 + norm * 7.6
    if (carriageRef.current) {
      carriageRef.current.position.x = THREE.MathUtils.lerp(carriageRef.current.position.x, targetX, 0.14)
    }
    if (screwRef.current && snapshot.running) {
      screwRef.current.rotation.x += delta * 6
    }
    if (carriedBallRef.current) {
      carriedBallRef.current.visible = Boolean(snapshot.running && snapshot.angle > 35 && snapshot.angle < 150)
    }
  })

  const L = 11.2
  const rodY = 2.6

  return (
    <group>
      {/* Left & Right Aluminum End Plates */}
      {[-L / 2, L / 2].map((x, i) => (
        <mesh key={i} position={[x, 1.9, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.38, 3.8, 3.4]} />
          <meshStandardMaterial color="#aab0b8" roughness={0.4} metalness={0.55} />
        </mesh>
      ))}
      {/* Twin Chrome Linear Guide Rods */}
      {[-1.15, 1.15].map((z, i) => (
        <mesh key={i} position={[0, rodY, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.16, 0.16, L, 20]} />
          <meshStandardMaterial color="#dfe3e8" roughness={0.18} metalness={0.9} />
        </mesh>
      ))}
      {/* Center Helical Leadscrew */}
      <mesh ref={screwRef} position={[0, rodY, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.18, 0.18, L, 16]} />
        <meshStandardMaterial color="#9ea4ab" roughness={0.35} metalness={0.65} />
      </mesh>
      {/* NEMA-17 Stepper Motor mounted on Right End Plate */}
      <group position={[L / 2 + 1.55, rodY, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.7, 2.75, 2.75]} />
          <meshStandardMaterial attach="material-0" color="#1e2026" roughness={0.5} />
          <meshStandardMaterial attach="material-1" color="#1e2026" roughness={0.5} />
          <meshStandardMaterial attach="material-2" map={nemaTex} roughness={0.5} />
          <meshStandardMaterial attach="material-3" color="#1e2026" roughness={0.5} />
          <meshStandardMaterial attach="material-4" color="#1e2026" roughness={0.5} />
          <meshStandardMaterial attach="material-5" color="#1e2026" roughness={0.5} />
        </mesh>
        {[-1.15, 1.15].map((dx, i) => (
          <mesh key={i} position={[dx, 0, 0]} castShadow>
            <boxGeometry args={[0.42, 2.8, 2.8]} />
            <meshStandardMaterial color="#4a4f58" roughness={0.45} metalness={0.4} />
          </mesh>
        ))}
      </group>
      {/* Moving Orange Linear Carriage + Electromagnet Head */}
      <group ref={carriageRef} position={[0, 0, 0]}>
        <mesh position={[0, rodY, 0]} castShadow>
          <boxGeometry args={[1.65, 1.15, 2.85]} />
          <meshStandardMaterial color="#e8743b" roughness={0.48} />
        </mesh>
        {/* Brass Leadscrew Nut */}
        <mesh position={[-0.95, rodY, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.38, 0.38, 0.28, 20]} />
          <meshStandardMaterial color="#c9a24a" roughness={0.35} metalness={0.7} />
        </mesh>
        {/* Electromagnet Solenoid Cylinder */}
        <mesh position={[0, 1.68, 0]} castShadow>
          <cylinderGeometry args={[0.52, 0.52, 0.72, 24]} />
          <meshStandardMaterial color="#c3c7cc" roughness={0.3} metalness={0.75} />
        </mesh>
        <mesh position={[0, 1.28, 0]}>
          <cylinderGeometry args={[0.52, 0.52, 0.1, 24]} />
          <meshStandardMaterial color="#6c7077" roughness={0.4} metalness={0.6} />
        </mesh>
        {/* Carried Shiny Steel Ball */}
        <mesh ref={carriedBallRef} position={[0, 0.9, 0]} castShadow>
          <sphereGeometry args={[0.34, 22, 16]} />
          <meshStandardMaterial color="#d3d8de" roughness={0.16} metalness={0.95} />
        </mesh>
      </group>
      {/* Wooden Ball Gravity Feeder (Left Pick Station) */}
      <group position={[-3.8, 0, 0]}>
        <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 0.5, 1.4]} />
          <meshStandardMaterial color="#c9a26e" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.82, 0]} castShadow>
          <sphereGeometry args={[0.34, 22, 16]} />
          <meshStandardMaterial color="#d3d8de" roughness={0.16} metalness={0.95} />
        </mesh>
      </group>
      {/* 3 Sorting Bins along Gantry */}
      {[
        { x: -1.1, color: '#e3604b' },
        { x: 1.4, color: '#3fae6a' },
        { x: 3.8, color: '#3d7be0' },
      ].map((bin, idx) => (
        <group key={idx} position={[bin.x, 0, 0]}>
          <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.72, 0.65, 0.84, 24]} />
            <meshStandardMaterial color={bin.color} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.76, 0]}>
            <cylinderGeometry args={[0.62, 0.62, 0.22, 24]} />
            <meshStandardMaterial color="#2c3242" roughness={0.7} />
          </mesh>
        </group>
      ))}
      <PropSelectionRing radius={5.5} visible={selected || hovered} />
    </group>
  )
}

/* ── 16. Ground Distance Marker (Lesson 14 ESP-NOW — Np()) ──────────────── */

export function ReferenceDistanceMarkerModel({ snapshot }: PropModelProps) {
  const meshRef = useRef<THREE.Mesh | null>(null)
  const meters = Math.max(1, Math.round(5 + (snapshot.input / 100) * 195))

  const labelTex = useMemo(
    () =>
      makeTex(256, 80, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h)
        ctx.fillStyle = '#8a7459'
        ctx.font = '700 44px "Barlow Semi Condensed", sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(`${meters} m`, w / 2, h / 2)
      }),
    [meters],
  )
  useEffect(() => () => labelTex.dispose(), [labelTex])
  useEffect(() => {
    meshRef.current?.layers.set(1)
  }, [])

  return (
    <group>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.4, 0.08]} />
        <meshBasicMaterial color="#b3a084" transparent opacity={0.85} depthWrite={false} />
      </mesh>
      {[-2.7, 2.7].map((x, i) => (
        <mesh key={i} position={[x, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.08, 0.55]} />
          <meshBasicMaterial color="#b3a084" transparent opacity={0.85} depthWrite={false} />
        </mesh>
      ))}
      <mesh ref={meshRef} position={[0, 0.04, 0.52]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.8, 0.56]} />
        <meshBasicMaterial map={labelTex} transparent depthWrite={false} />
      </mesh>
    </group>
  )
}

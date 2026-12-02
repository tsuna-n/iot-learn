/**
 * SmartGripLabModels — Detailed Procedural 3D Hardware Models for Free IoT Lab (Scene3D)
 * Renders all 11 new hardware types summoned from the IoT Lab Catalog with pin terminals
 * aligned 1:1 to componentRegistry.ts so SandboxPinOverlay clickable pin beads sit accurately
 * on every physical pad, header pin, diode lead, MOSFET pad, and battery terminal.
 */

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { LessonModelProps } from './LessonHardwareModels.tsx'
import { createSmartGripTextures, type SmartGripTextureBundle } from './smartgrip/smartGripTextures.ts'

// Shared texture cache for Lab SmartGrip components (created lazily in WebGL context)
const texCache: { bundle: SmartGripTextureBundle | null; users: number } = {
  bundle: null,
  users: 0,
}

function acquireLabSmartGripTextures(): SmartGripTextureBundle {
  if (!texCache.bundle) {
    texCache.bundle = createSmartGripTextures()
  }
  return texCache.bundle
}

function retainLabSmartGripTextures(): () => void {
  texCache.users += 1
  return () => {
    texCache.users = Math.max(0, texCache.users - 1)
    if (texCache.users === 0 && texCache.bundle) {
      texCache.bundle.dispose()
      texCache.bundle = null
    }
  }
}

function useLabSmartGripTextures(): SmartGripTextureBundle {
  const bundle = useMemo(() => acquireLabSmartGripTextures(), [])
  useEffect(() => retainLabSmartGripTextures(), [])
  return bundle
}

function LabSelectionHalo({ active, radius = 0.65 }: { active: boolean; radius?: number }) {
  const ref = useRef<THREE.Mesh | null>(null)
  useEffect(() => {
    ref.current?.layers.set(1)
  }, [])
  if (!active) return null
  return (
    <mesh ref={ref} position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[radius, radius + 0.08, 28]} />
      <meshBasicMaterial color="#f86b1d" side={THREE.DoubleSide} transparent opacity={0.9} depthWrite={false} />
    </mesh>
  )
}

export function LabEsp32C3Model({ selected, hovered }: LessonModelProps) {
  const tex = useLabSmartGripTextures()
  const pinZs = [-0.88, -0.63, -0.38, -0.13, 0.13, 0.38, 0.63, 0.88]

  return (
    <group>
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.76, 0.1, 2.26]} />
        <meshStandardMaterial color="#1c2434" roughness={0.55} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.112, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.72, 2.22]} />
        <meshStandardMaterial map={tex.esp32C3Top} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.22, -0.96]} castShadow>
        <boxGeometry args={[0.64, 0.22, 0.48]} />
        <meshStandardMaterial color="#cfd6df" metalness={0.82} roughness={0.26} />
      </mesh>
      <mesh position={[0, 0.16, -0.04]} castShadow>
        <boxGeometry args={[0.52, 0.1, 0.52]} />
        <meshStandardMaterial color="#1b202b" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.16, 0.94]} castShadow>
        <boxGeometry args={[0.58, 0.11, 0.22]} />
        <meshStandardMaterial color="#c94b38" roughness={0.45} />
      </mesh>
      {pinZs.map((z, idx) => (
        <group key={idx}>
          <mesh position={[-0.76, 0.16, z]}>
            <cylinderGeometry args={[0.032, 0.032, 0.28, 8]} />
            <meshStandardMaterial color="#d8ab4e" metalness={0.82} roughness={0.25} />
          </mesh>
          <mesh position={[0.76, 0.16, z]}>
            <cylinderGeometry args={[0.032, 0.032, 0.28, 8]} />
            <meshStandardMaterial color="#d8ab4e" metalness={0.82} roughness={0.25} />
          </mesh>
        </group>
      ))}
      <LabSelectionHalo active={selected || hovered} radius={1.25} />
    </group>
  )
}

export function LabFsrSensorModel({ selected, hovered, sandboxLive }: LessonModelProps) {
  const tex = useLabSmartGripTextures()
  const active = Boolean(sandboxLive?.energized)
  return (
    <group>
      {/* Round polyimide sensing disc centered at origin, ribbon tail extending along +Z to pins (-0.12, 0.95) & (+0.12, 0.95) */}
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.6, 0.6, 0.04, 32]} />
        <meshStandardMaterial color="#b97d32" roughness={0.44} />
      </mesh>
      <mesh position={[0, 0.052, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.58, 32]} />
        <meshStandardMaterial map={tex.fsrPad} roughness={0.42} transparent />
      </mesh>
      <mesh position={[0, 0.024, 0.66]} castShadow>
        <boxGeometry args={[0.32, 0.026, 0.56]} />
        <meshStandardMaterial color="#c98d3c" roughness={0.48} />
      </mesh>
      <mesh position={[-0.12, 0.045, 0.95]} castShadow>
        <boxGeometry args={[0.09, 0.055, 0.14]} />
        <meshStandardMaterial color="#cfd6df" metalness={0.82} roughness={0.25} />
      </mesh>
      <mesh position={[0.12, 0.045, 0.95]} castShadow>
        <boxGeometry args={[0.09, 0.055, 0.14]} />
        <meshStandardMaterial color="#cfd6df" metalness={0.82} roughness={0.25} />
      </mesh>
      {active && (
        <mesh position={[0, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.48, 0.62, 32]} />
          <meshBasicMaterial color="#27a689" transparent opacity={0.75} depthWrite={false} />
        </mesh>
      )}
      <LabSelectionHalo active={selected || hovered} radius={0.72} />
    </group>
  )
}

export function LabRgbLedCaModel({ selected, hovered, sandboxLive }: LessonModelProps) {
  const lit = Boolean(sandboxLive?.energized)
  const hex = lit ? '#22c55e' : '#e8e4dc'
  const leads = [
    { x: -0.33, len: 0.44, gold: false },
    { x: -0.11, len: 0.56, gold: true }, // Common Anode (+) longest lead
    { x: 0.11, len: 0.46, gold: false },
    { x: 0.33, len: 0.4, gold: false },
  ]
  return (
    <group>
      {leads.map((l, idx) => (
        <mesh key={idx} position={[l.x, 0.24, 0]}>
          <cylinderGeometry args={[0.025, 0.025, l.len, 8]} />
          <meshStandardMaterial color={l.gold ? '#d8ab4e' : '#cfd6df'} metalness={0.82} roughness={0.25} />
        </mesh>
      ))}
      <mesh position={[0, 0.46, 0]} castShadow>
        <cylinderGeometry args={[0.34, 0.35, 0.08, 24]} />
        <meshStandardMaterial color="#ece8df" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.29, 0.29, 0.46, 24]} />
        <meshStandardMaterial
          color={hex}
          emissive={lit ? hex : '#000000'}
          emissiveIntensity={lit ? 1.5 : 0}
          roughness={0.24}
          transparent
          opacity={0.93}
        />
      </mesh>
      <mesh position={[0, 0.95, 0]} castShadow>
        <sphereGeometry args={[0.29, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color={hex}
          emissive={lit ? hex : '#000000'}
          emissiveIntensity={lit ? 1.5 : 0}
          roughness={0.22}
          transparent
          opacity={0.95}
        />
      </mesh>
      <LabSelectionHalo active={selected || hovered} radius={0.5} />
    </group>
  )
}

export function LabAo3400MosfetModel({ selected, hovered, sandboxLive }: LessonModelProps) {
  const tex = useLabSmartGripTextures()
  const active = Boolean(sandboxLive?.energized)
  return (
    <group>
      <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.09, 0.92]} />
        <meshStandardMaterial color="#1f5e4d" roughness={0.54} />
      </mesh>
      <mesh position={[0, 0.092, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.88, 0.88]} />
        <meshStandardMaterial map={tex.ao3400Top} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.145, 0]} castShadow>
        <boxGeometry args={[0.3, 0.11, 0.2]} />
        <meshStandardMaterial color="#1b202b" roughness={0.45} />
      </mesh>
      {[
        [-0.36, 0.36],
        [0.36, 0.36],
        [0, -0.36],
      ].map(([x, z], idx) => (
        <mesh key={idx} position={[x, 0.1, z]}>
          <cylinderGeometry args={[0.06, 0.06, 0.04, 12]} />
          <meshStandardMaterial color="#d8ab4e" metalness={0.82} roughness={0.25} />
        </mesh>
      ))}
      <mesh position={[-0.3, 0.125, 0.02]}>
        <boxGeometry args={[0.09, 0.05, 0.09]} />
        <meshStandardMaterial
          color="#a855f7"
          emissive="#9333ea"
          emissiveIntensity={active ? 2.0 : 0}
        />
      </mesh>
      <LabSelectionHalo active={selected || hovered} radius={0.62} />
    </group>
  )
}

export function LabSchottky1n5819Model({ selected, hovered }: LessonModelProps) {
  const tex = useLabSmartGripTextures()
  return (
    <group>
      <mesh position={[0, 0.16, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.135, 0.135, 0.66, 22]} />
        <meshStandardMaterial map={tex.diode1n5819} roughness={0.42} metalness={0.2} />
      </mesh>
      <mesh position={[-0.43, 0.16, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.024, 0.024, 0.24, 8]} />
        <meshStandardMaterial color="#cfd6df" metalness={0.82} roughness={0.25} />
      </mesh>
      <mesh position={[0.43, 0.16, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.024, 0.024, 0.24, 8]} />
        <meshStandardMaterial color="#cfd6df" metalness={0.82} roughness={0.25} />
      </mesh>
      <mesh position={[-0.52, 0.08, 0]}>
        <cylinderGeometry args={[0.024, 0.024, 0.16, 8]} />
        <meshStandardMaterial color="#cfd6df" metalness={0.82} roughness={0.25} />
      </mesh>
      <mesh position={[0.52, 0.08, 0]}>
        <cylinderGeometry args={[0.024, 0.024, 0.16, 8]} />
        <meshStandardMaterial color="#cfd6df" metalness={0.82} roughness={0.25} />
      </mesh>
      <LabSelectionHalo active={selected || hovered} radius={0.58} />
    </group>
  )
}

export function LabCoinVibeMotorModel({ selected, hovered, sandboxLive }: LessonModelProps) {
  const bodyRef = useRef<THREE.Group | null>(null)
  const vib = Boolean(sandboxLive?.energized)

  useFrame(({ clock }) => {
    if (!bodyRef.current) return
    if (vib) {
      const t = clock.elapsedTime
      bodyRef.current.position.x = Math.sin(t * 76) * 0.045
      bodyRef.current.position.z = Math.cos(t * 88) * 0.045
    } else {
      bodyRef.current.position.set(0, 0, 0)
    }
  })

  return (
    <group>
      <group ref={bodyRef}>
        <mesh position={[0, 0.03, 0]} receiveShadow>
          <cylinderGeometry args={[0.52, 0.52, 0.05, 28]} />
          <meshStandardMaterial color="#2a313e" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.5, 0.52, 0.18, 32]} />
          <meshStandardMaterial color="#cfd6df" metalness={0.84} roughness={0.24} />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.02, 16]} />
          <meshStandardMaterial color="#465062" metalness={0.7} roughness={0.35} />
        </mesh>
      </group>
      {/* Red (+) and Blue (−) leads extending to +Z matching componentRegistry pins */}
      <mesh position={[-0.16, 0.09, 0.52]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.026, 0.026, 0.22, 8]} />
        <meshStandardMaterial color="#dc4a38" roughness={0.45} />
      </mesh>
      <mesh position={[0.16, 0.09, 0.52]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.026, 0.026, 0.22, 8]} />
        <meshStandardMaterial color="#2d70c4" roughness={0.45} />
      </mesh>
      {vib && (
        <mesh position={[0, 0.27, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.58, 0.67, 28]} />
          <meshBasicMaterial color="#f86b1d" transparent opacity={0.75} depthWrite={false} />
        </mesh>
      )}
      <LabSelectionHalo active={selected || hovered} radius={0.64} />
    </group>
  )
}

export function LabTactileButtonModel({ selected, hovered }: LessonModelProps) {
  return (
    <group>
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.22, 0.56]} />
        <meshStandardMaterial color="#252c38" roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.24, 0]}>
        <boxGeometry args={[0.52, 0.035, 0.52]} />
        <meshStandardMaterial color="#cfd6df" metalness={0.82} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.34, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.17, 0.18, 20]} />
        <meshStandardMaterial color="#f86b1d" roughness={0.4} />
      </mesh>
      {[
        [-0.34, -0.24],
        [0.34, -0.24],
        [-0.34, 0.24],
        [0.34, 0.24],
      ].map(([x, z], idx) => (
        <mesh key={idx} position={[x, 0.06, z]}>
          <boxGeometry args={[0.14, 0.045, 0.07]} />
          <meshStandardMaterial color="#cfd6df" metalness={0.82} roughness={0.25} />
        </mesh>
      ))}
      <LabSelectionHalo active={selected || hovered} radius={0.52} />
    </group>
  )
}

export function LabBattery18650Model({ selected, hovered }: LessonModelProps) {
  const tex = useLabSmartGripTextures()
  return (
    <group>
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.02, 0.22, 0.9]} />
        <meshStandardMaterial color="#1f2530" roughness={0.68} />
      </mesh>
      <mesh position={[-1.45, 0.4, 0]} castShadow>
        <boxGeometry args={[0.11, 0.58, 0.86]} />
        <meshStandardMaterial color="#1f2530" roughness={0.68} />
      </mesh>
      <mesh position={[1.45, 0.4, 0]} castShadow>
        <boxGeometry args={[0.11, 0.58, 0.86]} />
        <meshStandardMaterial color="#1f2530" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.44, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.38, 2.74, 30]} />
        <meshStandardMaterial map={tex.battery18650} roughness={0.38} metalness={0.14} />
      </mesh>
      <mesh position={[1.39, 0.44, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.17, 0.17, 0.09, 20]} />
        <meshStandardMaterial color="#cfd6df" metalness={0.84} roughness={0.25} />
      </mesh>
      <LabSelectionHalo active={selected || hovered} radius={1.4} />
    </group>
  )
}

export function LabTp4056Model({ selected, hovered }: LessonModelProps) {
  const tex = useLabSmartGripTextures()
  return (
    <group>
      <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.09, 1.12]} />
        <meshStandardMaterial color="#1d4f8c" roughness={0.52} />
      </mesh>
      <mesh position={[0, 0.092, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.56, 1.08]} />
        <meshStandardMaterial map={tex.tp4056Top} roughness={0.5} />
      </mesh>
      <mesh position={[-0.66, 0.18, 0]} castShadow>
        <boxGeometry args={[0.38, 0.19, 0.48]} />
        <meshStandardMaterial color="#cfd6df" metalness={0.82} roughness={0.25} />
      </mesh>
      <mesh position={[-0.08, 0.13, -0.04]} castShadow>
        <boxGeometry args={[0.32, 0.09, 0.28]} />
        <meshStandardMaterial color="#1b202b" roughness={0.45} />
      </mesh>
      <mesh position={[0.28, 0.125, -0.2]}>
        <boxGeometry args={[0.17, 0.08, 0.15]} />
        <meshStandardMaterial color="#1b202b" roughness={0.45} />
      </mesh>
      <mesh position={[0.28, 0.125, 0.2]}>
        <boxGeometry args={[0.24, 0.08, 0.19]} />
        <meshStandardMaterial color="#1b202b" roughness={0.45} />
      </mesh>
      <LabSelectionHalo active={selected || hovered} radius={0.95} />
    </group>
  )
}

export function LabBuckBoost3v3Model({ selected, hovered }: LessonModelProps) {
  const tex = useLabSmartGripTextures()
  return (
    <group>
      <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.09, 0.84]} />
        <meshStandardMaterial color="#1b6b58" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.092, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.36, 0.8]} />
        <meshStandardMaterial map={tex.buckBoostTop} roughness={0.48} />
      </mesh>
      <mesh position={[-0.1, 0.2, 0]} castShadow>
        <boxGeometry args={[0.38, 0.24, 0.38]} />
        <meshStandardMaterial color="#38404d" metalness={0.35} roughness={0.5} />
      </mesh>
      <mesh position={[0.25, 0.125, 0]}>
        <boxGeometry args={[0.22, 0.08, 0.24]} />
        <meshStandardMaterial color="#1b202b" roughness={0.45} />
      </mesh>
      <mesh position={[0.45, 0.115, 0]}>
        <boxGeometry args={[0.09, 0.05, 0.07]} />
        <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.6} />
      </mesh>
      <LabSelectionHalo active={selected || hovered} radius={0.82} />
    </group>
  )
}

export function LabSlideSwitchModel({ selected, hovered }: LessonModelProps) {
  return (
    <group>
      <mesh position={[0, 0.13, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.78, 0.24, 0.38]} />
        <meshStandardMaterial color="#cfd6df" metalness={0.82} roughness={0.25} />
      </mesh>
      <mesh position={[0.14, 0.35, 0]} castShadow>
        <boxGeometry args={[0.2, 0.22, 0.18]} />
        <meshStandardMaterial color="#232a36" roughness={0.5} />
      </mesh>
      {[-0.26, 0, 0.26].map((x, idx) => (
        <mesh key={idx} position={[x, 0.05, 0.2]}>
          <boxGeometry args={[0.06, 0.11, 0.09]} />
          <meshStandardMaterial color="#cfd6df" metalness={0.82} roughness={0.25} />
        </mesh>
      ))}
      <LabSelectionHalo active={selected || hovered} radius={0.52} />
    </group>
  )
}

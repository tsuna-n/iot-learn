/**
 * GenuFlexLabModels — Detailed Procedural 3D Hardware Models for Free IoT Lab (Scene3D)
 * Renders GENU-Flex hardware summoned from the IoT Lab Catalog with clickable 3D pin
 * terminals aligned 1:1 to componentRegistry.ts:
 * - MPU6050 GY-521 6-DOF IMU (blue breakout PCB, QFN-24 chip, crystal, live green power LED, 5 gold header pins)
 * - AS5600 12-bit Magnetic Rotary Sensor (white breakout PCB, SOIC-8 Hall IC, coaxial N/S diametric magnet)
 * - 100 µF 16 V Radial Electrolytic Capacitor (polarized negative silver stripe, scored top vent)
 * - 0.1 µF (104) Ceramic Disc Bypass Capacitor
 */

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { LessonModelProps } from './LessonHardwareModels.tsx'
import { createGenuFlexTextures, type GenuFlexTextureBundle } from './genuflex/genuFlexTextures.ts'

// Shared texture cache for GENU-Flex Lab components (disposed cleanly when unmounted)
const texCache: { bundle: GenuFlexTextureBundle | null; users: number } = {
  bundle: null,
  users: 0,
}

function acquireLabGenuTextures(): GenuFlexTextureBundle {
  if (!texCache.bundle) {
    texCache.bundle = createGenuFlexTextures()
  }
  return texCache.bundle
}

function retainLabGenuTextures(): () => void {
  texCache.users += 1
  return () => {
    texCache.users = Math.max(0, texCache.users - 1)
    if (texCache.users === 0 && texCache.bundle) {
      texCache.bundle.dispose()
      texCache.bundle = null
    }
  }
}

function useLabGenuTextures(): GenuFlexTextureBundle {
  const bundle = useMemo(() => acquireLabGenuTextures(), [])
  useEffect(() => retainLabGenuTextures(), [])
  return bundle
}

function LabSelectionHalo({ active, radius = 0.72 }: { active: boolean; radius?: number }) {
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

/**
 * MPU6050 GY-521 6-DOF IMU Breakout
 * Pins aligned 1:1 with componentRegistry.ts:
 * VCC (-0.48), GND (-0.24), SCL (0), SDA (+0.24), AD0 (+0.48) at y=0.16, z=0.44
 */
export function LabMpu6050Model({ instance, selected, hovered, sandboxLive }: LessonModelProps) {
  const tex = useLabGenuTextures()
  const active = Boolean(sandboxLive?.energized)
  const isShin = instance.id.includes('shin') || instance.id.endsWith('-2')
  const pinXs = [-0.48, -0.24, 0, 0.24, 0.48]

  return (
    <group>
      {/* Blue GY-521 PCB */}
      <mesh position={[0, 0.055, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.44, 0.09, 1.12]} />
        <meshStandardMaterial color="#1d4f8c" roughness={0.48} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.102, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.38, 1.06]} />
        <meshStandardMaterial map={isShin ? tex.mpu6050ShinTop : tex.mpu6050ThighTop} roughness={0.5} />
      </mesh>

      {/* Corner mounting holes */}
      {[-0.58, 0.58].map((x) => (
        <mesh key={x} position={[x, 0.06, -0.42]}>
          <cylinderGeometry args={[0.07, 0.07, 0.1, 14]} />
          <meshStandardMaterial color="#d8ab4e" metalness={0.82} roughness={0.28} />
        </mesh>
      ))}

      {/* Central QFN-24 MPU6050 MEMS IC */}
      <mesh position={[0, 0.145, -0.06]} castShadow>
        <boxGeometry args={[0.38, 0.09, 0.38]} />
        <meshStandardMaterial color="#181c26" roughness={0.42} />
      </mesh>

      {/* 5-pin 3.3V LDO regulator (KB33) */}
      <mesh position={[-0.44, 0.135, -0.1]} castShadow>
        <boxGeometry args={[0.18, 0.07, 0.14]} />
        <meshStandardMaterial color="#202533" roughness={0.48} />
      </mesh>

      {/* SMD 4.7k pull-ups & decoupling caps */}
      {[-0.18, 0.18, 0.42].map((x, idx) => (
        <mesh key={idx} position={[x, 0.125, -0.34]}>
          <boxGeometry args={[0.1, 0.045, 0.06]} />
          <meshStandardMaterial color={idx === 2 ? '#b8864b' : '#232938'} roughness={0.5} />
        </mesh>
      ))}

      {/* Power indicator LED */}
      <mesh position={[-0.44, 0.13, 0.14]}>
        <boxGeometry args={[0.11, 0.05, 0.08]} />
        <meshStandardMaterial
          color={active ? '#4ade80' : '#166534'}
          emissive="#22c55e"
          emissiveIntensity={active ? 1.8 : 0.18}
        />
      </mesh>

      {/* Black plastic pin header shroud + 5 gold header pins */}
      <mesh position={[0, 0.115, 0.44]} castShadow>
        <boxGeometry args={[1.18, 0.09, 0.16]} />
        <meshStandardMaterial color="#1f2430" roughness={0.55} />
      </mesh>
      {pinXs.map((x, idx) => (
        <mesh key={idx} position={[x, 0.17, 0.44]} castShadow>
          <cylinderGeometry args={[0.028, 0.028, 0.24, 8]} />
          <meshStandardMaterial color="#d8ab4e" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}

      <LabSelectionHalo active={selected || hovered} radius={0.96} />
    </group>
  )
}

/**
 * AS5600 12-bit Magnetic Rotary Position Sensor (0x36) + Coaxial N/S Diametric Magnet
 * Pins aligned 1:1 with componentRegistry.ts:
 * VDD (-0.48), GND (-0.24), DIR (0), SCL (+0.24), SDA (+0.48) at y=0.16, z=0.54
 */
export function LabAs5600Model({ selected, hovered, sandboxLive }: LessonModelProps) {
  const tex = useLabGenuTextures()
  const magnetRef = useRef<THREE.Group | null>(null)
  const active = Boolean(sandboxLive?.energized)
  const pinXs = [-0.48, -0.24, 0, 0.24, 0.48]

  useFrame((_, delta) => {
    if (!magnetRef.current) return
    if (active) {
      magnetRef.current.rotation.y += Math.min(delta, 0.05) * 1.4
    }
  })

  return (
    <group>
      {/* White AS5600 Breakout PCB */}
      <mesh position={[0, 0.055, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.36, 0.09, 1.36]} />
        <meshStandardMaterial color="#eef2f6" roughness={0.44} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.102, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.3, 1.3]} />
        <meshStandardMaterial map={tex.as5600Top} roughness={0.46} />
      </mesh>

      {/* Corner mounting pads */}
      {[
        [-0.54, -0.54],
        [0.54, -0.54],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.06, z]}>
          <cylinderGeometry args={[0.075, 0.075, 0.1, 14]} />
          <meshStandardMaterial color="#d8ab4e" metalness={0.82} roughness={0.28} />
        </mesh>
      ))}

      {/* Centered AS5600 SOIC-8 Hall-Effect IC */}
      <mesh position={[0, 0.145, -0.06]} castShadow>
        <boxGeometry args={[0.34, 0.085, 0.4]} />
        <meshStandardMaterial color="#1a202c" roughness={0.42} />
      </mesh>

      {/* Coaxial diametrically magnetized N52 disc magnet floating 1.5 mm above Hall sensor */}
      <group ref={magnetRef} position={[0, 0.34, -0.06]}>
        {/* Brass shaft stub */}
        <mesh position={[0, 0.11, 0]}>
          <cylinderGeometry args={[0.055, 0.055, 0.16, 12]} />
          <meshStandardMaterial color="#cfd6df" metalness={0.82} roughness={0.25} />
        </mesh>
        {/* North half (Red) */}
        <mesh position={[0, 0, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.12, 24, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#dc4a38" metalness={0.35} roughness={0.32} />
        </mesh>
        {/* South half (Blue) */}
        <mesh position={[0, 0, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.12, 24, 1, false, Math.PI, Math.PI]} />
          <meshStandardMaterial color="#2d70c4" metalness={0.35} roughness={0.32} />
        </mesh>
        {/* White pointer bar indicating shaft orientation */}
        <mesh position={[0.1, 0.066, 0]}>
          <boxGeometry args={[0.18, 0.014, 0.04]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
      </group>

      {/* Status LED */}
      <mesh position={[-0.46, 0.13, -0.18]}>
        <boxGeometry args={[0.1, 0.05, 0.08]} />
        <meshStandardMaterial
          color={active ? '#38bdf8' : '#1e3a5f'}
          emissive="#38bdf8"
          emissiveIntensity={active ? 1.8 : 0.15}
        />
      </mesh>

      {/* 5-pin header shroud + gold pins */}
      <mesh position={[0, 0.115, 0.54]} castShadow>
        <boxGeometry args={[1.18, 0.09, 0.16]} />
        <meshStandardMaterial color="#1f2430" roughness={0.55} />
      </mesh>
      {pinXs.map((x, idx) => (
        <mesh key={idx} position={[x, 0.17, 0.54]} castShadow>
          <cylinderGeometry args={[0.028, 0.028, 0.24, 8]} />
          <meshStandardMaterial color="#d8ab4e" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}

      <LabSelectionHalo active={selected || hovered} radius={0.98} />
    </group>
  )
}

/**
 * 100 µF 16 V Radial Electrolytic Capacitor
 * Pins aligned 1:1 with componentRegistry.ts: pos (-0.137), neg (+0.137) at y=0.04
 */
export function LabCapacitor100uFModel({ selected, hovered }: LessonModelProps) {
  return (
    <group>
      {/* Positive (+) longer lead on -X, Negative (−) lead on +X */}
      <mesh position={[-0.137, 0.09, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.18, 8]} />
        <meshStandardMaterial color="#cfd6df" metalness={0.85} roughness={0.22} />
      </mesh>
      <mesh position={[0.137, 0.09, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.18, 8]} />
        <meshStandardMaterial color="#cfd6df" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* Cylindrical dark navy sleeve */}
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.21, 0.21, 0.48, 24]} />
        <meshStandardMaterial color="#17253d" roughness={0.38} metalness={0.18} />
      </mesh>

      {/* Negative silver polarity stripe on +X side */}
      <mesh position={[0, 0.4, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <cylinderGeometry args={[0.214, 0.214, 0.44, 12, 1, true, -0.38, 0.76]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.34} metalness={0.28} side={THREE.DoubleSide} />
      </mesh>

      {/* Scored aluminum top cap */}
      <mesh position={[0, 0.642, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.19, 0.02, 24]} />
        <meshStandardMaterial color="#d8dee6" metalness={0.88} roughness={0.22} />
      </mesh>

      <LabSelectionHalo active={selected || hovered} radius={0.44} />
    </group>
  )
}

/**
 * 0.1 µF (104) Ceramic Disc Bypass Capacitor
 * Pins aligned 1:1 with componentRegistry.ts: a (-0.137), b (+0.137) at y=0.04
 */
export function LabCapacitor100nFModel({ selected, hovered }: LessonModelProps) {
  return (
    <group>
      {/* Two vertical silver leads */}
      <mesh position={[-0.137, 0.12, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.24, 8]} />
        <meshStandardMaterial color="#cfd6df" metalness={0.85} roughness={0.22} />
      </mesh>
      <mesh position={[0.137, 0.12, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.24, 8]} />
        <meshStandardMaterial color="#cfd6df" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* Mustard-yellow dipped ceramic disc body */}
      <mesh position={[0, 0.34, 0]} scale={[1.15, 1, 0.48]} castShadow receiveShadow>
        <sphereGeometry args={[0.16, 20, 16]} />
        <meshStandardMaterial color="#eab308" roughness={0.34} metalness={0.08} />
      </mesh>

      <LabSelectionHalo active={selected || hovered} radius={0.38} />
    </group>
  )
}

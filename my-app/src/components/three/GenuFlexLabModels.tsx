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

/**
 * 3.7V Li-Po Pouch Battery (1000 mAh)
 * Pins aligned 1:1 with componentRegistry.ts: pos (-0.14, 0.14, 0.88), neg (+0.14, 0.14, 0.88)
 */
export function LabLipoBatteryModel({ selected, hovered, sandboxLive }: LessonModelProps) {
  const active = Boolean(sandboxLive?.energized)
  return (
    <group>
      {/* Silver aluminum-laminate pouch cell */}
      <mesh position={[0, 0.14, -0.08]} castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.24, 1.32]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.55} roughness={0.35} />
      </mesh>
      {/* Heat-sealed foil border */}
      <mesh position={[0, 0.14, -0.08]}>
        <boxGeometry args={[1.28, 0.04, 1.4]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.65} roughness={0.32} />
      </mesh>
      {/* Amber Kapton protection tape across protection PCB */}
      <mesh position={[0, 0.155, 0.56]} castShadow>
        <boxGeometry args={[1.1, 0.26, 0.18]} />
        <meshStandardMaterial color="#d97706" roughness={0.32} transparent opacity={0.9} />
      </mesh>
      {/* Battery spec label */}
      <mesh position={[0, 0.265, -0.08]}>
        <boxGeometry args={[0.78, 0.015, 0.62]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} />
      </mesh>
      {/* JST-PH 2-pin connector block & red/black pigtail wires to pins */}
      <mesh position={[-0.14, 0.12, 0.76]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.028, 0.028, 0.26, 8]} />
        <meshStandardMaterial color="#dc4a38" roughness={0.45} />
      </mesh>
      <mesh position={[0.14, 0.12, 0.76]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.028, 0.028, 0.26, 8]} />
        <meshStandardMaterial color="#1f2937" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.12, 0.88]} castShadow>
        <boxGeometry args={[0.42, 0.12, 0.14]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>
      {active && (
        <mesh position={[0.38, 0.275, 0.42]}>
          <sphereGeometry args={[0.045, 12, 12]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.6} />
        </mesh>
      )}
      <LabSelectionHalo active={selected || hovered} radius={0.92} />
    </group>
  )
}

/**
 * VBAT 100kΩ/100kΩ ADC Voltage Divider Module
 * Pins aligned 1:1 with componentRegistry.ts: vbat_in (-0.34), vout_adc (0), gnd (+0.34) at y=0.14, z=0.36
 */
export function LabVbatDividerModel({ selected, hovered, sandboxLive }: LessonModelProps) {
  const active = Boolean(sandboxLive?.energized)
  const pinXs = [-0.34, 0, 0.34]
  return (
    <group>
      {/* Green/teal precision sensor PCB */}
      <mesh position={[0, 0.055, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.08, 0.09, 0.88]} />
        <meshStandardMaterial color="#0f766e" roughness={0.46} metalness={0.08} />
      </mesh>
      {/* Two precision 100kΩ SMD resistors (R1 & R2) */}
      {[-0.22, 0.22].map((x, idx) => (
        <mesh key={idx} position={[x, 0.125, -0.08]} castShadow>
          <boxGeometry args={[0.24, 0.06, 0.12]} />
          <meshStandardMaterial color="#1e293b" roughness={0.42} />
        </mesh>
      ))}
      {/* 0.1µF ceramic filter cap across VOUT & GND */}
      <mesh position={[0.14, 0.125, -0.26]} castShadow>
        <boxGeometry args={[0.16, 0.06, 0.1]} />
        <meshStandardMaterial color="#b45309" roughness={0.42} />
      </mesh>
      {/* Status LED */}
      <mesh position={[-0.36, 0.12, -0.26]}>
        <boxGeometry args={[0.09, 0.04, 0.07]} />
        <meshStandardMaterial
          color={active ? '#4ade80' : '#14532d'}
          emissive="#22c55e"
          emissiveIntensity={active ? 1.8 : 0.15}
        />
      </mesh>
      {/* 3-pin header shroud + gold pins */}
      <mesh position={[0, 0.11, 0.36]} castShadow>
        <boxGeometry args={[0.88, 0.08, 0.15]} />
        <meshStandardMaterial color="#1f2430" roughness={0.55} />
      </mesh>
      {pinXs.map((x, idx) => (
        <mesh key={idx} position={[x, 0.155, 0.36]} castShadow>
          <cylinderGeometry args={[0.028, 0.028, 0.22, 8]} />
          <meshStandardMaterial color="#d8ab4e" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}
      <LabSelectionHalo active={selected || hovered} radius={0.72} />
    </group>
  )
}

/**
 * Emergency Release Micro Switch (KW12 Limit Switch)
 * Pins aligned 1:1 with componentRegistry.ts: sig (-0.28), gnd (+0.28) at y=0.1, z=0.42
 */
export function LabEmergencySwitchModel({ selected, hovered, sandboxLive }: LessonModelProps) {
  const active = Boolean(sandboxLive?.energized)
  return (
    <group>
      {/* Red mounting carrier PCB */}
      <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.98, 0.08, 0.78]} />
        <meshStandardMaterial color="#991b1b" roughness={0.48} />
      </mesh>
      {/* Micro-switch body */}
      <mesh position={[0, 0.17, -0.05]} castShadow>
        <boxGeometry args={[0.64, 0.18, 0.36]} />
        <meshStandardMaterial color="#1f2937" roughness={0.45} />
      </mesh>
      {/* Red actuator plunger */}
      <mesh position={[-0.14, 0.29, -0.05]}>
        <cylinderGeometry args={[0.05, 0.05, 0.08, 12]} />
        <meshStandardMaterial color="#ef4444" roughness={0.35} />
      </mesh>
      {/* Stainless steel lever arm + roller */}
      <mesh position={[0.02, 0.33, -0.05]} rotation={[0, 0, -0.14]} castShadow>
        <boxGeometry args={[0.72, 0.025, 0.14]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.2} />
      </mesh>
      <mesh position={[-0.32, 0.38, -0.05]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 0.12, 14]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} />
      </mesh>
      {/* Indicator LED */}
      <mesh position={[0.32, 0.11, -0.22]}>
        <boxGeometry args={[0.09, 0.04, 0.08]} />
        <meshStandardMaterial
          color={active ? '#f87171' : '#7f1d1d'}
          emissive="#ef4444"
          emissiveIntensity={active ? 1.8 : 0.15}
        />
      </mesh>
      {/* 2 terminals at front edge */}
      {[-0.28, 0.28].map((x, idx) => (
        <mesh key={idx} position={[x, 0.11, 0.42]} castShadow>
          <cylinderGeometry args={[0.028, 0.028, 0.18, 8]} />
          <meshStandardMaterial color="#d8ab4e" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}
      <LabSelectionHalo active={selected || hovered} radius={0.68} />
    </group>
  )
}

/**
 * A3144 Hall Detent Lock Sensor
 * Pins aligned 1:1 with componentRegistry.ts: vcc (-0.28), gnd (0), out (+0.28) at y=0.14, z=0.42
 */
export function LabHallDetentModel({ selected, hovered, sandboxLive }: LessonModelProps) {
  const active = Boolean(sandboxLive?.energized)
  const pinXs = [-0.28, 0, 0.28]
  return (
    <group>
      {/* Dark navy breakout PCB */}
      <mesh position={[0, 0.055, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.02, 0.09, 0.88]} />
        <meshStandardMaterial color="#1e293b" roughness={0.48} metalness={0.08} />
      </mesh>
      {/* A3144 TO-92 Hall sensor package */}
      <mesh position={[0, 0.2, -0.18]} castShadow>
        <boxGeometry args={[0.22, 0.18, 0.14]} />
        <meshStandardMaterial color="#111827" roughness={0.38} />
      </mesh>
      {[-0.07, 0, 0.07].map((x, idx) => (
        <mesh key={idx} position={[x, 0.11, -0.14]}>
          <cylinderGeometry args={[0.015, 0.015, 0.1, 8]} />
          <meshStandardMaterial color="#cfd6df" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}
      {/* Pull-up resistor & detent indicator LED */}
      <mesh position={[-0.28, 0.115, -0.08]}>
        <boxGeometry args={[0.14, 0.04, 0.07]} />
        <meshStandardMaterial color="#334155" roughness={0.45} />
      </mesh>
      <mesh position={[0.3, 0.115, -0.14]}>
        <boxGeometry args={[0.09, 0.045, 0.07]} />
        <meshStandardMaterial
          color={active ? '#38bdf8' : '#1e3a5f'}
          emissive="#38bdf8"
          emissiveIntensity={active ? 1.8 : 0.15}
        />
      </mesh>
      {/* 3-pin header shroud + gold pins */}
      <mesh position={[0, 0.11, 0.42]} castShadow>
        <boxGeometry args={[0.76, 0.08, 0.15]} />
        <meshStandardMaterial color="#111827" roughness={0.55} />
      </mesh>
      {pinXs.map((x, idx) => (
        <mesh key={idx} position={[x, 0.155, 0.42]} castShadow>
          <cylinderGeometry args={[0.028, 0.028, 0.22, 8]} />
          <meshStandardMaterial color="#d8ab4e" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}
      <LabSelectionHalo active={selected || hovered} radius={0.7} />
    </group>
  )
}

/**
 * 4-Channel 3.3V I2C Bus Distribution Hub
 * Pins aligned 1:1 with componentRegistry.ts:
 * Front (+Z=0.46): vcc (-0.45), gnd (-0.15), sda_in (+0.15), scl_in (+0.45)
 * Back (-Z=-0.46): sda_out (-0.18), scl_out (+0.18)
 */
export function LabI2cHubModel({ selected, hovered, sandboxLive }: LessonModelProps) {
  const active = Boolean(sandboxLive?.energized)
  const frontPinXs = [-0.45, -0.15, 0.15, 0.45]
  const backPinXs = [-0.18, 0.18]
  return (
    <group>
      {/* Indigo/Purple I2C hub PCB */}
      <mesh position={[0, 0.055, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.48, 0.09, 1.12]} />
        <meshStandardMaterial color="#4338ca" roughness={0.46} metalness={0.08} />
      </mesh>
      {/* 4 white I2C distribution port shrouds along center */}
      {[-0.45, -0.15, 0.15, 0.45].map((x, idx) => (
        <mesh key={idx} position={[x, 0.145, 0.04]} castShadow>
          <boxGeometry args={[0.22, 0.1, 0.26]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.4} />
        </mesh>
      ))}
      {/* Pull-up resistor array + power LED */}
      <mesh position={[-0.48, 0.115, -0.26]}>
        <boxGeometry args={[0.2, 0.045, 0.09]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} />
      </mesh>
      <mesh position={[0.48, 0.12, -0.26]}>
        <boxGeometry args={[0.1, 0.045, 0.08]} />
        <meshStandardMaterial
          color={active ? '#4ade80' : '#14532d'}
          emissive="#22c55e"
          emissiveIntensity={active ? 1.8 : 0.18}
        />
      </mesh>
      {/* Front 4-pin header + Back 2-pin header */}
      <mesh position={[0, 0.11, 0.46]} castShadow>
        <boxGeometry args={[1.12, 0.08, 0.15]} />
        <meshStandardMaterial color="#1f2430" roughness={0.55} />
      </mesh>
      {frontPinXs.map((x, idx) => (
        <mesh key={`f-${idx}`} position={[x, 0.155, 0.46]} castShadow>
          <cylinderGeometry args={[0.028, 0.028, 0.22, 8]} />
          <meshStandardMaterial color="#d8ab4e" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}
      <mesh position={[0, 0.11, -0.46]} castShadow>
        <boxGeometry args={[0.58, 0.08, 0.15]} />
        <meshStandardMaterial color="#1f2430" roughness={0.55} />
      </mesh>
      {backPinXs.map((x, idx) => (
        <mesh key={`b-${idx}`} position={[x, 0.155, -0.46]} castShadow>
          <cylinderGeometry args={[0.028, 0.028, 0.22, 8]} />
          <meshStandardMaterial color="#d8ab4e" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}
      <LabSelectionHalo active={selected || hovered} radius={0.95} />
    </group>
  )
}

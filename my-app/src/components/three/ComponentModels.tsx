/**
 * Reusable 3D IoT Component Library (Three.js / React Three Fiber)
 * Implements procedural, shadow-casting, simulation-driven 3D models for all 23+ components.
 * Uses InstancedMesh for repeated pins/breadboard holes and useFrame for zero-re-render animations.
 */

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { getBreadboardHoleLocal } from '../../engine/componentRegistry.ts'
import type { SimulationSnapshot } from '../../engine/simulationEngine.ts'
import type { ComponentInstance } from '../../engine/types.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'

export interface ModelRenderProps {
  instance: ComponentInstance
  snapshot: SimulationSnapshot
  selected: boolean
  hovered: boolean
}

function SelectionHalo({ radius = 1.1, visible }: { radius?: number; visible: boolean }) {
  if (!visible) return null
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
      <ringGeometry args={[radius * 0.88, radius, 36]} />
      <meshBasicMaterial color="#e8621a" transparent opacity={0.75} side={THREE.DoubleSide} />
    </mesh>
  )
}

/** 1. ESP32-WROOM-32 DevKit */
function Esp32Model({ instance, snapshot, selected, hovered }: ModelRenderProps) {
  const isReceiver = instance.properties.role === 'receiver'
  const ledLit = isReceiver ? Boolean(snapshot.running && snapshot.active) : snapshot.onboardLed
  const pinsMeshRef = useRef<THREE.InstancedMesh | null>(null)

  useEffect(() => {
    const mesh = pinsMeshRef.current
    if (!mesh) return
    const dummy = new THREE.Object3D()
    let idx = 0
    for (let row = 0; row < 15; row++) {
      const x = -1.95 + row * 0.278
      for (const z of [-1.12, 1.12]) {
        dummy.position.set(x, 0.26, z)
        dummy.updateMatrix()
        mesh.setMatrixAt(idx++, dummy.matrix)
      }
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [])

  return (
    <group>
      {/* Main matte dark PCB */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.5, 0.16, 2.72]} />
        <meshStandardMaterial color="#1f2930" roughness={0.52} metalness={0.12} />
      </mesh>
      {/* Black pin header rails */}
      <mesh position={[0, 0.24, 1.12]} castShadow>
        <boxGeometry args={[4.25, 0.18, 0.24]} />
        <meshStandardMaterial color="#15181d" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.24, -1.12]} castShadow>
        <boxGeometry args={[4.25, 0.18, 0.24]} />
        <meshStandardMaterial color="#15181d" roughness={0.6} />
      </mesh>
      {/* 30 Gold Header Pins (InstancedMesh) */}
      <instancedMesh ref={pinsMeshRef} args={[undefined, undefined, 30]} castShadow>
        <boxGeometry args={[0.075, 0.36, 0.075]} />
        <meshStandardMaterial color="#d8b25a" metalness={0.82} roughness={0.26} />
      </instancedMesh>
      {/* ESP32-WROOM-32 Brushed Aluminum RF Shield */}
      <mesh position={[0.92, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.28, 1.72]} />
        <meshStandardMaterial color="#cfd5da" metalness={0.78} roughness={0.28} />
      </mesh>
      {/* PCB Meander Wi-Fi / BT Antenna Area */}
      <mesh position={[2.28, 0.23, 0]} castShadow>
        <boxGeometry args={[0.76, 0.05, 1.72]} />
        <meshStandardMaterial color="#171f24" roughness={0.55} />
      </mesh>
      <mesh position={[2.32, 0.265, 0]}>
        <boxGeometry args={[0.48, 0.02, 1.24]} />
        <meshStandardMaterial color="#c89e46" metalness={0.85} roughness={0.25} />
      </mesh>
      {/* USB-C Metallic Port */}
      <mesh position={[-2.58, 0.31, 0]} castShadow>
        <boxGeometry args={[0.68, 0.26, 0.86]} />
        <meshStandardMaterial color="#bfc6cc" metalness={0.82} roughness={0.22} />
      </mesh>
      <mesh position={[-2.92, 0.31, 0]}>
        <boxGeometry args={[0.04, 0.14, 0.62]} />
        <meshStandardMaterial color="#14171c" roughness={0.8} />
      </mesh>
      {/* CP2102 USB-UART IC & AMS1117 Regulator */}
      <mesh position={[-1.45, 0.26, 0]} castShadow>
        <boxGeometry args={[0.52, 0.1, 0.52]} />
        <meshStandardMaterial color="#111418" roughness={0.45} />
      </mesh>
      <mesh position={[-1.78, 0.26, 0.55]} castShadow>
        <boxGeometry args={[0.38, 0.12, 0.26]} />
        <meshStandardMaterial color="#111418" roughness={0.45} />
      </mesh>
      {/* EN & BOOT Tactile Buttons */}
      <mesh position={[-2.08, 0.28, 0.68]} castShadow>
        <boxGeometry args={[0.32, 0.14, 0.32]} />
        <meshStandardMaterial color="#e8e3d6" roughness={0.45} />
      </mesh>
      <mesh position={[-2.08, 0.28, -0.68]} castShadow>
        <boxGeometry args={[0.32, 0.14, 0.32]} />
        <meshStandardMaterial color="#e8e3d6" roughness={0.45} />
      </mesh>
      {/* Power Red SMD LED */}
      <mesh position={[-1.95, 0.25, 0.24]}>
        <boxGeometry args={[0.14, 0.08, 0.1]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.2} />
      </mesh>
      {/* Onboard GPIO 2 Blue LED */}
      <mesh position={[-1.35, 0.26, -0.58]}>
        <boxGeometry args={[0.16, 0.1, 0.12]} />
        <meshStandardMaterial
          color={ledLit ? '#38bdf8' : '#334e5e'}
          emissive={ledLit ? '#38bdf8' : '#000000'}
          emissiveIntensity={ledLit ? 2.6 : 0}
        />
      </mesh>
      {ledLit && (
        <mesh position={[-1.35, 0.34, -0.58]}>
          <sphereGeometry args={[0.24, 16, 16]} />
          <meshBasicMaterial color="#60d5ff" transparent opacity={0.28} />
        </mesh>
      )}
      <SelectionHalo radius={3.1} visible={selected || hovered} />
    </group>
  )
}

/** 2. Solderless Breadboard with InstancedMesh holes */
function BreadboardModel({ selected, hovered }: ModelRenderProps) {
  const holesRef = useRef<THREE.InstancedMesh | null>(null)
  const holeCount = 30 * 14

  useEffect(() => {
    const mesh = holesRef.current
    if (!mesh) return
    const dummy = new THREE.Object3D()
    const rows = ['top_neg', 'top_pos', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'bot_pos', 'bot_neg']
    let idx = 0
    for (let col = 1; col <= 30; col++) {
      for (const r of rows) {
        const pos = getBreadboardHoleLocal(col, r)
        dummy.position.set(pos.x, 0.462, pos.z)
        dummy.updateMatrix()
        mesh.setMatrixAt(idx++, dummy.matrix)
      }
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [])

  return (
    <group>
      {/* Main ivory body */}
      <mesh position={[0, 0.23, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.2, 0.46, 4.4]} />
        <meshStandardMaterial color="#f5efe2" roughness={0.62} metalness={0.02} />
      </mesh>
      {/* Center DIP channel trench */}
      <mesh position={[0, 0.455, 0.16]} receiveShadow>
        <boxGeometry args={[7.9, 0.04, 0.24]} />
        <meshStandardMaterial color="#e0d6c4" roughness={0.75} />
      </mesh>
      {/* Power rail red (+) and blue (-) stripes */}
      <mesh position={[0, 0.463, -1.96]}>
        <boxGeometry args={[7.6, 0.01, 0.045]} />
        <meshStandardMaterial color="#2f6eb5" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.463, -1.34]}>
        <boxGeometry args={[7.6, 0.01, 0.045]} />
        <meshStandardMaterial color="#d84638" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.463, 1.56]}>
        <boxGeometry args={[7.6, 0.01, 0.045]} />
        <meshStandardMaterial color="#d84638" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.463, 2.13]}>
        <boxGeometry args={[7.6, 0.01, 0.045]} />
        <meshStandardMaterial color="#2f6eb5" roughness={0.5} />
      </mesh>
      {/* 420 Tie-point holes in 1 draw call */}
      <instancedMesh ref={holesRef} args={[undefined, undefined, holeCount]}>
        <boxGeometry args={[0.09, 0.012, 0.09]} />
        <meshStandardMaterial color="#4e493e" roughness={0.85} />
      </instancedMesh>
      <SelectionHalo radius={4.5} visible={selected || hovered} />
    </group>
  )
}

/** 3. 5mm LED */
function LedModel({ instance, snapshot, selected, hovered }: ModelRenderProps) {
  const color = String(instance.properties.color ?? '#ef4444')
  const ledIndex = Number(instance.properties.ledIndex ?? 0)
  const lit = Boolean(snapshot.running && snapshot.leds[ledIndex])

  return (
    <group>
      {/* Metallic leads */}
      <mesh position={[-0.12, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 0.44, 8]} />
        <meshStandardMaterial color="#b9c0c7" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0.12, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 0.4, 8]} />
        <meshStandardMaterial color="#b9c0c7" metalness={0.85} roughness={0.25} />
      </mesh>
      {/* Rim & Cylindrical Body */}
      <mesh position={[0, 0.46, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.27, 0.08, 20]} />
        <meshStandardMaterial color={color} transparent opacity={lit ? 0.96 : 0.72} roughness={0.2} emissive={lit ? color : '#000'} emissiveIntensity={lit ? 1.5 : 0} />
      </mesh>
      <mesh position={[0, 0.68, 0]} castShadow>
        <cylinderGeometry args={[0.23, 0.23, 0.38, 20]} />
        <meshStandardMaterial color={color} transparent opacity={lit ? 0.96 : 0.65} roughness={0.18} emissive={lit ? color : '#000'} emissiveIntensity={lit ? 2.1 : 0} />
      </mesh>
      <mesh position={[0, 0.87, 0]} castShadow>
        <sphereGeometry args={[0.23, 20, 14]} />
        <meshStandardMaterial color={color} transparent opacity={lit ? 0.98 : 0.68} roughness={0.15} emissive={lit ? color : '#000'} emissiveIntensity={lit ? 2.4 : 0} />
      </mesh>
      {/* Soft emissive halo when energized */}
      {lit && (
        <mesh position={[0, 0.78, 0]}>
          <sphereGeometry args={[0.46, 16, 16]} />
          <meshBasicMaterial color={color} transparent opacity={0.22} />
        </mesh>
      )}
      <SelectionHalo radius={0.45} visible={selected || hovered} />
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
        <meshStandardMaterial color="#c8945e" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.82, 0]} castShadow>
        <sphereGeometry args={[0.56, 28, 24]} />
        <meshStandardMaterial
          color={col}
          emissive={lit ? col : '#000000'}
          emissiveIntensity={lit ? 1.7 : 0}
          roughness={0.22}
          transparent
          opacity={0.95}
        />
      </mesh>
      {lit && (
        <mesh position={[0, 0.82, 0]}>
          <sphereGeometry args={[0.88, 20, 18]} />
          <meshBasicMaterial color={col} transparent opacity={0.18} />
        </mesh>
      )}
      <SelectionHalo radius={0.85} visible={selected || hovered} />
    </group>
  )
}

/** 5. Axial Color-Banded Resistor */
function ResistorModel({ instance, selected, hovered }: ModelRenderProps) {
  const ohms = Number(instance.properties.ohms ?? 330)
  const bands =
    ohms === 220
      ? ['#dc2626', '#dc2626', '#92400e', '#d4af37']
      : ohms >= 10000
        ? ['#92400e', '#171717', '#ea580c', '#d4af37']
        : ['#ea580c', '#ea580c', '#92400e', '#d4af37']

  return (
    <group>
      {/* Bent wire legs */}
      <mesh position={[-0.52, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 0.24, 8]} />
        <meshStandardMaterial color="#aeb6be" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0.52, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 0.24, 8]} />
        <meshStandardMaterial color="#aeb6be" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.22, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 1.04, 8]} />
        <meshStandardMaterial color="#aeb6be" metalness={0.85} roughness={0.25} />
      </mesh>
      {/* Ceramic body */}
      <mesh position={[0, 0.22, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.11, 0.11, 0.62, 16]} />
        <meshStandardMaterial color="#e7c691" roughness={0.5} />
      </mesh>
      {/* 4 Color bands */}
      {bands.map((b, i) => (
        <mesh key={`${b}-${i}`} position={[-0.18 + i * 0.12, 0.22, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.114, 0.114, 0.055, 16]} />
          <meshStandardMaterial color={b} roughness={0.45} />
        </mesh>
      ))}
      <SelectionHalo radius={0.6} visible={selected || hovered} />
    </group>
  )
}

/** 6. Interactive Rotary Potentiometer */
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
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.36, 0.92]} />
        <meshStandardMaterial color="#2f66b0" roughness={0.48} />
      </mesh>
      <group ref={knobRef} position={[0, 0.36, 0]}>
        <mesh position={[0, 0.34, 0]} castShadow>
          <cylinderGeometry args={[0.36, 0.4, 0.68, 24]} />
          <meshStandardMaterial color="#272c33" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.69, -0.15]}>
          <boxGeometry args={[0.07, 0.03, 0.3]} />
          <meshStandardMaterial color="#f8f2e4" roughness={0.3} />
        </mesh>
      </group>
      <SelectionHalo radius={0.75} visible={selected || hovered} />
    </group>
  )
}

/** 7. Photoresistor (LDR) */
function LdrModel({ selected, hovered }: ModelRenderProps) {
  return (
    <group>
      <mesh position={[-0.14, 0.22, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.44, 8]} />
        <meshStandardMaterial color="#b8c0c8" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0.14, 0.22, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.44, 8]} />
        <meshStandardMaterial color="#b8c0c8" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.48, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.14, 24]} />
        <meshStandardMaterial color="#d8a258" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.56, 0]}>
        <boxGeometry args={[0.38, 0.02, 0.07]} />
        <meshStandardMaterial color="#8f3f21" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.56, 0.12]}>
        <boxGeometry args={[0.32, 0.02, 0.06]} />
        <meshStandardMaterial color="#8f3f21" roughness={0.5} />
      </mesh>
      <SelectionHalo radius={0.45} visible={selected || hovered} />
    </group>
  )
}

/** 8. HC-SR04 Ultrasonic Sensor */
function UltrasonicModel({ instance, snapshot, selected, hovered }: ModelRenderProps) {
  const waveRef = useRef<THREE.Mesh | null>(null)
  const headRef = useRef<THREE.Group | null>(null)
  const mountedOnRadar = Boolean(instance.properties.mountedOnRadar)

  useFrame(({ clock }) => {
    if (waveRef.current && snapshot.running) {
      const p = (clock.elapsedTime * 1.4) % 1
      waveRef.current.position.z = 0.4 + p * 1.65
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
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.15, 0.92, 0.18]} />
        <meshStandardMaterial color="#2a64a8" roughness={0.48} />
      </mesh>
      {[-0.58, 0.58].map((x) => (
        <group key={x} position={[x, 0.54, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.37, 0.37, 0.46, 24]} />
            <meshStandardMaterial color="#c9cfd5" metalness={0.82} roughness={0.24} />
          </mesh>
          <mesh position={[0, 0.235, 0]}>
            <cylinderGeometry args={[0.28, 0.28, 0.02, 20]} />
            <meshStandardMaterial color="#252c34" roughness={0.7} />
          </mesh>
        </group>
      ))}
      {snapshot.running && (
        <mesh ref={waveRef} position={[0, 0.54, 0.7]}>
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
        <meshStandardMaterial color="#1b2638" roughness={0.5} />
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
        <meshStandardMaterial color="#245d44" roughness={0.52} />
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
      {/* SG90 Blue Body */}
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.88, 0.56]} />
        <meshStandardMaterial color="#2a68b8" roughness={0.44} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <boxGeometry args={[1.28, 0.1, 0.56]} />
        <meshStandardMaterial color="#2a68b8" roughness={0.44} />
      </mesh>
      <mesh position={[0.2, 0.96, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.2, 16]} />
        <meshStandardMaterial color="#f1ede2" roughness={0.35} />
      </mesh>

      {mode === 'gate' && (
        <group ref={armRef} position={[0.2, 0.88, 0.34]}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} position={[0.22 + i * 0.42, 0, 0]} castShadow>
              <boxGeometry args={[0.42, 0.14, 0.12]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#dc3e2e' : '#faf6ee'} roughness={0.4} />
            </mesh>
          ))}
        </group>
      )}

      {mode === 'lock' && (
        <group ref={armRef} position={[0, 0.56, 0]}>
          <mesh position={[0.72, 0, 0]} castShadow>
            <boxGeometry args={[1.15, 0.24, 0.26]} />
            <meshStandardMaterial color="#cbd2d9" metalness={0.78} roughness={0.25} />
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
            <meshStandardMaterial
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

/** 12. 28BYJ-48 Stepper Motor */
function StepperModel({ selected, hovered }: ModelRenderProps) {
  return (
    <group>
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.56, 0.56, 0.72, 24]} />
        <meshStandardMaterial color="#b8c2cc" metalness={0.72} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.86, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.24, 16]} />
        <meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.25} />
      </mesh>
      <SelectionHalo radius={0.8} visible={selected || hovered} />
    </group>
  )
}

/** 13. DC Gearmotor & Spinning Wheel */
function DcMotorModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const wheelRef = useRef<THREE.Group | null>(null)

  useFrame((_, rawDelta) => {
    if (!wheelRef.current || !snapshot.running) return
    const dt = Math.min(rawDelta, 0.05)
    wheelRef.current.rotation.z -= (snapshot.speed / 100) * 14 * dt
  })

  return (
    <group>
      {/* Yellow Gearbox */}
      <mesh position={[-0.25, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.45, 0.68, 0.56]} />
        <meshStandardMaterial color="#eab308" roughness={0.42} />
      </mesh>
      {/* Silver DC Can */}
      <mesh position={[-1.15, 0.55, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.62, 20]} />
        <meshStandardMaterial color="#c4cbd2" metalness={0.78} roughness={0.28} />
      </mesh>
      {/* Rubber Tire + Rim + Orange Spokes */}
      <group ref={wheelRef} position={[0.15, 0.72, 0.52]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.72, 0.72, 0.34, 28]} />
          <meshStandardMaterial color="#23272c" roughness={0.82} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.02]}>
          <cylinderGeometry args={[0.48, 0.48, 0.35, 24]} />
          <meshStandardMaterial color="#efeae0" roughness={0.4} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI) / 4]} position={[0, 0, 0.19]}>
            <boxGeometry args={[0.88, 0.1, 0.04]} />
            <meshStandardMaterial color="#e8621a" roughness={0.4} />
          </mesh>
        ))}
      </group>
      <SelectionHalo radius={1.25} visible={selected || hovered} />
    </group>
  )
}

/** 14. L298N H-Bridge Driver */
function HBridgeModel({ selected, hovered }: ModelRenderProps) {
  return (
    <group>
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.65, 0.18, 1.55]} />
        <meshStandardMaterial color="#c83e32" roughness={0.48} />
      </mesh>
      {/* Aluminum Finned Heatsink */}
      <mesh position={[0, 0.52, -0.15]} castShadow>
        <boxGeometry args={[0.88, 0.72, 0.52]} />
        <meshStandardMaterial color="#272c33" metalness={0.68} roughness={0.35} />
      </mesh>
      {/* Blue Screw Terminals */}
      <mesh position={[0.65, 0.3, 0]} castShadow>
        <boxGeometry args={[0.3, 0.28, 0.65]} />
        <meshStandardMaterial color="#2563eb" roughness={0.45} />
      </mesh>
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
          <meshStandardMaterial color="#232830" roughness={0.5} />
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
        <group position={[0, 0.26, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.15, 0.38, 0.68]} />
            <meshStandardMaterial color="#dc3e2e" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.28, 0]} castShadow>
            <boxGeometry args={[0.62, 0.28, 0.56]} />
            <meshStandardMaterial color="#e0effa" roughness={0.25} />
          </mesh>
        </group>
      )}
      <SelectionHalo radius={1.25} visible={selected || hovered} />
    </group>
  )
}

/** 16. Relay / MOSFET Driver Module */
function RelayModel({ snapshot, selected, hovered }: ModelRenderProps) {
  const energized = snapshot.running && snapshot.active
  return (
    <group>
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.22, 0.16, 0.96]} />
        <meshStandardMaterial color="#1f4e5f" roughness={0.5} />
      </mesh>
      <mesh position={[0.1, 0.42, 0]} castShadow>
        <boxGeometry args={[0.68, 0.52, 0.56]} />
        <meshStandardMaterial color="#2563eb" roughness={0.4} />
      </mesh>
      <mesh position={[-0.38, 0.22, -0.22]}>
        <sphereGeometry args={[0.07, 12, 12]} />
        <meshStandardMaterial
          color={energized ? '#22c55e' : '#365242'}
          emissive={energized ? '#22c55e' : '#000'}
          emissiveIntensity={energized ? 2 : 0}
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
        <meshStandardMaterial color="#2d6eb8" roughness={0.42} />
      </mesh>
      <mesh geometry={tubeGeom} castShadow>
        <meshStandardMaterial color={pumping ? '#7dd3fc' : '#d5e6ef'} transparent opacity={0.78} roughness={0.25} />
      </mesh>
      {pumping && (
        <group ref={dropsRef} position={[1.62, 0, -0.95]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[(i - 1) * 0.08, 1.2, 0]}>
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.6} />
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
        <meshStandardMaterial color="#232830" roughness={0.55} />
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
            <meshStandardMaterial color={pressed ? '#f08238' : '#f0eadc'} roughness={0.42} />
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
        <meshStandardMaterial color="#2a68b8" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.96, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 0.65, 16]} />
        <meshStandardMaterial color="#a6aeb5" metalness={0.75} roughness={0.28} />
      </mesh>
      {/* Tilting PV Panel */}
      <group ref={panelRef} position={[0, 1.32, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.1, 1.42]} />
          <meshStandardMaterial color="#d2dae2" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.055, 0]}>
          <boxGeometry args={[1.94, 0.02, 1.26]} />
          <meshStandardMaterial color="#1d3d78" metalness={0.35} roughness={0.22} />
        </mesh>
        {[-0.48, 0, 0.48].map((x) => (
          <mesh key={x} position={[x, 0.07, 0]}>
            <boxGeometry args={[0.025, 0.01, 1.26]} />
            <meshStandardMaterial color="#8eb2e6" />
          </mesh>
        ))}
      </group>
      {/* Glowing Sun Orb */}
      <mesh position={[sunX, sunY, -1.5]}>
        <sphereGeometry args={[0.42, 20, 20]} />
        <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={1.6} />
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
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.54, 0.54, 0.5, 28]} />
        <meshStandardMaterial color="#252930" roughness={0.48} />
      </mesh>
      <mesh position={[0, 0.51, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 0.02, 16]} />
        <meshStandardMaterial color="#0b0d10" roughness={0.9} />
      </mesh>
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
        <meshStandardMaterial color="#f2eee4" roughness={0.42} />
      </mesh>
      {/* Cool inner recess */}
      <mesh position={[0, 0.95, 0.31]}>
        <boxGeometry args={[1.3, 1.62, 0.06]} />
        <meshStandardMaterial color="#cfe7f5" roughness={0.3} />
      </mesh>
      {/* Hinged Door with Red Magnet */}
      <group ref={doorPivotRef} position={[-0.76, 0.95, 0.34]}>
        <mesh position={[0.76, 0, 0.08]} castShadow>
          <boxGeometry args={[1.54, 1.88, 0.16]} />
          <meshStandardMaterial color="#faf7f0" roughness={0.36} />
        </mesh>
        {/* Handle */}
        <mesh position={[1.38, 0.15, 0.21]} castShadow>
          <boxGeometry args={[0.09, 0.56, 0.1]} />
          <meshStandardMaterial color="#4b5563" metalness={0.6} roughness={0.35} />
        </mesh>
        {/* Red Bar Magnet on top of door */}
        <mesh position={[0.76, 0.98, 0.06]} castShadow>
          <boxGeometry args={[0.36, 0.14, 0.18]} />
          <meshStandardMaterial color="#dc3e2e" roughness={0.35} />
        </mesh>
      </group>
      {/* Glass Reed Switch Capsule on top of cabinet */}
      <mesh position={[0, 1.96, 0.16]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.085, 0.085, 0.65, 14]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.78} roughness={0.15} />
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
        <meshStandardMaterial color="#232830" roughness={0.5} />
      </mesh>
      {/* Ring PCB */}
      <mesh position={[0, 1.32, 0]} castShadow>
        <torusGeometry args={[0.94, 0.16, 12, 36]} />
        <meshStandardMaterial color="#1f252c" roughness={0.5} />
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
            <meshStandardMaterial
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
            <meshStandardMaterial
              color={lit ? '#fbbf24' : '#d48a4c'}
              metalness={0.62}
              roughness={0.32}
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
        <meshStandardMaterial color="#1f252d" roughness={0.35} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.19, 0]}>
        <boxGeometry args={[1.02, 0.02, 1.82]} />
        <meshStandardMaterial
          color={on ? '#dbeafe' : '#cbd5e1'}
          emissive={on ? '#60a5fa' : '#000'}
          emissiveIntensity={on ? 0.35 : 0}
        />
      </mesh>
      <mesh position={[0, 0.22, 0.1]}>
        <cylinderGeometry args={[0.32, 0.32, 0.04, 24]} />
        <meshStandardMaterial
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
        <meshStandardMaterial color="#2c3a4a" roughness={0.45} />
      </mesh>
      {/* Drop Tray */}
      <mesh position={[-1.45, 0.08, 0.85]} castShadow receiveShadow>
        <boxGeometry args={[0.95, 0.16, 0.95]} />
        <meshStandardMaterial color="#c9935a" roughness={0.55} />
      </mesh>
      {/* Pickup Cube (when not carried) */}
      {!carrying && (
        <mesh position={[1.4, 0.26, 0.85]} castShadow>
          <boxGeometry args={[0.48, 0.48, 0.48]} />
          <meshStandardMaterial color="#e8621a" roughness={0.4} />
        </mesh>
      )}
      {/* Rotating Arm Assembly */}
      <group ref={turretRef} position={[0, 0.56, 0]}>
        <mesh position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.24, 1.0, 16]} />
          <meshStandardMaterial color="#eab308" roughness={0.4} />
        </mesh>
        {/* Upper Arm */}
        <mesh position={[0, 1.18, 0.52]} rotation={[0.55, 0, 0]} castShadow>
          <boxGeometry args={[0.24, 0.22, 1.25]} />
          <meshStandardMaterial color="#eab308" roughness={0.4} />
        </mesh>
        {/* Forearm */}
        <mesh position={[0, 0.95, 1.38]} rotation={[-0.6, 0, 0]} castShadow>
          <boxGeometry args={[0.2, 0.18, 1.15]} />
          <meshStandardMaterial color="#facc15" roughness={0.4} />
        </mesh>
        {/* Gripper Claws */}
        <group position={[0, 0.48, 1.72]}>
          <mesh position={[-0.18, 0, 0]} castShadow>
            <boxGeometry args={[0.08, 0.34, 0.14]} />
            <meshStandardMaterial color="#2c3a4a" roughness={0.45} />
          </mesh>
          <mesh position={[0.18, 0, 0]} castShadow>
            <boxGeometry args={[0.08, 0.34, 0.14]} />
            <meshStandardMaterial color="#2c3a4a" roughness={0.45} />
          </mesh>
          {carrying && (
            <mesh position={[0, -0.05, 0]} castShadow>
              <boxGeometry args={[0.42, 0.42, 0.42]} />
              <meshStandardMaterial color="#e8621a" roughness={0.4} />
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
        <meshStandardMaterial color="#c4663c" roughness={0.68} />
      </mesh>
      {/* Moisture-reactive Soil */}
      <mesh position={[0, 1.11, 0]} receiveShadow>
        <cylinderGeometry args={[0.68, 0.68, 0.06, 24]} />
        <meshStandardMaterial color={soilColor} roughness={0.92} />
      </mesh>
      {/* Capacitive Moisture Probe */}
      <mesh position={[-0.32, 1.38, 0.2]} castShadow>
        <boxGeometry args={[0.26, 0.72, 0.06]} />
        <meshStandardMaterial color="#1f6f46" roughness={0.45} />
      </mesh>
      {/* Lush Plant Leaves */}
      {[
        { pos: [-0.24, 1.56, -0.08] as const, rot: [0.3, 0.4, 0.45] as const },
        { pos: [0.24, 1.62, 0.05] as const, rot: [-0.25, -0.3, -0.5] as const },
        { pos: [0.02, 1.78, -0.15] as const, rot: [-0.35, 0.1, 0.08] as const },
      ].map((leaf, i) => (
        <mesh key={i} position={[leaf.pos[0], leaf.pos[1], leaf.pos[2]]} rotation={[leaf.rot[0], leaf.rot[1], leaf.rot[2]]} castShadow>
          <sphereGeometry args={[0.32, 14, 14]} />
          <meshStandardMaterial color="#3fa362" roughness={0.55} />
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
        <group position={[0, 0.02, 0]}>
          {/* Painted White Parking Stall Lines */}
          <mesh position={[-0.78, 0, 0]}>
            <boxGeometry args={[0.07, 0.015, 2.5]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0.78, 0, 0]}>
            <boxGeometry args={[0.07, 0.015, 2.5]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      )}
      <group ref={groupRef}>
        {variant === 'car' ? (
          <group>
            <mesh position={[0, 0.28, 0]} castShadow>
              <boxGeometry args={[0.96, 0.36, 1.48]} />
              <meshStandardMaterial color="#2d6bb8" roughness={0.38} />
            </mesh>
            <mesh position={[0, 0.56, 0.05]} castShadow>
              <boxGeometry args={[0.78, 0.28, 0.78]} />
              <meshStandardMaterial color="#dceefa" roughness={0.22} />
            </mesh>
          </group>
        ) : (
          <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.1, 0.96, 0.52]} />
            <meshStandardMaterial color="#e68240" roughness={0.48} />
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
          <meshStandardMaterial color="#8892a0" />
        </mesh>
      )
  }
}

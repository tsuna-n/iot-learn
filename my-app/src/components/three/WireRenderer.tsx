/**
 * 3D Jumper Wire Renderer
 * Generates smooth arched CatmullRom TubeGeometry jumper wires with Dupont connector housings
 * and disposes WebGL buffers cleanly on unmount or topology change.
 */

import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { ResolvedWire } from '../../engine/circuitGraph.ts'

interface WireItemProps {
  wire: ResolvedWire
  highlighted: boolean
  faulty?: boolean
}

function DupontConnector({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Gold contact pin tip */}
      <mesh position={[0, -0.04, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.1, 8]} />
        <meshStandardMaterial color="#d8b25a" metalness={0.92} roughness={0.2} />
      </mesh>
      {/* Matte black plastic Dupont housing */}
      <mesh position={[0, 0.11, 0]} castShadow>
        <boxGeometry args={[0.135, 0.26, 0.135]} />
        <meshStandardMaterial color="#181b20" roughness={0.48} metalness={0.05} />
      </mesh>
      {/* Tiny metallic crimp latch window */}
      <mesh position={[0.068, 0.11, 0]}>
        <boxGeometry args={[0.01, 0.08, 0.06]} />
        <meshStandardMaterial color="#b4bcc4" metalness={0.88} roughness={0.22} />
      </mesh>
      {/* Tapered strain-relief boot */}
      <mesh position={[0, 0.27, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.062, 0.08, 10]} />
        <meshStandardMaterial color="#20242b" roughness={0.55} />
      </mesh>
    </group>
  )
}

function SingleWire({ wire, highlighted, faulty = false }: WireItemProps) {
  const geometry = useMemo(() => {
    const start = new THREE.Vector3(wire.from.x, wire.from.y + 0.28, wire.from.z)
    const end = new THREE.Vector3(wire.to.x, wire.to.y + 0.28, wire.to.z)
    const peakY = Math.max(start.y, end.y) + wire.lift

    const rise1 = new THREE.Vector3(start.x, start.y + Math.min(0.45, wire.lift * 0.45), start.z)
    const rise2 = new THREE.Vector3(end.x, end.y + Math.min(0.45, wire.lift * 0.45), end.z)
    const mid1 = new THREE.Vector3(
      THREE.MathUtils.lerp(start.x, end.x, 0.26),
      peakY,
      THREE.MathUtils.lerp(start.z, end.z, 0.26),
    )
    const mid2 = new THREE.Vector3(
      THREE.MathUtils.lerp(start.x, end.x, 0.74),
      peakY,
      THREE.MathUtils.lerp(start.z, end.z, 0.74),
    )

    const curve = new THREE.CatmullRomCurve3([start, rise1, mid1, mid2, rise2, end])
    return new THREE.TubeGeometry(curve, 36, faulty ? 0.064 : highlighted ? 0.058 : 0.046, 10, false)
  }, [wire.from.x, wire.from.y, wire.from.z, wire.to.x, wire.to.y, wire.to.z, wire.lift, highlighted, faulty])

  useEffect(() => {
    return () => {
      geometry.dispose()
    }
  }, [geometry])

  return (
    <group>
      <mesh geometry={geometry} castShadow>
        <meshPhysicalMaterial
          color={faulty ? '#ff2424' : wire.color}
          roughness={0.36}
          metalness={0.04}
          clearcoat={0.32}
          clearcoatRoughness={0.28}
          emissive={faulty ? '#ff1f1f' : highlighted ? wire.color : '#000000'}
          emissiveIntensity={faulty ? 1.45 : highlighted ? 0.35 : 0}
        />
      </mesh>
      <DupontConnector position={[wire.from.x, wire.from.y, wire.from.z]} />
      <DupontConnector position={[wire.to.x, wire.to.y, wire.to.z]} />
    </group>
  )
}

interface WireRendererProps {
  wires: ResolvedWire[]
  selectedComponentId: string | null
  hoveredComponentId: string | null
  faultyWireIds?: string[]
}

export function WireRenderer({
  wires,
  selectedComponentId,
  hoveredComponentId,
  faultyWireIds = [],
}: WireRendererProps) {
  const faultySet = useMemo(() => new Set(faultyWireIds), [faultyWireIds])
  return (
    <group name="circuit-wires">
      {wires.map((wire) => {
        const highlighted =
          wire.fromComponentId === selectedComponentId ||
          wire.toComponentId === selectedComponentId ||
          wire.fromComponentId === hoveredComponentId ||
          wire.toComponentId === hoveredComponentId
        return (
          <SingleWire
            key={wire.id}
            wire={wire}
            highlighted={highlighted}
            faulty={faultySet.has(wire.id)}
          />
        )
      })}
    </group>
  )
}

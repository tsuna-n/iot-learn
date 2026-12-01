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
}

function SingleWire({ wire, highlighted }: WireItemProps) {
  const geometry = useMemo(() => {
    const start = new THREE.Vector3(wire.from.x, wire.from.y + 0.12, wire.from.z)
    const end = new THREE.Vector3(wire.to.x, wire.to.y + 0.12, wire.to.z)
    const peakY = Math.max(start.y, end.y) + wire.lift

    const mid1 = new THREE.Vector3(
      THREE.MathUtils.lerp(start.x, end.x, 0.18),
      peakY,
      THREE.MathUtils.lerp(start.z, end.z, 0.18),
    )
    const mid2 = new THREE.Vector3(
      THREE.MathUtils.lerp(start.x, end.x, 0.82),
      peakY,
      THREE.MathUtils.lerp(start.z, end.z, 0.82),
    )

    const curve = new THREE.CatmullRomCurve3([start, mid1, mid2, end])
    return new THREE.TubeGeometry(curve, 24, highlighted ? 0.056 : 0.044, 8, false)
  }, [wire.from.x, wire.from.y, wire.from.z, wire.to.x, wire.to.y, wire.to.z, wire.lift, highlighted])

  useEffect(() => {
    return () => {
      geometry.dispose()
    }
  }, [geometry])

  return (
    <group>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial
          color={wire.color}
          roughness={0.42}
          metalness={0.08}
          emissive={highlighted ? wire.color : '#000000'}
          emissiveIntensity={highlighted ? 0.35 : 0}
        />
      </mesh>
      {/* Dupont connector housings at both ends */}
      <mesh position={[wire.from.x, wire.from.y + 0.08, wire.from.z]} castShadow>
        <boxGeometry args={[0.14, 0.22, 0.14]} />
        <meshStandardMaterial color="#1f2329" roughness={0.55} />
      </mesh>
      <mesh position={[wire.to.x, wire.to.y + 0.08, wire.to.z]} castShadow>
        <boxGeometry args={[0.14, 0.22, 0.14]} />
        <meshStandardMaterial color="#1f2329" roughness={0.55} />
      </mesh>
    </group>
  )
}

interface WireRendererProps {
  wires: ResolvedWire[]
  selectedComponentId: string | null
  hoveredComponentId: string | null
}

export function WireRenderer({ wires, selectedComponentId, hoveredComponentId }: WireRendererProps) {
  return (
    <group name="circuit-wires">
      {wires.map((wire) => {
        const highlighted =
          wire.fromComponentId === selectedComponentId ||
          wire.toComponentId === selectedComponentId ||
          wire.fromComponentId === hoveredComponentId ||
          wire.toComponentId === hoveredComponentId
        return <SingleWire key={wire.id} wire={wire} highlighted={highlighted} />
      })}
    </group>
  )
}

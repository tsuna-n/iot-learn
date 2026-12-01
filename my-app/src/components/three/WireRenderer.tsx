/**
 * 3D Jumper Wire Renderer
 * Generates smooth arched CatmullRom TubeGeometry jumper wires with Dupont connector housings
 * and disposes WebGL buffers cleanly on unmount or topology change.
 */

import { useMemo } from 'react'
import * as THREE from 'three'
import type { ResolvedWire } from '../../engine/circuitGraph.ts'
import { wirePen } from './wirePen.ts'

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
        <meshBasicMaterial color="#c49950" />
      </mesh>
      {/* Matte black plastic Dupont housing */}
      <mesh position={[0, 0.11, 0]} castShadow>
        <boxGeometry args={[0.135, 0.26, 0.135]} />
        <meshLambertMaterial color="#293c48" />
      </mesh>
      {/* Tiny metallic crimp latch window */}
      <mesh position={[0.068, 0.11, 0]}>
        <boxGeometry args={[0.01, 0.08, 0.06]} />
        <meshBasicMaterial color="#e0ceb0" />
      </mesh>
      {/* Tapered strain-relief boot */}
      <mesh position={[0, 0.27, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.062, 0.08, 10]} />
        <meshBasicMaterial color="#1c3342" />
      </mesh>
    </group>
  )
}

function SingleWire({ wire, highlighted, faulty = false }: WireItemProps) {
  const pen = wirePen(wire.color, highlighted, faulty)
  const curve = useMemo(() => {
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

    return new THREE.CatmullRomCurve3([start, rise1, mid1, mid2, rise2, end])
  }, [wire.from.x, wire.from.y, wire.from.z, wire.to.x, wire.to.y, wire.to.z, wire.lift])

  return (
    <group>
      <mesh>
        <tubeGeometry args={[curve, 36, pen.outerRadius, 10, false]} />
        <meshBasicMaterial color="#192f40" side={THREE.BackSide} />
      </mesh>
      <mesh>
        <tubeGeometry args={[curve, 36, pen.radius, 10, false]} />
        <meshBasicMaterial color={pen.fill} />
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

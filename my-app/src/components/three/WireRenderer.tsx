/**
 * 3D Jumper Wire Renderer — Studio PBR + Dupont Connector Housings
 * Smooth arched CatmullRom TubeGeometry jumper wires with realistic matte Dupont housings,
 * brushed silver crimp windows, and gold pin tips. Clean silhouette ink outlines are rendered
 * automatically by InkOutlinePostProcess.
 */

import { useMemo } from 'react'
import * as THREE from 'three'
import type { ResolvedWire } from '../../engine/circuitGraph.ts'
import { wirePen } from './wirePen.ts'

interface WireItemProps {
  wire: ResolvedWire
  highlighted: boolean
  faulty?: boolean
  onDoubleClickWire?: (wireId: string) => void
}

function DupontConnector({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Gold contact pin tip */}
      <mesh position={[0, -0.04, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.1, 10]} />
        <meshStandardMaterial color="#d4a84f" metalness={0.78} roughness={0.28} />
      </mesh>
      {/* Matte charcoal plastic Dupont housing */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.135, 0.27, 0.135]} />
        <meshStandardMaterial color="#242a38" roughness={0.58} metalness={0.05} />
      </mesh>
      {/* Brushed metallic crimp latch window */}
      <mesh position={[0.069, 0.12, 0]}>
        <boxGeometry args={[0.01, 0.08, 0.055]} />
        <meshStandardMaterial color="#d6d2c8" metalness={0.72} roughness={0.3} />
      </mesh>
      {/* Tapered strain-relief collar */}
      <mesh position={[0, 0.28, 0]} castShadow>
        <cylinderGeometry args={[0.044, 0.062, 0.08, 12]} />
        <meshStandardMaterial color="#1d2330" roughness={0.55} metalness={0.05} />
      </mesh>
    </group>
  )
}

function SingleWire({ wire, highlighted, faulty = false, onDoubleClickWire }: WireItemProps) {
  const pen = wirePen(wire.color, highlighted, faulty)
  const curve = useMemo(() => {
    const start = new THREE.Vector3(wire.from.x, wire.from.y + 0.29, wire.from.z)
    const end = new THREE.Vector3(wire.to.x, wire.to.y + 0.29, wire.to.z)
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
      <mesh
        castShadow
        onDoubleClick={
          onDoubleClickWire
            ? (e) => {
                e.stopPropagation()
                onDoubleClickWire(wire.id)
              }
            : undefined
        }
      >
        <tubeGeometry args={[curve, 44, pen.radius * 1.24, 14, false]} />
        <meshStandardMaterial
          color={pen.fill}
          roughness={0.44}
          metalness={0.04}
          emissive={faulty ? '#e0352b' : highlighted ? pen.fill : '#000000'}
          emissiveIntensity={faulty ? 0.55 : highlighted ? 0.22 : 0}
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
  onDoubleClickWire?: (wireId: string) => void
}

export function WireRenderer({
  wires,
  selectedComponentId,
  hoveredComponentId,
  faultyWireIds = [],
  onDoubleClickWire,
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
            onDoubleClickWire={onDoubleClickWire}
          />
        )
      })}
    </group>
  )
}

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
  const isBridge = wire.style === 'bridge'
  const isCable = wire.style === 'cable'

  const curve = useMemo(() => {
    if (isBridge) {
      // Crisp low-profile bent solid-core breadboard jumper staple matching learn-esp32.vercel.app Jf()
      const a = new THREE.Vector3(wire.from.x, wire.from.y, wire.from.z)
      const b = new THREE.Vector3(wire.to.x, wire.to.y, wire.to.z)
      const liftH = Math.max(0.14, Math.min(0.28, wire.lift || 0.16))
      const dir = new THREE.Vector3().subVectors(b, a).setY(0)
      const dist = dir.length()
      if (dist > 0.001) dir.normalize()
      const r = Math.min(0.11, dist * 0.42)
      const aFoot = a.clone().setY(a.y - 0.04)
      const aTop = a.clone().setY(a.y + liftH)
      const bTop = b.clone().setY(b.y + liftH)
      const bFoot = b.clone().setY(b.y - 0.04)
      const path = new THREE.CurvePath<THREE.Vector3>()
      path.add(new THREE.LineCurve3(aFoot, aTop.clone().setY(aTop.y - r)))
      path.add(new THREE.QuadraticBezierCurve3(aTop.clone().setY(aTop.y - r), aTop, aTop.clone().addScaledVector(dir, r)))
      path.add(new THREE.LineCurve3(aTop.clone().addScaledVector(dir, r), bTop.clone().addScaledVector(dir, -r)))
      path.add(new THREE.QuadraticBezierCurve3(bTop.clone().addScaledVector(dir, -r), bTop, bTop.clone().setY(bTop.y - r)))
      path.add(new THREE.LineCurve3(bTop.clone().setY(bTop.y - r), bFoot))
      return path
    }

    if (isCable) {
      // Smooth low-slung floor/bench cable matching learn-esp32.vercel.app Mp()
      const start = new THREE.Vector3(wire.from.x, wire.from.y, wire.from.z)
      const end = new THREE.Vector3(wire.to.x, wire.to.y, wire.to.z)
      const benchY = Math.min(start.y, end.y, 0.09)
      const m1 = new THREE.Vector3(THREE.MathUtils.lerp(start.x, end.x, 0.22), benchY + 0.06, THREE.MathUtils.lerp(start.z, end.z, 0.22))
      const m2 = new THREE.Vector3(THREE.MathUtils.lerp(start.x, end.x, 0.78), benchY + 0.06, THREE.MathUtils.lerp(start.z, end.z, 0.78))
      return new THREE.CatmullRomCurve3([start, m1, m2, end])
    }

    // Smooth arched Dupont jumper wire matching learn-esp32.vercel.app Wf()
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
  }, [wire.from.x, wire.from.y, wire.from.z, wire.to.x, wire.to.y, wire.to.z, wire.lift, isBridge, isCable])

  const tubeRadius = isBridge ? 0.052 : isCable ? 0.072 : pen.radius * 1.24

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
        <tubeGeometry args={[curve, isBridge ? 36 : 44, tubeRadius, isBridge ? 10 : 14, false]} />
        <meshStandardMaterial
          color={pen.fill}
          roughness={0.44}
          metalness={0.04}
          emissive={faulty ? '#e0352b' : highlighted ? pen.fill : '#000000'}
          emissiveIntensity={faulty ? 0.55 : highlighted ? 0.22 : 0}
        />
      </mesh>
      {!isBridge && !isCable && (
        <>
          <DupontConnector position={[wire.from.x, wire.from.y, wire.from.z]} />
          <DupontConnector position={[wire.to.x, wire.to.y, wire.to.z]} />
        </>
      )}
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

/**
 * SandboxPinOverlay — Interactive 3D Click-to-Wire Pin Hotspots (Layer 1)
 * When Free IoT Lab (Sandbox) + Click-to-Wire mode is active, displays tactile clickable
 * pin nodes on the ESP32 headers, breadboard rails/columns, and every added IoT component.
 * Click Pin 1 -> pulses amber -> Click Pin 2 -> snaps a 3D Dupont jumper wire live!
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { componentRegistry } from '../../engine/componentRegistry.ts'
import type { ComponentInstance } from '../../engine/types.ts'
import { useSandboxStore } from '../../store/useSandboxStore.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'

const FEATURED_BB_PINS = new Set([
  'top_pos1',
  'top_pos8',
  'top_pos16',
  'top_pos24',
  'top_neg1',
  'top_neg8',
  'top_neg16',
  'top_neg24',
  'bot_pos1',
  'bot_pos16',
  'bot_neg1',
  'bot_neg16',
  'a4',
  'a10',
  'a16',
  'a22',
  'j4',
  'j10',
  'j16',
  'j22',
])

interface PinNodeItem {
  key: string
  componentId: string
  pinId: string
  label: string
  direction: string
  worldPos: [number, number, number]
}

function pinTint(direction: string, isPending: boolean, isHovered: boolean): string {
  if (isPending) return '#f86b1d'
  if (isHovered) return '#ff8b3d'
  if (direction === 'power') return '#dc4a38'
  if (direction === 'ground') return '#334155'
  return '#27a689'
}

function PinBead({
  item,
  isPending,
  onHover,
  onClick,
}: {
  item: PinNodeItem
  isPending: boolean
  onHover: (label: string | null) => void
  onClick: () => void
}) {
  const [hovered, setHovered] = useState(false)
  const meshRef = useRef<THREE.Mesh | null>(null)
  const ringRef = useRef<THREE.Mesh | null>(null)

  useEffect(() => {
    meshRef.current?.layers.set(1)
    ringRef.current?.layers.set(1)
  }, [isPending, hovered])

  const radius = isPending ? 0.115 : hovered ? 0.105 : 0.072
  const color = pinTint(item.direction, isPending, hovered)

  return (
    <group position={item.worldPos}>
      <mesh
        ref={meshRef}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
          onHover(item.label)
          document.body.style.cursor = 'crosshair'
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          setHovered(false)
          onHover(null)
          document.body.style.cursor = 'auto'
        }}
        onClick={(e) => {
          e.stopPropagation()
          onClick()
        }}
      >
        <sphereGeometry args={[radius, 14, 12]} />
        <meshBasicMaterial color={color} transparent opacity={isPending || hovered ? 0.96 : 0.72} />
      </mesh>
      {(isPending || hovered) && (
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.13, 0.19, 24]} />
          <meshBasicMaterial color={isPending ? '#f86b1d' : '#27a689'} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  )
}

export function SandboxPinOverlay({
  components,
  onHoverPinLabel,
}: {
  components: ComponentInstance[]
  onHoverPinLabel?: (label: string | null) => void
}) {
  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const wireClickMode = useSandboxStore((s) => s.wireClickMode)
  const pendingPin = useSandboxStore((s) => s.pendingPin)
  const clickPinIn3D = useSandboxStore((s) => s.clickPinIn3D)
  const boardVariant = useSimulatorStore((s) => s.boardVariant)

  const pinNodes = useMemo<PinNodeItem[]>(() => {
    if (!sandboxMode || !wireClickMode) return []
    const items: PinNodeItem[] = []
    const euler = new THREE.Euler()
    const localVec = new THREE.Vector3()

    for (const comp of components) {
      const def = componentRegistry.get(comp.definitionId)
      if (!def) continue
      euler.set(comp.transform.rotation.x, comp.transform.rotation.y, comp.transform.rotation.z)

      for (const pin of def.pins) {
        if (comp.definitionId === 'breadboard' && !FEATURED_BB_PINS.has(pin.id)) continue
        localVec.set(pin.position.x, pin.position.y, pin.position.z)
        localVec.multiply(
          new THREE.Vector3(comp.transform.scale.x, comp.transform.scale.y, comp.transform.scale.z),
        )
        localVec.applyEuler(euler)
        localVec.add(
          new THREE.Vector3(
            comp.transform.position.x,
            comp.transform.position.y + 0.14,
            comp.transform.position.z,
          ),
        )

        items.push({
          key: `${comp.id}:${pin.id}`,
          componentId: comp.id,
          pinId: pin.id,
          label: `${def.shortLabel} (${comp.id}) · ${pin.label}`,
          direction: pin.direction,
          worldPos: [localVec.x, localVec.y, localVec.z],
        })
      }
    }
    return items
  }, [sandboxMode, wireClickMode, components])

  if (!sandboxMode || !wireClickMode) return null

  return (
    <group name="sandbox-pin-hotspots">
      {pinNodes.map((item) => {
        const isPending =
          pendingPin?.componentId === item.componentId && pendingPin?.pinId === item.pinId
        return (
          <PinBead
            key={item.key}
            item={item}
            isPending={isPending}
            onHover={(lbl) => onHoverPinLabel?.(lbl)}
            onClick={() => clickPinIn3D(item.componentId, item.pinId, item.label, boardVariant)}
          />
        )
      })}
    </group>
  )
}

/**
 * SandboxPinOverlay — Interactive 3D Click-to-Wire Pin Hotspots (Layer 1)
 * When Free IoT Lab (Sandbox) + Click-to-Wire mode is active, displays tactile clickable
 * pin nodes on the ESP32 headers, breadboard rails/columns, and every added IoT component,
 * plus crisp 3D floating pin tags on hover / selection so pin numbers are unmistakable.
 * Click Pin 1 -> pulses amber -> Click Pin 2 -> snaps a 3D Dupont jumper wire live!
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { componentRegistry } from '../../engine/componentRegistry.ts'
import { ESP32_VARIANTS } from '../../engine/esp32Pinout.ts'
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
  shortText: string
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

function makeFloatingPinTagTexture(text: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 96
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, 256, 96)

  const pad = 10
  const w = 256 - pad * 2
  const h = 72
  const r = 18
  ctx.beginPath()
  ctx.moveTo(pad + r, pad)
  ctx.lineTo(pad + w - r, pad)
  ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + r)
  ctx.lineTo(pad + w, pad + h - r)
  ctx.quadraticCurveTo(pad + w, pad + h, pad + w - r, pad + h)
  ctx.lineTo(pad + r, pad + h)
  ctx.quadraticCurveTo(pad, pad + h, pad, pad + h - r)
  ctx.lineTo(pad, pad + r)
  ctx.quadraticCurveTo(pad, pad, pad + r, pad)
  ctx.closePath()

  ctx.fillStyle = '#141a2c'
  ctx.fill()
  ctx.strokeStyle = accent
  ctx.lineWidth = 6
  ctx.stroke()

  ctx.fillStyle = '#ffffff'
  ctx.font = '800 38px "IBM Plex Mono", "Barlow Semi Condensed", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 128, pad + h / 2 + 1, w - 20)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function PinFloatingTag({ text, accent }: { text: string; accent: string }) {
  const spriteRef = useRef<THREE.Sprite | null>(null)
  const tex = useMemo(() => makeFloatingPinTagTexture(text, accent), [text, accent])

  useEffect(() => {
    spriteRef.current?.layers.set(1)
    return () => tex.dispose()
  }, [tex])

  return (
    <sprite ref={spriteRef} position={[0, 0.42, 0]} scale={[1.18, 0.44, 1]} renderOrder={10}>
      <spriteMaterial map={tex} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </sprite>
  )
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

  const radius = isPending ? 0.12 : hovered ? 0.11 : 0.08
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
        <meshBasicMaterial color={color} transparent opacity={isPending || hovered ? 0.98 : 0.78} />
      </mesh>
      {(isPending || hovered) && (
        <>
          <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <ringGeometry args={[0.14, 0.2, 24]} />
            <meshBasicMaterial color={isPending ? '#f86b1d' : '#27a689'} side={THREE.DoubleSide} />
          </mesh>
          <PinFloatingTag text={item.shortText} accent={isPending ? '#f86b1d' : '#27a689'} />
        </>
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
    const variantSpec = ESP32_VARIANTS[boardVariant]

    for (const comp of components) {
      const def = componentRegistry.get(comp.definitionId)
      if (!def) continue
      euler.set(comp.transform.rotation.x, comp.transform.rotation.y, comp.transform.rotation.z)

      if (comp.definitionId === 'esp32') {
        for (const p of variantSpec.pins) {
          const lx = -1.95 + p.row * 0.278
          const lz = p.side === 'left' ? 1.12 : -1.12
          const ly = 0.44
          localVec.set(lx, ly, lz)
          localVec.multiply(
            new THREE.Vector3(comp.transform.scale.x, comp.transform.scale.y, comp.transform.scale.z),
          )
          localVec.applyEuler(euler)
          localVec.add(
            new THREE.Vector3(
              comp.transform.position.x,
              comp.transform.position.y + 0.18,
              comp.transform.position.z,
            ),
          )
          const direction = p.capabilities.includes('ground')
            ? 'ground'
            : p.capabilities.includes('power')
              ? 'power'
              : p.inputOnly
                ? 'input'
                : 'bidirectional'
          items.push({
            key: `${comp.id}:${p.id}`,
            componentId: comp.id,
            pinId: p.id,
            shortText: p.gpio !== undefined ? `GPIO ${p.gpio}` : p.label,
            label: `${def.shortLabel} (${comp.id}) · ${p.label}`,
            direction,
            worldPos: [localVec.x, localVec.y, localVec.z],
          })
        }
        continue
      }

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
          shortText: pin.label,
          label: `${def.shortLabel} (${comp.id}) · ${pin.label}`,
          direction: pin.direction,
          worldPos: [localVec.x, localVec.y, localVec.z],
        })
      }
    }
    return items
  }, [sandboxMode, wireClickMode, components, boardVariant])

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

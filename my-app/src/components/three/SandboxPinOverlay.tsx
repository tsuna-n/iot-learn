/**
 * SandboxPinOverlay — Interactive 3D Click-to-Wire Pin Hotspots, Part Pin Badges & Live Preview Wire (Layer 1)
 * - Displays tactile clickable pin beads on ESP32, Breadboard, and every summoned IoT component in Wire Mode
 * - Always renders crisp mini pin tags (+, −, A, B, VCC, GND, SIG, etc.) on summoned parts so beginners know every leg
 * - Draws a live arched 3D rubber-band preview wire from Pin 1 to the pointer/hovered Pin 2 while connecting!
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
  miniBadge?: string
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

function shortPartPinBadge(pinId: string, label: string): string {
  const id = pinId.toLowerCase()
  if (id === 'anode' || id === 'pos') return '+'
  if (id === 'cathode' || id === 'neg') return '−'
  if (id === 'gnd') return 'GND'
  if (id === 'vcc' || id === '5v') return 'VCC'
  if (id === 'sig' || id === 'din' || id === 'in') return 'SIG'
  if (id === 'a') return 'A'
  if (id === 'b') return 'B'
  if (id === 'sda' || id === 'scl' || id === 'trig' || id === 'echo') return id.toUpperCase()
  return label.slice(0, 4).toUpperCase()
}

function makePillTagTexture(
  text: string,
  bg: string,
  border: string,
  fg: string,
  w = 256,
  h = 96,
  fontSize = 38,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, w, h)

  const pad = Math.round(h * 0.1)
  const rw = w - pad * 2
  const rh = h - pad * 2
  const r = Math.round(rh * 0.28)
  ctx.beginPath()
  ctx.moveTo(pad + r, pad)
  ctx.lineTo(pad + rw - r, pad)
  ctx.quadraticCurveTo(pad + rw, pad, pad + rw, pad + r)
  ctx.lineTo(pad + rw, pad + rh - r)
  ctx.quadraticCurveTo(pad + rw, pad + rh, pad + rw - r, pad + rh)
  ctx.lineTo(pad + r, pad + rh)
  ctx.quadraticCurveTo(pad, pad + rh, pad, pad + rh - r)
  ctx.lineTo(pad, pad + r)
  ctx.quadraticCurveTo(pad, pad, pad + r, pad)
  ctx.closePath()

  ctx.fillStyle = bg
  ctx.fill()
  ctx.strokeStyle = border
  ctx.lineWidth = Math.max(4, Math.round(h * 0.065))
  ctx.stroke()

  ctx.fillStyle = fg
  ctx.font = `800 ${fontSize}px "IBM Plex Mono", "Barlow Semi Condensed", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, w / 2, h / 2 + 1, rw - 16)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function PinFloatingTag({ text, accent }: { text: string; accent: string }) {
  const spriteRef = useRef<THREE.Sprite | null>(null)
  const tex = useMemo(() => makePillTagTexture(text, '#141a2c', accent, '#ffffff'), [text, accent])

  useEffect(() => {
    spriteRef.current?.layers.set(1)
    return () => tex.dispose()
  }, [tex])

  return (
    <sprite ref={spriteRef} position={[0, 0.46, 0]} scale={[1.22, 0.46, 1]} renderOrder={12}>
      <spriteMaterial map={tex} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </sprite>
  )
}

function PartMiniPinBadge({ text, direction }: { text: string; direction: string }) {
  const spriteRef = useRef<THREE.Sprite | null>(null)
  const tex = useMemo(() => {
    const bg =
      direction === 'power'
        ? '#dc3c2e'
        : direction === 'ground'
          ? '#1e293b'
          : '#fffdf8'
    const fg = direction === 'power' || direction === 'ground' ? '#ffffff' : '#0f172a'
    const border = direction === 'power' ? '#7f1d1d' : '#141a2c'
    return makePillTagTexture(text, bg, border, fg, 128, 72, text.length <= 2 ? 42 : 30)
  }, [text, direction])

  useEffect(() => {
    spriteRef.current?.layers.set(1)
    return () => tex.dispose()
  }, [tex])

  return (
    <sprite ref={spriteRef} position={[0, 0.28, 0]} scale={[0.46, 0.26, 1]} renderOrder={8}>
      <spriteMaterial map={tex} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </sprite>
  )
}

function LiveWirePreview({
  fromPos,
  toPos,
  color,
}: {
  fromPos: [number, number, number]
  toPos: [number, number, number]
  color: string
}) {
  const meshRef = useRef<THREE.Mesh | null>(null)

  const curve = useMemo(() => {
    const start = new THREE.Vector3(fromPos[0], fromPos[1] + 0.08, fromPos[2])
    const end = new THREE.Vector3(toPos[0], toPos[1] + 0.08, toPos[2])
    const dist = start.distanceTo(end)
    const lift = Math.min(2.1, Math.max(0.65, dist * 0.28))
    const mid1 = new THREE.Vector3(
      THREE.MathUtils.lerp(start.x, end.x, 0.3),
      Math.max(start.y, end.y) + lift,
      THREE.MathUtils.lerp(start.z, end.z, 0.3),
    )
    const mid2 = new THREE.Vector3(
      THREE.MathUtils.lerp(start.x, end.x, 0.7),
      Math.max(start.y, end.y) + lift,
      THREE.MathUtils.lerp(start.z, end.z, 0.7),
    )
    return new THREE.CatmullRomCurve3([start, mid1, mid2, end])
  }, [fromPos, toPos])

  useEffect(() => {
    meshRef.current?.layers.set(1)
  }, [curve])

  return (
    <mesh ref={meshRef} renderOrder={9}>
      <tubeGeometry args={[curve, 28, 0.048, 10, false]} />
      <meshBasicMaterial color={color} transparent opacity={0.82} depthWrite={false} />
    </mesh>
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
  onHover: (item: PinNodeItem | null) => void
  onClick: () => void
}) {
  const [hovered, setHovered] = useState(false)
  const meshRef = useRef<THREE.Mesh | null>(null)
  const ringRef = useRef<THREE.Mesh | null>(null)

  useEffect(() => {
    meshRef.current?.layers.set(1)
    ringRef.current?.layers.set(1)
  }, [isPending, hovered])

  const radius = isPending ? 0.13 : hovered ? 0.115 : 0.082
  const color = pinTint(item.direction, isPending, hovered)

  return (
    <group position={item.worldPos}>
      <mesh
        ref={meshRef}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
          onHover(item)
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
        <meshBasicMaterial color={color} transparent opacity={isPending || hovered ? 0.98 : 0.8} />
      </mesh>
      {item.miniBadge && !hovered && !isPending && (
        <PartMiniPinBadge text={item.miniBadge} direction={item.direction} />
      )}
      {(isPending || hovered) && (
        <>
          <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <ringGeometry args={[0.14, 0.21, 24]} />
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
  const labToolMode = useSandboxStore((s) => s.labToolMode)
  const wireClickMode = useSandboxStore((s) => s.wireClickMode)
  const pendingPin = useSandboxStore((s) => s.pendingPin)
  const selectedWireColor = useSandboxStore((s) => s.selectedWireColor)
  const clickPinIn3D = useSandboxStore((s) => s.clickPinIn3D)
  const boardVariant = useSimulatorStore((s) => s.boardVariant)

  const [hoveredItem, setHoveredItem] = useState<PinNodeItem | null>(null)
  const [pointerWorld, setPointerWorld] = useState<[number, number, number] | null>(null)

  const showPins = sandboxMode && wireClickMode && labToolMode === 'wire'

  const pinNodes = useMemo<PinNodeItem[]>(() => {
    if (!showPins) return []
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

      const isSummonedPart = comp.definitionId !== 'breadboard'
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
          miniBadge: isSummonedPart ? shortPartPinBadge(pin.id, pin.label) : undefined,
          label: `${def.shortLabel} (${comp.id}) · ${pin.label}`,
          direction: pin.direction,
          worldPos: [localVec.x, localVec.y, localVec.z],
        })
      }
    }
    return items
  }, [showPins, components, boardVariant])

  const pendingNode = useMemo(
    () =>
      pendingPin
        ? pinNodes.find(
            (n) => n.componentId === pendingPin.componentId && n.pinId === pendingPin.pinId,
          ) ?? null
        : null,
    [pendingPin, pinNodes],
  )

  if (!showPins) return null

  const previewTargetPos = hoveredItem?.worldPos ?? pointerWorld

  return (
    <group name="sandbox-pin-hotspots">
      {/* Track pointer position on bench plane while rubber-band wiring */}
      {pendingNode && (
        <mesh
          position={[0, 0.5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerMove={(e) => {
            setPointerWorld([e.point.x, e.point.y, e.point.z])
          }}
        >
          <planeGeometry args={[50, 50]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {pendingNode && previewTargetPos && (
        <LiveWirePreview
          fromPos={pendingNode.worldPos}
          toPos={previewTargetPos}
          color={selectedWireColor}
        />
      )}

      {pinNodes.map((item) => {
        const isPending =
          pendingPin?.componentId === item.componentId && pendingPin?.pinId === item.pinId
        return (
          <PinBead
            key={item.key}
            item={item}
            isPending={isPending}
            onHover={(node) => {
              setHoveredItem(node)
              onHoverPinLabel?.(node?.label ?? null)
            }}
            onClick={() => clickPinIn3D(item.componentId, item.pinId, item.label, boardVariant)}
          />
        )
      })}
    </group>
  )
}

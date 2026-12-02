/**
 * SandboxPinOverlay — Interactive 3D Click/Drag-to-Wire Pin Hotspots, Full 310-Hole Breadboard Matrix & Live Preview Wire
 * - Renders on dedicated Layer 2 (PIN_RAYCAST_LAYER) so InkOutlinePostProcess Pass 1 never smudges pins,
 *   while camera & raycaster enable Layer 2 in Wire Mode so every pin leg, badge, and ALL 310 breadboard holes are 100% clickable!
 * - Uses an O(1) breadboard hit plane + single instancedMesh ring overlay for all 310 sockets:
 *   - Idle breadboard stays 100% visually clean & identical to Lessons
 *   - Hovering or wiring ANY hole lights up its entire connected internal strip (a–e, f–j) or power rail (+ / −)
 *   - Energized strips/rails glow with live power/GND/GPIO colors (5V red, 3.3V orange, HIGH green, GND blue, fault crimson)
 * - Supports BOTH Click Pin 1 -> Click Pin 2 AND Press Pin 1 -> Drag -> Release on Pin 2.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { resolveTerminalWorldPosition, type SceneWireSpec } from '../../engine/circuitGraph.ts'
import {
  BREADBOARD_LAYOUT,
  componentRegistry,
  formatBreadboardHoleLabel,
  getBreadboardConnectedHoleIds,
  getBreadboardHoleNetKey,
  getBreadboardPinContacts,
  snapLocalToBreadboardHole,
} from '../../engine/componentRegistry.ts'
import { ESP32_PIN_LAYOUT, ESP32_VARIANTS } from '../../engine/esp32Pinout.ts'
import type { BreadboardNetPowerState } from '../../engine/sandboxRuntime.ts'
import type { ComponentInstance } from '../../engine/types.ts'
import { useSandboxStore } from '../../store/useSandboxStore.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'

export const PIN_RAYCAST_LAYER = 2

const BENCH_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BREADBOARD_LAYOUT.topY)

interface PinNodeItem {
  key: string
  componentId: string
  pinId: string
  shortText: string
  miniBadge?: string
  label: string
  direction: string
  isSummonedPart: boolean
  isEsp32: boolean
  isBreadboard?: boolean
  worldPos: [number, number, number]
  /** Optional secondary hit target on ESP32 staggered external pin-number pill */
  pillWorldPos?: [number, number, number]
  badgeOffset: [number, number, number]
}

function pinTint(direction: string, isPending: boolean, isHovered: boolean, isTargetCandidate: boolean): string {
  if (isPending) return '#ff6a13'
  if (isHovered) return '#ffb020'
  if (direction === 'power') return '#e03e2d'
  if (direction === 'ground') return '#1e293b'
  if (isTargetCandidate) return '#10b981'
  return '#1f9d82'
}

function powerStateColor(state: BreadboardNetPowerState): { hex: string; scale: number } {
  switch (state) {
    case 'fault':
      return { hex: '#dc2626', scale: 1.14 }
    case '5v':
      return { hex: '#ef4444', scale: 0.96 }
    case '3v3':
      return { hex: '#f97316', scale: 0.96 }
    case 'gpio-high':
      return { hex: '#22c55e', scale: 0.98 }
    case 'gnd':
      return { hex: '#2563eb', scale: 0.88 }
    case 'gpio-low':
    case 'signal':
    default:
      return { hex: '#14b8a6', scale: 0.84 }
  }
}

function shortPartPinBadge(pinId: string, label: string): string {
  const id = pinId.toLowerCase()
  if (id === 'anode' || id === 'pos') return '+'
  if (id === 'cathode' || id === 'neg') return '−'
  if (id === 'gnd') return 'GND'
  if (id === 'vcc' || id === '5v') return 'VCC'
  if (id === 'sig' || id === 'din' || id === 'in') return 'SIG'
  if (id === 'wiper') return 'OUT'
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
  w = 384,
  h = 128,
  fontSize = 54,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, w, h)

  const pad = Math.round(h * 0.1)
  const rw = w - pad * 2
  const rh = h - pad * 2
  const r = Math.round(rh * 0.3)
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
  ctx.lineWidth = Math.max(6, Math.round(h * 0.075))
  ctx.stroke()

  ctx.fillStyle = fg
  ctx.font = `800 ${fontSize}px "IBM Plex Mono", "Barlow Semi Condensed", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, w / 2, h / 2 + 1, rw - 24)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 16
  tex.needsUpdate = true
  return tex
}

function PinFloatingTag({ text, accent, yOffset = 0.56 }: { text: string; accent: string; yOffset?: number }) {
  const spriteRef = useRef<THREE.Sprite | null>(null)
  const tex = useMemo(() => makePillTagTexture(text, '#141a2c', accent, '#ffffff'), [text, accent])

  useEffect(() => {
    spriteRef.current?.layers.set(PIN_RAYCAST_LAYER)
    return () => tex.dispose()
  }, [tex])

  return (
    <sprite ref={spriteRef} position={[0, yOffset, 0]} scale={[1.38, 0.46, 1]} renderOrder={16}>
      <spriteMaterial map={tex} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </sprite>
  )
}

function PartMiniPinBadge({
  text,
  direction,
  offset,
  highlighted,
  onPointerOver,
  onPointerOut,
  onPointerDown,
  onPointerUp,
}: {
  text: string
  direction: string
  offset: [number, number, number]
  highlighted: boolean
  onPointerOver: (e: { stopPropagation: () => void }) => void
  onPointerOut: (e: { stopPropagation: () => void }) => void
  onPointerDown: (e: { stopPropagation: () => void }) => void
  onPointerUp: (e: { stopPropagation: () => void }) => void
}) {
  const spriteRef = useRef<THREE.Sprite | null>(null)
  const tex = useMemo(() => {
    const bg = highlighted
      ? '#f86b1d'
      : direction === 'power'
        ? '#dc3c2e'
        : direction === 'ground'
          ? '#1e293b'
          : '#fffdf8'
    const fg = highlighted || direction === 'power' || direction === 'ground' ? '#ffffff' : '#0f172a'
    const border = highlighted ? '#7c2d12' : direction === 'power' ? '#7f1d1d' : '#141a2c'
    return makePillTagTexture(text, bg, border, fg, 256, 144, text.length <= 2 ? 78 : 56)
  }, [text, direction, highlighted])

  useEffect(() => {
    spriteRef.current?.layers.set(PIN_RAYCAST_LAYER)
    return () => tex.dispose()
  }, [tex])

  return (
    <sprite
      ref={spriteRef}
      userData={{ isPinTarget: true }}
      position={offset}
      scale={highlighted ? [0.56, 0.32, 1] : [0.48, 0.27, 1]}
      renderOrder={14}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    >
      <spriteMaterial map={tex} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </sprite>
  )
}

function LiveWirePreview({
  fromPos,
  toPos,
  color,
  snapped,
}: {
  fromPos: [number, number, number]
  toPos: [number, number, number]
  color: string
  snapped: boolean
}) {
  const meshRef = useRef<THREE.Mesh | null>(null)

  const curve = useMemo(() => {
    const start = new THREE.Vector3(fromPos[0], fromPos[1] + 0.06, fromPos[2])
    const end = new THREE.Vector3(toPos[0], toPos[1] + 0.06, toPos[2])
    const dist = Math.max(0.08, start.distanceTo(end))
    const lift = Math.min(2.2, Math.max(0.65, dist * 0.3))
    const mid1 = new THREE.Vector3(
      THREE.MathUtils.lerp(start.x, end.x, 0.28),
      Math.max(start.y, end.y) + lift,
      THREE.MathUtils.lerp(start.z, end.z, 0.28),
    )
    const mid2 = new THREE.Vector3(
      THREE.MathUtils.lerp(start.x, end.x, 0.72),
      Math.max(start.y, end.y) + lift,
      THREE.MathUtils.lerp(start.z, end.z, 0.72),
    )
    return new THREE.CatmullRomCurve3([start, mid1, mid2, end])
  }, [fromPos, toPos])

  useEffect(() => {
    meshRef.current?.layers.set(PIN_RAYCAST_LAYER)
  }, [curve])

  return (
    <mesh ref={meshRef} renderOrder={13}>
      <tubeGeometry args={[curve, 28, snapped ? 0.062 : 0.048, 12, false]} />
      <meshBasicMaterial color={color} transparent opacity={snapped ? 0.96 : 0.82} depthTest={false} depthWrite={false} />
    </mesh>
  )
}

function BreadboardHoleMarker({
  localPos,
  label,
  isPending,
  direction,
}: {
  localPos: [number, number, number]
  label: string
  isPending: boolean
  direction: string
}) {
  const coreRef = useRef<THREE.Mesh | null>(null)
  const collarRef = useRef<THREE.Mesh | null>(null)
  const ringRef = useRef<THREE.Mesh | null>(null)

  useEffect(() => {
    coreRef.current?.layers.set(PIN_RAYCAST_LAYER)
    collarRef.current?.layers.set(PIN_RAYCAST_LAYER)
    ringRef.current?.layers.set(PIN_RAYCAST_LAYER)
  }, [isPending, direction])

  useFrame(({ clock }) => {
    if (!ringRef.current) return
    const s = isPending ? 1 + Math.sin(clock.elapsedTime * 7.5) * 0.22 : 1.08
    ringRef.current.scale.set(s, s, 1)
  })

  const accent = isPending
    ? '#ff6a13'
    : direction === 'power'
      ? '#ef4444'
      : direction === 'ground'
        ? '#2563eb'
        : '#10b981'

  return (
    <group position={localPos}>
      <mesh ref={collarRef} renderOrder={12}>
        <sphereGeometry args={[0.105, 14, 12]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.96} depthTest={false} depthWrite={false} />
      </mesh>
      <mesh ref={coreRef} renderOrder={13}>
        <sphereGeometry args={[0.082, 14, 12]} />
        <meshBasicMaterial color={accent} transparent opacity={1} depthTest={false} depthWrite={false} />
      </mesh>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} renderOrder={13}>
        <ringGeometry args={[0.11, 0.175, 24]} />
        <meshBasicMaterial
          color={accent}
          transparent
          opacity={0.95}
          side={THREE.DoubleSide}
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
      <PinFloatingTag text={isPending ? `● ${label}` : label} accent={accent} yOffset={0.5} />
    </group>
  )
}

/**
 * High-performance interactive overlay for ALL 310 real breadboard sockets:
 * - 1 invisible Layer-2 hit plane performing O(1) snapLocalToBreadboardHole lookup
 * - 1 instancedMesh ring overlay illuminating connected strips/rails & live powered holes
 */
function BreadboardHoleMatrix({
  breadboard,
  interactive,
  wires,
  breadboardNetStates,
  hoveredItem,
  pendingPin,
  hoveredContactHoleId,
  onHover,
  onHoverEnd,
  onPinDown,
  onPinUp,
}: {
  breadboard: ComponentInstance
  interactive: boolean
  wires: SceneWireSpec[]
  breadboardNetStates?: Record<string, BreadboardNetPowerState>
  hoveredItem: PinNodeItem | null
  pendingPin: { componentId: string; pinId: string; label: string } | null
  hoveredContactHoleId: string | null
  onHover: (item: PinNodeItem) => void
  onHoverEnd: (key: string) => void
  onPinDown: (item: PinNodeItem) => void
  onPinUp: (item: PinNodeItem) => void
}) {
  const groupRef = useRef<THREE.Group | null>(null)
  const hitPlaneRef = useRef<THREE.Mesh | null>(null)
  const instancedRef = useRef<THREE.InstancedMesh | null>(null)
  const localHoverKeyRef = useRef<string | null>(null)
  const tmpVecRef = useRef(new THREE.Vector3())

  const bbDef = componentRegistry.get('breadboard')
  const bbPins = useMemo(() => bbDef?.pins ?? [], [bbDef])

  const ringGeom = useMemo(() => {
    const g = new THREE.RingGeometry(0.068, 0.108, 18)
    g.rotateX(-Math.PI / 2)
    return g
  }, [])

  useEffect(() => () => ringGeom.dispose(), [ringGeom])

  useEffect(() => {
    hitPlaneRef.current?.layers.set(PIN_RAYCAST_LAYER)
    instancedRef.current?.layers.set(PIN_RAYCAST_LAYER)
  }, [interactive])

  const buildPinItemFromHit = useCallback(
    (hit: NonNullable<ReturnType<typeof snapLocalToBreadboardHole>>): PinNodeItem => {
      const worldVec = new THREE.Vector3(hit.localPos.x, BREADBOARD_LAYOUT.topY + 0.03, hit.localPos.z)
      if (groupRef.current) {
        groupRef.current.localToWorld(worldVec)
      } else {
        worldVec.add(
          new THREE.Vector3(
            breadboard.transform.position.x,
            breadboard.transform.position.y,
            breadboard.transform.position.z,
          ),
        )
      }
      const shortText = formatBreadboardHoleLabel(hit.row, hit.col)
      const direction = hit.row.endsWith('pos')
        ? 'power'
        : hit.row.endsWith('neg')
          ? 'ground'
          : 'bidirectional'
      return {
        key: `${breadboard.id}:${hit.pinId}`,
        componentId: breadboard.id,
        pinId: hit.pinId,
        shortText,
        label: `Breadboard (${breadboard.id}) · ${shortText}`,
        direction,
        isSummonedPart: false,
        isEsp32: false,
        isBreadboard: true,
        worldPos: [worldVec.x, worldVec.y, worldVec.z],
        badgeOffset: [0, 0.42, 0],
      }
    },
    [breadboard.id, breadboard.transform.position.x, breadboard.transform.position.y, breadboard.transform.position.z],
  )

  const snapEventToHole = useCallback(
    (e: ThreeEvent<PointerEvent>, maxDist: number) => {
      if (!groupRef.current) return null
      const local = groupRef.current.worldToLocal(tmpVecRef.current.copy(e.point))
      return snapLocalToBreadboardHole(local.x, local.z, maxDist)
    },
    [],
  )

  const wiredHoleSet = useMemo(() => {
    const s = new Set<string>()
    for (const w of wires) {
      if (w.fromComponentId === breadboard.id) s.add(w.fromPinId)
      if (w.toComponentId === breadboard.id) s.add(w.toPinId)
    }
    return s
  }, [wires, breadboard.id])

  const hoveredHoleId =
    hoveredItem?.componentId === breadboard.id
      ? hoveredItem.pinId
      : hoveredContactHoleId

  const pendingHoleId =
    pendingPin?.componentId === breadboard.id ? pendingPin.pinId : null

  const hoveredConnectedSet = useMemo(
    () => (hoveredHoleId ? new Set(getBreadboardConnectedHoleIds(hoveredHoleId)) : null),
    [hoveredHoleId],
  )

  const pendingConnectedSet = useMemo(
    () => (pendingHoleId ? new Set(getBreadboardConnectedHoleIds(pendingHoleId)) : null),
    [pendingHoleId],
  )

  // Update the single 310-socket InstancedMesh whenever hover, pending, wires, or live power state changes
  useEffect(() => {
    const mesh = instancedRef.current
    if (!mesh) return

    const dummy = new THREE.Object3D()
    const color = new THREE.Color()
    const y = BREADBOARD_LAYOUT.topY + 0.014

    for (let i = 0; i < bbPins.length; i++) {
      const pin = bbPins[i]
      const isPendingHole = pendingHoleId === pin.id
      const isHoveredHole = hoveredHoleId === pin.id && hoveredItem?.componentId === breadboard.id
      const inPendingStrip = Boolean(pendingConnectedSet?.has(pin.id))
      const inHoveredStrip = Boolean(hoveredConnectedSet?.has(pin.id))
      const netKey = getBreadboardHoleNetKey(breadboard.id, pin.id)
      const liveState = netKey && breadboardNetStates ? breadboardNetStates[netKey] : undefined
      const isWired = wiredHoleSet.has(pin.id)

      let scale: number
      if (isPendingHole || isHoveredHole) {
        // Active hovered/pending hole uses BreadboardHoleMarker bead+halo right above it
        scale = 0
      } else if (inPendingStrip) {
        scale = 1.08
        color.set('#ff6a13')
      } else if (inHoveredStrip) {
        scale = 1.04
        if (pin.id.includes('pos')) color.set('#ef4444')
        else if (pin.id.includes('neg')) color.set('#2563eb')
        else color.set('#10b981')
      } else if (liveState) {
        const ps = powerStateColor(liveState)
        scale = ps.scale
        color.set(ps.hex)
      } else if (isWired) {
        scale = 0.84
        color.set('#475569')
      } else {
        scale = 0
        color.set('#ffffff')
      }

      dummy.position.set(pin.position.x, y, pin.position.z)
      dummy.scale.setScalar(scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, color)
    }

    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [
    bbPins,
    breadboard.id,
    hoveredHoleId,
    hoveredItem?.componentId,
    pendingHoleId,
    hoveredConnectedSet,
    pendingConnectedSet,
    breadboardNetStates,
    wiredHoleSet,
  ])

  const hoveredPinSpec = useMemo(
    () =>
      hoveredItem?.componentId === breadboard.id
        ? bbPins.find((p) => p.id === hoveredItem.pinId) ?? null
        : null,
    [hoveredItem, breadboard.id, bbPins],
  )

  const pendingPinSpec = useMemo(
    () =>
      pendingHoleId ? bbPins.find((p) => p.id === pendingHoleId) ?? null : null,
    [pendingHoleId, bbPins],
  )

  return (
    <group
      ref={groupRef}
      position={[breadboard.transform.position.x, breadboard.transform.position.y, breadboard.transform.position.z]}
      rotation={[breadboard.transform.rotation.x, breadboard.transform.rotation.y, breadboard.transform.rotation.z]}
      scale={[breadboard.transform.scale.x, breadboard.transform.scale.y, breadboard.transform.scale.z]}
    >
      {/* Single instancedMesh ring overlay for connected strips & energized power/GND rails */}
      <instancedMesh
        ref={instancedRef}
        args={[ringGeom, undefined, bbPins.length]}
        frustumCulled={false}
        raycast={() => null}
        renderOrder={11}
      >
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={0.9}
          side={THREE.DoubleSide}
          depthTest={false}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>

      {/* O(1) invisible hit plane covering all 310 breadboard holes in Wire Mode */}
      {interactive && (
        <mesh
          ref={hitPlaneRef}
          userData={{ isPinTarget: true }}
          position={[0, BREADBOARD_LAYOUT.topY + 0.016, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerMove={(e) => {
            const hit = snapEventToHole(e, 0.2)
            if (!hit) {
              if (localHoverKeyRef.current) {
                const prevKey = localHoverKeyRef.current
                localHoverKeyRef.current = null
                onHoverEnd(prevKey)
                document.body.style.cursor = 'auto'
              }
              return
            }
            e.stopPropagation()
            const nextKey = `${breadboard.id}:${hit.pinId}`
            if (localHoverKeyRef.current !== nextKey) {
              localHoverKeyRef.current = nextKey
              onHover(buildPinItemFromHit(hit))
            }
            document.body.style.cursor = 'crosshair'
          }}
          onPointerOut={() => {
            if (localHoverKeyRef.current) {
              const prevKey = localHoverKeyRef.current
              localHoverKeyRef.current = null
              onHoverEnd(prevKey)
              document.body.style.cursor = 'auto'
            }
          }}
          onPointerDown={(e) => {
            const hit = snapEventToHole(e, 0.22)
            if (!hit) return
            e.stopPropagation()
            const item = buildPinItemFromHit(hit)
            localHoverKeyRef.current = item.key
            onHover(item)
            onPinDown(item)
          }}
          onPointerUp={(e) => {
            const hit = snapEventToHole(e, 0.22)
            if (!hit) return
            e.stopPropagation()
            onPinUp(buildPinItemFromHit(hit))
          }}
        >
          <planeGeometry args={[BREADBOARD_LAYOUT.width, BREADBOARD_LAYOUT.depth]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {/* Pending breadboard hole glowing bead & tag */}
      {interactive && pendingPinSpec && (
        <BreadboardHoleMarker
          localPos={[pendingPinSpec.position.x, BREADBOARD_LAYOUT.topY + 0.04, pendingPinSpec.position.z]}
          label={pendingPinSpec.label}
          isPending
          direction={pendingPinSpec.direction}
        />
      )}

      {/* Hovered breadboard hole glowing bead & tag */}
      {interactive && hoveredPinSpec && hoveredPinSpec.id !== pendingHoleId && (
        <BreadboardHoleMarker
          localPos={[hoveredPinSpec.position.x, BREADBOARD_LAYOUT.topY + 0.04, hoveredPinSpec.position.z]}
          label={hoveredPinSpec.label}
          isPending={false}
          direction={hoveredPinSpec.direction}
        />
      )}
    </group>
  )
}

function PinBead({
  item,
  isPending,
  hasPending,
  onHover,
  onHoverEnd,
  onPinDown,
  onPinUp,
}: {
  item: PinNodeItem
  isPending: boolean
  hasPending: boolean
  onHover: (item: PinNodeItem) => void
  onHoverEnd: (key: string) => void
  onPinDown: (item: PinNodeItem) => void
  onPinUp: (item: PinNodeItem) => void
}) {
  const [hovered, setHovered] = useState(false)
  const hitRef = useRef<THREE.Mesh | null>(null)
  const pillHitRef = useRef<THREE.Mesh | null>(null)
  const coreRef = useRef<THREE.Mesh | null>(null)
  const collarRef = useRef<THREE.Mesh | null>(null)
  const ringRef = useRef<THREE.Mesh | null>(null)

  const isTargetCandidate = hasPending && !isPending

  useEffect(() => {
    hitRef.current?.layers.set(PIN_RAYCAST_LAYER)
    pillHitRef.current?.layers.set(PIN_RAYCAST_LAYER)
    coreRef.current?.layers.set(PIN_RAYCAST_LAYER)
    collarRef.current?.layers.set(PIN_RAYCAST_LAYER)
    ringRef.current?.layers.set(PIN_RAYCAST_LAYER)
  }, [isPending, hovered, isTargetCandidate, item.pillWorldPos])

  useFrame(({ clock }) => {
    if (!ringRef.current) return
    if (isPending) {
      const s = 1 + Math.sin(clock.elapsedTime * 7.5) * 0.2
      ringRef.current.scale.set(s, s, 1)
    } else if (hovered) {
      ringRef.current.scale.set(1.12, 1.12, 1)
    } else if (isTargetCandidate && item.isSummonedPart) {
      const s = 0.92 + Math.sin(clock.elapsedTime * 4.5) * 0.08
      ringRef.current.scale.set(s, s, 1)
    } else {
      ringRef.current.scale.set(1, 1, 1)
    }
  })

  const visualRadius = isPending
    ? 0.135
    : hovered
      ? 0.125
      : item.isSummonedPart
        ? isTargetCandidate
          ? 0.115
          : 0.102
        : isTargetCandidate
          ? 0.095
          : 0.078

  const hitRadius = item.isSummonedPart ? 0.22 : item.isEsp32 ? 0.145 : 0.13
  const color = pinTint(item.direction, isPending, hovered, isTargetCandidate)

  const handleOver = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    setHovered(true)
    onHover(item)
    document.body.style.cursor = 'crosshair'
  }

  const handleOut = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    setHovered(false)
    onHoverEnd(item.key)
    document.body.style.cursor = 'auto'
  }

  const handleDown = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    onPinDown(item)
  }

  const handleUp = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    onPinUp(item)
  }

  const showHaloRing = isPending || hovered || (isTargetCandidate && item.isSummonedPart)

  return (
    <group>
      <group position={item.worldPos}>
        {/* Generous invisible hit-sphere on Layer 2 for effortless clicking */}
        <mesh
          ref={hitRef}
          userData={{ isPinTarget: true }}
          onPointerOver={handleOver}
          onPointerOut={handleOut}
          onPointerDown={handleDown}
          onPointerUp={handleUp}
        >
          <sphereGeometry args={[hitRadius, 12, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* High-contrast white outer collar so pin bead stands out on dark PCB & light breadboard */}
        <mesh ref={collarRef} renderOrder={11}>
          <sphereGeometry args={[visualRadius * 1.24, 14, 12]} />
          <meshBasicMaterial
            color="#ffffff"
            transparent
            opacity={isPending || hovered ? 0.96 : item.isSummonedPart ? 0.88 : 0.65}
            depthTest={!item.isSummonedPart && !isPending && !hovered}
            depthWrite={false}
          />
        </mesh>

        {/* Colored inner pin core */}
        <mesh ref={coreRef} renderOrder={12}>
          <sphereGeometry args={[visualRadius, 14, 12]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={isPending || hovered ? 1 : item.isSummonedPart ? 0.96 : 0.88}
            depthTest={!item.isSummonedPart && !isPending && !hovered}
            depthWrite={false}
          />
        </mesh>

        {/* Animated halo ring on active/hovered/candidate pins */}
        {showHaloRing && (
          <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} renderOrder={13}>
            <ringGeometry args={[0.145, 0.23, 28]} />
            <meshBasicMaterial
              color={isPending ? '#ff6a13' : hovered ? '#ffb020' : '#10b981'}
              transparent
              opacity={isPending || hovered ? 0.95 : 0.72}
              side={THREE.DoubleSide}
              depthTest={false}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Clickable mini pin badge (+, −, A, B, VCC, GND, SIG) on summoned components */}
        {item.miniBadge && !hovered && !isPending && (
          <PartMiniPinBadge
            text={item.miniBadge}
            direction={item.direction}
            offset={item.badgeOffset}
            highlighted={isTargetCandidate}
            onPointerOver={handleOver}
            onPointerOut={handleOut}
            onPointerDown={handleDown}
            onPointerUp={handleUp}
          />
        )}

        {/* Large crisp pin name callout while hovered or pending */}
        {(isPending || hovered) && (
          <PinFloatingTag
            text={isPending ? `● ${item.shortText}` : item.shortText}
            accent={isPending ? '#ff6a13' : '#10b981'}
          />
        )}
      </group>

      {/* Secondary clickable hit target directly over ESP32 external staggered pin-number pill */}
      {item.pillWorldPos && (
        <mesh
          ref={pillHitRef}
          userData={{ isPinTarget: true }}
          position={item.pillWorldPos}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerOver={handleOver}
          onPointerOut={handleOut}
          onPointerDown={handleDown}
          onPointerUp={handleUp}
        >
          <planeGeometry args={[0.42, 0.34]} />
          <meshBasicMaterial
            color={isPending ? '#ff6a13' : '#10b981'}
            transparent
            opacity={isPending || hovered ? 0.28 : 0}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  )
}

export function SandboxPinOverlay({
  components,
  wires = [],
  breadboardNetStates,
  onHoverPinLabel,
}: {
  components: ComponentInstance[]
  wires?: SceneWireSpec[]
  breadboardNetStates?: Record<string, BreadboardNetPowerState>
  onHoverPinLabel?: (label: string | null) => void
}) {
  const { camera, raycaster, gl } = useThree()
  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const labToolMode = useSandboxStore((s) => s.labToolMode)
  const wireClickMode = useSandboxStore((s) => s.wireClickMode)
  const pendingPin = useSandboxStore((s) => s.pendingPin)
  const selectedWireColor = useSandboxStore((s) => s.selectedWireColor)
  const clickPinIn3D = useSandboxStore((s) => s.clickPinIn3D)
  const setPinPointerActive = useSandboxStore((s) => s.setPinPointerActive)
  const boardVariant = useSimulatorStore((s) => s.boardVariant)

  const [hoveredItem, setHoveredItem] = useState<PinNodeItem | null>(null)
  const [pointerWorld, setPointerWorld] = useState<[number, number, number] | null>(null)
  const pressedPinRef = useRef<PinNodeItem | null>(null)
  const intersectVecRef = useRef(new THREE.Vector3())

  const showPins = sandboxMode && wireClickMode && labToolMode === 'wire'

  // Enable Layer 2 on camera whenever in Lab (shows live breadboard rail/strip power glow even in Move mode),
  // and enable Layer 2 on raycaster only in Wire Mode so Move Mode drags parts cleanly.
  useEffect(() => {
    if (!sandboxMode) return
    camera.layers.enable(PIN_RAYCAST_LAYER)
    if (showPins) {
      raycaster.layers.enable(PIN_RAYCAST_LAYER)
    } else {
      raycaster.layers.disable(PIN_RAYCAST_LAYER)
      setPinPointerActive(false)
    }
    return () => {
      camera.layers.disable(PIN_RAYCAST_LAYER)
      raycaster.layers.disable(PIN_RAYCAST_LAYER)
      setPinPointerActive(false)
    }
  }, [sandboxMode, showPins, camera, raycaster, setPinPointerActive])

  // Always unlock OrbitControls on window pointerup/cancel so controls never stick
  useEffect(() => {
    if (!showPins) return
    const release = () => {
      pressedPinRef.current = null
      setPinPointerActive(false)
    }
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    return () => {
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
    }
  }, [showPins, setPinPointerActive])

  const breadboards = useMemo(
    () => (sandboxMode ? components.filter((c) => c.definitionId === 'breadboard') : []),
    [sandboxMode, components],
  )

  // Map component pins sitting in breadboard holes so hovering a component leg highlights its connected breadboard strip too!
  const pinToBreadboardHole = useMemo(() => {
    const map = new Map<string, { breadboardId: string; holeId: string }>()
    if (!sandboxMode) return map
    for (const c of getBreadboardPinContacts(components)) {
      map.set(`${c.component.id}:${c.pinId}`, { breadboardId: c.breadboardId, holeId: c.holeId })
    }
    return map
  }, [sandboxMode, components])

  const pinNodes = useMemo<PinNodeItem[]>(() => {
    if (!showPins) return []
    const items: PinNodeItem[] = []
    const euler = new THREE.Euler()
    const localVec = new THREE.Vector3()
    const pillVec = new THREE.Vector3()
    const variantSpec = ESP32_VARIANTS[boardVariant]

    for (const comp of components) {
      if (comp.definitionId === 'breadboard') continue
      const def = componentRegistry.get(comp.definitionId)
      if (!def) continue
      euler.set(comp.transform.rotation.x, comp.transform.rotation.y, comp.transform.rotation.z)
      const scaleVec = new THREE.Vector3(comp.transform.scale.x, comp.transform.scale.y, comp.transform.scale.z)
      const basePos = new THREE.Vector3(comp.transform.position.x, comp.transform.position.y, comp.transform.position.z)

      if (comp.definitionId === 'esp32') {
        for (const p of variantSpec.pins) {
          const lx = ESP32_PIN_LAYOUT.startX + p.row * ESP32_PIN_LAYOUT.pitch
          const lz = p.side === 'left' ? ESP32_PIN_LAYOUT.rowZ : -ESP32_PIN_LAYOUT.rowZ
          const ly = ESP32_PIN_LAYOUT.beadY
          localVec.set(lx, ly, lz).multiply(scaleVec).applyEuler(euler).add(basePos)

          // Match exact staggered external pin-number pill position from LessonEsp32Model
          const isOuter = p.row % 2 === 1
          const pillLocalZ =
            p.side === 'left'
              ? ESP32_PIN_LAYOUT.stripCenterZ + (isOuter ? 0.28 : -0.24)
              : -ESP32_PIN_LAYOUT.stripCenterZ + (isOuter ? -0.28 : 0.24)
          pillVec.set(lx, 0.24, pillLocalZ).multiply(scaleVec).applyEuler(euler).add(basePos)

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
            isSummonedPart: false,
            isEsp32: true,
            worldPos: [localVec.x, localVec.y, localVec.z],
            pillWorldPos: [pillVec.x, pillVec.y, pillVec.z],
            badgeOffset: [0, 0.34, 0],
          })
        }
        continue
      }

      const totalPins = def.pins.length
      def.pins.forEach((pin, idx) => {
        localVec
          .set(pin.position.x, pin.position.y, pin.position.z)
          .multiply(scaleVec)
          .applyEuler(euler)
          .add(new THREE.Vector3(basePos.x, basePos.y + 0.18, basePos.z))

        // Fan mini badges slightly apart on multi-pin components so adjacent labels never overlap
        const spreadX = totalPins > 1 ? ((idx / (totalPins - 1)) - 0.5) * 0.24 : 0
        const staggerY = totalPins >= 3 && idx % 2 === 1 ? 0.52 : 0.36

        items.push({
          key: `${comp.id}:${pin.id}`,
          componentId: comp.id,
          pinId: pin.id,
          shortText: `${def.shortLabel} ${pin.label}`,
          miniBadge: shortPartPinBadge(pin.id, pin.label),
          label: `${def.shortLabel} (${comp.id}) · ${pin.label}`,
          direction: pin.direction,
          isSummonedPart: true,
          isEsp32: false,
          worldPos: [localVec.x, localVec.y, localVec.z],
          badgeOffset: [spreadX, staggerY, 0.14],
        })
      })
    }
    return items
  }, [showPins, components, boardVariant])

  const pendingWorldPos = useMemo<[number, number, number] | null>(() => {
    if (!pendingPin) return null
    const node = pinNodes.find(
      (n) => n.componentId === pendingPin.componentId && n.pinId === pendingPin.pinId,
    )
    if (node) return node.worldPos
    const comp = components.find((c) => c.id === pendingPin.componentId)
    const resolved = comp ? resolveTerminalWorldPosition(comp, pendingPin.pinId) : null
    return resolved ? [resolved.x, resolved.y + 0.03, resolved.z] : null
  }, [pendingPin, pinNodes, components])

  // Read-only viewport projection lookup so automated E2E tests can click ANY real 3D pin OR ANY of the 310 breadboard holes on canvas
  useEffect(() => {
    const win = window as unknown as {
      __getLabPinClientPos?: (componentId: string, pinId: string) => { x: number; y: number } | null
    }
    if (!showPins) {
      delete win.__getLabPinClientPos
      return
    }
    win.__getLabPinClientPos = (componentId: string, pinId: string) => {
      const node = pinNodes.find((n) => n.componentId === componentId && n.pinId === pinId)
      let pos: [number, number, number] | null = node?.worldPos ?? null
      if (!pos) {
        const comp = components.find((c) => c.id === componentId)
        const resolved = comp ? resolveTerminalWorldPosition(comp, pinId) : null
        if (resolved) pos = [resolved.x, resolved.y + 0.016, resolved.z]
      }
      if (!pos) return null
      const rect = gl.domElement.getBoundingClientRect()
      const v = new THREE.Vector3(...pos).project(camera)
      if (v.z < -1 || v.z > 1) return null
      return {
        x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
      }
    }
    return () => {
      delete win.__getLabPinClientPos
    }
  }, [showPins, pinNodes, components, camera, gl])

  // Smoothly track pointer world position on bench plane while connecting a wire — zero blocking geometry!
  useFrame((state) => {
    if (!showPins || !pendingWorldPos) return
    if (hoveredItem) return
    const hit = state.raycaster.ray.intersectPlane(BENCH_PLANE, intersectVecRef.current)
    if (hit) {
      setPointerWorld((prev) => {
        if (
          prev &&
          Math.abs(prev[0] - hit.x) < 0.03 &&
          Math.abs(prev[2] - hit.z) < 0.03
        ) {
          return prev
        }
        return [hit.x, hit.y, hit.z]
      })
    }
  })

  const handleHover = useCallback(
    (node: PinNodeItem) => {
      setHoveredItem(node)
      onHoverPinLabel?.(node.label)
    },
    [onHoverPinLabel],
  )

  const handleHoverEnd = useCallback(
    (key: string) => {
      setHoveredItem((prev) => {
        if (prev?.key !== key) return prev
        onHoverPinLabel?.(null)
        return null
      })
    },
    [onHoverPinLabel],
  )

  const handlePinDown = useCallback(
    (item: PinNodeItem) => {
      setPinPointerActive(true)
      pressedPinRef.current = item
      // Immediate click-to-start OR click-to-finish on pointerdown feels ultra-snappy & never drops clicks!
      clickPinIn3D(item.componentId, item.pinId, item.label, boardVariant)
    },
    [setPinPointerActive, clickPinIn3D, boardVariant],
  )

  const handlePinUp = useCallback(
    (item: PinNodeItem) => {
      const startItem = pressedPinRef.current
      pressedPinRef.current = null
      setPinPointerActive(false)
      // Support press-Pin-1 -> drag -> release-on-Pin-2 seamlessly!
      if (
        startItem &&
        (startItem.componentId !== item.componentId || startItem.pinId !== item.pinId) &&
        useSandboxStore.getState().pendingPin
      ) {
        clickPinIn3D(item.componentId, item.pinId, item.label, boardVariant)
      }
    },
    [setPinPointerActive, clickPinIn3D, boardVariant],
  )

  if (!sandboxMode) return null

  const previewTargetPos = hoveredItem?.worldPos ?? pointerWorld
  const pendingKey = pendingPin ? `${pendingPin.componentId}:${pendingPin.pinId}` : null
  const hoveredContact = hoveredItem ? pinToBreadboardHole.get(hoveredItem.key) ?? null : null

  return (
    <group name="sandbox-pin-hotspots">
      {/* All-310-hole interactive breadboard matrix & live power/GND strip visualization */}
      {breadboards.map((bb) => (
        <BreadboardHoleMatrix
          key={bb.id}
          breadboard={bb}
          interactive={showPins}
          wires={wires}
          breadboardNetStates={breadboardNetStates}
          hoveredItem={showPins ? hoveredItem : null}
          pendingPin={showPins ? pendingPin : null}
          hoveredContactHoleId={
            showPins && hoveredContact?.breadboardId === bb.id ? hoveredContact.holeId : null
          }
          onHover={handleHover}
          onHoverEnd={handleHoverEnd}
          onPinDown={handlePinDown}
          onPinUp={handlePinUp}
        />
      ))}

      {showPins && pendingWorldPos && previewTargetPos && (
        <LiveWirePreview
          fromPos={pendingWorldPos}
          toPos={previewTargetPos}
          color={selectedWireColor}
          snapped={Boolean(hoveredItem && hoveredItem.key !== pendingKey)}
        />
      )}

      {showPins &&
        pinNodes.map((item) => {
          const isPending =
            pendingPin?.componentId === item.componentId && pendingPin?.pinId === item.pinId
          return (
            <PinBead
              key={item.key}
              item={item}
              isPending={isPending}
              hasPending={Boolean(pendingPin)}
              onHover={handleHover}
              onHoverEnd={handleHoverEnd}
              onPinDown={handlePinDown}
              onPinUp={handlePinUp}
            />
          )
        })}
    </group>
  )
}

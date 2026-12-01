/**
 * SandboxPinOverlay — Interactive 3D Click/Drag-to-Wire Pin Hotspots, Part Pin Badges & Live Preview Wire
 * - Renders on dedicated Layer 2 (PIN_RAYCAST_LAYER) so InkOutlinePostProcess Pass 1 never smudges pins,
 *   while camera & raycaster enable Layer 2 in Wire Mode so every pin leg & badge is 100% clickable!
 * - Supports BOTH Click Pin 1 -> Click Pin 2 AND Press Pin 1 -> Drag -> Release on Pin 2.
 * - Includes clickable pin badges (+, −, A, B, VCC, GND, SIG) AND clickable ESP32 external pin pills (18, GND, 3V3…).
 * - Tracks live rubber-band preview wire via raycaster.ray.intersectPlane (zero blocking invisible meshes!).
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { componentRegistry } from '../../engine/componentRegistry.ts'
import { ESP32_PIN_LAYOUT, ESP32_VARIANTS } from '../../engine/esp32Pinout.ts'
import type { ComponentInstance } from '../../engine/types.ts'
import { useSandboxStore } from '../../store/useSandboxStore.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'

export const PIN_RAYCAST_LAYER = 2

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

const BENCH_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.52)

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

function PinFloatingTag({ text, accent }: { text: string; accent: string }) {
  const spriteRef = useRef<THREE.Sprite | null>(null)
  const tex = useMemo(() => makePillTagTexture(text, '#141a2c', accent, '#ffffff'), [text, accent])

  useEffect(() => {
    spriteRef.current?.layers.set(PIN_RAYCAST_LAYER)
    return () => tex.dispose()
  }, [tex])

  return (
    <sprite ref={spriteRef} position={[0, 0.56, 0]} scale={[1.38, 0.46, 1]} renderOrder={16}>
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

function PinBead({
  item,
  isPending,
  hasPending,
  onHover,
  onPinDown,
  onPinUp,
}: {
  item: PinNodeItem
  isPending: boolean
  hasPending: boolean
  onHover: (item: PinNodeItem | null) => void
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
    onHover(null)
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
  onHoverPinLabel,
}: {
  components: ComponentInstance[]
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

  // Enable Layer 2 on camera & raycaster so interactive pins raycast 100% reliably
  // without being outlined by InkOutlinePostProcess Pass 1 (which renders Layer 0 only)
  useEffect(() => {
    if (!showPins) return
    camera.layers.enable(PIN_RAYCAST_LAYER)
    raycaster.layers.enable(PIN_RAYCAST_LAYER)
    return () => {
      camera.layers.disable(PIN_RAYCAST_LAYER)
      raycaster.layers.disable(PIN_RAYCAST_LAYER)
      setPinPointerActive(false)
    }
  }, [showPins, camera, raycaster, setPinPointerActive])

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

  const pinNodes = useMemo<PinNodeItem[]>(() => {
    if (!showPins) return []
    const items: PinNodeItem[] = []
    const euler = new THREE.Euler()
    const localVec = new THREE.Vector3()
    const pillVec = new THREE.Vector3()
    const variantSpec = ESP32_VARIANTS[boardVariant]

    for (const comp of components) {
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

      const isSummonedPart = comp.definitionId !== 'breadboard'
      const totalPins = def.pins.length
      def.pins.forEach((pin, idx) => {
        if (comp.definitionId === 'breadboard' && !FEATURED_BB_PINS.has(pin.id)) return
        localVec
          .set(pin.position.x, pin.position.y, pin.position.z)
          .multiply(scaleVec)
          .applyEuler(euler)
          .add(new THREE.Vector3(basePos.x, basePos.y + (isSummonedPart ? 0.18 : 0.08), basePos.z))

        // Fan mini badges slightly apart on multi-pin components so adjacent labels never overlap
        const spreadX = totalPins > 1 ? ((idx / (totalPins - 1)) - 0.5) * 0.24 : 0
        const staggerY = totalPins >= 3 && idx % 2 === 1 ? 0.52 : 0.36

        items.push({
          key: `${comp.id}:${pin.id}`,
          componentId: comp.id,
          pinId: pin.id,
          shortText: `${def.shortLabel} ${pin.label}`,
          miniBadge: isSummonedPart ? shortPartPinBadge(pin.id, pin.label) : undefined,
          label: `${def.shortLabel} (${comp.id}) · ${pin.label}`,
          direction: pin.direction,
          isSummonedPart,
          isEsp32: false,
          worldPos: [localVec.x, localVec.y, localVec.z],
          badgeOffset: [spreadX, staggerY, 0.14],
        })
      })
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

  // Read-only viewport projection lookup so automated E2E tests can click real 3D pin positions on canvas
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
      if (!node) return null
      const rect = gl.domElement.getBoundingClientRect()
      const v = new THREE.Vector3(...node.worldPos).project(camera)
      if (v.z < -1 || v.z > 1) return null
      return {
        x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
      }
    }
    return () => {
      delete win.__getLabPinClientPos
    }
  }, [showPins, pinNodes, camera, gl])

  // Smoothly track pointer world position on bench plane while connecting a wire — zero blocking geometry!
  useFrame((state) => {
    if (!showPins || !pendingNode) return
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

  if (!showPins) return null

  const previewTargetPos = hoveredItem?.worldPos ?? pointerWorld

  const handlePinDown = (item: PinNodeItem) => {
    setPinPointerActive(true)
    pressedPinRef.current = item
    // Immediate click-to-start OR click-to-finish on pointerdown feels ultra-snappy & never drops clicks!
    clickPinIn3D(item.componentId, item.pinId, item.label, boardVariant)
  }

  const handlePinUp = (item: PinNodeItem) => {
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
  }

  return (
    <group name="sandbox-pin-hotspots">
      {pendingNode && previewTargetPos && (
        <LiveWirePreview
          fromPos={pendingNode.worldPos}
          toPos={previewTargetPos}
          color={selectedWireColor}
          snapped={Boolean(hoveredItem && hoveredItem.key !== pendingNode.key)}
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
            hasPending={Boolean(pendingPin)}
            onHover={(node) => {
              setHoveredItem(node)
              onHoverPinLabel?.(node?.label ?? null)
            }}
            onPinDown={handlePinDown}
            onPinUp={handlePinUp}
          />
        )
      })}
    </group>
  )
}

/**
 * Scene3D — Composes the active lesson's declarative 3D scene:
 * - Diffuse light and toggleable faint drafting floor grid behind inked components
 * - Reusable 3D components with raycast hover/click selection & focus
 * - 3D CatmullRom jumper wires
 * - Animated wireless packet arcs (Wi-Fi, Bluetooth, ESP-NOW)
 * - Zero-portal 3D-to-2D projection driving peripheral callout cards + dashed SVG leader lines
 */

import { type MutableRefObject, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { resolveSceneWires } from '../../engine/circuitGraph.ts'
import { getLessonScene } from '../../engine/lessonScenes.ts'
import { evaluateSandboxCircuit } from '../../engine/sandboxRuntime.ts'
import { evaluateParsedSketch } from '../../engine/sandboxSketchEngine.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { useSandboxStore } from '../../store/useSandboxStore.ts'
import { Component3D } from './ComponentModels.tsx'
import { DraftingFloor, StudioEnvironment } from './DraftingFloor.tsx'
import { InkOutlinePostProcess } from './InkOutlinePostProcess.tsx'
import { SandboxPinOverlay } from './SandboxPinOverlay.tsx'
import { WireRenderer } from './WireRenderer.tsx'

export interface CalloutOverlayHandles {
  cards: Map<string, HTMLButtonElement>
  paths: Map<string, SVGPathElement>
  hotspots: Map<string, SVGGElement>
}

interface SlotLayout {
  x: number
  y: number
  side: 'left' | 'right' | 'top' | 'bottom'
  atRatio: number
}

function getPeripheralSlot(index: number, total: number, w: number, h: number): SlotLayout {
  const padL = Math.max(58, w * 0.056)
  const cardW = 226
  const rightX = Math.max(padL + cardW + 24, w - cardW - 26)
  const midX = Math.max(padL + cardW + 28, Math.min(rightX - cardW - 24, w * 0.335))
  const topY = Math.max(126, h * 0.165)
  const botLeftY = Math.min(h - 196, Math.max(topY + 260, h * 0.695))
  const botRightY = Math.min(h - 244, Math.max(topY + 230, h * 0.625))

  if (total === 2) {
    const two: SlotLayout[] = [
      { x: padL, y: topY + 10, side: 'right', atRatio: 0.48 },
      { x: rightX, y: topY + 10, side: 'bottom', atRatio: 0.34 },
    ]
    return two[index % 2]
  }
  if (total === 3) {
    const three: SlotLayout[] = [
      { x: padL, y: topY + 10, side: 'right', atRatio: 0.48 },
      { x: rightX, y: topY + 8, side: 'bottom', atRatio: 0.32 },
      { x: padL, y: botLeftY, side: 'top', atRatio: 0.45 },
    ]
    return three[index % 3]
  }
  if (total === 4) {
    const four: SlotLayout[] = [
      { x: padL, y: topY + 10, side: 'right', atRatio: 0.48 },
      { x: midX, y: topY - 4, side: 'bottom', atRatio: 0.28 },
      { x: rightX, y: topY + 10, side: 'bottom', atRatio: 0.32 },
      { x: padL, y: botLeftY, side: 'top', atRatio: 0.46 },
    ]
    return four[index % 4]
  }

  const five: SlotLayout[] = [
    { x: padL, y: topY + 12, side: 'right', atRatio: 0.48 },
    { x: midX, y: topY - 4, side: 'bottom', atRatio: 0.28 },
    { x: rightX, y: topY + 10, side: 'bottom', atRatio: 0.32 },
    { x: padL, y: botLeftY, side: 'top', atRatio: 0.46 },
    { x: Math.max(midX + 120, rightX - 40), y: botRightY, side: 'top', atRatio: 0.26 },
  ]
  return five[index % five.length]
}

function WirelessArc({
  from,
  to,
  color,
  active,
  running,
}: {
  from: [number, number, number]
  to: [number, number, number]
  color: string
  active: boolean
  running: boolean
}) {
  const packetRef = useRef<THREE.Mesh | null>(null)
  const arcRef = useRef<THREE.LineSegments | null>(null)

  const { curve, lineGeom } = useMemo(() => {
    const p0 = new THREE.Vector3(...from)
    const p1 = new THREE.Vector3(...to)
    const mid = p0.clone().lerp(p1, 0.5)
    mid.y += 2.6
    const c = new THREE.CatmullRomCurve3([p0, mid, p1])
    const pts = c.getPoints(32)
    const g = new THREE.BufferGeometry().setFromPoints(pts)
    return { curve: c, lineGeom: g }
  }, [from, to])

  useEffect(() => () => lineGeom.dispose(), [lineGeom])

  useEffect(() => {
    arcRef.current?.layers.set(1)
    packetRef.current?.layers.set(1)
  }, [running, active])

  useFrame(({ clock }) => {
    if (!packetRef.current || !running || !active) return
    const t = (clock.elapsedTime * 0.75) % 1
    const pt = curve.getPoint(t)
    packetRef.current.position.copy(pt)
  })

  if (!running) return null

  return (
    <group>
      <lineSegments ref={arcRef} geometry={lineGeom}>
        <lineBasicMaterial color={color} transparent opacity={0.55} />
      </lineSegments>
      {active && (
        <mesh ref={packetRef}>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} />
        </mesh>
      )}
    </group>
  )
}

export function Scene3D({
  calloutHandlesRef,
  onHoverPinLabel,
}: {
  calloutHandlesRef?: MutableRefObject<CalloutOverlayHandles>
  onHoverPinLabel?: (label: string | null) => void
}) {
  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const snapshot = useSimulatorStore((s) => s.snapshot)
  const running = useSimulatorStore((s) => s.running)
  const elapsed = useSimulatorStore((s) => s.elapsed)
  const showLabels = useSimulatorStore((s) => s.showLabels)
  const showGrid = useSimulatorStore((s) => s.showGrid)
  const selectedId = useSimulatorStore((s) => s.selectedComponentId)
  const hoveredId = useSimulatorStore((s) => s.hoveredComponentId)
  const setSelected = useSimulatorStore((s) => s.setSelectedComponent)
  const setHovered = useSimulatorStore((s) => s.setHoveredComponent)
  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const labToolMode = useSandboxStore((s) => s.labToolMode)
  const draggingComponentId = useSandboxStore((s) => s.draggingComponentId)
  const beginDragComponent = useSandboxStore((s) => s.beginDragComponent)
  const setComponentPosition = useSandboxStore((s) => s.setComponentPosition)
  const endDragComponent = useSandboxStore((s) => s.endDragComponent)
  const removeWire = useSandboxStore((s) => s.removeWire)
  const cancelPendingPin = useSandboxStore((s) => s.cancelPendingPin)
  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const sandboxComponents = useSandboxStore((s) => s.components)
  const sandboxWires = useSandboxStore((s) => s.wires)
  const sandboxCheck = useSandboxStore((s) => s.electricalCheck)
  const gpioModes = useSandboxStore((s) => s.gpioModes)
  const gpioPwm = useSandboxStore((s) => s.gpioPwm)
  const useCustomSketch = useSandboxStore((s) => s.useCustomSketch)
  const parsedCustomSketch = useSandboxStore((s) => s.parsedCustomSketch)

  const dragOffsetRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 })

  useEffect(() => {
    if (!draggingComponentId) return
    const stopDrag = () => {
      endDragComponent()
      document.body.style.cursor = 'auto'
    }
    window.addEventListener('pointerup', stopDrag)
    window.addEventListener('pointercancel', stopDrag)
    return () => {
      window.removeEventListener('pointerup', stopDrag)
      window.removeEventListener('pointercancel', stopDrag)
    }
  }, [draggingComponentId, endDragComponent])

  const scene = useMemo(() => getLessonScene(activeLessonId), [activeLessonId])
  const activeComponents = sandboxMode ? sandboxComponents : scene.components
  const activeWires = sandboxMode ? sandboxWires : scene.wires

  const sandboxEval = useMemo(() => {
    if (!sandboxMode) return null
    const customPinDrives =
      useCustomSketch && parsedCustomSketch?.ok
        ? evaluateParsedSketch(parsedCustomSketch, elapsed).pins
        : null
    return evaluateSandboxCircuit(
      sandboxComponents,
      sandboxWires,
      gpioModes,
      gpioPwm,
      elapsed,
      sandboxCheck.safeToPower,
      running,
      customPinDrives,
    )
  }, [
    sandboxMode,
    sandboxComponents,
    sandboxWires,
    gpioModes,
    gpioPwm,
    elapsed,
    sandboxCheck.safeToPower,
    running,
    useCustomSketch,
    parsedCustomSketch,
  ])

  const effectiveSnapshot = useMemo(() => {
    if (!sandboxMode) return snapshot
    if (!sandboxCheck.safeToPower || !sandboxEval) {
      return {
        ...snapshot,
        running: false,
        active: false,
        onboardLed: false,
        leds: [false, false] as [boolean, boolean],
      }
    }
    return {
      ...snapshot,
      running,
      active: sandboxEval.anyActive,
      onboardLed: sandboxEval.onboardLed,
      angle: sandboxEval.activeAngle,
      frequency: sandboxEval.activeFrequency,
      status: sandboxEval.statusSummary,
    }
  }, [sandboxMode, sandboxCheck.safeToPower, sandboxEval, snapshot, running])

  const { resolved: wires } = useMemo(
    () => resolveSceneWires(activeComponents, activeWires),
    [activeComponents, activeWires],
  )

  const projVecRef = useRef(new THREE.Vector3())

  // Project 3D part anchors to 2D stage pixels and draw crisp dashed SVG leader lines
  // from peripheral callout cards directly to each 3D part anchor.
  useFrame(({ camera, size }) => {
    const handles = calloutHandlesRef?.current
    if (!handles || !showLabels || sandboxMode) return
    const v = projVecRef.current
    const total = scene.callouts.length

    scene.callouts.forEach((c, idx) => {
      const card = handles.cards.get(c.id)
      const pathEl = handles.paths.get(c.id)
      const hotspotEl = handles.hotspots.get(c.id)
      if (!card) return

      // Measure unscaled artboard coordinate space (immune to CSS transform scale on .artboard)
      const stageEl = card.offsetParent as HTMLElement | null
      const stageW = stageEl?.clientWidth || size.width
      const stageH = stageEl?.clientHeight || size.height

      v.set(c.position.x, c.position.y + 0.35, c.position.z).project(camera)
      const visible = v.z >= -1 && v.z <= 1
      const ax = (v.x * 0.5 + 0.5) * stageW
      const ay = (-v.y * 0.5 + 0.5) * stageH

      const slot = getPeripheralSlot(idx, total, stageW, stageH)
      const cardW = card.offsetWidth || 226
      const cardH = card.offsetHeight || 82
      const cx = Math.max(50, Math.min(stageW - cardW - 20, slot.x))
      const cy = Math.max(118, Math.min(stageH - cardH - 60, slot.y))

      card.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`
      card.dataset.side = slot.side
      card.style.setProperty('--at', `${Math.round((slot.side === 'left' || slot.side === 'right' ? cardH : cardW) * slot.atRatio)}px`)
      card.style.opacity = visible ? '1' : '0'

      if (pathEl && hotspotEl) {
        if (!visible) {
          pathEl.setAttribute('d', '')
          hotspotEl.setAttribute('opacity', '0')
          return
        }
        let sx = cx + cardW * slot.atRatio
        let sy = cy + cardH
        let mx = sx
        let my = sy + 24

        if (slot.side === 'top') {
          sx = cx + cardW * slot.atRatio
          sy = cy
          mx = sx
          my = sy - 26
        } else if (slot.side === 'right') {
          sx = cx + cardW
          sy = cy + cardH * slot.atRatio
          mx = sx + 26
          my = sy
        } else if (slot.side === 'left') {
          sx = cx
          sy = cy + cardH * slot.atRatio
          mx = sx - 26
          my = sy
        }

        pathEl.setAttribute(
          'd',
          `M${sx.toFixed(1)} ${sy.toFixed(1)} L${mx.toFixed(1)} ${my.toFixed(1)} L${ax.toFixed(1)} ${ay.toFixed(1)}`,
        )
        hotspotEl.setAttribute('transform', `translate(${ax.toFixed(1)} ${ay.toFixed(1)})`)
        hotspotEl.setAttribute('opacity', '1')
      }
    })
  })

  const lightLevel = snapshot.kind === 'light' ? Math.max(0.28, snapshot.input / 100) : 1
  const dragPlaneY = draggingComponentId
    ? (activeComponents.find((c) => c.id === draggingComponentId)?.transform.position.y ?? 0)
    : 0

  return (
    <group
      onPointerMissed={() => {
        setSelected(null)
        if (sandboxMode) cancelPendingPin()
      }}
    >
      {/* Invisible horizontal drag catch plane while dragging a component in Lab Move Mode */}
      {sandboxMode && draggingComponentId && (
        <mesh
          position={[0, dragPlaneY, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerMove={(e) => {
            e.stopPropagation()
            setComponentPosition(
              draggingComponentId,
              e.point.x - dragOffsetRef.current.x,
              e.point.z - dragOffsetRef.current.z,
            )
          }}
          onPointerUp={(e) => {
            e.stopPropagation()
            endDragComponent()
            document.body.style.cursor = 'grab'
          }}
        >
          <planeGeometry args={[48, 48]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      <StudioEnvironment />
      <InkOutlinePostProcess lineColor="#141a2c" thickness={sandboxMode ? 0.96 : 1.24} opacity={1.0} />

      {/* Warm studio lighting matching learn-esp32.vercel.app setupLights() */}
      <hemisphereLight args={['#fffaf3', '#c2ae90', 0.54 * lightLevel + 0.14]} />
      <directionalLight
        position={[-5.5, 10.0, 6.2]}
        intensity={1.22 * lightLevel + 0.18}
        color="#fff6ea"
      />
      <directionalLight
        position={[8.0, 20.8, -6.8]}
        intensity={0.04}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={2}
        shadow-camera-far={54}
        shadow-bias={-0.0004}
        shadow-radius={6}
      />

      <DraftingFloor showGrid={showGrid} />

      {activeComponents.map((comp) => {
        const isMoveMode = sandboxMode && labToolMode === 'move'
        const isBeingDragged = draggingComponentId === comp.id
        return (
          <group
            key={comp.id}
            position={[
              comp.transform.position.x,
              comp.transform.position.y + (isBeingDragged ? 0.14 : 0),
              comp.transform.position.z,
            ]}
            rotation={[comp.transform.rotation.x, comp.transform.rotation.y, comp.transform.rotation.z]}
            scale={[comp.transform.scale.x, comp.transform.scale.y, comp.transform.scale.z]}
            onPointerDown={(e) => {
              if (!isMoveMode) return
              e.stopPropagation()
              setSelected(comp.id)
              dragOffsetRef.current = {
                x: e.point.x - comp.transform.position.x,
                z: e.point.z - comp.transform.position.z,
              }
              beginDragComponent(comp.id)
              document.body.style.cursor = 'grabbing'
            }}
            onClick={(e) => {
              // In Lab Wire Mode, let pin targets behind/inside component silhouettes receive clicks cleanly
              if (sandboxMode && labToolMode === 'wire') {
                if (e.intersections.some((hit) => hit.object.userData?.isPinTarget)) return
              }
              e.stopPropagation()
              setSelected(comp.id)
            }}
            onPointerOver={(e) => {
              if (sandboxMode && labToolMode === 'wire') {
                if (e.intersections.some((hit) => hit.object.userData?.isPinTarget)) return
              }
              e.stopPropagation()
              setHovered(comp.id)
              document.body.style.cursor = isBeingDragged ? 'grabbing' : isMoveMode ? 'grab' : 'pointer'
            }}
            onPointerOut={() => {
              setHovered(null)
              if (!draggingComponentId) {
                document.body.style.cursor = 'auto'
              }
            }}
          >
            <Component3D
              instance={comp}
              snapshot={effectiveSnapshot}
              selected={selectedId === comp.id || isBeingDragged}
              hovered={hoveredId === comp.id}
              sandboxLive={sandboxEval?.componentStates[comp.id]}
            />
          </group>
        )
      })}

      <SandboxPinOverlay
        components={activeComponents}
        wires={activeWires}
        breadboardNetStates={sandboxEval?.breadboardNetStates}
        onHoverPinLabel={onHoverPinLabel}
      />

      <WireRenderer
        wires={wires}
        selectedComponentId={selectedId}
        hoveredComponentId={hoveredId}
        faultyWireIds={sandboxMode ? sandboxCheck.faultyWireIds : []}
        onDoubleClickWire={sandboxMode ? (wireId) => removeWire(wireId, boardVariant) : undefined}
      />

      {!sandboxMode && scene.simulation === 'espnow' && (() => {
        const bA = activeComponents.find((c) => c.id === 'esp32-1')?.transform.position
        const bB = activeComponents.find((c) => c.id === 'esp32-2')?.transform.position
        if (!bA || !bB) return null
        return (
          <WirelessArc
            from={[bA.x, 0.95, bA.z]}
            to={[bB.x, 0.95, bB.z]}
            color="#f86b1d"
            active={snapshot.active}
            running={snapshot.running}
          />
        )
      })()}
      {!sandboxMode && (scene.simulation === 'wifi' || scene.simulation === 'bluetooth') && (() => {
        const bA = activeComponents.find((c) => c.id === 'esp32-1')?.transform.position
        const phone = activeComponents.find((c) => c.definitionId === 'phone')?.transform.position
        if (!bA || !phone) return null
        return (
          <WirelessArc
            from={[bA.x, 0.95, bA.z]}
            to={[phone.x, 2.2, phone.z]}
            color={scene.simulation === 'wifi' ? '#f86b1d' : '#2f78c4'}
            active={snapshot.active}
            running={snapshot.running}
          />
        )
      })()}
    </group>
  )
}
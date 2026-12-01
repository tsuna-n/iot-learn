/**
 * Scene3D — Composes the active lesson's declarative 3D scene:
 * - Diffuse light and a faint drafting grid behind inked components
 * - Reusable 3D components with raycast hover/click selection & focus
 * - 3D CatmullRom jumper wires
 * - Animated wireless packet arcs (Wi-Fi, Bluetooth, ESP-NOW)
 * - Toggleable floating HTML callouts matching learn-esp32.vercel.app
 */

import { type MutableRefObject, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Grid } from '@react-three/drei'
import * as THREE from 'three'
import { resolveSceneWires } from '../../engine/circuitGraph.ts'
import { getLessonScene } from '../../engine/lessonScenes.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { useSandboxStore } from '../../store/useSandboxStore.ts'
import { Component3D } from './ComponentModels.tsx'
import { WireRenderer } from './WireRenderer.tsx'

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

  useFrame(({ clock }) => {
    if (!packetRef.current || !running || !active) return
    const t = (clock.elapsedTime * 0.75) % 1
    const pt = curve.getPoint(t)
    packetRef.current.position.copy(pt)
  })

  if (!running) return null

  return (
    <group>
      <lineSegments geometry={lineGeom}>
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
  calloutElementsRef,
}: {
  calloutElementsRef?: MutableRefObject<Map<string, HTMLButtonElement>>
}) {
  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const snapshot = useSimulatorStore((s) => s.snapshot)
  const showLabels = useSimulatorStore((s) => s.showLabels)
  const selectedId = useSimulatorStore((s) => s.selectedComponentId)
  const hoveredId = useSimulatorStore((s) => s.hoveredComponentId)
  const setSelected = useSimulatorStore((s) => s.setSelectedComponent)
  const setHovered = useSimulatorStore((s) => s.setHoveredComponent)
  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const sandboxComponents = useSandboxStore((s) => s.components)
  const sandboxWires = useSandboxStore((s) => s.wires)
  const sandboxCheck = useSandboxStore((s) => s.electricalCheck)

  const scene = useMemo(() => getLessonScene(activeLessonId), [activeLessonId])
  const activeComponents = sandboxMode ? sandboxComponents : scene.components
  const activeWires = sandboxMode ? sandboxWires : scene.wires
  const effectiveSnapshot = useMemo(
    () =>
      sandboxMode && !sandboxCheck.safeToPower
        ? { ...snapshot, running: false, active: false, onboardLed: false, leds: [false, false] as [boolean, boolean] }
        : snapshot,
    [sandboxMode, sandboxCheck.safeToPower, snapshot],
  )
  const { resolved: wires } = useMemo(
    () => resolveSceneWires(activeComponents, activeWires),
    [activeComponents, activeWires],
  )
  const projVecRef = useRef(new THREE.Vector3())

  // Zero-portal 3D-to-2D projection for floating callout buttons (immune to React 19 portal unmount errors)
  useFrame(({ camera, size }) => {
    const map = calloutElementsRef?.current
    if (!map || !showLabels) return
    const v = projVecRef.current
    for (const c of scene.callouts) {
      const el = map.get(c.id)
      if (!el) continue
      v.set(c.position.x, c.position.y + 0.45, c.position.z).project(camera)
      const visible = v.z >= -1 && v.z <= 1
      const x = (v.x * 0.5 + 0.5) * size.width
      const y = (-v.y * 0.5 + 0.5) * size.height
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`
      el.style.opacity = visible ? '1' : '0'
    }
  })

  // Night light lesson smoothly dims ambient studio light when room light drops
  const lightLevel = snapshot.kind === 'light' ? Math.max(0.28, snapshot.input / 100) : 1

  return (
    <group
      onPointerMissed={() => {
        setSelected(null)
      }}
    >
      {/* Broad diffuse light separates planes without metallic reflections or cast shadows. */}
      <ambientLight intensity={1.45 * lightLevel + 0.3} color="#fff9ed" />
      <directionalLight position={[4, 9, 5]} intensity={1.15 * lightLevel + 0.2} color="#fffbef" />

      <Grid
        position={[0, 0.001, 0]}
        args={[36, 36]}
        cellSize={1}
        cellThickness={0.55}
        cellColor="#e5dccb"
        sectionSize={5}
        sectionThickness={0.9}
        sectionColor="#d7ccb7"
        fadeDistance={26}
        fadeStrength={1.2}
        infiniteGrid
      />

      {/* Declarative lesson or sandbox components */}
      {activeComponents.map((comp) => (
        <group
          key={comp.id}
          position={[comp.transform.position.x, comp.transform.position.y, comp.transform.position.z]}
          rotation={[comp.transform.rotation.x, comp.transform.rotation.y, comp.transform.rotation.z]}
          scale={[comp.transform.scale.x, comp.transform.scale.y, comp.transform.scale.z]}
          onClick={(e) => {
            e.stopPropagation()
            setSelected(comp.id)
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            setHovered(comp.id)
            document.body.style.cursor = 'pointer'
          }}
          onPointerOut={() => {
            setHovered(null)
            document.body.style.cursor = 'auto'
          }}
        >
          <Component3D
            instance={comp}
            snapshot={effectiveSnapshot}
            selected={selectedId === comp.id}
            hovered={hoveredId === comp.id}
          />
        </group>
      ))}

      {/* 3D arched jumper wires */}
      <WireRenderer
        wires={wires}
        selectedComponentId={selectedId}
        hoveredComponentId={hoveredId}
        faultyWireIds={sandboxMode ? sandboxCheck.faultyWireIds : []}
      />

      {/* Wireless link arcs for Wi-Fi / Bluetooth / ESP-NOW */}
      {scene.simulation === 'espnow' && (
        <WirelessArc
          from={[-2.2, 0.7, 0.2]}
          to={[2.2, 0.7, -0.2]}
          color="#e8621a"
          active={snapshot.active}
          running={snapshot.running}
        />
      )}
      {(scene.simulation === 'wifi' || scene.simulation === 'bluetooth') && (
        <WirelessArc
          from={[-2.2, 0.7, 0.4]}
          to={[3.5, 0.7, 0.1]}
          color={scene.simulation === 'wifi' ? '#e8621a' : '#2d70c4'}
          active={snapshot.active}
          running={snapshot.running}
        />
      )}
    </group>
  )
}

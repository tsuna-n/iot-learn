/**
 * Scene3D — Composes the active lesson's declarative 3D scene:
 * - Warm studio lighting + soft PCF shadows + architectural grid floor
 * - Reusable 3D components with raycast hover/click selection & focus
 * - 3D CatmullRom jumper wires
 * - Animated wireless packet arcs (Wi-Fi, Bluetooth, ESP-NOW)
 * - Toggleable floating HTML callouts matching learn-esp32.vercel.app
 */

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Grid, Html } from '@react-three/drei'
import * as THREE from 'three'
import { resolveSceneWires } from '../../engine/circuitGraph.ts'
import { getLessonScene } from '../../engine/lessonScenes.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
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

export function Scene3D() {
  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const snapshot = useSimulatorStore((s) => s.snapshot)
  const showLabels = useSimulatorStore((s) => s.showLabels)
  const selectedId = useSimulatorStore((s) => s.selectedComponentId)
  const hoveredId = useSimulatorStore((s) => s.hoveredComponentId)
  const setSelected = useSimulatorStore((s) => s.setSelectedComponent)
  const setHovered = useSimulatorStore((s) => s.setHoveredComponent)
  const dispatchCamera = useSimulatorStore((s) => s.dispatchCamera)

  const scene = useMemo(() => getLessonScene(activeLessonId), [activeLessonId])
  const { resolved: wires } = useMemo(
    () => resolveSceneWires(scene.components, scene.wires),
    [scene],
  )

  // Night light lesson smoothly dims ambient studio light when room light drops
  const lightLevel = snapshot.kind === 'light' ? Math.max(0.28, snapshot.input / 100) : 1
  const ambientIntensity = 0.85 * lightLevel + 0.18
  const keyIntensity = 1.45 * lightLevel + 0.25

  return (
    <group
      onPointerMissed={() => {
        setSelected(null)
      }}
    >
      {/* Warm architectural studio lighting */}
      <ambientLight intensity={ambientIntensity} color="#fffcf5" />
      <hemisphereLight args={['#fffaf0', '#dfd6c5', 0.65 * lightLevel + 0.15]} />
      <directionalLight
        position={[9, 16, 10]}
        intensity={keyIntensity}
        color="#fff9ed"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-8, 6, -6]} intensity={0.35} color="#dbeafe" />

      {/* Ground shadow catcher + subtle warm drafting grid */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[50, 50]} />
        <shadowMaterial opacity={0.14} color="#574734" />
      </mesh>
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

      {/* Declarative lesson components */}
      {scene.components.map((comp) => (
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
            snapshot={snapshot}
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

      {/* Floating toggleable 3D callout cards */}
      {showLabels &&
        scene.callouts.map((c) => {
          const isSelected = Boolean(c.componentId && c.componentId === selectedId)
          return (
            <Html
              key={c.id}
              position={[c.position.x, c.position.y, c.position.z]}
              center
              distanceFactor={14}
              zIndexRange={[10, 0]}
            >
              <button
                type="button"
                className={`scene-callout${isSelected ? ' is-selected' : ''}`}
                onClick={() => {
                  if (c.componentId) {
                    setSelected(c.componentId)
                    dispatchCamera('focus', [c.position.x, 0.4, c.position.z])
                  }
                }}
              >
                <span className="callout-dot" style={{ background: c.color }} />
                <span className="callout-copy">
                  <strong>{c.title}</strong>
                  <small>{c.subtitle}</small>
                </span>
              </button>
            </Html>
          )
        })}
    </group>
  )
}

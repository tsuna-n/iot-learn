/**
 * SmartGripWires — Exact Terminal-to-Terminal 3D Color-Coded Wiring & True Signal-Flow Pulses
 * Dynamically tracks live interpolated pin positions across Assembled, Exploded, Wiring,
 * and Interactive views with proper geometry disposal and highlight filtering.
 */

import { type MutableRefObject, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useSimulatorStore } from '../../../store/useSimulatorStore.ts'
import type { SmartGripSimState, SmartGripViewMode } from '../../../engine/smartGripSim.ts'
import { SMARTGRIP_SECTIONS } from '../../../data/smartGripData.ts'
import {
  SMARTGRIP_PART_MAP,
  SMARTGRIP_WIRES,
  type SmartGripPartId,
  type SmartGripWireSpec,
} from './smartGripLayout.ts'

const _pFrom = new THREE.Vector3()
const _pTo = new THREE.Vector3()
const _mid1 = new THREE.Vector3()
const _mid2 = new THREE.Vector3()

function evaluateWireSignal(
  wire: SmartGripWireSpec,
  sg: SmartGripSimState,
): { active: boolean; speed: number; pulseColor: string } {
  if (wire.signalKind === 'power-raw') {
    return { active: sg.batteryVolts > 3.05, speed: sg.usbCharging ? 1.1 : 0.45, pulseColor: '#ff7a59' }
  }
  if (!sg.powerOn) {
    return { active: false, speed: 0, pulseColor: wire.color }
  }
  switch (wire.signalKind) {
    case 'power-3v3':
      return { active: true, speed: 0.55, pulseColor: '#ff6b52' }
    case 'gnd':
      return { active: false, speed: 0, pulseColor: '#64748b' }
    case 'fsr-0':
      return { active: sg.fingerPercent[0] > 4, speed: 0.5 + (sg.fingerPercent[0] / 100) * 1.4, pulseColor: '#f59e0b' }
    case 'fsr-1':
      return { active: sg.fingerPercent[1] > 4, speed: 0.5 + (sg.fingerPercent[1] / 100) * 1.4, pulseColor: '#facc15' }
    case 'fsr-2':
      return { active: sg.fingerPercent[2] > 4, speed: 0.5 + (sg.fingerPercent[2] / 100) * 1.4, pulseColor: '#2dd4bf' }
    case 'rgb-r':
      return { active: sg.zone === 'red', speed: 1.25, pulseColor: '#ff4d42' }
    case 'rgb-g':
      return { active: sg.zone === 'green', speed: 1.15, pulseColor: '#34d399' }
    case 'rgb-b':
      return { active: sg.zone === 'blue', speed: 0.95, pulseColor: '#60a5fa' }
    case 'motor-gate':
      return { active: sg.motorActive, speed: 1.6, pulseColor: '#c084fc' }
    case 'motor-drive':
      return { active: sg.motorActive, speed: 1.9, pulseColor: '#fb7185' }
    case 'flyback':
      return { active: sg.flybackPulse > 0.08, speed: 2.2, pulseColor: '#38bdf8' }
    case 'button':
      return { active: sg.calibButtonPressed, speed: 1.6, pulseColor: '#60a5fa' }
    default:
      return { active: false, speed: 0, pulseColor: wire.color }
  }
}

function getWorldPinPosition(
  partRefs: MutableRefObject<Map<SmartGripPartId, THREE.Group>>,
  partId: SmartGripPartId,
  pinId: string,
  out: THREE.Vector3,
): boolean {
  const grp = partRefs.current.get(partId)
  const meta = SMARTGRIP_PART_MAP.get(partId)
  const local = meta?.pins[pinId]
  if (!grp || !local) return false
  grp.updateMatrixWorld()
  out.set(local[0], local[1], local[2]).applyMatrix4(grp.matrixWorld)
  return true
}

function DynamicSmartGripWire({
  wire,
  viewMode,
  partRefs,
  highlighted,
  dimmed,
  pulseGeo,
}: {
  wire: SmartGripWireSpec
  viewMode: SmartGripViewMode
  partRefs: MutableRefObject<Map<SmartGripPartId, THREE.Group>>
  highlighted: boolean
  dimmed: boolean
  pulseGeo: THREE.SphereGeometry
}) {
  const tubeMeshRef = useRef<THREE.Mesh | null>(null)
  const pulseMeshRef = useRef<THREE.Mesh | null>(null)
  const pulseMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const lastFromRef = useRef(new THREE.Vector3(NaN, NaN, NaN))
  const lastToRef = useRef(new THREE.Vector3(NaN, NaN, NaN))
  const curveRef = useRef<THREE.CatmullRomCurve3 | null>(null)

  useEffect(() => {
    pulseMeshRef.current?.layers.set(1)
  }, [])

  useEffect(() => {
    const mesh = tubeMeshRef.current
    return () => {
      if (mesh?.geometry) {
        mesh.geometry.dispose()
      }
    }
  }, [])

  useFrame(({ clock }) => {
    const mesh = tubeMeshRef.current
    if (!mesh) return

    // In closed Assembled view, hide internal jumper wires so they don't clip through the opaque PLA shell
    if (viewMode === 'assembled') {
      mesh.visible = false
      if (pulseMeshRef.current) pulseMeshRef.current.visible = false
      return
    }
    mesh.visible = true

    const okA = getWorldPinPosition(partRefs, wire.fromPart, wire.fromPin, _pFrom)
    const okB = getWorldPinPosition(partRefs, wire.toPart, wire.toPin, _pTo)
    if (!okA || !okB) return

    const moved =
      !Number.isFinite(lastFromRef.current.x) ||
      lastFromRef.current.distanceToSquared(_pFrom) > 0.00008 ||
      lastToRef.current.distanceToSquared(_pTo) > 0.00008

    if (moved) {
      lastFromRef.current.copy(_pFrom)
      lastToRef.current.copy(_pTo)

      const liftScale = viewMode === 'wiring' ? wire.lift : viewMode === 'exploded' ? wire.lift * 0.45 : wire.lift * 0.35
      const yPeak = Math.max(_pFrom.y, _pTo.y) + liftScale

      if (viewMode === 'wiring') {
        _mid1.set(
          THREE.MathUtils.lerp(_pFrom.x, _pTo.x, 0.25),
          yPeak,
          THREE.MathUtils.lerp(_pFrom.z, _pTo.z, 0.25),
        )
        _mid2.set(
          THREE.MathUtils.lerp(_pFrom.x, _pTo.x, 0.75),
          yPeak,
          THREE.MathUtils.lerp(_pFrom.z, _pTo.z, 0.75),
        )
      } else {
        // Gentle lateral/vertical curve inside exploded & interactive views
        const zArch = viewMode === 'exploded' ? 0.14 : 0.08
        _mid1.set(
          THREE.MathUtils.lerp(_pFrom.x, _pTo.x, 0.3),
          THREE.MathUtils.lerp(_pFrom.y, _pTo.y, 0.3) + liftScale * 0.35,
          THREE.MathUtils.lerp(_pFrom.z, _pTo.z, 0.3) + zArch,
        )
        _mid2.set(
          THREE.MathUtils.lerp(_pFrom.x, _pTo.x, 0.7),
          THREE.MathUtils.lerp(_pFrom.y, _pTo.y, 0.7) + liftScale * 0.35,
          THREE.MathUtils.lerp(_pFrom.z, _pTo.z, 0.7) + zArch,
        )
      }

      const curve = new THREE.CatmullRomCurve3([
        _pFrom.clone(),
        _mid1.clone(),
        _mid2.clone(),
        _pTo.clone(),
      ])
      curveRef.current = curve

      const radius = highlighted ? 0.044 : viewMode === 'wiring' ? 0.032 : 0.024
      const nextGeo = new THREE.TubeGeometry(curve, 22, radius, 8, false)
      const oldGeo = mesh.geometry
      mesh.geometry = nextGeo
      if (oldGeo) oldGeo.dispose()
    }

    // Update animated electrical signal-flow pulse along the curve
    const pulseMesh = pulseMeshRef.current
    const pulseMat = pulseMatRef.current
    const curve = curveRef.current
    if (pulseMesh && pulseMat && curve) {
      const { smartGrip: sg, reducedMotion } = useSimulatorStore.getState()
      const sig = evaluateWireSignal(wire, sg)
      if (sig.active && !reducedMotion) {
        pulseMesh.visible = true
        const phase = (clock.elapsedTime * sig.speed + (wire.id.charCodeAt(2) % 7) * 0.13) % 1
        curve.getPoint(phase, pulseMesh.position)
        pulseMat.color.set(sig.pulseColor)
        pulseMat.emissive.set(sig.pulseColor)
        pulseMat.emissiveIntensity = highlighted ? 2.4 : 1.7
      } else {
        pulseMesh.visible = false
      }
    }
  })

  return (
    <group>
      <mesh
        ref={tubeMeshRef}
        castShadow={viewMode === 'wiring'}
        onClick={(e) => {
          e.stopPropagation()
          useSimulatorStore.getState().setSmartGripSelectedPart(wire.fromPart)
        }}
      >
        <bufferGeometry />
        <meshStandardMaterial
          color={wire.color}
          roughness={0.44}
          metalness={0.06}
          emissive={highlighted ? wire.color : '#000000'}
          emissiveIntensity={highlighted ? 0.42 : 0}
          transparent={dimmed}
          opacity={dimmed ? 0.25 : 1}
        />
      </mesh>
      <mesh ref={pulseMeshRef} geometry={pulseGeo} visible={false}>
        <meshStandardMaterial
          ref={pulseMatRef}
          color={wire.color}
          emissive={wire.color}
          emissiveIntensity={1.8}
        />
      </mesh>
    </group>
  )
}

export function SmartGripWires({
  viewMode,
  partRefs,
}: {
  viewMode: SmartGripViewMode
  partRefs: MutableRefObject<Map<SmartGripPartId, THREE.Group>>
}) {
  const selectedPart = useSimulatorStore((s) => s.smartGripSelectedPart)
  const hoveredPart = useSimulatorStore((s) => s.smartGripHoveredPart)
  const focusedWireId = useSimulatorStore((s) => s.smartGripFocusedWireId)
  const sectionIdx = useSimulatorStore((s) => s.smartGripSectionIdx)
  const activeSection = SMARTGRIP_SECTIONS[sectionIdx] ?? SMARTGRIP_SECTIONS[0]

  const pulseGeo = useMemo(() => new THREE.SphereGeometry(0.065, 10, 10), [])
  useEffect(() => () => pulseGeo.dispose(), [pulseGeo])

  const activePart = selectedPart ?? hoveredPart

  return (
    <group name="smartgrip-wires">
      {SMARTGRIP_WIRES.map((wire) => {
        if (focusedWireId) {
          const isFocused = wire.id === focusedWireId
          return (
            <DynamicSmartGripWire
              key={wire.id}
              wire={wire}
              viewMode={viewMode}
              partRefs={partRefs}
              highlighted={isFocused}
              dimmed={!isFocused}
              pulseGeo={pulseGeo}
            />
          )
        }
        const matchesPart =
          activePart !== null && (wire.fromPart === activePart || wire.toPart === activePart)
        const matchesSection =
          !activePart &&
          activeSection.highlightGroup !== 'all' &&
          activeSection.highlightGroup !== 'enclosure' &&
          wire.group === activeSection.highlightGroup
        const highlighted = matchesPart || matchesSection
        const dimmed = activePart !== null && !matchesPart && viewMode === 'wiring'

        return (
          <DynamicSmartGripWire
            key={wire.id}
            wire={wire}
            viewMode={viewMode}
            partRefs={partRefs}
            highlighted={highlighted}
            dimmed={dimmed}
            pulseGeo={pulseGeo}
          />
        )
      })}
    </group>
  )
}

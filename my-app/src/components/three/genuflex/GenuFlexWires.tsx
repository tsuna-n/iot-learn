/**
 * GenuFlexWires — Exact Terminal-to-Terminal 3D Color-Coded Wiring & Signal-Flow Pulses
 * Dynamically tracks live interpolated pin positions across all 6 GENU-Flex views
 * with proper BufferGeometry disposal, selection/wire-inspector highlight filtering,
 * and state-driven signal-flow pulses (3.3V power, I2C SDA/SCL, AD0 strap, button, LED, VBAT).
 */

import { type MutableRefObject, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useSimulatorStore } from '../../../store/useSimulatorStore.ts'
import type { GenuFlexSimState, GenuFlexViewMode } from '../../../engine/genuFlexSim.ts'
import { GENUFLEX_STAGES } from '../../../data/genuFlexData.ts'
import {
  GENUFLEX_PART_MAP,
  GENUFLEX_WIRES,
  type GenuFlexPartId,
  type GenuFlexWireSpec,
} from './genuFlexLayout.ts'

const _pFrom = new THREE.Vector3()
const _pTo = new THREE.Vector3()
const _mid1 = new THREE.Vector3()
const _mid2 = new THREE.Vector3()

function evaluateWireSignal(
  wire: GenuFlexWireSpec,
  gf: GenuFlexSimState,
): { active: boolean; speed: number; pulseColor: string } {
  if (wire.signalKind === 'power-raw') {
    return {
      active: gf.groundTruth.batteryVolts > 3.05,
      speed: gf.usbCharging ? 1.15 : 0.45,
      pulseColor: '#ff7a59',
    }
  }
  if (!gf.powerOn) {
    return { active: false, speed: 0, pulseColor: wire.color }
  }
  switch (wire.signalKind) {
    case 'power-3v3':
      return { active: true, speed: 0.55, pulseColor: '#ff6b52' }
    case 'gnd':
      return { active: false, speed: 0, pulseColor: '#64748b' }
    case 'sda':
      return {
        active: gf.i2cHealthy || gf.deviceState === 'sensor_error',
        speed: gf.i2cHealthy ? 1.45 : 0.35,
        pulseColor: gf.i2cHealthy ? '#fb923c' : '#ef4444',
      }
    case 'scl':
      return { active: true, speed: 1.6, pulseColor: '#facc15' }
    case 'ad0':
      return { active: !gf.faults.ad0AddressConflict, speed: 0.4, pulseColor: '#a855f7' }
    case 'button':
      return { active: gf.calibButtonPressed || gf.deviceState === 'calibrating', speed: 1.5, pulseColor: '#60a5fa' }
    case 'led':
      return { active: gf.statusLedOn, speed: 1.2, pulseColor: gf.statusLedColor }
    case 'vbat':
      return { active: true, speed: 0.5, pulseColor: '#2dd4bf' }
    default:
      return { active: false, speed: 0, pulseColor: wire.color }
  }
}

function getWorldPinPosition(
  partRefs: MutableRefObject<Map<GenuFlexPartId, THREE.Group>>,
  partId: GenuFlexPartId,
  pinId: string,
  out: THREE.Vector3,
): boolean {
  const grp = partRefs.current.get(partId)
  const meta = GENUFLEX_PART_MAP.get(partId)
  const local = meta?.pins[pinId]
  if (!grp || !local || !grp.visible) return false
  grp.updateMatrixWorld()
  out.set(local[0], local[1], local[2]).applyMatrix4(grp.matrixWorld)
  return true
}

function DynamicGenuFlexWire({
  wire,
  viewMode,
  partRefs,
  highlighted,
  dimmed,
  pulseGeo,
}: {
  wire: GenuFlexWireSpec
  viewMode: GenuFlexViewMode
  partRefs: MutableRefObject<Map<GenuFlexPartId, THREE.Group>>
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

    // Show internal harness wires in wiring, exploded, and sensors views (and selected wire in any view)
    const showInMode =
      viewMode === 'wiring' ||
      viewMode === 'exploded' ||
      (viewMode === 'sensors' && (wire.group === 'i2c' || wire.group === 'ad0'))
    if (!showInMode && !highlighted) {
      mesh.visible = false
      if (pulseMeshRef.current) pulseMeshRef.current.visible = false
      return
    }

    const okA = getWorldPinPosition(partRefs, wire.fromPart, wire.fromPin, _pFrom)
    const okB = getWorldPinPosition(partRefs, wire.toPart, wire.toPin, _pTo)
    if (!okA || !okB) {
      mesh.visible = false
      if (pulseMeshRef.current) pulseMeshRef.current.visible = false
      return
    }
    mesh.visible = true

    const moved =
      !Number.isFinite(lastFromRef.current.x) ||
      lastFromRef.current.distanceToSquared(_pFrom) > 0.0001 ||
      lastToRef.current.distanceToSquared(_pTo) > 0.0001

    if (moved) {
      lastFromRef.current.copy(_pFrom)
      lastToRef.current.copy(_pTo)

      const liftY = viewMode === 'wiring' ? wire.lift : viewMode === 'exploded' ? wire.lift * 0.5 : wire.lift * 0.3
      const liftZ = viewMode === 'wiring' ? 0 : 0.22
      _mid1.lerpVectors(_pFrom, _pTo, 0.32)
      _mid1.y += liftY
      _mid1.z += liftZ
      _mid2.lerpVectors(_pFrom, _pTo, 0.68)
      _mid2.y += liftY
      _mid2.z += liftZ

      const curve = new THREE.CatmullRomCurve3([
        _pFrom.clone(),
        _mid1.clone(),
        _mid2.clone(),
        _pTo.clone(),
      ])
      curveRef.current = curve

      const radius = highlighted ? 0.038 : viewMode === 'wiring' ? 0.025 : 0.02
      const nextGeo = new THREE.TubeGeometry(curve, 22, radius, 7, false)
      const oldGeo = mesh.geometry
      mesh.geometry = nextGeo
      oldGeo?.dispose()
    }

    const pulseMesh = pulseMeshRef.current
    const pulseMat = pulseMatRef.current
    if (pulseMesh && pulseMat && curveRef.current) {
      const gf = useSimulatorStore.getState().genuFlex
      const sig = evaluateWireSignal(wire, gf)
      const showPulse = sig.active && !dimmed && (viewMode === 'wiring' || viewMode === 'exploded' || highlighted)
      pulseMesh.visible = showPulse
      if (showPulse) {
        const u = (clock.getElapsedTime() * sig.speed * 0.55) % 1
        curveRef.current.getPointAt(u, pulseMesh.position)
        pulseMat.color.set(sig.pulseColor)
        pulseMat.emissive.set(sig.pulseColor)
      }
    }
  })

  const matColor = highlighted ? '#ff7b29' : wire.color
  const opacity = dimmed ? 0.14 : 1.0

  return (
    <group>
      <mesh ref={tubeMeshRef} castShadow={viewMode === 'wiring'}>
        <bufferGeometry />
        <meshStandardMaterial
          color={matColor}
          roughness={0.42}
          metalness={0.08}
          emissive={highlighted ? wire.color : '#000000'}
          emissiveIntensity={highlighted ? 0.55 : 0}
          transparent={dimmed}
          opacity={opacity}
        />
      </mesh>
      <mesh ref={pulseMeshRef} geometry={pulseGeo} visible={false}>
        <meshStandardMaterial
          ref={pulseMatRef}
          color={wire.color}
          emissive={wire.color}
          emissiveIntensity={1.6}
          roughness={0.2}
        />
      </mesh>
    </group>
  )
}

export function GenuFlexWires({
  viewMode,
  partRefs,
}: {
  viewMode: GenuFlexViewMode
  partRefs: MutableRefObject<Map<GenuFlexPartId, THREE.Group>>
}) {
  const selectedPart = useSimulatorStore((s) => s.genuFlexSelectedPart)
  const hoveredPart = useSimulatorStore((s) => s.genuFlexHoveredPart)
  const focusedWireId = useSimulatorStore((s) => s.genuFlexFocusedWireId)
  const stageIdx = useSimulatorStore((s) => s.genuFlexStageIdx)

  const pulseGeo = useMemo(() => new THREE.SphereGeometry(0.052, 10, 10), [])
  useEffect(() => () => pulseGeo.dispose(), [pulseGeo])

  const activePart = selectedPart ?? hoveredPart
  const stageFocusSet = useMemo(() => {
    const st = GENUFLEX_STAGES[stageIdx]
    return new Set(st?.focusComponentIds ?? [])
  }, [stageIdx])

  return (
    <group name="genuflex-wires">
      {GENUFLEX_WIRES.map((wire) => {
        let highlighted = false
        let dimmed = false
        if (focusedWireId) {
          highlighted = wire.id === focusedWireId
          dimmed = !highlighted
        } else if (activePart) {
          highlighted = wire.fromPart === activePart || wire.toPart === activePart
          dimmed = !highlighted
        } else if (viewMode === 'wiring' && stageFocusSet.size > 0 && stageIdx > 0 && stageIdx < 12) {
          const touchesStage = stageFocusSet.has(wire.fromPart) || stageFocusSet.has(wire.toPart)
          highlighted = touchesStage
          dimmed = !touchesStage
        }
        return (
          <DynamicGenuFlexWire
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

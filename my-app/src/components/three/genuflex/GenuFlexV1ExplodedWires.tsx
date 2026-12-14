/**
 * GenuFlexV1ExplodedWires — Pin-to-Pin 3D Color-Coded Jumper Wires & Signal Pulses for Lesson 23
 *
 * Dynamically tracks live interpolated pin world positions across 'exploded' and 'wiring' modes,
 * supports single-wire focus highlighting, selected-component filtering, subsystem group dimming,
 * and live state-driven signal pulses (Li-Po power, 3.3V rail, I2C SDA/SCL, AD0/DIR, E-Release,
 * Hall Detent, Calibration Button, Status LED, VBAT ADC).
 */

import { type MutableRefObject, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useSimulatorStore } from '../../../store/useSimulatorStore.ts'
import type { GenuFlexSimState } from '../../../engine/genuFlexSim.ts'
import {
  GENUFLEX_V1_PART_MAP,
  GENUFLEX_V1_WIRES,
  type GenuFlexV1BoardPartId,
  type GenuFlexV1LayoutMode,
  type GenuFlexV1WireGroup,
  type GenuFlexV1WireSpec,
} from './genuFlexV1Layout.ts'

const _pFrom = new THREE.Vector3()
const _pTo = new THREE.Vector3()
const _mid1 = new THREE.Vector3()
const _mid2 = new THREE.Vector3()

function evaluateV1WireSignal(
  wire: GenuFlexV1WireSpec,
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
    case 'emergency':
      return {
        active: gf.faults.emergencyRelease,
        speed: 1.9,
        pulseColor: '#ef4444',
      }
    case 'hall':
      return {
        active: true,
        speed: gf.faults.resistanceNotLocked ? 1.5 : 0.5,
        pulseColor: gf.faults.resistanceNotLocked ? '#f59e0b' : '#c084fc',
      }
    case 'button':
      return {
        active: gf.calibButtonPressed || gf.deviceState === 'calibrating',
        speed: 1.5,
        pulseColor: '#60a5fa',
      }
    case 'led':
      return { active: gf.statusLedOn, speed: 1.2, pulseColor: gf.statusLedColor }
    case 'vbat':
      return { active: true, speed: 0.52, pulseColor: '#2dd4bf' }
    default:
      return { active: false, speed: 0, pulseColor: wire.color }
  }
}

function getWorldPinPosition(
  partRefs: MutableRefObject<Map<GenuFlexV1BoardPartId, THREE.Group>>,
  partId: GenuFlexV1BoardPartId,
  pinId: string,
  out: THREE.Vector3,
): boolean {
  const grp = partRefs.current.get(partId)
  const meta = GENUFLEX_V1_PART_MAP.get(partId)
  const local = meta?.pins[pinId]
  if (!grp || !local || !grp.visible) return false
  grp.updateMatrixWorld()
  out.set(local[0], local[1], local[2]).applyMatrix4(grp.matrixWorld)
  return true
}

function DynamicV1Wire({
  wire,
  mode,
  partRefs,
  highlighted,
  dimmed,
  pulseGeo,
}: {
  wire: GenuFlexV1WireSpec
  mode: GenuFlexV1LayoutMode
  partRefs: MutableRefObject<Map<GenuFlexV1BoardPartId, THREE.Group>>
  highlighted: boolean
  dimmed: boolean
  pulseGeo: THREE.SphereGeometry
}) {
  const tubeMeshRef = useRef<THREE.Mesh | null>(null)
  const pulseMeshRef = useRef<THREE.Mesh | null>(null)
  const pulseMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const lastFromRef = useRef(new THREE.Vector3(NaN, NaN, NaN))
  const lastToRef = useRef(new THREE.Vector3(NaN, NaN, NaN))
  const lastHighlightedRef = useRef(highlighted)
  const curveRef = useRef<THREE.CatmullRomCurve3 | null>(null)

  useEffect(() => {
    pulseMeshRef.current?.layers.set(1)
  }, [])

  // Exclude dimmed wires from the ink-outline post-process so focused wires pop unmistakably
  useEffect(() => {
    tubeMeshRef.current?.layers.set(dimmed ? 1 : 0)
  }, [dimmed])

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
      lastToRef.current.distanceToSquared(_pTo) > 0.0001 ||
      lastHighlightedRef.current !== highlighted

    if (moved) {
      lastFromRef.current.copy(_pFrom)
      lastToRef.current.copy(_pTo)
      lastHighlightedRef.current = highlighted

      const liftY = mode === 'wiring' ? wire.lift : wire.lift * 0.52
      _mid1.lerpVectors(_pFrom, _pTo, 0.3)
      _mid1.y += liftY
      _mid2.lerpVectors(_pFrom, _pTo, 0.7)
      _mid2.y += liftY

      const curve = new THREE.CatmullRomCurve3([
        _pFrom.clone(),
        _mid1.clone(),
        _mid2.clone(),
        _pTo.clone(),
      ])
      curveRef.current = curve

      const radius = highlighted ? 0.038 : mode === 'wiring' ? 0.023 : 0.02
      const nextGeo = new THREE.TubeGeometry(curve, 22, radius, 7, false)
      const oldGeo = mesh.geometry
      mesh.geometry = nextGeo
      oldGeo?.dispose()
    }

    const pulseMesh = pulseMeshRef.current
    const pulseMat = pulseMatRef.current
    if (pulseMesh && pulseMat && curveRef.current) {
      const gf = useSimulatorStore.getState().genuFlex
      const sig = evaluateV1WireSignal(wire, gf)
      const showPulse = sig.active && !dimmed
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
  const opacity = dimmed ? 0.13 : 1.0

  return (
    <group>
      <mesh ref={tubeMeshRef} castShadow={mode === 'wiring'}>
        <bufferGeometry />
        <meshStandardMaterial
          color={matColor}
          roughness={0.42}
          metalness={0.08}
          emissive={highlighted ? wire.color : '#000000'}
          emissiveIntensity={highlighted ? 0.58 : 0}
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

export function GenuFlexV1ExplodedWires({
  mode,
  partRefs,
  selectedBoardPartId,
  activeGroupFilter,
}: {
  mode: GenuFlexV1LayoutMode
  partRefs: MutableRefObject<Map<GenuFlexV1BoardPartId, THREE.Group>>
  selectedBoardPartId: GenuFlexV1BoardPartId | null
  activeGroupFilter: 'all' | GenuFlexV1WireGroup
}) {
  const focusedWireId = useSimulatorStore((s) => s.genuFlexWearFocusedWireId)
  const pulseGeo = useMemo(() => new THREE.SphereGeometry(0.052, 10, 10), [])
  useEffect(() => () => pulseGeo.dispose(), [pulseGeo])

  return (
    <group name="genuflex-v1-exploded-wires">
      {GENUFLEX_V1_WIRES.map((wire) => {
        let highlighted = false
        let dimmed = false
        if (focusedWireId) {
          highlighted = wire.id === focusedWireId
          dimmed = !highlighted
        } else if (activeGroupFilter !== 'all') {
          highlighted = wire.group === activeGroupFilter
          dimmed = !highlighted
        } else if (selectedBoardPartId) {
          highlighted = wire.fromPart === selectedBoardPartId || wire.toPart === selectedBoardPartId
          dimmed = !highlighted
        }

        return (
          <DynamicV1Wire
            key={wire.id}
            wire={wire}
            mode={mode}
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

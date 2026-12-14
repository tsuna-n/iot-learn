/**
 * GenuFlexV1ExplodedModels — Detailed 3D Exploded & Flat-Wiring Hardware Bench for Lesson 23 (GENU-Flex V1)
 *
 * Smoothly interpolates all 17 V1 IoT hardware components between:
 * - 'exploded': Multi-tier 3D architectural explosion with translucent subsystem plates & vertical drop guides
 * - 'wiring':   Flat organized electronics workbench showing every board, pin header, and color-coded jumper wire
 *
 * Includes interactive 3D controls (power slide switch, emergency release lever, calibration button,
 * 12-level AS5600 coaxial magnet dial) and live OLED / LED / fault state feedback.
 */

import { type MutableRefObject, useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { useSimulatorStore } from '../../../store/useSimulatorStore.ts'
import {
  GENUFLEX_V1_PARTS,
  type GenuFlexV1BoardPartId,
  type GenuFlexV1BoardPartMeta,
  type GenuFlexV1LayoutMode,
} from './genuFlexV1Layout.ts'
import { type GenuFlexTextureBundle, renderGenuFlexOledCanvas } from './genuFlexTextures.ts'

function buildResistorLathe(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -0.22),
    new THREE.Vector2(0.06, -0.22),
    new THREE.Vector2(0.078, -0.17),
    new THREE.Vector2(0.078, -0.11),
    new THREE.Vector2(0.064, -0.08),
    new THREE.Vector2(0.064, 0.08),
    new THREE.Vector2(0.078, 0.11),
    new THREE.Vector2(0.078, 0.17),
    new THREE.Vector2(0.06, 0.22),
    new THREE.Vector2(0.001, 0.22),
  ]
  const geo = new THREE.LatheGeometry(pts, 16)
  geo.rotateZ(Math.PI / 2)
  return geo
}

function PartHalo({ active, radius = 0.62 }: { active: boolean; radius?: number }) {
  const ref = useRef<THREE.Mesh | null>(null)
  useEffect(() => {
    ref.current?.layers.set(1)
  }, [])
  if (!active) return null
  return (
    <mesh ref={ref} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[radius, radius + 0.065, 28]} />
      <meshBasicMaterial color="#f86b1d" side={THREE.DoubleSide} transparent opacity={0.92} depthWrite={false} />
    </mesh>
  )
}

function AnimatedV1Part({
  meta,
  mode,
  partRefs,
  selectedBoardPartId,
  onSelectBoardPart,
  onCustomClick,
  children,
}: {
  meta: GenuFlexV1BoardPartMeta
  mode: GenuFlexV1LayoutMode
  partRefs: MutableRefObject<Map<GenuFlexV1BoardPartId, THREE.Group>>
  selectedBoardPartId: GenuFlexV1BoardPartId | null
  onSelectBoardPart: (partId: GenuFlexV1BoardPartId) => void
  onCustomClick?: () => void
  children: React.ReactNode
}) {
  const grpRef = useRef<THREE.Group | null>(null)
  const targetPos = useRef(new THREE.Vector3())
  const targetRot = useRef(new THREE.Euler())

  useEffect(() => {
    const grp = grpRef.current
    const map = partRefs.current
    if (!grp) return
    map.set(meta.id, grp)
    const init = meta.views[mode]
    grp.position.set(...init.pos)
    grp.rotation.set(...(init.rot ?? [0, 0, 0]))
    const sc = init.scale ?? 1
    grp.scale.set(sc, sc, sc)
    return () => {
      if (map.get(meta.id) === grp) map.delete(meta.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta.id, partRefs])

  useFrame((_, rawDelta) => {
    const grp = grpRef.current
    if (!grp) return
    const dt = Math.min(rawDelta, 0.05)
    const k = 1 - Math.exp(-10 * dt)
    const spec = meta.views[mode]
    targetPos.current.set(...spec.pos)
    targetRot.current.set(...(spec.rot ?? [0, 0, 0]))
    grp.position.lerp(targetPos.current, k)
    grp.rotation.x = THREE.MathUtils.lerp(grp.rotation.x, targetRot.current.x, k)
    grp.rotation.y = THREE.MathUtils.lerp(grp.rotation.y, targetRot.current.y, k)
    grp.rotation.z = THREE.MathUtils.lerp(grp.rotation.z, targetRot.current.z, k)
    const ns = THREE.MathUtils.lerp(grp.scale.x, spec.scale ?? 1, k)
    grp.scale.set(ns, ns, ns)
  })

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    onCustomClick?.()
    onSelectBoardPart(meta.id)
    useSimulatorStore.getState().setGenuFlexWearSelectedPart(meta.wearPartId)
  }

  return (
    <group ref={grpRef} name={`v1-part-${meta.id}`} onClick={handleClick}>
      {children}
      <PartHalo active={selectedBoardPartId === meta.id} radius={meta.id === 'v1-esp32' ? 0.64 : 0.56} />
    </group>
  )
}

/** Translucent workbench zone outlines on the drafting floor + vertical exploded drop guides */
function SubsystemWorkbenchZones({ mode }: { mode: GenuFlexV1LayoutMode }) {
  const zones: Array<{
    id: string
    pos: [number, number, number]
    size: [number, number]
    color: string
  }> = [
    { id: 'power', pos: [-2.82, 0.012, 0.16], size: [2.75, 4.95], color: '#dc2626' },
    { id: 'core', pos: [0.42, 0.012, -0.08], size: [2.95, 2.35], color: '#4f46e5' },
    { id: 'io', pos: [0.15, 0.012, -1.72], size: [2.85, 0.88], color: '#16a34a' },
    { id: 'safety', pos: [0.18, 0.012, 2.12], size: [2.85, 0.95], color: '#9333ea' },
    { id: 'i2c', pos: [3.1, 0.012, 0.06], size: [1.85, 5.15], color: '#ea580c' },
  ]

  const explodedGuides = useMemo(() => {
    if (mode !== 'exploded') return []
    return GENUFLEX_V1_PARTS.filter((p) => p.views.exploded.pos[1] > 0.6).map((p) => ({
      id: p.id,
      x: p.views.exploded.pos[0],
      y: p.views.exploded.pos[1],
      z: p.views.exploded.pos[2],
    }))
  }, [mode])

  return (
    <group name="v1-workbench-zones">
      {zones.map((z) => (
        <group key={z.id} position={z.pos}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={z.size} />
            <meshBasicMaterial color={z.color} transparent opacity={mode === 'wiring' ? 0.065 : 0.04} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0, 0.001, 4]} />
            <meshBasicMaterial visible={false} />
          </mesh>
          {/* Thin perimeter accent strips */}
          <mesh position={[0, 0.004, -z.size[1] / 2]}>
            <boxGeometry args={[z.size[0], 0.006, 0.025]} />
            <meshBasicMaterial color={z.color} transparent opacity={0.38} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.004, z.size[1] / 2]}>
            <boxGeometry args={[z.size[0], 0.006, 0.025]} />
            <meshBasicMaterial color={z.color} transparent opacity={0.38} depthWrite={false} />
          </mesh>
          <mesh position={[-z.size[0] / 2, 0.004, 0]}>
            <boxGeometry args={[0.025, 0.006, z.size[1]]} />
            <meshBasicMaterial color={z.color} transparent opacity={0.38} depthWrite={false} />
          </mesh>
          <mesh position={[z.size[0] / 2, 0.004, 0]}>
            <boxGeometry args={[0.025, 0.006, z.size[1]]} />
            <meshBasicMaterial color={z.color} transparent opacity={0.38} depthWrite={false} />
          </mesh>
        </group>
      ))}

      {/* Subtle vertical alignment posts in 3D Exploded mode */}
      {explodedGuides.map((g) => (
        <group key={g.id} position={[g.x, 0, g.z]}>
          <mesh position={[0, g.y / 2, 0]}>
            <cylinderGeometry args={[0.007, 0.007, g.y, 6]} />
            <meshBasicMaterial color="#64748b" transparent opacity={0.28} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.07, 14]} />
            <meshBasicMaterial color="#64748b" transparent opacity={0.25} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export function GenuFlexV1ExplodedAssembly({
  mode,
  textures,
  partRefs,
  selectedBoardPartId,
  onSelectBoardPart,
}: {
  mode: GenuFlexV1LayoutMode
  textures: GenuFlexTextureBundle
  partRefs: MutableRefObject<Map<GenuFlexV1BoardPartId, THREE.Group>>
  selectedBoardPartId: GenuFlexV1BoardPartId | null
  onSelectBoardPart: (partId: GenuFlexV1BoardPartId) => void
}) {
  const gf = useSimulatorStore((s) => s.genuFlex)
  const resistorBodyGeo = useMemo(() => buildResistorLathe(), [])
  useEffect(() => () => resistorBodyGeo.dispose(), [resistorBodyGeo])

  const lastOledKeyRef = useRef('')
  const magnetSpinRef = useRef<THREE.Group | null>(null)
  const emergLeverRef = useRef<THREE.Group | null>(null)
  const emergLedMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const hallLedMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const statusLedMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const statusHaloRef = useRef<THREE.Sprite | null>(null)
  const statusHaloMatRef = useRef<THREE.SpriteMaterial | null>(null)
  const calibCapRef = useRef<THREE.Mesh | null>(null)

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const curGf = useSimulatorStore.getState().genuFlex
    const t = state.clock.elapsedTime

    // Live OLED redraw
    const oledKey = `${curGf.oled.powered}|${curGf.oled.present}|${curGf.oled.statusBadge}|${curGf.oled.lines.join('|')}`
    if (oledKey !== lastOledKeyRef.current) {
      lastOledKeyRef.current = oledKey
      renderGenuFlexOledCanvas(textures.oledCtx, textures.oledTexture, curGf.oled)
    }

    // Coaxial AS5600 magnet spin (30° per level)
    if (magnetSpinRef.current) {
      const targetRad = ((curGf.groundTruth.resistanceLevel - 1) * 30 * Math.PI) / 180
      magnetSpinRef.current.rotation.y = THREE.MathUtils.lerp(
        magnetSpinRef.current.rotation.y,
        -targetRad,
        1 - Math.exp(-14 * dt),
      )
    }

    // Emergency release lever pivot & pulsing alert LED
    if (emergLeverRef.current) {
      const triggered = curGf.faults.emergencyRelease
      emergLeverRef.current.rotation.z = THREE.MathUtils.lerp(
        emergLeverRef.current.rotation.z,
        triggered ? 0.55 : 0,
        1 - Math.exp(-16 * dt),
      )
    }
    if (emergLedMatRef.current) {
      const triggered = curGf.powerOn && curGf.faults.emergencyRelease
      const pulse = 0.6 + 0.4 * Math.sin(t * 10)
      emergLedMatRef.current.color.set(triggered ? '#ff3b30' : '#641e1e')
      emergLedMatRef.current.emissive.set(triggered ? '#ef4444' : '#000000')
      emergLedMatRef.current.emissiveIntensity = triggered ? 1.4 + pulse * 1.3 : 0
    }

    // Hall Detent A3144 LED
    if (hallLedMatRef.current) {
      if (!curGf.powerOn) {
        hallLedMatRef.current.color.set('#1e3a5f')
        hallLedMatRef.current.emissive.set('#000000')
        hallLedMatRef.current.emissiveIntensity = 0
      } else if (curGf.faults.resistanceNotLocked) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 9)
        hallLedMatRef.current.color.set('#f59e0b')
        hallLedMatRef.current.emissive.set('#f59e0b')
        hallLedMatRef.current.emissiveIntensity = 0.7 + pulse * 1.6
      } else {
        hallLedMatRef.current.color.set('#38bdf8')
        hallLedMatRef.current.emissive.set('#0ea5e9')
        hallLedMatRef.current.emissiveIntensity = 1.6
      }
    }

    // Status LED (GPIO6)
    if (statusLedMatRef.current) {
      const lit = curGf.powerOn && curGf.statusLedOn
      statusLedMatRef.current.color.set(lit ? curGf.statusLedColor : '#334155')
      statusLedMatRef.current.emissive.set(lit ? curGf.statusLedColor : '#000000')
      statusLedMatRef.current.emissiveIntensity = lit ? 2.1 : 0
    }
    if (statusHaloRef.current && statusHaloMatRef.current) {
      const lit = curGf.powerOn && curGf.statusLedOn
      statusHaloRef.current.visible = lit
      if (lit) {
        statusHaloMatRef.current.color.set(curGf.statusLedColor)
        statusHaloMatRef.current.opacity = 0.55
      }
    }

    // Calibration button depression
    if (calibCapRef.current) {
      const pressed = curGf.calibButtonPressed || curGf.calibratingRemainingMs > 650
      calibCapRef.current.position.y = THREE.MathUtils.lerp(
        calibCapRef.current.position.y,
        pressed ? 0.13 : 0.18,
        1 - Math.exp(-20 * dt),
      )
    }
  })

  const partById = useMemo(
    () => new Map<GenuFlexV1BoardPartId, GenuFlexV1BoardPartMeta>(GENUFLEX_V1_PARTS.map((p) => [p.id, p])),
    [],
  )

  const thighImuOk = gf.powerOn && !gf.faults.thighImuDisconnected && !gf.faults.ad0AddressConflict
  const shinImuOk = gf.powerOn && !gf.faults.shinImuDisconnected && !gf.faults.ad0AddressConflict

  return (
    <group name="genuflex-v1-exploded-root">
      <SubsystemWorkbenchZones mode={mode} />

      {/* 1. ESP32-C3 Super Mini (V1 Pin Silkscreen) */}
      <AnimatedV1Part
        meta={partById.get('v1-esp32')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
      >
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.08, 1.12]} />
          <meshStandardMaterial color="#1b2434" roughness={0.46} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.082, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.88, 1.08]} />
          <meshStandardMaterial map={textures.esp32C3V1Top} roughness={0.44} />
        </mesh>
        {/* USB-C receptacle */}
        <mesh position={[0, 0.12, -0.52]} castShadow>
          <boxGeometry args={[0.28, 0.1, 0.16]} />
          <meshStandardMaterial color="#cfd6df" metalness={0.84} roughness={0.24} />
        </mesh>
        {/* RF Shield QFN */}
        <mesh position={[0, 0.11, 0.02]} castShadow>
          <boxGeometry args={[0.36, 0.07, 0.36]} />
          <meshStandardMaterial color="#cfd6df" metalness={0.82} roughness={0.26} />
        </mesh>
        {/* Ceramic antenna */}
        <mesh position={[0, 0.1, 0.44]}>
          <boxGeometry args={[0.22, 0.055, 0.1]} />
          <meshStandardMaterial color="#dc4a38" roughness={0.42} />
        </mesh>
        {/* 16 Gold header pins */}
        {Array.from({ length: 8 }).map((_, i) => {
          const z = -0.44 + i * 0.125
          return (
            <group key={i}>
              <mesh position={[-0.39, 0.1, z]}>
                <cylinderGeometry args={[0.02, 0.02, 0.12, 8]} />
                <meshStandardMaterial color="#d8ab4e" metalness={0.84} roughness={0.24} />
              </mesh>
              <mesh position={[0.39, 0.1, z]}>
                <cylinderGeometry args={[0.02, 0.02, 0.12, 8]} />
                <meshStandardMaterial color="#d8ab4e" metalness={0.84} roughness={0.24} />
              </mesh>
            </group>
          )
        })}
      </AnimatedV1Part>

      {/* 2. 4-Channel 3.3V I2C Distribution Hub */}
      <AnimatedV1Part
        meta={partById.get('v1-i2c-hub')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
      >
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.08, 0.08, 0.96]} />
          <meshStandardMaterial color="#3730a3" roughness={0.46} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0.082, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.04, 0.92]} />
          <meshStandardMaterial map={textures.i2cHubTop} roughness={0.46} />
        </mesh>
        {/* Left Trunk IN JST shroud */}
        <mesh position={[-0.44, 0.11, 0]} castShadow>
          <boxGeometry args={[0.14, 0.1, 0.56]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.38} />
        </mesh>
        {/* Right 3 Branch shrouds (P1, P2, P3) */}
        {[-0.25, 0.01, 0.27].map((z, idx) => (
          <mesh key={idx} position={[0.44, 0.11, z]} castShadow>
            <boxGeometry args={[0.14, 0.1, 0.2]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.38} />
          </mesh>
        ))}
        {/* Front P4 OLED shroud */}
        <mesh position={[0, 0.11, 0.42]} castShadow>
          <boxGeometry args={[0.4, 0.1, 0.12]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.38} />
        </mesh>
        {/* Power LED */}
        <mesh position={[0, 0.1, -0.26]}>
          <boxGeometry args={[0.07, 0.04, 0.05]} />
          <meshStandardMaterial
            color={gf.powerOn ? '#4ade80' : '#14532d'}
            emissive="#22c55e"
            emissiveIntensity={gf.powerOn ? 1.8 : 0.1}
          />
        </mesh>
      </AnimatedV1Part>

      {/* 3. MPU6050 Thigh (0x68, AD0 → GND) */}
      <AnimatedV1Part
        meta={partById.get('v1-mpu-thigh')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
      >
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.075, 0.7]} />
          <meshStandardMaterial color="#185499" roughness={0.46} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.88, 0.66]} />
          <meshStandardMaterial map={textures.mpu6050ThighTop} roughness={0.48} />
        </mesh>
        <mesh position={[0, 0.105, -0.04]} castShadow>
          <boxGeometry args={[0.22, 0.055, 0.22]} />
          <meshStandardMaterial color="#181c26" roughness={0.42} />
        </mesh>
        <mesh position={[-0.28, 0.1, 0.06]}>
          <boxGeometry args={[0.07, 0.04, 0.05]} />
          <meshStandardMaterial
            color={thighImuOk ? '#4ade80' : '#ef4444'}
            emissive={thighImuOk ? '#22c55e' : '#ef4444'}
            emissiveIntensity={gf.powerOn ? 1.8 : 0.1}
          />
        </mesh>
        {[-0.36, -0.22, -0.08, 0.06, 0.24].map((x, idx) => (
          <mesh key={idx} position={[x, 0.1, 0.28]}>
            <cylinderGeometry args={[0.02, 0.02, 0.12, 8]} />
            <meshStandardMaterial color="#d8ab4e" metalness={0.85} roughness={0.22} />
          </mesh>
        ))}
      </AnimatedV1Part>

      {/* 4. MPU6050 Shin (0x69, AD0 → 3.3V) */}
      <AnimatedV1Part
        meta={partById.get('v1-mpu-shin')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
      >
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.075, 0.7]} />
          <meshStandardMaterial color="#185499" roughness={0.46} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.88, 0.66]} />
          <meshStandardMaterial map={textures.mpu6050ShinTop} roughness={0.48} />
        </mesh>
        <mesh position={[0, 0.105, -0.04]} castShadow>
          <boxGeometry args={[0.22, 0.055, 0.22]} />
          <meshStandardMaterial color="#181c26" roughness={0.42} />
        </mesh>
        <mesh position={[-0.28, 0.1, 0.06]}>
          <boxGeometry args={[0.07, 0.04, 0.05]} />
          <meshStandardMaterial
            color={shinImuOk ? '#4ade80' : '#ef4444'}
            emissive={shinImuOk ? '#22c55e' : '#ef4444'}
            emissiveIntensity={gf.powerOn ? 1.8 : 0.1}
          />
        </mesh>
        {[-0.36, -0.22, -0.08, 0.06, 0.24].map((x, idx) => (
          <mesh key={idx} position={[x, 0.1, 0.28]}>
            <cylinderGeometry args={[0.02, 0.02, 0.12, 8]} />
            <meshStandardMaterial color="#d8ab4e" metalness={0.85} roughness={0.22} />
          </mesh>
        ))}
      </AnimatedV1Part>

      {/* 5. AS5600 Magnetic Rotary (0x36) + Rotating Coaxial Diametric Magnet (clickable to step levels 1-12!) */}
      <AnimatedV1Part
        meta={partById.get('v1-as5600')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
        onCustomClick={() => {
          const st = useSimulatorStore.getState()
          const nextLvl = (st.genuFlex.groundTruth.resistanceLevel % 12) + 1
          st.setGenuFlexResistanceLevel(nextLvl)
        }}
      >
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.88, 0.075, 0.88]} />
          <meshStandardMaterial color="#eef2f6" roughness={0.44} metalness={0.05} />
        </mesh>
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.84, 0.84]} />
          <meshStandardMaterial map={textures.as5600Top} roughness={0.46} />
        </mesh>
        <mesh position={[0, 0.105, -0.04]} castShadow>
          <boxGeometry args={[0.2, 0.055, 0.24]} />
          <meshStandardMaterial color="#1a202c" roughness={0.42} />
        </mesh>
        {/* Coaxial Red/Blue Diametric Magnet hovering 1.5 mm above IC */}
        <group ref={magnetSpinRef} position={[0, 0.28, -0.04]}>
          <mesh>
            <cylinderGeometry args={[0.17, 0.17, 0.09, 20, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color="#dc4a38" metalness={0.35} roughness={0.32} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.17, 0.17, 0.09, 20, 1, false, Math.PI, Math.PI]} />
            <meshStandardMaterial color="#2d70c4" metalness={0.35} roughness={0.32} />
          </mesh>
          <mesh position={[0.07, 0.052, 0]}>
            <boxGeometry args={[0.12, 0.012, 0.032]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </mesh>
        </group>
        {[-0.28, -0.14, 0, 0.14, 0.28].map((x, idx) => (
          <mesh key={idx} position={[x, 0.1, 0.34]}>
            <cylinderGeometry args={[0.02, 0.02, 0.12, 8]} />
            <meshStandardMaterial color="#d8ab4e" metalness={0.85} roughness={0.22} />
          </mesh>
        ))}
      </AnimatedV1Part>

      {/* 6. OLED SSD1306 0.96" Display (0x3C) */}
      <AnimatedV1Part
        meta={partById.get('v1-oled')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
      >
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.98, 0.08, 0.98]} />
          <meshStandardMaterial color="#1d3557" roughness={0.46} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.095, 0.05]} castShadow>
          <boxGeometry args={[0.88, 0.045, 0.58]} />
          <meshStandardMaterial color="#0f172a" roughness={0.36} />
        </mesh>
        <mesh position={[0, 0.12, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.82, 0.48]} />
          <meshBasicMaterial map={textures.oledTexture} toneMapped={false} />
        </mesh>
        {[-0.21, -0.07, 0.07, 0.21].map((x, idx) => (
          <mesh key={idx} position={[x, 0.1, -0.44]}>
            <cylinderGeometry args={[0.02, 0.02, 0.12, 8]} />
            <meshStandardMaterial color="#d8ab4e" metalness={0.85} roughness={0.22} />
          </mesh>
        ))}
      </AnimatedV1Part>

      {/* 7. Li-Po 3.7V 1000mAh Pouch Cell */}
      <AnimatedV1Part
        meta={partById.get('v1-lipo')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
      >
        <mesh position={[0, 0.085, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.18, 0.16, 0.74]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.58} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.167, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.14, 0.7]} />
          <meshStandardMaterial map={textures.lipoPouchTop} roughness={0.42} />
        </mesh>
        {/* Red (+) and Black (−) tabs */}
        <mesh position={[0.6, 0.1, -0.16]}>
          <boxGeometry args={[0.1, 0.04, 0.08]} />
          <meshStandardMaterial color="#dc2626" roughness={0.4} />
        </mesh>
        <mesh position={[0.6, 0.1, 0.16]}>
          <boxGeometry args={[0.1, 0.04, 0.08]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} />
        </mesh>
      </AnimatedV1Part>

      {/* 8. Protected TP4056 USB-C Charger + DW01A */}
      <AnimatedV1Part
        meta={partById.get('v1-tp4056')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
      >
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.075, 0.56]} />
          <meshStandardMaterial color="#1b4f8a" roughness={0.46} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.88, 0.52]} />
          <meshStandardMaterial map={textures.tp4056Top} roughness={0.48} />
        </mesh>
        {/* USB-C Port on rear edge */}
        <mesh position={[0, 0.11, -0.25]} castShadow>
          <boxGeometry args={[0.24, 0.085, 0.14]} />
          <meshStandardMaterial color="#cfd6df" metalness={0.84} roughness={0.24} />
        </mesh>
        {/* Charge LED */}
        <mesh position={[-0.24, 0.1, -0.04]}>
          <boxGeometry args={[0.07, 0.04, 0.05]} />
          <meshStandardMaterial
            color={gf.usbCharging ? '#f87171' : '#334155'}
            emissive={gf.usbCharging ? '#ef4444' : '#000000'}
            emissiveIntensity={gf.usbCharging ? 1.8 : 0}
          />
        </mesh>
      </AnimatedV1Part>

      {/* 9. Main Power Slide Switch (clickable to toggle power!) */}
      <AnimatedV1Part
        meta={partById.get('v1-switch')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
        onCustomClick={() => {
          const st = useSimulatorStore.getState()
          st.setGenuFlexPower(!st.genuFlex.powerOn)
        }}
      >
        <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.52, 0.14, 0.28]} />
          <meshStandardMaterial color="#273449" roughness={0.48} metalness={0.3} />
        </mesh>
        {/* Movable orange/slate toggle nub */}
        <mesh position={[gf.powerOn ? 0.1 : -0.1, 0.19, 0]} castShadow>
          <boxGeometry args={[0.14, 0.12, 0.14]} />
          <meshStandardMaterial color={gf.powerOn ? '#22c55e' : '#ef4444'} roughness={0.4} />
        </mesh>
      </AnimatedV1Part>

      {/* 10. 3.3V Buck-Boost Regulator */}
      <AnimatedV1Part
        meta={partById.get('v1-buck-boost')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
      >
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.96, 0.075, 0.56]} />
          <meshStandardMaterial color="#1b6b58" roughness={0.46} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.92, 0.52]} />
          <meshStandardMaterial map={textures.buckBoostTop} roughness={0.48} />
        </mesh>
        {/* Power Inductor */}
        <mesh position={[0, 0.14, 0]} castShadow>
          <boxGeometry args={[0.26, 0.12, 0.26]} />
          <meshStandardMaterial color="#272c38" roughness={0.5} metalness={0.2} />
        </mesh>
      </AnimatedV1Part>

      {/* 11. Decoupling Capacitors (100 µF Electrolytic + 0.1 µF Ceramic) */}
      <AnimatedV1Part
        meta={partById.get('v1-caps')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
      >
        {/* Small carrier pad */}
        <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.64, 0.06, 0.52]} />
          <meshStandardMaterial color="#334155" roughness={0.52} />
        </mesh>
        {/* 100 µF Radial Electrolytic Can */}
        <mesh position={[-0.12, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 0.36, 20]} />
          <meshStandardMaterial color="#1e3a5f" roughness={0.36} metalness={0.22} />
        </mesh>
        <mesh position={[-0.12, 0.422, 0]}>
          <cylinderGeometry args={[0.135, 0.135, 0.015, 20]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
        </mesh>
        {/* 0.1 µF Yellow Ceramic Disc Cap */}
        <mesh position={[0.16, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.095, 0.095, 0.055, 16]} />
          <meshStandardMaterial color="#eab308" roughness={0.42} />
        </mesh>
      </AnimatedV1Part>

      {/* 12. VBAT 100kΩ / 100kΩ Voltage Divider Module (GPIO0) */}
      <AnimatedV1Part
        meta={partById.get('v1-vbat-div')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
      >
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.075, 0.56]} />
          <meshStandardMaterial color="#0f766e" roughness={0.46} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.68, 0.52]} />
          <meshStandardMaterial map={textures.vbatDividerTop} roughness={0.48} />
        </mesh>
        {[-0.08, 0.08].map((x, idx) => (
          <mesh key={idx} position={[x, 0.105, 0.02]}>
            <boxGeometry args={[0.09, 0.045, 0.18]} />
            <meshStandardMaterial color="#1e293b" roughness={0.42} />
          </mesh>
        ))}
      </AnimatedV1Part>

      {/* 13. Emergency Release Micro-Switch Lever (GPIO2 — clickable!) */}
      <AnimatedV1Part
        meta={partById.get('v1-emerg-sw')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
        onCustomClick={() => {
          const st = useSimulatorStore.getState()
          st.updateGenuFlexFaults({ emergencyRelease: !st.genuFlex.faults.emergencyRelease })
        }}
      >
        <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.14, 0.48]} />
          <meshStandardMaterial color="#991b1b" roughness={0.44} />
        </mesh>
        <group ref={emergLeverRef} position={[-0.12, 0.16, 0]}>
          <mesh position={[0.14, 0.04, 0]} rotation={[0, 0, 0.18]} castShadow>
            <boxGeometry args={[0.42, 0.06, 0.14]} />
            <meshStandardMaterial color="#ef4444" roughness={0.34} />
          </mesh>
          <mesh position={[0.34, 0.08, 0]}>
            <sphereGeometry args={[0.055, 14, 12]} />
            <meshStandardMaterial color="#fef2f2" roughness={0.35} />
          </mesh>
        </group>
        <mesh position={[0.18, 0.155, 0.14]}>
          <sphereGeometry args={[0.05, 14, 12]} />
          <meshStandardMaterial ref={emergLedMatRef} color="#641e1e" emissive="#000000" emissiveIntensity={0} />
        </mesh>
      </AnimatedV1Part>

      {/* 14. A3144 Hall Detent Lock Sensor (GPIO3) */}
      <AnimatedV1Part
        meta={partById.get('v1-hall-detent')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
      >
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.075, 0.56]} />
          <meshStandardMaterial color="#1e293b" roughness={0.46} />
        </mesh>
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.64, 0.52]} />
          <meshStandardMaterial map={textures.hallDetentTop} roughness={0.48} />
        </mesh>
        {/* A3144 TO-92 sensing head */}
        <mesh position={[0, 0.14, 0.24]} castShadow>
          <boxGeometry args={[0.16, 0.14, 0.09]} />
          <meshStandardMaterial color="#0f172a" roughness={0.38} />
        </mesh>
        {/* Lock Status LED */}
        <mesh position={[0.2, 0.12, 0.08]}>
          <sphereGeometry args={[0.048, 14, 12]} />
          <meshStandardMaterial ref={hallLedMatRef} color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.6} />
        </mesh>
      </AnimatedV1Part>

      {/* 15. 0° Calibration Push Button (GPIO10 — clickable!) */}
      <AnimatedV1Part
        meta={partById.get('v1-calib-btn')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
        onCustomClick={() => useSimulatorStore.getState().triggerGenuFlexCalibration()}
      >
        <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.48, 0.12, 0.48]} />
          <meshStandardMaterial color="#1f2937" roughness={0.5} />
        </mesh>
        <mesh ref={calibCapRef} position={[0, 0.18, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.16, 0.12, 20]} />
          <meshStandardMaterial color="#f86b1d" roughness={0.4} />
        </mesh>
      </AnimatedV1Part>

      {/* 16. 220 Ω Axial Resistor */}
      <AnimatedV1Part
        meta={partById.get('v1-res-220')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
      >
        <mesh position={[0, 0.1, 0]} geometry={resistorBodyGeo} castShadow>
          <meshStandardMaterial color="#e0c597" roughness={0.54} />
        </mesh>
        {/* Color bands: Red, Red, Brown, Gold (220 Ω) */}
        {[
          [-0.1, '#dc2626'],
          [-0.03, '#dc2626'],
          [0.04, '#78350f'],
          [0.12, '#d8ab4e'],
        ].map(([x, col], idx) => (
          <mesh key={idx} position={[Number(x), 0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.068, 0.068, 0.032, 14]} />
            <meshStandardMaterial color={String(col)} roughness={0.45} />
          </mesh>
        ))}
        {/* Wire leads */}
        <mesh position={[-0.28, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.015, 0.015, 0.18, 8]} />
          <meshStandardMaterial color="#cfd6df" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0.28, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.015, 0.015, 0.18, 8]} />
          <meshStandardMaterial color="#cfd6df" metalness={0.85} roughness={0.22} />
        </mesh>
      </AnimatedV1Part>

      {/* 17. 5mm Status LED (GPIO6) */}
      <AnimatedV1Part
        meta={partById.get('v1-status-led')!}
        mode={mode}
        partRefs={partRefs}
        selectedBoardPartId={selectedBoardPartId}
        onSelectBoardPart={onSelectBoardPart}
      >
        <mesh position={[0, 0.07, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.16, 0.1, 18]} />
          <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.11, 0.16, 18]} />
          <meshStandardMaterial ref={statusLedMatRef} color="#22c55e" emissive="#22c55e" emissiveIntensity={1.6} />
        </mesh>
        <mesh position={[0, 0.28, 0]}>
          <sphereGeometry args={[0.11, 18, 14]} />
          <meshStandardMaterial
            color={gf.powerOn && gf.statusLedOn ? gf.statusLedColor : '#334155'}
            emissive={gf.powerOn && gf.statusLedOn ? gf.statusLedColor : '#000000'}
            emissiveIntensity={gf.powerOn && gf.statusLedOn ? 2.1 : 0}
          />
        </mesh>
        <sprite ref={statusHaloRef} position={[0, 0.28, 0]} scale={[0.55, 0.55, 1]}>
          <spriteMaterial
            ref={statusHaloMatRef}
            map={textures.glowSprite}
            color="#22c55e"
            transparent
            opacity={0.5}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      </AnimatedV1Part>
    </group>
  )
}

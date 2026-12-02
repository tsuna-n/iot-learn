/**
 * GenuFlexModels — Detailed Reusable Procedural 3D Hardware & Articulated Human Leg Models
 *
 * Includes accurate miniature electronic & mechanical components (zero generic placeholder boxes):
 * - ESP32-C3 Super Mini 16-pin (USB-C, QFN chip, ceramic antenna, BOOT/RST, gold headers, silkscreen)
 * - Dual MPU6050 GY-521 modules (Thigh 0x68 + Shin 0x69, blue PCB, QFN-24, 8-pin header, LED, X/Y/Z triads)
 * - AS5600 magnetic rotary sensor breakout (0x36, SOIC-8 centered IC, concentric target, 5-pin header)
 * - Diametrically magnetized N52 magnet (distinct red North / blue South split cylinder rotating coaxially)
 * - OLED SSD1306 0.96" display with real-time readable dynamic CanvasTexture
 * - 6×6 mm Tactile Calibration Push Button (GPIO3, clickable in 3D)
 * - 5 mm Status LED (GPIO6, state-machine emissive & halo)
 * - Axial 1/4W color-banded Resistors (220 Ω, 2× 100 kΩ) + 100 µF Electrolytic & 0.1 µF Ceramic Capacitors
 * - 18650 Lithium-Ion Battery + Cradle, Protected TP4056 USB-C + DW01A, 3.3V Buck-Boost, 2-pin Slide Switch
 * - 3D-Printed Enclosure (155 × 38 × 42 mm aspect proportions) with OLED window & cutouts
 * - 12-Level Mechanical Resistance Adjustment Knob (clickable, rotates 30°/step with magnet)
 * - Articulated Human Leg (Thigh, Patellar Knee Joint, Lower Leg/Shin, Foot) + Knee Rehab Frame & Straps
 *   with DIRECT 3D POINTER DRAGGING on the lower leg to bend/extend the knee interactively!
 */

import { type MutableRefObject, useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { useSimulatorStore } from '../../../store/useSimulatorStore.ts'
import type { GenuFlexViewMode } from '../../../engine/genuFlexSim.ts'
import {
  GENUFLEX_PARTS,
  KNEE_PIVOT,
  type GenuFlexPartId,
  type GenuFlexPartMeta,
} from './genuFlexLayout.ts'
import { type GenuFlexTextureBundle, renderGenuFlexOledCanvas } from './genuFlexTextures.ts'

interface SharedGenuAssets {
  resistorBodyGeo: THREE.LatheGeometry
  resistorLeadGeo: THREE.CylinderGeometry
  pinGoldGeo: THREE.CylinderGeometry
  goldMat: THREE.MeshStandardMaterial
  silverMat: THREE.MeshStandardMaterial
  darkMetalMat: THREE.MeshStandardMaterial
  anodizedAluMat: THREE.MeshStandardMaterial
  icEpoxyMat: THREE.MeshStandardMaterial
  ceramicMat: THREE.MeshStandardMaterial
  strapMat: THREE.MeshStandardMaterial
  skinMat: THREE.MeshStandardMaterial
  skinGhostMat: THREE.MeshStandardMaterial
  plaCreamMat: THREE.MeshStandardMaterial
  plaGhostMat: THREE.MeshStandardMaterial
  plaSlateMat: THREE.MeshStandardMaterial
  dispose: () => void
}

function buildResistorLathe(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -0.24),
    new THREE.Vector2(0.064, -0.24),
    new THREE.Vector2(0.082, -0.19),
    new THREE.Vector2(0.082, -0.13),
    new THREE.Vector2(0.068, -0.09),
    new THREE.Vector2(0.068, 0.09),
    new THREE.Vector2(0.082, 0.13),
    new THREE.Vector2(0.082, 0.19),
    new THREE.Vector2(0.064, 0.24),
    new THREE.Vector2(0.001, 0.24),
  ]
  const geo = new THREE.LatheGeometry(pts, 18)
  geo.rotateZ(Math.PI / 2)
  return geo
}

function createSharedGenuAssets(): SharedGenuAssets {
  const resistorBodyGeo = buildResistorLathe()
  const resistorLeadGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.2, 8)
  resistorLeadGeo.rotateZ(Math.PI / 2)
  const pinGoldGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8)

  const goldMat = new THREE.MeshStandardMaterial({ color: '#d8ab4e', metalness: 0.84, roughness: 0.24 })
  const silverMat = new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.84, roughness: 0.24 })
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#3b4658', metalness: 0.72, roughness: 0.34 })
  const anodizedAluMat = new THREE.MeshStandardMaterial({ color: '#7a8ea3', metalness: 0.68, roughness: 0.32 })
  const icEpoxyMat = new THREE.MeshStandardMaterial({ color: '#1b202b', metalness: 0.08, roughness: 0.44 })
  const ceramicMat = new THREE.MeshStandardMaterial({ color: '#e0c597', metalness: 0.04, roughness: 0.56 })
  const strapMat = new THREE.MeshStandardMaterial({ color: '#283649', metalness: 0.05, roughness: 0.84 })
  const skinMat = new THREE.MeshStandardMaterial({ color: '#e5cdb5', metalness: 0.02, roughness: 0.68 })
  const skinGhostMat = new THREE.MeshStandardMaterial({
    color: '#d9c6b2',
    metalness: 0.02,
    roughness: 0.65,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  })
  const plaCreamMat = new THREE.MeshStandardMaterial({ color: '#f1e9dc', metalness: 0.03, roughness: 0.64 })
  const plaGhostMat = new THREE.MeshStandardMaterial({
    color: '#efe7da',
    metalness: 0.03,
    roughness: 0.64,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  })
  const plaSlateMat = new THREE.MeshStandardMaterial({ color: '#2b3a4f', metalness: 0.08, roughness: 0.58 })

  return {
    resistorBodyGeo,
    resistorLeadGeo,
    pinGoldGeo,
    goldMat,
    silverMat,
    darkMetalMat,
    anodizedAluMat,
    icEpoxyMat,
    ceramicMat,
    strapMat,
    skinMat,
    skinGhostMat,
    plaCreamMat,
    plaGhostMat,
    plaSlateMat,
    dispose() {
      resistorBodyGeo.dispose()
      resistorLeadGeo.dispose()
      pinGoldGeo.dispose()
      goldMat.dispose()
      silverMat.dispose()
      darkMetalMat.dispose()
      anodizedAluMat.dispose()
      icEpoxyMat.dispose()
      ceramicMat.dispose()
      strapMat.dispose()
      skinMat.dispose()
      skinGhostMat.dispose()
      plaCreamMat.dispose()
      plaGhostMat.dispose()
      plaSlateMat.dispose()
    },
  }
}

/** Animated part container smoothly interpolating between all 6 view transforms */
function AnimatedPartGroup({
  meta,
  viewMode,
  partRefs,
  attachToShin = false,
  children,
}: {
  meta: GenuFlexPartMeta
  viewMode: GenuFlexViewMode
  partRefs: MutableRefObject<Map<GenuFlexPartId, THREE.Group>>
  attachToShin?: boolean
  children: React.ReactNode
}) {
  const grpRef = useRef<THREE.Group | null>(null)
  const targetPos = useRef(new THREE.Vector3())
  const targetRot = useRef(new THREE.Euler())
  const targetScale = useRef(1)

  useEffect(() => {
    const grp = grpRef.current
    const refsMap = partRefs.current
    if (!grp) return
    refsMap.set(meta.id, grp)
    const init = meta.views[viewMode]
    grp.position.set(...init.pos)
    grp.rotation.set(...(init.rot ?? [0, 0, 0]))
    const sc = init.scale ?? 1
    grp.scale.set(sc, sc, sc)
    grp.visible = init.visible !== false
    return () => {
      refsMap.delete(meta.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta.id])

  useFrame((_, rawDelta) => {
    const grp = grpRef.current
    if (!grp) return
    const dt = Math.min(rawDelta, 0.05)
    const k = 1 - Math.exp(-10 * dt)
    const spec = meta.views[viewMode]
    const shouldBeVisible = spec.visible !== false

    if (attachToShin && viewMode !== 'wiring' && viewMode !== 'exploded') {
      // Mount Shin MPU6050 directly onto the rotating lower leg cuff!
      const angleDeg = useSimulatorStore.getState().genuFlex.groundTruth.kneeAngleDeg
      const rad = (angleDeg * Math.PI) / 180
      const dist = 1.28
      const zOff = viewMode === 'sensors' ? 0.84 : 0.76
      targetPos.current.set(
        KNEE_PIVOT[0] + Math.cos(rad) * dist,
        KNEE_PIVOT[1] - Math.sin(rad) * dist,
        zOff,
      )
      targetRot.current.set(Math.PI / 2, 0, -rad)
      targetScale.current = spec.scale ?? 1
      grp.position.lerp(targetPos.current, 0.45)
      grp.rotation.x = THREE.MathUtils.lerp(grp.rotation.x, targetRot.current.x, 0.45)
      grp.rotation.y = THREE.MathUtils.lerp(grp.rotation.y, targetRot.current.y, 0.45)
      grp.rotation.z = THREE.MathUtils.lerp(grp.rotation.z, targetRot.current.z, 0.45)
    } else {
      targetPos.current.set(...spec.pos)
      targetRot.current.set(...(spec.rot ?? [0, 0, 0]))
      targetScale.current = spec.scale ?? 1
      grp.position.lerp(targetPos.current, k)
      grp.rotation.x = THREE.MathUtils.lerp(grp.rotation.x, targetRot.current.x, k)
      grp.rotation.y = THREE.MathUtils.lerp(grp.rotation.y, targetRot.current.y, k)
      grp.rotation.z = THREE.MathUtils.lerp(grp.rotation.z, targetRot.current.z, k)
    }

    const ns = THREE.MathUtils.lerp(grp.scale.x, targetScale.current, k)
    grp.scale.set(ns, ns, ns)
    grp.visible = shouldBeVisible
  })

  const onSelect = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    useSimulatorStore.getState().setGenuFlexSelectedPart(meta.id)
  }

  return (
    <group
      ref={grpRef}
      name={`gf-part-${meta.id}`}
      onClick={onSelect}
      onPointerOver={(e) => {
        e.stopPropagation()
        useSimulatorStore.getState().setGenuFlexHoveredPart(meta.id)
      }}
      onPointerOut={() => {
        if (useSimulatorStore.getState().genuFlexHoveredPart === meta.id) {
          useSimulatorStore.getState().setGenuFlexHoveredPart(null)
        }
      }}
    >
      {children}
    </group>
  )
}

/** Compact local X/Y/Z coordinate axis triad shown on IMUs in Sensors view */
function SensorAxisTriad({ visible }: { visible: boolean }) {
  if (!visible) return null
  return (
    <group position={[0, 0.16, 0]}>
      {/* +X Red */}
      <mesh position={[0.24, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[0.018, 0.018, 0.48, 8]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0.5, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.048, 0.12, 10]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.4} />
      </mesh>
      {/* +Y Green */}
      <mesh position={[0, 0, -0.24]} rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.48, 8]} />
        <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 0, -0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.048, 0.12, 10]} />
        <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.4} />
      </mesh>
      {/* +Z Blue */}
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.48, 8]} />
        <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <coneGeometry args={[0.048, 0.12, 10]} />
        <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={0.4} />
      </mesh>
    </group>
  )
}

/** 1/4W Axial Color-Banded Resistor */
function AxialResistorModel({
  assets,
  bands,
}: {
  assets: SharedGenuAssets
  bands: [string, string, string, string]
}) {
  return (
    <group>
      <mesh geometry={assets.resistorBodyGeo} material={assets.ceramicMat} position={[0, 0.07, 0]} castShadow />
      {bands.map((col, idx) => (
        <mesh key={idx} position={[-0.12 + idx * 0.08, 0.07, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.073, 0.073, 0.026, 14]} />
          <meshStandardMaterial color={col} roughness={0.45} />
        </mesh>
      ))}
      <mesh geometry={assets.resistorLeadGeo} material={assets.silverMat} position={[-0.27, 0.07, 0]} />
      <mesh geometry={assets.resistorLeadGeo} material={assets.silverMat} position={[0.27, 0.07, 0]} />
    </group>
  )
}

/** Articulated Human Leg + Knee Rehab Frame + Straps + Direct 3D Lower-Leg Dragging */
function ArticulatedKneeLegAssembly({
  viewMode,
  assets,
  onLegDragChange,
}: {
  viewMode: GenuFlexViewMode
  assets: SharedGenuAssets
  onLegDragChange: (dragging: boolean) => void
}) {
  const shinPivotRef = useRef<THREE.Group | null>(null)
  const knobMeshRef = useRef<THREE.Group | null>(null)
  const dragActiveRef = useRef(false)
  const dragPlaneRef = useRef(new THREE.Plane(new THREE.Vector3(0, 0, 1), -KNEE_PIVOT[2]))
  const hitPointRef = useRef(new THREE.Vector3())

  const isGhost = viewMode === 'sensors'
  const isExploded = viewMode === 'exploded'
  const legHidden = viewMode === 'wiring'
  const legMaterial = isGhost ? assets.skinGhostMat : assets.skinMat
  const braceAlpha = isGhost ? 0.45 : 1

  useFrame((_, rawDelta) => {
    if (legHidden) return
    const dt = Math.min(rawDelta, 0.05)
    const gf = useSimulatorStore.getState().genuFlex
    if (shinPivotRef.current) {
      const targetRotZ = -(gf.groundTruth.kneeAngleDeg * Math.PI) / 180
      shinPivotRef.current.rotation.z = THREE.MathUtils.lerp(
        shinPivotRef.current.rotation.z,
        targetRotZ,
        1 - Math.exp(-16 * dt),
      )
    }
    if (knobMeshRef.current) {
      const targetKnobZ = -((gf.groundTruth.resistanceLevel - 1) * 30 * Math.PI) / 180
      knobMeshRef.current.rotation.z = THREE.MathUtils.lerp(
        knobMeshRef.current.rotation.z,
        targetKnobZ,
        1 - Math.exp(-14 * dt),
      )
    }
  })

  // Direct 3D Lower-Leg Pointer Drag (works smoothly on desktop mouse & touch!)
  const handleShinPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (viewMode === 'wiring') return
    e.stopPropagation()
    dragActiveRef.current = true
    onLegDragChange(true)
    const st = useSimulatorStore.getState()
    if (st.genuFlex.autoDemoActive) st.setGenuFlexAutoDemo(false)
    ;(e.target as unknown as { setPointerCapture?: (id: number) => void })?.setPointerCapture?.(e.pointerId)
  }

  const handleShinPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!dragActiveRef.current) return
    e.stopPropagation()
    if (e.ray.intersectPlane(dragPlaneRef.current, hitPointRef.current)) {
      const dx = hitPointRef.current.x - KNEE_PIVOT[0]
      const dy = hitPointRef.current.y - KNEE_PIVOT[1]
      // Knee angle = angle below +X horizontal axis (0° = straight +X, 90° = straight down -Y, 135° = back-down)
      let deg = (Math.atan2(-dy, dx) * 180) / Math.PI
      if (deg < -25) deg += 360
      deg = Math.max(0, Math.min(135, deg))
      useSimulatorStore.getState().setGenuFlexKneeAngle(Math.round(deg))
    }
  }

  const handleShinPointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!dragActiveRef.current) return
    e.stopPropagation()
    dragActiveRef.current = false
    onLegDragChange(false)
  }

  if (legHidden) return null

  return (
    <group name="genuflex-leg-and-brace">
      {/* Seated Clinical Rehabilitation Bench Bolster under Thigh */}
      <group position={[-2.15, 1.05, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.96, 0]}>
          <boxGeometry args={[2.15, 0.34, 1.48]} />
          <meshStandardMaterial color="#34465d" roughness={0.78} transparent={isGhost} opacity={isGhost ? 0.25 : 1} />
        </mesh>
        {/* Padded top bolster cushion */}
        <mesh castShadow receiveShadow position={[0, 1.18, 0]}>
          <boxGeometry args={[2.08, 0.16, 1.42]} />
          <meshStandardMaterial color="#4a5f7a" roughness={0.85} transparent={isGhost} opacity={isGhost ? 0.25 : 1} />
        </mesh>
        {/* Sturdy bench legs */}
        {[
          [-0.86, 0.0, -0.56],
          [0.86, 0.0, -0.56],
          [-0.86, 0.0, 0.56],
          [0.86, 0.0, 0.56],
        ].map(([x, y, z], idx) => (
          <mesh key={idx} position={[x, y, z]} castShadow>
            <cylinderGeometry args={[0.075, 0.085, 2.02, 12]} />
            <meshStandardMaterial color="#6e7f93" metalness={0.55} roughness={0.38} transparent={isGhost} opacity={isGhost ? 0.25 : 1} />
          </mesh>
        ))}
      </group>

      {/* UPPER LEG (THIGH) — Fixed on Seated Bench */}
      <group position={[KNEE_PIVOT[0], KNEE_PIVOT[1], KNEE_PIVOT[2]]}>
        {/* Anatomical sculpted thigh (femur segment from knee to hip) */}
        <mesh position={[-1.45, 0.08, 0]} rotation={[0, 0, Math.PI / 2 - 0.03]} material={legMaterial} castShadow={!isGhost}>
          <cylinderGeometry args={[0.52, 0.64, 2.75, 24]} />
        </mesh>
        {/* Hip cap */}
        <mesh position={[-2.82, 0.12, 0]} material={legMaterial} castShadow={!isGhost}>
          <sphereGeometry args={[0.63, 20, 18]} />
        </mesh>
        {/* Anatomical Patellar Knee Joint Sphere */}
        <mesh position={[0, 0, 0]} material={legMaterial} castShadow={!isGhost}>
          <sphereGeometry args={[0.5, 22, 20]} />
        </mesh>

        {/* Upper Brace Frame: Lateral + Medial Anodized Aluminum Uprights */}
        {[-0.58, 0.58].map((zSide, idx) => (
          <mesh
            key={idx}
            position={[-1.25, 0.05, zSide + (isExploded && zSide > 0 ? 0.22 : 0)]}
            castShadow
          >
            <boxGeometry args={[2.35, 0.16, 0.07]} />
            <meshStandardMaterial
              color="#697f96"
              metalness={0.68}
              roughness={0.32}
              transparent={isGhost}
              opacity={braceAlpha}
            />
          </mesh>
        ))}

        {/* Two Contoured Thigh Neoprene Mounting Straps + Buckles */}
        {[-0.85, -2.12].map((xPos, idx) => (
          <group key={idx} position={[xPos, 0.06, 0]}>
            <mesh rotation={[0, Math.PI / 2, 0]} castShadow={!isGhost}>
              <torusGeometry args={[0.61, 0.072, 12, 28]} />
              <meshStandardMaterial
                color={idx === 0 ? '#243449' : '#2d3f56'}
                roughness={0.86}
                transparent={isGhost}
                opacity={isGhost ? 0.35 : 1}
              />
            </mesh>
            {/* Orange accent Velcro pull tab */}
            <mesh position={[0, 0.63, 0.18]}>
              <boxGeometry args={[0.24, 0.04, 0.18]} />
              <meshStandardMaterial color="#f86b1d" roughness={0.55} transparent={isGhost} opacity={isGhost ? 0.4 : 1} />
            </mesh>
          </group>
        ))}

        {/* Knee Polycentric Rotary Resistance Drum Housing (Lateral + Medial) */}
        <group position={[0, 0, 0.62 + (isExploded ? 0.24 : 0)]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.42, 0.44, 0.22, 28]} />
            <meshStandardMaterial
              color="#253447"
              metalness={0.55}
              roughness={0.35}
              transparent={isGhost}
              opacity={isGhost ? 0.35 : 1}
            />
          </mesh>
          {/* Metallic machined bevel ring */}
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.1]}>
            <torusGeometry args={[0.37, 0.036, 12, 28]} />
            <meshStandardMaterial color="#c4cedb" metalness={0.82} roughness={0.25} />
          </mesh>
          {/* Degree reference arc ticks on hinge housing */}
          {[0, 30, 60, 90, 120].map((deg) => {
            const a = (-deg * Math.PI) / 180
            return (
              <mesh key={deg} position={[Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0.12]}>
                <boxGeometry args={[0.055, 0.02, 0.02]} />
                <meshStandardMaterial color={deg === 90 ? '#f86b1d' : '#cbd5e1'} />
              </mesh>
            )
          })}
        </group>
        {/* Medial passive hinge cap */}
        <mesh position={[0, 0, -0.62]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.34, 0.14, 24]} />
          <meshStandardMaterial color="#475970" metalness={0.62} roughness={0.34} transparent={isGhost} opacity={braceAlpha} />
        </mesh>

        {/* ARTICULATED LOWER LEG (SHIN + FOOT + LOWER BRACE + SHIN STRAPS) */}
        <group
          ref={shinPivotRef}
          name="genuflex-shin-pivot"
          onPointerDown={handleShinPointerDown}
          onPointerMove={handleShinPointerMove}
          onPointerUp={handleShinPointerUp}
          onPointerCancel={handleShinPointerUp}
        >
          {/* Anatomical sculpted lower leg (tibia/calf) */}
          <mesh position={[1.08, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={legMaterial} castShadow={!isGhost}>
            <cylinderGeometry args={[0.32, 0.44, 2.08, 24]} />
          </mesh>
          {/* Ankle joint sphere */}
          <mesh position={[2.12, 0, 0]} material={legMaterial} castShadow={!isGhost}>
            <sphereGeometry args={[0.29, 18, 16]} />
          </mesh>
          {/* Anatomical Foot + Rehab Shoe / Heel */}
          <group position={[2.22, 0.14, 0]}>
            <mesh position={[0.04, 0.18, 0]} castShadow={!isGhost}>
              <boxGeometry args={[0.36, 0.88, 0.44]} />
              <meshStandardMaterial
                color={isGhost ? '#d9c6b2' : '#42556d'}
                roughness={0.72}
                transparent={isGhost}
                opacity={isGhost ? 0.25 : 1}
              />
            </mesh>
            {/* Rounded toe cap */}
            <mesh position={[0.06, 0.62, 0]} castShadow={!isGhost}>
              <sphereGeometry args={[0.21, 16, 14]} />
              <meshStandardMaterial
                color={isGhost ? '#d9c6b2' : '#f86b1d'}
                roughness={0.55}
                transparent={isGhost}
                opacity={isGhost ? 0.3 : 1}
              />
            </mesh>
          </group>

          {/* Lower Brace Aluminum Uprights */}
          {[-0.54, 0.54].map((zSide, idx) => (
            <mesh
              key={idx}
              position={[0.98, 0, zSide + (isExploded && zSide > 0 ? 0.22 : 0)]}
              castShadow
            >
              <boxGeometry args={[1.92, 0.15, 0.07]} />
              <meshStandardMaterial
                color="#697f96"
                metalness={0.68}
                roughness={0.32}
                transparent={isGhost}
                opacity={braceAlpha}
              />
            </mesh>
          ))}

          {/* Two Contoured Shin Neoprene Straps */}
          {[0.72, 1.56].map((xPos, idx) => (
            <group key={idx} position={[xPos, 0, 0]}>
              <mesh rotation={[0, Math.PI / 2, 0]} castShadow={!isGhost}>
                <torusGeometry args={[0.47 - idx * 0.05, 0.065, 12, 26]} />
                <meshStandardMaterial
                  color={idx === 0 ? '#243449' : '#2d3f56'}
                  roughness={0.86}
                  transparent={isGhost}
                  opacity={isGhost ? 0.35 : 1}
                />
              </mesh>
              <mesh position={[0, 0.48 - idx * 0.05, 0.14]}>
                <boxGeometry args={[0.2, 0.036, 0.15]} />
                <meshStandardMaterial color="#27a689" roughness={0.55} transparent={isGhost} opacity={isGhost ? 0.4 : 1} />
              </mesh>
            </group>
          ))}

          {/* Interactive Drag Cue Ring on Lower Leg (Interactive & Mechanical Modes) */}
          {(viewMode === 'interactive' || viewMode === 'mechanical') && (
            <mesh position={[1.56, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.49, 0.022, 10, 28]} />
              <meshStandardMaterial
                color="#f86b1d"
                emissive="#f86b1d"
                emissiveIntensity={0.65}
                roughness={0.3}
              />
            </mesh>
          )}
        </group>
      </group>
    </group>
  )
}

export function GenuFlexHardwareAssembly({
  viewMode,
  textures,
  partRefs,
  onLegDragChange,
}: {
  viewMode: GenuFlexViewMode
  textures: GenuFlexTextureBundle
  partRefs: MutableRefObject<Map<GenuFlexPartId, THREE.Group>>
  onLegDragChange: (dragging: boolean) => void
}) {
  const assets = useMemo(() => createSharedGenuAssets(), [])
  useEffect(() => () => assets.dispose(), [assets])

  const statusLedMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const statusHaloRef = useRef<THREE.Sprite | null>(null)
  const statusHaloMatRef = useRef<THREE.SpriteMaterial | null>(null)
  const magnetSpinRef = useRef<THREE.Group | null>(null)
  const knobSpinRef = useRef<THREE.Group | null>(null)
  const slideKnobRef = useRef<THREE.Mesh | null>(null)
  const calibCapRef = useRef<THREE.Mesh | null>(null)
  const tpRedLedRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const tpBlueLedRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const buckLedRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const lastOledKeyRef = useRef('')

  const partById = useMemo(
    () => new Map<GenuFlexPartId, GenuFlexPartMeta>(GENUFLEX_PARTS.map((p) => [p.id, p])),
    [],
  )

  // Live 60 FPS hardware animation + real-time 3D OLED CanvasTexture redraw (zero React re-renders!)
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const gf = useSimulatorStore.getState().genuFlex

    // 1. Live 3D OLED CanvasTexture update whenever OLED lines or state change
    const oledKey = `${gf.oled.powered}|${gf.oled.present}|${gf.oled.statusBadge}|${gf.oled.lines.join('|')}`
    if (oledKey !== lastOledKeyRef.current) {
      lastOledKeyRef.current = oledKey
      renderGenuFlexOledCanvas(textures.oledCtx, textures.oledTexture, gf.oled)
    }

    // 2. Status LED (GPIO6) unified state-machine glow
    if (statusLedMatRef.current) {
      const lit = gf.powerOn && gf.statusLedOn
      statusLedMatRef.current.color.set(lit ? gf.statusLedColor : '#334155')
      statusLedMatRef.current.emissive.set(lit ? gf.statusLedColor : '#000000')
      statusLedMatRef.current.emissiveIntensity = lit ? 2.1 : 0
    }
    if (statusHaloRef.current && statusHaloMatRef.current) {
      const lit = gf.powerOn && gf.statusLedOn
      statusHaloRef.current.visible = lit
      if (lit) {
        statusHaloMatRef.current.color.set(gf.statusLedColor)
        statusHaloMatRef.current.opacity = 0.52
      }
    }

    // 3. Coaxial Resistance Knob + Diametric Magnet rotation (Levels 1..12 => 30° per detent)
    const shaftRad = ((gf.groundTruth.resistanceLevel - 1) * 30 * Math.PI) / 180
    if (knobSpinRef.current) {
      knobSpinRef.current.rotation.z = THREE.MathUtils.lerp(
        knobSpinRef.current.rotation.z,
        -shaftRad,
        1 - Math.exp(-14 * dt),
      )
    }
    if (magnetSpinRef.current) {
      // In wiring view magnet lies flat (Y-axis rotation), in leg views it faces +Z (Y-axis in local rotated group)
      magnetSpinRef.current.rotation.y = THREE.MathUtils.lerp(
        magnetSpinRef.current.rotation.y,
        shaftRad,
        1 - Math.exp(-14 * dt),
      )
      // Visually offset magnet upward if magnetFault === 'missing'
      const targetLift = gf.faults.magnetFault === 'missing' ? 0.55 : 0
      magnetSpinRef.current.position.y = THREE.MathUtils.lerp(
        magnetSpinRef.current.position.y,
        targetLift,
        1 - Math.exp(-10 * dt),
      )
    }

    // 4. Slide Switch actuator animation
    if (slideKnobRef.current) {
      slideKnobRef.current.position.x = THREE.MathUtils.lerp(
        slideKnobRef.current.position.x,
        gf.powerOn ? 0.09 : -0.09,
        1 - Math.exp(-18 * dt),
      )
    }

    // 5. Calibration button depression animation
    if (calibCapRef.current) {
      const pressed = gf.calibButtonPressed || gf.calibratingRemainingMs > 650
      calibCapRef.current.position.y = THREE.MathUtils.lerp(
        calibCapRef.current.position.y,
        pressed ? 0.14 : 0.2,
        1 - Math.exp(-22 * dt),
      )
    }

    // 6. TP4056 & Buck-Boost indicator LEDs
    if (tpRedLedRef.current && tpBlueLedRef.current) {
      const charging = gf.usbCharging && gf.batteryPercent < 99
      const charged = gf.usbCharging && gf.batteryPercent >= 99
      tpRedLedRef.current.emissiveIntensity = charging ? 1.8 : 0.05
      tpBlueLedRef.current.emissiveIntensity = charged ? 1.8 : 0.05
    }
    if (buckLedRef.current) {
      buckLedRef.current.emissiveIntensity = gf.powerOn ? 1.6 : 0
    }
  })

  const showAxes = viewMode === 'sensors'
  const isGhostShell = viewMode === 'sensors' || viewMode === 'exploded'

  return (
    <group name="genuflex-hardware-root">
      {/* Articulated Human Leg + Mechanical Rehab Frame + Straps */}
      <ArticulatedKneeLegAssembly viewMode={viewMode} assets={assets} onLegDragChange={onLegDragChange} />

      {/* 1. ESP32-C3 Super Mini 16-pin */}
      <AnimatedPartGroup meta={partById.get('esp32-c3')!} viewMode={viewMode} partRefs={partRefs}>
        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.08, 1.15]} />
          <meshStandardMaterial map={textures.esp32C3Top} roughness={0.48} />
        </mesh>
        {/* USB-C receptacle */}
        <mesh position={[0, 0.15, -0.5]} material={assets.silverMat} castShadow>
          <boxGeometry args={[0.36, 0.13, 0.28]} />
        </mesh>
        {/* ESP32-C3 QFN chip */}
        <mesh position={[0, 0.11, -0.02]} material={assets.icEpoxyMat} castShadow>
          <boxGeometry args={[0.28, 0.06, 0.28]} />
        </mesh>
        {/* Red ceramic 2.4 GHz Wi-Fi/BLE antenna */}
        <mesh position={[0, 0.11, 0.47]} castShadow>
          <boxGeometry args={[0.32, 0.07, 0.12]} />
          <meshStandardMaterial color="#c94b38" roughness={0.44} />
        </mesh>
        {/* 2×8 gold header pins */}
        {Array.from({ length: 8 }, (_, i) => {
          const z = -0.44 + i * 0.1257
          return (
            <group key={i}>
              <mesh geometry={assets.pinGoldGeo} material={assets.goldMat} position={[-0.39, 0.06, z]} />
              <mesh geometry={assets.pinGoldGeo} material={assets.goldMat} position={[0.39, 0.06, z]} />
            </group>
          )
        })}
      </AnimatedPartGroup>

      {/* 2. MPU6050 GY-521 #1 — Thigh IMU (0x68, AD0=GND) */}
      <AnimatedPartGroup meta={partById.get('mpu6050-thigh')!} viewMode={viewMode} partRefs={partRefs}>
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.94, 0.07, 0.72]} />
          <meshStandardMaterial map={textures.mpu6050ThighTop} roughness={0.46} />
        </mesh>
        {/* QFN-24 MPU6050 MEMS chip */}
        <mesh position={[0, 0.09, -0.04]} material={assets.icEpoxyMat} castShadow>
          <boxGeometry args={[0.2, 0.05, 0.2]} />
        </mesh>
        {/* Power LED + LDO */}
        <mesh position={[0.28, 0.09, -0.14]}>
          <boxGeometry args={[0.07, 0.035, 0.05]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.2} />
        </mesh>
        {/* 8-pin header */}
        {Array.from({ length: 8 }, (_, i) => (
          <mesh
            key={i}
            geometry={assets.pinGoldGeo}
            material={assets.goldMat}
            position={[-0.36 + i * 0.103, 0.06, 0.28]}
          />
        ))}
        <SensorAxisTriad visible={showAxes} />
      </AnimatedPartGroup>

      {/* 3. MPU6050 GY-521 #2 — Shin IMU (0x69, AD0=3.3V) — Follows Articulated Lower Leg! */}
      <AnimatedPartGroup
        meta={partById.get('mpu6050-shin')!}
        viewMode={viewMode}
        partRefs={partRefs}
        attachToShin
      >
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.94, 0.07, 0.72]} />
          <meshStandardMaterial map={textures.mpu6050ShinTop} roughness={0.46} />
        </mesh>
        <mesh position={[0, 0.09, -0.04]} material={assets.icEpoxyMat} castShadow>
          <boxGeometry args={[0.2, 0.05, 0.2]} />
        </mesh>
        <mesh position={[0.28, 0.09, -0.14]}>
          <boxGeometry args={[0.07, 0.035, 0.05]} />
          <meshStandardMaterial color="#a855f7" emissive="#a855f7" emissiveIntensity={1.2} />
        </mesh>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh
            key={i}
            geometry={assets.pinGoldGeo}
            material={assets.goldMat}
            position={[-0.36 + i * 0.103, 0.06, 0.28]}
          />
        ))}
        <SensorAxisTriad visible={showAxes} />
      </AnimatedPartGroup>

      {/* 4. AS5600 Magnetic Rotary Position Sensor (0x36) */}
      <AnimatedPartGroup meta={partById.get('as5600')!} viewMode={viewMode} partRefs={partRefs}>
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.88, 0.07, 0.88]} />
          <meshStandardMaterial map={textures.as5600Top} roughness={0.45} />
        </mesh>
        {/* Centered SOIC-8 AS5600 Hall-Effect IC */}
        <mesh position={[0, 0.09, -0.04]} material={assets.icEpoxyMat} castShadow>
          <boxGeometry args={[0.22, 0.055, 0.18]} />
        </mesh>
        {[-0.28, -0.14, 0, 0.14, 0.28].map((x, idx) => (
          <mesh key={idx} geometry={assets.pinGoldGeo} material={assets.goldMat} position={[x, 0.06, 0.34]} />
        ))}
      </AnimatedPartGroup>

      {/* 5. Diametrically Magnetized N52 Magnet (Red North / Blue South split halves) */}
      <AnimatedPartGroup meta={partById.get('diametric-magnet')!} viewMode={viewMode} partRefs={partRefs}>
        <group ref={magnetSpinRef}>
          {/* North half (Red) */}
          <mesh position={[0, 0.06, 0]} castShadow>
            <cylinderGeometry args={[0.21, 0.21, 0.11, 20, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color="#dc2626" metalness={0.52} roughness={0.28} />
          </mesh>
          {/* South half (Blue) */}
          <mesh position={[0, 0.06, 0]} castShadow>
            <cylinderGeometry args={[0.21, 0.21, 0.11, 20, 1, false, Math.PI, Math.PI]} />
            <meshStandardMaterial color="#2563eb" metalness={0.52} roughness={0.28} />
          </mesh>
          {/* Brass shaft hub coupling */}
          <mesh position={[0, 0.16, 0]} material={assets.goldMat}>
            <cylinderGeometry args={[0.075, 0.075, 0.14, 14]} />
          </mesh>
        </group>
      </AnimatedPartGroup>

      {/* 6. OLED SSD1306 0.96-inch Display (Live Dynamic CanvasTexture!) */}
      <AnimatedPartGroup meta={partById.get('oled-ssd1306')!} viewMode={viewMode} partRefs={partRefs}>
        {/* Blue carrier PCB */}
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.08, 0.07, 1.04]} />
          <meshStandardMaterial color="#184a87" roughness={0.5} />
        </mesh>
        {/* Black glass bezel */}
        <mesh position={[0, 0.09, 0.06]} castShadow>
          <boxGeometry args={[0.98, 0.05, 0.68]} />
          <meshStandardMaterial color="#0b111c" roughness={0.22} metalness={0.18} />
        </mesh>
        {/* Live Readable OLED Pixel Panel */}
        <mesh position={[0, 0.118, 0.06]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.9, 0.56]} />
          <meshBasicMaterial map={textures.oledTexture} toneMapped={false} />
        </mesh>
        {/* Copper FPC ribbon flex cable */}
        <mesh position={[0, 0.07, 0.44]}>
          <boxGeometry args={[0.42, 0.02, 0.16]} />
          <meshStandardMaterial color="#c47c37" metalness={0.55} roughness={0.38} />
        </mesh>
        {/* 4-pin header (GND, VCC, SCL, SDA) */}
        {[-0.21, -0.07, 0.07, 0.21].map((x, idx) => (
          <mesh key={idx} geometry={assets.pinGoldGeo} material={assets.goldMat} position={[x, 0.06, -0.44]} />
        ))}
      </AnimatedPartGroup>

      {/* 7. Calibration Push Button (GPIO3 — Clickable in 3D!) */}
      <AnimatedPartGroup meta={partById.get('calib-button')!} viewMode={viewMode} partRefs={partRefs}>
        <group
          onClick={(e) => {
            e.stopPropagation()
            useSimulatorStore.getState().setGenuFlexSelectedPart('calib-button')
            useSimulatorStore.getState().triggerGenuFlexCalibration()
          }}
        >
          <mesh position={[0, 0.07, 0]} material={assets.icEpoxyMat} castShadow>
            <boxGeometry args={[0.34, 0.14, 0.34]} />
          </mesh>
          <mesh position={[0, 0.145, 0]} material={assets.silverMat}>
            <boxGeometry args={[0.3, 0.03, 0.3]} />
          </mesh>
          <mesh ref={calibCapRef} position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.12, 0.12, 18]} />
            <meshStandardMaterial color="#f86b1d" roughness={0.38} />
          </mesh>
        </group>
      </AnimatedPartGroup>

      {/* 8. 5 mm Status LED (GPIO6 — State-Machine Driven!) */}
      <AnimatedPartGroup meta={partById.get('status-led')!} viewMode={viewMode} partRefs={partRefs}>
        <mesh position={[0, 0.09, 0]}>
          <cylinderGeometry args={[0.115, 0.115, 0.04, 18]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.19, 0]} castShadow>
          <capsuleGeometry args={[0.095, 0.1, 8, 16]} />
          <meshStandardMaterial
            ref={statusLedMatRef}
            color="#22c55e"
            emissive="#22c55e"
            emissiveIntensity={1.6}
            roughness={0.22}
          />
        </mesh>
        <sprite ref={statusHaloRef} position={[0, 0.22, 0]} scale={[0.55, 0.55, 0.55]}>
          <spriteMaterial
            ref={statusHaloMatRef}
            map={textures.glowSprite}
            color="#22c55e"
            transparent
            opacity={0.45}
            depthWrite={false}
          />
        </sprite>
        {/* Anode / Cathode leads */}
        <mesh geometry={assets.pinGoldGeo} material={assets.silverMat} position={[-0.06, 0.02, 0]} />
        <mesh geometry={assets.pinGoldGeo} material={assets.silverMat} position={[0.06, 0.02, 0]} />
      </AnimatedPartGroup>

      {/* 9. Resistors (220 Ohm Status LED + 2× 100 kOhm VBAT Divider) */}
      <AnimatedPartGroup meta={partById.get('res-led-220')!} viewMode={viewMode} partRefs={partRefs}>
        <AxialResistorModel assets={assets} bands={['#dc2626', '#dc2626', '#78350f', '#d8ab4e']} />
      </AnimatedPartGroup>
      <AnimatedPartGroup meta={partById.get('res-vbat-top')!} viewMode={viewMode} partRefs={partRefs}>
        <AxialResistorModel assets={assets} bands={['#78350f', '#111827', '#eab308', '#d8ab4e']} />
      </AnimatedPartGroup>
      <AnimatedPartGroup meta={partById.get('res-vbat-bot')!} viewMode={viewMode} partRefs={partRefs}>
        <AxialResistorModel assets={assets} bands={['#78350f', '#111827', '#eab308', '#d8ab4e']} />
      </AnimatedPartGroup>

      {/* 10. 100 µF Electrolytic Bulk Capacitor & 0.1 µF Ceramic Decoupling Capacitor */}
      <AnimatedPartGroup meta={partById.get('cap-bulk-100uf')!} viewMode={viewMode} partRefs={partRefs}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 0.34, 20]} />
          <meshStandardMaterial color="#182a45" roughness={0.42} />
        </mesh>
        {/* Negative polarity grey stripe */}
        <mesh position={[0.125, 0.22, 0]}>
          <boxGeometry args={[0.035, 0.32, 0.06]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
        </mesh>
        {/* Scored aluminum top cap */}
        <mesh position={[0, 0.395, 0]} material={assets.silverMat}>
          <cylinderGeometry args={[0.132, 0.132, 0.02, 18]} />
        </mesh>
        <mesh geometry={assets.pinGoldGeo} material={assets.silverMat} position={[-0.06, 0.04, 0]} />
        <mesh geometry={assets.pinGoldGeo} material={assets.silverMat} position={[0.06, 0.04, 0]} />
      </AnimatedPartGroup>

      <AnimatedPartGroup meta={partById.get('cap-decouple-100nf')!} viewMode={viewMode} partRefs={partRefs}>
        <mesh position={[0, 0.18, 0]} castShadow>
          <sphereGeometry args={[0.11, 14, 12]} />
          <meshStandardMaterial color="#eab308" roughness={0.4} />
        </mesh>
        <mesh geometry={assets.pinGoldGeo} material={assets.silverMat} position={[-0.06, 0.04, 0]} />
        <mesh geometry={assets.pinGoldGeo} material={assets.silverMat} position={[0.06, 0.04, 0]} />
      </AnimatedPartGroup>

      {/* 11. 18650 Battery Cell + Cradle */}
      <AnimatedPartGroup meta={partById.get('battery-18650')!} viewMode={viewMode} partRefs={partRefs}>
        <mesh position={[0, 0.07, 0]} material={assets.icEpoxyMat} castShadow receiveShadow>
          <boxGeometry args={[1.64, 0.12, 0.56]} />
        </mesh>
        <mesh position={[-0.8, 0.24, 0]} material={assets.icEpoxyMat}>
          <boxGeometry args={[0.07, 0.34, 0.54]} />
        </mesh>
        <mesh position={[0.8, 0.24, 0]} material={assets.icEpoxyMat}>
          <boxGeometry args={[0.07, 0.34, 0.54]} />
        </mesh>
        {/* Cylindrical 18650 wrapped cell */}
        <mesh position={[0, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 1.48, 24]} />
          <meshStandardMaterial map={textures.battery18650} roughness={0.34} metalness={0.18} />
        </mesh>
        {/* Red positive insulator ring + metallic cap */}
        <mesh position={[0.64, 0.28, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.224, 0.224, 0.14, 24]} />
          <meshStandardMaterial color="#dc2626" roughness={0.4} />
        </mesh>
        <mesh position={[0.76, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} material={assets.silverMat}>
          <cylinderGeometry args={[0.1, 0.1, 0.06, 16]} />
        </mesh>
      </AnimatedPartGroup>

      {/* 12. Protected TP4056 USB-C Charging Module */}
      <AnimatedPartGroup meta={partById.get('tp4056')!} viewMode={viewMode} partRefs={partRefs}>
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.96, 0.07, 0.68]} />
          <meshStandardMaterial map={textures.tp4056Top} roughness={0.48} />
        </mesh>
        {/* USB-C receptacle */}
        <mesh position={[-0.42, 0.12, 0]} material={assets.silverMat} castShadow>
          <boxGeometry args={[0.24, 0.12, 0.3]} />
        </mesh>
        {/* TP4056 + DW01A + FS8205A ICs */}
        <mesh position={[-0.04, 0.1, 0]} material={assets.icEpoxyMat}>
          <boxGeometry args={[0.2, 0.06, 0.18]} />
        </mesh>
        <mesh position={[0.2, 0.09, -0.14]} material={assets.icEpoxyMat}>
          <boxGeometry args={[0.12, 0.05, 0.12]} />
        </mesh>
        <mesh position={[0.2, 0.09, 0.14]} material={assets.icEpoxyMat}>
          <boxGeometry args={[0.14, 0.05, 0.14]} />
        </mesh>
        {/* Charge Red & Full Blue LEDs */}
        <mesh position={[-0.2, 0.09, -0.2]}>
          <boxGeometry args={[0.07, 0.035, 0.05]} />
          <meshStandardMaterial ref={tpRedLedRef} color="#ef4444" emissive="#ef4444" emissiveIntensity={0.1} />
        </mesh>
        <mesh position={[-0.2, 0.09, 0.2]}>
          <boxGeometry args={[0.07, 0.035, 0.05]} />
          <meshStandardMaterial ref={tpBlueLedRef} color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.1} />
        </mesh>
      </AnimatedPartGroup>

      {/* 13. 2-Pin ON/OFF Slide Switch (Clickable in 3D!) */}
      <AnimatedPartGroup meta={partById.get('slide-switch')!} viewMode={viewMode} partRefs={partRefs}>
        <group
          onClick={(e) => {
            e.stopPropagation()
            const st = useSimulatorStore.getState()
            st.setGenuFlexSelectedPart('slide-switch')
            st.setGenuFlexPower(!st.genuFlex.powerOn)
          }}
        >
          <mesh position={[0, 0.12, 0]} material={assets.silverMat} castShadow>
            <boxGeometry args={[0.48, 0.18, 0.24]} />
          </mesh>
          <mesh ref={slideKnobRef} position={[0.09, 0.26, 0]} material={assets.icEpoxyMat} castShadow>
            <boxGeometry args={[0.14, 0.14, 0.13]} />
          </mesh>
          <mesh geometry={assets.pinGoldGeo} material={assets.silverMat} position={[-0.14, 0.02, 0]} />
          <mesh geometry={assets.pinGoldGeo} material={assets.silverMat} position={[0.14, 0.02, 0]} />
        </group>
      </AnimatedPartGroup>

      {/* 14. 3.3V Buck-Boost Converter */}
      <AnimatedPartGroup meta={partById.get('buck-boost-3v3')!} viewMode={viewMode} partRefs={partRefs}>
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.88, 0.07, 0.56]} />
          <meshStandardMaterial map={textures.buckBoostTop} roughness={0.48} />
        </mesh>
        {/* Shielded power inductor */}
        <mesh position={[-0.08, 0.14, 0]} material={assets.darkMetalMat} castShadow>
          <boxGeometry args={[0.25, 0.16, 0.25]} />
        </mesh>
        {/* Switching IC */}
        <mesh position={[0.18, 0.1, 0]} material={assets.icEpoxyMat}>
          <boxGeometry args={[0.15, 0.055, 0.16]} />
        </mesh>
        {/* Green 3.3V Power-Good LED */}
        <mesh position={[0.32, 0.09, 0]}>
          <boxGeometry args={[0.07, 0.035, 0.05]} />
          <meshStandardMaterial ref={buckLedRef} color="#22c55e" emissive="#22c55e" emissiveIntensity={1.5} />
        </mesh>
      </AnimatedPartGroup>

      {/* 15. 3D-Printed Electronics Enclosure (155 × 38 × 42 mm Proportions) */}
      <AnimatedPartGroup meta={partById.get('enclosure-shell')!} viewMode={viewMode} partRefs={partRefs}>
        {/* Main rear tray (slate PLA) */}
        <mesh position={[0, 0, -0.06]} material={isGhostShell ? assets.plaGhostMat : assets.plaSlateMat} castShadow={!isGhostShell}>
          <boxGeometry args={[1.64, 0.48, 0.26]} />
        </mesh>
        {/* Front cover frame (matte cream PLA) framing the OLED window */}
        <mesh position={[0, 0, 0.14]} material={isGhostShell ? assets.plaGhostMat : assets.plaCreamMat} castShadow={!isGhostShell}>
          <boxGeometry args={[1.62, 0.46, 0.12]} />
        </mesh>
        {/* Accent chamfer stripe along top */}
        <mesh position={[0, 0.24, 0.06]}>
          <boxGeometry args={[1.56, 0.04, 0.24]} />
          <meshStandardMaterial color="#f86b1d" roughness={0.48} transparent={isGhostShell} opacity={isGhostShell ? 0.35 : 1} />
        </mesh>
        {/* Side USB-C charging port bezel cutout */}
        <mesh position={[-0.82, 0, 0.02]} material={assets.icEpoxyMat}>
          <boxGeometry args={[0.03, 0.11, 0.18]} />
        </mesh>
      </AnimatedPartGroup>

      {/* 16. 12-Level Mechanical Resistance Adjustment Knob (Clickable in 3D!) */}
      <AnimatedPartGroup meta={partById.get('resistance-knob')!} viewMode={viewMode} partRefs={partRefs}>
        <group
          ref={knobSpinRef}
          onClick={(e) => {
            e.stopPropagation()
            const st = useSimulatorStore.getState()
            st.setGenuFlexSelectedPart('resistance-knob')
            const nextLvl = (st.genuFlex.targetResistanceLevel % 12) + 1
            st.setGenuFlexResistanceLevel(nextLvl)
          }}
        >
          {/* Knurled aluminum dial cylinder */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.32, 0.34, 0.18, 28]} />
            <meshStandardMaterial color="#253447" metalness={0.55} roughness={0.34} />
          </mesh>
          {/* Numbered 1–12 top face dial */}
          <mesh position={[0, 0, 0.095]}>
            <circleGeometry args={[0.31, 32]} />
            <meshStandardMaterial map={textures.resistanceDial} roughness={0.38} metalness={0.18} />
          </mesh>
          {/* Tactile knurled grip ribs */}
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2
            return (
              <mesh key={i} position={[Math.cos(a) * 0.33, Math.sin(a) * 0.33, 0]}>
                <boxGeometry args={[0.03, 0.03, 0.16]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.78} roughness={0.28} />
              </mesh>
            )
          })}
          {/* Raised orange pointer grip bar */}
          <mesh position={[0, 0.12, 0.115]} castShadow>
            <boxGeometry args={[0.055, 0.18, 0.045]} />
            <meshStandardMaterial color="#f86b1d" roughness={0.38} />
          </mesh>
        </group>
      </AnimatedPartGroup>
    </group>
  )
}

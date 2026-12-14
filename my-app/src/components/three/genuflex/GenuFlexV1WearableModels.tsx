/**
 * GenuFlexV1WearableModels — Full Lower-Body 3D Human Wearing Complete GENU-Flex V1 IoT Brace
 *
 * Designed in the native Learn ESP32 studio aesthetic (matte warm tones + crisp ink outlines):
 * - Complete stylized lower body + waist/torso silhouette + BOTH Left & Right legs + rehab sneakers
 * - Dynamic Left / Right leg mounting (`gf.legSide`) without mirroring OLED or dial textures
 * - 3 smoothly interpolated wearable postures (`genuFlexWearPosture`):
 *   1. 'standing' — Upright studio stance with braced knee flexing live (0°–135°)
 *   2. 'seated'   — Clinical rehabilitation chair stance with direct 3D shin pointer drag
 *   3. 'xray'     — Semi-transparent skin & translucent PLA pod revealing all internal IoT boards & color-coded cables
 * - All 13 interactive GenuFlexWearPartId zones clickable for the Wearable Part Inspector:
 *   ESP32-C3, I2C Hub 4CH, Li-Po 3.7V + TP4056 + Buck-Boost, VBAT Divider 100k/100k,
 *   OLED 0x3C (live CanvasTexture), MPU6050 Thigh 0x68, MPU6050 Shin 0x69,
 *   AS5600 + 12-Level Resistance Knob, A3144 Hall Detent Lock, Emergency Release Lever,
 *   Calibration Button, Status LED, and Contoured Aluminum Frame + 4 Neoprene Straps
 * - Live 3D Knee Angle Protractor Arc beside the hinge showing real-time knee angle + green hold target band
 */

import { type MutableRefObject, useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import {
  type GenuFlexWearPartId,
  type GenuFlexWearPosture,
  useSimulatorStore,
} from '../../../store/useSimulatorStore.ts'
import { type GenuFlexTextureBundle, renderGenuFlexOledCanvas } from './genuFlexTextures.ts'

// Anatomical constants (floor at y = 0)
const HIP_OFFSET_X = 0.48
const L_THIGH = 2.15
const L_SHIN = 2.05
const ANKLE_TO_SOLE = 0.42
const STANDING_HIP_Y = L_THIGH + L_SHIN + ANKLE_TO_SOLE // 4.62
const SEATED_HIP_Y = 2.66 // leaves clean floor clearance when swinging braced leg through 90°

interface WearableAssets {
  skinMat: THREE.MeshStandardMaterial
  skinXrayMat: THREE.MeshStandardMaterial
  shortsMat: THREE.MeshStandardMaterial
  shortsXrayMat: THREE.MeshStandardMaterial
  shirtMat: THREE.MeshStandardMaterial
  shirtXrayMat: THREE.MeshStandardMaterial
  shoeUpperMat: THREE.MeshStandardMaterial
  shoeSoleMat: THREE.MeshStandardMaterial
  shoeXrayMat: THREE.MeshStandardMaterial
  aluMat: THREE.MeshStandardMaterial
  aluXrayMat: THREE.MeshStandardMaterial
  strapMat: THREE.MeshStandardMaterial
  strapXrayMat: THREE.MeshStandardMaterial
  plaCreamMat: THREE.MeshStandardMaterial
  plaXrayMat: THREE.MeshStandardMaterial
  darkHousingMat: THREE.MeshStandardMaterial
  darkHousingXrayMat: THREE.MeshStandardMaterial
  goldMat: THREE.MeshStandardMaterial
  silverMat: THREE.MeshStandardMaterial
  dispose: () => void
}

function createWearableAssets(): WearableAssets {
  const skinMat = new THREE.MeshStandardMaterial({ color: '#e5ccb3', roughness: 0.68, metalness: 0.02 })
  const skinXrayMat = new THREE.MeshStandardMaterial({
    color: '#d8c5b3',
    roughness: 0.62,
    metalness: 0.02,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  })
  const shortsMat = new THREE.MeshStandardMaterial({ color: '#2b3d54', roughness: 0.84, metalness: 0.03 })
  const shortsXrayMat = new THREE.MeshStandardMaterial({
    color: '#3c5270',
    roughness: 0.8,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  })
  const shirtMat = new THREE.MeshStandardMaterial({ color: '#ede5d8', roughness: 0.82, metalness: 0.02 })
  const shirtXrayMat = new THREE.MeshStandardMaterial({
    color: '#e5dccd',
    roughness: 0.8,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  })
  const shoeUpperMat = new THREE.MeshStandardMaterial({ color: '#3a4d66', roughness: 0.72, metalness: 0.04 })
  const shoeSoleMat = new THREE.MeshStandardMaterial({ color: '#f3eee4', roughness: 0.64, metalness: 0.02 })
  const shoeXrayMat = new THREE.MeshStandardMaterial({
    color: '#6b7d94',
    roughness: 0.7,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  })
  const aluMat = new THREE.MeshStandardMaterial({ color: '#788da4', metalness: 0.68, roughness: 0.3 })
  const aluXrayMat = new THREE.MeshStandardMaterial({
    color: '#788da4',
    metalness: 0.55,
    roughness: 0.36,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  })
  const strapMat = new THREE.MeshStandardMaterial({ color: '#223044', roughness: 0.86, metalness: 0.04 })
  const strapXrayMat = new THREE.MeshStandardMaterial({
    color: '#2b3d54',
    roughness: 0.82,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  })
  const plaCreamMat = new THREE.MeshStandardMaterial({ color: '#f2eadc', roughness: 0.62, metalness: 0.04 })
  const plaXrayMat = new THREE.MeshStandardMaterial({
    color: '#efe6d6',
    roughness: 0.55,
    metalness: 0.04,
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
  })
  const darkHousingMat = new THREE.MeshStandardMaterial({ color: '#1e2b3d', roughness: 0.42, metalness: 0.48 })
  const darkHousingXrayMat = new THREE.MeshStandardMaterial({
    color: '#25354a',
    roughness: 0.42,
    metalness: 0.35,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  })
  const goldMat = new THREE.MeshStandardMaterial({ color: '#d8ab4e', metalness: 0.85, roughness: 0.24 })
  const silverMat = new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.84, roughness: 0.24 })

  return {
    skinMat,
    skinXrayMat,
    shortsMat,
    shortsXrayMat,
    shirtMat,
    shirtXrayMat,
    shoeUpperMat,
    shoeSoleMat,
    shoeXrayMat,
    aluMat,
    aluXrayMat,
    strapMat,
    strapXrayMat,
    plaCreamMat,
    plaXrayMat,
    darkHousingMat,
    darkHousingXrayMat,
    goldMat,
    silverMat,
    dispose() {
      skinMat.dispose()
      skinXrayMat.dispose()
      shortsMat.dispose()
      shortsXrayMat.dispose()
      shirtMat.dispose()
      shirtXrayMat.dispose()
      shoeUpperMat.dispose()
      shoeSoleMat.dispose()
      shoeXrayMat.dispose()
      aluMat.dispose()
      aluXrayMat.dispose()
      strapMat.dispose()
      strapXrayMat.dispose()
      plaCreamMat.dispose()
      plaXrayMat.dispose()
      darkHousingMat.dispose()
      darkHousingXrayMat.dispose()
      goldMat.dispose()
      silverMat.dispose()
    },
  }
}

/** Selection highlight halo ring placed on layer 1 (excluded from ink outlines) */
function PartHighlightRing({
  active,
  radius = 0.28,
  rotation = [0, 0, 0],
  position = [0, 0, 0],
}: {
  active: boolean
  radius?: number
  rotation?: [number, number, number]
  position?: [number, number, number]
}) {
  const ref = useRef<THREE.Mesh | null>(null)
  useEffect(() => {
    ref.current?.layers.set(1)
  }, [])
  if (!active) return null
  return (
    <mesh ref={ref} position={position} rotation={rotation}>
      <ringGeometry args={[radius, radius + 0.045, 28]} />
      <meshBasicMaterial color="#f86b1d" side={THREE.DoubleSide} transparent opacity={0.92} depthWrite={false} />
    </mesh>
  )
}

/** Registerable clickable wearable part wrapper */
function WearablePartAnchor({
  partId,
  partRefs,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  onCustomClick,
  children,
}: {
  partId: GenuFlexWearPartId
  partRefs: MutableRefObject<Map<GenuFlexWearPartId, THREE.Group>>
  position?: [number, number, number]
  rotation?: [number, number, number]
  onCustomClick?: () => void
  children: React.ReactNode
}) {
  const grpRef = useRef<THREE.Group | null>(null)

  useEffect(() => {
    const grp = grpRef.current
    const map = partRefs.current
    if (!grp) return
    map.set(partId, grp)
    return () => {
      if (map.get(partId) === grp) map.delete(partId)
    }
  }, [partId, partRefs])

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    onCustomClick?.()
    useSimulatorStore.getState().setGenuFlexWearSelectedPart(partId)
  }

  return (
    <group
      ref={grpRef}
      name={`gf-wear-${partId}`}
      position={position}
      rotation={rotation}
      onClick={handleClick}
    >
      {children}
    </group>
  )
}

/** Smooth 3D wire tube connecting control points in local brace space */
function RoutedWire({
  points,
  color,
  radius = 0.015,
  opacity = 1,
}: {
  points: Array<[number, number, number]>
  color: string
  radius?: number
  opacity?: number
}) {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
    return new THREE.TubeGeometry(curve, 24, radius, 7, false)
  }, [points, radius])

  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color={color}
        roughness={0.45}
        metalness={0.12}
        transparent={opacity < 1}
        opacity={opacity}
      />
    </mesh>
  )
}

/** Dynamic 3D cable crossing the knee hinge from the lateral thigh pod to the shin IMU */
function DynamicKneeFlexCable({
  sideSign,
  kneeAngleDeg,
  color,
  zOffset,
  xExtra = 0,
  xray,
}: {
  sideSign: number
  kneeAngleDeg: number
  color: string
  zOffset: number
  xExtra?: number
  xray: boolean
}) {
  const meshRef = useRef<THREE.Mesh | null>(null)

  // Rebuild geometry smoothly when kneeAngleDeg or sideSign changes cleanly
  const cableGeo = useMemo(() => {
    const rad = (kneeAngleDeg * Math.PI) / 180
    const xBase = sideSign * (0.48 + xExtra)
    const shinDist = 0.92
    const shinY = -L_THIGH - Math.cos(rad) * shinDist
    const shinZ = -Math.sin(rad) * shinDist + zOffset
    const midBend = Math.sin(rad * 0.5) * 0.14
    const pts = [
      new THREE.Vector3(xBase, -0.98, zOffset),
      new THREE.Vector3(xBase + sideSign * 0.03, -1.62, zOffset - 0.02),
      new THREE.Vector3(xBase + sideSign * 0.04, -L_THIGH + 0.06, zOffset - midBend),
      new THREE.Vector3(xBase + sideSign * 0.02, -L_THIGH - Math.cos(rad) * 0.45, -Math.sin(rad) * 0.45 + zOffset),
      new THREE.Vector3(xBase - sideSign * 0.04, shinY, shinZ),
    ]
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, xray ? 0.016 : 0.012, 7, false)
  }, [sideSign, kneeAngleDeg, zOffset, xExtra, xray])

  useEffect(() => () => cableGeo.dispose(), [cableGeo])

  return (
    <mesh ref={meshRef} geometry={cableGeo}>
      <meshStandardMaterial color={color} roughness={0.42} metalness={0.1} />
    </mesh>
  )
}

/** Live 3D Protractor Arc next to the lateral knee hinge showing real-time angle + green hold target band */
function LiveKneeProtractorArc({
  sideSign,
  kneeAngleDeg,
  targetHoldDeg,
  holdTolDeg,
  inHoldZone,
  emergencyRelease,
}: {
  sideSign: number
  kneeAngleDeg: number
  targetHoldDeg: number | null
  holdTolDeg: number
  inHoldZone: boolean
  emergencyRelease: boolean
}) {
  const groupRef = useRef<THREE.Group | null>(null)
  useEffect(() => {
    groupRef.current?.traverse((obj) => {
      obj.layers.set(1)
    })
  }, [])

  // In sagittal plane (Y-Z), viewed from outer side (sideSign * +X):
  // Rotate Plane/Ring around Y by sideSign * (Math.PI / 2) so local +Z faces outward!
  // Let's verify local angle mapping:
  // When rotation.y = -PI/2 (Right leg, viewed from -X): local +X is +Z (forward), local -X is -Z (backward), local -Y is down.
  // So 0° (straight down = -Y) is local angle = -PI/2.
  // Flexing backward (-Z = local -X) decreases angle from -PI/2 toward -PI (90°) and -5PI/4 (135°).
  // When rotation.y = +PI/2 (Left leg, viewed from +X): local +X is -Z (backward), local -Y is down.
  // So 0° (straight down = -Y) is local angle = -PI/2, and flexing backward (-Z = local +X) INCREASES angle from -PI/2 toward 0 (90°) and +PI/4 (135°).
  const degToRingAngle = (deg: number) => {
    const rad = (deg * Math.PI) / 180
    return sideSign > 0 ? -Math.PI / 2 + rad : -Math.PI / 2 - rad
  }

  const clampedAngle = Math.max(2, Math.min(135, kneeAngleDeg))
  const holdStart = targetHoldDeg !== null ? Math.max(0, targetHoldDeg - holdTolDeg) : null
  const holdEnd = targetHoldDeg !== null ? Math.min(135, targetHoldDeg + holdTolDeg) : null

  const makeSectorRange = (aDeg: number, bDeg: number): [number, number] => {
    const a = degToRingAngle(aDeg)
    const b = degToRingAngle(bDeg)
    const start = Math.min(a, b)
    const len = Math.max(0.01, Math.abs(b - a))
    return [start, len]
  }

  const [bgStart, bgLen] = makeSectorRange(0, 135)
  const holdRange = holdStart !== null && holdEnd !== null ? makeSectorRange(holdStart, holdEnd) : null
  const [liveStartRad, liveLenRad] = makeSectorRange(0, clampedAngle)

  const liveColor = emergencyRelease ? '#ef4444' : inHoldZone ? '#22c55e' : '#f86b1d'

  return (
    <group
      ref={groupRef}
      position={[sideSign * 0.72, -L_THIGH, 0]}
      rotation={[0, sideSign * (Math.PI / 2), 0]}
    >
      {/* Background 0°–135° protractor arc */}
      <mesh>
        <ringGeometry args={[0.42, 0.58, 36, 1, bgStart, bgLen]} />
        <meshBasicMaterial color="#1e293b" transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {/* Outer crisp protractor rim */}
      <mesh position={[0, 0, 0.004]}>
        <ringGeometry args={[0.575, 0.595, 36, 1, bgStart, bgLen]} />
        <meshBasicMaterial color="#475569" transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {/* Green Target Hold Band (targetHoldDeg ± toleranceDeg) */}
      {holdRange && (
        <mesh position={[0, 0, 0.008]}>
          <ringGeometry args={[0.44, 0.59, 16, 1, holdRange[0], holdRange[1]]} />
          <meshBasicMaterial
            color={inHoldZone ? '#16a34a' : '#22c55e'}
            transparent
            opacity={inHoldZone ? 0.68 : 0.36}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Live Knee Flexion Wedge */}
      <mesh position={[0, 0, 0.012]}>
        <ringGeometry args={[0.42, 0.53, 32, 1, liveStartRad, liveLenRad]} />
        <meshBasicMaterial
          color={liveColor}
          transparent
          opacity={0.58}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Protractor tick marks at 0°, 30°, 60°, 90°, 120° */}
      {[0, 30, 60, 90, 120].map((deg) => {
        const a = degToRingAngle(deg)
        return (
          <mesh
            key={deg}
            position={[Math.cos(a) * 0.61, Math.sin(a) * 0.61, 0.014]}
            rotation={[0, 0, a]}
          >
            <planeGeometry args={[0.07, 0.018]} />
            <meshBasicMaterial
              color={deg === 90 ? '#f86b1d' : '#334155'}
              side={THREE.DoubleSide}
              transparent
              opacity={0.8}
              depthWrite={false}
            />
          </mesh>
        )
      })}
    </group>
  )
}

/** Stylized Clinical Rehab Stool / Chair visible smoothly in Seated posture */
function RehabChairModel({ visibleAlpha }: { visibleAlpha: number }) {
  if (visibleAlpha < 0.02) return null
  const transparent = visibleAlpha < 0.98
  const seatTopY = SEATED_HIP_Y - 0.36 // 2.30
  return (
    <group name="genuflex-rehab-chair" position={[0, 0, -0.35]}>
      {/* Padded seat cushion */}
      <mesh position={[0, seatTopY - 0.1, 0.12]} castShadow={!transparent} receiveShadow>
        <boxGeometry args={[2.15, 0.22, 1.82]} />
        <meshStandardMaterial color="#34475e" roughness={0.82} transparent={transparent} opacity={visibleAlpha} />
      </mesh>
      {/* Top comfort upholstery layer */}
      <mesh position={[0, seatTopY + 0.02, 0.14]} castShadow={!transparent} receiveShadow>
        <boxGeometry args={[2.06, 0.08, 1.72]} />
        <meshStandardMaterial color="#4b627d" roughness={0.88} transparent={transparent} opacity={visibleAlpha} />
      </mesh>
      {/* Backrest cushion & upright steel frame */}
      <mesh position={[0, seatTopY + 1.32, -0.82]} castShadow={!transparent}>
        <boxGeometry args={[1.95, 1.18, 0.18]} />
        <meshStandardMaterial color="#3b4f68" roughness={0.82} transparent={transparent} opacity={visibleAlpha} />
      </mesh>
      {[-0.72, 0.72].map((x, idx) => (
        <mesh key={`back-${idx}`} position={[x, seatTopY + 0.62, -0.78]} castShadow={!transparent}>
          <cylinderGeometry args={[0.045, 0.045, 1.45, 10]} />
          <meshStandardMaterial color="#8395a8" metalness={0.62} roughness={0.34} transparent={transparent} opacity={visibleAlpha} />
        </mesh>
      ))}
      {/* Four steel chair legs with floor rubber caps */}
      {[
        [-0.92, -0.68],
        [0.92, -0.68],
        [-0.92, 0.84],
        [0.92, 0.84],
      ].map(([x, z], idx) => (
        <group key={`leg-${idx}`} position={[x, 0, z]}>
          <mesh position={[0, (seatTopY - 0.18) / 2, 0]} castShadow={!transparent}>
            <cylinderGeometry args={[0.055, 0.062, seatTopY - 0.18, 12]} />
            <meshStandardMaterial color="#7d90a4" metalness={0.62} roughness={0.34} transparent={transparent} opacity={visibleAlpha} />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.075, 0.082, 0.08, 12]} />
            <meshStandardMaterial color="#1e293b" roughness={0.85} transparent={transparent} opacity={visibleAlpha} />
          </mesh>
        </group>
      ))}
      {/* Cross stretcher bars */}
      <mesh position={[0, 0.56, -0.68]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.032, 0.032, 1.82, 10]} />
        <meshStandardMaterial color="#8395a8" metalness={0.6} roughness={0.36} transparent={transparent} opacity={visibleAlpha} />
      </mesh>
      <mesh position={[-0.92, 0.56, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 1.5, 10]} />
        <meshStandardMaterial color="#8395a8" metalness={0.6} roughness={0.36} transparent={transparent} opacity={visibleAlpha} />
      </mesh>
      <mesh position={[0.92, 0.56, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 1.5, 10]} />
        <meshStandardMaterial color="#8395a8" metalness={0.6} roughness={0.36} transparent={transparent} opacity={visibleAlpha} />
      </mesh>
    </group>
  )
}

/** Stylized Athletic Rehab Sneaker mounted at ankle (0, 0, 0), sole bottom at y = -ANKLE_TO_SOLE (-0.42) */
function RehabSneaker({
  assets,
  xray,
  accentColor,
}: {
  assets: WearableAssets
  xray: boolean
  accentColor: string
}) {
  const upperMat = xray ? assets.shoeXrayMat : assets.shoeUpperMat
  const soleMat = xray ? assets.shoeXrayMat : assets.shoeSoleMat
  return (
    <group name="rehab-sneaker" position={[0, 0, 0]}>
      {/* Ankle collar cuff */}
      <mesh position={[0, -0.06, -0.02]} material={upperMat} castShadow={!xray}>
        <cylinderGeometry args={[0.19, 0.21, 0.16, 18]} />
      </mesh>
      {/* Midfoot upper body */}
      <mesh position={[0, -0.22, 0.18]} material={upperMat} castShadow={!xray}>
        <boxGeometry args={[0.36, 0.22, 0.68]} />
      </mesh>
      {/* Rounded toe box */}
      <mesh position={[0, -0.25, 0.54]} scale={[1, 0.72, 1.05]} material={upperMat} castShadow={!xray}>
        <sphereGeometry args={[0.175, 16, 14]} />
      </mesh>
      {/* Sport accent stripe */}
      <mesh position={[0, -0.22, 0.28]}>
        <boxGeometry args={[0.375, 0.05, 0.34]} />
        <meshStandardMaterial
          color={accentColor}
          roughness={0.52}
          transparent={xray}
          opacity={xray ? 0.32 : 1}
        />
      </mesh>
      {/* Cushioned white midsole + outsole (bottom right at y = -0.42) */}
      <mesh position={[0, -0.37, 0.2]} material={soleMat} castShadow={!xray} receiveShadow>
        <boxGeometry args={[0.39, 0.1, 0.86]} />
      </mesh>
      <mesh position={[0, -0.37, 0.62]} material={soleMat} castShadow={!xray}>
        <cylinderGeometry args={[0.19, 0.19, 0.1, 16]} />
      </mesh>
      <mesh position={[0, -0.37, -0.21]} material={soleMat} castShadow={!xray}>
        <cylinderGeometry args={[0.18, 0.18, 0.1, 16]} />
      </mesh>
    </group>
  )
}

/** Complete GENU-Flex V1 Wearable Hardware mounted onto the active leg (Right or Left) */
function GenuFlexV1BraceOverlay({
  sideSign,
  xray,
  textures,
  assets,
  partRefs,
  selectedPart,
  shinGroupRef,
}: {
  sideSign: number
  xray: boolean
  textures: GenuFlexTextureBundle
  assets: WearableAssets
  partRefs: MutableRefObject<Map<GenuFlexWearPartId, THREE.Group>>
  selectedPart: GenuFlexWearPartId | null
  shinGroupRef: MutableRefObject<THREE.Group | null>
}) {
  const gf = useSimulatorStore((s) => s.genuFlex)
  const knobSpinRef = useRef<THREE.Group | null>(null)
  const magnetSpinRef = useRef<THREE.Group | null>(null)
  const emergLeverRef = useRef<THREE.Group | null>(null)
  const emergLedMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const hallLedMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const statusLedMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const statusHaloRef = useRef<THREE.Sprite | null>(null)
  const statusHaloMatRef = useRef<THREE.SpriteMaterial | null>(null)
  const calibCapRef = useRef<THREE.Mesh | null>(null)
  const shinOverlayRef = useRef<THREE.Group | null>(null)
  const lastOledKeyRef = useRef('')

  const aluMat = xray ? assets.aluXrayMat : assets.aluMat
  const strapMat = xray ? assets.strapXrayMat : assets.strapMat
  const podShellMat = xray ? assets.plaXrayMat : assets.plaCreamMat
  const hingeMat = xray ? assets.darkHousingXrayMat : assets.darkHousingMat

  const podX = sideSign * 0.54
  const hingeX = sideSign * 0.49
  const faceRotY = sideSign * (Math.PI / 2)

  // Live 60 FPS hardware animation + real-time OLED texture redraw
  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const curGf = useSimulatorStore.getState().genuFlex
    const t = state.clock.elapsedTime

    // Sync shin brace overlay rotation directly with the anatomical shin pivot
    if (shinOverlayRef.current && shinGroupRef.current) {
      shinOverlayRef.current.rotation.x = shinGroupRef.current.rotation.x
    }

    // 1. Live OLED CanvasTexture refresh
    const oledKey = `${curGf.oled.powered}|${curGf.oled.present}|${curGf.oled.statusBadge}|${curGf.oled.lines.join('|')}`
    if (oledKey !== lastOledKeyRef.current) {
      lastOledKeyRef.current = oledKey
      renderGenuFlexOledCanvas(textures.oledCtx, textures.oledTexture, curGf.oled)
    }

    // 2. Resistance knob & internal AS5600 coaxial diametric magnet rotation (30° per level)
    const shaftRad = ((curGf.groundTruth.resistanceLevel - 1) * 30 * Math.PI) / 180
    if (knobSpinRef.current) {
      knobSpinRef.current.rotation.z = THREE.MathUtils.lerp(
        knobSpinRef.current.rotation.z,
        -shaftRad,
        1 - Math.exp(-14 * dt),
      )
    }
    if (magnetSpinRef.current) {
      magnetSpinRef.current.rotation.z = THREE.MathUtils.lerp(
        magnetSpinRef.current.rotation.z,
        -shaftRad,
        1 - Math.exp(-14 * dt),
      )
    }

    // 3. Emergency Release Lever pops outward when triggered + bright red pulsing LED
    if (emergLeverRef.current) {
      const triggered = curGf.faults.emergencyRelease
      emergLeverRef.current.rotation.z = THREE.MathUtils.lerp(
        emergLeverRef.current.rotation.z,
        triggered ? sideSign * 0.65 : 0,
        1 - Math.exp(-16 * dt),
      )
      emergLeverRef.current.position.z = THREE.MathUtils.lerp(
        emergLeverRef.current.position.z,
        triggered ? 0.09 : 0.03,
        1 - Math.exp(-16 * dt),
      )
    }
    if (emergLedMatRef.current) {
      const triggered = curGf.powerOn && curGf.faults.emergencyRelease
      const pulse = 0.6 + 0.4 * Math.sin(t * 10)
      emergLedMatRef.current.color.set(triggered ? '#ff3b30' : '#641e1e')
      emergLedMatRef.current.emissive.set(triggered ? '#ef4444' : '#000000')
      emergLedMatRef.current.emissiveIntensity = triggered ? 1.4 + pulse * 1.4 : 0
    }

    // 4. Hall Detent Sensor A3144 LED: Cyan steady when locked, pulsing Amber when resistanceNotLocked
    if (hallLedMatRef.current) {
      if (!curGf.powerOn) {
        hallLedMatRef.current.color.set('#1e3a5f')
        hallLedMatRef.current.emissive.set('#000000')
        hallLedMatRef.current.emissiveIntensity = 0
      } else if (curGf.faults.resistanceNotLocked) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 9)
        hallLedMatRef.current.color.set('#f59e0b')
        hallLedMatRef.current.emissive.set('#f59e0b')
        hallLedMatRef.current.emissiveIntensity = 0.7 + pulse * 1.8
      } else {
        hallLedMatRef.current.color.set('#38bdf8')
        hallLedMatRef.current.emissive.set('#0ea5e9')
        hallLedMatRef.current.emissiveIntensity = 1.65
      }
    }

    // 5. Status LED (GPIO6)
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

    // 6. Calibration Button depression feedback
    if (calibCapRef.current) {
      const pressed = curGf.calibButtonPressed || curGf.calibratingRemainingMs > 650
      calibCapRef.current.position.z = THREE.MathUtils.lerp(
        calibCapRef.current.position.z,
        pressed ? 0.03 : 0.072,
        1 - Math.exp(-20 * dt),
      )
    }
  })

  const isTargetHoldZone =
    gf.powerOn &&
    gf.kneeAngleDeg !== null &&
    gf.config.targetAngleDeg !== null &&
    Math.abs(gf.kneeAngleDeg - gf.config.targetAngleDeg) <= gf.config.toleranceDeg &&
    !gf.faults.emergencyRelease

  const thighImuOk = gf.powerOn && !gf.faults.thighImuDisconnected && !gf.faults.ad0AddressConflict
  const shinImuOk = gf.powerOn && !gf.faults.shinImuDisconnected && !gf.faults.ad0AddressConflict

  return (
    <group name="genuflex-v1-brace-overlay">
      {/* ============================================================
          1. MECHANICAL FRAME: Contoured Uprights + 2 Thigh Straps
          ============================================================ */}
      <WearablePartAnchor partId="wear-straps" partRefs={partRefs} position={[0, -1.15, 0]}>
        {/* Lateral & Medial anodized aluminum upper uprights */}
        <mesh position={[sideSign * 0.44, -0.05, 0]} material={aluMat} castShadow={!xray}>
          <boxGeometry args={[0.055, 1.88, 0.14]} />
        </mesh>
        <mesh position={[-sideSign * 0.42, -0.05, 0]} material={aluMat} castShadow={!xray}>
          <boxGeometry args={[0.05, 1.84, 0.12]} />
        </mesh>

        {/* Two ergonomic Neoprene + Velcro Thigh Straps */}
        {[0.54, -0.34].map((yOff, idx) => (
          <group key={`tstrap-${idx}`} position={[0, yOff, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={strapMat} castShadow={!xray}>
              <torusGeometry args={[0.42 - idx * 0.04, 0.058, 12, 30]} />
            </mesh>
            {/* Front Velcro buckle + orange pull tab */}
            <mesh position={[0, 0, 0.44 - idx * 0.04]}>
              <boxGeometry args={[0.24, 0.13, 0.045]} />
              <meshStandardMaterial
                color="#f86b1d"
                roughness={0.55}
                transparent={xray}
                opacity={xray ? 0.35 : 1}
              />
            </mesh>
          </group>
        ))}

        {/* Medial passive hinge disc */}
        <mesh position={[-sideSign * 0.43, -1.0, 0]} rotation={[0, 0, Math.PI / 2]} material={aluMat} castShadow={!xray}>
          <cylinderGeometry args={[0.24, 0.25, 0.08, 22]} />
        </mesh>

        <PartHighlightRing
          active={selectedPart === 'wear-straps'}
          radius={0.48}
          position={[0, 0.54, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </WearablePartAnchor>

      {/* ============================================================
          2. LATERAL THIGH ELECTRONICS POD (PLA Shell + Internal IoT)
          ============================================================ */}
      <group position={[podX, -1.04, 0]} rotation={[0, faceRotY, 0]}>
        {/* Curved ergonomic cream PLA electronics pod housing (translucent in X-Ray!) */}
        <mesh position={[0, 0, 0.05]} material={podShellMat} castShadow={!xray} receiveShadow>
          <boxGeometry args={[0.52, 1.18, 0.26]} />
        </mesh>
        {/* Dark navy structural mounting cradle against the aluminum upright */}
        <mesh position={[0, 0, -0.075]} material={hingeMat} castShadow={!xray}>
          <boxGeometry args={[0.46, 1.12, 0.05]} />
        </mesh>
        {/* Front OLED bezel trim */}
        <mesh position={[0, 0.1, 0.182]} material={hingeMat}>
          <boxGeometry args={[0.44, 0.36, 0.025]} />
        </mesh>

        {/* 2A. LIVE 0.96" OLED SSD1306 (0x3C) — Always outward-facing, never mirrored! */}
        <WearablePartAnchor partId="wear-oled" partRefs={partRefs} position={[0, 0.1, 0.198]}>
          <mesh>
            <planeGeometry args={[0.38, 0.24]} />
            <meshBasicMaterial map={textures.oledTexture} toneMapped={false} />
          </mesh>
          <PartHighlightRing active={selectedPart === 'wear-oled'} radius={0.23} position={[0, 0, 0.008]} />
        </WearablePartAnchor>

        {/* 2B. ORANGE CALIBRATION BUTTON (GPIO10) — Clickable in 3D! */}
        <WearablePartAnchor
          partId="wear-calib-button"
          partRefs={partRefs}
          position={[-0.12, 0.42, 0.175]}
          onCustomClick={() => useSimulatorStore.getState().triggerGenuFlexCalibration()}
        >
          {/* Switch housing */}
          <mesh position={[0, 0, 0.015]} castShadow>
            <boxGeometry args={[0.13, 0.13, 0.05]} />
            <meshStandardMaterial color="#1f2937" roughness={0.5} />
          </mesh>
          {/* Depressible orange tactile cap */}
          <mesh ref={calibCapRef} position={[0, 0, 0.072]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.052, 0.056, 0.055, 18]} />
            <meshStandardMaterial color="#f86b1d" roughness={0.4} />
          </mesh>
          <PartHighlightRing active={selectedPart === 'wear-calib-button'} radius={0.11} position={[0, 0, 0.06]} />
        </WearablePartAnchor>

        {/* 2C. 5mm STATUS LED (GPIO6) + Soft Glow Halo */}
        <WearablePartAnchor partId="wear-status-led" partRefs={partRefs} position={[0.12, 0.42, 0.185]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.048, 0.055, 0.04, 16]} />
            <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.032]}>
            <sphereGeometry args={[0.044, 16, 14]} />
            <meshStandardMaterial ref={statusLedMatRef} color="#22c55e" emissive="#22c55e" emissiveIntensity={1.6} />
          </mesh>
          <sprite ref={statusHaloRef} position={[0, 0, 0.05]} scale={[0.26, 0.26, 1]}>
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
          <PartHighlightRing active={selectedPart === 'wear-status-led'} radius={0.1} position={[0, 0, 0.05]} />
        </WearablePartAnchor>

        {/* 2D. INTERNAL ESP32-C3 SUPER MINI MCU (Upper PCB Bay — vividly revealed in X-Ray!) */}
        <WearablePartAnchor partId="wear-esp32" partRefs={partRefs} position={[0, 0.32, 0.04]}>
          <mesh castShadow>
            <boxGeometry args={[0.3, 0.4, 0.036]} />
            <meshStandardMaterial color="#1b2434" roughness={0.46} metalness={0.15} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[0.28, 0.38]} />
            <meshStandardMaterial map={textures.esp32C3Top} roughness={0.45} />
          </mesh>
          {/* USB-C receptacle peeking out top edge */}
          <mesh position={[0, 0.21, 0.02]} material={assets.silverMat}>
            <boxGeometry args={[0.11, 0.06, 0.045]} />
          </mesh>
          {/* Metallic RF shield */}
          <mesh position={[0, 0.02, 0.032]} material={assets.silverMat}>
            <boxGeometry args={[0.14, 0.14, 0.025]} />
          </mesh>
          <PartHighlightRing active={selectedPart === 'wear-esp32'} radius={0.24} position={[0, 0, 0.06]} />
        </WearablePartAnchor>

        {/* 2E. INTERNAL 4-CHANNEL I2C DISTRIBUTION HUB (Central Bus Splitter — Indigo PCB) */}
        <WearablePartAnchor partId="wear-i2c-hub" partRefs={partRefs} position={[-0.08, -0.14, 0.065]}>
          <mesh castShadow>
            <boxGeometry args={[0.26, 0.22, 0.034]} />
            <meshStandardMaterial color="#4338ca" roughness={0.46} metalness={0.1} />
          </mesh>
          {/* 4 white I2C distribution port shrouds */}
          {[-0.08, -0.025, 0.03, 0.085].map((x, idx) => (
            <mesh key={idx} position={[x, 0.02, 0.03]}>
              <boxGeometry args={[0.04, 0.065, 0.035]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.38} />
            </mesh>
          ))}
          {/* Green I2C bus power LED */}
          <mesh position={[0.08, -0.06, 0.024]}>
            <boxGeometry args={[0.03, 0.022, 0.015]} />
            <meshStandardMaterial
              color={gf.powerOn ? '#4ade80' : '#14532d'}
              emissive="#22c55e"
              emissiveIntensity={gf.powerOn ? 1.8 : 0.1}
            />
          </mesh>
          <PartHighlightRing active={selectedPart === 'wear-i2c-hub'} radius={0.18} position={[0, 0, 0.06]} />
        </WearablePartAnchor>

        {/* 2F. INTERNAL VBAT 100kΩ/100kΩ VOLTAGE DIVIDER (Teal PCB -> GPIO0) */}
        <WearablePartAnchor partId="wear-vbat-divider" partRefs={partRefs} position={[0.14, -0.16, 0.065]}>
          <mesh castShadow>
            <boxGeometry args={[0.16, 0.2, 0.032]} />
            <meshStandardMaterial color="#0f766e" roughness={0.46} metalness={0.1} />
          </mesh>
          {/* Two 100k precision SMD resistors */}
          {[-0.035, 0.035].map((x, idx) => (
            <mesh key={idx} position={[x, 0.02, 0.024]}>
              <boxGeometry args={[0.042, 0.07, 0.02]} />
              <meshStandardMaterial color="#1e293b" roughness={0.4} />
            </mesh>
          ))}
          {/* Filter capacitor */}
          <mesh position={[0, -0.055, 0.022]}>
            <boxGeometry args={[0.05, 0.03, 0.018]} />
            <meshStandardMaterial color="#b45309" roughness={0.4} />
          </mesh>
          <PartHighlightRing active={selectedPart === 'wear-vbat-divider'} radius={0.15} position={[0, 0, 0.06]} />
        </WearablePartAnchor>

        {/* 2G. INTERNAL LI-PO 3.7V POUCH + TP4056 + 3.3V BUCK-BOOST (Lower/Rear Bay) */}
        <WearablePartAnchor partId="wear-lipo" partRefs={partRefs} position={[0, -0.4, 0.015]}>
          {/* Silver aluminum-laminate Li-Po pouch cell */}
          <mesh position={[-0.04, 0, -0.01]} castShadow>
            <boxGeometry args={[0.36, 0.28, 0.085]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.32} />
          </mesh>
          {/* Amber Kapton protection tape strip */}
          <mesh position={[0.13, 0, -0.01]}>
            <boxGeometry args={[0.06, 0.27, 0.092]} />
            <meshStandardMaterial color="#d97706" roughness={0.32} />
          </mesh>
          {/* Mini TP4056 blue charger board + USB-C charge LED */}
          <mesh position={[-0.12, -0.02, 0.065]}>
            <boxGeometry args={[0.16, 0.14, 0.03]} />
            <meshStandardMaterial color="#1d4f8c" roughness={0.46} />
          </mesh>
          <mesh position={[-0.16, 0.02, 0.085]}>
            <boxGeometry args={[0.026, 0.026, 0.012]} />
            <meshStandardMaterial
              color={gf.usbCharging ? '#f87171' : '#334155'}
              emissive={gf.usbCharging ? '#ef4444' : '#000000'}
              emissiveIntensity={gf.usbCharging ? 1.8 : 0}
            />
          </mesh>
          {/* Mini 3.3V Buck-Boost green converter */}
          <mesh position={[0.1, -0.02, 0.065]}>
            <boxGeometry args={[0.16, 0.14, 0.03]} />
            <meshStandardMaterial color="#1b6b58" roughness={0.46} />
          </mesh>
          <PartHighlightRing active={selectedPart === 'wear-lipo'} radius={0.23} position={[0, 0, 0.1]} />
        </WearablePartAnchor>

        {/* Internal Pod Wire Traces (visible in X-Ray) */}
        {xray && (
          <group position={[0, 0, 0.095]}>
            <RoutedWire points={[[0, 0.16, 0], [-0.08, -0.04, 0]]} color="#f97316" radius={0.011} />
            <RoutedWire points={[[0.04, 0.16, 0], [-0.04, -0.04, 0]]} color="#eab308" radius={0.011} />
            <RoutedWire points={[[0.14, -0.06, 0], [0.09, 0.2, 0]]} color="#14b8a6" radius={0.011} />
            <RoutedWire points={[[0.1, -0.32, 0], [0.14, -0.22, 0]]} color="#ef4444" radius={0.012} />
            <RoutedWire points={[[-0.08, -0.03, 0], [0, 0.06, 0.06]]} color="#38bdf8" radius={0.01} />
          </group>
        )}
      </group>

      {/* ============================================================
          3. MPU6050 THIGH IMU (0x68) — Upper Lateral Thigh Cuff
          ============================================================ */}
      <WearablePartAnchor
        partId="wear-mpu-thigh"
        partRefs={partRefs}
        position={[sideSign * 0.49, -0.44, 0.08]}
        rotation={[0, faceRotY, 0]}
      >
        {/* Blue GY-521 PCB */}
        <mesh castShadow>
          <boxGeometry args={[0.3, 0.24, 0.036]} />
          <meshStandardMaterial color="#1d4f8c" roughness={0.46} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[0.28, 0.22]} />
          <meshStandardMaterial map={textures.mpu6050ThighTop} roughness={0.48} />
        </mesh>
        {/* QFN-24 MEMS IC */}
        <mesh position={[0, 0.01, 0.03]}>
          <boxGeometry args={[0.08, 0.08, 0.02]} />
          <meshStandardMaterial color="#181c26" roughness={0.42} />
        </mesh>
        {/* Status LED (green OK / red fault) */}
        <mesh position={[-0.09, 0.05, 0.028]}>
          <boxGeometry args={[0.032, 0.024, 0.018]} />
          <meshStandardMaterial
            color={thighImuOk ? '#4ade80' : '#ef4444'}
            emissive={thighImuOk ? '#22c55e' : '#ef4444'}
            emissiveIntensity={gf.powerOn ? 1.8 : 0.08}
          />
        </mesh>
        <PartHighlightRing active={selectedPart === 'wear-mpu-thigh'} radius={0.2} position={[0, 0, 0.05]} />
      </WearablePartAnchor>

      {/* ============================================================
          4. LATERAL POLYCENTRIC KNEE HINGE + AS5600 + 12-LEVEL KNOB
          ============================================================ */}
      <group position={[hingeX, -L_THIGH, 0]} rotation={[0, faceRotY, 0]}>
        {/* Main polycentric hinge housing drum */}
        <mesh rotation={[Math.PI / 2, 0, 0]} material={hingeMat} castShadow={!xray}>
          <cylinderGeometry args={[0.32, 0.34, 0.14, 28]} />
        </mesh>
        {/* Machined aluminum bevel ring */}
        <mesh position={[0, 0, 0.068]}>
          <torusGeometry args={[0.28, 0.026, 12, 28]} />
          <meshStandardMaterial color="#c6d0dd" metalness={0.82} roughness={0.24} />
        </mesh>

        {/* 4A. AS5600 (0x36) + Coaxial N52 Magnet + Clickable 12-Level Resistance Knob */}
        <WearablePartAnchor
          partId="wear-as5600-knob"
          partRefs={partRefs}
          position={[0, 0, 0.08]}
          onCustomClick={() => {
            const st = useSimulatorStore.getState()
            const nextLvl = (st.genuFlex.groundTruth.resistanceLevel % 12) + 1
            st.setGenuFlexResistanceLevel(nextLvl)
          }}
        >
          {/* Internal AS5600 white PCB (revealed clearly in X-Ray!) */}
          <group position={[0, 0, -0.05]}>
            <mesh>
              <boxGeometry args={[0.24, 0.24, 0.024]} />
              <meshStandardMaterial color="#eef2f6" roughness={0.44} />
            </mesh>
            <mesh position={[0, 0, 0.014]}>
              <planeGeometry args={[0.22, 0.22]} />
              <meshStandardMaterial map={textures.as5600Top} roughness={0.46} />
            </mesh>
            {/* Coaxial Red/Blue Diametric Magnet */}
            <group ref={magnetSpinRef} position={[0, 0, 0.036]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.075, 0.075, 0.036, 18, 1, false, 0, Math.PI]} />
                <meshStandardMaterial color="#dc4a38" metalness={0.35} roughness={0.32} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.075, 0.075, 0.036, 18, 1, false, Math.PI, Math.PI]} />
                <meshStandardMaterial color="#2d70c4" metalness={0.35} roughness={0.32} />
              </mesh>
            </group>
          </group>

          {/* Outer Rotating 12-Level Resistance Knob */}
          <group ref={knobSpinRef} position={[0, 0, 0.055]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow={!xray}>
              <cylinderGeometry args={[0.21, 0.23, 0.09, 24]} />
              <meshStandardMaterial
                color="#1f2d3e"
                metalness={0.45}
                roughness={0.38}
                transparent={xray}
                opacity={xray ? 0.34 : 1}
              />
            </mesh>
            {/* Printed 1..12 resistance dial face */}
            <mesh position={[0, 0, 0.048]}>
              <circleGeometry args={[0.2, 24]} />
              <meshStandardMaterial
                map={textures.resistanceDial}
                roughness={0.42}
                transparent={xray}
                opacity={xray ? 0.52 : 1}
              />
            </mesh>
            {/* Orange tactile pointer rib */}
            <mesh position={[0, 0.11, 0.058]}>
              <boxGeometry args={[0.036, 0.11, 0.025]} />
              <meshStandardMaterial color="#f86b1d" roughness={0.4} />
            </mesh>
          </group>

          <PartHighlightRing active={selectedPart === 'wear-as5600-knob'} radius={0.28} position={[0, 0, 0.09]} />
        </WearablePartAnchor>

        {/* 4B. HALL DETENT LOCK SENSOR A3144 (GPIO3) — Mounted on lower-rear (-Z) hinge rim */}
        <WearablePartAnchor
          partId="wear-hall-detent"
          partRefs={partRefs}
          position={[sideSign * 0.26, -0.22, 0.045]}
        >
          {/* Dark navy Hall breakout housing */}
          <mesh castShadow>
            <boxGeometry args={[0.16, 0.14, 0.07]} />
            <meshStandardMaterial color="#1e293b" roughness={0.48} />
          </mesh>
          {/* A3144 Hall sensing tip facing the detent ring */}
          <mesh position={[-sideSign * 0.06, 0.05, 0.01]}>
            <boxGeometry args={[0.05, 0.05, 0.04]} />
            <meshStandardMaterial color="#0f172a" roughness={0.38} />
          </mesh>
          {/* Live Lock Status LED: Cyan locked / pulsing Amber unlocked */}
          <mesh position={[0, -0.02, 0.042]}>
            <sphereGeometry args={[0.036, 14, 12]} />
            <meshStandardMaterial ref={hallLedMatRef} color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.6} />
          </mesh>
          <PartHighlightRing active={selectedPart === 'wear-hall-detent'} radius={0.14} position={[0, 0, 0.055]} />
        </WearablePartAnchor>

        {/* 4C. RED EMERGENCY RELEASE SWITCH LEVER (GPIO2) — Front-upper (+Z) hinge, clickable to trigger! */}
        <WearablePartAnchor
          partId="wear-emergency-switch"
          partRefs={partRefs}
          position={[-sideSign * 0.25, 0.25, 0.05]}
          onCustomClick={() => {
            const st = useSimulatorStore.getState()
            st.updateGenuFlexFaults({ emergencyRelease: !st.genuFlex.faults.emergencyRelease })
          }}
        >
          {/* Red micro-switch carrier mount */}
          <mesh castShadow>
            <boxGeometry args={[0.16, 0.14, 0.08]} />
            <meshStandardMaterial color="#991b1b" roughness={0.44} />
          </mesh>
          {/* Pivoting quick-release red safety lever arm */}
          <group ref={emergLeverRef} position={[0, -0.02, 0.03]}>
            <mesh position={[-sideSign * 0.07, 0.06, 0.03]} rotation={[0, 0, sideSign * 0.35]} castShadow>
              <boxGeometry args={[0.24, 0.052, 0.052]} />
              <meshStandardMaterial color="#ef4444" roughness={0.34} metalness={0.12} />
            </mesh>
            {/* White tactile safety tip */}
            <mesh position={[-sideSign * 0.17, 0.1, 0.03]}>
              <sphereGeometry args={[0.036, 12, 12]} />
              <meshStandardMaterial color="#fef2f2" roughness={0.35} />
            </mesh>
          </group>
          {/* Emergency Active Warning LED */}
          <mesh position={[sideSign * 0.04, -0.03, 0.048]}>
            <sphereGeometry args={[0.034, 14, 12]} />
            <meshStandardMaterial ref={emergLedMatRef} color="#641e1e" emissive="#000000" emissiveIntensity={0} />
          </mesh>
          <PartHighlightRing active={selectedPart === 'wear-emergency-switch'} radius={0.17} position={[0, 0.02, 0.07]} />
        </WearablePartAnchor>
      </group>

      {/* ============================================================
          5. LIVE 3D KNEE ANGLE PROTRACTOR ARC BESIDE HINGE
          ============================================================ */}
      <LiveKneeProtractorArc
        sideSign={sideSign}
        kneeAngleDeg={gf.groundTruth.kneeAngleDeg}
        targetHoldDeg={gf.config.targetAngleDeg}
        holdTolDeg={gf.config.toleranceDeg}
        inHoldZone={isTargetHoldZone}
        emergencyRelease={gf.faults.emergencyRelease}
      />

      {/* ============================================================
          6. ARTICULATED LOWER BRACE + 2 SHIN STRAPS + SHIN MPU6050 (0x69)
          ============================================================ */}
      <group ref={shinOverlayRef} position={[0, -L_THIGH, 0]}>
        {/* Lower Lateral & Medial Aluminum Uprights */}
        <mesh position={[sideSign * 0.41, -0.86, 0]} material={aluMat} castShadow={!xray}>
          <boxGeometry args={[0.052, 1.66, 0.13]} />
        </mesh>
        <mesh position={[-sideSign * 0.39, -0.86, 0]} material={aluMat} castShadow={!xray}>
          <boxGeometry args={[0.048, 1.62, 0.115]} />
        </mesh>

        {/* Two ergonomic Neoprene + Velcro Shin Straps */}
        {[-0.56, -1.34].map((yOff, idx) => (
          <group key={`sstrap-${idx}`} position={[0, yOff, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={strapMat} castShadow={!xray}>
              <torusGeometry args={[0.35 - idx * 0.045, 0.052, 12, 28]} />
            </mesh>
            {/* Teal Velcro pull tab */}
            <mesh position={[0, 0, 0.36 - idx * 0.045]}>
              <boxGeometry args={[0.2, 0.11, 0.04]} />
              <meshStandardMaterial
                color="#27a689"
                roughness={0.55}
                transparent={xray}
                opacity={xray ? 0.35 : 1}
              />
            </mesh>
          </group>
        ))}

        {/* MPU6050 SHIN IMU (0x69) — Mounted flush on lower lateral shin cuff */}
        <WearablePartAnchor
          partId="wear-mpu-shin"
          partRefs={partRefs}
          position={[sideSign * 0.44, -0.94, 0.06]}
          rotation={[0, faceRotY, 0]}
        >
          <mesh castShadow>
            <boxGeometry args={[0.28, 0.22, 0.036]} />
            <meshStandardMaterial color="#1d4f8c" roughness={0.46} metalness={0.1} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[0.26, 0.2]} />
            <meshStandardMaterial map={textures.mpu6050ShinTop} roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.01, 0.03]}>
            <boxGeometry args={[0.075, 0.075, 0.02]} />
            <meshStandardMaterial color="#181c26" roughness={0.42} />
          </mesh>
          <mesh position={[-0.085, 0.045, 0.028]}>
            <boxGeometry args={[0.03, 0.022, 0.018]} />
            <meshStandardMaterial
              color={shinImuOk ? '#4ade80' : '#ef4444'}
              emissive={shinImuOk ? '#22c55e' : '#ef4444'}
              emissiveIntensity={gf.powerOn ? 1.8 : 0.08}
            />
          </mesh>
          <PartHighlightRing active={selectedPart === 'wear-mpu-shin'} radius={0.19} position={[0, 0, 0.05]} />
        </WearablePartAnchor>
      </group>

      {/* ============================================================
          7. COLOR-CODED ROUTED 3D CABLES ALONG BRACE UPRIGHT
          ============================================================ */}
      {/* Pod -> Thigh MPU6050 (0x68) I2C harness */}
      <RoutedWire
        points={[
          [sideSign * 0.5, -0.78, 0.05],
          [sideSign * 0.5, -0.62, 0.09],
          [sideSign * 0.49, -0.46, 0.08],
        ]}
        color="#f97316"
        radius={xray ? 0.015 : 0.011}
      />
      <RoutedWire
        points={[
          [sideSign * 0.5, -0.78, 0.01],
          [sideSign * 0.5, -0.62, 0.05],
          [sideSign * 0.49, -0.46, 0.04],
        ]}
        color="#eab308"
        radius={xray ? 0.015 : 0.011}
      />

      {/* Pod -> Emergency Release (GPIO2, red) & Hall Detent (GPIO3, violet) */}
      <RoutedWire
        points={[
          [sideSign * 0.5, -1.48, 0.08],
          [sideSign * 0.51, -1.72, 0.18],
          [sideSign * 0.5, -1.9, 0.24],
        ]}
        color="#ef4444"
        radius={xray ? 0.015 : 0.011}
      />
      <RoutedWire
        points={[
          [sideSign * 0.5, -1.52, -0.06],
          [sideSign * 0.51, -1.92, -0.18],
          [sideSign * 0.5, -2.36, -0.24],
        ]}
        color="#8b5cf6"
        radius={xray ? 0.015 : 0.011}
      />

      {/* Dynamic flexing I2C harness across knee hinge to Shin MPU6050 (0x69) */}
      <DynamicKneeFlexCable
        sideSign={sideSign}
        kneeAngleDeg={gf.groundTruth.kneeAngleDeg}
        color="#f97316"
        zOffset={0.04}
        xray={xray}
      />
      <DynamicKneeFlexCable
        sideSign={sideSign}
        kneeAngleDeg={gf.groundTruth.kneeAngleDeg}
        color="#eab308"
        zOffset={0.0}
        xExtra={0.018}
        xray={xray}
      />
      {xray && (
        <DynamicKneeFlexCable
          sideSign={sideSign}
          kneeAngleDeg={gf.groundTruth.kneeAngleDeg}
          color="#ef4444"
          zOffset={-0.04}
          xExtra={-0.014}
          xray={xray}
        />
      )}
    </group>
  )
}

/** Main Full-Body Wearable Assembly with Standing / Seated / X-Ray Animation & Direct Shin Drag */
export function GenuFlexV1WearableAssembly({
  posture,
  textures,
  partRefs,
  onLegDragChange,
}: {
  posture: GenuFlexWearPosture
  textures: GenuFlexTextureBundle
  partRefs: MutableRefObject<Map<GenuFlexWearPartId, THREE.Group>>
  onLegDragChange: (dragging: boolean) => void
}) {
  const legSide = useSimulatorStore((s) => s.genuFlex.legSide)
  const selectedPart = useSimulatorStore((s) => s.genuFlexWearSelectedPart)
  const isLeft = legSide === 'left'
  const xray = posture === 'xray'
  const isSeated = posture === 'seated'

  const assets = useMemo(() => createWearableAssets(), [])
  useEffect(() => () => assets.dispose(), [assets])

  // Animated rig refs
  const bodyRootRef = useRef<THREE.Group | null>(null)
  const rightThighRef = useRef<THREE.Group | null>(null)
  const rightShinRef = useRef<THREE.Group | null>(null)
  const leftThighRef = useRef<THREE.Group | null>(null)
  const leftShinRef = useRef<THREE.Group | null>(null)
  const chairAlphaRef = useRef(0)
  const chairGroupRef = useRef<THREE.Group | null>(null)

  // Direct 3D shin pointer drag state
  const dragActiveRef = useRef(false)
  const dragPlaneRef = useRef(new THREE.Plane(new THREE.Vector3(1, 0, 0), 0))
  const hitPointRef = useRef(new THREE.Vector3())
  const kneeWorldRef = useRef(new THREE.Vector3())

  const skinMat = xray ? assets.skinXrayMat : assets.skinMat
  const shortsMat = xray ? assets.shortsXrayMat : assets.shortsMat
  const shirtMat = xray ? assets.shirtXrayMat : assets.shirtMat

  // Smooth posture + knee kinematics animation every frame
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const k = 1 - Math.exp(-9 * dt)
    const kKnee = 1 - Math.exp(-15 * dt)
    const gf = useSimulatorStore.getState().genuFlex
    const seatedTarget = posture === 'seated'

    // Body pelvis root height & subtle Z shift to sit squarely on the chair cushion
    if (bodyRootRef.current) {
      const targetY = seatedTarget ? SEATED_HIP_Y : STANDING_HIP_Y
      const targetZ = seatedTarget ? -0.18 : 0
      bodyRootRef.current.position.y = THREE.MathUtils.lerp(bodyRootRef.current.position.y, targetY, k)
      bodyRootRef.current.position.z = THREE.MathUtils.lerp(bodyRootRef.current.position.z, targetZ, k)
    }

    // Smoothly scale/fade rehab chair in Seated mode
    chairAlphaRef.current = THREE.MathUtils.lerp(chairAlphaRef.current, seatedTarget ? 1 : 0, k)
    if (chairGroupRef.current) {
      chairGroupRef.current.visible = chairAlphaRef.current > 0.02
      const sc = 0.85 + 0.15 * chairAlphaRef.current
      chairGroupRef.current.scale.set(sc, sc, sc)
    }

    const bracedKneeRad = (gf.groundTruth.kneeAngleDeg * Math.PI) / 180
    const hipSeatedRad = -Math.PI / 2
    const unbracedSeatedKneeRad = (84 * Math.PI) / 180

    const bracedThigh = isLeft ? leftThighRef.current : rightThighRef.current
    const bracedShin = isLeft ? leftShinRef.current : rightShinRef.current
    const freeThigh = isLeft ? rightThighRef.current : leftThighRef.current
    const freeShin = isLeft ? rightShinRef.current : leftShinRef.current

    // Braced leg: thigh horizontal when seated, slight forward lift if knee deeply flexed while standing
    const bracedHipTarget = seatedTarget
      ? hipSeatedRad
      : -Math.min(0.18, (gf.groundTruth.kneeAngleDeg / 135) * 0.16)
    if (bracedThigh) {
      bracedThigh.rotation.x = THREE.MathUtils.lerp(bracedThigh.rotation.x, bracedHipTarget, k)
    }
    if (bracedShin) {
      bracedShin.rotation.x = THREE.MathUtils.lerp(bracedShin.rotation.x, bracedKneeRad, kKnee)
    }

    // Non-braced support leg: straight planted when standing, comfortably bent when seated
    if (freeThigh) {
      freeThigh.rotation.x = THREE.MathUtils.lerp(freeThigh.rotation.x, seatedTarget ? hipSeatedRad : 0, k)
    }
    if (freeShin) {
      freeShin.rotation.x = THREE.MathUtils.lerp(freeShin.rotation.x, seatedTarget ? unbracedSeatedKneeRad : 0, k)
    }
  })

  // Direct 3D pointer drag on the braced lower leg (works in Seated, Standing & X-Ray, both Left & Right!)
  const handleBracedShinPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const bracedThigh = isLeft ? leftThighRef.current : rightThighRef.current
    const bracedShin = isLeft ? leftShinRef.current : rightShinRef.current
    if (!bracedThigh || !bracedShin) return

    bracedShin.getWorldPosition(kneeWorldRef.current)
    dragPlaneRef.current.set(new THREE.Vector3(1, 0, 0), -kneeWorldRef.current.x)
    dragActiveRef.current = true
    onLegDragChange(true)

    const st = useSimulatorStore.getState()
    if (st.genuFlex.autoDemoActive) st.setGenuFlexAutoDemo(false)
    ;(e.target as unknown as { setPointerCapture?: (id: number) => void })?.setPointerCapture?.(e.pointerId)
  }

  const handleBracedShinPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!dragActiveRef.current) return
    e.stopPropagation()
    const bracedThigh = isLeft ? leftThighRef.current : rightThighRef.current
    if (!bracedThigh) return
    if (e.ray.intersectPlane(dragPlaneRef.current, hitPointRef.current)) {
      const localPt = bracedThigh.worldToLocal(hitPointRef.current.clone())
      const dy = localPt.y - -L_THIGH
      const dz = localPt.z
      // Straight leg down = (0, -1, 0) => 0°, bent backward = -Z => positive angle up to 135°
      let deg = (Math.atan2(-dz, -dy) * 180) / Math.PI
      if (deg < -25) deg += 360
      deg = Math.max(0, Math.min(135, deg))
      useSimulatorStore.getState().setGenuFlexKneeAngle(Math.round(deg))
    }
  }

  const handleBracedShinPointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!dragActiveRef.current) return
    e.stopPropagation()
    dragActiveRef.current = false
    onLegDragChange(false)
  }

  const renderLeg = (leg: 'right' | 'left') => {
    const isBraced = (leg === 'left') === isLeft
    const xPos = leg === 'right' ? -HIP_OFFSET_X : HIP_OFFSET_X
    const sideSign = leg === 'left' ? 1 : -1
    const thighRef = leg === 'right' ? rightThighRef : leftThighRef
    const shinRef = leg === 'right' ? rightShinRef : leftShinRef

    return (
      <group key={leg} ref={thighRef} name={`human-${leg}-leg`} position={[xPos, 0, 0]}>
        {/* Hip socket sphere */}
        <mesh position={[0, 0, 0]} material={shortsMat} castShadow={!xray}>
          <sphereGeometry args={[0.41, 20, 18]} />
        </mesh>

        {/* Athletic shorts upper thigh sleeve */}
        <mesh position={[0, -0.44, 0]} material={shortsMat} castShadow={!xray}>
          <cylinderGeometry args={[0.41, 0.39, 0.88, 22]} />
        </mesh>

        {/* Sculpted lower thigh (femur) */}
        <mesh position={[0, -1.48, 0]} material={skinMat} castShadow={!xray}>
          <cylinderGeometry args={[0.37, 0.32, 1.32, 24]} />
        </mesh>

        {/* Anatomical Patellar Knee Joint Sphere */}
        <mesh position={[0, -L_THIGH, 0.03]} material={skinMat} castShadow={!xray}>
          <sphereGeometry args={[0.325, 22, 20]} />
        </mesh>

        {/* Articulated Lower Leg (Shin + Calf + Ankle + Rehab Sneaker) */}
        <group
          ref={shinRef}
          name={`human-${leg}-shin`}
          position={[0, -L_THIGH, 0]}
          onPointerDown={isBraced ? handleBracedShinPointerDown : undefined}
          onPointerMove={isBraced ? handleBracedShinPointerMove : undefined}
          onPointerUp={isBraced ? handleBracedShinPointerUp : undefined}
          onPointerCancel={isBraced ? handleBracedShinPointerUp : undefined}
        >
          {/* Upper calf swell */}
          <mesh position={[0, -0.68, -0.04]} material={skinMat} castShadow={!xray}>
            <cylinderGeometry args={[0.29, 0.31, 0.96, 22]} />
          </mesh>
          {/* Tapered lower shin toward ankle */}
          <mesh position={[0, -1.54, -0.01]} material={skinMat} castShadow={!xray}>
            <cylinderGeometry args={[0.28, 0.19, 1.0, 22]} />
          </mesh>
          {/* Ankle sphere */}
          <mesh position={[0, -L_SHIN, 0]} material={skinMat} castShadow={!xray}>
            <sphereGeometry args={[0.195, 16, 14]} />
          </mesh>

          {/* Rehab Sneaker */}
          <group position={[0, -L_SHIN, 0]}>
            <RehabSneaker assets={assets} xray={xray} accentColor={isBraced ? '#f86b1d' : '#27a689'} />
          </group>

          {/* Subtle interactive drag ring on braced lower leg in Seated mode */}
          {isBraced && isSeated && (
            <mesh position={[0, -1.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.35, 0.018, 10, 28]} />
              <meshStandardMaterial color="#f86b1d" emissive="#f86b1d" emissiveIntensity={0.65} roughness={0.3} />
            </mesh>
          )}
        </group>

        {/* Mount complete GENU-Flex V1 Wearable IoT Hardware onto the chosen leg! */}
        {isBraced && (
          <GenuFlexV1BraceOverlay
            sideSign={sideSign}
            xray={xray}
            textures={textures}
            assets={assets}
            partRefs={partRefs}
            selectedPart={selectedPart}
            shinGroupRef={shinRef}
          />
        )}
      </group>
    )
  }

  return (
    <group name="genuflex-v1-wearable-root">
      {/* Studio Rehabilitation Chair (appears smoothly in Seated posture) */}
      <group ref={chairGroupRef} visible={isSeated}>
        <RehabChairModel visibleAlpha={isSeated ? 1 : 0} />
      </group>

      {/* Standing Foot Alignment Pad on Studio Floor (subtle reference disc) */}
      <mesh position={[0, 0.006, 0.18]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[1.05, 1.12, 48]} />
        <meshBasicMaterial color="#94a3b8" transparent opacity={0.3} depthWrite={false} />
      </mesh>

      {/* Full Lower-Body + Pelvis + Torso Silhouette Root */}
      <group ref={bodyRootRef} position={[0, STANDING_HIP_Y, 0]}>
        {/* Pelvis / Athletic Shorts Block */}
        <mesh position={[0, 0.16, 0]} scale={[1.15, 0.72, 0.76]} material={shortsMat} castShadow={!xray}>
          <cylinderGeometry args={[0.74, 0.78, 0.92, 24]} />
        </mesh>
        {/* Waistband accent */}
        <mesh position={[0, 0.54, 0]} scale={[1.12, 1, 0.74]}>
          <cylinderGeometry args={[0.75, 0.75, 0.14, 24]} />
          <meshStandardMaterial
            color="#f86b1d"
            roughness={0.65}
            transparent={xray}
            opacity={xray ? 0.25 : 0.9}
          />
        </mesh>

        {/* Stylized Lower Torso / Athletic Tee Silhouette (gives immediate human proportion) */}
        <mesh position={[0, 1.12, 0]} scale={[1.08, 1, 0.72]} material={shirtMat} castShadow={!xray}>
          <cylinderGeometry args={[0.78, 0.73, 1.06, 24]} />
        </mesh>
        <mesh position={[0, 1.65, 0]} scale={[1.08, 0.28, 0.72]} material={shirtMat}>
          <sphereGeometry args={[0.78, 22, 14]} />
        </mesh>

        {/* BOTH Human Legs (Right = -X, Left = +X) */}
        {renderLeg('right')}
        {renderLeg('left')}
      </group>
    </group>
  )
}

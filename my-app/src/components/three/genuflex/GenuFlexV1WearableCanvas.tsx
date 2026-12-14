/**
 * GenuFlexV1WearableCanvas — Interactive 3D Wearable Studio Stage for Lesson 23 (GENU-Flex V1)
 *
 * Features:
 * - Native Learn ESP32 3D studio stage (StudioEnvironment, DraftingFloor, InkOutlinePostProcess, WebGLBoundary)
 * - 3 smoothly framed Wearable Postures: Standing 3D ('standing'), Seated Rehab ('seated'), X-Ray IoT ('xray')
 * - Dynamic Left / Right leg mounting toggle ('right' / 'left') with automatic lateral camera framing
 * - Quick camera angle buttons: Side ('side') / Front ('front') / 3/4 Orbit ('threeQuarter')
 * - Full keyboard navigation (WASD pan, Q/E rotate, +/- zoom, R reset, Space run/stop, [/] lessons, Esc clear)
 * - Toggleable projected 3D callout labels + floating Wearable Part Inspector Card (13 hardware zones)
 * - Compact corner Wearable Telemetry HUD pill (knee angle, movement_phase, resistance/lock, E-Release, hold)
 */

import {
  type ComponentRef,
  type MutableRefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import {
  type GenuFlexWearPartId,
  type GenuFlexWearPosture,
  useSimulatorStore,
} from '../../../store/useSimulatorStore.ts'
import {
  GENUFLEX_V1_WEAR_PARTS,
  type GenuFlexWearPart,
} from '../../../data/genuFlexV1Data.ts'
import { pickGenuLang } from '../../../data/genuFlexData.ts'
import type { GenuFlexLegSide, GenuFlexMovementPhase } from '../../../engine/genuFlexSim.ts'
import { DraftingFloor, StudioEnvironment } from '../DraftingFloor.tsx'
import { InkOutlinePostProcess } from '../InkOutlinePostProcess.tsx'
import { WebGLBoundary } from '../WebGLBoundary.tsx'
import { isWebGL2Available } from '../webglSupport.ts'
import { createGenuFlexTextures } from './genuFlexTextures.ts'
import { GenuFlexV1WearableAssembly } from './GenuFlexV1WearableModels.tsx'
import { GenuFlexV1ExplodedAssembly } from './GenuFlexV1ExplodedModels.tsx'
import { GenuFlexV1ExplodedWires } from './GenuFlexV1ExplodedWires.tsx'
import {
  GENUFLEX_V1_PARTS,
  GENUFLEX_V1_PART_MAP,
  type GenuFlexV1BoardPartId,
  getGenuFlexV1WiresForPart,
  getGenuFlexV1WiresForWearPart,
} from './genuFlexV1Layout.ts'

type WearCameraAngle = 'threeQuarter' | 'side' | 'front'

interface CameraPreset {
  target: [number, number, number]
  azDeg: number
  elDeg: number
  zoom: number
  dist: number
}

function getCameraPreset(
  posture: GenuFlexWearPosture,
  legSide: GenuFlexLegSide,
  angle: WearCameraAngle,
  panelOpen = false,
): CameraPreset {
  // sideSign = -1 for Right leg (outer face -X), +1 for Left leg (outer face +X)
  const s = legSide === 'left' ? 1 : -1

  if (posture === 'seated') {
    const target: [number, number, number] = [s * 0.16, 2.25, 0.72]
    if (angle === 'side') return { target, azDeg: s * 86, elDeg: 10, zoom: 96, dist: 16.5 }
    if (angle === 'front') return { target: [0, 2.35, 0.55], azDeg: s * 10, elDeg: 14, zoom: 88, dist: 17.5 }
    return { target, azDeg: s * 52, elDeg: 16, zoom: 92, dist: 17 }
  }

  if (posture === 'xray') {
    const target: [number, number, number] = [s * 0.48, 2.85, 0.05]
    if (angle === 'side') return { target, azDeg: s * 88, elDeg: 8, zoom: 122, dist: 14.5 }
    if (angle === 'front') return { target: [s * 0.25, 2.95, 0.05], azDeg: s * 14, elDeg: 12, zoom: 104, dist: 16 }
    return { target, azDeg: s * 62, elDeg: 13, zoom: 114, dist: 15.2 }
  }

  if (posture === 'exploded') {
    const target: [number, number, number] = panelOpen ? [-1.35, 1.35, 0.25] : [0.0, 1.35, 0.2]
    const zScale = panelOpen ? 0.86 : 1
    if (angle === 'side') return { target, azDeg: 82, elDeg: 14, zoom: Math.round(70 * zScale), dist: 22 }
    if (angle === 'front') return { target, azDeg: 0, elDeg: 22, zoom: Math.round(66 * zScale), dist: 22.5 }
    return { target, azDeg: 26, elDeg: 25, zoom: Math.round(64 * zScale), dist: 23 }
  }

  if (posture === 'wiring') {
    const target: [number, number, number] = panelOpen ? [-1.45, 0.15, 0.2] : [-0.15, 0.15, 0.15]
    const zScale = panelOpen ? 0.82 : 0.96
    if (angle === 'side') return { target, azDeg: 78, elDeg: 36, zoom: Math.round(72 * zScale), dist: 22 }
    if (angle === 'front') return { target, azDeg: 0, elDeg: 78, zoom: Math.round(74 * zScale), dist: 22.5 }
    return { target, azDeg: 12, elDeg: 54, zoom: Math.round(70 * zScale), dist: 23 }
  }

  // Default: 'standing' — full lower-body & knee brace standing cleanly on DraftingFloor
  const target: [number, number, number] = [s * 0.12, 2.95, 0.08]
  if (angle === 'side') return { target: [s * 0.28, 2.8, 0.05], azDeg: s * 86, elDeg: 10, zoom: 88, dist: 17.5 }
  if (angle === 'front') return { target: [0, 2.95, 0.08], azDeg: s * 6, elDeg: 12, zoom: 80, dist: 18.5 }
  return { target, azDeg: s * 44, elDeg: 15, zoom: 82, dist: 18.2 }
}

function offsetFromAngles(azDeg: number, elDeg: number, dist: number): THREE.Vector3 {
  const az = (azDeg * Math.PI) / 180
  const el = (elDeg * Math.PI) / 180
  return new THREE.Vector3(
    Math.sin(az) * Math.cos(el) * dist,
    Math.sin(el) * dist,
    Math.cos(az) * Math.cos(el) * dist,
  )
}

const WEAR_PART_MAP = new Map<GenuFlexWearPartId, GenuFlexWearPart>(
  GENUFLEX_V1_WEAR_PARTS.map((p) => [p.id, p]),
)

const STANDARD_CALLOUT_IDS = new Set<GenuFlexWearPartId>([
  'wear-oled',
  'wear-mpu-thigh',
  'wear-as5600-knob',
  'wear-emergency-switch',
  'wear-hall-detent',
  'wear-mpu-shin',
])

const XRAY_CALLOUT_IDS = new Set<GenuFlexWearPartId>([
  'wear-esp32',
  'wear-i2c-hub',
  'wear-lipo',
  'wear-vbat-divider',
  'wear-mpu-thigh',
  'wear-as5600-knob',
  'wear-emergency-switch',
  'wear-hall-detent',
  'wear-mpu-shin',
])

const CALLOUT_SCREEN_OFFSETS: Partial<Record<GenuFlexWearPartId, [number, number]>> = {
  'wear-mpu-thigh': [-38, -24],
  'wear-esp32': [-54, -26],
  'wear-oled': [-52, -6],
  'wear-i2c-hub': [-62, 12],
  'wear-vbat-divider': [58, -10],
  'wear-lipo': [56, 18],
  'wear-emergency-switch': [54, -26],
  'wear-as5600-knob': [54, 4],
  'wear-hall-detent': [-52, 22],
  'wear-mpu-shin': [44, 18],
  'wear-calib-button': [-42, -28],
  'wear-status-led': [36, -30],
}

function WearableCameraRig({
  posture,
  legSide,
  camAngle,
  camAngleSeq,
  compassNeedleRef,
  partRefs,
  boardPartRefs,
  legDragging,
  onSelectBoardPart,
}: {
  posture: GenuFlexWearPosture
  legSide: GenuFlexLegSide
  camAngle: WearCameraAngle
  camAngleSeq: number
  compassNeedleRef?: MutableRefObject<SVGGElement | null>
  partRefs: MutableRefObject<Map<GenuFlexWearPartId, THREE.Group>>
  boardPartRefs: MutableRefObject<Map<GenuFlexV1BoardPartId, THREE.Group>>
  legDragging: boolean
  onSelectBoardPart: (partId: GenuFlexV1BoardPartId | null) => void
}) {
  const projection = useSimulatorStore((s) => s.cameraProjection)
  const autoRotate = useSimulatorStore((s) => s.autoRotate)
  const explodedWiringOpen = useSimulatorStore((s) => s.explodedWiringOpen)
  const cameraCommand = useSimulatorStore((s) => s.cameraCommand)
  const stageAction = useSimulatorStore((s) => s.stageAction)
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null)
  const keysRef = useRef<Set<string>>(new Set())
  const { camera, size } = useThree()

  const initPreset = useMemo(() => getCameraPreset('standing', 'right', 'threeQuarter'), [])
  const desiredTargetRef = useRef(new THREE.Vector3(...initPreset.target))
  const desiredOffsetRef = useRef(offsetFromAngles(initPreset.azDeg, initPreset.elDeg, initPreset.dist))
  const desiredZoomRef = useRef(initPreset.zoom)
  const animatingRef = useRef(true)
  const lastCamSeqRef = useRef(cameraCommand.seq)
  const lastActionSeqRef = useRef(stageAction.seq)

  // Smoothly frame camera whenever posture, leg side, panel open state, or quick angle changes
  useEffect(() => {
    const p = getCameraPreset(posture, legSide, camAngle, explodedWiringOpen)
    desiredTargetRef.current.set(...p.target)
    desiredOffsetRef.current.copy(offsetFromAngles(p.azDeg, p.elDeg, p.dist))
    desiredZoomRef.current = p.zoom
    animatingRef.current = true
  }, [posture, legSide, camAngle, camAngleSeq, explodedWiringOpen])

  // Keyboard shortcuts matching Learn ESP32 studio
  useEffect(() => {
    const isTyping = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false
      return ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return
      const key = e.key.toLowerCase()
      if (['w', 'a', 's', 'd', 'q', 'e'].includes(key)) {
        keysRef.current.add(key)
      } else if (key === 'r') {
        useSimulatorStore.getState().dispatchCamera('reset')
      } else if (key === '+' || key === '=') {
        useSimulatorStore.getState().dispatchCamera('zoomIn')
      } else if (key === '-' || key === '_') {
        useSimulatorStore.getState().dispatchCamera('zoomOut')
      } else if (e.key === ' ') {
        if ((e.target as HTMLElement)?.tagName !== 'BUTTON') {
          e.preventDefault()
          useSimulatorStore.getState().toggleRunning()
        }
      } else if (e.key === '[') {
        useSimulatorStore.getState().prevLesson()
      } else if (e.key === ']') {
        useSimulatorStore.getState().nextLesson()
      } else if (e.key === 'Escape') {
        const st = useSimulatorStore.getState()
        st.setGenuFlexWearSelectedPart(null)
        st.setGenuFlexWearFocusedWireId(null)
        onSelectBoardPart(null)
        if (st.genuFlexDashboardOpen) st.setGenuFlexDashboardOpen(false)
        if (st.activeDrawer !== 'none') st.setActiveDrawer('none')
      }
    }
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase())
    const onBlur = () => keysRef.current.clear()
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [onSelectBoardPart])

  // Handle viewbar camera buttons
  useEffect(() => {
    if (cameraCommand.seq === lastCamSeqRef.current) return
    lastCamSeqRef.current = cameraCommand.seq
    const controls = controlsRef.current
    if (!controls) return
    const offset = camera.position.clone().sub(controls.target)

    switch (cameraCommand.type) {
      case 'reset': {
        const st = useSimulatorStore.getState()
        const p = getCameraPreset(st.genuFlexWearPosture, st.genuFlex.legSide, camAngle, st.explodedWiringOpen)
        desiredTargetRef.current.set(...p.target)
        desiredOffsetRef.current.copy(offsetFromAngles(p.azDeg, p.elDeg, p.dist))
        desiredZoomRef.current = p.zoom
        animatingRef.current = true
        break
      }
      case 'rotateLeft':
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 4)
        desiredTargetRef.current.copy(controls.target)
        desiredOffsetRef.current.copy(offset)
        desiredZoomRef.current = camera instanceof THREE.OrthographicCamera ? camera.zoom : initPreset.zoom
        animatingRef.current = true
        break
      case 'rotateRight':
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4)
        desiredTargetRef.current.copy(controls.target)
        desiredOffsetRef.current.copy(offset)
        desiredZoomRef.current = camera instanceof THREE.OrthographicCamera ? camera.zoom : initPreset.zoom
        animatingRef.current = true
        break
      case 'zoomIn':
        if (camera instanceof THREE.OrthographicCamera) {
          desiredZoomRef.current = Math.min(220, camera.zoom * 1.24)
        } else {
          offset.multiplyScalar(0.82)
          if (offset.length() < 4.5) offset.setLength(4.5)
        }
        desiredTargetRef.current.copy(controls.target)
        desiredOffsetRef.current.copy(offset)
        animatingRef.current = true
        break
      case 'zoomOut':
        if (camera instanceof THREE.OrthographicCamera) {
          desiredZoomRef.current = Math.max(32, camera.zoom / 1.24)
        } else {
          offset.multiplyScalar(1.22)
          if (offset.length() > 38) offset.setLength(38)
        }
        desiredTargetRef.current.copy(controls.target)
        desiredOffsetRef.current.copy(offset)
        animatingRef.current = true
        break
      case 'focus':
        if (cameraCommand.target) {
          desiredTargetRef.current.set(...cameraCommand.target)
          desiredOffsetRef.current.copy(offset)
          desiredZoomRef.current = camera instanceof THREE.OrthographicCamera ? Math.max(camera.zoom, 108) : 108
          animatingRef.current = true
        }
        break
    }
  }, [cameraCommand, camera, camAngle, initPreset.zoom])

  // Sync Components Drawer & Fit Panel click-to-focus actions
  useEffect(() => {
    if (stageAction.seq === lastActionSeqRef.current) return
    lastActionSeqRef.current = stageAction.seq
    if (stageAction.kind === 'clearSelect') {
      useSimulatorStore.getState().setGenuFlexWearSelectedPart(null)
      onSelectBoardPart(null)
      return
    }
    if ((stageAction.kind === 'focusPart' || stageAction.kind === 'selectPart') && stageAction.target) {
      const targetId = stageAction.target
      if (GENUFLEX_V1_PART_MAP.has(targetId as GenuFlexV1BoardPartId)) {
        const bId = targetId as GenuFlexV1BoardPartId
        const bMeta = GENUFLEX_V1_PART_MAP.get(bId)!
        onSelectBoardPart(bId)
        useSimulatorStore.getState().setGenuFlexWearSelectedPart(bMeta.wearPartId)
        const grp = boardPartRefs.current.get(bId)
        if (grp) {
          const wp = new THREE.Vector3()
          grp.getWorldPosition(wp)
          desiredTargetRef.current.copy(wp)
          desiredZoomRef.current = 108
          animatingRef.current = true
        }
        return
      }
      const partId = targetId as GenuFlexWearPartId
      if (WEAR_PART_MAP.has(partId)) {
        useSimulatorStore.getState().setGenuFlexWearSelectedPart(partId)
        const matchingBoard = GENUFLEX_V1_PARTS.find((p) => p.wearPartId === partId)
        if (matchingBoard) onSelectBoardPart(matchingBoard.id)
        const grp =
          posture === 'exploded' || posture === 'wiring'
            ? matchingBoard
              ? boardPartRefs.current.get(matchingBoard.id)
              : undefined
            : partRefs.current.get(partId)
        if (grp) {
          const wp = new THREE.Vector3()
          grp.getWorldPosition(wp)
          desiredTargetRef.current.copy(wp)
          desiredZoomRef.current = posture === 'exploded' || posture === 'wiring' ? 104 : 122
          animatingRef.current = true
        }
      }
    }
  }, [stageAction, partRefs, boardPartRefs, posture, onSelectBoardPart])

  useFrame((state, rawDelta) => {
    const activeCam = state.camera
    const dt = Math.min(rawDelta, 0.05)
    const controls = controlsRef.current
    if (!controls) return

    const keys = keysRef.current
    if (keys.size > 0) {
      animatingRef.current = false
      const panSpeed = 7.0 * dt
      const rotSpeed = 1.6 * dt
      const forward = new THREE.Vector3()
      activeCam.getWorldDirection(forward)
      forward.y = 0
      if (forward.lengthSq() > 0.0001) forward.normalize()
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize()

      const move = new THREE.Vector3()
      if (keys.has('w')) move.addScaledVector(forward, panSpeed)
      if (keys.has('s')) move.addScaledVector(forward, -panSpeed)
      if (keys.has('d')) move.addScaledVector(right, panSpeed)
      if (keys.has('a')) move.addScaledVector(right, -panSpeed)
      if (move.lengthSq() > 0) {
        activeCam.position.add(move)
        controls.target.add(move)
      }
      if (keys.has('q') || keys.has('e')) {
        const angle = (keys.has('q') ? -1 : 1) * rotSpeed
        const offset = activeCam.position.clone().sub(controls.target)
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle)
        activeCam.position.copy(controls.target).add(offset)
      }
      controls.update()
    } else if (animatingRef.current) {
      const lerpFactor = 1 - Math.exp(-8.5 * dt)
      controls.target.lerp(desiredTargetRef.current, lerpFactor)
      const desiredPos = desiredTargetRef.current.clone().add(desiredOffsetRef.current)
      activeCam.position.lerp(desiredPos, lerpFactor)

      if (activeCam instanceof THREE.OrthographicCamera) {
        const nextZoom = THREE.MathUtils.lerp(activeCam.zoom, desiredZoomRef.current, lerpFactor)
        Object.assign(activeCam, { zoom: nextZoom })
        activeCam.updateProjectionMatrix()
      }

      const distPos = activeCam.position.distanceTo(desiredPos)
      const distTgt = controls.target.distanceTo(desiredTargetRef.current)
      const distZoom =
        activeCam instanceof THREE.OrthographicCamera ? Math.abs(activeCam.zoom - desiredZoomRef.current) : 0
      if (distPos < 0.02 && distTgt < 0.02 && distZoom < 0.2) {
        animatingRef.current = false
      }
      controls.update()
    } else if (autoRotate && !legDragging) {
      const offset = activeCam.position.clone().sub(controls.target)
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.22 * dt)
      activeCam.position.copy(controls.target).add(offset)
      controls.update()
    }

    if (compassNeedleRef?.current) {
      const dx = activeCam.position.x - controls.target.x
      const dz = activeCam.position.z - controls.target.z
      const deg = (Math.atan2(dx, dz) * 180) / Math.PI
      compassNeedleRef.current.style.transform = `rotate(${deg.toFixed(1)}deg)`
    }
  })

  const initPos = useMemo(
    () =>
      new THREE.Vector3(...initPreset.target).add(
        offsetFromAngles(initPreset.azDeg, initPreset.elDeg, initPreset.dist),
      ),
    [initPreset],
  )

  return (
    <>
      {projection === 'orthographic' ? (
        <OrthographicCamera
          makeDefault
          left={-size.width / 2}
          right={size.width / 2}
          top={size.height / 2}
          bottom={-size.height / 2}
          position={[initPos.x, initPos.y, initPos.z]}
          zoom={initPreset.zoom}
          near={-60}
          far={120}
        />
      ) : (
        <PerspectiveCamera
          makeDefault
          position={[initPos.x * 1.04, initPos.y * 0.98, initPos.z * 1.04]}
          fov={34}
          near={0.1}
          far={140}
        />
      )}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={!legDragging}
        target={initPreset.target}
        enableDamping
        dampingFactor={0.08}
        minPolarAngle={0.12}
        maxPolarAngle={Math.PI / 2 - 0.02}
        minZoom={32}
        maxZoom={220}
        minDistance={4.5}
        maxDistance={38}
        onStart={() => {
          animatingRef.current = false
        }}
      />
    </>
  )
}

function WearableCalloutProjector({
  partRefs,
  tagRefs,
  showLabels,
  posture,
}: {
  partRefs: MutableRefObject<Map<GenuFlexWearPartId, THREE.Group>>
  tagRefs: MutableRefObject<Map<GenuFlexWearPartId, HTMLButtonElement>>
  showLabels: boolean
  posture: GenuFlexWearPosture
}) {
  const projVecRef = useRef(new THREE.Vector3())

  useFrame(({ camera, size }) => {
    if (!showLabels) return
    const visibleSet = posture === 'xray' ? XRAY_CALLOUT_IDS : STANDARD_CALLOUT_IDS
    const projVec = projVecRef.current

    for (const part of GENUFLEX_V1_WEAR_PARTS) {
      const btn = tagRefs.current.get(part.id)
      const grp = partRefs.current.get(part.id)
      if (!btn || !grp) continue

      if (!visibleSet.has(part.id)) {
        btn.style.opacity = '0'
        btn.style.pointerEvents = 'none'
        continue
      }

      grp.getWorldPosition(projVec)
      projVec.project(camera)
      const inView = projVec.z >= -1 && projVec.z <= 1
      const stageEl = btn.offsetParent as HTMLElement | null
      const w = stageEl?.clientWidth || size.width
      const h = stageEl?.clientHeight || size.height
      const [ox, oy] = CALLOUT_SCREEN_OFFSETS[part.id] ?? [0, -24]
      const x = (projVec.x * 0.5 + 0.5) * w + ox
      const y = (-projVec.y * 0.5 + 0.5) * h + oy
      const inside = inView && x > 68 && x < w - 58 && y > 74 && y < h - 108
      btn.style.opacity = inside ? '1' : '0'
      btn.style.pointerEvents = inside ? 'auto' : 'none'
      btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`
    }
  })

  return null
}

function BoardCalloutProjector({
  boardPartRefs,
  boardTagRefs,
  showLabels,
  posture,
}: {
  boardPartRefs: MutableRefObject<Map<GenuFlexV1BoardPartId, THREE.Group>>
  boardTagRefs: MutableRefObject<Map<GenuFlexV1BoardPartId, HTMLButtonElement>>
  showLabels: boolean
  posture: GenuFlexWearPosture
}) {
  const projVecRef = useRef(new THREE.Vector3())

  useFrame(({ camera, size }) => {
    if (!showLabels || (posture !== 'exploded' && posture !== 'wiring')) return
    const projVec = projVecRef.current
    const panelOpen = useSimulatorStore.getState().explodedWiringOpen
    const minX = panelOpen ? 372 : 68

    for (const part of GENUFLEX_V1_PARTS) {
      const btn = boardTagRefs.current.get(part.id)
      const grp = boardPartRefs.current.get(part.id)
      if (!btn || !grp) continue

      grp.getWorldPosition(projVec)
      projVec.y += posture === 'wiring' ? 0.45 : 0.42
      projVec.project(camera)
      const inView = projVec.z >= -1 && projVec.z <= 1
      const stageEl = btn.offsetParent as HTMLElement | null
      const w = stageEl?.clientWidth || size.width
      const h = stageEl?.clientHeight || size.height
      const x = (projVec.x * 0.5 + 0.5) * w
      const y = (-projVec.y * 0.5 + 0.5) * h
      const inside = inView && x > minX && x < w - 58 && y > 74 && y < h - 104
      btn.style.opacity = inside ? '1' : '0'
      btn.style.pointerEvents = inside ? 'auto' : 'none'
      btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -110%)`
    }
  })

  return null
}

function WearableSceneContent({
  posture,
  legSide,
  camAngle,
  camAngleSeq,
  compassNeedleRef,
  tagRefs,
  boardTagRefs,
  showLabels,
  selectedBoardPartId,
  onSelectBoardPart,
}: {
  posture: GenuFlexWearPosture
  legSide: GenuFlexLegSide
  camAngle: WearCameraAngle
  camAngleSeq: number
  compassNeedleRef?: MutableRefObject<SVGGElement | null>
  tagRefs: MutableRefObject<Map<GenuFlexWearPartId, HTMLButtonElement>>
  boardTagRefs: MutableRefObject<Map<GenuFlexV1BoardPartId, HTMLButtonElement>>
  showLabels: boolean
  selectedBoardPartId: GenuFlexV1BoardPartId | null
  onSelectBoardPart: (partId: GenuFlexV1BoardPartId | null) => void
}) {
  const showGrid = useSimulatorStore((s) => s.showGrid)
  const wireGroupFilter = useSimulatorStore((s) => s.genuFlexWearWireGroup)
  const partRefs = useRef<Map<GenuFlexWearPartId, THREE.Group>>(new Map())
  const boardPartRefs = useRef<Map<GenuFlexV1BoardPartId, THREE.Group>>(new Map())
  const [legDragging, setLegDragging] = useState(false)

  const textures = useMemo(() => createGenuFlexTextures(), [])
  useEffect(() => () => textures.dispose(), [textures])
  const isBoardView = posture === 'exploded' || posture === 'wiring'

  return (
    <group
      onPointerMissed={() => {
        useSimulatorStore.getState().setGenuFlexWearSelectedPart(null)
        onSelectBoardPart(null)
      }}
    >
      <StudioEnvironment />
      <InkOutlinePostProcess lineColor="#141a2c" thickness={1.08} opacity={1.0} />

      {/* Warm Learn ESP32 Studio Lighting */}
      <hemisphereLight args={['#fffaf3', '#c2ae90', 0.72]} />
      <directionalLight position={[-6.0, 12.5, 7.2]} intensity={1.32} color="#fff6ea" />
      <directionalLight
        position={[7.2, 18.0, -5.5]}
        intensity={0.14}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-near={2}
        shadow-camera-far={44}
        shadow-bias={-0.0004}
        shadow-radius={5}
      />

      <DraftingFloor showGrid={showGrid} />
      <WearableCameraRig
        posture={posture}
        legSide={legSide}
        camAngle={camAngle}
        camAngleSeq={camAngleSeq}
        compassNeedleRef={compassNeedleRef}
        partRefs={partRefs}
        boardPartRefs={boardPartRefs}
        legDragging={legDragging}
        onSelectBoardPart={onSelectBoardPart}
      />
      {isBoardView ? (
        <>
          <GenuFlexV1ExplodedAssembly
            mode={posture}
            textures={textures}
            partRefs={boardPartRefs}
            selectedBoardPartId={selectedBoardPartId}
            onSelectBoardPart={onSelectBoardPart}
          />
          <GenuFlexV1ExplodedWires
            mode={posture}
            partRefs={boardPartRefs}
            selectedBoardPartId={selectedBoardPartId}
            activeGroupFilter={wireGroupFilter}
          />
          <BoardCalloutProjector
            boardPartRefs={boardPartRefs}
            boardTagRefs={boardTagRefs}
            showLabels={showLabels}
            posture={posture}
          />
        </>
      ) : (
        <>
          <GenuFlexV1WearableAssembly
            posture={posture}
            textures={textures}
            partRefs={partRefs}
            onLegDragChange={setLegDragging}
          />
          <WearableCalloutProjector
            partRefs={partRefs}
            tagRefs={tagRefs}
            showLabels={showLabels}
            posture={posture}
          />
        </>
      )}
    </group>
  )
}

const POSTURE_TABS: Array<{ id: GenuFlexWearPosture; en: string; th: string }> = [
  { id: 'standing', en: 'Standing 3D', th: 'ยืนสวมใส่ 3D' },
  { id: 'seated', en: 'Seated Rehab', th: 'นั่งฝึกกายภาพ' },
  { id: 'xray', en: 'X-Ray IoT', th: 'X-Ray ภายใน' },
  { id: 'exploded', en: 'Exploded IoT', th: 'แยกชิ้นส่วน IoT' },
  { id: 'wiring', en: 'Flat Wiring', th: 'ผังต่อสาย 3D' },
]

const ANGLE_BTNS: Array<{ id: WearCameraAngle; en: string; th: string }> = [
  { id: 'side', en: 'Side', th: 'ด้านข้าง' },
  { id: 'front', en: 'Front', th: 'ด้านหน้า' },
  { id: 'threeQuarter', en: '3/4 View', th: '3/4 รอบตัว' },
]

function formatPhase(phase: GenuFlexMovementPhase, isTh: boolean): string {
  switch (phase) {
    case 'flexion':
      return isTh ? 'งอเข่า' : 'Flexion'
    case 'extension':
      return isTh ? 'เหยียดเข่า' : 'Extension'
    case 'still':
      return isTh ? 'อยู่นิ่ง' : 'Still'
    default:
      return isTh ? 'ไม่ทราบ' : 'Unknown'
  }
}

export function GenuFlexV1WearableCanvas({
  compassNeedleRef,
}: {
  compassNeedleRef?: MutableRefObject<SVGGElement | null>
}) {
  const posture = useSimulatorStore((s) => s.genuFlexWearPosture)
  const setPosture = useSimulatorStore((s) => s.setGenuFlexWearPosture)
  const selectedPartId = useSimulatorStore((s) => s.genuFlexWearSelectedPart)
  const setSelectedPart = useSimulatorStore((s) => s.setGenuFlexWearSelectedPart)
  const explodedWiringOpen = useSimulatorStore((s) => s.explodedWiringOpen)
  const showLabels = useSimulatorStore((s) => s.showLabels)
  const language = useSimulatorStore((s) => s.language)
  const running = useSimulatorStore((s) => s.running)
  const gf = useSimulatorStore((s) => s.genuFlex)
  const setLegSide = useSimulatorStore((s) => s.setGenuFlexLegSide)
  const setStageParts = useSimulatorStore((s) => s.setStageParts)
  const stepGenuFlex = useSimulatorStore((s) => s.stepGenuFlex)

  const [camAngle, setCamAngle] = useState<WearCameraAngle>('threeQuarter')
  const [camAngleSeq, setCamAngleSeq] = useState(0)
  const [selectedBoardPartId, setSelectedBoardPartId] = useState<GenuFlexV1BoardPartId | null>(null)
  const [contextLost, setContextLost] = useState(false)
  const [webglFailed, setWebglFailed] = useState(false)
  const tagRefs = useRef<Map<GenuFlexWearPartId, HTMLButtonElement>>(new Map())
  const boardTagRefs = useRef<Map<GenuFlexV1BoardPartId, HTMLButtonElement>>(new Map())

  const isTh = language === 'th'
  const canRender3D = isWebGL2Available() && !contextLost && !webglFailed
  const isBoardView = posture === 'exploded' || posture === 'wiring'

  // Sync Components Drawer ("In view") with either the 17 exploded IoT boards or 13 wearable zones
  useEffect(() => {
    if (isBoardView) {
      setStageParts(
        GENUFLEX_V1_PARTS.map((p) => ({
          id: p.id,
          name: pickGenuLang(p.name, language),
          desc: p.specs,
          key: p.shortLabel,
        })),
      )
    } else {
      setStageParts(
        GENUFLEX_V1_WEAR_PARTS.map((p) => ({
          id: p.id,
          name: pickGenuLang(p.name, language),
          desc: p.pinOrBus,
          key: p.shortLabel,
        })),
      )
    }
    return () => setStageParts([])
  }, [language, setStageParts, isBoardView])

  // Keep GENU-Flex V1 simulation stepping smoothly during direct 3D interaction even when Serial is paused
  useEffect(() => {
    if (running) return undefined
    const timer = window.setInterval(() => {
      stepGenuFlex(55)
    }, 55)
    return () => window.clearInterval(timer)
  }, [running, stepGenuFlex])

  const selectedMeta = selectedPartId ? WEAR_PART_MAP.get(selectedPartId) ?? null : null
  const selectedBoardMeta = selectedBoardPartId ? GENUFLEX_V1_PART_MAP.get(selectedBoardPartId) ?? null : null
  const selectedBoardWires = useMemo(
    () => (selectedBoardPartId ? getGenuFlexV1WiresForPart(selectedBoardPartId) : []),
    [selectedBoardPartId],
  )
  const selectedWearWires = useMemo(
    () => (selectedPartId ? getGenuFlexV1WiresForWearPart(selectedPartId) : []),
    [selectedPartId],
  )
  const isLeft = gf.legSide === 'left'

  return (
    <div
      className="scene-canvas-wrap smartgrip-stage-wrap genuflex-stage-wrap gf-wear-stage-wrap"
      role="region"
      aria-label="Interactive 3D GENU-Flex V1 wearable leg fit simulator"
    >
      <WebGLBoundary
        guidance="Use the 5-Step Wearable Fit Guide, Pinout, Schematic, Dashboard, and Code panels to explore GENU-Flex V1."
        onUnavailable={() => setWebglFailed(true)}
      >
        {contextLost ? (
          <div className="webgl-fallback" role="alert">
            <strong>WebGL Context Restoring…</strong>
            <p>Your GPU briefly reset the 3D context. Resetting view restores GENU-Flex V1.</p>
          </div>
        ) : (
          <Canvas
            shadows="percentage"
            dpr={[1, 2]}
            gl={{
              antialias: true,
              alpha: true,
              premultipliedAlpha: true,
              powerPreference: 'high-performance',
            }}
            onCreated={({ gl }) => {
              gl.setClearColor(0x000000, 0)
              gl.outputColorSpace = THREE.SRGBColorSpace
              gl.toneMapping = THREE.NoToneMapping
              const canvas = gl.domElement
              canvas.addEventListener('webglcontextlost', (e) => {
                e.preventDefault()
                setContextLost(true)
              })
              canvas.addEventListener('webglcontextrestored', () => {
                setContextLost(false)
              })
            }}
          >
            <WearableSceneContent
              posture={posture}
              legSide={gf.legSide}
              camAngle={camAngle}
              camAngleSeq={camAngleSeq}
              compassNeedleRef={compassNeedleRef}
              tagRefs={tagRefs}
              boardTagRefs={boardTagRefs}
              showLabels={showLabels}
              selectedBoardPartId={selectedBoardPartId}
              onSelectBoardPart={setSelectedBoardPartId}
            />
          </Canvas>
        )}
      </WebGLBoundary>

      {/* Top Wearable Toolbar: 3 Postures + Left/Right Leg Toggle + Quick Camera Angles */}
      {canRender3D && (
        <div className="gf-wear-top-bar" role="toolbar" aria-label={isTh ? 'โหมดสวมใส่ 3 มิติ' : '3D wearable controls'}>
          <div className="gf-wear-seg" role="tablist" aria-label={isTh ? 'ท่าสวมใส่' : 'Wearing posture'}>
            {POSTURE_TABS.map((tab) => {
              const active = posture === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-posture={tab.id}
                  className={`sg-view-btn${active ? ' is-active' : ''}`}
                  onClick={() => setPosture(tab.id)}
                >
                  {isTh ? tab.th : tab.en}
                </button>
              )
            })}
          </div>

          {!isBoardView && (
            <div className="gf-wear-seg gf-wear-leg-seg" role="group" aria-label={isTh ? 'เลือกข้างขา' : 'Select leg side'}>
              <button
                type="button"
                className={`sg-view-btn${!isLeft ? ' is-active' : ''}`}
                aria-pressed={!isLeft}
                onClick={() => setLegSide('right')}
              >
                {isTh ? 'ขาขวา' : 'Right Leg'}
              </button>
              <button
                type="button"
                className={`sg-view-btn${isLeft ? ' is-active' : ''}`}
                aria-pressed={isLeft}
                onClick={() => setLegSide('left')}
              >
                {isTh ? 'ขาซ้าย' : 'Left Leg'}
              </button>
            </div>
          )}

          <div className="gf-wear-seg gf-wear-cam-seg" role="group" aria-label={isTh ? 'มุมกล้องด่วน' : 'Quick camera angles'}>
            {ANGLE_BTNS.map((btn) => {
              const label =
                isBoardView && btn.id === 'front'
                  ? isTh
                    ? posture === 'wiring'
                      ? 'มุมบน'
                      : 'ด้านหน้า'
                    : posture === 'wiring'
                      ? 'Top'
                      : 'Front'
                  : isTh
                    ? btn.th
                    : btn.en
              return (
                <button
                  key={btn.id}
                  type="button"
                  className={`sg-view-btn${camAngle === btn.id ? ' is-active' : ''}`}
                  onClick={() => {
                    setCamAngle(btn.id)
                    setCamAngleSeq((n) => n + 1)
                  }}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Compact Live Wearable Telemetry HUD Pill (Top-Left below Brand; hidden while Explode Wiring Panel is open) */}
      {canRender3D && !explodedWiringOpen && (
        <div className="gf-wear-hud-pill" aria-live="polite">
          <div className="gf-wear-hud-item">
            <small>{isTh ? 'มุมเข่า' : 'Knee'}</small>
            <strong>{gf.kneeAngleDeg !== null ? `${gf.kneeAngleDeg.toFixed(0)}°` : 'null'}</strong>
          </div>
          <div className="gf-wear-hud-item">
            <small>{isTh ? 'จังหวะ' : 'Phase'}</small>
            <strong>{formatPhase(gf.movementPhase, isTh)}</strong>
          </div>
          <div className="gf-wear-hud-item">
            <small>{isTh ? 'แรงต้าน' : 'Level'}</small>
            <strong className={gf.faults.resistanceNotLocked ? 'is-warn' : ''}>
              {gf.faults.resistanceNotLocked
                ? isTh
                  ? 'ไม่ล็อก'
                  : 'UNLOCKED'
                : gf.resistanceLevel !== null
                  ? `L${gf.resistanceLevel}`
                  : 'null'}
            </strong>
          </div>
          <div className="gf-wear-hud-item">
            <small>{isTh ? 'ค้างมุม' : 'Hold'}</small>
            <strong>
              {gf.currentHoldS !== null ? `${gf.currentHoldS.toFixed(1)}s` : '—'}
              {gf.config.targetAngleDeg !== null && (
                <span className="gf-wear-hud-sub">/{gf.config.targetAngleDeg}°</span>
              )}
            </strong>
          </div>
          {gf.faults.emergencyRelease && (
            <span className="gf-wear-hud-alert" role="alert">
              {isTh ? '🛑 ปลดฉุกเฉิน' : '🛑 E-RELEASE'}
            </span>
          )}
        </div>
      )}

      {/* Direct 3D Interaction Hint */}
      {canRender3D && (
        <div className="smartgrip-3d-hint gf-wear-3d-hint" aria-live="polite">
          {isBoardView
            ? isTh
              ? 'คลิกบอร์ดใดก็ได้เพื่อไฮไลต์สายที่ต่อเข้าขา · คลิกสวิตช์ไฟ / คันโยกแดง E-Stop / ปุ่มส้มตั้งศูนย์ / AS5600 เพื่อทดสอบสด · กดปุ่ม "แยกชิ้นส่วน" ด้านล่างเพื่อไล่ดูสายทีละเส้น'
              : 'Click any board to highlight its wires · Click Power Switch / Red E-Release / Calib Btn / AS5600 to test live · Open "Explode" below for step-by-step wiring'
            : isTh
              ? 'ลากหน้าแข้งเพื่อพับ/เหยียดเข่า · คลิกคันโยกแดงเพื่อปลดฉุกเฉิน · คลิกปุ่มแรงต้าน (1–12) · คลิกปุ่มส้มตั้งศูนย์ 0° · คลิกอุปกรณ์เพื่อตรวจสอบ'
              : 'Drag braced shin to flex knee · Click red E-Release lever · Click 12-level knob · Click orange Calib button · Click any part to inspect'}
        </div>
      )}

      {/* Projected 3D Callout Labels */}
      {canRender3D && showLabels && !isBoardView && (
        <div className="callout-overlay-layer smartgrip-callouts" aria-label="GENU-Flex V1 3D wearable labels">
          {GENUFLEX_V1_WEAR_PARTS.map((part) => {
            const isSel = selectedPartId === part.id
            return (
              <button
                key={part.id}
                ref={(el) => {
                  if (el) tagRefs.current.set(part.id, el)
                  else tagRefs.current.delete(part.id)
                }}
                type="button"
                className={`sg-3d-tag${isSel ? ' is-active' : ''}`}
                onClick={() => setSelectedPart(part.id)}
              >
                <span className="sg-tag-dot" />
                {part.shortLabel}
              </button>
            )
          })}
        </div>
      )}

      {/* Projected 3D Callout Labels for Exploded / Flat Wiring IoT Boards */}
      {canRender3D && showLabels && isBoardView && (
        <div className="callout-overlay-layer smartgrip-callouts" aria-label="GENU-Flex V1 exploded IoT component labels">
          {GENUFLEX_V1_PARTS.map((part) => {
            const isSel = selectedBoardPartId === part.id
            return (
              <button
                key={part.id}
                ref={(el) => {
                  if (el) boardTagRefs.current.set(part.id, el)
                  else boardTagRefs.current.delete(part.id)
                }}
                type="button"
                className={`sg-3d-tag${isSel ? ' is-active' : ''}`}
                onClick={() => {
                  setSelectedBoardPartId(part.id)
                  setSelectedPart(part.wearPartId)
                }}
              >
                <span className="sg-tag-dot" />
                {part.shortLabel}
              </button>
            )
          })}
        </div>
      )}

      {/* Floating Board & Pin-Connection Inspector in Exploded / Flat Wiring Mode */}
      {isBoardView && selectedBoardMeta && !explodedWiringOpen && (
        <aside
          className="selected-part-pill smartgrip-inspector gf-wear-inspector"
          role="region"
          aria-label={selectedBoardMeta.shortLabel}
        >
          <div className="selected-part-head">
            <div>
              <strong>
                {pickGenuLang(selectedBoardMeta.name, language)}
                {selectedBoardMeta.i2cAddress && <code className="gf-i2c-chip">I2C {selectedBoardMeta.i2cAddress}</code>}
              </strong>
              <span>{pickGenuLang(selectedBoardMeta.description, language)}</span>
            </div>
            <button
              type="button"
              className="mini-close-btn"
              onClick={() => {
                setSelectedBoardPartId(null)
                setSelectedPart(null)
              }}
              aria-label="Close board wiring inspector"
            >
              ×
            </button>
          </div>
          <div className="sg-insp-spec">{selectedBoardMeta.specs}</div>
          {selectedBoardWires.length > 0 && (
            <div className="sg-insp-wires">
              <div className="sg-insp-wires-head">
                {isTh
                  ? `การเชื่อมต่อสายของบอร์ดนี้ (${selectedBoardWires.length} เส้น)`
                  : `Pin Connections (${selectedBoardWires.length} wires)`}
              </div>
              <ul>
                {selectedBoardWires.slice(0, 8).map((w) => (
                  <li key={w.id}>
                    <span className="wire-dot" style={{ ['--c' as string]: w.color }} />
                    <span>{isTh ? w.label.th : w.label.en}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      )}

      {/* Floating Wearable Part Inspector Card (Standing / Seated / X-Ray) */}
      {!isBoardView && selectedMeta && !explodedWiringOpen && (
        <aside
          className="selected-part-pill smartgrip-inspector gf-wear-inspector"
          role="region"
          aria-label={selectedMeta.shortLabel}
        >
          <div className="selected-part-head">
            <div>
              <strong>
                {pickGenuLang(selectedMeta.name, language)}
                <code className="gf-i2c-chip">{selectedMeta.shortLabel}</code>
              </strong>
              <span>{pickGenuLang(selectedMeta.description, language)}</span>
            </div>
            <button
              type="button"
              className="mini-close-btn"
              onClick={() => setSelectedPart(null)}
              aria-label="Close wearable part inspector"
            >
              ×
            </button>
          </div>

          <div className="gf-wear-insp-meta">
            <div>
              <small>{isTh ? 'ตำแหน่งบนร่างกาย' : 'Body Mount Zone'}</small>
              <b>{pickGenuLang(selectedMeta.mountZone, language)}</b>
            </div>
            <div>
              <small>{isTh ? 'ขาเชื่อมต่อ / บัส' : 'Pin / Bus'}</small>
              <code>{selectedMeta.pinOrBus}</code>
            </div>
          </div>

          {selectedWearWires.length > 0 && (
            <div className="sg-insp-wires">
              <div className="sg-insp-wires-head">
                {isTh
                  ? `สายไฟ IoT ที่ต่อกับชิ้นนี้ (${selectedWearWires.length} เส้น)`
                  : `Connected IoT Wires (${selectedWearWires.length})`}
              </div>
              <ul>
                {selectedWearWires.slice(0, 5).map((w) => (
                  <li key={w.id}>
                    <span className="wire-dot" style={{ ['--c' as string]: w.color }} />
                    <span>{isTh ? w.label.th : w.label.en}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {selectedMeta.notionMetrics.length > 0 && (
            <div className="gf-wear-insp-metrics">
              <small>{isTh ? 'ค่า Notion V1 ที่ขับเคลื่อน' : 'Notion V1 Metrics Driven'}</small>
              <div className="gf-wear-metric-tags">
                {selectedMeta.notionMetrics.map((m) => (
                  <code key={m}>{m}</code>
                ))}
              </div>
            </div>
          )}

          {selectedMeta.safetyTip && (
            <div className="gf-wear-insp-safety">
              <strong>{isTh ? 'ข้อควรระวังความปลอดภัย:' : 'Safety Tip:'}</strong>{' '}
              {pickGenuLang(selectedMeta.safetyTip, language)}
            </div>
          )}
        </aside>
      )}
    </div>
  )
}

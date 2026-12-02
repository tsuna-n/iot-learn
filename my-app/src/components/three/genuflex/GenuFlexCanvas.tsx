/**
 * GenuFlexCanvas — Native Learn ESP32 Isometric 3D Studio Stage for GENU-Flex
 * Features:
 * - Identical visual language to Learn ESP32 (RoomEnvironment, DraftingFloor, #141a2c InkOutlinePostProcess)
 * - 6 selectable scene views:
 *   1. Assembled  2. Exploded  3. Electronic Wiring  4. Mechanical Movement  5. Sensor Placement  6. Interactive Rehab
 * - Interactive pan/zoom/orbit + WASD/QE/+/-/R keyboard shortcuts + live compass needle sync
 * - Direct 3D lower-leg drag to flex/extend the knee (automatically yields OrbitControls while dragging)
 * - Clickable 3D components with live pin-connection inspector, I2C address badge & wire highlighting
 * - Toggleable projected 3D engineering callouts & Components Drawer synchronization
 */

import {
  Component,
  type ComponentRef,
  type MutableRefObject,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { useSimulatorStore } from '../../../store/useSimulatorStore.ts'
import type { GenuFlexViewMode } from '../../../engine/genuFlexSim.ts'
import { DraftingFloor, StudioEnvironment } from '../DraftingFloor.tsx'
import { InkOutlinePostProcess } from '../InkOutlinePostProcess.tsx'
import { GenuFlexHardwareAssembly } from './GenuFlexModels.tsx'
import { GenuFlexWires } from './GenuFlexWires.tsx'
import { createGenuFlexTextures } from './genuFlexTextures.ts'
import {
  GENUFLEX_PARTS,
  GENUFLEX_PART_MAP,
  KNEE_PIVOT,
  type GenuFlexPartId,
  getGenuFlexWiresForPart,
} from './genuFlexLayout.ts'

const VIEW_CAMERAS: Record<
  GenuFlexViewMode,
  { target: [number, number, number]; azDeg: number; elDeg: number; zoom: number; dist: number }
> = {
  assembled: { target: [-0.35, 2.15, 0.2], azDeg: 22, elDeg: 18, zoom: 78, dist: 20 },
  exploded: { target: [-0.35, 2.75, 0.7], azDeg: 32, elDeg: 22, zoom: 62, dist: 23 },
  wiring: { target: [0.0, 0.2, -0.35], azDeg: 14, elDeg: 50, zoom: 76, dist: 22 },
  mechanical: { target: [0.35, 2.35, 0.35], azDeg: 10, elDeg: 14, zoom: 96, dist: 17.5 },
  sensors: { target: [-0.35, 2.42, 0.35], azDeg: 20, elDeg: 18, zoom: 84, dist: 19 },
  interactive: { target: [0.05, 2.25, 0.25], azDeg: 16, elDeg: 15, zoom: 86, dist: 18.5 },
}

const DEFAULT_AZ_RAD = (22 * Math.PI) / 180

function offsetFromAngles(azDeg: number, elDeg: number, dist: number): THREE.Vector3 {
  const az = (azDeg * Math.PI) / 180
  const el = (elDeg * Math.PI) / 180
  return new THREE.Vector3(
    Math.sin(az) * Math.cos(el) * dist,
    Math.sin(el) * dist,
    Math.cos(az) * Math.cos(el) * dist,
  )
}

interface BoundaryState {
  hasError: boolean
  message: string
}

class GenuFlexWebGLBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { hasError: true, message: error?.message || 'WebGL initialization error' }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="webgl-fallback" role="alert">
          <strong>3D WebGL View Unavailable</strong>
          <p>{this.state.message}</p>
          <p>Use the Schematic, Pinout, 15-Stage Curriculum, Dashboard, and Code panels to explore GENU-Flex.</p>
        </div>
      )
    }
    return this.props.children
  }
}

const CALLOUT_PART_IDS: GenuFlexPartId[] = [
  'esp32-c3',
  'mpu6050-thigh',
  'mpu6050-shin',
  'as5600',
  'oled-ssd1306',
  'resistance-knob',
  'calib-button',
  'status-led',
  'tp4056',
  'buck-boost-3v3',
]

const ASSEMBLED_VISIBLE_TAGS = new Set<GenuFlexPartId>([
  'mpu6050-thigh',
  'mpu6050-shin',
  'oled-ssd1306',
  'resistance-knob',
])

const MECHANICAL_VISIBLE_TAGS = new Set<GenuFlexPartId>([
  'mpu6050-thigh',
  'mpu6050-shin',
  'as5600',
  'resistance-knob',
])

const SENSORS_VISIBLE_TAGS = new Set<GenuFlexPartId>([
  'mpu6050-thigh',
  'mpu6050-shin',
  'as5600',
  'oled-ssd1306',
])

const CALLOUT_SCREEN_OFFSETS: Partial<Record<GenuFlexPartId, [number, number]>> = {
  'mpu6050-thigh': [-42, -14],
  'oled-ssd1306': [0, -34],
  'calib-button': [26, -12],
  'status-led': [34, 14],
  'resistance-knob': [46, 8],
  as5600: [38, -24],
  'mpu6050-shin': [40, 12],
}

function GenuFlexCameraRig({
  viewMode,
  compassNeedleRef,
  partRefs,
  legDragging,
}: {
  viewMode: GenuFlexViewMode
  compassNeedleRef?: MutableRefObject<SVGGElement | null>
  partRefs: MutableRefObject<Map<GenuFlexPartId, THREE.Group>>
  legDragging: boolean
}) {
  const projection = useSimulatorStore((s) => s.cameraProjection)
  const autoRotate = useSimulatorStore((s) => s.autoRotate)
  const cameraCommand = useSimulatorStore((s) => s.cameraCommand)
  const stageAction = useSimulatorStore((s) => s.stageAction)
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null)
  const keysRef = useRef<Set<string>>(new Set())
  const { camera, size } = useThree()

  const initPreset = VIEW_CAMERAS[viewMode]
  const desiredTargetRef = useRef(new THREE.Vector3(...initPreset.target))
  const desiredOffsetRef = useRef(offsetFromAngles(initPreset.azDeg, initPreset.elDeg, initPreset.dist))
  const desiredZoomRef = useRef(initPreset.zoom)
  const animatingRef = useRef(true)
  const lastCamSeqRef = useRef(cameraCommand.seq)
  const lastActionSeqRef = useRef(stageAction.seq)

  // Smoothly frame camera when switching across the 6 GENU-Flex views
  useEffect(() => {
    const p = VIEW_CAMERAS[viewMode]
    desiredTargetRef.current.set(...p.target)
    desiredOffsetRef.current.copy(offsetFromAngles(p.azDeg, p.elDeg, p.dist))
    desiredZoomRef.current = p.zoom
    animatingRef.current = true
  }, [viewMode])

  // Keyboard shortcuts matching Learn ESP32 Reference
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
        st.setGenuFlexSelectedPart(null)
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
  }, [])

  // Handle viewbar camera buttons
  useEffect(() => {
    if (cameraCommand.seq === lastCamSeqRef.current) return
    lastCamSeqRef.current = cameraCommand.seq
    const controls = controlsRef.current
    if (!controls) return
    const offset = camera.position.clone().sub(controls.target)

    switch (cameraCommand.type) {
      case 'reset': {
        const p = VIEW_CAMERAS[useSimulatorStore.getState().genuFlexView]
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
          desiredZoomRef.current = Math.min(200, camera.zoom * 1.24)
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
          desiredZoomRef.current = Math.max(30, camera.zoom / 1.24)
        } else {
          offset.multiplyScalar(1.22)
          if (offset.length() > 36) offset.setLength(36)
        }
        desiredTargetRef.current.copy(controls.target)
        desiredOffsetRef.current.copy(offset)
        animatingRef.current = true
        break
      case 'focus':
        if (cameraCommand.target) {
          desiredTargetRef.current.set(...cameraCommand.target)
          desiredOffsetRef.current.copy(offset)
          desiredZoomRef.current = camera instanceof THREE.OrthographicCamera ? Math.max(camera.zoom, 100) : 100
          animatingRef.current = true
        }
        break
    }
  }, [cameraCommand, camera, initPreset.zoom])

  // Sync Components Drawer click-to-focus actions
  useEffect(() => {
    if (stageAction.seq === lastActionSeqRef.current) return
    lastActionSeqRef.current = stageAction.seq
    if (stageAction.kind === 'clearSelect') {
      useSimulatorStore.getState().setGenuFlexSelectedPart(null)
      return
    }
    if ((stageAction.kind === 'focusPart' || stageAction.kind === 'selectPart') && stageAction.target) {
      const partId = stageAction.target as GenuFlexPartId
      useSimulatorStore.getState().setGenuFlexSelectedPart(partId)
      const grp = partRefs.current.get(partId)
      if (grp && grp.visible) {
        const wp = new THREE.Vector3()
        grp.getWorldPosition(wp)
        desiredTargetRef.current.copy(wp)
        desiredZoomRef.current = 112
        animatingRef.current = true
      } else {
        desiredTargetRef.current.set(...KNEE_PIVOT)
        desiredZoomRef.current = 88
        animatingRef.current = true
      }
    }
  }, [stageAction, partRefs])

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
      const deg = ((Math.atan2(dx, dz) - DEFAULT_AZ_RAD) * 180) / Math.PI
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
        maxPolarAngle={Math.PI / 2 - 0.03}
        minZoom={28}
        maxZoom={210}
        minDistance={4.5}
        maxDistance={38}
        onStart={() => {
          animatingRef.current = false
        }}
      />
    </>
  )
}

function GenuFlexCalloutProjector({
  partRefs,
  tagRefs,
  showLabels,
  viewMode,
}: {
  partRefs: MutableRefObject<Map<GenuFlexPartId, THREE.Group>>
  tagRefs: MutableRefObject<Map<GenuFlexPartId, HTMLButtonElement>>
  showLabels: boolean
  viewMode: GenuFlexViewMode
}) {
  const projVecRef = useRef(new THREE.Vector3())

  useFrame(({ camera, size }) => {
    if (!showLabels) return
    const projVec = projVecRef.current
    for (const partId of CALLOUT_PART_IDS) {
      const btn = tagRefs.current.get(partId)
      const grp = partRefs.current.get(partId)
      if (!btn || !grp) continue

      const hideByView =
        viewMode === 'assembled' || viewMode === 'interactive'
          ? !ASSEMBLED_VISIBLE_TAGS.has(partId)
          : viewMode === 'mechanical'
            ? !MECHANICAL_VISIBLE_TAGS.has(partId)
            : viewMode === 'sensors'
              ? !SENSORS_VISIBLE_TAGS.has(partId)
              : false

      if (!grp.visible || hideByView) {
        btn.style.opacity = '0'
        btn.style.pointerEvents = 'none'
        continue
      }

      grp.getWorldPosition(projVec)
      projVec.y += viewMode === 'wiring' ? 0.55 : 0.42
      projVec.project(camera)
      const inView = projVec.z >= -1 && projVec.z <= 1
      const stageEl = btn.offsetParent as HTMLElement | null
      const w = stageEl?.clientWidth || size.width
      const h = stageEl?.clientHeight || size.height
      const [ox, oy] = viewMode === 'wiring' ? [0, 0] : (CALLOUT_SCREEN_OFFSETS[partId] ?? [0, 0])
      const x = (projVec.x * 0.5 + 0.5) * w + ox
      const y = (-projVec.y * 0.5 + 0.5) * h + oy
      const inside = inView && x > 76 && x < w - 52 && y > 74 && y < h - 104
      btn.style.opacity = inside ? '1' : '0'
      btn.style.pointerEvents = inside ? 'auto' : 'none'
      btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -115%)`
    }
  })

  return null
}

function GenuFlexSceneContent({
  viewMode,
  compassNeedleRef,
  tagRefs,
  showLabels,
}: {
  viewMode: GenuFlexViewMode
  compassNeedleRef?: MutableRefObject<SVGGElement | null>
  tagRefs: MutableRefObject<Map<GenuFlexPartId, HTMLButtonElement>>
  showLabels: boolean
}) {
  const showGrid = useSimulatorStore((s) => s.showGrid)
  const partRefs = useRef<Map<GenuFlexPartId, THREE.Group>>(new Map())
  const [legDragging, setLegDragging] = useState(false)

  const textures = useMemo(() => createGenuFlexTextures(), [])
  useEffect(() => () => textures.dispose(), [textures])

  return (
    <group
      onPointerMissed={() => {
        useSimulatorStore.getState().setGenuFlexSelectedPart(null)
      }}
    >
      <StudioEnvironment />
      <InkOutlinePostProcess lineColor="#141a2c" thickness={1.1} opacity={1.0} />

      {/* Warm Studio Engineering Lighting matching Learn ESP32 */}
      <hemisphereLight args={['#fffaf3', '#c2ae90', 0.68]} />
      <directionalLight position={[-5.5, 11.5, 6.8]} intensity={1.32} color="#fff6ea" />
      <directionalLight
        position={[7.5, 19.0, -5.8]}
        intensity={0.1}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={2}
        shadow-camera-far={44}
        shadow-bias={-0.0004}
        shadow-radius={5}
      />

      <DraftingFloor showGrid={showGrid} />
      <GenuFlexCameraRig
        viewMode={viewMode}
        compassNeedleRef={compassNeedleRef}
        partRefs={partRefs}
        legDragging={legDragging}
      />
      <GenuFlexHardwareAssembly
        viewMode={viewMode}
        textures={textures}
        partRefs={partRefs}
        onLegDragChange={setLegDragging}
      />
      <GenuFlexWires viewMode={viewMode} partRefs={partRefs} />
      <GenuFlexCalloutProjector
        partRefs={partRefs}
        tagRefs={tagRefs}
        showLabels={showLabels}
        viewMode={viewMode}
      />
    </group>
  )
}

const VIEW_TABS: Array<{ id: GenuFlexViewMode; en: string; th: string }> = [
  { id: 'assembled', en: 'Assembled', th: 'ประกอบสมบูรณ์' },
  { id: 'exploded', en: 'Exploded', th: 'แยกชิ้นส่วน' },
  { id: 'wiring', en: 'Wiring', th: 'ผังต่อสาย' },
  { id: 'mechanical', en: 'Mechanical', th: 'กลไกข้อเข่า' },
  { id: 'sensors', en: 'Sensors', th: 'ตำแหน่งเซนเซอร์' },
  { id: 'interactive', en: 'Interactive', th: 'จำลองฝึกจริง' },
]

export function GenuFlexCanvas({
  compassNeedleRef,
}: {
  compassNeedleRef?: MutableRefObject<SVGGElement | null>
}) {
  const viewMode = useSimulatorStore((s) => s.genuFlexView)
  const setViewMode = useSimulatorStore((s) => s.setGenuFlexView)
  const explodedWiringOpen = useSimulatorStore((s) => s.explodedWiringOpen)
  const selectedPartId = useSimulatorStore((s) => s.genuFlexSelectedPart)
  const setSelectedPart = useSimulatorStore((s) => s.setGenuFlexSelectedPart)
  const showLabels = useSimulatorStore((s) => s.showLabels)
  const language = useSimulatorStore((s) => s.language)
  const running = useSimulatorStore((s) => s.running)
  const setStageParts = useSimulatorStore((s) => s.setStageParts)
  const stepGenuFlex = useSimulatorStore((s) => s.stepGenuFlex)
  const [contextLost, setContextLost] = useState(false)
  const tagRefs = useRef<Map<GenuFlexPartId, HTMLButtonElement>>(new Map())

  // Populate Components Drawer ("In view") with all 22 GENU-Flex parts
  useEffect(() => {
    setStageParts(
      GENUFLEX_PARTS.map((p) => ({
        id: p.id,
        name: language === 'th' ? p.name.th : p.name.en,
        desc: p.specs,
        key: p.kind,
      })),
    )
    return () => setStageParts([])
  }, [language, setStageParts])

  // Keep deterministic GENU-Flex simulation stepping smoothly for direct 3D interaction even when Serial is paused
  useEffect(() => {
    if (running) return undefined
    const timer = window.setInterval(() => {
      stepGenuFlex(55)
    }, 55)
    return () => window.clearInterval(timer)
  }, [running, stepGenuFlex])

  const selectedMeta = selectedPartId ? GENUFLEX_PART_MAP.get(selectedPartId as GenuFlexPartId) : null
  const selectedWires = useMemo(
    () => (selectedPartId ? getGenuFlexWiresForPart(selectedPartId as GenuFlexPartId) : []),
    [selectedPartId],
  )

  return (
    <div
      className="scene-canvas-wrap smartgrip-stage-wrap genuflex-stage-wrap"
      role="region"
      aria-label="Interactive 3D GENU-Flex rehabilitation workbench"
    >
      <GenuFlexWebGLBoundary>
        {contextLost ? (
          <div className="webgl-fallback" role="alert">
            <strong>WebGL Context Restoring…</strong>
            <p>Your GPU briefly reset the 3D context. Resetting view restores GENU-Flex.</p>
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
            <GenuFlexSceneContent
              viewMode={viewMode}
              compassNeedleRef={compassNeedleRef}
              tagRefs={tagRefs}
              showLabels={showLabels}
            />
          </Canvas>
        )}
      </GenuFlexWebGLBoundary>

      {/* 6 Selectable GENU-Flex 3D Scene Views */}
      <div
        className="smartgrip-view-switcher genuflex-view-switcher"
        role="tablist"
        aria-label="GENU-Flex 3D scene views"
      >
        {VIEW_TABS.map((tab) => {
          const active = viewMode === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-view={tab.id}
              className={`sg-view-btn${active ? ' is-active' : ''}`}
              onClick={() => setViewMode(tab.id)}
            >
              {language === 'th' ? tab.th : tab.en}
            </button>
          )
        })}
      </div>

      {/* Direct 3D Interaction Hint */}
      {viewMode !== 'wiring' && (
        <div className="smartgrip-3d-hint" aria-live="polite">
          {language === 'th'
            ? 'ลากขาส่วนล่างเพื่อพับ/เหยียดเข่า · คลิกปุ่มปรับแรงต้าน (1–12) · คลิกปุ่มส้มเพื่อสอบเทียบ · คลิกสวิตช์เปิด/ปิด'
            : 'Drag lower leg to flex/extend knee · Click 12-level knob · Click orange button to calibrate · Click power switch'}
        </div>
      )}

      {/* Projected 3D Engineering Callout Labels */}
      {showLabels && (
        <div className="callout-overlay-layer smartgrip-callouts" aria-label="GENU-Flex 3D component labels">
          {CALLOUT_PART_IDS.map((partId) => {
            const meta = GENUFLEX_PART_MAP.get(partId)
            if (!meta) return null
            const isSel = selectedPartId === partId
            return (
              <button
                key={partId}
                ref={(el) => {
                  if (el) tagRefs.current.set(partId, el)
                  else tagRefs.current.delete(partId)
                }}
                type="button"
                className={`sg-3d-tag${isSel ? ' is-active' : ''}`}
                onClick={() => setSelectedPart(partId)}
              >
                <span className="sg-tag-dot" />
                {meta.shortLabel}
              </button>
            )
          })}
        </div>
      )}

      {/* Floating Component & Pin-Connection Inspector */}
      {selectedMeta && !explodedWiringOpen && (
        <aside className="selected-part-pill smartgrip-inspector" role="region" aria-label={selectedMeta.shortLabel}>
          <div className="selected-part-head">
            <div>
              <strong>
                {language === 'th' ? selectedMeta.name.th : selectedMeta.name.en}
                {selectedMeta.i2cAddress && <code className="gf-i2c-chip">I2C {selectedMeta.i2cAddress}</code>}
              </strong>
              <span>{language === 'th' ? selectedMeta.description.th : selectedMeta.description.en}</span>
            </div>
            <button
              type="button"
              className="mini-close-btn"
              onClick={() => setSelectedPart(null)}
              aria-label="Close component inspector"
            >
              ×
            </button>
          </div>
          <div className="sg-insp-spec">{selectedMeta.specs}</div>
          {selectedWires.length > 0 && (
            <div className="sg-insp-wires">
              <div className="sg-insp-wires-head">
                {language === 'th'
                  ? `การเชื่อมต่อสาย (${selectedWires.length} เส้น)`
                  : `Pin Connections (${selectedWires.length} wires)`}
              </div>
              <ul>
                {selectedWires.slice(0, 6).map((w) => (
                  <li key={w.id}>
                    <span className="wire-dot" style={{ ['--c' as string]: w.color }} />
                    <span>{language === 'th' ? w.label.th : w.label.en}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      )}
    </div>
  )
}

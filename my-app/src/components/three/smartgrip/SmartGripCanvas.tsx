/**
 * SmartGripCanvas — Native Learn ESP32 Isometric 3D Studio Stage for SmartGrip
 * Features:
 * - Identical visual language to Learn ESP32 (RoomEnvironment, DraftingFloor, #141a2c InkOutlinePostProcess)
 * - 4 selectable scene views (Assembled, Exploded, Complete Wiring, Interactive Operation) with smooth camera framing
 * - Interactive pan/zoom/orbit + WASD/QE/+/-/R keyboard shortcuts + live compass needle sync
 * - Clickable components with live pin-connection inspector & wire highlighting
 * - Toggleable projected 3D engineering callouts (.callout-overlay-layer)
 * - Synchronized with Components Drawer (stageParts + focusPart)
 */

import { Component, type ComponentRef, type MutableRefObject, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { useSimulatorStore } from '../../../store/useSimulatorStore.ts'
import type { SmartGripViewMode } from '../../../engine/smartGripSim.ts'
import { DraftingFloor, StudioEnvironment } from '../DraftingFloor.tsx'
import { InkOutlinePostProcess } from '../InkOutlinePostProcess.tsx'
import { SmartGripHardwareAssembly } from './SmartGripModels.tsx'
import { SmartGripWires } from './SmartGripWires.tsx'
import { createSmartGripTextures } from './smartGripTextures.ts'
import {
  SMARTGRIP_PARTS,
  SMARTGRIP_PART_MAP,
  type SmartGripPartId,
  getWiresForPart,
} from './smartGripLayout.ts'

const VIEW_CAMERAS: Record<
  SmartGripViewMode,
  { target: [number, number, number]; azDeg: number; elDeg: number; zoom: number; dist: number }
> = {
  assembled: { target: [0.05, 1.55, 0.0], azDeg: 28, elDeg: 22, zoom: 120, dist: 16 },
  exploded: { target: [0.35, 1.55, 0.0], azDeg: 44, elDeg: 24, zoom: 76, dist: 21 },
  wiring: { target: [0.15, 0.22, -0.2], azDeg: 18, elDeg: 48, zoom: 74, dist: 22 },
  interactive: { target: [0.05, 1.62, 0.15], azDeg: 22, elDeg: 20, zoom: 112, dist: 16.5 },
}

const DEFAULT_AZ_RAD = (36 * Math.PI) / 180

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

class SmartGripWebGLBoundary extends Component<{ children: ReactNode }, BoundaryState> {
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
          <p>Use the Schematic, Pinout, Curriculum, and Code panels to explore SmartGrip.</p>
        </div>
      )
    }
    return this.props.children
  }
}

const CALLOUT_PART_IDS: SmartGripPartId[] = [
  'esp32-c3',
  'fsr-2',
  'rgb-led',
  'mosfet-ao3400',
  'coin-motor',
  'calib-button',
  'tp4056',
  'buck-boost-3v3',
  'slide-switch',
]

const ASSEMBLED_VISIBLE_TAGS = new Set<SmartGripPartId>([
  'rgb-led',
  'calib-button',
  'fsr-2',
  'slide-switch',
])

function SmartGripCameraRig({
  viewMode,
  compassNeedleRef,
  partRefs,
}: {
  viewMode: SmartGripViewMode
  compassNeedleRef?: MutableRefObject<SVGGElement | null>
  partRefs: MutableRefObject<Map<SmartGripPartId, THREE.Group>>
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

  // Smooth camera transition when switching between the 4 SmartGrip views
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
        st.setSmartGripSelectedPart(null)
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
        const p = VIEW_CAMERAS[useSimulatorStore.getState().smartGripView]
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
          desiredZoomRef.current = Math.max(32, camera.zoom / 1.24)
        } else {
          offset.multiplyScalar(1.22)
          if (offset.length() > 34) offset.setLength(34)
        }
        desiredTargetRef.current.copy(controls.target)
        desiredOffsetRef.current.copy(offset)
        animatingRef.current = true
        break
      case 'focus':
        if (cameraCommand.target) {
          desiredTargetRef.current.set(...cameraCommand.target)
          desiredOffsetRef.current.copy(offset)
          desiredZoomRef.current = camera instanceof THREE.OrthographicCamera ? Math.max(camera.zoom, 105) : 105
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
      useSimulatorStore.getState().setSmartGripSelectedPart(null)
      return
    }
    if ((stageAction.kind === 'focusPart' || stageAction.kind === 'selectPart') && stageAction.target) {
      const partId = stageAction.target as SmartGripPartId
      useSimulatorStore.getState().setSmartGripSelectedPart(partId)
      const grp = partRefs.current.get(partId)
      if (grp) {
        const wp = new THREE.Vector3()
        grp.getWorldPosition(wp)
        desiredTargetRef.current.copy(wp)
        desiredZoomRef.current = 128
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
    } else if (autoRotate) {
      const offset = activeCam.position.clone().sub(controls.target)
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.25 * dt)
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
          position={[initPos.x * 1.05, initPos.y * 0.98, initPos.z * 1.05]}
          fov={34}
          near={0.1}
          far={140}
        />
      )}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        target={initPreset.target}
        enableDamping
        dampingFactor={0.08}
        minPolarAngle={0.15}
        maxPolarAngle={Math.PI / 2 - 0.04}
        minZoom={30}
        maxZoom={210}
        minDistance={4.5}
        maxDistance={36}
        onStart={() => {
          animatingRef.current = false
        }}
      />
    </>
  )
}

function CalloutProjector({
  partRefs,
  tagRefs,
  showLabels,
  viewMode,
}: {
  partRefs: MutableRefObject<Map<SmartGripPartId, THREE.Group>>
  tagRefs: MutableRefObject<Map<SmartGripPartId, HTMLButtonElement>>
  showLabels: boolean
  viewMode: SmartGripViewMode
}) {
  const projVecRef = useRef(new THREE.Vector3())

  useFrame(({ camera, size }) => {
    if (!showLabels) return
    const projVec = projVecRef.current
    for (const partId of CALLOUT_PART_IDS) {
      const btn = tagRefs.current.get(partId)
      const grp = partRefs.current.get(partId)
      if (!btn || !grp) continue
      const hideInAssembled = viewMode === 'assembled' && !ASSEMBLED_VISIBLE_TAGS.has(partId)
      if (!grp.visible || hideInAssembled) {
        btn.style.opacity = '0'
        btn.style.pointerEvents = 'none'
        continue
      }
      grp.getWorldPosition(projVec)
      projVec.y += viewMode === 'wiring' ? 0.52 : 0.36
      projVec.project(camera)
      const inView = projVec.z >= -1 && projVec.z <= 1
      const stageEl = btn.offsetParent as HTMLElement | null
      const w = stageEl?.clientWidth || size.width
      const h = stageEl?.clientHeight || size.height
      const x = (projVec.x * 0.5 + 0.5) * w
      const y = (-projVec.y * 0.5 + 0.5) * h
      const inside = inView && x > 48 && x < w - 48 && y > 76 && y < h - 92
      btn.style.opacity = inside ? '1' : '0'
      btn.style.pointerEvents = inside ? 'auto' : 'none'
      btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -115%)`
    }
  })

  return null
}

function SmartGripSceneContent({
  viewMode,
  compassNeedleRef,
  tagRefs,
  showLabels,
}: {
  viewMode: SmartGripViewMode
  compassNeedleRef?: MutableRefObject<SVGGElement | null>
  tagRefs: MutableRefObject<Map<SmartGripPartId, HTMLButtonElement>>
  showLabels: boolean
}) {
  const showGrid = useSimulatorStore((s) => s.showGrid)
  const partRefs = useRef<Map<SmartGripPartId, THREE.Group>>(new Map())

  const textures = useMemo(() => createSmartGripTextures(), [])
  useEffect(() => () => textures.dispose(), [textures])

  return (
    <group
      onPointerMissed={() => {
        useSimulatorStore.getState().setSmartGripSelectedPart(null)
      }}
    >
      <StudioEnvironment />
      <InkOutlinePostProcess lineColor="#141a2c" thickness={1.15} opacity={1.0} />

      {/* Warm studio lighting matching Learn ESP32 */}
      <hemisphereLight args={['#fffaf3', '#c2ae90', 0.66]} />
      <directionalLight position={[-5.5, 10.5, 6.2]} intensity={1.32} color="#fff6ea" />
      <directionalLight
        position={[7.5, 19.0, -5.8]}
        intensity={0.08}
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
      <SmartGripCameraRig viewMode={viewMode} compassNeedleRef={compassNeedleRef} partRefs={partRefs} />
      <SmartGripHardwareAssembly viewMode={viewMode} textures={textures} partRefs={partRefs} />
      <SmartGripWires viewMode={viewMode} partRefs={partRefs} />
      <CalloutProjector partRefs={partRefs} tagRefs={tagRefs} showLabels={showLabels} viewMode={viewMode} />
    </group>
  )
}

const VIEW_TABS: Array<{ id: SmartGripViewMode; en: string; th: string }> = [
  { id: 'assembled', en: 'Assembled', th: 'ประกอบสมบูรณ์' },
  { id: 'exploded', en: 'Exploded', th: 'แยกชิ้นส่วน' },
  { id: 'wiring', en: 'Complete Wiring', th: 'ผังต่อสายครบชุด' },
  { id: 'interactive', en: 'Interactive', th: 'ทดสอบใช้งาน' },
]

export function SmartGripCanvas({
  compassNeedleRef,
}: {
  compassNeedleRef?: MutableRefObject<SVGGElement | null>
}) {
  const viewMode = useSimulatorStore((s) => s.smartGripView)
  const setViewMode = useSimulatorStore((s) => s.setSmartGripView)
  const explodedWiringOpen = useSimulatorStore((s) => s.explodedWiringOpen)
  const selectedPartId = useSimulatorStore((s) => s.smartGripSelectedPart)
  const setSelectedPart = useSimulatorStore((s) => s.setSmartGripSelectedPart)
  const showLabels = useSimulatorStore((s) => s.showLabels)
  const language = useSimulatorStore((s) => s.language)
  const running = useSimulatorStore((s) => s.running)
  const setStageParts = useSimulatorStore((s) => s.setStageParts)
  const stepSmartGrip = useSimulatorStore((s) => s.stepSmartGrip)
  const [contextLost, setContextLost] = useState(false)
  const tagRefs = useRef<Map<SmartGripPartId, HTMLButtonElement>>(new Map())

  // Populate Components Drawer ("In view") with all SmartGrip hardware parts
  useEffect(() => {
    setStageParts(
      SMARTGRIP_PARTS.map((p) => ({
        id: p.id,
        name: language === 'th' ? p.name.th : p.name.en,
        desc: p.specs,
        key: p.kind,
      })),
    )
    return () => setStageParts([])
  }, [language, setStageParts])

  // Keep SmartGrip deterministic simulation alive for direct 3D interaction even when Serial stream is paused
  useEffect(() => {
    if (running) return undefined
    const timer = window.setInterval(() => {
      stepSmartGrip(60)
    }, 60)
    return () => window.clearInterval(timer)
  }, [running, stepSmartGrip])

  const selectedMeta = selectedPartId ? SMARTGRIP_PART_MAP.get(selectedPartId as SmartGripPartId) : null
  const selectedWires = useMemo(
    () => (selectedPartId ? getWiresForPart(selectedPartId as SmartGripPartId) : []),
    [selectedPartId],
  )

  return (
    <div
      className="scene-canvas-wrap smartgrip-stage-wrap"
      role="region"
      aria-label="Interactive 3D SmartGrip workbench"
    >
      <SmartGripWebGLBoundary>
        {contextLost ? (
          <div className="webgl-fallback" role="alert">
            <strong>WebGL Context Restoring…</strong>
            <p>Your GPU briefly reset the 3D context. Resetting view restores SmartGrip.</p>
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
            <SmartGripSceneContent
              viewMode={viewMode}
              compassNeedleRef={compassNeedleRef}
              tagRefs={tagRefs}
              showLabels={showLabels}
            />
          </Canvas>
        )}
      </SmartGripWebGLBoundary>

      {/* 4 Selectable SmartGrip 3D Scene Views */}
      <div className="smartgrip-view-switcher" role="tablist" aria-label="SmartGrip 3D scene views">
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

      {/* Interactive 3D Direct-Press Hint in Interactive / Assembled View */}
      {(viewMode === 'interactive' || viewMode === 'assembled') && (
        <div className="smartgrip-3d-hint" aria-live="polite">
          {language === 'th'
            ? 'คลิกค้างบนแผ่นรองนิ้ว EVA เพื่อบีบ · คลิกปุ่มส้มเพื่อสอบเทียบ · คลิกสวิตช์ด้านข้างเพื่อเปิด/ปิด'
            : 'Hold EVA finger pads to squeeze · Click orange button to calibrate · Click side switch for power'}
        </div>
      )}

      {/* Projected 3D Engineering Callout Labels (honors global showLabels toggle) */}
      {showLabels && (
        <div className="callout-overlay-layer smartgrip-callouts" aria-label="SmartGrip 3D component labels">
          {CALLOUT_PART_IDS.map((partId) => {
            const meta = SMARTGRIP_PART_MAP.get(partId)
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

      {/* Floating Component & Pin-Connection Inspector (yields to ExplodeWiringPanel when open) */}
      {selectedMeta && !explodedWiringOpen && (
        <aside className="selected-part-pill smartgrip-inspector" role="region" aria-label={selectedMeta.shortLabel}>
          <div className="selected-part-head">
            <div>
              <strong>{language === 'th' ? selectedMeta.name.th : selectedMeta.name.en}</strong>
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

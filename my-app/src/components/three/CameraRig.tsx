/**
 * CameraRig — Orthographic & Perspective camera controller with:
 * - OrbitControls, WASD pan, Q/E rotate, +/- zoom, R reset, Space run/stop, [/] lessons, Esc clear
 * - Optional turntable autoRotate
 * - Live compass needle rotation synced directly to viewbar SVG without React re-renders
 */

import { type ComponentRef, type MutableRefObject, useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { useSandboxStore } from '../../store/useSandboxStore.ts'

// Exact learn-esp32.vercel.app isometric camera angle: azimuth = 36°, elevation = 43°
const REF_AZ = (36 * Math.PI) / 180
const REF_EL = (43 * Math.PI) / 180
const CAM_DIST = 28
const DEFAULT_OFFSET = new THREE.Vector3(
  Math.sin(REF_AZ) * Math.cos(REF_EL) * CAM_DIST,
  Math.sin(REF_EL) * CAM_DIST,
  Math.cos(REF_AZ) * Math.cos(REF_EL) * CAM_DIST,
)
const DEFAULT_TARGET = new THREE.Vector3(3.0, 0.25, -0.6)
const DEFAULT_POS = DEFAULT_TARGET.clone().add(DEFAULT_OFFSET)
const SANDBOX_TARGET = new THREE.Vector3(-3.2, 0.25, 1.45)
const DEFAULT_AZIMUTH = REF_AZ
const DEFAULT_ORTHO_ZOOM = 62
const SANDBOX_ORTHO_ZOOM = 46
const SOLO_BOARD_ZOOM = 96

function resolveLessonCamera(lessonId: string): { target: [number, number, number]; zoom: number } {
  if (lessonId === 'meet-esp32') return { target: [0, 0.3, 0.36], zoom: SOLO_BOARD_ZOOM }
  return { target: [DEFAULT_TARGET.x, DEFAULT_TARGET.y, DEFAULT_TARGET.z], zoom: DEFAULT_ORTHO_ZOOM }
}

export function CameraRig({
  compassNeedleRef,
}: {
  compassNeedleRef?: MutableRefObject<SVGGElement | null>
}) {
  const activeLessonId = useSimulatorStore((s) => s.activeLessonId)
  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const draggingComponentId = useSandboxStore((s) => s.draggingComponentId)
  const pinPointerActive = useSandboxStore((s) => s.pinPointerActive)
  const projection = useSimulatorStore((s) => s.cameraProjection)
  const autoRotate = useSimulatorStore((s) => s.autoRotate)
  const cameraCommand = useSimulatorStore((s) => s.cameraCommand)
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null)
  const keysRef = useRef<Set<string>>(new Set())
  const { camera, size } = useThree()

  const initView = resolveLessonCamera(activeLessonId)
  const initialZoom = initView.zoom
  const desiredTargetRef = useRef(new THREE.Vector3(...initView.target))
  const desiredOffsetRef = useRef(DEFAULT_OFFSET.clone())
  const desiredZoomRef = useRef(initialZoom)
  const animatingRef = useRef(false)

  useEffect(() => {
    if (sandboxMode) {
      desiredTargetRef.current.copy(SANDBOX_TARGET)
      desiredOffsetRef.current.copy(DEFAULT_OFFSET)
      desiredZoomRef.current = SANDBOX_ORTHO_ZOOM
    } else {
      const view = resolveLessonCamera(activeLessonId)
      desiredTargetRef.current.set(...view.target)
      desiredOffsetRef.current.copy(DEFAULT_OFFSET)
      desiredZoomRef.current = view.zoom
    }
    animatingRef.current = true
  }, [activeLessonId, sandboxMode])

  useEffect(() => {
    const isTypingTarget = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false
      const tag = el.tagName
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return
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
      } else if (e.key === '1' && useSandboxStore.getState().sandboxMode) {
        useSandboxStore.getState().setLabToolMode('wire')
      } else if (e.key === '2' && useSandboxStore.getState().sandboxMode) {
        useSandboxStore.getState().setLabToolMode('move')
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && useSandboxStore.getState().sandboxMode) {
        const st = useSimulatorStore.getState()
        const sel = st.selectedComponentId
        if (sel && sel !== 'esp32-1' && sel !== 'bb-1') {
          useSandboxStore.getState().removeComponent(sel, st.boardVariant)
          st.setSelectedComponent(null)
        }
      } else if (e.key === 'Escape') {
        const sb = useSandboxStore.getState()
        if (sb.pendingPin) {
          sb.cancelPendingPin()
          return
        }
        const st = useSimulatorStore.getState()
        st.setSelectedComponent(null)
        if (st.activeDrawer !== 'none') st.setActiveDrawer('none')
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase())
    }

    const onBlur = () => {
      keysRef.current.clear()
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  useEffect(() => {
    const controls = controlsRef.current
    if (!controls) return
    const offset = camera.position.clone().sub(controls.target)

    switch (cameraCommand.type) {
      case 'reset': {
        const inSandbox = useSandboxStore.getState().sandboxMode
        if (inSandbox) {
          desiredTargetRef.current.copy(SANDBOX_TARGET)
          desiredOffsetRef.current.copy(DEFAULT_OFFSET)
          desiredZoomRef.current = SANDBOX_ORTHO_ZOOM
        } else {
          const view = resolveLessonCamera(useSimulatorStore.getState().activeLessonId)
          desiredTargetRef.current.set(...view.target)
          desiredOffsetRef.current.copy(DEFAULT_OFFSET)
          desiredZoomRef.current = view.zoom
        }
        animatingRef.current = true
        break
      }
      case 'rotateLeft':
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 4)
        desiredTargetRef.current.copy(controls.target)
        desiredOffsetRef.current.copy(offset)
        desiredZoomRef.current = camera instanceof THREE.OrthographicCamera ? camera.zoom : DEFAULT_ORTHO_ZOOM
        animatingRef.current = true
        break
      case 'rotateRight':
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4)
        desiredTargetRef.current.copy(controls.target)
        desiredOffsetRef.current.copy(offset)
        desiredZoomRef.current = camera instanceof THREE.OrthographicCamera ? camera.zoom : DEFAULT_ORTHO_ZOOM
        animatingRef.current = true
        break
      case 'zoomIn':
        if (camera instanceof THREE.OrthographicCamera) {
          desiredZoomRef.current = Math.min(165, camera.zoom * 1.22)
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
          desiredZoomRef.current = Math.max(26, camera.zoom / 1.22)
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
          desiredZoomRef.current =
            camera instanceof THREE.OrthographicCamera ? Math.max(camera.zoom, 68) : DEFAULT_ORTHO_ZOOM
          animatingRef.current = true
        }
        break
    }
  }, [cameraCommand, camera])

  useFrame((state, rawDelta) => {
    const activeCam = state.camera
    const dt = Math.min(rawDelta, 0.05)
    const controls = controlsRef.current
    if (!controls) return

    const keys = keysRef.current
    if (keys.size > 0) {
      animatingRef.current = false
      const panSpeed = 7.5 * dt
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
      if (distPos < 0.02 && distTgt < 0.02 && distZoom < 0.15) {
        animatingRef.current = false
      }
      controls.update()
    } else if (autoRotate) {
      const offset = activeCam.position.clone().sub(controls.target)
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.25 * dt)
      activeCam.position.copy(controls.target).add(offset)
      controls.update()
    }

    // Update viewbar compass needle smoothly from current camera azimuth
    if (compassNeedleRef?.current) {
      const dx = activeCam.position.x - controls.target.x
      const dz = activeCam.position.z - controls.target.z
      const az = Math.atan2(dx, dz) - DEFAULT_AZIMUTH
      const deg = (az * 180) / Math.PI
      compassNeedleRef.current.style.transform = `rotate(${deg.toFixed(1)}deg)`
    }
  })

  return (
    <>
      {projection === 'orthographic' ? (
        <OrthographicCamera
          makeDefault
          left={-size.width / 2}
          right={size.width / 2}
          top={size.height / 2}
          bottom={-size.height / 2}
          position={[DEFAULT_POS.x, DEFAULT_POS.y, DEFAULT_POS.z]}
          zoom={initialZoom}
          near={-60}
          far={120}
        />
      ) : (
        <PerspectiveCamera
          makeDefault
          position={[DEFAULT_POS.x * 1.05, DEFAULT_POS.y * 0.98, DEFAULT_POS.z * 1.05]}
          fov={34}
          near={0.1}
          far={140}
        />
      )}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={!draggingComponentId && !pinPointerActive}
        target={[DEFAULT_TARGET.x, DEFAULT_TARGET.y, DEFAULT_TARGET.z]}
        enableDamping
        dampingFactor={0.08}
        minPolarAngle={0.18}
        maxPolarAngle={Math.PI / 2 - 0.06}
        minZoom={24}
        maxZoom={170}
        minDistance={4.5}
        maxDistance={34}
        onStart={() => {
          animatingRef.current = false
        }}
      />
    </>
  )
}

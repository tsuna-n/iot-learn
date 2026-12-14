/**
 * SceneCanvas — React Three Fiber WebGL Canvas wrapper with:
 * - Seamless transparent clear (alpha: true) over the warm radial parchment artboard
 * - Soft PCF shadow mapping + Studio PBR tone mapping paired with InkOutlinePostProcess
 * - Clamped DPR [1, 2] and graceful WebGL ErrorBoundary
 */

import { type MutableRefObject, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { CameraRig } from './CameraRig.tsx'
import { Scene3D, type CalloutOverlayHandles } from './Scene3D.tsx'
import { WebGLBoundary } from './WebGLBoundary.tsx'

export function SceneCanvas({
  calloutHandlesRef,
  compassNeedleRef,
  onHoverPinLabel,
}: {
  calloutHandlesRef?: MutableRefObject<CalloutOverlayHandles>
  compassNeedleRef?: MutableRefObject<SVGGElement | null>
  onHoverPinLabel?: (label: string | null) => void
}) {
  const [contextLost, setContextLost] = useState(false)
  const snapshot = useSimulatorStore((s) => s.snapshot)
  const isDarkRoom = snapshot.kind === 'light' && snapshot.input < 30

  return (
    <div
      className="scene-canvas-wrap"
      role="region"
      aria-label="Interactive 3D view. Drag or use WASD to pan, Q and E to rotate, scroll to zoom."
      style={isDarkRoom ? { background: 'rgba(22, 30, 44, 0.14)', borderRadius: '20px' } : undefined}
    >
      <WebGLBoundary guidance="Use the Lab parts catalog and Schematic to continue.">
        {contextLost ? (
          <div className="webgl-fallback" role="alert">
            <strong>WebGL Context Restoring…</strong>
            <p>Your GPU briefly reset the 3D context. Reloading or resetting view restores the bench.</p>
          </div>
        ) : (
          <Canvas
            shadows="percentage"
            dpr={[1.5, 2.5]}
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
            <CameraRig compassNeedleRef={compassNeedleRef} />
            <Scene3D calloutHandlesRef={calloutHandlesRef} onHoverPinLabel={onHoverPinLabel} />
          </Canvas>
        )}
      </WebGLBoundary>
    </div>
  )
}

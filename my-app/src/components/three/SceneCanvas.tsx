/**
 * SceneCanvas — React Three Fiber WebGL Canvas wrapper with:
 * - Warm studio background color matching learn-esp32.vercel.app
 * - Clamped DPR [1, 2] for smooth 60 FPS on integrated GPUs
 * - ErrorBoundary & graceful fallback if WebGL is unavailable
 */

import { Component, type MutableRefObject, type ReactNode, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { CameraRig } from './CameraRig.tsx'
import { Scene3D } from './Scene3D.tsx'

interface BoundaryState {
  hasError: boolean
  message: string
}

class WebGLBoundary extends Component<{ children: ReactNode }, BoundaryState> {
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
          <p>Switch to a WebGL-capable browser or inspect the Schematic and Pinout tabs.</p>
        </div>
      )
    }
    return this.props.children
  }
}

export function SceneCanvas({
  calloutElementsRef,
}: {
  calloutElementsRef?: MutableRefObject<Map<string, HTMLButtonElement>>
}) {
  const [contextLost, setContextLost] = useState(false)
  const snapshot = useSimulatorStore((s) => s.snapshot)
  const bg = snapshot.kind === 'light' && snapshot.input < 30 ? '#e3dfd6' : '#fbf8f1'

  return (
    <div
      className="scene-canvas-wrap"
      role="region"
      aria-label="Interactive 3D view. Drag to orbit or pan, WASD to move, Q and E to rotate, scroll to zoom."
    >
      <WebGLBoundary>
        {contextLost ? (
          <div className="webgl-fallback" role="alert">
            <strong>WebGL Context Restoring…</strong>
            <p>Your GPU briefly reset the 3D context. Reloading or resetting view restores the bench.</p>
          </div>
        ) : (
          <Canvas
            shadows="percentage"
            dpr={[1, 2]}
            gl={{
              antialias: true,
              alpha: false,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.06,
            }}
            onCreated={({ gl }) => {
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
            <color attach="background" args={[bg]} />
            <CameraRig />
            <Scene3D calloutElementsRef={calloutElementsRef} />
          </Canvas>
        )}
      </WebGLBoundary>
    </div>
  )
}

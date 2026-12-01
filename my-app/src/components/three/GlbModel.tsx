/**
 * Reusable glTF / GLB Asset Loader for Learn ESP32 3D Studio
 * - Clones cached GLB scenes per instance so repeated parts (resistors, dual ESP32s, servos) render independently
 * - Uses matte illustrated faces and batched contour lines while preserving PCB silkscreen maps
 * - Preloads the core CAD library for instant lesson switching
 * - Wraps in Suspense + ErrorBoundary for graceful fallback
 */

import { Component, Suspense, type ReactNode, useLayoutEffect, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from './glbInk.ts'
import { MODEL_PATHS } from './modelPaths.ts'

// Preload all core CAD assets so switching across all 20 lessons is instantaneous
Object.values(MODEL_PATHS).forEach((url) => {
  useGLTF.preload(url)
})

interface GlbInnerProps {
  url: string
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: number | [number, number, number]
}

function GlbInner({ url, position, rotation, scale }: GlbInnerProps) {
  const { scene } = useGLTF(url)

  const group = useRef<THREE.Group>(null)
  useLayoutEffect(() => {
    const host = group.current!
    const drawing = inkModel(scene)
    host.add(drawing.root)
    return () => { host.remove(drawing.root); drawing.dispose() }
  }, [scene])

  return <group ref={group} position={position} rotation={rotation} scale={scale} />
}

class GlbErrorBoundary extends Component<
  { fallback?: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) return this.props.fallback ?? null
    return this.props.children
  }
}

export interface GlbModelProps extends GlbInnerProps {
  fallback?: ReactNode
}

export function GlbModel({ fallback = null, ...props }: GlbModelProps) {
  return (
    <GlbErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <GlbInner {...props} />
      </Suspense>
    </GlbErrorBoundary>
  )
}

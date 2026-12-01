/**
 * DraftingFloor & StudioEnvironment
 * - RoomEnvironment PMREM studio lighting (soft realistic sheen on metal RF shields, USB-C, gold pins)
 * - Radial-fading architectural drafting floor grid on Layer 1 (never triggers ink outlines)
 * - Soft transparent shadow-catching floor plane on Layer 1 grounding the ESP32 and breadboard
 */

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

const GRID_VERT = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vPos = wp.xz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const GRID_FRAG = /* glsl */ `
  uniform vec3 color;
  uniform float cell;
  uniform vec2 center;
  uniform float inner;
  uniform float outer;
  uniform float strength;
  varying vec2 vPos;
  void main() {
    vec2 coord = vPos / cell;
    vec2 g = abs(fract(coord - 0.5) - 0.5) / max(fwidth(coord), vec2(0.0001));
    float line = 1.0 - min(min(g.x, g.y), 1.0);
    vec2 q = (vPos - center) / vec2(1.22, 1.0);
    float fade = 1.0 - smoothstep(inner, outer, length(q));
    float a = line * fade * strength;
    if (a < 0.004) discard;
    gl_FragColor = vec4(color, a);
    #include <colorspace_fragment>
  }
`

export function StudioEnvironment() {
  const { gl, scene } = useThree()

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const envRT = pmrem.fromScene(room, 0.04)
    const targetScene = scene
    const prevEnv = targetScene.environment
    const prevIntensity = targetScene.environmentIntensity

    Object.assign(targetScene, {
      environment: envRT.texture,
      environmentIntensity: 0.4,
    })

    room.dispose()
    pmrem.dispose()

    return () => {
      Object.assign(targetScene, {
        environment: prevEnv,
        environmentIntensity: prevIntensity,
      })
      envRT.dispose()
    }
  }, [gl, scene])

  return null
}

export function DraftingFloor({ showGrid }: { showGrid: boolean }) {
  const gridRef = useRef<THREE.Mesh | null>(null)
  const shadowRef = useRef<THREE.Mesh | null>(null)

  const gridMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: GRID_VERT,
        fragmentShader: GRID_FRAG,
        uniforms: {
          color: { value: new THREE.Color('#e0d0b9') },
          cell: { value: 0.9 },
          center: { value: new THREE.Vector2(0, 0) },
          inner: { value: 6.2 },
          outer: { value: 15.5 },
          strength: { value: 0.88 },
        },
        transparent: true,
        depthWrite: false,
      }),
    [],
  )

  useEffect(() => () => gridMaterial.dispose(), [gridMaterial])

  // Keep the radial fade centered smoothly around camera look area and scale fade with ortho zoom
  useFrame(({ camera }) => {
    const dir = new THREE.Vector3()
    camera.getWorldDirection(dir)
    if (Math.abs(dir.y) > 0.05) {
      const t = -camera.position.y / dir.y
      if (t > 0 && t < 120) {
        const cx = camera.position.x + dir.x * t
        const cz = camera.position.z + dir.z * t
        gridMaterial.uniforms.center.value.set(cx, cz)
      }
    }
    if (camera instanceof THREE.OrthographicCamera) {
      const scale = Math.max(0.75, Math.min(2.6, 56 / Math.max(18, camera.zoom)))
      const uniforms = gridMaterial.uniforms
      Object.assign(uniforms.inner, { value: 5.2 * scale })
      Object.assign(uniforms.outer, { value: 12.2 * scale })
    }
  })

  // Put drafting grid and shadow receiver on Layer 1 so the Depth+Normal Ink Pass ignores them
  useEffect(() => {
    gridRef.current?.layers.set(1)
    shadowRef.current?.layers.set(1)
  }, [showGrid])

  return (
    <group>
      {showGrid && (
        <mesh
          ref={gridRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.008, 0]}
          material={gridMaterial}
          renderOrder={-2}
        >
          <planeGeometry args={[120, 120]} />
        </mesh>
      )}
      <mesh
        ref={shadowRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.003, 0]}
        receiveShadow
        renderOrder={-1}
      >
        <planeGeometry args={[120, 120]} />
        <shadowMaterial transparent opacity={0.28} color="#7a5532" depthWrite={false} />
      </mesh>
    </group>
  )
}

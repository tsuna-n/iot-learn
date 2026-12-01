/**
 * DraftingFloor & StudioEnvironment
 * - RoomEnvironment PMREM studio lighting (soft realistic sheen on metal RF shields, USB-C, gold pins)
 * - Radial-fading architectural drafting floor grid on Layer 1 (never triggers ink outlines)
 * - Soft transparent shadow-catching floor plane on Layer 1 grounding the ESP32 and breadboard
 */

import { useEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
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
      environmentIntensity: 0.42,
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
          color: { value: new THREE.Color('#cfc0aa') },
          cell: { value: 1.0 },
          center: { value: new THREE.Vector2(0, 0) },
          inner: { value: 5.5 },
          outer: { value: 14.5 },
          strength: { value: 0.46 },
        },
        transparent: true,
        depthWrite: false,
      }),
    [],
  )

  useEffect(() => () => gridMaterial.dispose(), [gridMaterial])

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
          position={[0, -0.004, 0]}
          material={gridMaterial}
        >
          <planeGeometry args={[36, 36]} />
        </mesh>
      )}
      <mesh
        ref={shadowRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.002, 0]}
        receiveShadow
      >
        <planeGeometry args={[32, 32]} />
        <shadowMaterial transparent opacity={0.14} color="#3a2d1d" depthWrite={false} />
      </mesh>
    </group>
  )
}

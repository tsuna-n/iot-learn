/**
 * InkOutlinePostProcess — Two-Pass Screen-Space Depth + Normal Ink Outline Composer
 * Matches https://learn-esp32.vercel.app/'s architectural illustrated 3D rendering:
 * - Pass 1 (Layer 0 only): renders 3D hardware meshes with MeshNormalMaterial + DepthTexture
 * - Pass 2 (All layers): renders full Studio PBR color scene with MSAA into transparent colorTarget
 * - Pass 3 (Fullscreen pass): computes silhouette, Laplacian depth steps & normal creases
 *   with a soft anti-aliased outer ring and composites crisp #141a2c ink lines over alpha.
 */

import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D tColor;
  uniform sampler2D tNormal;
  uniform sampler2D tDepth;
  uniform vec2 texel;
  uniform float thickness;
  uniform float depthRange;
  uniform float depthThreshold;
  uniform float normalThreshold;
  uniform vec3 lineColor;
  uniform float lineOpacity;
  varying vec2 vUv;

  float depthAt(vec2 uv) {
    return texture2D(tDepth, uv).r * depthRange;
  }

  float edgePair(vec2 uv, vec2 off, float d0, vec4 n0) {
    vec4 na = texture2D(tNormal, uv + off);
    vec4 nb = texture2D(tNormal, uv - off);
    float da = depthAt(uv + off);
    float db = depthAt(uv - off);

    // Outer silhouette edge against transparent empty canvas
    float e = max(abs(na.a - n0.a), abs(nb.a - n0.a));

    if (n0.a > 0.5) {
      // Laplacian depth ignores smooth sloped faces while catching sharp height steps
      float lap = abs(da + db - 2.0 * d0);
      float stepA = (na.a > 0.5) ? abs(da - d0) : 0.0;
      float stepB = (nb.a > 0.5) ? abs(db - d0) : 0.0;
      float dEdge = smoothstep(
        depthThreshold,
        depthThreshold * 2.0,
        min(lap, max(stepA, stepB) * 2.0)
      );
      e = max(e, dEdge);

      // Surface normal creases (corners, PCB edges, bevels, pins)
      vec3 c = n0.xyz * 2.0 - 1.0;
      float ca = na.a > 0.5 ? 1.0 - dot(c, na.xyz * 2.0 - 1.0) : 0.0;
      float cb = nb.a > 0.5 ? 1.0 - dot(c, nb.xyz * 2.0 - 1.0) : 0.0;
      e = max(e, 0.88 * smoothstep(normalThreshold, normalThreshold * 2.2, max(ca, cb)));
    }
    return e;
  }

  void main() {
    vec4 col = texture2D(tColor, vUv);
    vec4 n0 = texture2D(tNormal, vUv);
    float d0 = depthAt(vUv);

    vec2 o = texel * thickness;
    float e = 0.0;
    e = max(e, edgePair(vUv, vec2(o.x, 0.0), d0, n0));
    e = max(e, edgePair(vUv, vec2(0.0, o.y), d0, n0));
    e = max(e, edgePair(vUv, vec2(o.x, o.y) * 0.7071, d0, n0));
    e = max(e, edgePair(vUv, vec2(o.x, -o.y) * 0.7071, d0, n0));

    // Softer outer sample ring for smooth architectural line edges matching learn-esp32.vercel.app
    vec2 o2 = o * 1.5;
    float e2 = 0.0;
    e2 = max(e2, edgePair(vUv, vec2(o2.x, 0.0), d0, n0));
    e2 = max(e2, edgePair(vUv, vec2(0.0, o2.y), d0, n0));
    e = max(e, e2 * 0.35);
    e *= lineOpacity;

    // Color target stores linear premultiplied color over alpha=0 background
    vec3 rgb = col.a > 0.0001 ? col.rgb / col.a : vec3(0.0);
    float a = col.a;
    float outA = a + e * (1.0 - a);
    vec3 mixed = (rgb * a * (1.0 - e) + lineColor * e) / max(outA, 0.0001);
    gl_FragColor = vec4(mixed, outA);
    #include <colorspace_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`

export function InkOutlinePostProcess({
  lineColor = '#141a2c',
  thickness = 1.24,
  opacity = 1.0,
}: {
  lineColor?: string
  thickness?: number
  opacity?: number
}) {
  const { gl, size, viewport } = useThree()

  const pipeline = useMemo(() => {
    const isWebGL2 = gl.capabilities.isWebGL2
    const samples = isWebGL2 ? 4 : 0

    const colorTarget = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    })

    const depthTexture = new THREE.DepthTexture(1, 1)
    depthTexture.type = isWebGL2 ? THREE.FloatType : THREE.UnsignedIntType

    const normalTarget = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      depthTexture,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    })

    const normalMaterial = new THREE.MeshNormalMaterial()

    const quadGeo = new THREE.BufferGeometry()
    quadGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3))
    quadGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2))

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        tColor: { value: colorTarget.texture },
        tNormal: { value: normalTarget.texture },
        tDepth: { value: depthTexture },
        texel: { value: new THREE.Vector2(1, 1) },
        thickness: { value: thickness },
        depthRange: { value: 180 },
        depthThreshold: { value: 0.35 },
        normalThreshold: { value: 0.22 },
        lineColor: { value: new THREE.Color(lineColor) },
        lineOpacity: { value: opacity },
      },
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.NoBlending,
    })

    const quadMesh = new THREE.Mesh(quadGeo, material)
    quadMesh.frustumCulled = false
    const quadScene = new THREE.Scene()
    quadScene.add(quadMesh)
    const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

    return {
      colorTarget,
      normalTarget,
      depthTexture,
      normalMaterial,
      quadGeo,
      material,
      quadScene,
      quadCamera,
    }
  }, [gl, lineColor, thickness, opacity])

  useEffect(() => {
    const bufSize = new THREE.Vector2()
    gl.getDrawingBufferSize(bufSize)
    const w = Math.max(1, Math.round(bufSize.x || size.width * (viewport.dpr || 1)))
    const h = Math.max(1, Math.round(bufSize.y || size.height * (viewport.dpr || 1)))
    pipeline.colorTarget.setSize(w, h)
    pipeline.normalTarget.setSize(w, h)
    pipeline.material.uniforms.texel.value.set(1 / w, 1 / h)
  }, [gl, pipeline, size.width, size.height, viewport.dpr])

  useEffect(() => {
    return () => {
      pipeline.colorTarget.dispose()
      pipeline.normalTarget.dispose()
      pipeline.depthTexture.dispose()
      pipeline.normalMaterial.dispose()
      pipeline.quadGeo.dispose()
      pipeline.material.dispose()
    }
  }, [pipeline])

  // Priority 1 takes ownership of rendering cleanly after R3F updates animations & camera
  useFrame((state) => {
    const { gl: renderer, scene, camera } = state
    const dpr = renderer.getPixelRatio() || state.viewport.dpr || 1
    const zoomScale =
      camera instanceof THREE.OrthographicCamera
        ? Math.min(1.08, Math.max(0.72, Math.sqrt(camera.zoom / 62)))
        : 0.92

    const uniforms = pipeline.material.uniforms
    Object.assign(uniforms.thickness, { value: thickness * dpr * zoomScale })
    Object.assign(uniforms.depthRange, { value: Math.max(1, camera.far - camera.near) })

    const prevMask = camera.layers.mask
    const prevAutoClear = renderer.autoClear
    Object.assign(renderer, { autoClear: true })

    // Pass 1: Normal + Depth buffer on Layer 0 (3D hardware models only — excludes grid, floor shadow, and glow sprites)
    renderer.setClearColor(0x000000, 0)
    camera.layers.set(0)
    Object.assign(scene, { overrideMaterial: pipeline.normalMaterial })
    renderer.setRenderTarget(pipeline.normalTarget)
    renderer.clear()
    renderer.render(scene, camera)
    Object.assign(scene, { overrideMaterial: null })

    // Pass 2: Full Studio PBR Color pass across Layer 0 + Layer 1 (grid, soft shadows, glow sprites)
    camera.layers.enableAll()
    renderer.setRenderTarget(pipeline.colorTarget)
    renderer.clear()
    renderer.render(scene, camera)

    // Pass 3: Composite ink outlines onto screen canvas
    Object.assign(camera.layers, { mask: prevMask })
    renderer.setRenderTarget(null)
    renderer.clear()
    renderer.render(pipeline.quadScene, pipeline.quadCamera)
    Object.assign(renderer, { autoClear: prevAutoClear })
  }, 1)

  return null
}

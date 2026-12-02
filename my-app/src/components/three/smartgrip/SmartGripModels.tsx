/**
 * SmartGripModels — Detailed Reusable Procedural 3D Hardware Library
 * All 18 required hardware component types crafted with realistic proportions,
 * PBR materials, readable silkscreen pin labels, shared geometries, and smooth
 * 60 FPS state-driven animations (zero React re-renders per frame).
 */

import { type MutableRefObject, useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { useSimulatorStore } from '../../../store/useSimulatorStore.ts'
import type { SmartGripViewMode } from '../../../engine/smartGripSim.ts'
import { SMARTGRIP_PARTS, type SmartGripPartId, type SmartGripPartMeta } from './smartGripLayout.ts'
import type { SmartGripTextureBundle } from './smartGripTextures.ts'

interface SharedAssets {
  resistorBodyGeo: THREE.LatheGeometry
  resistorLeadGeo: THREE.CylinderGeometry
  pinGoldGeo: THREE.CylinderGeometry
  solderPadGeo: THREE.CylinderGeometry
  enclosureFrontGeo: THREE.ExtrudeGeometry
  enclosureBackGeo: THREE.ExtrudeGeometry
  evaPadGeo: THREE.ExtrudeGeometry
  goldMat: THREE.MeshStandardMaterial
  silverMat: THREE.MeshStandardMaterial
  darkMetalMat: THREE.MeshStandardMaterial
  icEpoxyMat: THREE.MeshStandardMaterial
  beigeCeramicMat: THREE.MeshStandardMaterial
  plaFrontMat: THREE.MeshStandardMaterial
  plaBackMat: THREE.MeshStandardMaterial
  copperTraceMat: THREE.MeshStandardMaterial
  dispose: () => void
}

function buildResistorLathe(): THREE.LatheGeometry {
  // Classic peanut-shaped 1/4W axial resistor profile (centered on Y, rotated onto X)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -0.34),
    new THREE.Vector2(0.088, -0.34),
    new THREE.Vector2(0.112, -0.29),
    new THREE.Vector2(0.112, -0.21),
    new THREE.Vector2(0.092, -0.14),
    new THREE.Vector2(0.092, 0.14),
    new THREE.Vector2(0.112, 0.21),
    new THREE.Vector2(0.112, 0.29),
    new THREE.Vector2(0.088, 0.34),
    new THREE.Vector2(0.001, 0.34),
  ]
  const geo = new THREE.LatheGeometry(pts, 20)
  geo.rotateZ(Math.PI / 2)
  return geo
}

function buildErgonomicShellGeo(isFront: boolean): THREE.ExtrudeGeometry {
  // Ergonomic palm/finger grip silhouette (2D shape extruded & beveled for 3D-printed PLA look)
  const s = new THREE.Shape()
  s.moveTo(-0.78, -1.42)
  s.quadraticCurveTo(-0.96, -0.7, -0.92, 0.1)
  s.quadraticCurveTo(-0.88, 0.95, -0.68, 1.42)
  s.quadraticCurveTo(0, 1.62, 0.68, 1.42)
  s.quadraticCurveTo(0.92, 0.9, 0.94, 0.05)
  s.quadraticCurveTo(0.96, -0.75, 0.76, -1.42)
  s.quadraticCurveTo(0, -1.56, -0.78, -1.42)

  const depth = isFront ? 0.52 : 0.66
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 5,
    curveSegments: 20,
  })
  // Position shell halves around Z = 0 cavity
  geo.translate(0, 0, isFront ? 0.1 : -depth - 0.1)
  return geo
}

function buildEvaPadGeo(): THREE.ExtrudeGeometry {
  // Contoured rounded finger pillow for ergonomic EVA grip pad
  const s = new THREE.Shape()
  const w = 0.62
  const h = 0.32
  const r = 0.16
  s.moveTo(-w + r, -h)
  s.lineTo(w - r, -h)
  s.quadraticCurveTo(w, -h, w, -h + r)
  s.lineTo(w, h - r)
  s.quadraticCurveTo(w, h, w - r, h)
  s.lineTo(-w + r, h)
  s.quadraticCurveTo(-w, h, -w, h - r)
  s.lineTo(-w, -h + r)
  s.quadraticCurveTo(-w, -h, -w + r, -h)

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.055,
    bevelSegments: 4,
    curveSegments: 14,
  })
  geo.translate(0, 0, -0.07)
  return geo
}

function createSharedAssets(): SharedAssets {
  const resistorBodyGeo = buildResistorLathe()
  const resistorLeadGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.28, 10)
  resistorLeadGeo.rotateZ(Math.PI / 2)
  const pinGoldGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.24, 8)
  const solderPadGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.03, 12)
  const enclosureFrontGeo = buildErgonomicShellGeo(true)
  const enclosureBackGeo = buildErgonomicShellGeo(false)
  const evaPadGeo = buildEvaPadGeo()

  const goldMat = new THREE.MeshStandardMaterial({ color: '#d8ab4e', metalness: 0.82, roughness: 0.25 })
  const silverMat = new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.82, roughness: 0.26 })
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#465062', metalness: 0.68, roughness: 0.36 })
  const icEpoxyMat = new THREE.MeshStandardMaterial({ color: '#1b202b', metalness: 0.08, roughness: 0.45 })
  const beigeCeramicMat = new THREE.MeshStandardMaterial({ color: '#dec398', metalness: 0.04, roughness: 0.56 })
  const plaFrontMat = new THREE.MeshStandardMaterial({
    color: '#efe7da',
    roughness: 0.66,
    metalness: 0.03,
    transparent: true,
    opacity: 0.94,
  })
  const plaBackMat = new THREE.MeshStandardMaterial({
    color: '#2e3c52',
    roughness: 0.62,
    metalness: 0.06,
    transparent: true,
    opacity: 0.96,
  })
  const copperTraceMat = new THREE.MeshStandardMaterial({ color: '#b5743c', metalness: 0.65, roughness: 0.35 })

  return {
    resistorBodyGeo,
    resistorLeadGeo,
    pinGoldGeo,
    solderPadGeo,
    enclosureFrontGeo,
    enclosureBackGeo,
    evaPadGeo,
    goldMat,
    silverMat,
    darkMetalMat,
    icEpoxyMat,
    beigeCeramicMat,
    plaFrontMat,
    plaBackMat,
    copperTraceMat,
    dispose() {
      resistorBodyGeo.dispose()
      resistorLeadGeo.dispose()
      pinGoldGeo.dispose()
      solderPadGeo.dispose()
      enclosureFrontGeo.dispose()
      enclosureBackGeo.dispose()
      evaPadGeo.dispose()
      goldMat.dispose()
      silverMat.dispose()
      darkMetalMat.dispose()
      icEpoxyMat.dispose()
      beigeCeramicMat.dispose()
      plaFrontMat.dispose()
      plaBackMat.dispose()
      copperTraceMat.dispose()
    },
  }
}

/* ============================================================================
 * Individual Hardware 3D Component Builders
 * ============================================================================ */

function Esp32C3SuperMiniModel({
  textures,
  assets,
}: {
  textures: SmartGripTextureBundle
  assets: SharedAssets
}) {
  const pwrLedRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const blueLedRef = useRef<THREE.MeshStandardMaterial | null>(null)

  useFrame(({ clock }) => {
    const sg = useSimulatorStore.getState().smartGrip
    if (pwrLedRef.current) {
      pwrLedRef.current.emissiveIntensity = sg.powerOn ? 1.8 : 0
    }
    if (blueLedRef.current) {
      const pulse = sg.powerOn ? 0.5 + 0.5 * Math.sin(clock.elapsedTime * 5) : 0
      blueLedRef.current.emissiveIntensity = sg.powerOn ? 0.6 + pulse * 1.1 : 0
    }
  })

  const pinZOffsets = [-0.77, -0.55, -0.33, -0.11, 0.11, 0.33, 0.55, 0.77]

  return (
    <group>
      {/* Compact 18x22.5mm PCB with crisp 16-pin silkscreen top */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.58, 0.08, 1.98]} />
        <meshStandardMaterial color="#1c2434" roughness={0.55} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.082, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.56, 1.96]} />
        <meshStandardMaterial map={textures.esp32C3Top} roughness={0.52} metalness={0.05} />
      </mesh>

      {/* Metallic USB-C Receptacle on Top Edge */}
      <mesh position={[0, 0.18, -0.84]} castShadow>
        <boxGeometry args={[0.58, 0.2, 0.44]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
      <mesh position={[0, 0.18, -1.05]}>
        <boxGeometry args={[0.42, 0.08, 0.04]} />
        <meshStandardMaterial color="#12161f" roughness={0.7} />
      </mesh>

      {/* QFN-32 ESP32-C3FH4 RISC-V SoC Package */}
      <mesh position={[0, 0.125, -0.04]} castShadow>
        <boxGeometry args={[0.46, 0.09, 0.46]} />
        <primitive object={assets.icEpoxyMat} attach="material" />
      </mesh>
      {/* 40 MHz Quartz Crystal Oscillator */}
      <mesh position={[0.32, 0.115, -0.36]}>
        <boxGeometry args={[0.2, 0.06, 0.15]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
      {/* Miniature BOOT & RST Tactile Switches */}
      <mesh position={[-0.26, 0.12, 0.42]}>
        <boxGeometry args={[0.18, 0.07, 0.14]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
      <mesh position={[0.26, 0.12, 0.42]}>
        <boxGeometry args={[0.18, 0.07, 0.14]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>

      {/* Red/Beige 2.4 GHz Ceramic Chip Antenna at bottom edge */}
      <mesh position={[0, 0.13, 0.82]} castShadow>
        <boxGeometry args={[0.52, 0.1, 0.2]} />
        <meshStandardMaterial color="#c94b38" roughness={0.45} metalness={0.1} />
      </mesh>

      {/* Onboard Power Red LED & GPIO8 Blue Activity LED */}
      <mesh position={[-0.36, 0.11, -0.45]}>
        <boxGeometry args={[0.1, 0.05, 0.06]} />
        <meshStandardMaterial ref={pwrLedRef} color="#ff5544" emissive="#ff3b28" emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[0.36, 0.11, 0.15]}>
        <boxGeometry args={[0.1, 0.05, 0.06]} />
        <meshStandardMaterial ref={blueLedRef} color="#3b82f6" emissive="#2563eb" emissiveIntensity={1.2} />
      </mesh>

      {/* Two Black Header Strips + 16 Gold Header Pins (8 left, 8 right) */}
      <mesh position={[-0.68, 0.03, 0]}>
        <boxGeometry args={[0.16, 0.08, 1.78]} />
        <meshStandardMaterial color="#1d222c" roughness={0.62} />
      </mesh>
      <mesh position={[0.68, 0.03, 0]}>
        <boxGeometry args={[0.16, 0.08, 1.78]} />
        <meshStandardMaterial color="#1d222c" roughness={0.62} />
      </mesh>
      {pinZOffsets.map((z, idx) => (
        <group key={idx}>
          <mesh position={[-0.68, 0.1, z]} geometry={assets.pinGoldGeo} material={assets.goldMat} />
          <mesh position={[0.68, 0.1, z]} geometry={assets.pinGoldGeo} material={assets.goldMat} />
        </group>
      ))}
    </group>
  )
}

function FsrSensorModel({
  fingerIndex,
  textures,
  assets,
}: {
  fingerIndex: 0 | 1 | 2
  textures: SmartGripTextureBundle
  assets: SharedAssets
}) {
  const ringMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const ringMeshRef = useRef<THREE.Mesh | null>(null)

  useEffect(() => {
    ringMeshRef.current?.layers.set(1)
  }, [])

  useFrame(() => {
    const sg = useSimulatorStore.getState().smartGrip
    const pct = sg.powerOn ? sg.fingerPercent[fingerIndex] / 100 : 0
    if (ringMatRef.current) {
      ringMatRef.current.opacity = pct > 0.02 ? 0.18 + pct * 0.72 : 0
      const col = pct >= 0.8 ? '#e8392e' : pct >= 0.35 ? '#22c55e' : '#f86b1d'
      ringMatRef.current.color.set(col)
      ringMatRef.current.emissive.set(col)
      ringMatRef.current.emissiveIntensity = 0.6 + pct * 1.4
    }
    if (ringMeshRef.current) {
      const sc = 0.75 + pct * 0.32
      ringMeshRef.current.scale.set(sc, sc, 1)
    }
  })

  return (
    <group>
      {/* Ultra-thin Circular Polyimide Sensing Disc with Interdigitated Carbon Traces */}
      <mesh position={[0, 0.022, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.56, 0.56, 0.036, 32]} />
        <meshStandardMaterial color="#b97d32" roughness={0.44} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.54, 32]} />
        <meshStandardMaterial map={textures.fsrPad} roughness={0.42} metalness={0.14} transparent />
      </mesh>

      {/* Pressure Activation Glow Ring (Layer 1 — excluded from Ink Outline) */}
      <mesh ref={ringMeshRef} position={[0, 0.052, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.42, 0.58, 32]} />
        <meshStandardMaterial
          ref={ringMatRef}
          color="#f86b1d"
          emissive="#f86b1d"
          emissiveIntensity={1}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>

      {/* Flexible Tapered Polyimide Ribbon Tail */}
      <mesh position={[0.56, 0.02, 0]} castShadow>
        <boxGeometry args={[0.5, 0.022, 0.28]} />
        <meshStandardMaterial color="#c98d3c" roughness={0.48} metalness={0.08} />
      </mesh>
      {/* Printed Silver Ink Conductors on Tail */}
      <mesh position={[0.55, 0.033, -0.08]}>
        <boxGeometry args={[0.48, 0.008, 0.045]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
      <mesh position={[0.55, 0.033, 0.08]}>
        <boxGeometry args={[0.48, 0.008, 0.045]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>

      {/* Two Crimped Metallic Solder Tabs (Pin 1 = 3.3V, Pin 2 = ADC) */}
      <mesh position={[0.78, 0.04, -0.09]} castShadow>
        <boxGeometry args={[0.14, 0.05, 0.08]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
      <mesh position={[0.78, 0.04, 0.09]} castShadow>
        <boxGeometry args={[0.14, 0.05, 0.08]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
    </group>
  )
}

function ResistorModel({
  bands,
  assets,
}: {
  bands: [string, string, string, string]
  assets: SharedAssets
}) {
  const bandX = [-0.21, -0.08, 0.05, 0.21]
  return (
    <group>
      {/* Peanut-shaped Ceramic Body */}
      <mesh position={[0, 0.14, 0]} geometry={assets.resistorBodyGeo} material={assets.beigeCeramicMat} castShadow />
      {/* 4 Accurate Color-Code Bands */}
      {bands.map((hex, i) => (
        <mesh key={i} position={[bandX[i], 0.14, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[i === 0 || i === 3 ? 0.114 : 0.095, i === 0 || i === 3 ? 0.114 : 0.095, 0.055, 18]} />
          <meshStandardMaterial color={hex} roughness={0.42} metalness={i === 3 ? 0.65 : 0.06} />
        </mesh>
      ))}
      {/* Bent Silver Axial Leads */}
      <mesh position={[-0.43, 0.14, 0]} geometry={assets.resistorLeadGeo} material={assets.silverMat} />
      <mesh position={[0.43, 0.14, 0]} geometry={assets.resistorLeadGeo} material={assets.silverMat} />
      <mesh position={[-0.52, 0.07, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.16, 8]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
      <mesh position={[0.52, 0.07, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.16, 8]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
    </group>
  )
}

function RgbLedModel({
  textures,
  assets,
}: {
  textures: SmartGripTextureBundle
  assets: SharedAssets
}) {
  const domeMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const capMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const haloSpriteRef = useRef<THREE.Sprite | null>(null)

  useEffect(() => {
    haloSpriteRef.current?.layers.set(1)
  }, [])

  useFrame(() => {
    const sg = useSimulatorStore.getState().smartGrip
    const active = sg.powerOn && sg.zone !== 'off'
    const hex = active ? sg.rgbHex : '#d9d6ce'
    if (domeMatRef.current) {
      domeMatRef.current.color.set(active ? hex : '#e8e4dc')
      domeMatRef.current.emissive.set(active ? hex : '#000000')
      domeMatRef.current.emissiveIntensity = active ? 1.55 : 0
    }
    if (capMatRef.current) {
      capMatRef.current.color.set(active ? hex : '#e8e4dc')
      capMatRef.current.emissive.set(active ? hex : '#000000')
      capMatRef.current.emissiveIntensity = active ? 1.55 : 0
    }
    if (haloSpriteRef.current) {
      const mat = haloSpriteRef.current.material as THREE.SpriteMaterial
      mat.color.set(hex)
      mat.opacity = active ? 0.72 : 0
    }
  })

  // 4 realistic leads: R (-0.24), Common Anode longest (-0.08), G (+0.08), B (+0.24)
  const leads: Array<{ x: number; len: number; isAnode?: boolean }> = [
    { x: -0.24, len: 0.42 },
    { x: -0.08, len: 0.56, isAnode: true },
    { x: 0.08, len: 0.46 },
    { x: 0.24, len: 0.38 },
  ]

  return (
    <group>
      {/* 4 Unequal-Length Metallic Leads */}
      {leads.map((l, idx) => (
        <mesh key={idx} position={[l.x, 0.22 - (l.len - 0.42) * 0.5, 0]}>
          <cylinderGeometry args={[0.022, 0.022, l.len, 8]} />
          <primitive object={l.isAnode ? assets.goldMat : assets.silverMat} attach="material" />
        </mesh>
      ))}
      {/* Base Flange Rim */}
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.31, 0.32, 0.08, 24]} />
        <meshStandardMaterial color="#ece8df" roughness={0.35} metalness={0.05} />
      </mesh>
      {/* 5 mm Diffused Cylindrical Body */}
      <mesh position={[0, 0.68, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.26, 0.46, 24]} />
        <meshStandardMaterial
          ref={domeMatRef}
          color="#e8e4dc"
          roughness={0.26}
          metalness={0.04}
          transparent
          opacity={0.92}
        />
      </mesh>
      {/* Hemispherical Top Dome */}
      <mesh position={[0, 0.91, 0]} castShadow>
        <sphereGeometry args={[0.26, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          ref={capMatRef}
          color="#e8e4dc"
          roughness={0.22}
          metalness={0.04}
          transparent
          opacity={0.94}
        />
      </mesh>
      {/* Soft Additive Emissive Glow Halo (Layer 1) */}
      <sprite ref={haloSpriteRef} position={[0, 0.78, 0]} scale={[1.85, 1.85, 1]}>
        <spriteMaterial
          map={textures.glowSprite}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  )
}

function Ao3400MosfetModel({
  textures,
  assets,
}: {
  textures: SmartGripTextureBundle
  assets: SharedAssets
}) {
  const gateGlowRef = useRef<THREE.MeshStandardMaterial | null>(null)

  useFrame(() => {
    const sg = useSimulatorStore.getState().smartGrip
    if (gateGlowRef.current) {
      gateGlowRef.current.emissiveIntensity = sg.powerOn && sg.motorActive ? 1.8 : 0
    }
  })

  return (
    <group>
      {/* Mini SOT-23 Breakout Carrier PCB with G / S / D Silkscreen */}
      <mesh position={[0, 0.035, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.84, 0.07, 0.84]} />
        <meshStandardMaterial color="#1f5e4d" roughness={0.54} />
      </mesh>
      <mesh position={[0, 0.072, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.82, 0.82]} />
        <meshStandardMaterial map={textures.ao3400Top} roughness={0.5} />
      </mesh>

      {/* Authentic Black Epoxy SOT-23 MOSFET Package in Center */}
      <mesh position={[0, 0.125, 0]} castShadow>
        <boxGeometry args={[0.28, 0.1, 0.18]} />
        <primitive object={assets.icEpoxyMat} attach="material" />
      </mesh>
      {/* 3 Gull-Wing SOT-23 Leads (Gate, Source, Drain) */}
      <mesh position={[-0.08, 0.09, 0.13]}>
        <boxGeometry args={[0.045, 0.035, 0.1]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
      <mesh position={[0.08, 0.09, 0.13]}>
        <boxGeometry args={[0.045, 0.035, 0.1]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
      <mesh position={[0, 0.09, -0.13]}>
        <boxGeometry args={[0.045, 0.035, 0.1]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>

      {/* 3 Gold Header Pads: Gate (-0.28, +0.32), Source (+0.28, +0.32), Drain (0, -0.32) */}
      <mesh position={[-0.28, 0.08, 0.32]} geometry={assets.solderPadGeo} material={assets.goldMat} />
      <mesh position={[0.28, 0.08, 0.32]} geometry={assets.solderPadGeo} material={assets.goldMat} />
      <mesh position={[0, 0.08, -0.32]} geometry={assets.solderPadGeo} material={assets.goldMat} />

      {/* Tiny SMD Gate Active Indicator Dot */}
      <mesh position={[-0.28, 0.105, 0.04]}>
        <boxGeometry args={[0.08, 0.04, 0.08]} />
        <meshStandardMaterial ref={gateGlowRef} color="#a855f7" emissive="#9333ea" emissiveIntensity={0} />
      </mesh>
    </group>
  )
}

function Schottky1n5819Model({
  textures,
  assets,
}: {
  textures: SmartGripTextureBundle
  assets: SharedAssets
}) {
  const clampMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const clampMeshRef = useRef<THREE.Mesh | null>(null)

  useEffect(() => {
    clampMeshRef.current?.layers.set(1)
  }, [])

  useFrame(() => {
    const sg = useSimulatorStore.getState().smartGrip
    if (clampMatRef.current) {
      clampMatRef.current.opacity = sg.flybackPulse * 0.85
    }
  })

  return (
    <group>
      {/* Black DO-41 Cylindrical Body with Prominent Silver Cathode Band */}
      <mesh position={[0, 0.14, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.62, 22]} />
        <meshStandardMaterial map={textures.diode1n5819} roughness={0.42} metalness={0.2} />
      </mesh>
      {/* Metallic Axial Leads */}
      <mesh position={[-0.41, 0.14, 0]} geometry={assets.resistorLeadGeo} material={assets.silverMat} />
      <mesh position={[0.41, 0.14, 0]} geometry={assets.resistorLeadGeo} material={assets.silverMat} />
      <mesh position={[-0.5, 0.07, 0]}>
        <cylinderGeometry args={[0.024, 0.024, 0.16, 8]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
      <mesh position={[0.5, 0.07, 0]}>
        <cylinderGeometry args={[0.024, 0.024, 0.16, 8]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
      {/* Flyback Clamping Transient Halo (flashes briefly when MOSFET switches motor OFF) */}
      <mesh ref={clampMeshRef} position={[0, 0.14, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.17, 0.17, 0.66, 18]} />
        <meshStandardMaterial
          ref={clampMatRef}
          color="#38bdf8"
          emissive="#38bdf8"
          emissiveIntensity={2.2}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}

function CoinVibrationMotorModel({ assets }: { assets: SharedAssets }) {
  const motorBodyRef = useRef<THREE.Group | null>(null)
  const ring1Ref = useRef<THREE.Mesh | null>(null)
  const ring2Ref = useRef<THREE.Mesh | null>(null)
  const ring1MatRef = useRef<THREE.MeshBasicMaterial | null>(null)
  const ring2MatRef = useRef<THREE.MeshBasicMaterial | null>(null)

  useEffect(() => {
    ring1Ref.current?.layers.set(1)
    ring2Ref.current?.layers.set(1)
  }, [])

  useFrame(({ clock }) => {
    const { smartGrip: sg, reducedMotion } = useSimulatorStore.getState()
    const vib = sg.powerOn && sg.motorActive
    const t = clock.elapsedTime

    if (motorBodyRef.current) {
      if (vib && !reducedMotion) {
        // High-frequency haptic vibration micro-oscillation
        motorBodyRef.current.position.x = Math.sin(t * 78) * 0.045
        motorBodyRef.current.position.z = Math.cos(t * 92) * 0.045
      } else {
        motorBodyRef.current.position.set(0, 0, 0)
      }
    }

    if (ring1Ref.current && ring1MatRef.current) {
      if (vib) {
        const p1 = (t * 2.4) % 1
        const s1 = 0.72 + p1 * 0.95
        ring1Ref.current.scale.set(s1, s1, 1)
        ring1MatRef.current.opacity = (1 - p1) * 0.75
      } else {
        ring1MatRef.current.opacity = 0
      }
    }
    if (ring2Ref.current && ring2MatRef.current) {
      if (vib) {
        const p2 = (t * 2.4 + 0.5) % 1
        const s2 = 0.72 + p2 * 0.95
        ring2Ref.current.scale.set(s2, s2, 1)
        ring2MatRef.current.opacity = (1 - p2) * 0.75
      } else {
        ring2MatRef.current.opacity = 0
      }
    }
  })

  return (
    <group>
      <group ref={motorBodyRef}>
        {/* Adhesive Foam Backing Ring */}
        <mesh position={[0, 0.025, 0]} receiveShadow>
          <cylinderGeometry args={[0.49, 0.49, 0.045, 28]} />
          <meshStandardMaterial color="#2a313e" roughness={0.85} />
        </mesh>
        {/* Brushed Stainless-Steel Pancake Housing (10mm x 2.7mm proportional) */}
        <mesh position={[0, 0.13, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.48, 0.49, 0.17, 32]} />
          <primitive object={assets.silverMat} attach="material" />
        </mesh>
        {/* Top Chamfered Cap & Center Spindle Dimple */}
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.43, 0.47, 0.025, 32]} />
          <meshStandardMaterial color="#dde3eb" metalness={0.86} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.236, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.015, 16]} />
          <primitive object={assets.darkMetalMat} attach="material" />
        </mesh>
        {/* Side Wire Strain-Relief Grommet */}
        <mesh position={[0, 0.1, -0.46]}>
          <boxGeometry args={[0.32, 0.11, 0.14]} />
          <meshStandardMaterial color="#1f2530" roughness={0.7} />
        </mesh>
      </group>

      {/* Red (+) and Blue (−) Pigtail Leads */}
      <mesh position={[-0.15, 0.08, -0.54]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.18, 8]} />
        <meshStandardMaterial color="#dc4a38" roughness={0.45} />
      </mesh>
      <mesh position={[0.15, 0.08, -0.54]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.18, 8]} />
        <meshStandardMaterial color="#2d70c4" roughness={0.45} />
      </mesh>

      {/* Animated Concentric Haptic Vibration Waves (Layer 1) */}
      <mesh ref={ring1Ref} position={[0, 0.26, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.5, 0.56, 32]} />
        <meshBasicMaterial ref={ring1MatRef} color="#f86b1d" transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={ring2Ref} position={[0, 0.26, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.5, 0.56, 32]} />
        <meshBasicMaterial ref={ring2MatRef} color="#e8392e" transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

function TactileButtonModel({ assets }: { assets: SharedAssets }) {
  const plungerRef = useRef<THREE.Mesh | null>(null)

  useFrame(() => {
    const sg = useSimulatorStore.getState().smartGrip
    if (plungerRef.current) {
      const targetY = sg.calibButtonPressed ? 0.24 : 0.32
      plungerRef.current.position.y = THREE.MathUtils.lerp(plungerRef.current.position.y, targetY, 0.35)
    }
  })

  return (
    <group>
      {/* 6×6 mm Dark Thermoplastic Switch Body */}
      <mesh position={[0, 0.11, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.2, 0.48]} />
        <meshStandardMaterial color="#252c38" roughness={0.58} />
      </mesh>
      {/* Stamped Stainless Steel Top Faceplate */}
      <mesh position={[0, 0.22, 0]}>
        <boxGeometry args={[0.45, 0.03, 0.45]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
      {/* 4 Corner Retention Studs */}
      {[
        [-0.17, -0.17],
        [0.17, -0.17],
        [-0.17, 0.17],
        [0.17, 0.17],
      ].map(([x, z], idx) => (
        <mesh key={idx} position={[x, 0.245, z]}>
          <cylinderGeometry args={[0.035, 0.035, 0.03, 10]} />
          <meshStandardMaterial color="#1f2530" roughness={0.6} />
        </mesh>
      ))}
      {/* Pressable Round Plunger Cap (Warm Accent Orange for Instant Discoverability) */}
      <mesh ref={plungerRef} position={[0, 0.32, 0]} castShadow>
        <cylinderGeometry args={[0.145, 0.155, 0.16, 20]} />
        <meshStandardMaterial color="#f86b1d" roughness={0.4} metalness={0.05} />
      </mesh>
      {/* 4 Gull-Wing Metallic Leads */}
      {[
        [-0.28, -0.18],
        [0.28, -0.18],
        [-0.28, 0.18],
        [0.28, 0.18],
      ].map(([x, z], idx) => (
        <mesh key={idx} position={[x, 0.06, z]}>
          <boxGeometry args={[0.12, 0.04, 0.06]} />
          <primitive object={assets.silverMat} attach="material" />
        </mesh>
      ))}
    </group>
  )
}

function Battery18650Model({
  textures,
  assets,
}: {
  textures: SmartGripTextureBundle
  assets: SharedAssets
}) {
  return (
    <group>
      {/* Black Spring-Contact Battery Holder Cradle */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.86, 0.22, 0.86]} />
        <meshStandardMaterial color="#1f2530" roughness={0.68} />
      </mesh>
      <mesh position={[-1.38, 0.38, 0]} castShadow>
        <boxGeometry args={[0.1, 0.56, 0.82]} />
        <meshStandardMaterial color="#1f2530" roughness={0.68} />
      </mesh>
      <mesh position={[1.38, 0.38, 0]} castShadow>
        <boxGeometry args={[0.1, 0.56, 0.82]} />
        <meshStandardMaterial color="#1f2530" roughness={0.68} />
      </mesh>
      {/* Cylindrical 18650 Cell (Teal INR18650 Wrap) */}
      <mesh position={[0, 0.42, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.36, 0.36, 2.58, 30]} />
        <meshStandardMaterial map={textures.battery18650} roughness={0.38} metalness={0.14} />
      </mesh>
      {/* Positive Button Cap (+ End) + White Insulator Ring */}
      <mesh position={[1.29, 0.42, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.29, 0.29, 0.03, 24]} />
        <meshStandardMaterial color="#f5f3ee" roughness={0.5} />
      </mesh>
      <mesh position={[1.32, 0.42, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.16, 0.16, 0.08, 20]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
      {/* Negative Flat Nickel End (− End) */}
      <mesh position={[-1.31, 0.42, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.31, 0.31, 0.04, 24]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
    </group>
  )
}

function Tp4056ModuleModel({
  textures,
  assets,
}: {
  textures: SmartGripTextureBundle
  assets: SharedAssets
}) {
  const chrgMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const stdbyMatRef = useRef<THREE.MeshStandardMaterial | null>(null)

  useFrame(({ clock }) => {
    const sg = useSimulatorStore.getState().smartGrip
    const charging = sg.usbCharging
    const full = sg.batteryPercent >= 99
    if (chrgMatRef.current) {
      const blink = sg.chargePowerConflict ? (Math.sin(clock.elapsedTime * 12) > 0 ? 2.4 : 0.2) : 2.0
      chrgMatRef.current.emissiveIntensity = charging && !full ? blink : 0
    }
    if (stdbyMatRef.current) {
      stdbyMatRef.current.emissiveIntensity = charging && full ? 2.0 : 0
    }
  })

  return (
    <group>
      {/* Blue TP4056 Protection PCB */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.54, 0.08, 0.96]} />
        <meshStandardMaterial color="#1d4f8c" roughness={0.52} />
      </mesh>
      <mesh position={[0, 0.082, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.52, 0.94]} />
        <meshStandardMaterial map={textures.tp4056Top} roughness={0.5} />
      </mesh>
      {/* USB-C Port Shell on Left Edge */}
      <mesh position={[-0.64, 0.17, 0]} castShadow>
        <boxGeometry args={[0.38, 0.18, 0.46]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
      {/* 3 Authentic ICs: TP4056 (SOIC-8), DW01A (SOT-23-6), FS8205A (TSSOP-8) */}
      <mesh position={[-0.08, 0.12, -0.04]} castShadow>
        <boxGeometry args={[0.3, 0.08, 0.26]} />
        <primitive object={assets.icEpoxyMat} attach="material" />
      </mesh>
      <mesh position={[0.28, 0.115, -0.18]}>
        <boxGeometry args={[0.16, 0.07, 0.14]} />
        <primitive object={assets.icEpoxyMat} attach="material" />
      </mesh>
      <mesh position={[0.28, 0.115, 0.18]}>
        <boxGeometry args={[0.22, 0.07, 0.18]} />
        <primitive object={assets.icEpoxyMat} attach="material" />
      </mesh>
      {/* CHRG (Red) & STDBY (Blue) SMD LEDs */}
      <mesh position={[-0.36, 0.105, -0.22]}>
        <boxGeometry args={[0.09, 0.045, 0.06]} />
        <meshStandardMaterial ref={chrgMatRef} color="#ef4444" emissive="#ef4444" emissiveIntensity={0} />
      </mesh>
      <mesh position={[-0.36, 0.105, 0.22]}>
        <boxGeometry args={[0.09, 0.045, 0.06]} />
        <meshStandardMaterial ref={stdbyMatRef} color="#3b82f6" emissive="#3b82f6" emissiveIntensity={0} />
      </mesh>
    </group>
  )
}

function BuckBoost3v3Model({
  textures,
  assets,
}: {
  textures: SmartGripTextureBundle
  assets: SharedAssets
}) {
  const pwrGoodRef = useRef<THREE.MeshStandardMaterial | null>(null)

  useFrame(() => {
    const sg = useSimulatorStore.getState().smartGrip
    if (pwrGoodRef.current) {
      pwrGoodRef.current.emissiveIntensity = sg.powerOn ? 2.0 : 0
    }
  })

  return (
    <group>
      {/* Green/Teal DC-DC Converter PCB */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.3, 0.08, 0.82]} />
        <meshStandardMaterial color="#1b6b58" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.082, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.28, 0.8]} />
        <meshStandardMaterial map={textures.buckBoostTop} roughness={0.48} />
      </mesh>
      {/* Shielded Power Inductor (4R7) */}
      <mesh position={[-0.1, 0.19, 0]} castShadow>
        <boxGeometry args={[0.36, 0.22, 0.36]} />
        <meshStandardMaterial color="#38404d" metalness={0.35} roughness={0.5} />
      </mesh>
      {/* Buck-Boost Controller IC + Ceramic Output Caps */}
      <mesh position={[0.24, 0.115, 0]} castShadow>
        <boxGeometry args={[0.2, 0.07, 0.22]} />
        <primitive object={assets.icEpoxyMat} attach="material" />
      </mesh>
      <mesh position={[0.24, 0.115, -0.22]}>
        <boxGeometry args={[0.12, 0.07, 0.07]} />
        <meshStandardMaterial color="#c4945e" roughness={0.45} />
      </mesh>
      <mesh position={[0.24, 0.115, 0.22]}>
        <boxGeometry args={[0.12, 0.07, 0.07]} />
        <meshStandardMaterial color="#c4945e" roughness={0.45} />
      </mesh>
      {/* 3.3V Regulated Power-Good Green LED */}
      <mesh position={[0.42, 0.105, 0]}>
        <boxGeometry args={[0.08, 0.045, 0.06]} />
        <meshStandardMaterial ref={pwrGoodRef} color="#22c55e" emissive="#22c55e" emissiveIntensity={1.6} />
      </mesh>
    </group>
  )
}

function SlideSwitchModel({ assets }: { assets: SharedAssets }) {
  const knobRef = useRef<THREE.Mesh | null>(null)

  useFrame(() => {
    const sg = useSimulatorStore.getState().smartGrip
    if (knobRef.current) {
      const targetX = sg.powerOn ? 0.12 : -0.12
      knobRef.current.position.x = THREE.MathUtils.lerp(knobRef.current.position.x, targetX, 0.28)
    }
  })

  return (
    <group>
      {/* Stamped Metal SPDT Switch Frame */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.68, 0.22, 0.32]} />
        <primitive object={assets.silverMat} attach="material" />
      </mesh>
      {/* Dark Recessed Slide Slot */}
      <mesh position={[0, 0.235, 0]}>
        <boxGeometry args={[0.46, 0.02, 0.16]} />
        <meshStandardMaterial color="#181d26" roughness={0.75} />
      </mesh>
      {/* Sliding Ridged Actuator Lever (physically moves OFF <-> ON) */}
      <mesh ref={knobRef} position={[0.12, 0.33, 0]} castShadow>
        <boxGeometry args={[0.18, 0.2, 0.15]} />
        <meshStandardMaterial color="#232a36" roughness={0.5} />
      </mesh>
      {/* 3 Silver Underside Terminals (OFF, COM, ON) */}
      {[-0.24, 0, 0.24].map((x, i) => (
        <mesh key={i} position={[x, 0.04, 0.16]}>
          <boxGeometry args={[0.055, 0.1, 0.08]} />
          <primitive object={assets.silverMat} attach="material" />
        </mesh>
      ))}
    </group>
  )
}

function EnclosureShellModel({
  isFront,
  assets,
}: {
  isFront: boolean
  assets: SharedAssets
}) {
  const diffuserRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const matRef = useRef<THREE.MeshStandardMaterial | null>(null)

  useFrame(() => {
    const state = useSimulatorStore.getState()
    const sg = state.smartGrip
    const pose = SMARTGRIP_PARTS.find((p) => p.id === (isFront ? 'enclosure-front' : 'enclosure-back'))?.poses[
      state.smartGripView
    ]
    if (matRef.current && pose?.opacity !== undefined) {
      matRef.current.opacity = THREE.MathUtils.lerp(matRef.current.opacity, pose.opacity, 0.14)
      matRef.current.depthWrite = matRef.current.opacity > 0.7
    }
    if (diffuserRef.current) {
      const lit = sg.powerOn && sg.zone !== 'off'
      diffuserRef.current.color.set(lit ? sg.rgbHex : '#e6dfd3')
      diffuserRef.current.emissive.set(lit ? sg.rgbHex : '#000000')
      diffuserRef.current.emissiveIntensity = lit ? 1.25 : 0
    }
  })

  return (
    <group>
      <mesh
        geometry={isFront ? assets.enclosureFrontGeo : assets.enclosureBackGeo}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          ref={matRef}
          color={isFront ? '#efe7da' : '#2d3b52'}
          roughness={isFront ? 0.66 : 0.62}
          metalness={0.04}
          transparent
          opacity={isFront ? 0.94 : 0.96}
        />
      </mesh>
      {isFront && (
        <>
          {/* Top Translucent RGB Diffuser Window Lens */}
          <mesh position={[0, 1.56, 0.16]} castShadow>
            <capsuleGeometry args={[0.16, 0.42, 8, 16]} />
            <meshStandardMaterial
              ref={diffuserRef}
              color="#e6dfd3"
              roughness={0.22}
              transparent
              opacity={0.9}
            />
          </mesh>
          {/* Decorative Ergonomic Seam Accent Bezel */}
          <mesh position={[0, -1.42, 0.34]}>
            <boxGeometry args={[0.92, 0.08, 0.28]} />
            <meshStandardMaterial color="#f86b1d" roughness={0.45} />
          </mesh>
        </>
      )}
      {!isFront && (
        /* Bottom USB-C Charge Port Recess Trim */
        <mesh position={[0.35, -1.46, -0.34]}>
          <boxGeometry args={[0.48, 0.12, 0.24]} />
          <meshStandardMaterial color="#151b26" roughness={0.65} />
        </mesh>
      )}
    </group>
  )
}

function EvaGripPadModel({
  fingerIndex,
  assets,
}: {
  fingerIndex: 0 | 1 | 2
  assets: SharedAssets
}) {
  const padRef = useRef<THREE.Group | null>(null)
  const matRef = useRef<THREE.MeshStandardMaterial | null>(null)

  useFrame(() => {
    const sg = useSimulatorStore.getState().smartGrip
    const rawPct = sg.rawFingerPressure[fingerIndex] / 100
    if (padRef.current) {
      // Physically compress EVA foam inward along Z as finger squeezes
      const targetZ = -rawPct * 0.14
      const targetScaleZ = 1 - rawPct * 0.32
      padRef.current.position.z = THREE.MathUtils.lerp(padRef.current.position.z, targetZ, 0.28)
      padRef.current.scale.z = THREE.MathUtils.lerp(padRef.current.scale.z, targetScaleZ, 0.28)
    }
    if (matRef.current) {
      const activeHex = sg.powerOn
        ? rawPct >= 0.8
          ? '#d64536'
          : rawPct >= 0.35
            ? '#27a689'
            : rawPct > 0.04
              ? '#f86b1d'
              : '#36465c'
        : '#36465c'
      matRef.current.color.lerp(new THREE.Color(activeHex), 0.2)
    }
  })

  return (
    <group ref={padRef}>
      <mesh geometry={assets.evaPadGeo} castShadow receiveShadow>
        <meshStandardMaterial ref={matRef} color="#36465c" roughness={0.86} metalness={0.02} />
      </mesh>
      {/* Tactile Grip Ridges */}
      {[-0.14, 0, 0.14].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0.13]}>
          <boxGeometry args={[0.92, 0.036, 0.035]} />
          <meshStandardMaterial color="#253142" roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

/* ============================================================================
 * Animated Part Wrapper (Smooth View Morphing + Click/Hold Interaction)
 * ============================================================================ */

const _targetPos = new THREE.Vector3()
const _targetEuler = new THREE.Euler()
const _targetQuat = new THREE.Quaternion()
const _targetScale = new THREE.Vector3()

function AnimatedSmartGripPart({
  part,
  viewMode,
  textures,
  assets,
  partRefs,
  selected,
  hovered,
}: {
  part: SmartGripPartMeta
  viewMode: SmartGripViewMode
  textures: SmartGripTextureBundle
  assets: SharedAssets
  partRefs: MutableRefObject<Map<SmartGripPartId, THREE.Group>>
  selected: boolean
  hovered: boolean
}) {
  const groupRef = useRef<THREE.Group | null>(null)
  const initializedRef = useRef(false)
  const pressingFingerRef = useRef(false)
  const pressingCalibRef = useRef(false)

  useEffect(() => {
    const g = groupRef.current
    const map = partRefs.current
    if (!g) return
    map.set(part.id, g)
    return () => {
      map.delete(part.id)
    }
  }, [part.id, partRefs])

  // Global release safety if pointer leaves canvas while squeezing a 3D pad or holding calibration button
  useEffect(() => {
    const onUp = () => {
      if (pressingFingerRef.current && part.fingerIndex !== undefined) {
        pressingFingerRef.current = false
        useSimulatorStore.getState().setSmartGripFingerPressure(part.fingerIndex, 0)
      }
      if (pressingCalibRef.current) {
        pressingCalibRef.current = false
        useSimulatorStore.getState().setSmartGripCalibPressed(false)
      }
    }
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [part.fingerIndex])

  useFrame((_, rawDelta) => {
    const g = groupRef.current
    if (!g) return
    const pose = part.poses[viewMode]
    const visible = pose.visible !== false
    const reduced = useSimulatorStore.getState().reducedMotion
    const dt = Math.min(rawDelta, 0.05)
    const t = reduced ? 1 : 1 - Math.exp(-9.5 * dt)

    const hoverLift = hovered && viewMode !== 'assembled' ? 0.08 : 0
    _targetPos.set(pose.pos[0], pose.pos[1] + hoverLift, pose.pos[2])
    _targetEuler.set(pose.rot[0], pose.rot[1], pose.rot[2], 'XYZ')
    _targetQuat.setFromEuler(_targetEuler)
    const sc = pose.scale ?? 1
    _targetScale.set(sc, sc, sc)

    if (!initializedRef.current) {
      g.position.copy(_targetPos)
      g.quaternion.copy(_targetQuat)
      g.scale.copy(_targetScale)
      g.visible = visible
      initializedRef.current = true
      return
    }

    if (!visible) {
      g.visible = false
      g.position.copy(_targetPos)
      g.scale.copy(_targetScale)
      return
    }
    g.visible = true
    g.position.lerp(_targetPos, t)
    g.quaternion.slerp(_targetQuat, t)
    g.scale.lerp(_targetScale, t)
  })

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const st = useSimulatorStore.getState()
    st.setSmartGripSelectedPart(part.id)

    if ((part.kind === 'eva-pad' || part.kind === 'fsr') && part.fingerIndex !== undefined) {
      pressingFingerRef.current = true
      st.setSmartGripFingerPressure(part.fingerIndex, 86)
    } else if (part.kind === 'tactile-button') {
      pressingCalibRef.current = true
      st.setSmartGripCalibPressed(true)
      st.triggerSmartGripCalibration()
    } else if (part.kind === 'slide-switch') {
      st.setSmartGripPower(!st.smartGrip.powerOn)
    }
  }

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (pressingFingerRef.current && part.fingerIndex !== undefined) {
      e.stopPropagation()
      pressingFingerRef.current = false
      useSimulatorStore.getState().setSmartGripFingerPressure(part.fingerIndex, 0)
    }
    if (pressingCalibRef.current) {
      e.stopPropagation()
      pressingCalibRef.current = false
      useSimulatorStore.getState().setSmartGripCalibPressed(false)
    }
  }

  return (
    <group
      ref={groupRef}
      name={part.id}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerOver={(e) => {
        e.stopPropagation()
        useSimulatorStore.getState().setSmartGripHoveredPart(part.id)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        const st = useSimulatorStore.getState()
        if (st.smartGripHoveredPart === part.id) st.setSmartGripHoveredPart(null)
        document.body.style.cursor = 'auto'
      }}
    >
      {part.kind === 'esp32-c3' && <Esp32C3SuperMiniModel textures={textures} assets={assets} />}
      {part.kind === 'fsr' && (
        <FsrSensorModel fingerIndex={part.fingerIndex ?? 0} textures={textures} assets={assets} />
      )}
      {part.kind === 'resistor' && (
        <ResistorModel
          bands={part.resistorBands ?? ['#d63a2f', '#d63a2f', '#7a421d', '#d4a84f']}
          assets={assets}
        />
      )}
      {part.kind === 'rgb-led' && <RgbLedModel textures={textures} assets={assets} />}
      {part.kind === 'mosfet' && <Ao3400MosfetModel textures={textures} assets={assets} />}
      {part.kind === 'diode' && <Schottky1n5819Model textures={textures} assets={assets} />}
      {part.kind === 'coin-motor' && <CoinVibrationMotorModel assets={assets} />}
      {part.kind === 'tactile-button' && <TactileButtonModel assets={assets} />}
      {part.kind === 'battery-18650' && <Battery18650Model textures={textures} assets={assets} />}
      {part.kind === 'tp4056' && <Tp4056ModuleModel textures={textures} assets={assets} />}
      {part.kind === 'buck-boost' && <BuckBoost3v3Model textures={textures} assets={assets} />}
      {part.kind === 'slide-switch' && <SlideSwitchModel assets={assets} />}
      {part.kind === 'enclosure-front' && <EnclosureShellModel isFront assets={assets} />}
      {part.kind === 'enclosure-back' && <EnclosureShellModel isFront={false} assets={assets} />}
      {part.kind === 'eva-pad' && <EvaGripPadModel fingerIndex={part.fingerIndex ?? 0} assets={assets} />}

      {/* Crisp Orange Selection Highlight Ring (Layer 1 — never distorts Ink Outline) */}
      {selected && part.kind !== 'enclosure-front' && part.kind !== 'enclosure-back' && (
        <SelectionRing />
      )}
    </group>
  )
}

function SelectionRing() {
  const ref = useRef<THREE.Mesh | null>(null)
  useEffect(() => {
    ref.current?.layers.set(1)
  }, [])
  return (
    <mesh ref={ref} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.64, 0.72, 28]} />
      <meshBasicMaterial color="#f86b1d" side={THREE.DoubleSide} transparent opacity={0.9} depthWrite={false} />
    </mesh>
  )
}

export function SmartGripHardwareAssembly({
  viewMode,
  textures,
  partRefs,
}: {
  viewMode: SmartGripViewMode
  textures: SmartGripTextureBundle
  partRefs: MutableRefObject<Map<SmartGripPartId, THREE.Group>>
}) {
  const selectedPart = useSimulatorStore((s) => s.smartGripSelectedPart)
  const hoveredPart = useSimulatorStore((s) => s.smartGripHoveredPart)

  const assets = useMemo(() => createSharedAssets(), [])
  useEffect(() => () => assets.dispose(), [assets])

  return (
    <group name="smartgrip-hardware">
      {SMARTGRIP_PARTS.map((part) => (
        <AnimatedSmartGripPart
          key={part.id}
          part={part}
          viewMode={viewMode}
          textures={textures}
          assets={assets}
          partRefs={partRefs}
          selected={selectedPart === part.id}
          hovered={hoveredPart === part.id}
        />
      ))}
    </group>
  )
}

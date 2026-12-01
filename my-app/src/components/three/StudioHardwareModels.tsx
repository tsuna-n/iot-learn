/**
 * StudioHardwareModels — Iconic Procedural 3D IoT Hardware Models
 * Crafted in the exact architectural-illustration / Dieter-Rams studio design language
 * of https://learn-esp32.vercel.app/:
 * - Matte warm-studio PBR materials (#2c3140 slate-navy PCBs, #e1e0db brushed aluminum,
 *   #dcbf74 satin gold headers, #f5efe3 warm-ivory breadboards, #33509a/#3f67c4 cobalt modules)
 * - Crisp high-DPI CanvasTexture silkscreen legends ("Barlow Semi Condensed")
 * - Clean faceted/chamfered silhouettes designed for Two-Pass Depth+Normal Sobel Ink Outlines
 * - Exact pin alignment matching componentRegistry.ts & esp32Pinout.ts
 */

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ESP32_VARIANTS, type Esp32PinSpec } from '../../engine/esp32Pinout.ts'
import type { SimulationSnapshot } from '../../engine/simulationEngine.ts'
import type { SandboxComponentLiveState } from '../../engine/sandboxRuntime.ts'
import type { ComponentInstance } from '../../engine/types.ts'
import { useSimulatorStore } from '../../store/useSimulatorStore.ts'
import { useSandboxStore } from '../../store/useSandboxStore.ts'

export interface StudioModelProps {
  instance: ComponentInstance
  snapshot: SimulationSnapshot
  selected: boolean
  hovered: boolean
  sandboxLive?: SandboxComponentLiveState
}

/* ── Shared Canvas Texture & Layer-1 Glow Helpers ───────────────────────── */

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  supersample = 2,
): THREE.CanvasTexture {
  const scale = w * supersample > 2048 || h * supersample > 2048 ? 1.5 : supersample
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  draw(ctx, w, h)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 16
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.needsUpdate = true
  return tex
}

let sharedGlowTex: THREE.CanvasTexture | null = null
function getGlowTex(): THREE.CanvasTexture {
  if (!sharedGlowTex) {
    sharedGlowTex = makeCanvasTex(128, 128, (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 63)
      g.addColorStop(0, 'rgba(255,255,255,1)')
      g.addColorStop(0.32, 'rgba(255,255,255,0.48)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 128, 128)
    })
  }
  return sharedGlowTex
}

function StudioGlow({
  position,
  color,
  scale,
  opacity,
}: {
  position: [number, number, number]
  color: string
  scale: number
  opacity: number
}) {
  const ref = useRef<THREE.Sprite | null>(null)
  const tex = useMemo(() => getGlowTex(), [])
  useEffect(() => {
    ref.current?.layers.set(1)
  }, [])
  if (opacity <= 0.01) return null
  return (
    <sprite ref={ref} position={position} scale={[scale, scale, 1]}>
      <spriteMaterial map={tex} color={color} transparent opacity={opacity} depthWrite={false} />
    </sprite>
  )
}

function SelectionRing({ radius = 0.85, visible }: { radius?: number; visible: boolean }) {
  const ref = useRef<THREE.Mesh | null>(null)
  useEffect(() => {
    ref.current?.layers.set(1)
  }, [visible])
  if (!visible) return null
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
      <ringGeometry args={[radius, radius + 0.09, 40]} />
      <meshBasicMaterial color="#f86b1d" transparent opacity={0.78} side={THREE.DoubleSide} />
    </mesh>
  )
}

/* ── 1. ESP32-WROOM-32 / ESP32-C3 DevKit (Exact learn-esp32.vercel.app Design + Crisp Pinout) ── */

function shortPinLabel(pin: Esp32PinSpec, variantId: string): string {
  if (pin.id === 'GND_L' || pin.id === 'GND') return 'GND'
  if (pin.id === 'VIN') return variantId === 'esp32-c3' ? '5V' : 'VIN'
  if (pin.id === '3V3') return '3V3'
  if (pin.id === 'EN') return 'EN'
  if (pin.label.startsWith('TX')) return 'TX'
  if (pin.label.startsWith('RX')) return 'RX'
  if (pin.gpio !== undefined) return String(pin.gpio)
  return pin.id
}

function pinBadgeColors(pin: Esp32PinSpec): { bg: string; border: string; fg: string } {
  if (pin.capabilities.includes('power')) {
    return { bg: '#d93829', border: '#7f1d1d', fg: '#ffffff' }
  }
  if (pin.capabilities.includes('ground')) {
    return { bg: '#1e293b', border: '#0f172a', fg: '#ffffff' }
  }
  if (pin.id === 'EN' || pin.label.startsWith('TX') || pin.label.startsWith('RX')) {
    return { bg: '#4338ca', border: '#1e1b4b', fg: '#ffffff' }
  }
  return { bg: '#fffdf8', border: '#192030', fg: '#0f172a' }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function makePinStripTex(
  pins: Esp32PinSpec[],
  side: 'left' | 'right',
  variantId: string,
): THREE.CanvasTexture {
  // Plane width = 5.52 (matching PCB X: -2.76..+2.76), depth = 1.12 along Z
  // 1024x210 provides >3.5x supersampling at default zoom with 4x lighter GPU memory
  const tex = makeCanvasTex(1024, 210, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    // Right strip sits at z ∈ [-2.48, -1.36]: PCB edge is at canvas bottom (y = h)
    // Left strip sits at z ∈ [+1.36, +2.48]: PCB edge is at canvas top (y = 0)
    const pcbEdgeY = side === 'right' ? h - 3 : 3
    const innerRowY = side === 'right' ? h - 59 : 59
    const outerRowY = side === 'right' ? 52 : h - 52
    const pillW = 86
    const pillH = 66

    // Draw outer-row stems first so inner pills cleanly sit above stems without clutter
    for (const pin of pins) {
      const worldX = -1.95 + pin.row * 0.278
      const px = ((worldX + 2.76) / 5.52) * w
      const isOuter = pin.row % 2 === 1
      const targetY = isOuter ? outerRowY : innerRowY
      const colors = pinBadgeColors(pin)

      ctx.strokeStyle = isOuter ? 'rgba(25, 32, 48, 0.58)' : 'rgba(25, 32, 48, 0.82)'
      ctx.lineWidth = 3.2
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(px, pcbEdgeY)
      ctx.lineTo(px, targetY)
      ctx.stroke()

      // Small pin anchor dot right at PCB header edge
      ctx.fillStyle = colors.bg === '#fffdf8' ? '#192030' : colors.bg
      ctx.beginPath()
      ctx.arc(px, pcbEdgeY, 5, 0, Math.PI * 2)
      ctx.fill()
    }

    // Draw crisp staggered color-coded pills
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const pin of pins) {
      const worldX = -1.95 + pin.row * 0.278
      const px = ((worldX + 2.76) / 5.52) * w
      const cy = pin.row % 2 === 1 ? outerRowY : innerRowY
      const text = shortPinLabel(pin, variantId)
      const colors = pinBadgeColors(pin)
      const rx = px - pillW / 2
      const ry = cy - pillH / 2

      // Soft lift shadow
      ctx.fillStyle = 'rgba(20, 26, 44, 0.16)'
      drawRoundedRect(ctx, rx + 2, ry + 3.5, pillW, pillH, 14)
      ctx.fill()

      // Pill body + crisp outline
      ctx.fillStyle = colors.bg
      drawRoundedRect(ctx, rx, ry, pillW, pillH, 14)
      ctx.fill()
      ctx.strokeStyle = colors.border
      ctx.lineWidth = 3.8
      ctx.stroke()

      // Bold high-contrast pin number
      const fontSize = text.length >= 3 ? 34 : 43
      ctx.fillStyle = colors.fg
      ctx.font = `800 ${fontSize}px "IBM Plex Mono", "Barlow Semi Condensed", sans-serif`
      ctx.fillText(text, px, cy + 1)
    }
  })
  tex.anisotropy = 16
  return tex
}

export function StudioEsp32Model({ snapshot, selected, hovered }: StudioModelProps) {
  const boardVariant = useSimulatorStore((s) => s.boardVariant)
  const sandboxMode = useSandboxStore((s) => s.sandboxMode)
  const variant = ESP32_VARIANTS[boardVariant]
  const pwrOn = true
  const io2On = Boolean(snapshot.running && snapshot.onboardLed)
  const rightStripRef = useRef<THREE.Mesh | null>(null)
  const leftStripRef = useRef<THREE.Mesh | null>(null)

  const leftPins = useMemo(
    () => variant.pins.filter((p) => p.side === 'left').sort((a, b) => a.row - b.row),
    [variant],
  )
  const rightPins = useMemo(
    () => variant.pins.filter((p) => p.side === 'right').sort((a, b) => a.row - b.row),
    [variant],
  )

  useEffect(() => {
    rightStripRef.current?.layers.set(1)
    leftStripRef.current?.layers.set(1)
  }, [boardVariant, sandboxMode])

  const pcbTex = useMemo(() => {
    const tex = makeCanvasTex(1024, 512, (ctx, w, h) => {
      ctx.fillStyle = '#2a303f'
      ctx.fillRect(0, 0, w, h)

      // Subtle PCB routing sheen lines
      ctx.strokeStyle = 'rgba(255,255,255,0.04)'
      ctx.lineWidth = 2
      for (let i = 0; i < 18; i++) {
        ctx.beginPath()
        ctx.moveTo(220, 48 + i * 24)
        ctx.lineTo(860, 48 + i * 24)
        ctx.stroke()
      }

      // Mounting corner copper rings
      for (const [cx, cy] of [
        [42, 42],
        [42, h - 42],
        [w - 42, 42],
        [w - 42, h - 42],
      ]) {
        ctx.fillStyle = '#dcbf74'
        ctx.beginPath()
        ctx.arc(cx, cy, 22, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#151822'
        ctx.beginPath()
        ctx.arc(cx, cy, 12, 0, Math.PI * 2)
        ctx.fill()
      }

      // High-contrast pin pads & silkscreen labels synced 1:1 with ESP32_VARIANTS[boardVariant]
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (const pin of variant.pins) {
        const worldX = -1.95 + pin.row * 0.278
        const px = ((worldX + 2.76) / 5.52) * w
        const isRight = pin.side === 'right'
        const padY = isRight ? 46 : h - 46
        const labelY = isRight ? 87 : h - 87
        const text = shortPinLabel(pin, variant.id)

        ctx.fillStyle = '#d4b26e'
        ctx.beginPath()
        ctx.arc(px, padY, 13, 0, Math.PI * 2)
        ctx.fill()

        const pillW = text.length >= 3 ? 46 : 38
        const pillH = 26
        const isPower = pin.capabilities.includes('power')
        const isGnd = pin.capabilities.includes('ground')
        ctx.fillStyle = isPower ? '#c9382b' : isGnd ? '#111827' : 'rgba(15, 23, 42, 0.86)'
        drawRoundedRect(ctx, px - pillW / 2, labelY - pillH / 2, pillW, pillH, 6)
        ctx.fill()
        ctx.strokeStyle = isPower ? '#fca5a5' : isGnd ? '#94a3b8' : 'rgba(255,255,255,0.45)'
        ctx.lineWidth = 1.5
        ctx.stroke()

        ctx.fillStyle = '#ffffff'
        ctx.font = `800 ${text.length >= 3 ? 16 : 19}px "IBM Plex Mono", "Barlow Semi Condensed", sans-serif`
        ctx.fillText(text, px, labelY + 0.5)
      }

      // Silkscreen component labels (EN, BOOT, PWR, IO2, DEVKIT V1)
      ctx.fillStyle = 'rgba(241,238,230,0.9)'
      ctx.font = '700 24px "Barlow Semi Condensed", sans-serif'
      ctx.fillText('EN', 872, 132)
      ctx.fillText('BOOT', 872, h - 132)
      ctx.font = '700 18px "Barlow Semi Condensed", sans-serif'
      ctx.fillText('PWR', 756, 152)
      ctx.fillText('IO2', 756, h - 152)
      ctx.fillStyle = 'rgba(241,238,230,0.62)'
      ctx.font = '600 19px "Barlow Semi Condensed", sans-serif'
      ctx.fillText(variant.name.toUpperCase(), 660, h / 2)
    })
    tex.anisotropy = 8
    return tex
  }, [variant])

  const rightStripTex = useMemo(
    () => makePinStripTex(rightPins, 'right', variant.id),
    [rightPins, variant.id],
  )
  const leftStripTex = useMemo(
    () => makePinStripTex(leftPins, 'left', variant.id),
    [leftPins, variant.id],
  )

  useEffect(() => {
    return () => {
      pcbTex.dispose()
      rightStripTex.dispose()
      leftStripTex.dispose()
    }
  }, [pcbTex, rightStripTex, leftStripTex])

  const shieldTex = useMemo(
    () =>
      makeCanvasTex(512, 460, (ctx, w, h) => {
        // Warm brushed aluminum finish (#e1e0db) matching learn-esp32.vercel.app Vd()
        ctx.fillStyle = '#e1e0db'
        ctx.fillRect(0, 0, w, h)
        for (let i = 0; i < 64; i++) {
          ctx.fillStyle = `rgba(255,255,255,${0.04 + (i % 5) * 0.014})`
          ctx.fillRect(0, (i * h) / 64, w, 2)
        }
        ctx.strokeStyle = '#6f727a'
        ctx.fillStyle = '#6f727a'
        ctx.lineCap = 'round'
        ctx.lineWidth = 14

        // Iconic Wi-Fi waves
        for (const r of [34, 62, 90]) {
          ctx.beginPath()
          ctx.arc(136, 178, r, -Math.PI * 0.78, -Math.PI * 0.22)
          ctx.stroke()
        }
        ctx.beginPath()
        ctx.arc(136, 178, 13, 0, Math.PI * 2)
        ctx.fill()

        ctx.font = '700 84px "Barlow Semi Condensed", sans-serif'
        ctx.textBaseline = 'middle'
        ctx.fillText('ESP32', 222, 132)
        ctx.font = '600 40px "Barlow Semi Condensed", sans-serif'
        ctx.fillText('WROOM-32', 225, 198)
        ctx.font = '500 27px "Barlow Semi Condensed", sans-serif'
        ctx.fillText('Wi-Fi · BT · BLE', 54, 286)
        ctx.fillText('FCC ID: 2AC7Z-ESPWROOM32', 54, 330)
        ctx.strokeRect(54, 368, 60, 44)
        ctx.font = '700 28px "Barlow Semi Condensed", sans-serif'
        ctx.fillText('CE', 66, 392)
      }),
    [],
  )

  const antennaTex = useMemo(
    () =>
      makeCanvasTex(256, 512, (ctx, w, h) => {
        ctx.fillStyle = '#2c3140'
        ctx.fillRect(0, 0, w, h)
        // Gold PCB meander Wi-Fi antenna trace matching learn-esp32.vercel.app Hd()
        ctx.strokeStyle = '#d4b26e'
        ctx.lineWidth = 16
        ctx.lineJoin = 'round'
        ctx.beginPath()
        ctx.moveTo(220, 62)
        ctx.lineTo(44, 62)
        let y = 62
        let left = true
        while (y < h - 84) {
          y += 58
          ctx.lineTo(left ? 44 : 184, y)
          left = !left
          ctx.lineTo(left ? 44 : 184, y)
        }
        ctx.stroke()
        // Castellated module edge pads
        ctx.fillStyle = '#d4b26e'
        for (let i = 0; i < 10; i++) {
          ctx.fillRect(230, 32 + i * 44, 26, 20)
        }
      }),
    [],
  )

  // All 30 pin header X coordinates from esp32Pinout.ts
  const pinXs = useMemo(() => {
    const xs: number[] = []
    for (let r = 0; r < 15; r++) xs.push(-1.95 + r * 0.278)
    return xs
  }, [])

  const usbShape = useMemo(() => {
    const w = 0.92
    const h = 0.34
    const r = h / 2
    const s = new THREE.Shape()
    s.moveTo(-w / 2 + r, -r)
    s.lineTo(w / 2 - r, -r)
    s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false)
    s.lineTo(-w / 2 + r, r)
    s.absarc(-w / 2 + r, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false)
    return s
  }, [])

  return (
    <group>
      {/* Main DevKit Matte Navy PCB */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.52, 0.16, 2.72]} />
        <meshStandardMaterial attach="material-0" color="#252936" roughness={0.68} />
        <meshStandardMaterial attach="material-1" color="#252936" roughness={0.68} />
        <meshStandardMaterial attach="material-2" map={pcbTex} roughness={0.58} metalness={0.04} />
        <meshStandardMaterial attach="material-3" color="#222633" roughness={0.72} />
        <meshStandardMaterial attach="material-4" color="#252936" roughness={0.68} />
        <meshStandardMaterial attach="material-5" color="#252936" roughness={0.68} />
      </mesh>

      {/* ESP-WROOM-32 Module Sub-PCB + Gold Meander Antenna Overhang */}
      <mesh position={[-1.78, 0.26, 0]} castShadow>
        <boxGeometry args={[2.16, 0.08, 1.78]} />
        <meshStandardMaterial attach="material-0" color="#2c3140" roughness={0.6} />
        <meshStandardMaterial attach="material-1" color="#2c3140" roughness={0.6} />
        <meshStandardMaterial attach="material-2" map={antennaTex} roughness={0.55} />
        <meshStandardMaterial attach="material-3" color="#2c3140" roughness={0.6} />
        <meshStandardMaterial attach="material-4" color="#2c3140" roughness={0.6} />
        <meshStandardMaterial attach="material-5" color="#2c3140" roughness={0.6} />
      </mesh>

      {/* Brushed Aluminum RF Shield Can */}
      <mesh position={[-1.44, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.42, 0.26, 1.58]} />
        <meshStandardMaterial attach="material-0" color="#cfcec8" roughness={0.38} metalness={0.5} />
        <meshStandardMaterial attach="material-1" color="#cfcec8" roughness={0.38} metalness={0.5} />
        <meshStandardMaterial attach="material-2" map={shieldTex} roughness={0.32} metalness={0.48} />
        <meshStandardMaterial attach="material-3" color="#cfcec8" roughness={0.38} metalness={0.5} />
        <meshStandardMaterial attach="material-4" color="#cfcec8" roughness={0.38} metalness={0.5} />
        <meshStandardMaterial attach="material-5" color="#cfcec8" roughness={0.38} metalness={0.5} />
      </mesh>

      {/* USB-C Metallic Receptacle (Extruded Stadium Profile) */}
      <group position={[2.56, 0.39, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0, -0.34]} castShadow>
          <extrudeGeometry args={[usbShape, { depth: 0.68, bevelEnabled: false, curveSegments: 16 }]} />
          <meshStandardMaterial color="#e9e6df" roughness={0.34} metalness={0.52} />
        </mesh>
        {/* Dark USB-C cavity & center tongue */}
        <mesh position={[0, 0, 0.346]}>
          <boxGeometry args={[0.76, 0.22, 0.02]} />
          <meshStandardMaterial color="#0d0f15" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.35]}>
          <boxGeometry args={[0.62, 0.05, 0.05]} />
          <meshStandardMaterial color="#2b2e38" roughness={0.5} />
        </mesh>
      </group>

      {/* Tactile EN & BOOT Switches */}
      {[-0.64, 0.64].map((zPos, i) => (
        <group key={i} position={[2.06, 0.24, zPos]}>
          <mesh position={[0, 0.07, 0]} castShadow>
            <boxGeometry args={[0.38, 0.14, 0.3]} />
            <meshStandardMaterial color="#e8e5de" roughness={0.48} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.095, 0.095, 0.07, 16]} />
            <meshStandardMaterial color="#25272f" roughness={0.48} />
          </mesh>
        </group>
      ))}

      {/* AMS1117 3.3V Regulator (SOT-223) + CP2102 USB-Serial QFN Chip */}
      <group position={[0.42, 0.24, -0.34]}>
        <mesh position={[0, 0.075, 0]} castShadow>
          <boxGeometry args={[0.58, 0.15, 0.34]} />
          <meshStandardMaterial color="#2a2d38" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.04, -0.22]}>
          <boxGeometry args={[0.32, 0.06, 0.14]} />
          <meshStandardMaterial color="#e2e0da" roughness={0.34} metalness={0.55} />
        </mesh>
      </group>
      <mesh position={[1.12, 0.27, 0.04]} castShadow>
        <boxGeometry args={[0.48, 0.09, 0.48]} />
        <meshStandardMaterial color="#2a2d38" roughness={0.45} />
      </mesh>
      {/* Decoupling Capacitors & Protection Diode */}
      {[
        [0.42, 0.42, '#d6b98c'],
        [0.86, -0.52, '#25272f'],
        [1.56, -0.28, '#25272f'],
        [1.56, 0.28, '#d6b98c'],
      ].map(([x, z, col], i) => (
        <mesh key={i} position={[x as number, 0.26, z as number]} castShadow>
          <boxGeometry args={[0.24, 0.08, 0.14]} />
          <meshStandardMaterial color={col as string} roughness={0.5} />
        </mesh>
      ))}

      {/* Twin 15-Pin Black Shroud Headers + Gleaming Gold Square Pins */}
      {[-1.12, 1.12].map((zSide) => (
        <group key={zSide} position={[0, 0.22, zSide]}>
          <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.28, 0.18, 0.26]} />
            <meshStandardMaterial color="#1f2129" roughness={0.55} />
          </mesh>
          {pinXs.map((px, idx) => (
            <mesh key={idx} position={[px, 0.24, 0]} castShadow>
              <boxGeometry args={[0.065, 0.34, 0.065]} />
              <meshStandardMaterial color="#dcbf74" roughness={0.3} metalness={0.62} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Onboard SMD LEDs: Red PWR + Blue GPIO 2 (Layer-1 Glow) */}
      <group position={[1.38, 0.25, -0.56]}>
        <mesh>
          <boxGeometry args={[0.2, 0.08, 0.13]} />
          <meshStandardMaterial color="#f3eee4" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.045, 0]}>
          <boxGeometry args={[0.12, 0.04, 0.1]} />
          <meshStandardMaterial
            color="#e8392e"
            emissive="#ff3b30"
            emissiveIntensity={pwrOn ? 1.5 : 0.08}
            roughness={0.25}
          />
        </mesh>
        <StudioGlow position={[0, 0.14, 0]} color="#ff4a3d" scale={0.62} opacity={pwrOn ? 0.52 : 0} />
      </group>

      <group position={[1.38, 0.25, 0.56]}>
        <mesh>
          <boxGeometry args={[0.2, 0.08, 0.13]} />
          <meshStandardMaterial color="#f3eee4" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.045, 0]}>
          <boxGeometry args={[0.12, 0.04, 0.1]} />
          <meshStandardMaterial
            color="#2b7de9"
            emissive="#3b93ff"
            emissiveIntensity={io2On ? 1.85 : 0.08}
            roughness={0.22}
          />
        </mesh>
        <StudioGlow position={[0, 0.16, 0]} color="#3b93ff" scale={0.78} opacity={io2On ? 0.68 : 0} />
      </group>

      {/* Subtle rubber feet under board */}
      {[
        [-2.3, -0.9],
        [2.3, -0.9],
        [-2.3, 0.9],
        [2.3, 0.9],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.03, z]}>
          <cylinderGeometry args={[0.12, 0.12, 0.06, 12]} />
          <meshStandardMaterial color="#1f2129" roughness={0.85} />
        </mesh>
      ))}

      {/* Crisp Layer-1 External Pinout Ruler Strips shown in Free IoT Lab mode (Lessons match clean learn-esp32.vercel.app board) */}
      {sandboxMode && (
        <>
          <mesh
            ref={rightStripRef}
            position={[0, 0.24, -1.92]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={4}
          >
            <planeGeometry args={[5.52, 1.12]} />
            <meshBasicMaterial map={rightStripTex} transparent depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh
            ref={leftStripRef}
            position={[0, 0.24, 1.92]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={4}
          >
            <planeGeometry args={[5.52, 1.12]} />
            <meshBasicMaterial map={leftStripTex} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        </>
      )}

      <SelectionRing radius={2.85} visible={selected || hovered} />
    </group>
  )
}

/* ── 2. Solderless Breadboard (Warm Ivory #f5efe3 + Red/Blue Rails) ─────── */

export function StudioBreadboardModel({ selected, hovered }: StudioModelProps) {
  const { topHalfTex, botHalfTex } = useMemo(() => {
    const buildHalf = (
      zMin: number,
      zMax: number,
      rows: Array<[string, number]>,
      redLineZ: number,
      blueLineZ: number,
      colNumZ: number,
      railSignNegZ: number,
      railSignPosZ: number,
    ) => {
      const zSpan = zMax - zMin
      const texH = Math.round((zSpan / 4.36) * 860)
      const tex = makeCanvasTex(1600, texH, (ctx, w, h) => {
        ctx.fillStyle = '#f5efe3'
        ctx.fillRect(0, 0, w, h)

        const toPx = (wx: number) => ((wx + 4.1) / 8.2) * w
        const toPz = (wz: number) => ((wz - zMin) / zSpan) * h

        // Power rail red (+) and blue (−) lines matching learn-esp32.vercel.app
        ctx.fillStyle = '#d64538'
        ctx.fillRect(58, toPz(redLineZ) - 4, w - 116, 8)
        ctx.fillStyle = '#2d63c4'
        ctx.fillRect(58, toPz(blueLineZ) - 4, w - 116, 8)

        // Rail polarity signs
        ctx.font = '800 36px "IBM Plex Mono", "Barlow Semi Condensed", sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        for (const xEdge of [32, w - 32]) {
          ctx.fillStyle = '#2563eb'
          ctx.fillText('−', xEdge, toPz(railSignNegZ))
          ctx.fillStyle = '#dc3c2e'
          ctx.fillText('+', xEdge, toPz(railSignPosZ))
        }

        // Tie-point sockets aligned 1:1 with getBreadboardHoleLocal(col, row)
        for (const [rowName, z] of rows) {
          const pz = toPz(z)
          const isRail = rowName.includes('pos') || rowName.includes('neg')
          for (let col = 1; col <= 30; col++) {
            if (isRail && col % 6 === 0) continue
            const wx = -3.7 + (col - 1) * 0.255
            const px = toPx(wx)
            ctx.fillStyle = '#d6ccb8'
            ctx.fillRect(px - 10, pz - 10, 20, 20)
            ctx.fillStyle = '#242731'
            ctx.fillRect(px - 7, pz - 7, 14, 14)
          }

          if (!isRail) {
            ctx.fillStyle = '#3b4254'
            ctx.font = '700 26px "IBM Plex Mono", "Barlow Semi Condensed", sans-serif'
            ctx.fillText(rowName, 32, pz)
            ctx.fillText(rowName, w - 32, pz)
          }
        }

        // Column index numbers (1, 5, 10, 15, 20, 25, 30)
        ctx.fillStyle = '#3b4254'
        ctx.font = '700 26px "IBM Plex Mono", "Barlow Semi Condensed", sans-serif'
        for (const col of [1, 5, 10, 15, 20, 25, 30]) {
          const px = toPx(-3.7 + (col - 1) * 0.255)
          ctx.fillText(String(col), px, toPz(colNumZ))
        }
      })
      tex.anisotropy = 8
      return tex
    }

    const topHalf = buildHalf(
      -2.18,
      0.06,
      [
        ['top_neg', -1.78],
        ['top_pos', -1.52],
        ['a', -1.08],
        ['b', -0.82],
        ['c', -0.56],
        ['d', -0.3],
        ['e', -0.04],
      ],
      -1.38,
      -1.92,
      -1.26,
      -1.78,
      -1.52,
    )

    const botHalf = buildHalf(
      0.26,
      2.18,
      [
        ['f', 0.36],
        ['g', 0.62],
        ['h', 0.88],
        ['i', 1.14],
        ['j', 1.4],
        ['bot_pos', 1.72],
        ['bot_neg', 1.98],
      ],
      1.58,
      2.11,
      1.56,
      1.98,
      1.72,
    )

    return { topHalfTex: topHalf, botHalfTex: botHalf }
  }, [])

  useEffect(() => {
    return () => {
      topHalfTex.dispose()
      botHalfTex.dispose()
    }
  }, [topHalfTex, botHalfTex])

  return (
    <group>
      {/* Split 3D Breadboard Halves with TRUE recessed center DIP trough matching learn-esp32.vercel.app If() */}
      {/* Top half (top_neg .. row e: z = -2.18 .. +0.06, depth = 2.24, center z = -1.06) */}
      <mesh position={[0, 0.23, -1.06]} castShadow receiveShadow>
        <boxGeometry args={[8.2, 0.46, 2.24]} />
        <meshStandardMaterial attach="material-0" color="#ebe3d2" roughness={0.75} />
        <meshStandardMaterial attach="material-1" color="#ebe3d2" roughness={0.75} />
        <meshStandardMaterial attach="material-2" map={topHalfTex} roughness={0.7} />
        <meshStandardMaterial attach="material-3" color="#d9cfbb" roughness={0.82} />
        <meshStandardMaterial attach="material-4" color="#ebe3d2" roughness={0.75} />
        <meshStandardMaterial attach="material-5" color="#ebe3d2" roughness={0.75} />
      </mesh>
      {/* Bottom half (row f .. bot_neg: z = +0.26 .. +2.18, depth = 1.92, center z = +1.22) */}
      <mesh position={[0, 0.23, 1.22]} castShadow receiveShadow>
        <boxGeometry args={[8.2, 0.46, 1.92]} />
        <meshStandardMaterial attach="material-0" color="#ebe3d2" roughness={0.75} />
        <meshStandardMaterial attach="material-1" color="#ebe3d2" roughness={0.75} />
        <meshStandardMaterial attach="material-2" map={botHalfTex} roughness={0.7} />
        <meshStandardMaterial attach="material-3" color="#d9cfbb" roughness={0.82} />
        <meshStandardMaterial attach="material-4" color="#ebe3d2" roughness={0.75} />
        <meshStandardMaterial attach="material-5" color="#ebe3d2" roughness={0.75} />
      </mesh>
      {/* Recessed DIP center channel floor (z = +0.06 .. +0.26, center z = +0.16, height = 0.28) */}
      <mesh position={[0, 0.14, 0.16]} castShadow receiveShadow>
        <boxGeometry args={[8.2, 0.28, 0.26]} />
        <meshStandardMaterial color="#e5dcc9" roughness={0.78} />
      </mesh>
      {/* Subtle interlocking dove-tail notches on ends */}
      {[-1.1, 1.1].map((zOff, idx) => (
        <mesh key={idx} position={[4.14, 0.23, zOff]} castShadow>
          <boxGeometry args={[0.08, 0.44, 0.28]} />
          <meshStandardMaterial color="#ebe3d2" roughness={0.75} />
        </mesh>
      ))}
      {/* Bottom Foam Adhesive Pad */}
      <mesh position={[0, 0.015, 0]} receiveShadow>
        <boxGeometry args={[7.96, 0.03, 4.14]} />
        <meshStandardMaterial color="#d9cfbb" roughness={0.85} />
      </mesh>
      <SelectionRing radius={3.6} visible={selected || hovered} />
    </group>
  )
}

/* ── 3. HC-SR04P Ultrasonic Sensor (Cobalt PCB + Twin Brushed Cans) ─────── */

export function StudioUltrasonicModel({ snapshot, selected, hovered }: StudioModelProps) {
  const pulse = snapshot.running && snapshot.active

  const pcbTex = useMemo(
    () =>
      makeCanvasTex(512, 240, (ctx, w, h) => {
        ctx.fillStyle = '#33509a'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = 'rgba(255,255,255,0.92)'
        ctx.font = '700 32px "Barlow Semi Condensed", sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('HC-SR04P', w / 2, 42)
        ctx.font = '700 38px "Barlow Semi Condensed", sans-serif'
        ctx.fillText('T', 92, 212)
        ctx.fillText('R', w - 92, 212)
        ctx.font = '600 22px "Barlow Semi Condensed", sans-serif'
        ;['VCC', 'Trig', 'Echo', 'Gnd'].forEach((lbl, idx) => {
          ctx.fillText(lbl, w / 2 + (idx - 1.5) * 44, 216)
        })
      }),
    [],
  )

  return (
    <group>
      {/* Vertical Cobalt PCB */}
      <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.18, 0.96, 0.1]} />
        <meshStandardMaterial attach="material-0" color="#294282" roughness={0.62} />
        <meshStandardMaterial attach="material-1" color="#294282" roughness={0.62} />
        <meshStandardMaterial attach="material-2" color="#294282" roughness={0.62} />
        <meshStandardMaterial attach="material-3" color="#294282" roughness={0.62} />
        <meshStandardMaterial attach="material-4" map={pcbTex} roughness={0.58} />
        <meshStandardMaterial attach="material-5" color="#294282" roughness={0.62} />
      </mesh>
      {/* Twin Brushed-Aluminum Transducer Cylinders */}
      {[-0.6, 0.6].map((x) => (
        <group key={x} position={[x, 0.58, 0.05]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.26]} castShadow>
            <cylinderGeometry args={[0.38, 0.38, 0.52, 32]} />
            <meshStandardMaterial color="#e2e1dc" roughness={0.3} metalness={0.55} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.525]}>
            <circleGeometry args={[0.3, 28]} />
            <meshStandardMaterial color="#3b3e48" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0, 0.53]}>
            <ringGeometry args={[0.29, 0.38, 28]} />
            <meshStandardMaterial color="#e2e1dc" roughness={0.3} metalness={0.55} />
          </mesh>
        </group>
      ))}
      {/* Quartz Crystal Can */}
      <mesh position={[0, 0.86, 0.12]} castShadow>
        <boxGeometry args={[0.34, 0.14, 0.12]} />
        <meshStandardMaterial color="#e2e1dc" roughness={0.3} metalness={0.58} />
      </mesh>
      {/* 4-Pin Bottom Header */}
      <mesh position={[0, 0.08, 0]} castShadow>
        <boxGeometry args={[0.96, 0.14, 0.14]} />
        <meshStandardMaterial color="#1f2129" roughness={0.55} />
      </mesh>
      {[-0.39, -0.13, 0.13, 0.39].map((x) => (
        <mesh key={x} position={[x, -0.02, 0]}>
          <boxGeometry args={[0.045, 0.22, 0.045]} />
          <meshStandardMaterial color="#dcbf74" roughness={0.3} metalness={0.62} />
        </mesh>
      ))}
      {pulse && <StudioGlow position={[0, 0.58, 0.65]} color="#38bdf8" scale={1.1} opacity={0.34} />}
      <SelectionRing radius={1.05} visible={selected || hovered} />
    </group>
  )
}

/* ── 4. SG90 Micro Servo (Cobalt Housing + Cream Horn + Live Motion) ────── */

export function StudioServoModel({ instance, snapshot, selected, hovered, sandboxLive }: StudioModelProps) {
  const mode = String(instance.properties.mode ?? 'standard')
  const armRef = useRef<THREE.Group | null>(null)
  const hornRef = useRef<THREE.Group | null>(null)
  const radarRef = useRef<THREE.Group | null>(null)
  const effectiveAngle = sandboxLive?.angle !== undefined ? sandboxLive.angle : snapshot.angle

  const labelTex = useMemo(
    () =>
      makeCanvasTex(256, 168, (ctx, w, h) => {
        ctx.fillStyle = '#3359b3'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#f4efe3'
        ctx.font = '800 66px "Barlow Semi Condensed", sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('SG90', w / 2, 82)
        ctx.font = '600 28px "Barlow Semi Condensed", sans-serif'
        ctx.fillText('MICRO SERVO 9g', w / 2, 126)
      }),
    [],
  )

  const hornGeo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.14, 0)
    s.absarc(0, 0, 0.14, Math.PI, 0, false)
    s.lineTo(0.065, 0.62)
    s.absarc(0, 0.62, 0.065, 0, Math.PI, false)
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.065, bevelEnabled: false, curveSegments: 16 })
    g.rotateX(-Math.PI / 2)
    return g
  }, [])

  useFrame(() => {
    const targetRad = THREE.MathUtils.degToRad(effectiveAngle)
    if (hornRef.current && mode !== 'gate' && mode !== 'lock') {
      hornRef.current.rotation.y = THREE.MathUtils.lerp(hornRef.current.rotation.y, -targetRad + Math.PI / 2, 0.16)
    }
    if (mode === 'gate' && armRef.current) {
      armRef.current.rotation.z = THREE.MathUtils.lerp(armRef.current.rotation.z, targetRad, 0.16)
    } else if (mode === 'lock' && armRef.current) {
      const targetX = (sandboxLive ? sandboxLive.energized : snapshot.active) ? 0.65 : 0
      armRef.current.position.x = THREE.MathUtils.lerp(armRef.current.position.x, targetX, 0.16)
    } else if (mode === 'radar' && radarRef.current) {
      radarRef.current.rotation.y = -THREE.MathUtils.degToRad(snapshot.radarSweep - 90)
    }
  })

  return (
    <group>
      {/* Main Cobalt Blue SG90 Body */}
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.88, 0.5]} />
        <meshStandardMaterial color="#3f67c4" roughness={0.4} />
      </mesh>
      {/* Side Mounting Flange Ears */}
      <mesh position={[0, 0.66, 0]} castShadow>
        <boxGeometry args={[1.32, 0.1, 0.5]} />
        <meshStandardMaterial color="#3f67c4" roughness={0.4} />
      </mesh>
      {/* Front SG90 Label */}
      <mesh position={[0, 0.36, 0.256]}>
        <planeGeometry args={[0.8, 0.52]} />
        <meshStandardMaterial map={labelTex} roughness={0.45} />
      </mesh>
      {/* Top Gearbox Turret */}
      <mesh position={[0.22, 0.96, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.24, 0.18, 28]} />
        <meshStandardMaterial color="#3f67c4" roughness={0.38} />
      </mesh>
      <mesh position={[-0.08, 0.94, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 0.12, 20]} />
        <meshStandardMaterial color="#3f67c4" roughness={0.38} />
      </mesh>

      {/* Cream Rounded Plastic Horn + Screw (standard mode) */}
      {mode !== 'gate' && mode !== 'lock' && (
        <group ref={hornRef} position={[0.22, 1.07, 0]}>
          <mesh geometry={hornGeo} castShadow>
            <meshStandardMaterial color="#f4efe3" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.03, 14]} />
            <meshStandardMaterial color="#bfbdb8" roughness={0.3} metalness={0.7} />
          </mesh>
        </group>
      )}

      {/* Barrier Gate Boom Mode */}
      {mode === 'gate' && (
        <group ref={armRef} position={[0.22, 0.96, 0.28]}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} position={[0.2 + i * 0.4, 0, 0]} castShadow>
              <boxGeometry args={[0.38, 0.12, 0.08]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#d64a3a' : '#f4efe3'} roughness={0.45} />
            </mesh>
          ))}
        </group>
      )}

      {/* Lock Deadbolt Mode */}
      {mode === 'lock' && (
        <group ref={armRef} position={[0.5, 0.56, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.88, 0.22, 0.22]} />
            <meshStandardMaterial color="#d9d6cf" roughness={0.32} metalness={0.62} />
          </mesh>
        </group>
      )}

      {/* Radar Sweep Mode */}
      {mode === 'radar' && (
        <group ref={radarRef} position={[0.22, 1.12, 0]}>
          <mesh position={[0, 0, 0.95]} rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.52, 1.9, 20, 1, true]} />
            <meshBasicMaterial color="#2aa38d" transparent opacity={0.22} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* 3-Pin Connector Stub */}
      {[-0.25, 0, 0.25].map((x, i) => (
        <mesh key={i} position={[x, 0.1, 0.45]}>
          <boxGeometry args={[0.05, 0.14, 0.05]} />
          <meshStandardMaterial color="#dcbf74" roughness={0.3} metalness={0.62} />
        </mesh>
      ))}

      <SelectionRing radius={0.82} visible={selected || hovered} />
    </group>
  )
}

/* ── 5. 0.96" I2C OLED Display (Wooden Stand + Navy PCB + Live Screen) ──── */

export function StudioOledModel({ snapshot, selected, hovered }: StudioModelProps) {
  const screenMeshRef = useRef<THREE.Mesh | null>(null)
  const matRef = useRef<THREE.MeshBasicMaterial | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const texRef = useRef<THREE.CanvasTexture | null>(null)

  const headerTex = useMemo(
    () =>
      makeCanvasTex(256, 48, (ctx, w, h) => {
        ctx.fillStyle = '#1e3a5c'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = 'rgba(255,255,255,0.92)'
        ctx.font = '700 20px "Barlow Semi Condensed", sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ;['GND', 'VCC', 'SCL', 'SDA'].forEach((lbl, idx) => {
          ctx.fillText(lbl, w / 2 + (idx - 1.5) * 52, h / 2)
        })
      }),
    [],
  )

  useEffect(() => {
    screenMeshRef.current?.layers.set(1)
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 128
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    canvasRef.current = c
    texRef.current = t
    if (matRef.current) {
      matRef.current.map = t
      matRef.current.needsUpdate = true
    }
    return () => {
      t.dispose()
      texRef.current = null
      canvasRef.current = null
    }
  }, [])

  useEffect(() => {
    const c = canvasRef.current
    const t = texRef.current
    if (!c || !t) return
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#080c14'
    ctx.fillRect(0, 0, 256, 128)
    if (!snapshot.running) {
      ctx.fillStyle = '#334155'
      ctx.font = '700 18px "IBM Plex Mono", monospace'
      ctx.fillText('OLED STANDBY', 52, 70)
    } else {
      ctx.fillStyle = '#fde047'
      ctx.font = '700 17px "IBM Plex Mono", monospace'
      ctx.fillText('ESP32 I2C OLED', 12, 26)
      ctx.fillStyle = '#38bdf8'
      ctx.font = '700 32px "IBM Plex Mono", monospace'
      ctx.fillText(`${snapshot.distance} cm`, 12, 74)
      ctx.font = '600 16px "IBM Plex Mono", monospace'
      ctx.fillStyle = snapshot.detected ? '#f97316' : '#34d399'
      ctx.fillText(snapshot.detected ? 'TARGET CLOSE' : snapshot.status.slice(0, 20), 12, 110)
    }
    t.needsUpdate = true
  }, [snapshot.running, snapshot.distance, snapshot.detected, snapshot.status])

  return (
    <group>
      {/* Warm Wood Stand Base matching learn-esp32.vercel.app rm() */}
      <mesh position={[0, 0.08, -0.04]} castShadow receiveShadow>
        <boxGeometry args={[1.56, 0.16, 0.68]} />
        <meshStandardMaterial color="#c9a26e" roughness={0.75} />
      </mesh>
      {[-0.08, 0.08].map((z, i) => (
        <mesh key={i} position={[0, 0.2, z]} castShadow>
          <boxGeometry args={[1.28, 0.14, 0.07]} />
          <meshStandardMaterial color="#c9a26e" roughness={0.75} />
        </mesh>
      ))}
      {/* Deep Navy PCB */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.18, 1.18, 0.08]} />
        <meshStandardMaterial color="#1e3a5c" roughness={0.55} />
      </mesh>
      {/* Top Pin Legend */}
      <mesh position={[0, 1.2, 0.045]}>
        <planeGeometry args={[1.12, 0.2]} />
        <meshStandardMaterial map={headerTex} roughness={0.55} />
      </mesh>
      {/* 4 Gold I2C Pins */}
      {[-0.36, -0.12, 0.12, 0.36].map((x) => (
        <mesh key={x} position={[x, 1.32, -0.08]}>
          <boxGeometry args={[0.04, 0.24, 0.04]} />
          <meshStandardMaterial color="#dcbf74" roughness={0.3} metalness={0.62} />
        </mesh>
      ))}
      {/* Glossy Glass Bezel */}
      <mesh position={[0, 0.68, 0.055]} castShadow>
        <boxGeometry args={[1.08, 0.78, 0.04]} />
        <meshStandardMaterial color="#0d1016" roughness={0.22} />
      </mesh>
      {/* Live Self-Lit Canvas Screen (Layer 1) */}
      <mesh ref={screenMeshRef} position={[0, 0.72, 0.082]}>
        <planeGeometry args={[0.94, 0.48]} />
        <meshBasicMaterial ref={matRef} color="#ffffff" />
      </mesh>
      <SelectionRing radius={0.85} visible={selected || hovered} />
    </group>
  )
}

/* ── 6. 10 kΩ Rotary Potentiometer (Cobalt PCB + Fluted Dark Knob) ──────── */

export function StudioPotentiometerModel({ snapshot, selected, hovered }: StudioModelProps) {
  const knobRef = useRef<THREE.Group | null>(null)
  const pcbTex = useMemo(
    () =>
      makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#2b5aa8'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = 'rgba(255,255,255,0.92)'
        ctx.font = '700 28px "Barlow Semi Condensed", sans-serif'
        ctx.textAlign = 'center'
        ;['3V3', 'OUT', 'GND'].forEach((lbl, i) => {
          ctx.fillText(lbl, w / 2 + (i - 1) * 68, h - 38)
        })
      }),
    [],
  )

  useFrame(() => {
    if (knobRef.current) {
      const targetRot = THREE.MathUtils.degToRad(-135 + (snapshot.input / 100) * 270)
      knobRef.current.rotation.y = THREE.MathUtils.lerp(knobRef.current.rotation.y, -targetRot, 0.18)
    }
  })

  return (
    <group>
      {/* Cobalt Carrier PCB */}
      <mesh position={[0, 0.06, 0.08]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.1, 1.05]} />
        <meshStandardMaterial attach="material-0" color="#234b8c" roughness={0.6} />
        <meshStandardMaterial attach="material-1" color="#234b8c" roughness={0.6} />
        <meshStandardMaterial attach="material-2" map={pcbTex} roughness={0.58} />
        <meshStandardMaterial attach="material-3" color="#234b8c" roughness={0.6} />
        <meshStandardMaterial attach="material-4" color="#234b8c" roughness={0.6} />
        <meshStandardMaterial attach="material-5" color="#234b8c" roughness={0.6} />
      </mesh>
      {/* Blue Trim Housing */}
      <mesh position={[0, 0.27, -0.02]} castShadow>
        <boxGeometry args={[0.52, 0.34, 0.5]} />
        <meshStandardMaterial color="#3b62b3" roughness={0.48} />
      </mesh>
      {/* Brushed Silver Collar */}
      <mesh position={[0, 0.48, -0.02]} castShadow>
        <cylinderGeometry args={[0.21, 0.21, 0.08, 28]} />
        <meshStandardMaterial color="#d9d6cf" roughness={0.32} metalness={0.6} />
      </mesh>
      {/* Rotating Dark Fluted Knob + Warm Ivory Pointer */}
      <group ref={knobRef} position={[0, 0.52, -0.02]}>
        <mesh position={[0, 0.18, 0]} castShadow>
          <cylinderGeometry args={[0.27, 0.29, 0.36, 20]} />
          <meshStandardMaterial color="#2c3242" roughness={0.45} flatShading />
        </mesh>
        <mesh position={[0, 0.38, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.27, 0.05, 24]} />
          <meshStandardMaterial color="#353b4d" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.415, 0.11]}>
          <boxGeometry args={[0.055, 0.025, 0.2]} />
          <meshStandardMaterial color="#f4efe3" roughness={0.4} />
        </mesh>
      </group>
      {/* 3 Gold Header Pins */}
      {[-0.26, 0, 0.26].map((x) => (
        <mesh key={x} position={[x, 0.14, 0.45]}>
          <boxGeometry args={[0.045, 0.24, 0.045]} />
          <meshStandardMaterial color="#dcbf74" roughness={0.3} metalness={0.62} />
        </mesh>
      ))}
      <SelectionRing radius={0.68} visible={selected || hovered} />
    </group>
  )
}

/* ── 7. Passive Piezo Buzzer (Matte Charcoal Disc + Ivory '+' Cross) ────── */

export function StudioBuzzerModel({ snapshot, selected, hovered, sandboxLive }: StudioModelProps) {
  const active = sandboxLive ? sandboxLive.energized : Boolean(snapshot.running && ((snapshot.frequency ?? 0) > 0 || snapshot.active))
  return (
    <group>
      {/* Base Foot */}
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.78, 0.1, 0.78]} />
        <meshStandardMaterial color="#1f2128" roughness={0.55} />
      </mesh>
      {/* Charcoal Cylindrical Buzzer Body */}
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.37, 0.37, 0.54, 40]} />
        <meshStandardMaterial color="#25272f" roughness={0.45} />
      </mesh>
      {/* Top Beveled Ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.61, 0]}>
        <torusGeometry args={[0.35, 0.02, 8, 36]} />
        <meshStandardMaterial color="#2f323c" roughness={0.4} />
      </mesh>
      {/* Acoustic Aperture */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.615, 0]}>
        <circleGeometry args={[0.085, 20]} />
        <meshStandardMaterial color="#0d0f17" roughness={0.9} />
      </mesh>
      {/* Crisp Ivory '+' Polarity Mark */}
      <mesh position={[-0.2, 0.62, 0]}>
        <boxGeometry args={[0.026, 0.01, 0.11]} />
        <meshStandardMaterial color="#e9e4d8" roughness={0.45} />
      </mesh>
      <mesh position={[-0.2, 0.62, 0]}>
        <boxGeometry args={[0.11, 0.01, 0.026]} />
        <meshStandardMaterial color="#e9e4d8" roughness={0.45} />
      </mesh>
      {/* Metallic Pins */}
      {[-0.22, 0.22].map((x) => (
        <mesh key={x} position={[x, -0.02, 0]}>
          <boxGeometry args={[0.045, 0.14, 0.045]} />
          <meshStandardMaterial color="#d4d0c8" roughness={0.3} metalness={0.65} />
        </mesh>
      ))}
      {active && <StudioGlow position={[0, 0.78, 0]} color="#f0a53a" scale={0.95} opacity={0.55} />}
      <SelectionRing radius={0.6} visible={selected || hovered} />
    </group>
  )
}

/* ── 8. 1-Channel 5V Relay Module (Navy PCB + Sky-Blue Relay Cube) ──────── */

export function StudioRelayModel({ snapshot, selected, hovered, sandboxLive }: StudioModelProps) {
  const on = sandboxLive ? sandboxLive.energized : Boolean(snapshot.running && snapshot.active)
  const topTex = useMemo(
    () =>
      makeCanvasTex(256, 200, (ctx, w, h) => {
        ctx.fillStyle = '#3474d6'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#f4efe3'
        ctx.font = '700 28px "Barlow Semi Condensed", sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('SRD-05VDC', w / 2, 74)
        ctx.font = '600 22px "Barlow Semi Condensed", sans-serif'
        ctx.fillText('10A 250VAC', w / 2, 118)
      }),
    [],
  )

  return (
    <group>
      {/* Matte Navy PCB */}
      <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.38, 0.12, 1.04]} />
        <meshStandardMaterial color="#253047" roughness={0.58} />
      </mesh>
      {/* Iconic Blue Relay Cube */}
      <mesh position={[0.04, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.68, 0.62, 0.62]} />
        <meshStandardMaterial attach="material-0" color="#2e67c2" roughness={0.45} />
        <meshStandardMaterial attach="material-1" color="#2e67c2" roughness={0.45} />
        <meshStandardMaterial attach="material-2" map={topTex} roughness={0.44} />
        <meshStandardMaterial attach="material-3" color="#2e67c2" roughness={0.45} />
        <meshStandardMaterial attach="material-4" color="#2e67c2" roughness={0.45} />
        <meshStandardMaterial attach="material-5" color="#2e67c2" roughness={0.45} />
      </mesh>
      {/* 3-Way Terminal Block + Slotted Brushed Screws */}
      <mesh position={[0.52, 0.3, 0]} castShadow>
        <boxGeometry args={[0.28, 0.36, 0.68]} />
        <meshStandardMaterial color="#3474d6" roughness={0.5} />
      </mesh>
      {[-0.2, 0, 0.2].map((z) => (
        <group key={z} position={[0.52, 0.49, z]}>
          <mesh>
            <cylinderGeometry args={[0.065, 0.065, 0.03, 16]} />
            <meshStandardMaterial color="#cfd2d6" roughness={0.3} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.018, 0]}>
            <boxGeometry args={[0.1, 0.01, 0.02]} />
            <meshStandardMaterial color="#3b3e48" roughness={0.6} />
          </mesh>
        </group>
      ))}
      {/* Status LED */}
      <mesh position={[-0.44, 0.16, 0.3]}>
        <boxGeometry args={[0.12, 0.06, 0.08]} />
        <meshStandardMaterial color="#e8392e" emissive="#e8392e" emissiveIntensity={on ? 1.6 : 0.08} roughness={0.25} />
      </mesh>
      <StudioGlow position={[-0.44, 0.28, 0.3]} color="#e8392e" scale={0.56} opacity={on ? 0.65 : 0} />
      {/* 3 Gold Control Pins */}
      {[-0.35, 0, 0.35].map((x) => (
        <mesh key={x} position={[x, 0.2, 0.45]}>
          <boxGeometry args={[0.045, 0.22, 0.045]} />
          <meshStandardMaterial color="#dcbf74" roughness={0.3} metalness={0.62} />
        </mesh>
      ))}
      <SelectionRing radius={0.82} visible={selected || hovered} />
    </group>
  )
}

/* ── 9. 12-LED WS2812B NeoPixel Ring ────────────────────────────────────── */

const RING_COLORS = [
  '#e8392e', '#f07828', '#f0b53a', '#84cc16', '#22c55e', '#14b8a6',
  '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#d946ef', '#f43f5e',
]

export function StudioNeoPixelRingModel({ snapshot, selected, hovered, sandboxLive }: StudioModelProps) {
  const litCount = sandboxLive
    ? sandboxLive.energized
      ? 12
      : 0
    : snapshot.running
      ? Math.max(0, Math.min(12, snapshot.level))
      : 0
  const ringGeo = useMemo(() => {
    const outer = new THREE.Shape()
    outer.absarc(0, 0, 1.02, 0, Math.PI * 2, false)
    const hole = new THREE.Path()
    hole.absarc(0, 0, 0.64, 0, Math.PI * 2, true)
    outer.holes.push(hole)
    const g = new THREE.ExtrudeGeometry(outer, { depth: 0.1, bevelEnabled: false, curveSegments: 44 })
    g.translate(0, 0, -0.05)
    return g
  }, [])

  return (
    <group>
      {/* Stand Base + 3-Pin Header */}
      <mesh position={[0, 0.18, 0]} castShadow>
        <boxGeometry args={[0.92, 0.36, 0.28]} />
        <meshStandardMaterial color="#253047" roughness={0.58} />
      </mesh>
      {[-0.3, 0, 0.3].map((x) => (
        <mesh key={x} position={[x, 0.08, 0.25]}>
          <boxGeometry args={[0.045, 0.2, 0.045]} />
          <meshStandardMaterial color="#dcbf74" roughness={0.3} metalness={0.62} />
        </mesh>
      ))}
      {/* Extruded Matte Navy Ring PCB */}
      <mesh geometry={ringGeo} position={[0, 1.32, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#253047" roughness={0.55} />
      </mesh>
      {/* 12 Ivory 5050 WS2812 Packages + Live Glowing Lenses */}
      {RING_COLORS.map((hex, idx) => {
        const theta = ((255 - idx * 30) * Math.PI) / 180
        const px = Math.cos(theta) * 0.83
        const py = 1.32 + Math.sin(theta) * 0.83
        const isLit = idx < litCount
        return (
          <group key={idx} position={[px, py, 0.075]}>
            <mesh castShadow>
              <boxGeometry args={[0.24, 0.24, 0.07]} />
              <meshStandardMaterial color="#f1eee6" roughness={0.45} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.04]}>
              <cylinderGeometry args={[0.09, 0.09, 0.025, 20]} />
              <meshStandardMaterial
                color={isLit ? hex : '#e9e6df'}
                emissive={isLit ? hex : '#000000'}
                emissiveIntensity={isLit ? 1.55 : 0.04}
                roughness={0.28}
              />
            </mesh>
            {isLit && <StudioGlow position={[0, 0, 0.14]} color={hex} scale={0.55} opacity={0.48} />}
          </group>
        )
      })}
      <SelectionRing radius={1.15} visible={selected || hovered} />
    </group>
  )
}

/* ── 10. TT Gear Motor & Yellow Spoke Wheel ─────────────────────────────── */

export function StudioDcMotorModel({ snapshot, selected, hovered, sandboxLive }: StudioModelProps) {
  const wheelRef = useRef<THREE.Group | null>(null)
  const spinning = sandboxLive ? sandboxLive.energized : Boolean(snapshot.running && Math.abs(snapshot.speed) > 0.05)

  const rimTex = useMemo(
    () =>
      makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#f2c23a'
        ctx.beginPath()
        ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#7a5a12'
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2
          ctx.beginPath()
          ctx.arc(w / 2 + Math.cos(a) * 74, h / 2 + Math.sin(a) * 74, 26, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.fillStyle = '#d9a91f'
        ctx.beginPath()
        ctx.arc(w / 2, h / 2, 26, 0, Math.PI * 2)
        ctx.fill()
      }),
    [],
  )

  useFrame((_, delta) => {
    if (wheelRef.current && spinning) {
      const rate = sandboxLive ? 5.5 : (snapshot.speed / 100) * 12
      wheelRef.current.rotation.z -= Math.min(delta, 0.05) * rate
    }
  })

  return (
    <group>
      {/* Bright Yellow TT Gearbox Housing */}
      <mesh position={[-0.28, 0.54, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.56, 0.44]} />
        <meshStandardMaterial color="#f2c23a" roughness={0.45} />
      </mesh>
      {/* Brushed Silver Motor Can */}
      <mesh rotation={[0, 0, Math.PI / 2]} position={[-1.08, 0.54, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.25, 0.52, 24]} />
        <meshStandardMaterial color="#d9d6cf" roughness={0.32} metalness={0.62} />
      </mesh>
      {/* Spinning Tire + 20 Tread Lugs + Iconic 6-Hole Yellow Rim */}
      <group ref={wheelRef} position={[0.16, 0.64, 0.5]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.62, 0.62, 0.44, 44]} />
          <meshStandardMaterial color="#2a2c33" roughness={0.85} />
        </mesh>
        {Array.from({ length: 16 }).map((_, i) => {
          const a = (i / 16) * Math.PI * 2
          return (
            <group key={i} rotation={[0, 0, a]}>
              <mesh position={[0, 0.62, 0]}>
                <boxGeometry args={[0.07, 0.04, 0.46]} />
                <meshStandardMaterial color="#1c1e24" roughness={0.9} />
              </mesh>
            </group>
          )
        })}
        <mesh position={[0, 0, 0.226]}>
          <circleGeometry args={[0.42, 36]} />
          <meshStandardMaterial map={rimTex} roughness={0.48} transparent />
        </mesh>
      </group>
      <SelectionRing radius={1.08} visible={selected || hovered} />
    </group>
  )
}

/* ── 11. L9110S / H-Bridge Motor Driver (Navy PCB + Dual Green Terminals) ─ */

export function StudioHBridgeModel({ selected, hovered }: StudioModelProps) {
  return (
    <group>
      {/* Matte Navy PCB */}
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.48, 0.12, 1.24]} />
        <meshStandardMaterial color="#253047" roughness={0.58} />
      </mesh>
      {/* Dual Green Screw Terminal Blocks + Silver Slotted Screws */}
      {[-0.32, 0.32].map((z) => (
        <group key={z} position={[0.48, 0.34, z]}>
          <mesh castShadow>
            <boxGeometry args={[0.38, 0.44, 0.54]} />
            <meshStandardMaterial color="#2f8f5b" roughness={0.5} />
          </mesh>
          {[-0.12, 0.12].map((dz) => (
            <mesh key={dz} position={[0, 0.23, dz]}>
              <cylinderGeometry args={[0.065, 0.065, 0.03, 14]} />
              <meshStandardMaterial color="#cfd2d6" roughness={0.3} metalness={0.7} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Dual L9110S Driver ICs */}
      {[-0.24, 0.24].map((z) => (
        <mesh key={z} position={[-0.08, 0.2, z]} castShadow>
          <boxGeometry args={[0.26, 0.12, 0.32]} />
          <meshStandardMaterial color="#25272f" roughness={0.45} />
        </mesh>
      ))}
      {/* 4 Gold Input Pins */}
      {[-0.5, -0.17, 0.17, 0.5].map((x) => (
        <mesh key={x} position={[x, 0.24, 0.56]}>
          <boxGeometry args={[0.045, 0.24, 0.045]} />
          <meshStandardMaterial color="#dcbf74" roughness={0.3} metalness={0.62} />
        </mesh>
      ))}
      <SelectionRing radius={0.92} visible={selected || hovered} />
    </group>
  )
}

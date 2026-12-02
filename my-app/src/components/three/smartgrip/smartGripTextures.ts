/**
 * Procedural CanvasTexture Generators for SmartGrip 3D Hardware Models
 * Produces crisp, readable silkscreen legends, interdigitated FSR carbon traces,
 * 18650 battery wrap markings, diode cathode bands, and soft emissive glow sprites.
 * Cached once and cleanly disposable.
 */

import * as THREE from 'three'

export interface SmartGripTextureBundle {
  esp32C3Top: THREE.CanvasTexture
  fsrPad: THREE.CanvasTexture
  ao3400Top: THREE.CanvasTexture
  diode1n5819: THREE.CanvasTexture
  battery18650: THREE.CanvasTexture
  tp4056Top: THREE.CanvasTexture
  buckBoostTop: THREE.CanvasTexture
  glowSprite: THREE.CanvasTexture
  dispose: () => void
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  return [c, ctx]
}

function toTexture(canvas: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
  }
  tex.needsUpdate = true
  return tex
}

/**
 * ESP32-C3 Super Mini (16-pin) top PCB silkscreen with ALL 16 pin legends
 * Left column (top→bottom): 5, 6, 7, 8, 9, 10, 20, 21
 * Right column (top→bottom): 5V, G, 3V3, 4, 3, 2, 1, 0
 */
function buildEsp32C3Texture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 640)
  // Deep matte dark navy/charcoal PCB substrate
  ctx.fillStyle = '#1c2434'
  ctx.fillRect(0, 0, 512, 640)

  // Subtle fiberglass weave & copper trace lines
  ctx.strokeStyle = 'rgba(72, 110, 152, 0.28)'
  ctx.lineWidth = 3
  for (let i = 0; i < 8; i++) {
    const y = 104 + i * 62
    ctx.beginPath()
    ctx.moveTo(64, y)
    ctx.lineTo(175, y)
    ctx.moveTo(448, y)
    ctx.lineTo(337, y)
    ctx.stroke()
  }

  // White silkscreen border
  ctx.strokeStyle = 'rgba(244, 240, 232, 0.55)'
  ctx.lineWidth = 4
  ctx.strokeRect(12, 12, 488, 616)

  // Pin silkscreen labels (crisp, readable!)
  const leftLabels = ['5', '6', '7', '8', '9', '10', '20', '21']
  const rightLabels = ['5V', 'GND', '3V3', '4', '3', '2', '1', '0']

  ctx.font = 'bold 26px "JetBrains Mono", monospace'
  ctx.textBaseline = 'middle'

  for (let i = 0; i < 8; i++) {
    const y = 104 + i * 62
    // Gold pad ring left
    ctx.fillStyle = '#d4a84f'
    ctx.beginPath()
    ctx.arc(46, y, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1c2434'
    ctx.beginPath()
    ctx.arc(46, y, 8, 0, Math.PI * 2)
    ctx.fill()

    // Left pin label
    ctx.fillStyle = '#f5f2ea'
    ctx.textAlign = 'left'
    ctx.fillText(leftLabels[i], 74, y)

    // Gold pad ring right
    ctx.fillStyle = '#d4a84f'
    ctx.beginPath()
    ctx.arc(466, y, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1c2434'
    ctx.beginPath()
    ctx.arc(466, y, 8, 0, Math.PI * 2)
    ctx.fill()

    // Right pin label
    ctx.fillStyle = rightLabels[i] === '3V3' ? '#ff8b78' : rightLabels[i] === '5V' ? '#f5b942' : '#f5f2ea'
    ctx.textAlign = 'right'
    ctx.fillText(rightLabels[i], 438, y)
  }

  // Board markings
  ctx.fillStyle = '#f5f2ea'
  ctx.textAlign = 'center'
  ctx.font = 'bold 24px "Barlow Semi Condensed", sans-serif'
  ctx.fillText('ESP32-C3', 256, 224)
  ctx.font = '600 18px "Barlow Semi Condensed", sans-serif'
  ctx.fillStyle = '#a8c2de'
  ctx.fillText('SUPER MINI', 256, 250)
  ctx.font = '600 16px "JetBrains Mono", monospace'
  ctx.fillStyle = '#d8d2c7'
  ctx.fillText('BOOT', 184, 488)
  ctx.fillText('RST', 328, 488)
  ctx.fillStyle = '#7ad4b8'
  ctx.fillText('2.4G ANT', 256, 594)

  return toTexture(c)
}

/**
 * Authentic Round FSR402 Polyimide Force Sensor Texture
 * Translucent amber Kapton film + dark carbon interdigitated finger electrodes.
 */
function buildFsrPadTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512)
  ctx.clearRect(0, 0, 512, 512)
  const cx = 256
  const cy = 256

  // Outer translucent amber polyimide film
  ctx.fillStyle = '#d89b44'
  ctx.beginPath()
  ctx.arc(cx, cy, 246, 0, Math.PI * 2)
  ctx.fill()

  // Dark silver-ink outer collector ring
  ctx.strokeStyle = '#6c5a46'
  ctx.lineWidth = 14
  ctx.beginPath()
  ctx.arc(cx, cy, 222, 0, Math.PI * 2)
  ctx.stroke()

  // Dark active carbon semiconductive disc
  ctx.fillStyle = '#332b24'
  ctx.beginPath()
  ctx.arc(cx, cy, 200, 0, Math.PI * 2)
  ctx.fill()

  // Interdigitated conductive metallic finger traces (signature visual of real FSR402!)
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, 186, 0, Math.PI * 2)
  ctx.clip()

  ctx.strokeStyle = '#b9935a'
  ctx.lineWidth = 7
  for (let y = 76; y <= 436; y += 22) {
    const isLeft = Math.floor((y - 76) / 22) % 2 === 0
    ctx.beginPath()
    if (isLeft) {
      ctx.moveTo(64, y)
      ctx.lineTo(418, y)
    } else {
      ctx.moveTo(94, y)
      ctx.lineTo(448, y)
    }
    ctx.stroke()
  }
  ctx.restore()

  // Subtle concentric ring border
  ctx.strokeStyle = '#e7bd74'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(cx, cy, 202, 0, Math.PI * 2)
  ctx.stroke()

  return toTexture(c)
}

/**
 * AO3400 SOT-23 N-MOSFET Breakout Carrier Silkscreen (G, S, D pin labels)
 */
function buildAo3400Texture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256)
  ctx.fillStyle = '#1f5e4d'
  ctx.fillRect(0, 0, 256, 256)
  ctx.strokeStyle = '#e5ece8'
  ctx.lineWidth = 4
  ctx.strokeRect(8, 8, 240, 240)

  // Copper routing pads
  ctx.strokeStyle = '#37826c'
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.moveTo(128, 42)
  ctx.lineTo(128, 108)
  ctx.moveTo(56, 214)
  ctx.lineTo(100, 152)
  ctx.moveTo(200, 214)
  ctx.lineTo(156, 152)
  ctx.stroke()

  ctx.fillStyle = '#f8f5ef'
  ctx.font = 'bold 30px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('D', 128, 46)
  ctx.fillText('G', 56, 208)
  ctx.fillText('S', 200, 208)

  ctx.font = 'bold 22px "Barlow Semi Condensed", sans-serif'
  ctx.fillStyle = '#d4f5e9'
  ctx.fillText('AO3400', 128, 92)
  ctx.font = '600 17px "JetBrains Mono", monospace'
  ctx.fillText('N-MOS', 128, 174)

  return toTexture(c)
}

/**
 * 1N5819 Schottky Diode cylindrical body texture (black epoxy + silver cathode band)
 */
function buildDiode1n5819Texture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128)
  // Matte black epoxy barrel
  ctx.fillStyle = '#1b1f28'
  ctx.fillRect(0, 0, 512, 128)

  // Prominent brushed silver cathode band on the right (Cathode K) end
  ctx.fillStyle = '#d8dee6'
  ctx.fillRect(360, 0, 82, 128)

  // Laser-etched part marking
  ctx.fillStyle = '#cbd2dc'
  ctx.font = 'bold 36px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('1N5819', 186, 64)

  ctx.fillStyle = '#1b1f28'
  ctx.font = 'bold 28px "JetBrains Mono", monospace'
  ctx.fillText('K', 401, 64)

  return toTexture(c)
}

/**
 * 18650 Lithium-Ion Battery PVC wrap texture (teal-blue sleeve with clear polarity & rating)
 */
function buildBattery18650Texture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256)
  // Classic INR18650 teal/blue sleeve
  const grad = ctx.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#1c6d92')
  grad.addColorStop(0.5, '#2587b3')
  grad.addColorStop(1, '#195d7e')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 256)

  // Polarity accent stripes
  ctx.fillStyle = '#e8392e'
  ctx.fillRect(462, 0, 26, 256)
  ctx.fillStyle = '#142030'
  ctx.fillRect(24, 0, 24, 256)

  // Text legend
  ctx.fillStyle = '#f8f5ef'
  ctx.font = 'bold 42px "Barlow Semi Condensed", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('INR 18650  3.7V  Li-Ion', 256, 108)
  ctx.font = '600 24px "JetBrains Mono", monospace'
  ctx.fillStyle = '#d6edf7'
  ctx.fillText('2600mAh · PROTECTED VIA TP4056', 256, 158)

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 42px "JetBrains Mono", monospace'
  ctx.fillText('+', 475, 128)
  ctx.fillText('−', 36, 128)

  return toTexture(c)
}

/**
 * TP4056 USB-C Li-ion Charger + DW01A Protection Module PCB Silkscreen
 */
function buildTp4056Texture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 320)
  // Classic royal blue TP4056 PCB
  ctx.fillStyle = '#1d4f8c'
  ctx.fillRect(0, 0, 512, 320)
  ctx.strokeStyle = 'rgba(244, 246, 250, 0.7)'
  ctx.lineWidth = 4
  ctx.strokeRect(10, 10, 492, 300)

  ctx.fillStyle = '#f5f7fa'
  ctx.font = 'bold 28px "Barlow Semi Condensed", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('TP4056 USB-C', 230, 56)
  ctx.font = '600 18px "JetBrains Mono", monospace'
  ctx.fillStyle = '#c5dcf7'
  ctx.fillText('DW01A + FS8205A', 230, 276)

  // Right-side labeled gold pads: OUT+, B+, B-, OUT-
  const pads: Array<[string, number, string]> = [
    ['OUT+', 52, '#ff9885'],
    ['B+', 120, '#ffd37c'],
    ['B−', 200, '#c8d6e8'],
    ['OUT−', 268, '#c8d6e8'],
  ]
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 24px "JetBrains Mono", monospace'
  for (const [label, y, color] of pads) {
    ctx.fillStyle = '#d4a84f'
    ctx.beginPath()
    ctx.arc(470, y, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = color
    ctx.fillText(label, 444, y)
  }

  // Left-side IN+ / IN- & LED legends
  ctx.textAlign = 'left'
  ctx.font = 'bold 18px "JetBrains Mono", monospace'
  ctx.fillStyle = '#ff9d8d'
  ctx.fillText('CHRG', 112, 92)
  ctx.fillStyle = '#8cc7ff'
  ctx.fillText('STDBY', 112, 232)

  return toTexture(c)
}

/**
 * 3.3V Buck-Boost DC-DC Regulator PCB Silkscreen
 */
function buildBuckBoostTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(384, 256)
  // Clean emerald/teal DC-DC PCB
  ctx.fillStyle = '#1b6b58'
  ctx.fillRect(0, 0, 384, 256)
  ctx.strokeStyle = 'rgba(244, 248, 246, 0.7)'
  ctx.lineWidth = 4
  ctx.strokeRect(8, 8, 368, 240)

  ctx.fillStyle = '#f8f6f0'
  ctx.font = 'bold 26px "Barlow Semi Condensed", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('3.3V BUCK-BOOST', 192, 42)
  ctx.font = '600 18px "JetBrains Mono", monospace'
  ctx.fillStyle = '#b9f0df'
  ctx.fillText('2.5–5.5V → 3.3V', 192, 224)

  // Left pads (VIN, GND) and right pads (3V3, GND)
  const drawPad = (x: number, y: number, label: string, align: CanvasTextAlign, col: string) => {
    ctx.fillStyle = '#d4a84f'
    ctx.beginPath()
    ctx.arc(x, y, 15, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = col
    ctx.font = 'bold 22px "JetBrains Mono", monospace'
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.fillText(label, align === 'left' ? x + 24 : x - 24, y)
  }
  drawPad(36, 86, 'VIN', 'left', '#ffd37c')
  drawPad(36, 170, 'GND', 'left', '#dce8e4')
  drawPad(348, 86, '3.3V', 'right', '#ff9885')
  drawPad(348, 170, 'GND', 'right', '#dce8e4')

  return toTexture(c)
}

/**
 * Soft radial glow texture for emissive RGB LED halo
 */
function buildGlowSpriteTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128)
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62)
  g.addColorStop(0, 'rgba(255,255,255,0.95)')
  g.addColorStop(0.3, 'rgba(255,255,255,0.48)')
  g.addColorStop(0.7, 'rgba(255,255,255,0.12)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return toTexture(c)
}

export function createSmartGripTextures(): SmartGripTextureBundle {
  const esp32C3Top = buildEsp32C3Texture()
  const fsrPad = buildFsrPadTexture()
  const ao3400Top = buildAo3400Texture()
  const diode1n5819 = buildDiode1n5819Texture()
  const battery18650 = buildBattery18650Texture()
  const tp4056Top = buildTp4056Texture()
  const buckBoostTop = buildBuckBoostTexture()
  const glowSprite = buildGlowSpriteTexture()

  return {
    esp32C3Top,
    fsrPad,
    ao3400Top,
    diode1n5819,
    battery18650,
    tp4056Top,
    buckBoostTop,
    glowSprite,
    dispose() {
      esp32C3Top.dispose()
      fsrPad.dispose()
      ao3400Top.dispose()
      diode1n5819.dispose()
      battery18650.dispose()
      tp4056Top.dispose()
      buckBoostTop.dispose()
      glowSprite.dispose()
    },
  }
}

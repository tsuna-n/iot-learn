/**
 * Procedural CanvasTexture Generators for GENU-Flex 3D Hardware Models
 * - ESP32-C3 Super Mini 16-pin PCB silkscreen
 * - MPU6050 GY-521 PCB (blue substrate, QFN-24 footprint, X/Y coordinate arrows, 8-pin legends)
 * - AS5600 magnetic rotary sensor PCB (target crosshair, VDD/GND/DIR/SCL/SDA legends)
 * - 12-level mechanical resistance dial ring texture (1..12 crisp graduations)
 * - TP4056 USB-C, 3.3V Buck-Boost, 18650 cell wrap
 * - Dynamic Live SSD1306 0.96" OLED CanvasTexture updated in real time!
 */

import * as THREE from 'three'
import type { GenuFlexOledFrame } from '../../../engine/genuFlexSim.ts'

export interface GenuFlexTextureBundle {
  esp32C3Top: THREE.CanvasTexture
  esp32C3V1Top: THREE.CanvasTexture
  mpu6050ThighTop: THREE.CanvasTexture
  mpu6050ShinTop: THREE.CanvasTexture
  as5600Top: THREE.CanvasTexture
  tp4056Top: THREE.CanvasTexture
  buckBoostTop: THREE.CanvasTexture
  battery18650: THREE.CanvasTexture
  i2cHubTop: THREE.CanvasTexture
  lipoPouchTop: THREE.CanvasTexture
  vbatDividerTop: THREE.CanvasTexture
  hallDetentTop: THREE.CanvasTexture
  resistanceDial: THREE.CanvasTexture
  oledCanvas: HTMLCanvasElement
  oledCtx: CanvasRenderingContext2D
  oledTexture: THREE.CanvasTexture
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

function toTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

function buildEsp32C3Texture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 640)
  ctx.fillStyle = '#1b2434'
  ctx.fillRect(0, 0, 512, 640)

  ctx.strokeStyle = 'rgba(84, 126, 174, 0.28)'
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

  ctx.strokeStyle = 'rgba(244, 240, 232, 0.55)'
  ctx.lineWidth = 4
  ctx.strokeRect(12, 12, 488, 616)

  const leftLabels = ['5', '6', '7', '8', '9', '10', '20', '21']
  const rightLabels = ['5V', 'GND', '3V3', '4', '3', '2', '1', '0']

  ctx.font = 'bold 26px "JetBrains Mono", monospace'
  ctx.textBaseline = 'middle'

  for (let i = 0; i < 8; i++) {
    const y = 104 + i * 62
    // Left gold pad
    ctx.fillStyle = '#d8ab4e'
    ctx.beginPath()
    ctx.arc(46, y, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1b2434'
    ctx.beginPath()
    ctx.arc(46, y, 8, 0, Math.PI * 2)
    ctx.fill()

    // Highlight active GENU-Flex pins (5=SCL, 6=LED, 4=SDA, 3=BTN, 0=VBAT)
    ctx.fillStyle = leftLabels[i] === '5' ? '#facc15' : leftLabels[i] === '6' ? '#4ade80' : '#f5f2ea'
    ctx.textAlign = 'left'
    ctx.fillText(leftLabels[i], 74, y)

    // Right gold pad
    ctx.fillStyle = '#d8ab4e'
    ctx.beginPath()
    ctx.arc(466, y, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1b2434'
    ctx.beginPath()
    ctx.arc(466, y, 8, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle =
      rightLabels[i] === '3V3'
        ? '#ff8b78'
        : rightLabels[i] === '4'
          ? '#fb923c'
          : rightLabels[i] === '3'
            ? '#60a5fa'
            : rightLabels[i] === '0'
              ? '#2dd4bf'
              : '#f5f2ea'
    ctx.textAlign = 'right'
    ctx.fillText(rightLabels[i], 438, y)
  }

  ctx.fillStyle = '#f5f2ea'
  ctx.textAlign = 'center'
  ctx.font = 'bold 24px "Barlow Semi Condensed", sans-serif'
  ctx.fillText('ESP32-C3', 256, 224)
  ctx.font = '600 18px "Barlow Semi Condensed", sans-serif'
  ctx.fillStyle = '#a8c2de'
  ctx.fillText('SUPER MINI', 256, 250)
  ctx.fillStyle = '#7ad4b8'
  ctx.font = '600 16px "JetBrains Mono", monospace'
  ctx.fillText('2.4G ANT', 256, 594)
  return toTexture(c)
}

function buildMpu6050Texture(addrLabel: string, tagLabel: string, ad0High: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 384)
  // Authentic cobalt-blue GY-521 PCB
  ctx.fillStyle = '#185499'
  ctx.fillRect(0, 0, 512, 384)

  ctx.strokeStyle = 'rgba(240, 246, 255, 0.7)'
  ctx.lineWidth = 4
  ctx.strokeRect(12, 12, 488, 360)

  // Mounting holes top-left & top-right
  for (const x of [58, 454]) {
    ctx.fillStyle = '#d8ab4e'
    ctx.beginPath()
    ctx.arc(x, 60, 24, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#0f2239'
    ctx.beginPath()
    ctx.arc(x, 60, 14, 0, Math.PI * 2)
    ctx.fill()
  }

  // Title & address silkscreen
  ctx.fillStyle = '#f8fafc'
  ctx.textAlign = 'center'
  ctx.font = 'bold 30px "Barlow Semi Condensed", sans-serif'
  ctx.fillText('GY-521 · MPU6050', 256, 54)
  ctx.font = 'bold 24px "JetBrains Mono", monospace'
  ctx.fillStyle = ad0High ? '#e9d5ff' : '#fde68a'
  ctx.fillText(`${tagLabel} · ${addrLabel}`, 256, 88)

  // X and Y axis arrows silkscreen (iconic on GY-521!)
  ctx.strokeStyle = '#ffffff'
  ctx.fillStyle = '#ffffff'
  ctx.lineWidth = 4
  // +X arrow (right)
  ctx.beginPath()
  ctx.moveTo(96, 178)
  ctx.lineTo(170, 178)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(170, 178)
  ctx.lineTo(154, 168)
  ctx.lineTo(154, 188)
  ctx.closePath()
  ctx.fill()
  ctx.font = 'bold 24px "JetBrains Mono", monospace'
  ctx.fillText('X', 184, 186)

  // +Y arrow (up)
  ctx.beginPath()
  ctx.moveTo(96, 178)
  ctx.lineTo(96, 114)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(96, 114)
  ctx.lineTo(86, 130)
  ctx.lineTo(106, 130)
  ctx.closePath()
  ctx.fill()
  ctx.fillText('Y', 96, 106)

  // QFN-24 footprint outline in center
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'
  ctx.lineWidth = 3
  ctx.strokeRect(216, 132, 80, 80)

  // 8-pin header along bottom edge: VCC GND SCL SDA XDA XCL AD0 INT
  const pins = ['VCC', 'GND', 'SCL', 'SDA', 'XDA', 'XCL', 'AD0', 'INT']
  ctx.font = 'bold 19px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  pins.forEach((p, idx) => {
    const x = 62 + idx * 55.4
    ctx.fillStyle = '#d8ab4e'
    ctx.beginPath()
    ctx.arc(x, 336, 15, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#0f2239'
    ctx.beginPath()
    ctx.arc(x, 336, 7, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle =
      p === 'SDA'
        ? '#fdba74'
        : p === 'SCL'
          ? '#fde047'
          : p === 'AD0'
            ? ad0High
              ? '#d8b4fe'
              : '#cbd5e1'
            : p === 'VCC'
              ? '#fca5a5'
              : '#f8fafc'
    ctx.fillText(p, x, 304)
  })

  return toTexture(c)
}

function buildAs5600Texture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512)
  // Authentic crisp white/ivory AS5600 magnetic breakout PCB
  ctx.fillStyle = '#f1f5f9'
  ctx.fillRect(0, 0, 512, 512)

  ctx.strokeStyle = '#1e3a5f'
  ctx.lineWidth = 6
  ctx.strokeRect(14, 14, 484, 484)

  // 4 corner M3 mounting holes
  for (const [x, y] of [
    [60, 60],
    [452, 60],
    [60, 452],
    [452, 452],
  ]) {
    ctx.fillStyle = '#d8ab4e'
    ctx.beginPath()
    ctx.arc(x, y, 26, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1e293b'
    ctx.beginPath()
    ctx.arc(x, y, 16, 0, Math.PI * 2)
    ctx.fill()
  }

  // Concentric magnet alignment target crosshair
  ctx.strokeStyle = '#0284c7'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(256, 232, 96, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([8, 6])
  ctx.beginPath()
  ctx.arc(256, 232, 62, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.moveTo(140, 232)
  ctx.lineTo(372, 232)
  ctx.moveTo(256, 116)
  ctx.lineTo(256, 348)
  ctx.stroke()

  ctx.fillStyle = '#0f2239'
  ctx.textAlign = 'center'
  ctx.font = 'bold 34px "Barlow Semi Condensed", sans-serif'
  ctx.fillText('AS5600 · 0x36', 256, 72)
  ctx.font = '600 20px "JetBrains Mono", monospace'
  ctx.fillStyle = '#0369a1'
  ctx.fillText('12-BIT ROTARY', 256, 102)

  const pins = ['VDD', 'GND', 'DIR', 'SCL', 'SDA']
  ctx.font = 'bold 21px "JetBrains Mono", monospace'
  pins.forEach((p, idx) => {
    const x = 112 + idx * 72
    ctx.fillStyle = '#d8ab4e'
    ctx.beginPath()
    ctx.arc(x, 456, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#0f2239'
    ctx.beginPath()
    ctx.arc(x, 456, 7, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#0f2239'
    ctx.fillText(p, x, 420)
  })

  return toTexture(c)
}

function buildTp4056Texture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 340)
  ctx.fillStyle = '#1b4d89'
  ctx.fillRect(0, 0, 512, 340)
  ctx.strokeStyle = 'rgba(240, 246, 255, 0.7)'
  ctx.lineWidth = 4
  ctx.strokeRect(10, 10, 492, 320)

  ctx.fillStyle = '#f8fafc'
  ctx.textAlign = 'center'
  ctx.font = 'bold 30px "Barlow Semi Condensed", sans-serif'
  ctx.fillText('TP4056 + DW01A', 240, 54)
  ctx.font = 'bold 20px "JetBrains Mono", monospace'
  ctx.fillStyle = '#fde68a'
  ctx.fillText('USB-C 1A PROTECT', 240, 86)

  ctx.textAlign = 'right'
  ctx.font = 'bold 22px "JetBrains Mono", monospace'
  ctx.fillStyle = '#fca5a5'
  ctx.fillText('OUT+', 482, 54)
  ctx.fillText('B+', 482, 122)
  ctx.fillStyle = '#cbd5e1'
  ctx.fillText('B-', 482, 224)
  ctx.fillText('OUT-', 482, 292)
  return toTexture(c)
}

function buildBuckBoostTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 300)
  ctx.fillStyle = '#1b6b58'
  ctx.fillRect(0, 0, 512, 300)
  ctx.strokeStyle = 'rgba(240, 255, 248, 0.7)'
  ctx.lineWidth = 4
  ctx.strokeRect(10, 10, 492, 280)

  ctx.fillStyle = '#f8fafc'
  ctx.textAlign = 'center'
  ctx.font = 'bold 30px "Barlow Semi Condensed", sans-serif'
  ctx.fillText('3.3V BUCK-BOOST', 256, 56)
  ctx.font = 'bold 20px "JetBrains Mono", monospace'
  ctx.fillStyle = '#a7f3d0'
  ctx.fillText('2.5–5.5V -> 3.30V', 256, 256)

  ctx.font = 'bold 22px "JetBrains Mono", monospace'
  ctx.textAlign = 'left'
  ctx.fillStyle = '#fdba74'
  ctx.fillText('VIN', 26, 98)
  ctx.fillStyle = '#cbd5e1'
  ctx.fillText('GND', 26, 212)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#fca5a5'
  ctx.fillText('3V3', 486, 98)
  ctx.fillStyle = '#cbd5e1'
  ctx.fillText('GND', 486, 212)
  return toTexture(c)
}

function buildBattery18650Texture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256)
  ctx.fillStyle = '#2587b3'
  ctx.fillRect(0, 0, 512, 256)
  ctx.fillStyle = '#1b6c92'
  ctx.fillRect(0, 0, 512, 26)
  ctx.fillRect(0, 230, 512, 26)
  ctx.fillStyle = '#f8fafc'
  ctx.textAlign = 'center'
  ctx.font = 'bold 42px "Barlow Semi Condensed", sans-serif'
  ctx.fillText('INR18650 · 3.7V · 2600mAh', 256, 118)
  ctx.font = '600 22px "JetBrains Mono", monospace'
  ctx.fillStyle = '#e0f2fe'
  ctx.fillText('LI-ION · USE PROTECTED TP4056 ONLY', 256, 166)
  return toTexture(c)
}

function buildResistanceDialTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512)
  ctx.fillStyle = '#1f2b3d'
  ctx.fillRect(0, 0, 512, 512)

  // Metallic dial face rings
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(256, 256, 236, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = '#334155'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(256, 256, 166, 0, Math.PI * 2)
  ctx.stroke()

  // 12 numbered detent graduations (1..12)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2
    const tx0 = 256 + Math.cos(angle) * 218
    const ty0 = 256 + Math.sin(angle) * 218
    const tx1 = 256 + Math.cos(angle) * 234
    const ty1 = 256 + Math.sin(angle) * 234
    ctx.strokeStyle = i === 0 ? '#f86b1d' : '#e2e8f0'
    ctx.lineWidth = i === 0 ? 7 : 4
    ctx.beginPath()
    ctx.moveTo(tx0, ty0)
    ctx.lineTo(tx1, ty1)
    ctx.stroke()

    const nx = 256 + Math.cos(angle) * 192
    const ny = 256 + Math.sin(angle) * 192
    ctx.fillStyle = i >= 9 ? '#fb923c' : '#f8fafc'
    ctx.font = 'bold 28px "JetBrains Mono", monospace'
    ctx.fillText(String(i + 1), nx, ny)
  }

  // Center orange indicator pointer pointing toward Level 1 (12 o'clock)
  ctx.fillStyle = '#f86b1d'
  ctx.beginPath()
  ctx.moveTo(256, 98)
  ctx.lineTo(240, 140)
  ctx.lineTo(272, 140)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#e2e8f0'
  ctx.font = 'bold 24px "Barlow Semi Condensed", sans-serif'
  ctx.fillText('RESISTANCE', 256, 244)
  ctx.font = '600 18px "JetBrains Mono", monospace'
  ctx.fillStyle = '#93c5fd'
  ctx.fillText('LVL 1 - 12', 256, 274)

  return toTexture(c)
}

function buildGlowSprite(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128)
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return toTexture(c)
}

/**
 * Renders readable real-time telemetry onto the 3D SSD1306 0.96" OLED CanvasTexture!
 * Mimics dual-zone (amber top 16 px + crisp cyan-blue 48 px) SSD1306 glass.
 */
export function renderGenuFlexOledCanvas(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  frame: GenuFlexOledFrame,
): void {
  const w = ctx.canvas.width
  const h = ctx.canvas.height

  // Deep OLED dark glass background
  ctx.fillStyle = '#060c14'
  ctx.fillRect(0, 0, w, h)

  if (!frame.powered || !frame.present) {
    // Subtle dark unpowered glass sheen
    ctx.fillStyle = 'rgba(148, 163, 184, 0.06)'
    ctx.fillRect(6, 6, w - 12, h - 12)
    tex.needsUpdate = true
    return
  }

  // Yellow/Amber top 16-pixel SSD1306 status band (rows 0..31 at 2x resolution)
  const isError = frame.statusBadge === 'ERR'
  ctx.fillStyle = isError ? '#fb7185' : '#fcd34d'
  ctx.font = 'bold 20px "JetBrains Mono", monospace'
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  ctx.fillText(frame.lines[0] || 'GENU-FLEX', 10, 6)

  // Right-aligned live status badge (WIFI / BLE / OFFLN / CAL / ERR / RUN)
  ctx.textAlign = 'right'
  ctx.fillStyle = isError ? '#fda4af' : '#38bdf8'
  ctx.fillText(frame.statusBadge, w - 10, 6)

  // Separator line
  ctx.fillStyle = isError ? 'rgba(251, 113, 133, 0.55)' : 'rgba(56, 189, 248, 0.45)'
  ctx.fillRect(8, 30, w - 16, 2)

  // Crisp cyan-blue lower 48-pixel OLED data area
  ctx.textAlign = 'left'
  ctx.fillStyle = isError ? '#fecdd3' : '#7dd3fc'
  ctx.font = 'bold 20px "JetBrains Mono", monospace'
  ctx.fillText(frame.lines[1] ?? '', 10, 38)
  ctx.fillText(frame.lines[2] ?? '', 10, 62)
  ctx.fillText(frame.lines[3] ?? '', 10, 86)

  ctx.fillStyle = '#bae6fd'
  ctx.font = 'bold 18px "JetBrains Mono", monospace'
  ctx.fillText(frame.lines[4] ?? '', 10, 108)

  // Subtle scanline texture for authentic OLED feel
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)'
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1)
  }

  tex.needsUpdate = true
}

function buildEsp32C3V1Texture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 640)
  ctx.fillStyle = '#1b2434'
  ctx.fillRect(0, 0, 512, 640)

  ctx.strokeStyle = 'rgba(84, 126, 174, 0.28)'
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

  ctx.strokeStyle = 'rgba(244, 240, 232, 0.55)'
  ctx.lineWidth = 4
  ctx.strokeRect(12, 12, 488, 616)

  const leftLabels = ['5', '6', '7', '8', '9', '10', '20', '21']
  const rightLabels = ['5V', 'GND', '3V3', '4', '3', '2', '1', '0']

  ctx.font = 'bold 26px "JetBrains Mono", monospace'
  ctx.textBaseline = 'middle'

  for (let i = 0; i < 8; i++) {
    const y = 104 + i * 62
    ctx.fillStyle = '#d8ab4e'
    ctx.beginPath()
    ctx.arc(46, y, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1b2434'
    ctx.beginPath()
    ctx.arc(46, y, 8, 0, Math.PI * 2)
    ctx.fill()

    // V1 active left pins: 5=SCL, 6=LED, 10=Calib Btn
    ctx.fillStyle =
      leftLabels[i] === '5'
        ? '#facc15'
        : leftLabels[i] === '6'
          ? '#4ade80'
          : leftLabels[i] === '10'
            ? '#60a5fa'
            : '#f5f2ea'
    ctx.textAlign = 'left'
    ctx.fillText(leftLabels[i], 74, y)

    ctx.fillStyle = '#d8ab4e'
    ctx.beginPath()
    ctx.arc(466, y, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1b2434'
    ctx.beginPath()
    ctx.arc(466, y, 8, 0, Math.PI * 2)
    ctx.fill()

    // V1 active right pins: 3V3, 4=SDA, 3=Hall Detent, 2=E-Release, 0=VBAT
    ctx.fillStyle =
      rightLabels[i] === '3V3'
        ? '#ff8b78'
        : rightLabels[i] === '4'
          ? '#fb923c'
          : rightLabels[i] === '3'
            ? '#c084fc'
            : rightLabels[i] === '2'
              ? '#f87171'
              : rightLabels[i] === '0'
                ? '#2dd4bf'
                : '#f5f2ea'
    ctx.textAlign = 'right'
    ctx.fillText(rightLabels[i], 438, y)
  }

  ctx.fillStyle = '#f5f2ea'
  ctx.textAlign = 'center'
  ctx.font = 'bold 24px "Barlow Semi Condensed", sans-serif'
  ctx.fillText('ESP32-C3 V1', 256, 220)
  ctx.font = '600 18px "Barlow Semi Condensed", sans-serif'
  ctx.fillStyle = '#a8c2de'
  ctx.fillText('SUPER MINI', 256, 248)
  ctx.fillStyle = '#7ad4b8'
  ctx.font = '600 16px "JetBrains Mono", monospace'
  ctx.fillText('2.4G ANT', 256, 594)
  return toTexture(c)
}

function buildI2cHubTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 448)
  ctx.fillStyle = '#3730a3'
  ctx.fillRect(0, 0, 512, 448)
  ctx.strokeStyle = 'rgba(224, 231, 255, 0.72)'
  ctx.lineWidth = 4
  ctx.strokeRect(12, 12, 488, 424)

  ctx.fillStyle = '#f8fafc'
  ctx.textAlign = 'center'
  ctx.font = 'bold 34px "Barlow Semi Condensed", sans-serif'
  ctx.fillText('I2C HUB 4CH', 256, 54)
  ctx.font = '600 20px "JetBrains Mono", monospace'
  ctx.fillStyle = '#c7d2fe'
  ctx.fillText('3.3V STAR BUS · 100kHz', 256, 88)

  // Left IN header labels
  ctx.textAlign = 'left'
  ctx.font = 'bold 22px "JetBrains Mono", monospace'
  const inPins: Array<[string, string, number]> = [
    ['3V3', '#fca5a5', 142],
    ['GND', '#cbd5e1', 198],
    ['SDA', '#fdba74', 254],
    ['SCL', '#fde047', 310],
  ]
  for (const [lbl, col, y] of inPins) {
    ctx.fillStyle = col
    ctx.fillText(`IN ${lbl}`, 34, y)
  }

  // Right branch port labels
  ctx.textAlign = 'right'
  ctx.font = 'bold 20px "JetBrains Mono", monospace'
  ctx.fillStyle = '#e0e7ff'
  ctx.fillText('P1 · 0x68', 476, 148)
  ctx.fillText('P2 · 0x69', 476, 232)
  ctx.fillText('P3 · 0x36', 476, 316)

  ctx.textAlign = 'center'
  ctx.fillStyle = '#bae6fd'
  ctx.fillText('P4 · OLED 0x3C', 256, 408)
  return toTexture(c)
}

function buildLipoPouchTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 320)
  ctx.fillStyle = '#d4dce6'
  ctx.fillRect(0, 0, 512, 320)
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 6
  ctx.strokeRect(10, 10, 492, 300)

  // Kapton protection tape strip on right edge
  ctx.fillStyle = '#d97706'
  ctx.fillRect(436, 12, 64, 296)

  ctx.fillStyle = '#1e293b'
  ctx.textAlign = 'left'
  ctx.font = 'bold 42px "Barlow Semi Condensed", sans-serif'
  ctx.fillText('Li-Po 3.7V · 1000mAh', 36, 124)
  ctx.font = 'bold 22px "JetBrains Mono", monospace'
  ctx.fillStyle = '#475569'
  ctx.fillText('3.0–4.2V · PROTECTED PCB', 36, 174)
  ctx.fillStyle = '#b91c1c'
  ctx.fillText('USE TP4056 + 3.3V REG ONLY', 36, 218)

  ctx.textAlign = 'center'
  ctx.fillStyle = '#fef3c7'
  ctx.font = 'bold 26px "JetBrains Mono", monospace'
  ctx.fillText('B+', 468, 104)
  ctx.fillText('B−', 468, 224)
  return toTexture(c)
}

function buildVbatDividerTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(384, 320)
  ctx.fillStyle = '#0f766e'
  ctx.fillRect(0, 0, 384, 320)
  ctx.strokeStyle = 'rgba(204, 251, 241, 0.72)'
  ctx.lineWidth = 4
  ctx.strokeRect(12, 12, 360, 296)

  ctx.fillStyle = '#f0fdfa'
  ctx.textAlign = 'center'
  ctx.font = 'bold 32px "Barlow Semi Condensed", sans-serif'
  ctx.fillText('VBAT DIVIDER', 192, 56)
  ctx.font = 'bold 22px "JetBrains Mono", monospace'
  ctx.fillStyle = '#99f6e4'
  ctx.fillText('100kΩ / 100kΩ', 192, 94)
  ctx.font = '600 18px "JetBrains Mono", monospace'
  ctx.fillStyle = '#fef08a'
  ctx.fillText('VOUT = VBAT / 2', 192, 266)

  ctx.textAlign = 'left'
  ctx.fillStyle = '#fdba74'
  ctx.fillText('VIN', 26, 124)
  ctx.fillStyle = '#cbd5e1'
  ctx.fillText('GND', 26, 214)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#5eead4'
  ctx.fillText('ADC0', 358, 168)
  return toTexture(c)
}

function buildHallDetentTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(384, 320)
  ctx.fillStyle = '#1e293b'
  ctx.fillRect(0, 0, 384, 320)
  ctx.strokeStyle = 'rgba(196, 181, 253, 0.75)'
  ctx.lineWidth = 4
  ctx.strokeRect(12, 12, 360, 296)

  ctx.fillStyle = '#f8fafc'
  ctx.textAlign = 'center'
  ctx.font = 'bold 30px "Barlow Semi Condensed", sans-serif'
  ctx.fillText('A3144 HALL DETENT', 192, 178)
  ctx.font = 'bold 20px "JetBrains Mono", monospace'
  ctx.fillStyle = '#c4b5fd'
  ctx.fillText('DIAL LOCK → GPIO3', 192, 224)

  ctx.font = 'bold 20px "JetBrains Mono", monospace'
  ctx.fillStyle = '#fca5a5'
  ctx.fillText('VCC', 84, 52)
  ctx.fillStyle = '#cbd5e1'
  ctx.fillText('GND', 192, 52)
  ctx.fillStyle = '#c4b5fd'
  ctx.fillText('OUT', 300, 52)
  return toTexture(c)
}

export function createGenuFlexTextures(): GenuFlexTextureBundle {
  const esp32C3Top = buildEsp32C3Texture()
  const esp32C3V1Top = buildEsp32C3V1Texture()
  const mpu6050ThighTop = buildMpu6050Texture('0x68', 'THIGH', false)
  const mpu6050ShinTop = buildMpu6050Texture('0x69', 'SHIN', true)
  const as5600Top = buildAs5600Texture()
  const tp4056Top = buildTp4056Texture()
  const buckBoostTop = buildBuckBoostTexture()
  const battery18650 = buildBattery18650Texture()
  const i2cHubTop = buildI2cHubTexture()
  const lipoPouchTop = buildLipoPouchTexture()
  const vbatDividerTop = buildVbatDividerTexture()
  const hallDetentTop = buildHallDetentTexture()
  const resistanceDial = buildResistanceDialTexture()
  const glowSprite = buildGlowSprite()

  const [oledCanvas, oledCtx] = makeCanvas(256, 136)
  const oledTexture = toTexture(oledCanvas)
  oledTexture.minFilter = THREE.LinearFilter
  oledTexture.magFilter = THREE.NearestFilter

  return {
    esp32C3Top,
    esp32C3V1Top,
    mpu6050ThighTop,
    mpu6050ShinTop,
    as5600Top,
    tp4056Top,
    buckBoostTop,
    battery18650,
    i2cHubTop,
    lipoPouchTop,
    vbatDividerTop,
    hallDetentTop,
    resistanceDial,
    oledCanvas,
    oledCtx,
    oledTexture,
    glowSprite,
    dispose() {
      esp32C3Top.dispose()
      esp32C3V1Top.dispose()
      mpu6050ThighTop.dispose()
      mpu6050ShinTop.dispose()
      as5600Top.dispose()
      tp4056Top.dispose()
      buckBoostTop.dispose()
      battery18650.dispose()
      i2cHubTop.dispose()
      lipoPouchTop.dispose()
      vbatDividerTop.dispose()
      hallDetentTop.dispose()
      resistanceDial.dispose()
      oledTexture.dispose()
      glowSprite.dispose()
    },
  }
}

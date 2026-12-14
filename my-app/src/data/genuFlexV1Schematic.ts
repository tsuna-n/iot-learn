/**
 * Verified Vector Engineering SVG Schematic for GENU-Flex V1 — 3D Wearable & Full IoT
 * Styled with Learn ESP32's native .sch-* CSS classes so it renders identically
 * inside both the draggable mini Schematic card and the expanded Schematic modal.
 */

import type { BuiltReferenceSchematic } from './referenceSchematicsEngine.d.ts'

export function buildGenuFlexV1Schematic(
  values: Record<string, unknown> = {},
  width = 480,
): BuiltReferenceSchematic {
  const targetHoldDeg = Number(values.targetHoldDeg ?? 60)
  const sampleHz = Number(values.sampleHz ?? 20)
  const w = Math.max(480, Math.min(560, width))
  const h = 586
  const ink = '#24324a'
  const red = '#d64a3a'
  const orange = '#ea7a28'
  const yellow = '#d69e18'
  const teal = '#26a586'
  const green = '#2fa066'
  const blue = '#2d70c4'
  const purple = '#825bc4'

  const gndSym = (x: number, y: number) =>
    `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 5}" stroke="${ink}" stroke-width="1.5" />` +
    `<line x1="${x - 6}" y1="${y + 5}" x2="${x + 6}" y2="${y + 5}" stroke="${ink}" stroke-width="1.5" />` +
    `<line x1="${x - 3.8}" y1="${y + 8.5}" x2="${x + 3.8}" y2="${y + 8.5}" stroke="${ink}" stroke-width="1.5" />` +
    `<line x1="${x - 1.6}" y1="${y + 11.5}" x2="${x + 1.6}" y2="${y + 11.5}" stroke="${ink}" stroke-width="1.5" />`

  const resH = (cx: number, cy: number, label: string) =>
    `<rect x="${cx - 14}" y="${cy - 4}" width="28" height="8" class="sch-bg" />` +
    `<polyline points="${cx - 14},${cy} ${cx - 11},${cy - 4} ${cx - 6},${cy + 4} ${cx - 1},${cy - 4} ${cx + 4},${cy + 4} ${cx + 9},${cy - 4} ${cx + 14},${cy}" fill="none" stroke="${ink}" stroke-width="1.45" stroke-linejoin="round" />` +
    `<text x="${cx}" y="${cy - 6}" text-anchor="middle" class="sch-m">${label}</text>`

  const svg = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="GENU-Flex V1 wearable engineering schematic">
    <!-- Top Power Circuit Banner -->
    <rect x="8" y="8" width="${w - 16}" height="74" rx="6" class="sch-group" />
    <text x="16" y="22" class="sch-g">POWER · Li-Po 3.7V POUCH → TP4056 → SWITCH → 3.3V BUCK-BOOST</text>

    <rect x="16" y="32" width="66" height="36" rx="4" class="sch-box" />
    <text x="49" y="47" text-anchor="middle" class="sch-b">Li-Po 3.7V</text>
    <text x="49" y="60" text-anchor="middle" class="sch-m">3.0–4.2V</text>

    <line x1="82" y1="43" x2="104" y2="43" stroke="${red}" stroke-width="1.8" />
    <line x1="82" y1="57" x2="104" y2="57" stroke="${ink}" stroke-width="1.5" />

    <rect x="104" y="32" width="72" height="36" rx="4" class="sch-box" />
    <text x="140" y="47" text-anchor="middle" class="sch-b">TP4056</text>
    <text x="140" y="60" text-anchor="middle" class="sch-m">USB-C Prot.</text>

    <line x1="176" y1="43" x2="196" y2="43" stroke="${red}" stroke-width="1.8" />
    <circle cx="199" cy="43" r="2.2" fill="${red}" />
    <line x1="199" y1="43" x2="219" y2="35" stroke="${ink}" stroke-width="1.6" />
    <circle cx="222" cy="43" r="2.2" fill="${orange}" />
    <text x="210" y="59" text-anchor="middle" class="sch-m">SWITCH</text>
    <line x1="222" y1="43" x2="246" y2="43" stroke="${orange}" stroke-width="1.8" />
    <line x1="176" y1="57" x2="246" y2="57" stroke="${ink}" stroke-width="1.5" />

    <rect x="246" y="32" width="92" height="36" rx="4" class="sch-box" />
    <text x="292" y="47" text-anchor="middle" class="sch-b">3.3V REG</text>
    <text x="292" y="60" text-anchor="middle" class="sch-m">Buck-Boost</text>

    <line x1="338" y1="43" x2="424" y2="43" stroke="${red}" stroke-width="2" />
    <text x="428" y="47" class="sch-pwr">3V3</text>
    <line x1="338" y1="57" x2="404" y2="57" stroke="${ink}" stroke-width="1.5" />
    <circle cx="370" cy="43" r="2" fill="${red}" />
    <line x1="370" y1="43" x2="370" y2="48" stroke="${ink}" stroke-width="1.3" />
    <line x1="364" y1="48" x2="376" y2="48" stroke="${ink}" stroke-width="1.6" />
    <line x1="364" y1="52" x2="376" y2="52" stroke="${ink}" stroke-width="1.6" />
    <line x1="370" y1="52" x2="370" y2="57" stroke="${ink}" stroke-width="1.3" />
    <text x="370" y="39" text-anchor="middle" class="sch-m">100µF+0.1µF</text>
    ${gndSym(404, 57)}

    <!-- ESP32-C3 Super Mini Left Block -->
    <rect x="8" y="92" width="102" height="484" rx="7" class="sch-esp" />
    <text x="16" y="112" class="sch-b sch-esp-name">ESP32-C3</text>
    <text x="16" y="126" class="sch-m">Super Mini (16p)</text>
    <text x="16" y="140" class="sch-m">${sampleHz} Hz · Hold ${targetHoldDeg}°</text>

    <!-- I2C Hub 4CH + 4 Devices Group -->
    <rect x="148" y="92" width="${w - 156}" height="190" rx="6" class="sch-group" />
    <text x="156" y="106" class="sch-g">I2C HUB 4CH (100 kHz · 0x68 / 0x69 / 0x36 / 0x3C)</text>

    <!-- GPIO4 SDA & GPIO5 SCL into I2C Hub -->
    <text x="102" y="133" text-anchor="end" class="sch-pin">GPIO 4 (SDA)</text>
    <circle cx="110" cy="130" r="2.4" fill="${orange}" />
    <line x1="110" y1="130" x2="156" y2="130" stroke="${orange}" stroke-width="1.9" />

    <text x="102" y="157" text-anchor="end" class="sch-pin">GPIO 5 (SCL)</text>
    <circle cx="110" cy="154" r="2.4" fill="${yellow}" />
    <line x1="110" y1="154" x2="156" y2="154" stroke="${yellow}" stroke-width="1.9" />

    <!-- I2C Hub 4CH Box -->
    <rect x="156" y="118" width="54" height="54" rx="4" class="sch-box" />
    <text x="183" y="139" text-anchor="middle" class="sch-b">I2C Hub</text>
    <text x="183" y="152" text-anchor="middle" class="sch-m">4CH 3.3V</text>
    <text x="183" y="164" text-anchor="middle" class="sch-m">IN→OUT</text>

    <!-- Hub Output Trunks -->
    <line x1="210" y1="130" x2="224" y2="130" stroke="${orange}" stroke-width="1.8" />
    <line x1="224" y1="124" x2="224" y2="246" stroke="${orange}" stroke-width="1.8" />
    <line x1="210" y1="154" x2="236" y2="154" stroke="${yellow}" stroke-width="1.8" />
    <line x1="236" y1="136" x2="236" y2="258" stroke="${yellow}" stroke-width="1.8" />

    ${[
      { y: 116, title: 'MPU6050 Thigh', sub: '0x68 · AD0 → GND', badge: 'AD0=GND', bCol: ink },
      { y: 156, title: 'MPU6050 Shin', sub: '0x69 · AD0 → 3.3V', badge: 'AD0=3V3', bCol: purple },
      { y: 196, title: 'AS5600 Rotary', sub: '0x36 · Dial 1–12', badge: 'DIR=GND', bCol: teal },
      { y: 236, title: 'OLED SSD1306', sub: '0x3C · 128×64 HUD', badge: '3.3V/GND', bCol: blue },
    ]
      .map(
        (dev) => `
      <circle cx="224" cy="${dev.y + 8}" r="2.1" fill="${orange}" />
      <line x1="224" y1="${dev.y + 8}" x2="250" y2="${dev.y + 8}" stroke="${orange}" stroke-width="1.5" />
      <circle cx="236" cy="${dev.y + 20}" r="2.1" fill="${yellow}" />
      <line x1="236" y1="${dev.y + 20}" x2="250" y2="${dev.y + 20}" stroke="${yellow}" stroke-width="1.5" />
      <rect x="250" y="${dev.y}" width="142" height="30" rx="4" class="sch-box" />
      <text x="258" y="${dev.y + 13}" class="sch-b">${dev.title}</text>
      <text x="258" y="${dev.y + 24}" class="sch-m">${dev.sub}</text>
      <rect x="398" y="${dev.y + 6}" width="66" height="18" rx="4" fill="#fff" stroke="${dev.bCol}" stroke-width="1.2" />
      <text x="431" y="${dev.y + 18}" text-anchor="middle" class="sch-m">${dev.badge}</text>
    `,
      )
      .join('')}

    <!-- VBAT Divider 100k/100k -> GPIO 0 -->
    <rect x="148" y="290" width="${w - 156}" height="58" rx="6" class="sch-group" />
    <text x="156" y="303" class="sch-g">VBAT DIVIDER 100kΩ / 100kΩ → ADC1_CH0 (1.50–2.10V SAFE)</text>
    <text x="102" y="337" text-anchor="end" class="sch-pin">GPIO 0</text>
    <circle cx="110" cy="334" r="2.4" fill="${teal}" />
    <polyline points="110,334 276,334 276,317" fill="none" stroke="${teal}" stroke-width="1.8" />
    <circle cx="276" cy="317" r="2.4" fill="${ink}" />
    <text x="158" y="321" class="sch-pwr">VBAT_IN</text>
    <line x1="204" y1="317" x2="276" y2="317" stroke="${red}" stroke-width="1.5" />
    ${resH(236, 317, '100 kΩ')}
    <line x1="276" y1="317" x2="386" y2="317" stroke="${ink}" stroke-width="1.5" />
    ${resH(326, 317, '100 kΩ')}
    ${gndSym(386, 317)}
    <text x="404" y="321" class="sch-m">VBAT / 2</text>

    <!-- Emergency Release Switch -> GPIO 2 -->
    <rect x="148" y="356" width="${w - 156}" height="48" rx="6" class="sch-group" />
    <text x="156" y="369" class="sch-g">EMERGENCY RELEASE SWITCH (INPUT_PULLUP · ACTIVE LOW)</text>
    <text x="102" y="388" text-anchor="end" class="sch-pin">GPIO 2</text>
    <circle cx="110" cy="385" r="2.4" fill="${red}" />
    <line x1="110" y1="385" x2="206" y2="385" stroke="${red}" stroke-width="1.8" />
    <circle cx="209" cy="385" r="2.1" fill="${ink}" />
    <circle cx="235" cy="385" r="2.1" fill="${ink}" />
    <line x1="209" y1="385" x2="233" y2="375" stroke="${red}" stroke-width="1.7" />
    <line x1="237" y1="385" x2="266" y2="385" stroke="${ink}" stroke-width="1.5" />
    ${gndSym(266, 385)}
    <text x="288" y="388" class="sch-m">E-Release Halt (Strapping: idle HIGH)</text>

    <!-- Hall Detent Lock Sensor A3144 -> GPIO 3 -->
    <rect x="148" y="412" width="${w - 156}" height="48" rx="6" class="sch-group" />
    <text x="156" y="425" class="sch-g">HALL DETENT SENSOR A3144 (12-LEVEL DIAL LOCK DETECT)</text>
    <text x="102" y="444" text-anchor="end" class="sch-pin">GPIO 3</text>
    <circle cx="110" cy="441" r="2.4" fill="${purple}" />
    <line x1="110" y1="441" x2="196" y2="441" stroke="${purple}" stroke-width="1.8" />
    <rect x="196" y="429" width="124" height="24" rx="4" class="sch-box" />
    <text x="258" y="444" text-anchor="middle" class="sch-b">A3144 Hall Detent</text>
    <line x1="320" y1="435" x2="346" y2="435" stroke="${red}" stroke-width="1.5" />
    <text x="350" y="438" class="sch-pwr">3V3</text>
    <line x1="320" y1="447" x2="346" y2="447" stroke="${ink}" stroke-width="1.5" />
    ${gndSym(346, 447)}
    <text x="380" y="444" class="sch-m">Dial Lock Check</text>

    <!-- Calibration Button -> GPIO 10 -->
    <rect x="148" y="468" width="${w - 156}" height="48" rx="6" class="sch-group" />
    <text x="156" y="481" class="sch-g">CALIBRATION BUTTON (INPUT_PULLUP · 50 ms DEBOUNCE)</text>
    <text x="102" y="500" text-anchor="end" class="sch-pin">GPIO 10</text>
    <circle cx="110" cy="497" r="2.4" fill="${blue}" />
    <line x1="110" y1="497" x2="206" y2="497" stroke="${blue}" stroke-width="1.8" />
    <circle cx="209" cy="497" r="2.1" fill="${ink}" />
    <circle cx="235" cy="497" r="2.1" fill="${ink}" />
    <line x1="208" y1="490" x2="236" y2="490" stroke="${ink}" stroke-width="1.6" />
    <line x1="222" y1="490" x2="222" y2="485" stroke="${ink}" stroke-width="1.6" />
    <line x1="237" y1="497" x2="266" y2="497" stroke="${ink}" stroke-width="1.5" />
    ${gndSym(266, 497)}
    <text x="288" y="500" class="sch-m">Zero 0° Knee Baseline</text>

    <!-- Status LED (220 Ohm) -> GPIO 6 -->
    <rect x="148" y="524" width="${w - 156}" height="52" rx="6" class="sch-group" />
    <text x="156" y="537" class="sch-g">STATUS LED STATE MACHINE (READY / CAL / RUN / E-STOP)</text>
    <text x="102" y="556" text-anchor="end" class="sch-pin">GPIO 6</text>
    <circle cx="110" cy="553" r="2.4" fill="${green}" />
    <line x1="110" y1="553" x2="268" y2="553" stroke="${green}" stroke-width="1.8" />
    ${resH(198, 553, '220 Ω')}
    <polygon points="268,547 268,559 280,553" fill="${green}" stroke="${ink}" stroke-width="1.2" />
    <line x1="280" y1="547" x2="280" y2="559" stroke="${ink}" stroke-width="1.5" />
    <line x1="280" y1="553" x2="314" y2="553" stroke="${ink}" stroke-width="1.5" />
    ${gndSym(314, 553)}
    <text x="334" y="557" class="sch-m">5mm Status LED</text>
  </svg>`

  return {
    svg,
    notes: [
      'I2C Hub 4CH (GPIO4 SDA / GPIO5 SCL @ 100 kHz) fans out cleanly to Thigh MPU6050 (0x68 AD0→GND), Shin MPU6050 (0x69 AD0→3.3V), AS5600 (0x36 DIR→GND), and OLED SSD1306 (0x3C).',
      'Power Safety: Li-Po 3.7V Pouch (3.0–4.2V) → Protected TP4056 → Slide Switch → 3.3V Buck-Boost. Never feed raw 4.2V directly to ESP32-C3 3V3 or GPIO; switch OFF while USB-C charging.',
      'VBAT Divider (100 kΩ / 100 kΩ) halves VBAT (1.50–2.10V) safely for GPIO0 ADC1_CH0 — always verify the divider GND connection so raw 4.2V never passes through.',
      'V1 Safety Interlocks: Emergency Release Switch on GPIO2 (active-LOW, keep idle HIGH during boot), Hall Detent A3144 on GPIO3 (verifies dial lock), Calibration Button on GPIO10, Status LED (220 Ω) on GPIO6.',
    ],
    w,
    h,
  }
}

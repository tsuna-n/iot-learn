/**
 * Verified Vector Engineering SVG Schematic for GENU-Flex — Smart Knee Rehabilitation
 * Styled with Learn ESP32's native .sch-* CSS classes so it renders identically
 * inside both the draggable mini Schematic card and the expanded Schematic modal.
 */

import type { BuiltReferenceSchematic } from './referenceSchematicsEngine.d.ts'

export function buildGenuFlexSchematic(
  values: Record<string, unknown> = {},
  width = 460,
): BuiltReferenceSchematic {
  const alphaPct = Number(values.alphaPct ?? 96)
  const sampleHz = Number(values.sampleHz ?? 20)
  const w = Math.max(460, Math.min(540, width))
  const h = 472
  const ink = '#24324a'
  const red = '#d64a3a'
  const orange = '#ea7a28'
  const yellow = '#d69e18'
  const teal = '#26a586'
  const green = '#2fa066'
  const blue = '#2d70c4'
  const purple = '#825bc4'

  const gndSym = (x: number, y: number) =>
    `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 6}" stroke="${ink}" stroke-width="1.5" />` +
    `<line x1="${x - 6.5}" y1="${y + 6}" x2="${x + 6.5}" y2="${y + 6}" stroke="${ink}" stroke-width="1.5" />` +
    `<line x1="${x - 4}" y1="${y + 9.5}" x2="${x + 4}" y2="${y + 9.5}" stroke="${ink}" stroke-width="1.5" />` +
    `<line x1="${x - 1.8}" y1="${y + 13}" x2="${x + 1.8}" y2="${y + 13}" stroke="${ink}" stroke-width="1.5" />`

  const resH = (cx: number, cy: number, label: string) =>
    `<rect x="${cx - 14}" y="${cy - 4}" width="28" height="8" class="sch-bg" />` +
    `<polyline points="${cx - 14},${cy} ${cx - 11},${cy - 4} ${cx - 6},${cy + 4} ${cx - 1},${cy - 4} ${cx + 4},${cy + 4} ${cx + 9},${cy - 4} ${cx + 14},${cy}" fill="none" stroke="${ink}" stroke-width="1.45" stroke-linejoin="round" />` +
    `<text x="${cx}" y="${cy - 6.5}" text-anchor="middle" class="sch-m">${label}</text>`

  const svg = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="GENU-Flex complete engineering schematic">
    <!-- Top Power Circuit Banner -->
    <rect x="8" y="8" width="${w - 16}" height="74" rx="6" class="sch-group" />
    <text x="16" y="22" class="sch-g">POWER CIRCUIT · 18650 → TP4056 (DW01A) → SWITCH → 3.3V BUCK-BOOST + CAPS</text>

    <rect x="16" y="32" width="60" height="36" rx="4" class="sch-box" />
    <text x="46" y="47" text-anchor="middle" class="sch-b">18650</text>
    <text x="46" y="60" text-anchor="middle" class="sch-m">3.0–4.2V</text>

    <line x1="76" y1="43" x2="100" y2="43" stroke="${red}" stroke-width="1.8" />
    <line x1="76" y1="57" x2="100" y2="57" stroke="${ink}" stroke-width="1.5" />

    <rect x="100" y="32" width="76" height="36" rx="4" class="sch-box" />
    <text x="138" y="47" text-anchor="middle" class="sch-b">TP4056</text>
    <text x="138" y="60" text-anchor="middle" class="sch-m">USB-C Prot.</text>

    <line x1="176" y1="43" x2="196" y2="43" stroke="${red}" stroke-width="1.8" />
    <circle cx="199" cy="43" r="2.2" fill="${red}" />
    <line x1="199" y1="43" x2="219" y2="35" stroke="${ink}" stroke-width="1.6" />
    <circle cx="222" cy="43" r="2.2" fill="${orange}" />
    <text x="210" y="59" text-anchor="middle" class="sch-m">ON/OFF</text>
    <line x1="222" y1="43" x2="246" y2="43" stroke="${orange}" stroke-width="1.8" />
    <line x1="176" y1="57" x2="246" y2="57" stroke="${ink}" stroke-width="1.5" />

    <rect x="246" y="32" width="88" height="36" rx="4" class="sch-box" />
    <text x="290" y="47" text-anchor="middle" class="sch-b">3.3V REG</text>
    <text x="290" y="60" text-anchor="middle" class="sch-m">Buck-Boost</text>

    <line x1="334" y1="43" x2="412" y2="43" stroke="${red}" stroke-width="2" />
    <text x="416" y="47" class="sch-pwr">3V3</text>
    <line x1="334" y1="57" x2="394" y2="57" stroke="${ink}" stroke-width="1.5" />
    <!-- 100uF + 0.1uF decoupling caps -->
    <circle cx="364" cy="43" r="2" fill="${red}" />
    <line x1="364" y1="43" x2="364" y2="48" stroke="${ink}" stroke-width="1.3" />
    <line x1="358" y1="48" x2="370" y2="48" stroke="${ink}" stroke-width="1.6" />
    <line x1="358" y1="52" x2="370" y2="52" stroke="${ink}" stroke-width="1.6" />
    <line x1="364" y1="52" x2="364" y2="57" stroke="${ink}" stroke-width="1.3" />
    <text x="364" y="39" text-anchor="middle" class="sch-m">100µF+0.1µF</text>
    ${gndSym(394, 57)}

    <!-- ESP32-C3 Super Mini Left Block -->
    <rect x="8" y="94" width="98" height="364" rx="7" class="sch-esp" />
    <text x="16" y="114" class="sch-b sch-esp-name">ESP32-C3</text>
    <text x="16" y="128" class="sch-m">Super Mini (16p)</text>
    <text x="16" y="143" class="sch-m">${sampleHz} Hz · α=${(alphaPct / 100).toFixed(2)}</text>

    <!-- Shared I2C Bus Group (4 Devices) -->
    <rect x="148" y="94" width="${w - 156}" height="186" rx="6" class="sch-group" />
    <text x="156" y="108" class="sch-g">SHARED I2C BUS (100 kHz · CHECK MODULE PULL-UPS FIRST)</text>

    <!-- SDA (GPIO4) and SCL (GPIO5) main horizontal + vertical trunks -->
    <text x="98" y="129" text-anchor="end" class="sch-pin">GPIO 4 (SDA)</text>
    <circle cx="106" cy="126" r="2.4" fill="${orange}" />
    <line x1="106" y1="126" x2="174" y2="126" stroke="${orange}" stroke-width="1.9" />
    <line x1="174" y1="126" x2="174" y2="262" stroke="${orange}" stroke-width="1.9" />

    <text x="98" y="151" text-anchor="end" class="sch-pin">GPIO 5 (SCL)</text>
    <circle cx="106" cy="148" r="2.4" fill="${yellow}" />
    <line x1="106" y1="148" x2="188" y2="148" stroke="${yellow}" stroke-width="1.9" />
    <line x1="188" y1="148" x2="188" y2="270" stroke="${yellow}" stroke-width="1.9" />

    ${[
      { y: 122, title: 'MPU6050 #1 (Thigh)', sub: '0x68 · AD0 → GND', badge: 'AD0=GND', bCol: ink },
      { y: 162, title: 'MPU6050 #2 (Shin)', sub: '0x69 · AD0 → 3.3V', badge: 'AD0=3V3', bCol: purple },
      { y: 202, title: 'AS5600 Rotary', sub: '0x36 · Magnet Dial 1–12', badge: 'DIR=GND', bCol: teal },
      { y: 242, title: 'OLED SSD1306 0.96"', sub: '0x3C · 128×64 Live HUD', badge: '3.3V/GND', bCol: blue },
    ]
      .map(
        (dev) => `
      <circle cx="174" cy="${dev.y + 8}" r="2.2" fill="${orange}" />
      <line x1="174" y1="${dev.y + 8}" x2="210" y2="${dev.y + 8}" stroke="${orange}" stroke-width="1.5" />
      <circle cx="188" cy="${dev.y + 20}" r="2.2" fill="${yellow}" />
      <line x1="188" y1="${dev.y + 20}" x2="210" y2="${dev.y + 20}" stroke="${yellow}" stroke-width="1.5" />
      <rect x="210" y="${dev.y}" width="154" height="30" rx="4" class="sch-box" />
      <text x="218" y="${dev.y + 13}" class="sch-b">${dev.title}</text>
      <text x="218" y="${dev.y + 24}" class="sch-m">${dev.sub}</text>
      <rect x="372" y="${dev.y + 6}" width="66" height="18" rx="4" fill="#fff" stroke="${dev.bCol}" stroke-width="1.2" />
      <text x="405" y="${dev.y + 18}" text-anchor="middle" class="sch-m">${dev.badge}</text>
    `,
      )
      .join('')}

    <!-- Calibration Push Button (GPIO3) -->
    <rect x="148" y="288" width="${w - 156}" height="48" rx="6" class="sch-group" />
    <text x="156" y="301" class="sch-g">CALIBRATION BUTTON (INPUT_PULLUP · 50 ms DEBOUNCE)</text>
    <text x="98" y="319" text-anchor="end" class="sch-pin">GPIO 3</text>
    <circle cx="106" cy="316" r="2.4" fill="${blue}" />
    <line x1="106" y1="316" x2="206" y2="316" stroke="${blue}" stroke-width="1.8" />
    <circle cx="209" cy="316" r="2.1" fill="${ink}" />
    <circle cx="235" cy="316" r="2.1" fill="${ink}" />
    <line x1="208" y1="309" x2="236" y2="309" stroke="${ink}" stroke-width="1.6" />
    <line x1="222" y1="309" x2="222" y2="304" stroke="${ink}" stroke-width="1.6" />
    <text x="292" y="319" class="sch-m">Zero Knee Baseline</text>
    <line x1="237" y1="316" x2="262" y2="316" stroke="${ink}" stroke-width="1.5" />
    ${gndSym(262, 316)}

    <!-- Status LED (GPIO6) -->
    <rect x="148" y="344" width="${w - 156}" height="48" rx="6" class="sch-group" />
    <text x="156" y="357" class="sch-g">STATUS LED STATE MACHINE (PWR / CAL / RUN / ERR)</text>
    <text x="98" y="375" text-anchor="end" class="sch-pin">GPIO 6</text>
    <circle cx="106" cy="372" r="2.4" fill="${green}" />
    <line x1="106" y1="372" x2="268" y2="372" stroke="${green}" stroke-width="1.8" />
    ${resH(198, 372, '220 Ω')}
    <polygon points="268,366 268,378 280,372" fill="${green}" stroke="${ink}" stroke-width="1.2" />
    <line x1="280" y1="366" x2="280" y2="378" stroke="${ink}" stroke-width="1.5" />
    <line x1="280" y1="372" x2="314" y2="372" stroke="${ink}" stroke-width="1.5" />
    ${gndSym(314, 372)}
    <text x="334" y="376" class="sch-m">5mm Status LED</text>

    <!-- Optional Battery Voltage Divider (GPIO0) -->
    <rect x="148" y="400" width="${w - 156}" height="62" rx="6" class="sch-group" />
    <text x="156" y="413" class="sch-g">OPTIONAL BATTERY MONITOR (VBAT/2 → ADC1_CH0 · 0–2.1V SAFE)</text>
    <text x="98" y="437" text-anchor="end" class="sch-pin">GPIO 0</text>
    <circle cx="106" cy="434" r="2.4" fill="${teal}" />
    <line x1="106" y1="434" x2="268" y2="434" stroke="${teal}" stroke-width="1.8" />
    <circle cx="268" cy="434" r="2.4" fill="${ink}" />
    <text x="168" y="438" class="sch-pwr">VBAT</text>
    <line x1="196" y1="434" x2="268" y2="434" stroke="${red}" stroke-width="1.5" />
    ${resH(232, 434, '100 kΩ')}
    <line x1="268" y1="434" x2="366" y2="434" stroke="${ink}" stroke-width="1.5" />
    ${resH(314, 434, '100 kΩ')}
    <line x1="366" y1="434" x2="394" y2="434" stroke="${ink}" stroke-width="1.5" />
    <text x="398" y="429" class="sch-m">+0.1µF</text>
    ${gndSym(394, 434)}
  </svg>`

  return {
    svg,
    notes: [
      'I2C Bus (GPIO4 SDA / GPIO5 SCL @ 100 kHz): Thigh MPU6050 AD0→GND (0x68), Shin MPU6050 AD0→3.3V (0x69), AS5600 (0x36), OLED SSD1306 (0x3C).',
      'Inspect on-board I2C pull-up resistors across all 4 breakout modules (4 × 10 kΩ = 2.5 kΩ parallel) before adding any external pull-ups.',
      'Power Safety: 18650 (3.0–4.2V) → Protected TP4056 → ON/OFF Switch → 3.3V Buck-Boost (≥600 mA). Never feed raw battery voltage directly to ESP32-C3 3V3 or operate while USB-C charging without a power-path circuit.',
      'Upstream GENU-Flex note: GPIO6/7 were example HX711 pins in optional profile 1; this dual-IMU build omits HX711 so GPIO6 safely drives the Status LED.',
    ],
    w,
    h,
  }
}

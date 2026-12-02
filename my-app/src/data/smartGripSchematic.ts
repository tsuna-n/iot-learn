/**
 * Verified Vector Engineering SVG Schematic for SmartGrip — Smart Hand Grip Trainer
 * Styled with Learn ESP32's native .sch-* CSS classes so it renders identically
 * inside both the draggable mini Schematic card and the expanded Schematic modal.
 */

import type { BuiltReferenceSchematic } from './referenceSchematicsEngine.d.ts'

export function buildSmartGripSchematic(
  values: Record<string, unknown> = {},
  width = 440,
): BuiltReferenceSchematic {
  const greenMin = Number(values.greenMin ?? 35)
  const redMin = Number(values.redMin ?? 80)
  const w = Math.max(440, Math.min(520, width))
  const h = 440
  const ink = '#24324a'
  const red = '#d64a3a'
  const orange = '#ea7a28'
  const yellow = '#d69e18'
  const teal = '#26a586'
  const green = '#2fa066'
  const blue = '#2d70c4'
  const purple = '#825bc4'

  const gndSym = (x: number, y: number) =>
    `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 7}" stroke="${ink}" stroke-width="1.5" />` +
    `<line x1="${x - 7}" y1="${y + 7}" x2="${x + 7}" y2="${y + 7}" stroke="${ink}" stroke-width="1.5" />` +
    `<line x1="${x - 4.5}" y1="${y + 10.5}" x2="${x + 4.5}" y2="${y + 10.5}" stroke="${ink}" stroke-width="1.5" />` +
    `<line x1="${x - 2}" y1="${y + 14}" x2="${x + 2}" y2="${y + 14}" stroke="${ink}" stroke-width="1.5" />`

  const resH = (cx: number, cy: number, label: string) =>
    `<rect x="${cx - 14}" y="${cy - 4}" width="28" height="8" class="sch-bg" />` +
    `<polyline points="${cx - 14},${cy} ${cx - 11},${cy - 4} ${cx - 6},${cy + 4} ${cx - 1},${cy - 4} ${cx + 4},${cy + 4} ${cx + 9},${cy - 4} ${cx + 14},${cy}" fill="none" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round" />` +
    `<text x="${cx}" y="${cy - 7}" text-anchor="middle" class="sch-m">${label}</text>`

  const svg = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="SmartGrip complete engineering schematic">
    <!-- Power Architecture Banner (Top) -->
    <rect x="8" y="8" width="${w - 16}" height="74" rx="6" class="sch-group" />
    <text x="16" y="22" class="sch-g">POWER CIRCUIT · 18650 → PROTECTED TP4056 → SWITCH → 3.3V BUCK-BOOST</text>
    <rect x="18" y="32" width="66" height="36" rx="4" class="sch-box" />
    <text x="51" y="48" text-anchor="middle" class="sch-b">18650</text>
    <text x="51" y="61" text-anchor="middle" class="sch-m">3.0–4.2V</text>

    <line x1="84" y1="43" x2="112" y2="43" stroke="${red}" stroke-width="1.8" />
    <line x1="84" y1="57" x2="112" y2="57" stroke="${ink}" stroke-width="1.5" />

    <rect x="112" y="32" width="84" height="36" rx="4" class="sch-box" />
    <text x="154" y="47" text-anchor="middle" class="sch-b">TP4056</text>
    <text x="154" y="61" text-anchor="middle" class="sch-m">USB-C + DW01A</text>

    <line x1="196" y1="43" x2="220" y2="43" stroke="${red}" stroke-width="1.8" />
    <!-- Slide Switch symbol -->
    <circle cx="223" cy="43" r="2.2" fill="${red}" />
    <line x1="223" y1="43" x2="244" y2="35" stroke="${ink}" stroke-width="1.7" />
    <circle cx="247" cy="43" r="2.2" fill="${orange}" />
    <text x="235" y="59" text-anchor="middle" class="sch-m">ON/OFF</text>
    <line x1="247" y1="43" x2="270" y2="43" stroke="${orange}" stroke-width="1.8" />
    <line x1="196" y1="57" x2="270" y2="57" stroke="${ink}" stroke-width="1.5" />

    <rect x="270" y="32" width="96" height="36" rx="4" class="sch-box" />
    <text x="318" y="47" text-anchor="middle" class="sch-b">3.3V REG</text>
    <text x="318" y="61" text-anchor="middle" class="sch-m">Buck-Boost</text>

    <line x1="366" y1="43" x2="404" y2="43" stroke="${red}" stroke-width="2" />
    <text x="408" y="47" class="sch-pwr">3V3</text>
    <line x1="366" y1="57" x2="394" y2="57" stroke="${ink}" stroke-width="1.5" />
    ${gndSym(394, 57)}

    <!-- ESP32-C3 Super Mini Block (Left) -->
    <rect x="8" y="96" width="98" height="332" rx="7" class="sch-esp" />
    <text x="18" y="116" class="sch-b sch-esp-name">ESP32-C3</text>
    <text x="18" y="130" class="sch-m">Super Mini (16p)</text>

    <!-- 3x FSR Voltage Dividers: 3.3V -> FSR -> ADC (GPIO0/1/3) -> 10k -> GND -->
    <rect x="148" y="96" width="284" height="104" rx="6" class="sch-group" />
    <text x="156" y="110" class="sch-g">3× FSR DIVIDERS (3.3V → FSR → ADC → 10 kΩ → GND)</text>
    ${[
      { y: 128, pin: 'GPIO 0', fsr: 'FSR1', col: orange },
      { y: 156, pin: 'GPIO 1', fsr: 'FSR2', col: yellow },
      { y: 184, pin: 'GPIO 3', fsr: 'FSR3', col: teal },
    ]
      .map(
        ({ y, pin, fsr, col }) => `
      <text x="98" y="${y + 3.5}" text-anchor="end" class="sch-pin">${pin}</text>
      <circle cx="106" cy="${y}" r="2.4" fill="${col}" />
      <line x1="106" y1="${y}" x2="262" y2="${y}" stroke="${col}" stroke-width="1.8" />
      <circle cx="262" cy="${y}" r="2.4" fill="${ink}" />
      <text x="172" y="${y + 3.5}" class="sch-pwr">+3V3</text>
      <line x1="196" y1="${y}" x2="210" y2="${y}" stroke="${red}" stroke-width="1.5" />
      <rect x="210" y="${y - 9}" width="38" height="18" rx="4" class="sch-box" />
      <text x="229" y="${y + 3.5}" text-anchor="middle" class="sch-m">${fsr}</text>
      <line x1="248" y1="${y}" x2="364" y2="${y}" stroke="${ink}" stroke-width="1.5" />
      ${resH(314, y, '10 kΩ')}
      <line x1="364" y1="${y}" x2="394" y2="${y}" stroke="${ink}" stroke-width="1.5" />
    `,
      )
      .join('')}
    <line x1="394" y1="128" x2="394" y2="196" stroke="${ink}" stroke-width="1.5" />
    ${gndSym(394, 196)}

    <!-- Common-Anode RGB LED + 3x 220 Ohm (GPIO4, 5, 6) -->
    <rect x="148" y="210" width="284" height="92" rx="6" class="sch-group" />
    <text x="156" y="224" class="sch-g">COMMON-ANODE RGB LED (ACTIVE-LOW PWM · ${greenMin}%/${redMin}%)</text>
    ${[
      { y: 242, pin: 'GPIO 4', lbl: 'R', col: red },
      { y: 266, pin: 'GPIO 5', lbl: 'G', col: green },
      { y: 290, pin: 'GPIO 6', lbl: 'B', col: blue },
    ]
      .map(
        ({ y, pin, lbl, col }) => `
      <text x="98" y="${y + 3.5}" text-anchor="end" class="sch-pin">${pin}</text>
      <circle cx="106" cy="${y}" r="2.4" fill="${col}" />
      <line x1="106" y1="${y}" x2="310" y2="${y}" stroke="${col}" stroke-width="1.8" />
      ${resH(200, y, '220 Ω')}
      <polygon points="274,${y - 6} 274,${y + 6} 262,${y}" fill="${col}" stroke="${ink}" stroke-width="1.2" />
      <line x1="262" y1="${y - 6}" x2="262" y2="${y + 6}" stroke="${ink}" stroke-width="1.4" />
      <text x="292" y="${y + 3.5}" class="sch-m">${lbl}</text>
    `,
      )
      .join('')}
    <line x1="310" y1="242" x2="310" y2="290" stroke="${red}" stroke-width="1.8" />
    <line x1="310" y1="266" x2="354" y2="266" stroke="${red}" stroke-width="1.8" />
    <text x="358" y="270" class="sch-pwr">+3.3V CA</text>

    <!-- Motor Low-Side AO3400 MOSFET + 1N5819 Flyback (GPIO7) -->
    <rect x="148" y="310" width="284" height="72" rx="6" class="sch-group" />
    <text x="156" y="324" class="sch-g">AO3400 N-MOSFET + 1N5819 FLYBACK + 3V COIN MOTOR</text>
    <text x="98" y="348" text-anchor="end" class="sch-pin">GPIO 7</text>
    <circle cx="106" cy="345" r="2.4" fill="${purple}" />
    <line x1="106" y1="345" x2="232" y2="345" stroke="${purple}" stroke-width="1.8" />
    ${resH(174, 345, '100 Ω')}
    <!-- 100k Gate Pull-Down -->
    <circle cx="212" cy="345" r="2.2" fill="${ink}" />
    <line x1="212" y1="345" x2="212" y2="365" stroke="${ink}" stroke-width="1.4" />
    <text x="197" y="366" text-anchor="end" class="sch-m">100kΩ</text>
    ${gndSym(212, 365)}
    <!-- AO3400 Box -->
    <rect x="232" y="330" width="58" height="32" rx="4" class="sch-box" />
    <text x="261" y="344" text-anchor="middle" class="sch-b">AO3400</text>
    <text x="261" y="356" text-anchor="middle" class="sch-m">G · D · S</text>
    ${gndSym(261, 362)}
    <!-- Drain -> Coin Motor (-) & 1N5819 Anode -> +3.3V -->
    <line x1="290" y1="345" x2="328" y2="345" stroke="${blue}" stroke-width="1.8" />
    <circle cx="344" cy="345" r="13" fill="#fff" stroke="${ink}" stroke-width="1.6" />
    <text x="344" y="349" text-anchor="middle" class="sch-b">M</text>
    <text x="344" y="370" text-anchor="middle" class="sch-m">3V Coin</text>
    <line x1="357" y1="345" x2="386" y2="345" stroke="${red}" stroke-width="1.8" />
    <text x="390" y="349" class="sch-pwr">+3.3V</text>
    <!-- Parallel 1N5819 Flyback (Cathode to +3.3V) -->
    <polyline points="318,345 318,329 370,329 370,345" fill="none" stroke="${ink}" stroke-width="1.3" />
    <polygon points="339,324 339,334 349,329" fill="#d8dee6" stroke="${ink}" stroke-width="1.2" />
    <line x1="349" y1="324" x2="349" y2="334" stroke="${ink}" stroke-width="1.8" />
    <text x="344" y="322" text-anchor="middle" class="sch-m">1N5819 (K→+)</text>

    <!-- Calibration Button (GPIO10) -->
    <text x="98" y="408" text-anchor="end" class="sch-pin">GPIO 10</text>
    <circle cx="106" cy="405" r="2.4" fill="${blue}" />
    <line x1="106" y1="405" x2="188" y2="405" stroke="${blue}" stroke-width="1.8" />
    <circle cx="191" cy="405" r="2" fill="${ink}" />
    <circle cx="215" cy="405" r="2" fill="${ink}" />
    <line x1="189" y1="398" x2="217" y2="398" stroke="${ink}" stroke-width="1.6" />
    <line x1="203" y1="398" x2="203" y2="393" stroke="${ink}" stroke-width="1.6" />
    <text x="203" y="421" text-anchor="middle" class="sch-m">Calib Tactile (INPUT_PULLUP)</text>
    <line x1="217" y1="405" x2="246" y2="405" stroke="${ink}" stroke-width="1.5" />
    ${gndSym(246, 405)}
  </svg>`

  return {
    svg,
    notes: [
      'Each FSR uses an independent 3.3V → FSR → ADC → 10 kΩ → GND voltage divider (GPIO0, GPIO1, GPIO3 — skipping strapping GPIO2).',
      'Common-Anode RGB LED ties its longest pin (+) to 3.3 V; R, G, and B cathodes each use a dedicated 220 Ω resistor to GPIO4, GPIO5, and GPIO6 (active-LOW PWM).',
      'Motor protection: GPIO7 → 100 Ω → AO3400 Gate (100 kΩ Gate→GND pull-down), Source → GND, Drain → Motor (−), Motor (+) → regulated 3.3 V, 1N5819 flyback diode cathode toward +3.3 V.',
      'Power safety: Never connect raw 18650 voltage (4.2 V) directly to 3V3, and turn the Slide Switch OFF when charging via standard TP4056 (no load-sharing power path).',
    ],
    w,
    h,
  }
}

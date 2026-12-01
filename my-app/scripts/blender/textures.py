"""
High-resolution SVG -> PNG PBR silkscreen & surface texture generator for Learn ESP32 CAD models.
Uses rsvg-convert for crisp anti-aliased typography and vector PCB artwork.
License: MIT
"""

import os
import subprocess
import tempfile

TEXTURE_DIR = os.path.join(os.path.dirname(__file__), "_textures")


def render_svg_to_png(svg_content: str, out_path: str, width: int, height: int) -> str:
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with tempfile.NamedTemporaryFile("w", suffix=".svg", delete=False, encoding="utf-8") as tmp:
        tmp.write(svg_content)
        tmp_path = tmp.name
    try:
        subprocess.run(
            ["rsvg-convert", "-w", str(width), "-h", str(height), tmp_path, "-o", out_path],
            check=True,
        )
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)
    return out_path


def generate_esp32_pcb_texture() -> str:
    """2048x1024 matte dark ESP32 DevKit v1 PCB top silkscreen + copper traces + gold pads."""
    W, H = 2048, 1024
    # Exact match to esp32Pinout.ts: width=5.5 (-2.75..+2.75), depth=2.72 (-1.36..+1.36)
    def px_x(x: float) -> float:
        return ((x + 2.75) / 5.5) * W

    def px_z(z: float) -> float:
        return ((z + 1.36) / 2.72) * H

    left_labels = ["EN", "VP", "VN", "D34", "D35", "D32", "D33", "D25", "D26", "D27", "D14", "D12", "D13", "GND", "VIN"]
    right_labels = ["D23", "D22", "TX0", "RX0", "D21", "D19", "D18", "D5", "TX2", "RX2", "D4", "D0", "D2", "D15", "3V3"]

    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
        '<defs>',
        '<linearGradient id="pcbGrad" x1="0" y1="0" x2="1" y2="1">',
        '<stop offset="0%" stop-color="#1b2229"/>',
        '<stop offset="50%" stop-color="#151b21"/>',
        '<stop offset="100%" stop-color="#12171d"/>',
        '</linearGradient>',
        '<pattern id="weave" width="16" height="16" patternUnits="userSpaceOnUse">',
        '<path d="M0 8 H16 M8 0 V16" stroke="#ffffff" stroke-opacity="0.018" stroke-width="1"/>',
        '</pattern>',
        '</defs>',
        f'<rect width="{W}" height="{H}" fill="url(#pcbGrad)"/>',
        f'<rect width="{W}" height="{H}" fill="url(#weave)"/>',
        # Outer white silkscreen border
        f'<rect x="24" y="20" width="{W-48}" height="{H-40}" rx="28" fill="none" stroke="#d9dde2" stroke-opacity="0.28" stroke-width="3"/>',
    ]

    # Decorative realistic copper routing traces under soldermask
    for row in range(15):
        x = -1.95 + row * 0.278
        sx = px_x(x)
        # Front side traces heading inward toward module
        y_front = px_z(1.12)
        y_mid_f = px_z(0.68 - (row % 3) * 0.06)
        parts.append(
            f'<path d="M {sx:.1f} {y_front:.1f} L {sx:.1f} {y_mid_f:.1f} L {min(sx+110, 1500):.1f} {y_mid_f-40:.1f}" '
            f'fill="none" stroke="#28353f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
        )
        # Back side traces heading inward toward module
        y_back = px_z(-1.12)
        y_mid_b = px_z(-0.68 + (row % 3) * 0.06)
        parts.append(
            f'<path d="M {sx:.1f} {y_back:.1f} L {sx:.1f} {y_mid_b:.1f} L {min(sx+110, 1500):.1f} {y_mid_b+40:.1f}" '
            f'fill="none" stroke="#28353f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
        )

    # Gold ENIG pads + crisp white silkscreen pin labels for all 30 pins
    for row in range(15):
        x = -1.95 + row * 0.278
        sx = px_x(x)

        # Left/Front row (z = +1.12)
        sy_l = px_z(1.12)
        parts.append(f'<circle cx="{sx:.1f}" cy="{sy_l:.1f}" r="22" fill="#cfa446"/>')
        parts.append(f'<circle cx="{sx:.1f}" cy="{sy_l:.1f}" r="11" fill="#101418"/>')
        parts.append(
            f'<text x="{sx:.1f}" y="{sy_l - 42:.1f}" fill="#f2efe8" font-family="JetBrains Mono, DejaVu Sans Mono, monospace" '
            f'font-weight="700" font-size="26" text-anchor="middle" transform="rotate(-90 {sx:.1f} {sy_l - 42:.1f})">{left_labels[row]}</text>'
        )

        # Right/Back row (z = -1.12)
        sy_r = px_z(-1.12)
        parts.append(f'<circle cx="{sx:.1f}" cy="{sy_r:.1f}" r="22" fill="#cfa446"/>')
        parts.append(f'<circle cx="{sx:.1f}" cy="{sy_r:.1f}" r="11" fill="#101418"/>')
        parts.append(
            f'<text x="{sx:.1f}" y="{sy_r + 56:.1f}" fill="#f2efe8" font-family="JetBrains Mono, DejaVu Sans Mono, monospace" '
            f'font-weight="700" font-size="26" text-anchor="middle" transform="rotate(-90 {sx:.1f} {sy_r + 56:.1f})">{right_labels[row]}</text>'
        )

    # Four corner mounting holes with gold annular rings
    for mx, mz in [(-2.48, -1.10), (-2.48, 1.10), (2.48, -1.10), (2.48, 1.10)]:
        cx, cy = px_x(mx), px_z(mz)
        parts.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="36" fill="#c99f44"/>')
        parts.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="22" fill="#0d1115"/>')

    # Silkscreen board title & component callouts
    tx, ty = px_x(-0.28), px_z(0.02)
    parts.append(
        f'<text x="{tx:.1f}" y="{ty:.1f}" fill="#f4f1ea" font-family="DejaVu Sans, sans-serif" '
        f'font-weight="700" font-size="34" letter-spacing="2" text-anchor="middle" transform="rotate(-90 {tx:.1f} {ty:.1f})">ESP32 DEVKIT V1</text>'
    )
    # EN & BOOT button labels
    parts.append(
        f'<text x="{px_x(-2.08):.1f}" y="{px_z(0.42):.1f}" fill="#e6e2d8" font-family="JetBrains Mono, monospace" '
        f'font-weight="700" font-size="24" text-anchor="middle">EN</text>'
    )
    parts.append(
        f'<text x="{px_x(-2.08):.1f}" y="{px_z(-0.38):.1f}" fill="#e6e2d8" font-family="JetBrains Mono, monospace" '
        f'font-weight="700" font-size="24" text-anchor="middle">BOOT</text>'
    )
    # PWR & IO2 LED labels
    parts.append(
        f'<text x="{px_x(-1.92):.1f}" y="{px_z(0.14):.1f}" fill="#f8b4a8" font-family="JetBrains Mono, monospace" '
        f'font-weight="700" font-size="20" text-anchor="middle">PWR</text>'
    )
    parts.append(
        f'<text x="{px_x(-1.35):.1f}" y="{px_z(-0.40):.1f}" fill="#93c5fd" font-family="JetBrains Mono, monospace" '
        f'font-weight="700" font-size="20" text-anchor="middle">IO2</text>'
    )

    # Gold PCB serpentine Wi-Fi antenna trace on right end (x = +1.94 .. +2.64)
    ax0 = px_x(1.98)
    ax1 = px_x(2.60)
    ay_top = px_z(-0.74)
    ay_bot = px_z(0.74)
    # Dark RF keepout zone
    parts.append(
        f'<rect x="{px_x(1.90):.1f}" y="{px_z(-0.84):.1f}" width="{px_x(2.68)-px_x(1.90):.1f}" '
        f'height="{px_z(0.84)-px_z(-0.84):.1f}" rx="10" fill="#12171c" stroke="#2c3640" stroke-width="3"/>'
    )
    # Accurate meander serpentine trace in gold
    step_y = (ay_bot - ay_top) / 6.0
    d = f"M {ax0:.1f} {ay_bot:.1f} "
    for i in range(6):
        y0 = ay_bot - i * step_y
        y1 = y0 - step_y * 0.5
        y2 = y0 - step_y
        if i % 2 == 0:
            d += f"L {ax1:.1f} {y0:.1f} L {ax1:.1f} {y1:.1f} L {ax0 + 36:.1f} {y1:.1f} L {ax0 + 36:.1f} {y2:.1f} "
        else:
            d += f"L {ax1:.1f} {y0:.1f} L {ax1:.1f} {y1:.1f} L {ax0 + 36:.1f} {y1:.1f} L {ax0 + 36:.1f} {y2:.1f} "
    d += f"L {ax1:.1f} {ay_top:.1f}"
    parts.append(f'<path d="{d}" fill="none" stroke="#d8b050" stroke-width="18" stroke-linecap="square" stroke-linejoin="miter"/>')

    # Small copper vias scattered near IC/regulator
    for vx, vz in [(-1.0, 0.3), (-0.8, -0.25), (-1.1, -0.55), (-1.65, -0.35), (-0.65, 0.48), (-1.45, 0.52)]:
        parts.append(f'<circle cx="{px_x(vx):.1f}" cy="{px_z(vz):.1f}" r="9" fill="#c79e43"/>')
        parts.append(f'<circle cx="{px_x(vx):.1f}" cy="{px_z(vz):.1f}" r="4" fill="#0d1115"/>')

    parts.append("</svg>")
    return render_svg_to_png("\n".join(parts), os.path.join(TEXTURE_DIR, "esp32_pcb_top.png"), W, H)


def generate_esp32_shield_texture() -> str:
    """1024x1024 brushed aluminum ESP32-WROOM-32 RF shield top texture with laser-etched markings."""
    W, H = 1024, 1024
    lines = []
    for y in range(0, H, 4):
        op = 0.03 + (y % 12) * 0.004
        lines.append(f'<line x1="0" y1="{y}" x2="{W}" y2="{y}" stroke="#ffffff" stroke-opacity="{op:.3f}" stroke-width="2"/>')

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="alum" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#d5dbe0"/>
      <stop offset="50%" stop-color="#c3cad0"/>
      <stop offset="100%" stop-color="#b4bcc3"/>
    </linearGradient>
  </defs>
  <rect width="{W}" height="{H}" fill="url(#alum)"/>
  {''.join(lines)}
  <rect x="28" y="28" width="{W-56}" height="{H-56}" rx="20" fill="none" stroke="#8a939c" stroke-width="5"/>
  <!-- Wi-Fi / Espressif style emblem -->
  <g transform="translate(512, 265)" fill="none" stroke="#47515c" stroke-width="18" stroke-linecap="round">
    <path d="M -110 -10 A 150 150 0 0 1 110 -10"/>
    <path d="M -72 30 A 100 100 0 0 1 72 30"/>
    <path d="M -36 70 A 52 52 0 0 1 36 70"/>
    <circle cx="0" cy="108" r="14" fill="#47515c" stroke="none"/>
  </g>
  <text x="512" y="495" fill="#3a434d" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="112" text-anchor="middle" letter-spacing="4">ESP32</text>
  <text x="512" y="575" fill="#4e5863" font-family="JetBrains Mono, monospace" font-weight="700" font-size="56" text-anchor="middle" letter-spacing="3">WROOM-32</text>
  <text x="512" y="680" fill="#5b6570" font-family="DejaVu Sans, sans-serif" font-weight="600" font-size="34" text-anchor="middle">Wi-Fi · BT · BLE  2.4 GHz</text>
  <text x="512" y="750" fill="#636d78" font-family="JetBrains Mono, monospace" font-size="28" text-anchor="middle">FCC ID: 2AC7Z-ESPWROOM32</text>
  <text x="512" y="805" fill="#636d78" font-family="JetBrains Mono, monospace" font-size="26" text-anchor="middle">DUAL CORE 240 MHz · 4 MB FLASH</text>
  <rect x="442" y="850" width="140" height="68" rx="8" fill="none" stroke="#5b6570" stroke-width="5"/>
  <text x="512" y="898" fill="#5b6570" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="42" text-anchor="middle">CE</text>
</svg>'''
    return render_svg_to_png(svg, os.path.join(TEXTURE_DIR, "esp32_shield_top.png"), W, H)


def generate_breadboard_top_texture() -> str:
    """2048x1024 crisp molded ABS solderless breadboard top plate with rails, row letters, and col numbers."""
    W, H = 2048, 1024
    # Exact match to componentRegistry.ts: width=8.2 (-4.1..+4.1), depth=4.4 (-2.2..+2.2)
    def px_x(x: float) -> float:
        return ((x + 4.1) / 8.2) * W

    def px_z(z: float) -> float:
        return ((z + 2.2) / 4.4) * H

    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
        f'<rect width="{W}" height="{H}" fill="#f6f1e5"/>',
        # Subtle panel seams separating power rails from terminal strips
        f'<line x1="20" y1="{px_z(-1.26):.1f}" x2="{W-20}" y2="{px_z(-1.26):.1f}" stroke="#d8cebc" stroke-width="4"/>',
        f'<line x1="20" y1="{px_z(1.56):.1f}" x2="{W-20}" y2="{px_z(1.56):.1f}" stroke="#d8cebc" stroke-width="4"/>',
        # Center DIP trench subtle shading
        f'<rect x="30" y="{px_z(0.06):.1f}" width="{W-60}" height="{px_z(0.26)-px_z(0.06):.1f}" rx="8" fill="#e5dccb"/>',
        # Top power rail stripes (blue -, red +)
        f'<line x1="{px_x(-3.82):.1f}" y1="{px_z(-1.96):.1f}" x2="{px_x(3.82):.1f}" y2="{px_z(-1.96):.1f}" stroke="#2b6cb0" stroke-width="9" stroke-linecap="round"/>',
        f'<line x1="{px_x(-3.82):.1f}" y1="{px_z(-1.34):.1f}" x2="{px_x(3.82):.1f}" y2="{px_z(-1.34):.1f}" stroke="#d64236" stroke-width="9" stroke-linecap="round"/>',
        # Bottom power rail stripes (red +, blue -)
        f'<line x1="{px_x(-3.82):.1f}" y1="{px_z(1.57):.1f}" x2="{px_x(3.82):.1f}" y2="{px_z(1.57):.1f}" stroke="#d64236" stroke-width="9" stroke-linecap="round"/>',
        f'<line x1="{px_x(-3.82):.1f}" y1="{px_z(2.11):.1f}" x2="{px_x(3.82):.1f}" y2="{px_z(2.11):.1f}" stroke="#2b6cb0" stroke-width="9" stroke-linecap="round"/>',
    ]

    # Polarity + / - symbols on left and right ends
    for sx in [px_x(-3.94), px_x(3.94)]:
        parts.append(f'<text x="{sx:.1f}" y="{px_z(-1.76)+9:.1f}" fill="#2b6cb0" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="30" text-anchor="middle">−</text>')
        parts.append(f'<text x="{sx:.1f}" y="{px_z(-1.50)+9:.1f}" fill="#d64236" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="28" text-anchor="middle">+</text>')
        parts.append(f'<text x="{sx:.1f}" y="{px_z(1.74)+9:.1f}" fill="#d64236" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="28" text-anchor="middle">+</text>')
        parts.append(f'<text x="{sx:.1f}" y="{px_z(2.00)+9:.1f}" fill="#2b6cb0" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="30" text-anchor="middle">−</text>')

    # Row letters a..e and f..j on both ends
    row_z_map = {
        "a": -1.08, "b": -0.82, "c": -0.56, "d": -0.30, "e": -0.04,
        "f": 0.36, "g": 0.62, "h": 0.88, "i": 1.14, "j": 1.40,
    }
    for letter, z in row_z_map.items():
        for sx in [px_x(-3.93), px_x(3.93)]:
            parts.append(
                f'<text x="{sx:.1f}" y="{px_z(z)+8:.1f}" fill="#7c7365" font-family="JetBrains Mono, monospace" '
                f'font-weight="700" font-size="22" text-anchor="middle">{letter}</text>'
            )

    # Column numbers 1, 5, 10, 15, 20, 25, 30
    for col in [1, 5, 10, 15, 20, 25, 30]:
        x = -3.7 + (col - 1) * 0.255
        sx = px_x(x)
        parts.append(
            f'<text x="{sx:.1f}" y="{px_z(-1.20)+6:.1f}" fill="#7c7365" font-family="JetBrains Mono, monospace" '
            f'font-weight="700" font-size="20" text-anchor="middle">{col}</text>'
        )
        parts.append(
            f'<text x="{sx:.1f}" y="{px_z(1.52)+6:.1f}" fill="#7c7365" font-family="JetBrains Mono, monospace" '
            f'font-weight="700" font-size="20" text-anchor="middle">{col}</text>'
        )

    # Draw recessed chamfered tie-point sockets (420 holes) cleanly in texture for crisp AO & zero Z-fighting
    all_rows = [
        -1.78, -1.52,
        -1.08, -0.82, -0.56, -0.30, -0.04,
        0.36, 0.62, 0.88, 1.14, 1.40,
        1.72, 1.98,
    ]
    for col in range(1, 31):
        x = -3.7 + (col - 1) * 0.255
        sx = px_x(x)
        for z in all_rows:
            sy = px_z(z)
            # Outer chamfer ring
            parts.append(f'<rect x="{sx-13:.1f}" y="{sy-13:.1f}" width="26" height="26" rx="4" fill="#d8cebc"/>')
            # Inner dark socket
            parts.append(f'<rect x="{sx-9:.1f}" y="{sy-9:.1f}" width="18" height="18" rx="2" fill="#2c2924"/>')
            # Tiny metallic spring clip glint inside socket
            parts.append(f'<rect x="{sx-5:.1f}" y="{sy-2:.1f}" width="10" height="4" fill="#8f8674"/>')

    parts.append("</svg>")
    return render_svg_to_png("\n".join(parts), os.path.join(TEXTURE_DIR, "breadboard_top.png"), W, H)


def generate_hcsr04_texture() -> str:
    """1024x512 HC-SR04 blue PCB front silkscreen."""
    W, H = 1024, 512
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
  <rect width="{W}" height="{H}" fill="#1e569b"/>
  <rect x="16" y="16" width="{W-32}" height="{H-32}" rx="18" fill="none" stroke="#dbeafe" stroke-opacity="0.7" stroke-width="5"/>
  <!-- Corner mounting holes -->
  <circle cx="54" cy="54" r="22" fill="#cfa446"/><circle cx="54" cy="54" r="12" fill="#101820"/>
  <circle cx="{W-54}" cy="54" r="22" fill="#cfa446"/><circle cx="{W-54}" cy="54" r="12" fill="#101820"/>
  <circle cx="54" cy="{H-54}" r="22" fill="#cfa446"/><circle cx="54" cy="{H-54}" r="12" fill="#101820"/>
  <circle cx="{W-54}" cy="{H-54}" r="22" fill="#cfa446"/><circle cx="{W-54}" cy="{H-54}" r="12" fill="#101820"/>
  <!-- Transducer rings -->
  <circle cx="240" cy="256" r="185" fill="none" stroke="#eff6ff" stroke-width="6"/>
  <circle cx="{W-240}" cy="256" r="185" fill="none" stroke="#eff6ff" stroke-width="6"/>
  <text x="512" y="135" fill="#ffffff" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="44" text-anchor="middle">HC-SR04</text>
  <text x="120" y="468" fill="#ffffff" font-family="JetBrains Mono, monospace" font-weight="700" font-size="42" text-anchor="middle">T</text>
  <text x="{W-120}" y="468" fill="#ffffff" font-family="JetBrains Mono, monospace" font-weight="700" font-size="42" text-anchor="middle">R</text>
  <text x="512" y="458" fill="#e0f2fe" font-family="JetBrains Mono, monospace" font-weight="700" font-size="30" text-anchor="middle">VCC  Trig  Echo  GND</text>
</svg>'''
    return render_svg_to_png(svg, os.path.join(TEXTURE_DIR, "hcsr04_pcb_front.png"), W, H)


def generate_l298n_texture() -> str:
    """1024x1024 L298N red PCB top silkscreen."""
    W, H = 1024, 1024
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
  <rect width="{W}" height="{H}" fill="#b82e26"/>
  <rect x="20" y="20" width="{W-40}" height="{H-40}" rx="20" fill="none" stroke="#fde8e8" stroke-opacity="0.7" stroke-width="5"/>
  <circle cx="66" cy="66" r="28" fill="#cfa446"/><circle cx="66" cy="66" r="15" fill="#181212"/>
  <circle cx="{W-66}" cy="66" r="28" fill="#cfa446"/><circle cx="{W-66}" cy="66" r="15" fill="#181212"/>
  <circle cx="66" cy="{H-66}" r="28" fill="#cfa446"/><circle cx="66" cy="{H-66}" r="15" fill="#181212"/>
  <circle cx="{W-66}" cy="{H-66}" r="28" fill="#cfa446"/><circle cx="{W-66}" cy="{H-66}" r="15" fill="#181212"/>
  <text x="512" y="130" fill="#ffffff" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="56" text-anchor="middle">L298N DUAL H-BRIDGE</text>
  <text x="260" y="925" fill="#fef2f2" font-family="JetBrains Mono, monospace" font-weight="700" font-size="34" text-anchor="middle">+12V  GND  +5V</text>
  <text x="720" y="925" fill="#fef2f2" font-family="JetBrains Mono, monospace" font-weight="700" font-size="32" text-anchor="middle">ENA IN1 IN2 IN3 IN4 ENB</text>
</svg>'''
    return render_svg_to_png(svg, os.path.join(TEXTURE_DIR, "l298n_pcb_top.png"), W, H)


def generate_relay_texture() -> str:
    """1024x768 5V Relay module PCB top silkscreen."""
    W, H = 1024, 768
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
  <rect width="{W}" height="{H}" fill="#184a5e"/>
  <rect x="18" y="18" width="{W-36}" height="{H-36}" rx="18" fill="none" stroke="#e0f2fe" stroke-opacity="0.65" stroke-width="5"/>
  <circle cx="58" cy="58" r="24" fill="#cfa446"/><circle cx="58" cy="58" r="13" fill="#0d1b22"/>
  <circle cx="{W-58}" cy="58" r="24" fill="#cfa446"/><circle cx="{W-58}" cy="58" r="13" fill="#0d1b22"/>
  <circle cx="58" cy="{H-58}" r="24" fill="#cfa446"/><circle cx="58" cy="{H-58}" r="13" fill="#0d1b22"/>
  <circle cx="{W-58}" cy="{H-58}" r="24" fill="#cfa446"/><circle cx="{W-58}" cy="{H-58}" r="13" fill="#0d1b22"/>
  <text x="512" y="110" fill="#ffffff" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="44" text-anchor="middle">5V RELAY MODULE</text>
  <text x="155" y="705" fill="#e0f2fe" font-family="JetBrains Mono, monospace" font-weight="700" font-size="34" text-anchor="middle">VCC GND IN</text>
  <text x="865" y="705" fill="#e0f2fe" font-family="JetBrains Mono, monospace" font-weight="700" font-size="34" text-anchor="middle">NO COM NC</text>
</svg>'''
    return render_svg_to_png(svg, os.path.join(TEXTURE_DIR, "relay_pcb_top.png"), W, H)


def generate_all_textures() -> dict[str, str]:
    return {
        "esp32_pcb_top": generate_esp32_pcb_texture(),
        "esp32_shield_top": generate_esp32_shield_texture(),
        "breadboard_top": generate_breadboard_top_texture(),
        "hcsr04_pcb_front": generate_hcsr04_texture(),
        "l298n_pcb_top": generate_l298n_texture(),
        "relay_pcb_top": generate_relay_texture(),
    }


if __name__ == "__main__":
    out = generate_all_textures()
    for k, v in out.items():
        print(f"[TEX] {k}: {v} ({os.path.getsize(v)/1024:.1f} KB)")

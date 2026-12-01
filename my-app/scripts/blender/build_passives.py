"""
Blender 4.5 CAD generators for passive electronic components:
  - Axial 1/4W resistors (220, 330, 10k) with authentic dogbone lathe profile & 4 color bands
  - Photoresistor (LDR) with ceramic disc & copper serpentine track
  - Rotary Potentiometer base with metallic threaded bushing, hex nut & 3 pins
  - Passive Piezo Buzzer with acoustic port & visible brass diaphragm
Exact scene coordinates (1 unit = 1 cm = 10 mm) aligned to my-app/src/engine/componentRegistry.ts.
License: MIT
"""

import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from common import (
    create_beveled_box,
    create_cylinder,
    create_lathe,
    export_glb,
    make_pbr_material,
    reset_scene,
)

MODELS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "../../public/models"))


def build_resistor(ohms: int, band_colors: list[tuple[float, float, float, float]], out_path: str):
    reset_scene()

    mat_ceramic = make_pbr_material("Resistor_Ceramic", (0.91, 0.78, 0.56, 1.0), metallic=0.0, roughness=0.38, coat_weight=0.25)
    mat_lead = make_pbr_material("Tinned_Copper", (0.80, 0.83, 0.86, 1.0), metallic=0.94, roughness=0.18)

    # Authentic dogbone / peanut axial resistor profile along X (-0.33 .. +0.33)
    profile = [
        (0.0, -0.34),
        (0.06, -0.33),
        (0.118, -0.29),
        (0.125, -0.22),
        (0.112, -0.15),
        (0.104, -0.08),
        (0.104, 0.08),
        (0.112, 0.15),
        (0.125, 0.22),
        (0.118, 0.29),
        (0.06, 0.33),
        (0.0, 0.34),
    ]
    create_lathe(f"Resistor_{ohms}_Body", profile, (0.0, 0.24, 0.0), mat_ceramic, segments=28, axis="X")

    # 4 crisp color bands hugging the body
    band_specs = [
        (-0.20, 0.124, 0.048),
        (-0.08, 0.109, 0.046),
        (0.04, 0.109, 0.046),
        (0.19, 0.124, 0.046),
    ]
    for i, ((bx, br, bw), col) in enumerate(zip(band_specs, band_colors)):
        is_gold = i == 3
        bmat = make_pbr_material(
            f"Band_{i}",
            col,
            metallic=0.88 if is_gold else 0.02,
            roughness=0.22 if is_gold else 0.36,
        )
        create_cylinder(f"Resistor_Band_{i}", br, br, bw, (bx, 0.24, 0.0), bmat, segments=28, axis="X")

    # Horizontal lead bridge + vertical bent legs entering exact pin positions x = +-0.52
    create_cylinder("Lead_Horiz", 0.022, 0.022, 1.04, (0.0, 0.24, 0.0), mat_lead, segments=12, axis="X")
    for side, lx in [("L", -0.52), ("R", 0.52)]:
        create_cylinder(f"Lead_Vert_{side}", 0.022, 0.022, 0.24, (lx, 0.12, 0.0), mat_lead, segments=12, axis="Y")
        create_cylinder(f"Lead_Bend_{side}", 0.026, 0.026, 0.04, (lx, 0.235, 0.0), mat_lead, segments=10, axis="Z")

    export_glb(out_path, f"Learn ESP32 Original CAD {ohms} Ohm Axial Resistor - MIT License")


def build_ldr(out_path: str):
    reset_scene()

    mat_ceramic = make_pbr_material("LDR_Ceramic", (0.90, 0.85, 0.74, 1.0), metallic=0.0, roughness=0.45)
    mat_cds = make_pbr_material("LDR_CdS", (0.72, 0.24, 0.12, 1.0), metallic=0.05, roughness=0.35, coat_weight=0.5)
    mat_epoxy = make_pbr_material("LDR_Epoxy", (0.94, 0.80, 0.52, 1.0), metallic=0.0, roughness=0.14, coat_weight=0.7)
    mat_lead = make_pbr_material("LDR_Lead", (0.82, 0.84, 0.86, 1.0), metallic=0.92, roughness=0.18)

    # Metallic leads at x = +-0.14
    create_cylinder("LDR_Lead_L", 0.024, 0.024, 0.44, (-0.14, 0.22, 0.0), mat_lead, segments=12)
    create_cylinder("LDR_Lead_R", 0.024, 0.024, 0.44, (0.14, 0.22, 0.0), mat_lead, segments=12)

    # Ceramic disc base
    create_cylinder("LDR_Disc", 0.30, 0.31, 0.12, (0.0, 0.46, 0.0), mat_ceramic, segments=28, bevel=0.02)
    # Translucent glossy epoxy cap
    create_cylinder("LDR_Top", 0.28, 0.26, 0.04, (0.0, 0.535, 0.0), mat_epoxy, segments=28, bevel=0.01)

    # Characteristic zigzag CdS photoconductive serpentine trace
    for i, z_off in enumerate([-0.14, -0.07, 0.0, 0.07, 0.14]):
        w = 0.36 if abs(z_off) < 0.1 else 0.24
        create_beveled_box(f"LDR_Track_{i}", (w, 0.015, 0.03), (0.0, 0.56, z_off), mat_cds, bevel=0.004, segments=1)

    export_glb(out_path, "Learn ESP32 Original CAD Photoresistor LDR - MIT License")


def build_potentiometer_body(out_path: str):
    """Static housing, threaded metallic collar, hex nut & 3 pins (knob shaft stays animated in R3F)."""
    reset_scene()

    mat_blue = make_pbr_material("Pot_Blue_Housing", (0.14, 0.36, 0.68, 1.0), metallic=0.0, roughness=0.38)
    mat_metal = make_pbr_material("Pot_Chrome", (0.82, 0.84, 0.87, 1.0), metallic=0.92, roughness=0.2)
    mat_brass = make_pbr_material("Pot_Brass", (0.82, 0.68, 0.30, 1.0), metallic=0.92, roughness=0.22)

    # Molded blue square body with beveled edges
    create_beveled_box("Pot_Body", (0.94, 0.36, 0.94), (0.0, 0.18, 0.0), mat_blue, bevel=0.04, segments=3)
    # Metallic top flange + threaded bushing + hex nut
    create_cylinder("Pot_Washer", 0.34, 0.34, 0.03, (0.0, 0.375, 0.0), mat_metal, segments=24)
    create_cylinder("Pot_HexNut", 0.28, 0.28, 0.07, (0.0, 0.425, 0.0), mat_metal, segments=6, bevel=0.01)
    create_cylinder("Pot_Bushing", 0.21, 0.21, 0.12, (0.0, 0.48, 0.0), mat_brass, segments=20)
    # 3 metallic breadboard pins along front edge
    for i, px in enumerate([-0.26, 0.0, 0.26]):
        create_beveled_box(f"Pot_Pin_{i}", (0.06, 0.16, 0.03), (px, 0.06, 0.46), mat_metal, bevel=0.005, segments=1)

    export_glb(out_path, "Learn ESP32 Original CAD 10k Rotary Potentiometer Base - MIT License")


def build_buzzer(out_path: str):
    reset_scene()

    mat_body = make_pbr_material("Buzzer_ABS", (0.08, 0.09, 0.105, 1.0), metallic=0.0, roughness=0.36, coat_weight=0.12)
    mat_brass = make_pbr_material("Buzzer_Piezo_Brass", (0.86, 0.72, 0.30, 1.0), metallic=0.92, roughness=0.2)
    mat_white = make_pbr_material("Buzzer_Label", (0.95, 0.95, 0.92, 1.0), metallic=0.0, roughness=0.4)
    mat_lead = make_pbr_material("Buzzer_Pin", (0.82, 0.84, 0.86, 1.0), metallic=0.92, roughness=0.18)

    # Outer cylindrical matte black housing with beveled rim
    create_cylinder("Buzzer_Shell", 0.56, 0.56, 0.54, (0.0, 0.28, 0.0), mat_body, segments=32, bevel=0.035)
    # Acoustic sound hole ring + visible internal brass piezo disc
    create_cylinder("Buzzer_Port_Rim", 0.21, 0.19, 0.05, (0.0, 0.545, 0.0), mat_body, segments=24)
    create_cylinder("Buzzer_Brass_Disc", 0.16, 0.16, 0.02, (0.0, 0.555, 0.0), mat_brass, segments=24)
    # Raised "+" polarity indicator on top
    create_beveled_box("Buzzer_Plus_H", (0.14, 0.012, 0.032), (-0.34, 0.558, 0.0), mat_white, bevel=0.003, segments=1)
    create_beveled_box("Buzzer_Plus_V", (0.032, 0.012, 0.14), (-0.34, 0.558, 0.0), mat_white, bevel=0.003, segments=1)
    # 2 metallic pins underneath
    create_cylinder("Buzzer_Pin_Pos", 0.03, 0.03, 0.14, (-0.28, 0.04, 0.0), mat_lead, segments=10)
    create_cylinder("Buzzer_Pin_Neg", 0.03, 0.03, 0.14, (0.28, 0.04, 0.0), mat_lead, segments=10)

    export_glb(out_path, "Learn ESP32 Original CAD Passive Piezo Buzzer - MIT License")


def main():
    RED = (0.84, 0.12, 0.10, 1.0)
    ORANGE = (0.94, 0.45, 0.08, 1.0)
    BROWN = (0.42, 0.22, 0.08, 1.0)
    BLACK = (0.06, 0.06, 0.07, 1.0)
    GOLD = (0.85, 0.68, 0.22, 1.0)

    build_resistor(220, [RED, RED, BROWN, GOLD], os.path.join(MODELS_DIR, "resistor_220.glb"))
    build_resistor(330, [ORANGE, ORANGE, BROWN, GOLD], os.path.join(MODELS_DIR, "resistor_330.glb"))
    build_resistor(10000, [BROWN, BLACK, ORANGE, GOLD], os.path.join(MODELS_DIR, "resistor_10k.glb"))
    build_ldr(os.path.join(MODELS_DIR, "ldr.glb"))
    build_potentiometer_body(os.path.join(MODELS_DIR, "potentiometer_body.glb"))
    build_buzzer(os.path.join(MODELS_DIR, "buzzer.glb"))


if __name__ == "__main__":
    main()

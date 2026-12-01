"""
Blender 4.5 CAD generators for IoT sensors & actuator modules:
  - HC-SR04 Ultrasonic Sensor (blue silkscreen PCB, 4.000MHz crystal, twin brushed aluminum transducers + acoustic mesh)
  - SG90 Micro Servo Body (translucent blue housing, mounting ears, stepped gearbox, output spline)
  - TT DC Gearmotor (yellow gearbox housing + brushed aluminum 130 DC motor can + copper tabs)
  - L298N Dual H-Bridge (red silkscreen PCB, multi-fin black aluminum heatsink, blue screw terminals, capacitors)
  - 5V Relay Module (teal silkscreen PCB, blue Songle relay cube, 3-pin screw terminal, optocoupler, header pins)
  - 28BYJ-48 Stepper Motor (brushed metal can, mounting ears, blue cable shroud, offset brass D-shaft)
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
    create_rounded_slab,
    create_textured_front_plate,
    create_textured_top_plate,
    export_glb,
    make_pbr_material,
    reset_scene,
)
from textures import (
    generate_hcsr04_texture,
    generate_l298n_texture,
    generate_relay_texture,
)

MODELS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "../../public/models"))


def build_ultrasonic(out_path: str):
    reset_scene()
    front_tex = generate_hcsr04_texture()

    mat_pcb = make_pbr_material("SR04_Blue_PCB", (0.11, 0.34, 0.62, 1.0), metallic=0.05, roughness=0.42)
    mat_front = make_pbr_material("SR04_Silk_Front", (1.0, 1.0, 1.0, 1.0), metallic=0.05, roughness=0.40, image_path=front_tex)
    mat_alum = make_pbr_material("SR04_Alum", (0.82, 0.85, 0.88, 1.0), metallic=0.92, roughness=0.20)
    mat_mesh = make_pbr_material("SR04_Mesh", (0.14, 0.16, 0.19, 1.0), metallic=0.35, roughness=0.65)
    mat_gold = make_pbr_material("SR04_Gold", (0.86, 0.68, 0.24, 1.0), metallic=0.94, roughness=0.18)
    mat_black = make_pbr_material("SR04_Header", (0.08, 0.09, 0.10, 1.0), metallic=0.0, roughness=0.55)

    # Main vertical blue PCB (2.15 x 0.92 x 0.14, centered at y=0.52)
    create_beveled_box("SR04_PCB", (2.15, 0.92, 0.14), (0.0, 0.52, 0.0), mat_pcb, bevel=0.02, segments=2)
    create_textured_front_plate("SR04_Silk", 2.10, 0.88, z_pos=0.072, center_xy=(0.0, 0.52), mat=mat_front)

    # Twin brushed aluminum ultrasonic transducer cans (left & right)
    for side, tx in [("T", -0.58), ("R", 0.58)]:
        create_cylinder(f"SR04_Can_{side}", 0.38, 0.38, 0.44, (tx, 0.54, 0.29), mat_alum, segments=32, axis="Z", bevel=0.025)
        create_cylinder(f"SR04_Rim_{side}", 0.34, 0.34, 0.04, (tx, 0.54, 0.50), mat_mesh, segments=28, axis="Z")
        create_cylinder(f"SR04_Center_{side}", 0.11, 0.11, 0.05, (tx, 0.54, 0.51), mat_alum, segments=16, axis="Z")

    # 4.000 MHz metallic quartz crystal oscillator in top center
    create_beveled_box("SR04_Crystal", (0.36, 0.14, 0.14), (0.0, 0.82, 0.13), mat_alum, bevel=0.04, segments=3)

    # 4-pin bottom header (VCC, Trig, Echo, GND)
    create_beveled_box("SR04_Header_Base", (0.62, 0.10, 0.12), (0.0, 0.08, 0.0), mat_black, bevel=0.01)
    for i, px in enumerate([-0.22, -0.073, 0.073, 0.22]):
        create_beveled_box(f"SR04_Pin_{i}", (0.04, 0.22, 0.04), (px, 0.0, 0.0), mat_gold, bevel=0.004, segments=1)

    export_glb(out_path, "Learn ESP32 Original CAD HC-SR04 Ultrasonic Sensor - MIT License")


def build_servo_sg90(out_path: str):
    """Static SG90 translucent-blue housing & gearbox (animated horn/gate/lock/radar stays in R3F)."""
    reset_scene()

    mat_blue = make_pbr_material("SG90_Blue", (0.14, 0.42, 0.78, 1.0), metallic=0.0, roughness=0.28, coat_weight=0.35)
    mat_dark = make_pbr_material("SG90_Label", (0.08, 0.12, 0.20, 1.0), metallic=0.0, roughness=0.45)
    mat_white = make_pbr_material("SG90_Spline", (0.94, 0.92, 0.87, 1.0), metallic=0.0, roughness=0.35)
    mat_metal = make_pbr_material("SG90_Screw", (0.82, 0.84, 0.86, 1.0), metallic=0.9, roughness=0.2)

    # Lower rectangular servo housing
    create_beveled_box("SG90_Body", (0.92, 0.84, 0.54), (0.0, 0.42, 0.0), mat_blue, bevel=0.03, segments=2)
    # Side mounting flange / ears
    create_beveled_box("SG90_Flange", (1.32, 0.10, 0.54), (0.0, 0.70, 0.0), mat_blue, bevel=0.018, segments=2)
    # Mounting screws on ears
    for sx in [-0.56, 0.56]:
        create_cylinder(f"SG90_Screw_{sx}", 0.055, 0.055, 0.12, (sx, 0.71, 0.0), mat_metal, segments=12)
    # Upper stepped gearbox turret
    create_cylinder("SG90_Turret_Main", 0.24, 0.24, 0.16, (0.20, 0.88, 0.0), mat_blue, segments=24, bevel=0.015)
    create_cylinder("SG90_Turret_Sub", 0.12, 0.12, 0.14, (-0.12, 0.87, 0.0), mat_blue, segments=18, bevel=0.01)
    # White output spline gear shaft
    create_cylinder("SG90_Spline", 0.11, 0.11, 0.14, (0.20, 0.99, 0.0), mat_white, segments=20, bevel=0.01)
    # Side decal badge
    create_beveled_box("SG90_Decal", (0.62, 0.34, 0.02), (0.0, 0.36, 0.275), mat_dark, bevel=0.005, segments=1)

    export_glb(out_path, "Learn ESP32 Original CAD SG90 Micro Servo - MIT License")


def build_dc_motor(out_path: str):
    """Static yellow TT gearmotor & silver 130 DC motor can (spinning wheel stays animated in R3F)."""
    reset_scene()

    mat_yellow = make_pbr_material("TT_Yellow_ABS", (0.94, 0.72, 0.06, 1.0), metallic=0.0, roughness=0.36, coat_weight=0.2)
    mat_steel = make_pbr_material("Motor_130_Steel", (0.80, 0.83, 0.86, 1.0), metallic=0.92, roughness=0.22)
    mat_cap = make_pbr_material("Motor_EndBell", (0.88, 0.86, 0.82, 1.0), metallic=0.0, roughness=0.42)
    mat_copper = make_pbr_material("Motor_Copper_Tab", (0.85, 0.56, 0.24, 1.0), metallic=0.94, roughness=0.20)
    mat_white = make_pbr_material("Motor_Shaft", (0.92, 0.91, 0.88, 1.0), metallic=0.0, roughness=0.35)

    # Yellow TT gearbox housing
    create_beveled_box("TT_Gearbox", (1.42, 0.68, 0.56), (-0.25, 0.55, 0.0), mat_yellow, bevel=0.04, segments=3)
    # Gearbox mounting tab
    create_beveled_box("TT_Mount", (0.22, 0.22, 0.56), (0.48, 0.70, 0.0), mat_yellow, bevel=0.02, segments=2)
    # White double-flat output axle protruding toward wheel (+Z)
    create_cylinder("TT_Axle", 0.09, 0.09, 0.42, (0.15, 0.72, 0.34), mat_white, segments=16, axis="Z")
    # Silver brushed 130 DC motor can attached at left (-X)
    create_cylinder("DC130_Can", 0.28, 0.28, 0.62, (-1.18, 0.55, 0.0), mat_steel, segments=28, axis="X", bevel=0.02)
    # Plastic end-bell cap + twin copper solder terminals
    create_cylinder("DC130_EndBell", 0.26, 0.26, 0.12, (-1.52, 0.55, 0.0), mat_cap, segments=24, axis="X", bevel=0.015)
    create_beveled_box("DC130_Tab_1", (0.12, 0.07, 0.03), (-1.62, 0.65, 0.0), mat_copper, bevel=0.005, segments=1)
    create_beveled_box("DC130_Tab_2", (0.12, 0.07, 0.03), (-1.62, 0.45, 0.0), mat_copper, bevel=0.005, segments=1)

    export_glb(out_path, "Learn ESP32 Original CAD TT DC Gearmotor - MIT License")


def build_h_bridge(out_path: str):
    reset_scene()
    top_tex = generate_l298n_texture()

    mat_pcb = make_pbr_material("L298N_Red_PCB", (0.72, 0.16, 0.14, 1.0), metallic=0.05, roughness=0.40)
    mat_top = make_pbr_material("L298N_Silk", (1.0, 1.0, 1.0, 1.0), metallic=0.05, roughness=0.38, image_path=top_tex)
    mat_heatsink = make_pbr_material("L298N_Heatsink", (0.12, 0.13, 0.15, 1.0), metallic=0.82, roughness=0.30)
    mat_term = make_pbr_material("Screw_Term_Blue", (0.12, 0.38, 0.80, 1.0), metallic=0.0, roughness=0.38)
    mat_screw = make_pbr_material("Terminal_Screw", (0.82, 0.84, 0.86, 1.0), metallic=0.92, roughness=0.18)
    mat_cap = make_pbr_material("Elec_Cap_Black", (0.08, 0.09, 0.11, 1.0), metallic=0.1, roughness=0.32)
    mat_gold = make_pbr_material("Header_Gold", (0.86, 0.68, 0.24, 1.0), metallic=0.94, roughness=0.18)

    # Red rounded PCB
    create_rounded_slab("L298N_PCB", 1.72, 0.14, 1.62, 0.08, (0.0, 0.09, 0.0), mat_pcb, bevel=0.012)
    create_textured_top_plate("L298N_Silk_Top", 1.66, 1.56, y_pos=0.162, center_xz=(0.0, 0.0), mat=mat_top)

    # Multi-fin black anodized aluminum heatsink
    create_beveled_box("HS_Back", (0.92, 0.74, 0.12), (0.0, 0.52, -0.34), mat_heatsink, bevel=0.015)
    for i in range(6):
        fx = -0.38 + i * 0.152
        create_beveled_box(f"HS_Fin_{i}", (0.055, 0.72, 0.36), (fx, 0.52, -0.14), mat_heatsink, bevel=0.008, segments=1)

    # 3 blue screw terminal blocks (Motor A, Power, Motor B) with metallic screws
    for name, tx, tz, sx, sz, n_screws in [
        ("Term_OutA", -0.68, -0.05, 0.28, 0.56, 2),
        ("Term_OutB", 0.68, -0.05, 0.28, 0.56, 2),
        ("Term_Power", -0.30, 0.58, 0.62, 0.28, 3),
    ]:
        create_beveled_box(name, (sx, 0.32, sz), (tx, 0.32, tz), mat_term, bevel=0.02, segments=2)
        for s in range(n_screws):
            if sx > sz:
                px = tx - 0.18 + s * 0.18
                pz = tz
            else:
                px = tx
                pz = tz - 0.14 + s * 0.28
            create_cylinder(f"{name}_Screw_{s}", 0.065, 0.065, 0.04, (px, 0.49, pz), mat_screw, segments=14)

    # Two electrolytic filter capacitors with aluminum tops
    for idx, (cx, cz) in enumerate([(-0.24, 0.22), (0.24, 0.22)]):
        create_cylinder(f"Cap_{idx}", 0.13, 0.13, 0.34, (cx, 0.33, cz), mat_cap, segments=20, bevel=0.012)
        create_cylinder(f"CapTop_{idx}", 0.11, 0.11, 0.02, (cx, 0.505, cz), mat_screw, segments=20)

    # 6-pin logic header along front right
    for i in range(6):
        create_beveled_box(f"Logic_Pin_{i}", (0.04, 0.24, 0.04), (0.14 + i * 0.11, 0.28, 0.60), mat_gold, bevel=0.004, segments=1)

    export_glb(out_path, "Learn ESP32 Original CAD L298N Dual H-Bridge - MIT License")


def build_relay(out_path: str):
    reset_scene()
    top_tex = generate_relay_texture()

    mat_pcb = make_pbr_material("Relay_Teal_PCB", (0.09, 0.29, 0.37, 1.0), metallic=0.05, roughness=0.42)
    mat_top = make_pbr_material("Relay_Silk", (1.0, 1.0, 1.0, 1.0), metallic=0.05, roughness=0.40, image_path=top_tex)
    mat_cube = make_pbr_material("Songle_Blue", (0.12, 0.42, 0.85, 1.0), metallic=0.0, roughness=0.30, coat_weight=0.25)
    mat_term = make_pbr_material("Relay_Term_Green", (0.14, 0.52, 0.30, 1.0), metallic=0.0, roughness=0.40)
    mat_screw = make_pbr_material("Relay_Screw", (0.82, 0.84, 0.86, 1.0), metallic=0.92, roughness=0.18)
    mat_gold = make_pbr_material("Relay_Gold", (0.86, 0.68, 0.24, 1.0), metallic=0.94, roughness=0.18)
    mat_ic = make_pbr_material("Relay_Opto", (0.07, 0.08, 0.09, 1.0), metallic=0.0, roughness=0.42)

    create_rounded_slab("Relay_PCB", 1.36, 0.14, 1.02, 0.07, (0.0, 0.08, 0.0), mat_pcb, bevel=0.012)
    create_textured_top_plate("Relay_Silk_Top", 1.30, 0.96, y_pos=0.152, center_xz=(0.0, 0.0), mat=mat_top)

    # Blue Songle electromagnetic relay cube
    create_beveled_box("Relay_Cube", (0.64, 0.54, 0.56), (0.02, 0.42, -0.04), mat_cube, bevel=0.025, segments=2)
    # 3-pin green high-voltage screw terminal (NO / COM / NC) on right
    create_beveled_box("Relay_Term", (0.28, 0.30, 0.62), (0.50, 0.30, -0.02), mat_term, bevel=0.018, segments=2)
    for i, sz in enumerate([-0.20, 0.0, 0.20]):
        create_cylinder(f"Relay_Screw_{i}", 0.06, 0.06, 0.04, (0.50, 0.46, sz - 0.02), mat_screw, segments=14)
    # Optocoupler IC & 3 gold input pins (VCC, GND, IN) on left
    create_beveled_box("Relay_Opto_IC", (0.18, 0.10, 0.22), (-0.38, 0.20, 0.02), mat_ic, bevel=0.01)
    for i, pz in enumerate([-0.18, 0.0, 0.18]):
        create_beveled_box(f"Relay_InPin_{i}", (0.045, 0.24, 0.045), (-0.56, 0.26, pz), mat_gold, bevel=0.004, segments=1)

    export_glb(out_path, "Learn ESP32 Original CAD 5V Relay Module - MIT License")


def build_stepper(out_path: str):
    reset_scene()

    mat_steel = make_pbr_material("Stepper_Steel", (0.78, 0.82, 0.86, 1.0), metallic=0.90, roughness=0.24)
    mat_blue = make_pbr_material("Stepper_Blue_Cap", (0.16, 0.46, 0.82, 1.0), metallic=0.0, roughness=0.38)
    mat_brass = make_pbr_material("Stepper_Brass_Shaft", (0.86, 0.70, 0.26, 1.0), metallic=0.94, roughness=0.20)

    # Brushed steel cylindrical can
    create_cylinder("Stepper_Can", 0.58, 0.58, 0.72, (0.0, 0.38, 0.0), mat_steel, segments=32, bevel=0.025)
    # Side mounting ears
    create_beveled_box("Stepper_Ears", (1.46, 0.05, 0.26), (0.0, 0.72, 0.0), mat_steel, bevel=0.01, segments=2)
    # Blue plastic coil wire housing on back (-Z)
    create_beveled_box("Stepper_Shroud", (0.56, 0.56, 0.30), (0.0, 0.38, -0.58), mat_blue, bevel=0.025, segments=2)
    # Offset output boss + brass D-shaft
    create_cylinder("Stepper_Boss", 0.18, 0.18, 0.08, (0.0, 0.76, 0.22), mat_steel, segments=20)
    create_cylinder("Stepper_Shaft", 0.095, 0.095, 0.26, (0.0, 0.90, 0.22), mat_brass, segments=20, bevel=0.01)

    export_glb(out_path, "Learn ESP32 Original CAD 28BYJ-48 Stepper Motor - MIT License")


def main():
    build_ultrasonic(os.path.join(MODELS_DIR, "ultrasonic.glb"))
    build_servo_sg90(os.path.join(MODELS_DIR, "servo_sg90.glb"))
    build_dc_motor(os.path.join(MODELS_DIR, "dc_motor.glb"))
    build_h_bridge(os.path.join(MODELS_DIR, "h_bridge.glb"))
    build_relay(os.path.join(MODELS_DIR, "relay.glb"))
    build_stepper(os.path.join(MODELS_DIR, "stepper.glb"))


if __name__ == "__main__":
    main()

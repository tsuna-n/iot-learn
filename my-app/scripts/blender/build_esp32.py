"""
Blender 4.5 CAD generator for ESP32-WROOM-32 DevKit v1 (30-pin USB-C).
Exact scene coordinates (1 unit = 1 cm = 10 mm) aligned to my-app/src/engine/esp32Pinout.ts.
License: MIT
"""

import math
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from common import (
    create_beveled_box,
    create_cylinder,
    create_rounded_slab,
    create_textured_top_plate,
    export_glb,
    make_pbr_material,
    reset_scene,
)
from textures import generate_esp32_pcb_texture, generate_esp32_shield_texture


def build_esp32(out_path: str):
    reset_scene()

    pcb_tex = generate_esp32_pcb_texture()
    shield_tex = generate_esp32_shield_texture()

    # PBR Materials
    mat_pcb_body = make_pbr_material("PCB_Body", (0.075, 0.095, 0.115, 1.0), metallic=0.05, roughness=0.48, coat_weight=0.15)
    mat_pcb_top = make_pbr_material("PCB_Top_Silk", (1.0, 1.0, 1.0, 1.0), metallic=0.06, roughness=0.42, coat_weight=0.2, image_path=pcb_tex)
    mat_shield_side = make_pbr_material("Shield_Alum_Side", (0.78, 0.81, 0.84, 1.0), metallic=0.88, roughness=0.24)
    mat_shield_top = make_pbr_material("Shield_Alum_Top", (1.0, 1.0, 1.0, 1.0), metallic=0.78, roughness=0.26, image_path=shield_tex)
    mat_gold = make_pbr_material("Gold_ENIG", (0.86, 0.68, 0.24, 1.0), metallic=0.94, roughness=0.18)
    mat_solder = make_pbr_material("Solder_Tin", (0.78, 0.80, 0.82, 1.0), metallic=0.92, roughness=0.22)
    mat_usb_metal = make_pbr_material("USB_C_Steel", (0.80, 0.83, 0.86, 1.0), metallic=0.92, roughness=0.18)
    mat_plastic_black = make_pbr_material("Header_Plastic", (0.06, 0.065, 0.075, 1.0), metallic=0.0, roughness=0.55)
    mat_ic_epoxy = make_pbr_material("IC_Epoxy", (0.05, 0.055, 0.065, 1.0), metallic=0.04, roughness=0.38)
    mat_btn_metal = make_pbr_material("Tactile_Steel", (0.82, 0.84, 0.86, 1.0), metallic=0.88, roughness=0.22)
    mat_btn_cap = make_pbr_material("Tactile_Plunger", (0.14, 0.15, 0.17, 1.0), metallic=0.0, roughness=0.45)
    mat_smd_cap = make_pbr_material("SMD_Ceramic", (0.64, 0.45, 0.26, 1.0), metallic=0.0, roughness=0.35)
    mat_smd_res = make_pbr_material("SMD_Resistor", (0.08, 0.09, 0.10, 1.0), metallic=0.0, roughness=0.42)
    mat_pwr_led = make_pbr_material("PWR_Red_LED", (0.95, 0.18, 0.12, 1.0), metallic=0.0, roughness=0.15, emission=(0.95, 0.15, 0.10, 1.0), emission_strength=2.2)

    # 1. Main rounded chamfered PCB (5.5 x 0.16 x 2.72, resting at y=0.06..0.22)
    create_rounded_slab("ESP32_PCB", 5.5, 0.16, 2.72, corner_radius=0.16, center_xyz=(0.0, 0.14, 0.0), mat=mat_pcb_body, bevel=0.014)
    create_textured_top_plate("ESP32_PCB_Silkscreen", 5.38, 2.62, y_pos=0.222, center_xz=(0.0, 0.0), mat=mat_pcb_top)

    # 2. Pin header plastic shrouds + 30 tall gold square pins + metallic solder fillets
    # Exact match to esp32Pinout.ts: startX=-1.95, pitch=0.278, z=+-1.12
    for side_name, z in [("Front", 1.12), ("Back", -1.12)]:
        create_beveled_box(f"Header_Rail_{side_name}", (4.24, 0.17, 0.24), (0.0, 0.295, z), mat_plastic_black, bevel=0.015)
        for row in range(15):
            x = -1.95 + row * 0.278
            # Tall gold square header pin (extends down beneath PCB and up to y=0.56)
            create_beveled_box(f"Pin_{side_name}_{row}", (0.068, 0.50, 0.068), (x, 0.31, z), mat_gold, bevel=0.008, segments=1)
            # Conical metallic solder fillet at PCB top pad
            create_cylinder(f"Solder_{side_name}_{row}", 0.072, 0.042, 0.045, (x, 0.238, z), mat_solder, segments=10)

    # 3. ESP32-WROOM-32 Module carrier PCB + Brushed Aluminum RF Shield Can
    create_beveled_box("WROOM_SubPCB", (2.68, 0.07, 1.76), (1.28, 0.255, 0.0), mat_pcb_body, bevel=0.01)
    # Brushed aluminum shield can (x=0.88, w=1.84, d=1.66, h=0.28)
    create_beveled_box("WROOM_Shield_Body", (1.84, 0.28, 1.66), (0.88, 0.425, 0.0), mat_shield_side, bevel=0.025, segments=3)
    create_textured_top_plate("WROOM_Shield_Engraving", 1.78, 1.60, y_pos=0.567, center_xz=(0.88, 0.0), mat=mat_shield_top)

    # Raised 3D gold antenna segments on top of the antenna PCB extension
    for i in range(5):
        z_seg = -0.58 + i * 0.29
        create_beveled_box(f"Ant_Trace_{i}", (0.48, 0.018, 0.07), (2.28, 0.295, z_seg), mat_gold, bevel=0.004, segments=1)

    # 4. Detailed USB-C Metallic Receptacle (left edge x=-2.58)
    create_beveled_box("USBC_Shell", (0.74, 0.28, 0.88), (-2.56, 0.36, 0.0), mat_usb_metal, bevel=0.065, segments=4)
    # Recessed dark port cavity
    create_beveled_box("USBC_Cavity", (0.14, 0.16, 0.68), (-2.88, 0.36, 0.0), mat_plastic_black, bevel=0.03, segments=2)
    # Internal USB-C contact tongue
    create_beveled_box("USBC_Tongue", (0.20, 0.04, 0.52), (-2.82, 0.36, 0.0), mat_ic_epoxy, bevel=0.006, segments=1)
    # 4 metallic mounting legs / solder tabs
    for lx in [-2.35, -2.72]:
        for lz in [-0.46, 0.46]:
            create_beveled_box(f"USBC_Tab_{lx}_{lz}", (0.14, 0.10, 0.08), (lx, 0.25, lz), mat_solder, bevel=0.01, segments=1)

    # 5. CP2102 USB-to-UART QFN-28 IC (angled 45 deg like classic DevKit v1)
    create_beveled_box("CP2102_IC", (0.48, 0.085, 0.48), (-1.18, 0.265, 0.02), mat_ic_epoxy, bevel=0.012, rot_xyz=(0.0, math.pi / 4.0, 0.0))
    create_cylinder("CP2102_Pin1Dot", 0.032, 0.032, 0.01, (-1.18, 0.312, -0.14), mat_solder, segments=12)

    # 6. AMS1117-3.3 Voltage Regulator (SOT-223 with heatsink tab & 3 metallic leads)
    create_beveled_box("AMS1117_Body", (0.42, 0.13, 0.28), (-1.75, 0.285, 0.48), mat_ic_epoxy, bevel=0.012)
    create_beveled_box("AMS1117_Tab", (0.24, 0.04, 0.14), (-1.75, 0.24, 0.66), mat_solder, bevel=0.005, segments=1)
    for lx in [-1.88, -1.75, -1.62]:
        create_beveled_box(f"AMS1117_Leg_{lx}", (0.055, 0.04, 0.12), (lx, 0.24, 0.30), mat_solder, bevel=0.005, segments=1)

    # 7. EN & BOOT Micro Tactile Pushbuttons (metallic frame + round plunger + 4 solder legs)
    for bname, bx, bz in [("EN", -2.08, 0.68), ("BOOT", -2.08, -0.68)]:
        create_beveled_box(f"Btn_{bname}_Base", (0.36, 0.11, 0.28), (bx, 0.275, bz), mat_btn_metal, bevel=0.015)
        create_cylinder(f"Btn_{bname}_Cap", 0.085, 0.08, 0.08, (bx, 0.355, bz), mat_btn_cap, segments=16, bevel=0.012)
        for dx in [-0.19, 0.19]:
            for dz in [-0.10, 0.10]:
                create_beveled_box(f"Btn_{bname}_Leg_{dx}_{dz}", (0.06, 0.04, 0.05), (bx + dx, 0.235, bz + dz), mat_solder, bevel=0.004, segments=1)

    # 8. Power Red SMD LED
    create_beveled_box("PWR_LED_Base", (0.16, 0.04, 0.10), (-1.92, 0.24, 0.24), mat_solder, bevel=0.005, segments=1)
    create_beveled_box("PWR_LED_Lens", (0.11, 0.06, 0.08), (-1.92, 0.27, 0.24), mat_pwr_led, bevel=0.01, segments=1)

    # 9. Scattered 0603 SMD capacitors & resistors for authentic board density
    smd_parts = [
        (-1.42, 0.56, mat_smd_cap),
        (-1.42, 0.42, mat_smd_cap),
        (-0.82, 0.44, mat_smd_res),
        (-0.82, 0.28, mat_smd_res),
        (-0.62, -0.35, mat_smd_cap),
        (-0.88, -0.52, mat_smd_res),
        (-1.58, -0.28, mat_smd_cap),
        (-1.58, -0.44, mat_smd_res),
        (-0.42, 0.52, mat_smd_cap),
        (-0.42, -0.52, mat_smd_res),
    ]
    for idx, (sx, sz, smat) in enumerate(smd_parts):
        create_beveled_box(f"SMD_{idx}", (0.13, 0.055, 0.075), (sx, 0.248, sz), smat, bevel=0.006, segments=1)
        create_beveled_box(f"SMD_{idx}_L", (0.03, 0.058, 0.078), (sx - 0.06, 0.248, sz), mat_solder, bevel=0.003, segments=1)
        create_beveled_box(f"SMD_{idx}_R", (0.03, 0.058, 0.078), (sx + 0.06, 0.248, sz), mat_solder, bevel=0.003, segments=1)

    export_glb(out_path, "Learn ESP32 Original CAD ESP32-WROOM-32 DevKit v1 - MIT License")


if __name__ == "__main__":
    out_file = os.path.abspath(os.path.join(SCRIPT_DIR, "../../public/models/esp32.glb"))
    build_esp32(out_file)

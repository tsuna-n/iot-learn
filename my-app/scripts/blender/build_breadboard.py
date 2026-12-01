"""
Blender 4.5 CAD generator for 400-point Solderless Breadboard.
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
    create_textured_top_plate,
    export_glb,
    make_pbr_material,
    reset_scene,
)
from textures import generate_breadboard_top_texture


def build_breadboard(out_path: str):
    reset_scene()

    top_tex = generate_breadboard_top_texture()

    mat_abs = make_pbr_material("BB_ABS_Ivory", (0.955, 0.935, 0.895, 1.0), metallic=0.0, roughness=0.46)
    mat_top = make_pbr_material("BB_Top_Silk", (1.0, 1.0, 1.0, 1.0), metallic=0.0, roughness=0.48, image_path=top_tex)
    mat_trench = make_pbr_material("BB_Trench", (0.87, 0.835, 0.77, 1.0), metallic=0.0, roughness=0.62)
    mat_foam = make_pbr_material("BB_Base_Foam", (0.26, 0.25, 0.23, 1.0), metallic=0.0, roughness=0.85)

    # 1. Subtle adhesive foam pad underneath (y=0.0..0.04)
    create_beveled_box("BB_Foam_Base", (8.05, 0.04, 4.25), (0.0, 0.02, 0.0), mat_foam, bevel=0.01, segments=1)

    # 2. Main molded ivory ABS body (8.2 x 0.42 x 4.4, top at y=0.46)
    create_beveled_box("BB_Body", (8.2, 0.42, 4.4), (0.0, 0.25, 0.0), mat_abs, bevel=0.04, segments=3)

    # 3. Interlocking dovetail tabs along long edges (authentic solderless breadboard silhouette)
    for tx in [-2.2, 2.2]:
        create_beveled_box(f"BB_Tab_Front_{tx}", (0.36, 0.26, 0.14), (tx, 0.22, 2.24), mat_abs, bevel=0.02, segments=2)
    for tz in [-1.1, 1.1]:
        create_beveled_box(f"BB_Tab_Right_{tz}", (0.14, 0.26, 0.36), (4.14, 0.22, tz), mat_abs, bevel=0.02, segments=2)

    # 4. Recessed center DIP channel bar
    create_beveled_box("BB_DIP_Channel", (8.02, 0.03, 0.22), (0.0, 0.452, 0.16), mat_trench, bevel=0.008, segments=1)

    # 5. Crisp UV-mapped top plate with red/blue rails, row letters, col numbers, and 420 chamfered sockets
    create_textured_top_plate("BB_Top_Plate", 8.12, 4.32, y_pos=0.463, center_xz=(0.0, 0.0), mat=mat_top)

    export_glb(out_path, "Learn ESP32 Original CAD Solderless Breadboard - MIT License")


if __name__ == "__main__":
    out_file = os.path.abspath(os.path.join(SCRIPT_DIR, "../../public/models/breadboard.glb"))
    build_breadboard(out_file)

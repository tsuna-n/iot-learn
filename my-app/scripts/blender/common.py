"""
Shared CAD modeling and PBR material utilities for Learn ESP32 Blender Python scripts.
Coordinate convention:
  - Script functions take Three.js right-handed Y-up coordinates (x, y, z) in scene units (1 unit = 1 cm = 10 mm).
  - Internally converted to Blender Z-up: blender_pos = (x, -z, y) so glTF 2.0 export (export_yup=True)
    reproduces exact Three.js (x, y, z) coordinates with zero rotation offset.
License: MIT
"""

import math
import os
import bpy
import bmesh
from mathutils import Matrix, Vector


def to_blender(x: float, y: float, z: float) -> Vector:
    """Convert Three.js (X-right, Y-up, Z-forward) to Blender (X-right, Y-back, Z-up)."""
    return Vector((x, -z, y))


def reset_scene():
    """Clear all objects, meshes, materials, and images from the current Blender file."""
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_material(
    name: str,
    color=(0.8, 0.8, 0.8, 1.0),
    metallic: float = 0.0,
    roughness: float = 0.5,
    emission=None,
    emission_strength: float = 0.0,
    coat_weight: float = 0.0,
    coat_roughness: float = 0.1,
    alpha: float = 1.0,
    image_path: str | None = None,
):
    """Create a Principled BSDF PBR material compatible with Blender 4.5 & glTF 2.0."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")

    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness

    if "Coat Weight" in bsdf.inputs and coat_weight > 0:
        bsdf.inputs["Coat Weight"].default_value = coat_weight
        bsdf.inputs["Coat Roughness"].default_value = coat_roughness

    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND"

    if image_path and os.path.exists(image_path):
        tex_node = nt.nodes.new("ShaderNodeTexImage")
        img = bpy.data.images.load(image_path, check_existing=True)
        img.pack()
        tex_node.image = img
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])

    return mat


def link_object(obj, mat=None):
    bpy.context.scene.collection.objects.link(obj)
    if mat is not None:
        if len(obj.data.materials) == 0:
            obj.data.materials.append(mat)
        else:
            obj.data.materials[0] = mat
    return obj


def set_smooth(mesh):
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.update()


def create_beveled_box(
    name: str,
    size_xyz: tuple[float, float, float],
    center_xyz: tuple[float, float, float],
    mat,
    bevel: float = 0.02,
    segments: int = 2,
    rot_xyz: tuple[float, float, float] = (0.0, 0.0, 0.0),
):
    """Create a beveled box in Three.js coordinates (size in X, Y-height, Z-depth)."""
    sx, sy, sz = size_xyz
    bm = bmesh.new()
    # In Blender: X=sx, Y=sz, Z=sy
    bmesh.ops.create_cube(
        bm,
        size=1.0,
        matrix=Matrix.Diagonal((sx, sz, sy, 1.0)),
    )
    if bevel > 0 and len(bm.edges) > 0:
        max_b = min(sx, sy, sz) * 0.42
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=min(bevel, max_b),
            segments=segments,
            affect="EDGES",
            clamp_overlap=True,
        )
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    set_smooth(mesh)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = to_blender(*center_xyz)
    if any(rot_xyz):
        rx, ry, rz = rot_xyz
        obj.rotation_euler = (rx, -rz, ry)
    return link_object(obj, mat)


def create_rounded_slab(
    name: str,
    width_x: float,
    height_y: float,
    depth_z: float,
    corner_radius: float,
    center_xyz: tuple[float, float, float],
    mat,
    bevel: float = 0.015,
    corner_segments: int = 6,
):
    """Create a PCB/body slab with rounded vertical corners (in XZ plane) and beveled top/bottom edges."""
    hw = width_x / 2.0
    hd = depth_z / 2.0
    r = min(corner_radius, hw * 0.48, hd * 0.48)

    bm = bmesh.new()
    # Generate 2D rounded rectangle points in Blender XY plane (which maps to Three.js XZ)
    pts = []
    corners = [
        (hw - r, hd - r, 0.0, math.pi / 2.0),
        (-hw + r, hd - r, math.pi / 2.0, math.pi),
        (-hw + r, -hd + r, math.pi, 3.0 * math.pi / 2.0),
        (hw - r, -hd + r, 3.0 * math.pi / 2.0, 2.0 * math.pi),
    ]
    for cx, cy, a0, a1 in corners:
        for i in range(corner_segments + 1):
            a = a0 + (a1 - a0) * (i / corner_segments)
            pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))

    bottom_verts = [bm.verts.new((px, py, -height_y / 2.0)) for px, py in pts]
    top_verts = [bm.verts.new((px, py, height_y / 2.0)) for px, py in pts]

    n = len(pts)
    bm.faces.new(list(reversed(bottom_verts)))
    bm.faces.new(top_verts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([bottom_verts[i], bottom_verts[j], top_verts[j], top_verts[i]])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    if bevel > 0:
        # Bevel only top and bottom perimeter edges
        rim_edges = [
            e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-5
        ]
        bmesh.ops.bevel(
            bm,
            geom=rim_edges,
            offset=min(bevel, height_y * 0.35),
            segments=2,
            affect="EDGES",
            clamp_overlap=True,
        )

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    set_smooth(mesh)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = to_blender(*center_xyz)
    return link_object(obj, mat)


def create_textured_top_plate(
    name: str,
    width_x: float,
    depth_z: float,
    y_pos: float,
    center_xz: tuple[float, float],
    mat,
):
    """Create a UV-mapped flat quad on the XZ plane facing +Y (up) for crisp silkscreen/label textures."""
    hw = width_x / 2.0
    hd = depth_z / 2.0
    cx, cz = center_xz

    bm = bmesh.new()
    # In Blender: X = x, Y = -z, Z = y
    # Three.js (-hw, +hd) is bottom-left (u=0, v=0); (+hw, -hd) is top-right (u=1, v=1)
    # So v=1 at -z (back / top of image), v=0 at +z (front / bottom of image)
    v0 = bm.verts.new((-hw, -hd, 0.0))  # Three.js (-hw, y, +hd) -> UV (0, 0)
    v1 = bm.verts.new((hw, -hd, 0.0))   # Three.js (+hw, y, +hd) -> UV (1, 0)
    v2 = bm.verts.new((hw, hd, 0.0))    # Three.js (+hw, y, -hd) -> UV (1, 1)
    v3 = bm.verts.new((-hw, hd, 0.0))   # Three.js (-hw, y, -hd) -> UV (0, 1)
    face = bm.faces.new([v0, v1, v2, v3])

    uv_layer = bm.loops.layers.uv.new("UVMap")
    uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = to_blender(cx, y_pos, cz)
    return link_object(obj, mat)


def create_textured_front_plate(
    name: str,
    width_x: float,
    height_y: float,
    z_pos: float,
    center_xy: tuple[float, float],
    mat,
):
    """Create a UV-mapped flat quad on the XY plane facing +Z (front) for vertical module silkscreens."""
    hw = width_x / 2.0
    hh = height_y / 2.0
    cx, cy = center_xy

    bm = bmesh.new()
    # In Blender, Three.js +Z is -Y. Face normal should point along -Y (Three.js +Z).
    v0 = bm.verts.new((-hw, 0.0, -hh))  # bottom-left -> UV (0, 0)
    v1 = bm.verts.new((hw, 0.0, -hh))   # bottom-right -> UV (1, 0)
    v2 = bm.verts.new((hw, 0.0, hh))    # top-right -> UV (1, 1)
    v3 = bm.verts.new((-hw, 0.0, hh))   # top-left -> UV (0, 1)
    face = bm.faces.new([v0, v1, v2, v3])

    uv_layer = bm.loops.layers.uv.new("UVMap")
    uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = to_blender(cx, cy, z_pos)
    return link_object(obj, mat)


def create_cylinder(
    name: str,
    radius1: float,
    radius2: float,
    height: float,
    center_xyz: tuple[float, float, float],
    mat,
    segments: int = 24,
    axis: str = "Y",
    bevel: float = 0.0,
):
    """Create a cylinder or frustum aligned to Three.js X, Y, or Z axis."""
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segments,
        radius1=radius1,
        radius2=radius2,
        depth=height,
    )
    if bevel > 0:
        cap_edges = [
            e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-5
        ]
        bmesh.ops.bevel(
            bm,
            geom=cap_edges,
            offset=min(bevel, min(radius1, radius2, height) * 0.35),
            segments=2,
            affect="EDGES",
            clamp_overlap=True,
        )
    if axis == "X":
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2.0, 4, "Y"))
    elif axis == "Z":
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2.0, 4, "X"))

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    set_smooth(mesh)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = to_blender(*center_xyz)
    return link_object(obj, mat)


def create_lathe(
    name: str,
    profile_rz: list[tuple[float, float]],
    center_xyz: tuple[float, float, float],
    mat,
    segments: int = 28,
    axis: str = "Y",
):
    """Revolve a list of (radius, height_along_axis) points into a smooth lathe mesh."""
    bm = bmesh.new()
    rings = []
    for r, h in profile_rz:
        if r <= 1e-5:
            rings.append([bm.verts.new((0.0, 0.0, h))])
        else:
            ring = []
            for s in range(segments):
                a = 2.0 * math.pi * s / segments
                ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, h)))
            rings.append(ring)

    for i in range(len(rings) - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        if len(r0) == 1 and len(r1) > 1:
            for s in range(segments):
                ns = (s + 1) % segments
                bm.faces.new([r0[0], r1[ns], r1[s]])
        elif len(r0) > 1 and len(r1) == 1:
            for s in range(segments):
                ns = (s + 1) % segments
                bm.faces.new([r0[s], r0[ns], r1[0]])
        elif len(r0) > 1 and len(r1) > 1:
            for s in range(segments):
                ns = (s + 1) % segments
                bm.faces.new([r0[s], r0[ns], r1[ns], r1[s]])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    if axis == "X":
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2.0, 4, "Y"))
    elif axis == "Z":
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2.0, 4, "X"))

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    set_smooth(mesh)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = to_blender(*center_xyz)
    return link_object(obj, mat)


def export_glb(filepath: str, copyright_text: str = "Learn ESP32 Original CAD Asset - MIT License"):
    """Export the current Blender scene to a self-contained, offline-ready glTF 2.0 GLB."""
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        export_copyright=copyright_text,
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
        export_normals=True,
        export_tangents=False,
        export_draco_mesh_compression_enable=False,
    )
    size_kb = os.path.getsize(filepath) / 1024.0
    print(f"[GLB] Exported {filepath} ({size_kb:.1f} KB)")

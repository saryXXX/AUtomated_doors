"""
GAAP door render: builds an automatic door from the dashboard's parameters and renders it on a turntable.

    blender -b --factory-startup -P door.py -- --job job.json --out OUT [--samples 64] [--only drag|film] [--fast]

job.json: {"door": {"type", "widthMm", "heightMm", "finish", "glazing", "marking"}}
Writes:
    OUT/drag/000.png ... 071.png   72 frames, 5 degrees apart, door closed (drag to spin)
    OUT/film/0000.png ... 0239.png 8 s at 30 fps: one full turn, the door opens and closes twice (loops)
Prints "GAAP_PROGRESS <done> <total>" after each frame. Frames already on disk are skipped, so a run can resume.

Works with Blender 4.2 LTS and later (tested API names for 4.x and 5.x). Uses Cycles on the best GPU found.
"""
import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

# ---------------------------------------------------------------- arguments
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


JOB = json.load(open(arg("--job"), encoding="utf-8"))
OUT = arg("--out")
SAMPLES = int(arg("--samples", "64"))
ONLY = arg("--only")
FAST = "--fast" in argv  # small, few samples: for checking the scene, not for the site
DOOR = JOB["door"]

W = DOOR["widthMm"] / 1000.0   # clear opening (revolving: drum diameter)
H = DOOR["heightMm"] / 1000.0  # clear height
KIND = DOOR["type"]

RES = (560, 448) if FAST else (1400, 1120)  # 5:4, the site's turntable frame
DRAG_FRAMES = 72
FILM_FRAMES = 240
FPS = 30
START_ANGLE = -24.0  # degrees: the three-quarter view the site opens on

# ---------------------------------------------------------------- scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.render.resolution_x, scene.render.resolution_y = RES
scene.render.resolution_percentage = 100
scene.render.fps = FPS
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.color_depth = "8"
scene.render.use_persistent_data = True
scene.render.film_transparent = False
try:
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
except TypeError:
    scene.view_settings.view_transform = "Filmic"

cy = scene.cycles
cy.samples = 16 if FAST else SAMPLES
cy.use_adaptive_sampling = True
cy.adaptive_threshold = 0.02
cy.use_denoising = True
cy.max_bounces = 16
cy.transmission_bounces = 16
cy.transparent_max_bounces = 16
cy.glossy_bounces = 6
cy.caustics_reflective = False
cy.caustics_refractive = False
cy.blur_glossy = 0.5


def pick_device():
    """The fastest GPU backend that has a device, else the CPU."""
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for backend in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
        try:
            prefs.compute_device_type = backend
        except TypeError:
            continue
        prefs.get_devices()
        gpus = [d for d in prefs.devices if d.type == backend]
        if gpus:
            for d in prefs.devices:
                d.use = d.type == backend
            cy.device = "GPU"
            return backend + ": " + ", ".join(d.name for d in gpus)
    cy.device = "CPU"
    return "CPU"


print("GAAP_DEVICE", pick_device(), flush=True)


# ---------------------------------------------------------------- materials
def principled(name, color, metallic=0.0, roughness=0.5, **extra):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    for key, value in extra.items():
        for candidate in key.split("|"):  # input names changed between versions
            if candidate in bsdf.inputs:
                bsdf.inputs[candidate].default_value = value
                break
    return m


def srgb(hex_):
    """sRGB hex to the linear values Blender's colour inputs expect."""
    def lin(c):
        c /= 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(lin(int(hex_[i:i + 2], 16)) for i in (1, 3, 5))


FINISH = {
    "natural-anodised": dict(color=srgb("#c9cac8"), metallic=1.0, roughness=0.3, **{"Anisotropic": 0.45}),
    "bronze-anodised": dict(color=srgb("#8a6a4c"), metallic=1.0, roughness=0.28, **{"Anisotropic": 0.35}),
    "black-powder": dict(color=srgb("#1c1d1c"), metallic=0.0, roughness=0.42, **{"Coat Weight|Clearcoat": 0.15}),
    "white-powder": dict(color=srgb("#e9e8e3"), metallic=0.0, roughness=0.48, **{"Coat Weight|Clearcoat": 0.1}),
    "stainless": dict(color=srgb("#c4c3bf"), metallic=1.0, roughness=0.16, **{"Anisotropic": 0.7}),
}
GLASS = {
    "clear": dict(color=srgb("#e6f2ee"), roughness=0.0),
    "low-iron": dict(color=srgb("#f6f9f8"), roughness=0.0),
    "frosted": dict(color=srgb("#eef3f2"), roughness=0.32),
    "tinted": dict(color=srgb("#7d8a8c"), roughness=0.0),
}
f = FINISH[DOOR["finish"]]
M_FRAME = principled("frame", f.pop("color"), **f)
g = GLASS[DOOR["glazing"]]
M_GLASS = principled("glass", g["color"], 0.0, g["roughness"], **{"Transmission Weight|Transmission": 1.0, "IOR": 1.52})
M_SEAL = principled("seal", srgb("#121312"), 0.0, 0.7)
M_MARK = principled("marking", srgb("#f2f1ec"), 0.0, 0.55, **{"Transmission Weight|Transmission": 0.35})
M_LENS = principled("lens", srgb("#0b0c0c"), 0.0, 0.08)
M_STEEL = principled("track", srgb("#b9b8b4"), 1.0, 0.22, **{"Anisotropic": 0.6})
M_PLINTH = principled("plinth", srgb("#0d0d0c"), 0.0, 0.07, **{"Coat Weight|Clearcoat": 0.6})
M_CURTAIN = principled("curtain", srgb("#2c2f30") if DOOR["finish"] != "white-powder" else srgb("#d9d8d2"), 0.0, 0.62,
                       **{"Sheen Weight|Sheen": 0.2})

M_RIM = bpy.data.materials.new("rim")
M_RIM.use_nodes = True
nt = M_RIM.node_tree
nt.nodes.clear()
em = nt.nodes.new("ShaderNodeEmission")
em.inputs["Color"].default_value = (*srgb("#ffe1b8"), 1)
em.inputs["Strength"].default_value = 6.0
out = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(em.outputs[0], out.inputs[0])

# ---------------------------------------------------------------- geometry helpers
RIG = bpy.data.objects.new("rig", None)  # everything on the turntable
scene.collection.objects.link(RIG)


def link(obj, parent=RIG):
    scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def box(name, sx, sy, sz, loc, mat, parent=RIG, bevel=0.0025):
    """A box sized sx*sy*sz (metres), centred on loc, with a small bevel so edges catch the light."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    ob = link(bpy.data.objects.new(name, me), parent)
    ob.location = loc
    if bevel and min(sx, sy, sz) > bevel * 2.5:
        mod = ob.modifiers.new("bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = "ANGLE"
        mod.harden_normals = True
    for poly in me.polygons:
        poly.use_smooth = True
    return ob


def pivot(name, loc, parent=RIG):
    e = link(bpy.data.objects.new(name, None), parent)
    e.location = loc
    return e


def marking(parent, width, x0, y, z):
    """Two rows of small squares on the glass, the safety dots a fitter adds to clear glass."""
    if not DOOR["marking"]:
        return
    me = bpy.data.meshes.new("dots")
    bm = bmesh.new()
    s, step = 0.028, 0.064
    count = max(1, int((width - 0.12) / step))
    start = x0 - (count - 1) * step / 2
    for row_z in (1.0, 1.55):
        if row_z > H - 0.25:
            continue
        for i in range(count):
            cx = start + i * step
            vs = [bm.verts.new((cx + dx, 0, row_z + dz - z)) for dx, dz in ((-s / 2, -s / 2), (s / 2, -s / 2), (s / 2, s / 2), (-s / 2, s / 2))]
            bm.faces.new(vs)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(M_MARK)
    ob = link(bpy.data.objects.new("dots", me), parent)
    ob.location = (0, y, z)
    sol = ob.modifiers.new("thick", "SOLIDIFY")
    sol.thickness = 0.0006
    return ob


STILE = 0.05     # leaf profile face width
LEAF_D = 0.04    # leaf profile depth
GLASS_T = 0.01


def glazed_leaf(name, width, height, loc, parent=RIG, seal_side=0):
    """A framed glass leaf. Origin at its centre, bottom at z=0 of the parent plus loc."""
    leaf = pivot(name, loc, parent)
    hz = height / 2
    box(name + "-l", STILE, LEAF_D, height, (-width / 2 + STILE / 2, 0, hz), M_FRAME, leaf)
    box(name + "-r", STILE, LEAF_D, height, (width / 2 - STILE / 2, 0, hz), M_FRAME, leaf)
    box(name + "-t", width - 2 * STILE, LEAF_D, STILE, (0, 0, height - STILE / 2), M_FRAME, leaf)
    box(name + "-b", width - 2 * STILE, LEAF_D, STILE * 1.6, (0, 0, STILE * 0.8), M_FRAME, leaf)
    box(name + "-g", width - 2 * STILE + 0.01, GLASS_T, height - STILE * 2.6 + 0.01, (0, 0, STILE * 1.6 + (height - STILE * 2.6) / 2), M_GLASS, leaf, 0)
    if seal_side:
        box(name + "-seal", 0.012, LEAF_D * 0.7, height - 0.02, (seal_side * (width / 2 + 0.004), 0, hz), M_SEAL, leaf, 0)
    marking(leaf, width - 2 * STILE, 0, GLASS_T / 2 + 0.0004, 0)
    return leaf


def operator_header(total, depth=0.17, height=0.16, z=None, sensor=True):
    z = H if z is None else z
    box("header", total, depth, height, (0, 0.01, z + height / 2), M_FRAME)
    box("header-cap", total - 0.01, 0.004, height * 0.72, (0, -depth / 2 + 0.01 - 0.0015, z + height / 2), M_FRAME, bevel=0.0015)
    if sensor:
        box("sensor", 0.16, 0.05, 0.05, (0, -depth / 2 - 0.02, z + 0.03), M_SEAL, bevel=0.006)
        box("sensor-lens", 0.11, 0.004, 0.022, (0, -depth / 2 - 0.046, z + 0.03), M_LENS, bevel=0)


def jambs(total, depth=0.17):
    for sx in (-1, 1):
        box(f"jamb{sx}", 0.06, depth, H + 0.16, (sx * (total / 2 - 0.03), 0.01, (H + 0.16) / 2), M_FRAME)


def floor_track(total):
    box("track", total, 0.12, 0.008, (0, 0.0, 0.004), M_STEEL, bevel=0.002)


# ---------------------------------------------------------------- door families
# Each builder returns (footprint width, footprint depth, total height, animate(t, film_phase)).
# t: 0 closed .. 1 open.

def build_sliding():
    leaf_w = W / 2 + 0.03
    total = 2 * W + 0.12
    jambs(total)
    operator_header(total)
    floor_track(total)
    side_w = (total - 0.12 - W) / 2
    for sx in (-1, 1):  # fixed side screens, the leaves park behind them
        glazed_leaf(f"side{sx}", side_w + 0.02, H, (sx * (W / 2 + side_w / 2), 0.045, 0))
    left = glazed_leaf("leafL", leaf_w, H, (0, -0.012, 0), seal_side=1)
    right = glazed_leaf("leafR", leaf_w, H, (0, -0.012, 0), seal_side=-1)
    travel = W / 2

    def animate(t, _):
        left.location.x = -leaf_w / 2 + 0.015 - t * travel
        right.location.x = leaf_w / 2 - 0.015 + t * travel
    return total, 0.2, H + 0.16, animate


def build_telescopic():
    quarter = W / 4
    side_w = quarter + 0.04
    total = W + 2 * side_w + 0.12
    jambs(total)
    operator_header(total, depth=0.22)
    floor_track(total)
    for sx in (-1, 1):
        glazed_leaf(f"side{sx}", side_w + 0.02, H, (sx * (W / 2 + side_w / 2), 0.07, 0))
    leaves = []
    for sx in (-1, 1):
        inner = glazed_leaf(f"in{sx}", quarter + 0.03, H, (0, -0.03, 0), seal_side=-sx)
        outer = glazed_leaf(f"out{sx}", quarter + 0.03, H, (0, 0.02, 0))
        leaves.append((sx, inner, outer))

    def animate(t, _):
        for sx, inner, outer in leaves:
            # The inner leaf runs twice as far as the outer one; both end stacked over the side screen.
            inner.location.x = sx * (quarter / 2 + t * 2 * quarter * 1.02)
            outer.location.x = sx * (quarter * 1.5 + t * quarter * 1.02)
    return total, 0.26, H + 0.16, animate


def build_hermetic():
    leaf_w = W + 0.12
    total = 2 * W + 0.3
    operator_header(total, depth=0.2)
    # Surround frame on the wall line, and a solid stainless leaf with a vision panel.
    for sx in (-1, 1):
        box(f"post{sx}", 0.08, 0.12, H + 0.04, (sx * (W / 2 + 0.04), 0.07, (H + 0.04) / 2), M_STEEL)
    box("lintel", W + 0.16, 0.12, 0.08, (0, 0.07, H + 0.04 - 0.04), M_STEEL)
    leaf = pivot("leaf", (0, -0.03, 0))
    box("panel", leaf_w, 0.05, H + 0.06, (0, 0, (H + 0.06) / 2), M_STEEL, leaf, bevel=0.006)
    vw, vh = min(0.42, leaf_w * 0.32), min(0.62, H * 0.25)
    box("vision-frame", vw + 0.05, 0.056, vh + 0.05, (0, 0, H * 0.66), M_SEAL, leaf, bevel=0.01)
    box("vision", vw, 0.06, vh, (0, 0, H * 0.66), M_GLASS, leaf, bevel=0.008)
    box("handle", 0.035, 0.05, 0.6, (leaf_w / 2 - 0.12, -0.05, H * 0.47), M_STEEL, leaf, bevel=0.012)
    box("gasket", leaf_w + 0.01, 0.01, H + 0.065, (0, 0.03, (H + 0.06) / 2), M_SEAL, leaf, 0)

    def animate(t, _):
        # Hermetic leaves first lift off the seal, then slide.
        lift = min(1.0, t / 0.12)
        leaf.location.y = -0.03 - 0.025 * lift
        leaf.location.x = -max(0.0, (t - 0.12) / 0.88) * (W + 0.02)
    return total, 0.24, H + 0.16, animate


def build_swing():
    leaf_w = W / 2 - 0.005
    total = W + 0.12
    jambs(total, depth=0.12)
    box("transom", total, 0.12, 0.1, (0, 0.01, H + 0.05), M_FRAME)
    box("operator", total - 0.2, 0.13, 0.12, (0, 0.13, H + 0.06), M_FRAME)
    hinges = []
    for sx in (-1, 1):
        hinge = pivot(f"hinge{sx}", (sx * (W / 2 - 0.002), 0, 0))
        glazed_leaf(f"leaf{sx}", leaf_w, H - 0.005, (-sx * leaf_w / 2, 0, 0), hinge)
        arm = box(f"arm{sx}", 0.5, 0.02, 0.025, (-sx * 0.3, 0.06, H - 0.04), M_SEAL, hinge, bevel=0.004)
        arm.rotation_euler.z = sx * 0.35
        hinges.append((sx, hinge))

    def animate(t, _):
        for sx, hinge in hinges:
            hinge.rotation_euler.z = -sx * math.radians(88) * t  # swings toward the camera side
    return total, 0.2, H + 0.12, animate


def arc_glass(name, radius, a0, a1, height, mat, thickness=0.012, parent=RIG):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    segs = 32
    ring = []
    for i in range(segs + 1):
        a = a0 + (a1 - a0) * i / segs
        x, y = math.cos(a) * radius, math.sin(a) * radius
        ring.append((bm.verts.new((x, y, 0)), bm.verts.new((x, y, height))))
    for i in range(segs):
        bm.faces.new((ring[i][0], ring[i + 1][0], ring[i + 1][1], ring[i][1]))
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    ob = link(bpy.data.objects.new(name, me), parent)
    sol = ob.modifiers.new("thick", "SOLIDIFY")
    sol.thickness = thickness
    return ob


def build_revolving():
    r = W / 2
    canopy = 0.28
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r + 0.05, depth=canopy, location=(0, 0, H + canopy / 2))
    top = bpy.context.active_object
    top.data.materials.append(M_FRAME)
    top.parent = RIG
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r + 0.05, depth=0.02, location=(0, 0, 0.01))
    base = bpy.context.active_object
    base.data.materials.append(M_STEEL)
    base.parent = RIG
    for ob in (top, base):
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.shade_smooth()
        ob.modifiers.new("bevel", "BEVEL").width = 0.004
    # The two curved side walls; the openings face front and back (y).
    for side, (a0, a1) in enumerate(((math.radians(35), math.radians(145)), (math.radians(215), math.radians(325)))):
        arc_glass(f"wall{side}", r + 0.01, a0 + math.pi / 2, a1 + math.pi / 2, H, M_GLASS)
        for a in (a0, a1):
            ang = a + math.pi / 2
            box(f"post{side}{a:.2f}", 0.07, 0.07, H, (math.cos(ang) * (r + 0.02), math.sin(ang) * (r + 0.02), H / 2), M_FRAME)
    hub = pivot("wings", (0, 0, 0))
    box("post", 0.09, 0.09, H, (0, 0, H / 2), M_FRAME, hub)
    for i in range(3):
        arm = pivot(f"wing{i}", (0, 0, 0), hub)
        arm.rotation_euler.z = math.radians(120 * i)
        glazed_leaf(f"w{i}", r - 0.07, H - 0.03, ((r - 0.07) / 2 + 0.045, 0, 0.012), arm)

    def animate(_, phase):
        hub.rotation_euler.z = math.radians(240) * phase  # turns steadily, a multiple of 120 so the film loops
    return W + 0.1, W + 0.1, H + canopy, animate


def build_industrial():
    total = W + 0.4
    rollbox_h = 0.5
    for sx in (-1, 1):
        box(f"guide{sx}", 0.16, 0.14, H + 0.05, (sx * (W / 2 + 0.08), 0, (H + 0.05) / 2), M_FRAME)
    box("rollbox", total, 0.48, rollbox_h, (0, 0.05, H + rollbox_h / 2 + 0.02), M_FRAME, bevel=0.008)
    box("motor", 0.26, 0.3, 0.3, (total / 2 + 0.13, 0.05, H + rollbox_h / 2), M_SEAL, bevel=0.01)
    curtain = pivot("curtain", (0, 0.0, H))  # origin at the top: the curtain rolls up into the box
    box("fabric", W + 0.06, 0.004, H, (0, 0, -H / 2), M_CURTAIN, curtain, 0)
    if DOOR["glazing"] != "frosted":
        box("window", W - 0.2, 0.006, 0.55, (0, 0, -H * 0.42), M_GLASS, curtain, 0)
    bars = max(3, int(H / 0.7))
    for i in range(1, bars + 1):
        box(f"bar{i}", W + 0.05, 0.02, 0.025, (0, 0, -H * i / (bars + 0.5)), M_STEEL, curtain, bevel=0.004)
    box("bottom", W + 0.06, 0.05, 0.07, (0, 0, -H + 0.035), M_SEAL, curtain, bevel=0.01)

    def animate(t, _):
        curtain.scale.z = max(0.03, 1.0 - t)
    return total + 0.3, 0.5, H + rollbox_h, animate


BUILD = dict(sliding=build_sliding, telescopic=build_telescopic, hermetic=build_hermetic,
             swing=build_swing, revolving=build_revolving, industrial=build_industrial)
FOOT_W, FOOT_D, TOP, animate = BUILD[KIND]()

# ---------------------------------------------------------------- studio
radius = math.hypot(FOOT_W / 2, FOOT_D / 2)
plinth_r = radius * 1.12 + 0.25
plinth_h = 0.12
bpy.ops.mesh.primitive_cylinder_add(vertices=160, radius=plinth_r, depth=plinth_h, location=(0, 0, -plinth_h / 2))
plinth = bpy.context.active_object
plinth.data.materials.append(M_PLINTH)
bpy.ops.object.shade_smooth()
plinth.modifiers.new("bevel", "BEVEL").width = 0.01
plinth.parent = RIG
bpy.ops.mesh.primitive_torus_add(major_radius=plinth_r - 0.004, minor_radius=0.006, major_segments=192, minor_segments=8,
                                 location=(0, 0, -0.012))
rim = bpy.context.active_object
rim.data.materials.append(M_RIM)
rim.parent = RIG

# The ground the turntable stands on: dark, slightly glossy, fading into the backdrop.
bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -plinth_h))
ground = bpy.context.active_object
ground.data.materials.append(principled("ground", srgb("#141311"), 0.0, 0.32))

# World: the camera sees a warm studio gradient; reflections use Blender's bundled studio light.
world = bpy.data.worlds.new("studio")
scene.world = world
world.use_nodes = True
wn = world.node_tree
wn.nodes.clear()
coord = wn.nodes.new("ShaderNodeTexCoord")
sep = wn.nodes.new("ShaderNodeSeparateXYZ")
ramp = wn.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].position = 0.0
ramp.color_ramp.elements[0].color = (*srgb("#1a1815"), 1)
ramp.color_ramp.elements[1].position = 1.0
ramp.color_ramp.elements[1].color = (*srgb("#2a2722"), 1)
mid = ramp.color_ramp.elements.new(0.34)
mid.color = (*srgb("#8c7457"), 1)
mid2 = ramp.color_ramp.elements.new(0.52)
mid2.color = (*srgb("#4a4237"), 1)
wn.links.new(coord.outputs["Window"], sep.inputs[0])
wn.links.new(sep.outputs["Y"], ramp.inputs["Fac"])
cam_bg = wn.nodes.new("ShaderNodeBackground")
wn.links.new(ramp.outputs["Color"], cam_bg.inputs["Color"])
cam_bg.inputs["Strength"].default_value = 1.0
env_bg = wn.nodes.new("ShaderNodeBackground")
env_bg.inputs["Strength"].default_value = 0.55
hdri = None
try:
    folder = bpy.utils.system_resource("DATAFILES", path="studiolights/world")
    for name in ("studio.exr", "interior.exr", "city.exr"):
        if os.path.exists(os.path.join(folder, name)):
            hdri = os.path.join(folder, name)
            break
except Exception:
    pass
if hdri:
    env = wn.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(hdri)
    wn.links.new(env.outputs["Color"], env_bg.inputs["Color"])
else:
    env_bg.inputs["Color"].default_value = (*srgb("#6d655b"), 1)
lp = wn.nodes.new("ShaderNodeLightPath")
mix = wn.nodes.new("ShaderNodeMixShader")
wn.links.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
wn.links.new(env_bg.outputs[0], mix.inputs[1])
wn.links.new(cam_bg.outputs[0], mix.inputs[2])
wout = wn.nodes.new("ShaderNodeOutputWorld")
wn.links.new(mix.outputs[0], wout.inputs["Surface"])


def area(name, loc, size, energy, color, target=(0, 0, H * 0.5), shape="RECTANGLE", camera_visible=False):
    light = bpy.data.lights.new(name, "AREA")
    light.shape = shape
    light.size, light.size_y = size
    light.energy = energy
    light.color = color
    ob = bpy.data.objects.new(name, light)
    scene.collection.objects.link(ob)
    ob.location = loc
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    ob.visible_camera = camera_visible
    return ob


span = max(FOOT_W, TOP)
area("key", (-span * 0.9, -span * 1.3, TOP * 1.5), (span * 0.7, span * 0.5), 900 * span, srgb("#ffe7c9"))
area("strip", (span * 0.95, -span * 0.6, TOP * 0.6), (0.25, TOP * 1.6), 380 * span, srgb("#fff4e6"))  # the tall highlight in the glass
area("rim", (span * 0.2, span * 1.4, TOP * 1.3), (span, 0.6), 700 * span, srgb("#ffd9a8"))
area("top", (0, 0, TOP * 2.4), (span, span * 0.6), 260 * span, srgb("#fff8ee"))

# Camera: framed so the door fits at every angle of the turn.
cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 50
cam_data.sensor_width = 36
cam_data.sensor_fit = "HORIZONTAL"
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
half_h_fov = math.atan(18 / 50)
half_v_fov = math.atan(18 * RES[1] / RES[0] / 50)
target = Vector((0, 0, TOP * 0.44))
dist = max(plinth_r * 1.06 / math.tan(half_h_fov), (TOP * 0.62 + plinth_h) / math.tan(half_v_fov)) + radius * 0.35
elev = math.radians(9)
cam.location = (0, -dist * math.cos(elev), target.z + dist * math.sin(elev))
cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
cam_data.dof.use_dof = True
cam_data.dof.focus_distance = dist
cam_data.dof.aperture_fstop = 8.0
cam_data.clip_end = 200


# ---------------------------------------------------------------- frames
def ease(x):
    x = min(1.0, max(0.0, x))
    return x * x * x * (x * (x * 6 - 15) + 10)  # smootherstep: real operators ramp up and slow down


def opening(f):
    """Two open-close cycles per film. In each 120-frame cycle: rest, open (30), hold (30), close (30), rest."""
    p = f % 120
    if p < 15:
        return 0.0
    if p < 45:
        return ease((p - 15) / 30)
    if p < 75:
        return 1.0
    if p < 105:
        return 1.0 - ease((p - 75) / 30)
    return 0.0


def shots():
    if ONLY != "film":
        for i in range(DRAG_FRAMES):
            yield os.path.join(OUT, "drag", f"{i:03d}.png"), START_ANGLE + i * 360 / DRAG_FRAMES, 0.0, 0.0
    if ONLY != "drag":
        for i in range(FILM_FRAMES):
            yield os.path.join(OUT, "film", f"{i:04d}.png"), START_ANGLE + i * 360 / FILM_FRAMES, opening(i), i / FILM_FRAMES


plan = list(shots())
done = 0
for path, angle, t, phase in plan:
    if not os.path.exists(path):
        RIG.rotation_euler.z = math.radians(angle)
        animate(t, phase)
        bpy.context.view_layer.update()
        os.makedirs(os.path.dirname(path), exist_ok=True)
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
    done += 1
    print(f"GAAP_PROGRESS {done} {len(plan)}", flush=True)

json.dump({"width": RES[0], "height": RES[1], "fps": FPS, "drag": DRAG_FRAMES, "film": FILM_FRAMES},
          open(os.path.join(OUT, "render.json"), "w"))
print("GAAP_DONE", flush=True)

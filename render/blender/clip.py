"""
GAAP photo clip: a slow camera move over one product photo, toward its focal point.

    blender -b --factory-startup -P clip.py -- --job job.json --photo photo.png --out OUT [--fast]

job.json: {"photo": {"width", "height"}, "focal": {"x", "y"}, "motion": "push-in" | "drift" | "reveal" | "still"}
Writes OUT/clip/0000.png ... 0179.png (6 s at 30 fps) and prints "GAAP_PROGRESS <done> <total>".

The photo is flat, so this is a camera move with motion blur, not parallax: there is no depth to separate.
Colours are kept exact (Standard view transform, emission shading), so the clip matches the photo on the page.
"""
import json
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


JOB = json.load(open(arg("--job"), encoding="utf-8"))
OUT = arg("--out")
FAST = "--fast" in argv
FRAMES, FPS = 180, 30

pw, ph = JOB["photo"]["width"], JOB["photo"]["height"]
fx = min(0.9, max(0.1, float(JOB["focal"]["x"])))
fy = min(0.9, max(0.1, float(JOB["focal"]["y"])))
motion = JOB.get("motion", "push-in")

width = min(1600, pw) // 2 * 2
height = round(width * ph / pw) // 2 * 2
if FAST:
    width, height = width // 3 // 2 * 2, height // 3 // 2 * 2

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 8
scene.cycles.use_denoising = False
scene.render.resolution_x, scene.render.resolution_y = width, height
scene.render.fps = FPS
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.use_motion_blur = True
scene.render.motion_blur_shutter = 0.5
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.frame_start, scene.frame_end = 1, FRAMES

# The photo as a plane, 1 unit wide, shaded by emission so it renders as its own pixels.
aspect = ph / pw
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
plane = bpy.context.active_object
plane.scale = (1, aspect, 1)
mat = bpy.data.materials.new("photo")
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.clear()
tex = nt.nodes.new("ShaderNodeTexImage")
tex.image = bpy.data.images.load(arg("--photo"))
tex.interpolation = "Cubic"
tex.extension = "EXTEND"
em = nt.nodes.new("ShaderNodeEmission")
out = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(tex.outputs["Color"], em.inputs["Color"])
nt.links.new(em.outputs[0], out.inputs[0])
plane.data.materials.append(mat)

cam_data = bpy.data.cameras.new("cam")
cam_data.type = "ORTHO"
cam_data.sensor_fit = "HORIZONTAL"
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
cam.location.z = 2


def frame_at(zoom, cx, cy):
    """Camera centre in plane units (0..1 from the top left), kept inside the photo at this zoom."""
    half_w, half_h = 0.5 / zoom, 0.5 / zoom
    cx = min(1 - half_w, max(half_w, cx))
    cy = min(1 - half_h, max(half_h, cy))
    return zoom, cx - 0.5, (0.5 - cy) * aspect


toward = (fx - 0.5, fy - 0.5)
if motion == "drift":
    side = -1 if fx < 0.5 else 1
    a, b = frame_at(1.12, 0.5 - side * 0.06, fy), frame_at(1.12, 0.5 + side * 0.06, fy)
elif motion == "reveal":
    a, b = frame_at(1.32, fx, fy), frame_at(1.03, 0.5 + toward[0] * 0.2, 0.5 + toward[1] * 0.2)
elif motion == "still":
    a, b = frame_at(1.05, 0.5, 0.5), frame_at(1.07, 0.5 + toward[0] * 0.04, 0.5 + toward[1] * 0.04)
else:  # push-in
    a, b = frame_at(1.02, 0.5, 0.5), frame_at(1.2, fx, fy)

for frame, (zoom, x, y) in ((1, a), (FRAMES, b)):
    cam_data.ortho_scale = 1 / zoom
    cam.location.x, cam.location.y = x, y
    cam_data.keyframe_insert("ortho_scale", frame=frame)
    cam.keyframe_insert("location", frame=frame)
# Long, gentle ease at both ends, like a slider move.
for data in (cam_data, cam):
    if data.animation_data and data.animation_data.action:
        action = data.animation_data.action
        curves = getattr(action, "fcurves", None)
        if curves is None:  # Blender 5 layered actions
            curves = [c for layer in action.layers for strip in layer.strips for bag in strip.channelbags for c in bag.fcurves]
        for c in curves:
            for k in c.keyframe_points:
                k.interpolation = "BEZIER"
                k.handle_left_type = k.handle_right_type = "FREE"
            k0, k1 = c.keyframe_points[0], c.keyframe_points[-1]
            span = k1.co.x - k0.co.x
            k0.handle_right = (k0.co.x + span * 0.45, k0.co.y)
            k1.handle_left = (k1.co.x - span * 0.45, k1.co.y)

for i in range(FRAMES):
    path = os.path.join(OUT, "clip", f"{i:04d}.png")
    if not os.path.exists(path):
        scene.frame_set(i + 1)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
    print(f"GAAP_PROGRESS {i + 1} {FRAMES}", flush=True)

json.dump({"width": width, "height": height, "fps": FPS, "clip": FRAMES}, open(os.path.join(OUT, "render.json"), "w"))
print("GAAP_DONE", flush=True)

"""Prints the Blender version and the GPUs Cycles can use, as one JSON line: GAAP_PROBE {...}"""
import json

import bpy

prefs = bpy.context.preferences.addons["cycles"].preferences
found = {}
for backend in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
    try:
        prefs.compute_device_type = backend
    except TypeError:
        continue
    prefs.get_devices()
    names = [d.name for d in prefs.devices if d.type == backend]
    if names:
        found[backend] = names
print("GAAP_PROBE " + json.dumps({"blender": bpy.app.version_string, "gpus": found}), flush=True)

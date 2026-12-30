"""Blender 4.5.18 LTS. Set a different camera and stage for each photo,
without editing or saving the source scene. Called by build.py.
"""
from math import radians, cos, sin
from pathlib import Path
from time import perf_counter
import bpy
import json
from mathutils import Vector

OUT = Path(__file__).resolve().parent / "plates"
OUT.mkdir(exist_ok=True)
scene = bpy.context.scene
scene.render.threads_mode = "FIXED"
scene.render.threads = 12
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 26
scene.cycles.use_adaptive_sampling = True
scene.cycles.use_denoising = True
scene.cycles.adaptive_threshold = .055
scene.render.use_persistent_data = True
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 98
scene.camera.data.lens = 65
camera = scene.camera
ground = bpy.data.materials["13 | studio mist"].node_tree.nodes["Principled BSDF"]
stats = {}
def take(name, aim, azimuth, elevation, distance_mm, w, h, floor):
    start = perf_counter()
    ground.inputs['Base Color'].default_value = (*floor, 1)
    a, e = radians(azimuth), radians(elevation)
    target = Vector(aim)/1000
    camera.location = target + distance_mm/1000 * Vector((sin(a)*cos(e), -cos(a)*cos(e), sin(e)))
    camera.rotation_euler = (target-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x, scene.render.resolution_y = w, h
    scene.render.filepath = str(OUT / (name + ".jpg"))
    bpy.ops.render.render(write_still=True)
    stats[name] = round(perf_counter() - start, 3)
    print("DUNE", name, stats[name], flush=True)

take("cover", (2, 0, 46), 29, 24, 405, 1200, 940, (.16,.46,.46))
take("dial", (45, -40, 41), 28, 19, 154, 980, 858, (.16,.46,.46))
take("grille", (-40, -39, 48), -28, 14, 162, 572, 572, (.16,.46,.46))
take("back", (-2, 0, 46), 159, 17, 420, 1200, 886, (.16,.46,.46))
(OUT / "timings.json").write_text(json.dumps(stats, indent=2), encoding="utf-8")

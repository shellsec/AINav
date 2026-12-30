"""Run inside Blender. Build from geometry code or reopen this job's saved scene."""
import bpy
import importlib.util
import json
from pathlib import Path
import sys
import time

sys.dont_write_bytecode = True
source = Path(__file__).resolve().parents[2] / "studio-examples/blender/build.py"
spec = importlib.util.spec_from_file_location("radio_source", source)
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
out = m.OUT
if not bpy.data.filepath:
    m.build()
    m.stamp("modeling")
    m.setup()
    m.stamp("lighting")
    m.save()
    mesh = list(m.radio.all_objects)
    for o in mesh:
        o.data.calc_loop_triangles()
    meta = dict(version=bpy.app.version_string, threads=m.scene.render.threads,
                dimensions=m.dimensions(mesh),meshes=len(mesh),
                triangles=sum(len(o.data.loop_triangles) for o in mesh),
                perforations=m.perforations,seconds=m.times)
    assert meta["dimensions"] == [180,90,100] and meta["meshes"] == 90
    (out / "geometry.json").write_text(json.dumps(meta,indent=2),encoding="utf8")
else:
    assert Path(bpy.data.filepath).resolve() == (out / "scene.blend").resolve()
    m.scene=bpy.context.scene
    m.radio=bpy.data.collections["DUNE 01 | radio"]
    m.studio=bpy.data.collections["Studio | lights, floor and camera"]
    m.clay=bpy.data.materials.get("12 | unpainted clay") or m.material("12 | unpainted clay","E0DFDB",.63)
    m.scene.render.threads_mode="FIXED"
    m.scene.render.threads=32
    assert m.scene.cycles.device=="CPU"
    m.begin=time.perf_counter()
    m.render("hero")
    m.clay_study()
    m.render("wire",1280,18)
    verified=m.verify()
    verified.update(seconds=m.times,device="Cycles CPU",threads=32,version=bpy.app.version_string)
    (out / "render.json").write_text(json.dumps(verified,indent=2),encoding="utf8")

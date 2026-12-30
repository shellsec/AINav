"""Rebuild DUNE 01 with the adjacent ../build.py and time two CPU renders.
blender -b --factory-startup -t 16 --python-exit-code 1 -P bench.py -- --out ./trial
Use an empty output folder. The original scene and images are not opened.
"""
import bpy
import argparse
import ctypes
import hashlib
import importlib.util
import json
import os
import platform
import sys
import time
from datetime import datetime
from pathlib import Path


def peak_mib():
    """Cumulative process high-water mark, including Blender startup."""
    if sys.platform == "win32":
        from ctypes import wintypes

        class Counters(ctypes.Structure):
            _fields_ = [("cb", wintypes.DWORD), ("faults", wintypes.DWORD),
                        ("peak", ctypes.c_size_t), ("others", ctypes.c_size_t * 7)]

        counters = Counters()
        counters.cb = ctypes.sizeof(counters)
        handle = ctypes.windll.kernel32.GetCurrentProcess
        handle.restype = wintypes.HANDLE
        read = ctypes.windll.psapi.GetProcessMemoryInfo
        read.argtypes = [wintypes.HANDLE, ctypes.POINTER(Counters), wintypes.DWORD]
        if not read(handle(), ctypes.byref(counters), counters.cb):
            raise ctypes.WinError()
        return round(counters.peak / 2**20, 2)
    import resource
    value = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    return round(value / (2**20 if sys.platform == "darwin" else 1024), 2)


def cpu():
    if sys.platform == "win32":
        import winreg
        with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r"HARDWARE\DESCRIPTION\System\CentralProcessor\0") as key:
            return winreg.QueryValueEx(key, "ProcessorNameString")[0].strip()
    return platform.processor()


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


parser = argparse.ArgumentParser()
parser.add_argument("--out", type=Path, required=True)
args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
out = args.out.resolve()
if out.exists() and any(out.iterdir()):
    parser.error("Choose an empty folder for the measurement.")
src = Path(__file__).resolve().parents[1] / "build.py"
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("radio", src)
model = importlib.util.module_from_spec(spec)
spec.loader.exec_module(model)
assert model.OUT == out

report = {
    "model": "DUNE / 01",
    "buildSha256": sha(src),
    "testedAt": datetime.now().astimezone().isoformat(timespec="seconds"),
    "software": bpy.app.version_string,
    "os": platform.system(),
    "cpu": cpu(),
    "logicalCPUs": os.cpu_count(),
    "peakMiBMeaning": "Highest process working set / RSS since Blender launch. Not total system memory, VRAM or a minimum configuration.",
    "timing": "One sequential run. Timed Python model assembly, setup, and Cycles renders including JPEG save. Excludes startup, mesh counts, file checks, design and manual work.",
    "beforeModelPeakMiB": peak_mib(),
    "renders": [],
}
start = time.perf_counter()
model.build()
report["modelSeconds"] = round(time.perf_counter()-start, 3)
start = time.perf_counter()
model.setup()
report["setupSeconds"] = round(time.perf_counter()-start, 3)
scene = model.scene
scene.render.use_persistent_data = False
meshes = [o for o in model.radio.all_objects if o.type == "MESH"]
for obj in meshes:
    obj.data.calc_loop_triangles()
report.update(
    engine=scene.render.engine, device=scene.cycles.device, threads=scene.render.threads,
    meshObjects=len(meshes), triangles=sum(len(o.data.loop_triangles) for o in meshes),
    geometryScope="Radio mesh objects only, excluding floor and lights.",
    adaptive=scene.cycles.use_adaptive_sampling, threshold=round(scene.cycles.adaptive_threshold, 4),
    denoise=scene.cycles.use_denoising, afterSetupPeakMiB=peak_mib(),
)
for name, width, samples in (("preview", 720, 8), ("product", 1440, 28)):
    start = time.perf_counter()
    model.render(name, width, samples)
    elapsed = time.perf_counter()-start
    peak = peak_mib()
    file = out/(name+".jpg")
    image = bpy.data.images.load(str(file))
    dims = list(image.size)
    bpy.data.images.remove(image)
    assert dims == [width, width*3//4]
    report["renders"].append(dict(filename=file.name, pixels=dims, maxSamples=samples,
                                  seconds=round(elapsed, 3), cumulativePeakMiB=peak,
                                  sha256=sha(file)))
(out/"results.json").write_text(json.dumps(report, indent=2, ensure_ascii=False)+"\n", encoding="utf-8")

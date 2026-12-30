"""Create the self-contained CPU example + .blend file for manual GPU trials."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import json

base = Path(__file__).resolve().parents[1] / "studio-examples" / "blender"
test = base / "upgrade-test"
report = json.loads((test / "sample/results.json").read_text(encoding="utf-8"))
for path, digest in [(base / "build.py", report["buildSha256"])] + [
    (test / "sample" / r["filename"], r["sha256"]) for r in report["renders"]
]:
    assert hashlib.sha256(path.read_bytes()).hexdigest() == digest, path

with ZipFile(test / "trial.zip", "w", ZIP_DEFLATED) as z:
    for f in ["scene.blend", "build.py", "upgrade-test/bench.py", "upgrade-test/sample/results.json",
              "upgrade-test/sample/preview.jpg", "upgrade-test/sample/product.jpg"]:
        z.write(base / f, f)
    z.write(test / "试机说明.md", "试机说明.md")
    columns = "机器,内存档位,Blender 版本,渲染设备和后端,场景和帧,分辨率,采样,同时打开的软件,编辑延迟,渲染1秒,渲染2秒,渲染3秒,中位秒数,系统内存压力或峰值,交换量增幅,独显显存峰值,报错和成品差异,增量成本元"
    z.writestr("试机记录.csv", (columns + "\r\n").encode("utf-8-sig"))
with ZipFile(test / "trial.zip") as z:
    assert z.testzip() is None
    print("Verified Blender trial archive", len(z.namelist()), "files")

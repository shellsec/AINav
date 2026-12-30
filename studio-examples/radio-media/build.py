"""Reproduce locally: python -B -X utf8 build.py [--render]
Requires Python 3.10+, playwright, Chrome and optionally Blender 4.5.18 LTS.
BLENDER may point to the executable. No network requests, publishing or account login.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse, csv, hashlib, json, os, shutil, subprocess, tempfile, time, zipfile

base = Path(__file__).resolve().parent
src = (base / "../blender/scene.blend").resolve()
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--render", action="store_true", help="Use CPU to rebuild all four Blender views first")
args = parser.parse_args()
start = time.perf_counter()
if args.render:
    portable = Path(tempfile.gettempdir())/"ainav-product/blender/blender-4.5.18-windows-x64/blender.exe"
    blender = os.getenv("BLENDER") or shutil.which("blender") or portable
    before = hashlib.sha256(src.read_bytes()).digest()
    subprocess.run([str(blender), "-b", "--factory-startup", "--disable-autoexec", "-t", "12", str(src),
                    "--python-exit-code", "1", "-P", str(base / "render.py")], check=True)
    assert before == hashlib.sha256(src.read_bytes()).digest()
render_end = time.perf_counter()

shots = ["01.jpg", "02.jpg", "03.jpg"]
with sync_playwright() as p:
    browser=p.chromium.launch(channel="chrome")
    view=browser.new_page(viewport={"width":1080, "height":1440},device_scale_factor=1)
    view.route("https://**/*", lambda r:r.abort())
    view.route("http://**/*", lambda r:r.abort())
    view.goto((base/"layout.html").as_uri())
    view.evaluate("document.fonts.ready")
    errors=view.evaluate("""() => Array.from(document.querySelectorAll('article *')).filter(el => {
        const {left, top, right, bottom} = el.getBoundingClientRect();
        const paper = el.closest('article').getBoundingClientRect();
        return left<paper.left-1 || right>paper.right+1 || top<paper.top-1 || bottom>paper.bottom+1 ||
            el.scrollWidth>el.clientWidth+2 && el.clientWidth>0 || (el.tagName==='IMG' && !el.naturalWidth);
    }).map(el => el.outerHTML.slice(0,100))""")
    if errors:
        raise RuntimeError("Missing file or overflowing content: "+str(errors))
    assert view.locator("article").count() == len(shots)
    for i, name in enumerate(shots):
        panel = view.locator('article').nth(i)
        assert "合作模拟稿" in panel.inner_text() and "外观概念渲染" in panel.inner_text()
        panel.screenshot(path=base/name, type="jpeg", quality=96)
    for name in shots:
        dims = view.evaluate("""async url => {const img=new Image();img.src=url;await img.decode();
            return [img.naturalWidth,img.naturalHeight]}""", (base/name).as_uri())
        assert dims == [1080, 1440], dims
    browser.close()
laid_out = time.perf_counter()
metrics = json.loads((base/"../blender/metrics.json").read_text("utf-8"))
assert metrics['dimensionsMm'] == dict(width=180,depth=90,height=100)
assert metrics['perforations'] == 517
copy = (base / "copy.txt").read_text("utf-8")
assert all(word in copy for word in ["品牌合作模拟稿", "517", "USB-C", "外观设计", "未发布"])
assert not any(word in copy for word in ["实测好用", "支持快充", "闭眼入", "亮一点的细纹藏在旋钮侧面"])
with (base/"review.csv").open(encoding="utf-8-sig",newline="") as f:
    rows = list(csv.reader(f))
    assert len(rows) == 15 and all(len(row)==7 for row in rows)
items = shots+["copy.txt", "review.csv", "audit.md"]
with zipfile.ZipFile(base/"sample.zip","w",compression=zipfile.ZIP_DEFLATED) as archive:
    for name in items:
        archive.write(base/name,name)
with zipfile.ZipFile(base/"sample.zip") as archive:
    assert not archive.testzip() and archive.namelist() == items
    for name in items:
        assert archive.read(name) == (base/name).read_bytes()
end = time.perf_counter()
report = dict(engine="Blender Cycles CPU", threads=12,
              renderedInThisRun=args.render,
              seconds=dict(plates=json.loads((base/"plates/timings.json").read_text("utf-8")),
                           renderProcess=round(render_end-start,3) if args.render else None,
                           layoutAndJpegCheck=round(laid_out-render_end,3),
                           checksAndZip=round(end-laid_out,3), run=round(end-start,3)),
              jpegSize=[1080,1440], items=items,
              sha256=hashlib.sha256((base/"sample.zip").read_bytes()).hexdigest())
(base/"metrics.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n","utf-8")
print(json.dumps(report,ensure_ascii=False))

"""One reproducible, local radio production run. Use an empty destination per run."""
from datetime import datetime
from pathlib import Path
import argparse
import hashlib
import json
import os
import platform
import shutil
import subprocess
import sys
import tempfile
import time
import zipfile

HERE = Path(__file__).resolve().parent
BASE = HERE.parents[1]
ASSETS = BASE / "studio-examples"

def dump(file,data):
    file.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf8")

def read(file):
    return json.loads(file.read_text(encoding="utf8"))

def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()

def pack(base,output,files):
    with zipfile.ZipFile(output,"w",zipfile.ZIP_DEFLATED) as z:
        for f in files:
            z.write(base/f,f)
    with zipfile.ZipFile(output) as z:
        if z.testzip() or z.namelist()!=files or any(z.read(f)!=(base/f).read_bytes() for f in files):
            raise RuntimeError("Archive verification failed")

def run(out):
    out.mkdir(parents=True,exist_ok=True)
    if any(out.iterdir()):
        raise ValueError("Use a new output directory.")
    media=out/"social"
    model=out/"model"
    kit=out/"kit"
    for folder in [model,media,kit]:
        folder.mkdir()
    portable=Path(tempfile.gettempdir())/"ainav-product/blender/blender-4.5.18-windows-x64/blender.exe"
    blender=os.getenv("BLENDER") or shutil.which("blender") or str(portable)
    if Path(blender)==portable and digest(portable)!="8959b9801e03f57181df777b851119c82259820bc765e43754bffb0468b4254f":
        raise RuntimeError("Unexpected portable Blender executable.")
    common=[blender,"-b","--factory-startup","--disable-autoexec","-t","32"]
    script=["--python-exit-code","1","-P",str(HERE/"blender_step.py"),"--","--out",str(model)]
    stamp=lambda:datetime.now().astimezone().isoformat(timespec="milliseconds")
    log={"started":stamp(),"os":platform.system(),"logicalThreads":os.cpu_count(),"steps":[]}
    def command(argv):
        p=subprocess.run(argv,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,env={**os.environ,"PYTHONUTF8":"1"},timeout=420)
        if p.returncode:
            print(p.stdout.decode("utf-8","replace")[-1800:],flush=True)
            raise RuntimeError("Local production tool failed")
    t0=time.perf_counter()
    def step(key,fn):
        t=time.perf_counter()
        start=stamp()
        fn()
        end=stamp()
        s=round(time.perf_counter()-t,4)
        log["steps"].append(dict(id=key,started=start,ended=end,seconds=s))
        print(key,s,flush=True)
        dump(out/"run.json",log)

    step("model",lambda:command(common+script))
    scene_hash=digest(model/"scene.blend")
    step("still",lambda:command(common+[str(model/"scene.blend")]+script))
    def plates():
        shutil.copyfile(ASSETS/"radio-media/render.py",media/"render.py")
        command([blender,"-b","--factory-startup","--disable-autoexec","-t","12",str(model/"scene.blend"),
                 "--python-exit-code","1","-P",str(media/"render.py")])
        if digest(model/"scene.blend")!=scene_hash:
            raise ValueError("Saved scene changed")
        stats=read(model/"render.json")
        if stats["dimensionsMm"]!={"width":180,"depth":90,"height":100} or stats["perforations"]!=517:
            raise ValueError("Brief mismatch")
        dump(out/"facts.json",{"name":"DUNE / 01 桌面收音机","dimensionsMm":stats["dimensionsMm"],
          "grilleHoles":stats["perforations"],"brief":"仅供外观展示。象牙白面板、橘色外壳、带橘色标线的旋钮，背面四颗螺钉。USB-C 仅为接口造型。没有实物性能测试。",
          "views":list(read(media/"plates/timings.json"))})
    step("plates",plates)
    def draft():
        weights=Path(os.getenv("PRODUCT_LLM_HOME") or os.getenv("CUP_LLM_HOME") or Path(tempfile.gettempdir())/"ainav-cup399/llm")/"model.gguf"
        with weights.open("rb") as f:
            h=hashlib.sha256()
            for chunk in iter(lambda:f.read(1048576),b""):h.update(chunk)
        if h.hexdigest()!="9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031":
            raise ValueError("Expected the local Qwen3-0.6B Q8_0 weights")
        command(["node",str(HERE/"editor.mjs"),str(out)])
        log["modelSha256"]=h.hexdigest()
    step("draft",draft)
    for stage in ["review","post","kit"]:
        step(stage,lambda:command([sys.executable,"-B","-X","utf8",str(HERE/"publish_local.py"),str(out),stage]))
    def check():
        from PIL import Image
        import fitz
        for f,size in {"model/hero.jpg":(1440,1080),"model/wire.jpg":(1280,960),
                       **{"social/0%d.jpg"%i:(1080,1440) for i in range(1,4)}}.items():
            with Image.open(out/f) as im:
                im.load()
                if im.size!=size:raise ValueError("Bad image size")
        if read(model/"render.json")["glbTriangles"]!=100532:raise ValueError("Bad mesh count")
        with fitz.open(kit/"pitch.pdf") as pdf:
            assert len(pdf)==2 and (kit/"pitch.pdf").stat().st_size<10000000
        shutil.copyfile(ASSETS/"blender/build.py",model/"build.py")
        pack(out,out/"delivery.zip",[
            "model/scene.blend","model/model.glb","model/build.py","model/hero.jpg","model/wire.jpg",
            "social/01.jpg","social/02.jpg","social/03.jpg","social/copy.txt","social/review.csv",
            "kit/pitch.pdf","kit/pitch.json","kit/metrics.csv","kit/invitation.txt"])
    step("pack",check)
    log.update(ended=stamp(),wallSeconds=round(time.perf_counter()-t0,4))
    log["activeSeconds"]=round(sum(row["seconds"] for row in log["steps"]),4)
    log["files"]={p.relative_to(out).as_posix():{"sha256":digest(p),"bytes":p.stat().st_size}
                  for p in sorted(out.rglob("*")) if p.is_file() and p.name!="run.json"}
    dump(out/"run.json",log)
    from report import make_report
    make_report(out)
    print("OK",log["wallSeconds"],digest(out/"delivery.zip"))

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out",type=Path,required=True)
    run(parser.parse_args().out.resolve())

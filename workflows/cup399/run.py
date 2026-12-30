"""Repeat this one approved sample locally. No API calls, no external delivery."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime,timezone
from time import perf_counter
import subprocess, tempfile, json, shutil, os, sys

src=Path(__file__).resolve().parents[2]
def now():return datetime.now(timezone.utc).isoformat(timespec="milliseconds")
def main():
    start=now()
    t=perf_counter()
    folder=Path(tempfile.mkdtemp(prefix="cup-order-"))
    print("Project copy:",folder,flush=True)
    target=folder/"case399"
    code=folder/"workflows/cup399"
    (target/"trace").mkdir(parents=True)
    (target/"photos").mkdir()
    events=[]
    env=os.environ.copy()
    env.update(PYTHONUTF8="1",CUP_FILM_TMP=str(folder/"render"),CUP_TTS_TMP=str(folder/"tts-cache"))
    env.setdefault("CUP399_TTS_MODELS",str(Path(tempfile.gettempdir())/"ainav-cup399/tts"))
    def timed(name,fn):
        stamp=now();ts=perf_counter()
        fn()
        event=dict(name=name,start=stamp,end=now(),seconds=round(perf_counter()-ts,4))
        events.append(event);print(event,flush=True)
    def stage():
        for f in ["local-plans.js","local-hardware-data.js","local-capacity.js","studio-orders.js","studio-market.js"]:
            shutil.copyfile(src/f,folder/f)
        shutil.copytree(src/"workflows"/"cup399",code,ignore=shutil.ignore_patterns("__pycache__"))
        for f in ["studio-intake.json","check-delivery.cjs"]:
            shutil.copyfile(src/"workflows"/f,folder/"workflows"/f)
    def cmd(name,exe,*args):
        def call():
            with (folder/(name+".log")).open("wb") as log:
                subprocess.run([exe,*args],cwd=code,env=env,stdout=log,check=True)
        timed(name,call)
    def inputs():
        # These inputs have already been reviewed. No stock images or network fallback.
        manifest=json.loads((src/"case399/trace/package.json").read_text(encoding="utf8"))
        import hashlib
        for i in range(1,7):
            photo="photos/%02d.jpg"%i
            f=src/"case399"/photo
            record=next(e for e in manifest["files"] if "/03-场景图/%02d-"%i in e["name"])
            if hashlib.sha256(f.read_bytes()).hexdigest()!=record["sha256"]:
                raise ValueError("Changed photo "+photo)
            shutil.copyfile(f,target/photo)
        for f in ["score.wav","trace/images.json"]:
            shutil.copyfile(src/"case399"/f,target/f)
    timed("isolate",stage)
    cmd("agent","node","llm.mjs")
    cmd("quote","node","intake.cjs","--sample","--from-llm")
    rec=json.loads((target/"trace/dispatch.json").read_text(encoding="utf8"))
    master=json.loads((src/"case399/trace/dispatch.json").read_text(encoding="utf8"))
    if rec["brief"]!=master["brief"] or rec["quote"]["price"]!=399 or rec["result"]["order"]!=master["result"]["order"]:
        raise ValueError("Different order. Stop for review before reusing creative assets.")
    timed("approved_assets",inputs)
    with ThreadPoolExecutor(max_workers=2) as pool:
        jobs=[pool.submit(cmd,"voice",sys.executable,"tts-local.py","--neural"),
              pool.submit(cmd,"3d",sys.executable,"film.py")]
        for job in jobs:job.result()
    cmd("post",sys.executable,"finish.py")
    cmd("qa_pack",sys.executable,"package.py","--replay")
    result=dict(start=start,end=now(),seconds=round(perf_counter()-t,4),steps=sorted(events,key=lambda x:x["start"]),
        note="本地复跑。复用六张审核过的图、定稿、音标、配乐及模型权重。复跑重新推理、核价、渲染、配音、合成、质检与打包。")
    (target/"trace/replay.json").write_text(json.dumps(result,indent=2,ensure_ascii=False),encoding="utf8")
    print("ZIP:",target/"morning-blue.zip",result["seconds"],"s")
if __name__=="__main__":main()

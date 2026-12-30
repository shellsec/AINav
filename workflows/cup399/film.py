"""CPU product film. No downloads. Requires g++ with OpenMP and ffmpeg with libx264."""
from pathlib import Path
from datetime import datetime, timezone
from time import perf_counter
import shutil,os,subprocess,tempfile,json,sys
here=Path(__file__).resolve().parent
work=Path(os.environ.get("CUP_FILM_TMP",Path(tempfile.gettempdir())/"ainav-cup399"/"film"))
trace=here.parent.parent/"case399"/"trace"/"film.json"
work.mkdir(parents=True,exist_ok=True)
trace.parent.mkdir(parents=True,exist_ok=True)
ffmpeg=os.getenv("FFMPEG") or shutil.which("ffmpeg")
if not ffmpeg:
    sys.exit("Set FFMPEG or put it on PATH.")
def timestamp():return datetime.now(timezone.utc).isoformat(timespec="milliseconds")
def timed(name, action):
    start=timestamp();s=perf_counter()
    action()
    event=dict(name=name,start=start,end=timestamp(),seconds=round(perf_counter()-s,4))
    print(event,flush=True)
    events.append(event)
events=[]
os.environ["OMP_NUM_THREADS"]=os.getenv("CUP_THREADS","24")
start=timestamp();ts=perf_counter()
shutil.copyfile(here/"film.cpp",work/"film.cpp")
exe="film.exe" if os.name=="nt" else "film"
timed("compile",lambda:subprocess.run(["g++","-O3","-ffast-math","-march=native","-fopenmp","-std=c++17","-o",exe,"film.cpp"],cwd=work,check=True))
render_start=timestamp()
s=perf_counter()
with subprocess.Popen([ffmpeg,"-loglevel","error","-y","-f","rawvideo","-s:v","1080x1920","-pix_fmt","rgb24","-framerate","24","-i","-","-an","-vf","scale=out_color_matrix=bt709,format=yuv420p","-colorspace","bt709","-color_trc","bt709","-color_primaries","bt709","-c:v","libx264","-crf","13","-preset","veryfast","-threads","10","-movflags","+faststart","base.mp4"],cwd=work,stdin=subprocess.PIPE) as stream:
    def render(i):
        subprocess.run([str(work/exe),"1080","1920",str(i*120),"120","4"],cwd=work,stdout=stream.stdin,check=True)
    for i,name in enumerate(["reveal","macro","hero"]):
        timed(name,lambda:render(i))
    def flush():
        stream.stdin.close()
        if stream.wait()!=0:raise RuntimeError("FFmpeg failed")
    timed("encode_flush",flush)
end=timestamp()
result=dict(start=start,end=end,seconds=round(perf_counter()-ts,4),renderStart=render_start,renderSeconds=round(perf_counter()-s,4),engine="C++17 + OpenMP · CPU SDF + FFmpeg libx264",size=[1080,1920],fps=24,frames=360,samplesPerPixel=4,threads=int(os.environ["OMP_NUM_THREADS"]),steps=events,bytes=(work/"base.mp4").stat().st_size)
trace.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
print(result,flush=True)

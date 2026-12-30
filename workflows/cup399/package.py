"""Validate all final media and assemble a client-only ZIP plus a public process record."""
from pathlib import Path
from datetime import datetime,timezone
from time import perf_counter
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib,json,subprocess,sys,os,wave
from PIL import Image

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[1]/"case399"
def now():return datetime.now(timezone.utc).isoformat(timespec="milliseconds")
def read(name):return json.loads((OUT/"trace"/(name+".json")).read_text(encoding="utf-8-sig"))
def seconds(a,b):return round((datetime.fromisoformat(b.replace("Z","+00:00"))-datetime.fromisoformat(a.replace("Z","+00:00"))).total_seconds(),3)
def save(name,data): (OUT/"trace"/(name+".json")).write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
def check_media():
    started=now();t=perf_counter()
    meta={}
    def check(condition,msg):
        if not condition:raise ValueError(msg)
    for i in range(1,7):
        f=f"photos/{i:02}.jpg"
        with Image.open(OUT/f) as im:
            check(im.size==(1024,1024) and im.format=="JPEG",f)
            im.verify()
            meta[f]="JPEG · 1024 × 1024"
    with wave.open(str(OUT/"voice.wav")) as w:
        check(w.getframerate()==48000 and w.getnframes()==720000 and w.getnchannels()==1,"voice")
        meta["voice.wav"]="WAV · 48 kHz · 15 s"
    result=subprocess.run(["node",str(HERE.parent/"check-delivery.cjs"),"morning-blue.mp4"],cwd=OUT,capture_output=True,encoding="utf8",check=True)
    meta["morning-blue.mp4"]=result.stdout.splitlines()[0]
    movie=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_entries","stream=codec_name,codec_type,width,height,duration,nb_frames,r_frame_rate,sample_rate,channels","-of","json","morning-blue.mp4"],cwd=OUT))
    video,audio=movie["streams"]
    check(int(video["nb_frames"])==360 and float(video["duration"])==15 and abs(float(audio["duration"])-15)<0.10,"frame or track duration")
    sub=(OUT/"captions.srt").read_text(encoding="utf8")
    check(sub.count("-->")==3 and all(s in sub for s in read("copy")["final"]["captions"]),"SRT")
    check((OUT/"copy.txt").stat().st_size>160 and "¥399" in (OUT/"quote.txt").read_text(encoding="utf8"),"missing copy or quote")
    check(read("dispatch")["quote"]["price"]==399 and len(read("dispatch")["tasks"])==9,"order mismatch")
    check(len(set(hashlib.sha256(f.read_bytes()).digest() for f in (OUT/"photos").glob("*.jpg")))==6,"duplicate images")
    subprocess.run([os.getenv("FFMPEG","ffmpeg"),"-loglevel","error","-xerror","-i","morning-blue.mp4","-f","null","-"],cwd=OUT,stdout=subprocess.DEVNULL,check=True)
    result={"start":started,"end":now(),"seconds":round(perf_counter()-t,4),"media":meta,"streams":movie["streams"],"captions":3,"decode":"PASS"}
    save("quality",result)
    return result

def archive():
    started=now();t=perf_counter()
    files={"quote.txt":"01-商品上新报价.txt","copy.txt":"02-晨蓝陶杯文案与分镜.txt","morning-blue.mp4":"04-晨蓝陶杯-竖屏.mp4","voice.wav":"05-普通话配音.wav","captions.srt":"06-普通话字幕.srt","score.mp3":"07-原创配乐.mp3"}
    for row in read("images"):
        num=str(row["id"]).zfill(2)
        files["photos/"+num+".jpg"]="03-场景图/"+num+"-"+row["title"]+".jpg"
    folder="晨蓝陶杯-样片/"
    manifest=[dict(name=folder+dest,bytes=(OUT/file).stat().st_size,sha256=hashlib.sha256((OUT/file).read_bytes()).hexdigest()) for file,dest in files.items()]
    target=OUT/"morning-blue.zip"
    tmp=target.with_suffix(".tmp")
    with ZipFile(tmp,"w",ZIP_DEFLATED,compresslevel=3) as z:
        for file,dest in files.items():z.write(OUT/file,folder+dest)
        z.writestr(folder+"交付说明.txt","晨蓝陶杯 · 模拟上新订单　OPC-399-CUP\n\n先看 04 竖屏成片。片内已有字幕与配音，另附 SRT 和独立声音文件，便于剪辑。商品图均为 1024 × 1024 JPG。\n\n本次为创意演示，未代表真实客户验收。拍摄感静帧由 ImageGen 生成，动画由本机三维重建渲染。正式上架前请与实物逐项核对形状、比例与颜色，并核对素材、配乐和音色授权。")
    with ZipFile(tmp) as z:
        assert not z.testzip()
        for e in manifest:
            if hashlib.sha256(z.read(e["name"])).hexdigest()!=e["sha256"]:raise ValueError(e["name"])
    tmp.replace(target)
    result=dict(start=started,end=now(),seconds=round(perf_counter()-t,4),zipBytes=target.stat().st_size,sha256=hashlib.sha256(target.read_bytes()).hexdigest(),files=manifest)
    save("package",result)
    return result

def overview():
    a=read("intake");d=read("dispatch");llm=read("llm");pics=read("images");tts=read("tts-neural");film=read("film");post=read("post");p=read("package")
    dates=sorted([e["start"] for e in pics]);stop=max(e["end"] for e in pics)
    data=dict(brief=a["brief"],quote=d["quote"],tasks=d["tasks"],first=a["began"],last=p["end"],elapsed=seconds(a["began"],p["end"]),intake=a["steps"],
        dispatchSeconds=d["ms"]/1000,aiSeconds=seconds(llm["start"],llm["end"]),inference=llm["steps"],copy=read("copy"),
        photos=pics,photoSeconds=seconds(dates[0],stop),conversionSeconds=read("conversion")["ms"]/1000,
        voice=tts,take=read("tts-take1")["elapsedS"],music=read("score"),film=film,post=post,qa=read("quality"),zip=p)
    data.update(dispatchStart=d["began"],conversionStart=read("conversion")["start"],sapi=read("tts"),takeStart=read("tts-take1")["start"],
        weights=next(e for e in read("llm-setup")["steps"] if e["id"]=="model-source-2"),voiceSetup=read("tts-setup"))
    (OUT/"report.js").write_text("const cupRun = "+json.dumps(data,ensure_ascii=False,indent=2).replace("<","\\u003c")+";\n",encoding="utf-8")
    if (OUT/"trace/replay.json").exists():
        (OUT/"replay.js").write_text("const cupReplay = "+json.dumps(read("replay"),ensure_ascii=False,indent=2).replace("<","\\u003c")+";\n",encoding="utf-8")
    print({k:data[k] for k in ("first","last","elapsed","aiSeconds","photoSeconds")})
if __name__=="__main__":
    if "--report-only" not in sys.argv:
        check_media()
        archive()
    if "--replay" not in sys.argv:
        overview()

"""Offline 30-second rehearsal. Requires the AINav voice stack, Chrome, FFmpeg + FFprobe."""
from time import perf_counter
START=perf_counter()
from pathlib import Path
import hashlib,json,sys,os,tempfile,subprocess,shutil
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parents[1]/"workflows/product"))
import voice
from voice import np,wavfile,ort,jieba
from playwright.sync_api import sync_playwright

def tool(name,default):
    return os.getenv(name) or shutil.which(name.lower()) or default
FF=tool("FFMPEG",r"D:\Program Files\ApowerREC\App\ApowerREC\x64\ffmpeg.exe")
PROBE=tool("FFPROBE",r"D:\Program Files\Tencent\QQBrowser\22.7.7007.400\ffmpeg\ffprobe.exe")
def invoke(*args,cwd=None):
    proc=subprocess.run(args,cwd=cwd,capture_output=True,timeout=180)
    if proc.returncode:
        raise RuntimeError(proc.stderr.decode("utf8","replace")[-1600:])
    return proc.stdout

# Durations are measured in 25 fps frames so cuts and subtitle changes match.
CUES=[
 (0,"两张菜单合计都是一百五十一元","两张菜单合计都是 151 元"),
 (65,"敢直接发吗？","敢直接发吗？"),
 (100,"同一天，同规格，没促销。","同一天、同规格、无促销"),
 (165,"找找哪两杯错了。","找找哪两杯错了"),
 (225,"金橘贵了两块。","金橘贵了 2 元"),
 (275,"青提便宜两块。","青提便宜了 2 元"),
 (325,"总价刚好抵消。","两处差价刚好抵消"),
 (375,"三杯金橘，一杯青提。","3 杯金橘，1 杯青提"),
 (438,"按错价多收四块。","按错价就会多收 4 元"),
 (500,"先问清活动价。","先问清活动价"),
 (550,"再按编号核对。","再按编号核对"),
 (600,"改完，再看顾客端。","改完，再看顾客端"),
 (650,"你店里，哪张菜单最容易漏改？","你店里哪张菜单最容易漏改？"),
]
FPS=25
RATE=48000
END=750
def end(i):
    return CUES[i+1][0] if i+1<len(CUES) else END

def synth(tmp):
    jieba.setLogLevel(40)
    folder=Path(os.environ.get("PRODUCT_TTS_MODELS") or os.environ.get("CUP399_TTS_MODELS")
                or Path(tempfile.gettempdir()) / "ainav-cup399/tts")
    for name,digest in voice.HASHES.items():
        if hashlib.sha256((folder/name).read_bytes()).hexdigest()!=digest:
            raise ValueError("本机语音包与工作室版本不符")
    vocab=json.loads((folder/"tokenizer.json").read_text(encoding="utf-8"))["model"]["vocab"]
    styles=np.fromfile(folder/"zf_xiaoxiao.bin",dtype="float32").reshape(-1,1,256)
    opts=ort.SessionOptions()
    opts.intra_op_num_threads=6
    opts.inter_op_num_threads=1
    session=ort.InferenceSession(str(folder/"model_quantized.onnx"),sess_options=opts,
                               providers=["CPUExecutionProvider"])
    track=np.zeros(30*RATE,dtype=np.float32)
    segments=[]
    for i,(f,spoken,caption) in enumerate(CUES):
        start=f/FPS+.1
        avail=(end(i)-f)/FPS-.18
        ids=[vocab[c] for c in voice.phonemes(spoken)]
        x=session.run(None,{"input_ids":np.array([[0,*ids,0]],dtype="int64"),
                    "style":styles[len(ids)],"speed":np.array([1.0],dtype="float32")})[0].ravel()
        x=x/np.max(np.abs(x))
        edges=np.flatnonzero(np.abs(x)>.006)
        x=x[max(0,edges[0]-800):edges[-1]+1500]
        pace=max(.93,len(x)/(24000*avail))
        if pace>1.38:raise ValueError((spoken,pace))
        wavfile.write(tmp/"raw.wav",24000,np.round(x*28000).astype(np.int16))
        invoke(FF,"-y","-nostdin","-v","error","-i","raw.wav","-af",f"atempo={pace:.5f}",
               "-ar",str(RATE),"paced.wav",cwd=tmp)
        sr,samp=wavfile.read(tmp/"paced.wav")
        assert sr==RATE
        s=samp.astype(np.float32)/32768
        finish=start+len(s)/RATE
        assert len(s)>RATE*.5 and finish<=end(i)/FPS,(spoken,finish)
        ramp=int(RATE*.012)
        s[:ramp]*=np.linspace(0,1,ramp)
        s[-ramp:]*=np.linspace(1,0,ramp)
        pos=round(start*RATE)
        track[pos:pos+len(s)]=s*min(.84/np.max(np.abs(s)),.125/np.sqrt(np.mean(s*s)))
        segments.append(dict(text=spoken,start=round(start,3),end=round(finish,3),tempo=round(pace,3)))
    wavfile.write(tmp/"voice.wav",RATE,np.round(track*32767).astype(np.int16))
    return segments

def frames(tmp):
    times=sorted(set(range(0,END,FPS))|{cue[0] for cue in CUES}|{145,640})
    times.append(END)
    with sync_playwright() as p:
        browser=p.chromium.launch(channel="chrome")
        page=browser.new_page(viewport={"width":540,"height":960},device_scale_factor=2)
        page.route("http://**/*",lambda route:route.abort())
        page.route("https://**/*",lambda route:route.abort())
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto((HERE/"layout.html").as_uri())
        page.add_style_tag(path=HERE/"film.css")
        page.add_script_tag(url=(HERE/"film.js").as_uri())
        page.evaluate("document.fonts.ready")
        lines=["ffconcat version 1.0"]
        for f,next_f in zip(times,times[1:]):
            caption=next(c[2] for c in reversed(CUES) if f>=c[0])
            page.evaluate("v=>scene(v.f,v.caption)",dict(f=f,caption=caption))
            frame=f"pose{f:04d}.png"
            page.screenshot(path=tmp/frame)
            lines.extend([f"file {frame}",f"duration {(next_f-f)/FPS:.2f}"])
        lines.append(f"file {frame}")
        (tmp/"shots.txt").write_text("\n".join(lines)+"\n",encoding="ascii")
        assert not errors,errors
        browser.close()
    return len(times)-1

def encode(tmp):
    invoke(FF,"-y","-nostdin","-v","error","-f","concat","-safe","1","-i","shots.txt","-i","voice.wav",
           "-vf","fps=25,format=yuv420p","-t","30","-c:v","libx264","-threads","10",
           "-crf","16","-preset","veryfast","-c:a","aac","-b:a","160k","-movflags","+faststart",
           "demo.mp4",cwd=tmp)

def verify(tmp):
    streams=json.loads(invoke(PROBE,"-v","error","-of","json","-count_frames",
           "-show_entries","stream=codec_name,width,height,avg_frame_rate,nb_read_frames,duration,sample_rate,channels",
           "demo.mp4",cwd=tmp))["streams"]
    v,a=streams
    assert v["codec_name"]=="h264" and a["codec_name"]=="aac",streams
    assert v["width"]==1080 and v["height"]==1920 and v["avg_frame_rate"]=="25/1",v
    assert int(v["nb_read_frames"])==END and float(v["duration"])==30 and abs(float(a["duration"])-30)<.05,streams
    invoke(FF,"-nostdin","-v","error","-xerror","-i","demo.mp4","-f","null","-",cwd=tmp)
    invoke(FF,"-y","-nostdin","-v","error","-i","demo.mp4","-vn",
               "-f","s16le","-ar","48000","-ac","1","verify.pcm",cwd=tmp)
    samples=np.fromfile(tmp/"verify.pcm",dtype="<i2").astype(float)
    for i,(f,_,_) in enumerate(CUES):
        x=samples[f*RATE//FPS:end(i)*RATE//FPS]
        assert np.sqrt(np.mean(x*x))>85,(i,"no voice")
    return streams

def main():
    timer=START
    metrics={"voice":"Kokoro-82M ONNX INT8 / zf_xiaoxiao / CPU","music":False,"seconds":{}}
    def lap(name):
        nonlocal timer
        t=perf_counter()
        metrics["seconds"][name]=round(t-timer,3)
        print(name,metrics["seconds"][name],flush=True)
        timer=t
    with tempfile.TemporaryDirectory(prefix="ainav-traffic-") as scratch:
        tmp=Path(scratch)
        metrics["segments"]=synth(tmp)
        lap("setupAndSpeech")
        metrics["layouts"]=frames(tmp)
        lap("layout")
        encode(tmp)
        lap("encode")
        metrics["streams"]=verify(tmp)
        lap("verify")
        shutil.copyfile(tmp/"demo.mp4",HERE/"demo.mp4")
        subtitles=[]
        for i,(start,_,caption) in enumerate(CUES):
            subtitles.append(f"{i+1}\n{voice.srt_time(start/FPS)} --> {voice.srt_time(end(i)/FPS)}\n{caption}\n")
        (HERE/"demo.srt").write_text("\n".join(subtitles),encoding="utf8")
        metrics["sha256"]=hashlib.sha256((HERE/"demo.mp4").read_bytes()).hexdigest()
        metrics["bytes"]=(HERE/"demo.mp4").stat().st_size
    metrics["seconds"]["total"]=round(perf_counter()-START,3)
    (HERE/"demo.json").write_text(json.dumps(metrics,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
    print("total",metrics["seconds"]["total"])
if __name__=="__main__":
    main()

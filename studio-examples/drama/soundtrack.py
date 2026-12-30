"""Build all local dialogue plus synthetic rain, door mechanisms and track sounds."""
import hashlib, importlib.util, json, os, sys, time, tempfile
from pathlib import Path
from datetime import datetime,timezone
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

HERE = Path(__file__).resolve().parent
LIB = HERE / "voice.py" if (HERE / "voice.py").exists() else HERE.parents[1] / "workflows/product/voice.py"
spec = importlib.util.spec_from_file_location("g2p", LIB)
g2p = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g2p)
CACHE = Path(os.getenv("FOG_CACHE", Path(tempfile.gettempdir())/"ainav-product/fog"))
CACHE.mkdir(parents=True,exist_ok=True)
RATE = 48000
LINES = [
    (.45, 3.69, "乘客", "末班车，又停在了雾桥。"),
    (4.02, 6.93, "乘客", "这里已经废弃三年了。"),
    (7.54,10.64, "乘客", "站台上，只有一把红伞。"),
    (11.24,13.80,"乘客", "师傅，您在等谁？"),
    (14.25,17.01,"司机", "这一站，没人上车。"),
    (17.64,21.23,"乘客", "那您，为什么要停三十秒？"),
    (22.12,24.48,"司机", "因为你每晚，"),
    (24.95,27.68,"司机", "都在这里下车。"),
]
def now():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds")
def build():
    start=now()
    origin=time.perf_counter()
    model = Path(os.environ.get("PRODUCT_TTS_MODELS") or os.environ.get("CUP399_TTS_MODELS")
                 or Path(tempfile.gettempdir())/"ainav-cup399/tts")
    for f,h in {**g2p.HASHES,"zf_xiaoyi.bin":"bc1555c5c486099196ac254bae5e0bb543c121952a3092f50b7d8724f1bc36b3"}.items():
        if hashlib.sha256((model/f).read_bytes()).hexdigest()!=h: raise ValueError(f)
    voc=json.loads((model/"tokenizer.json").read_text(encoding="utf-8"))["model"]["vocab"]
    actors={"乘客":"zf_xiaoxiao","司机":"zf_xiaoyi"}
    vectors={role:np.fromfile(model/(voice+".bin"),dtype="float32").reshape(-1,1,256) for role,voice in actors.items()}
    options=g2p.ort.SessionOptions()
    options.intra_op_num_threads=6
    options.inter_op_num_threads=1
    session=g2p.ort.InferenceSession(str(model/"model_quantized.onnx"),sess_options=options,providers=["CPUExecutionProvider"])
    spoken=np.zeros((30*RATE,2),dtype=np.float32)
    events=[]
    g2p.jieba.setLogLevel(40)
    srt=[]
    for index,(begin,stop,role,line) in enumerate(LINES,1):
        t=time.perf_counter()
        ids=[voc[c] for c in g2p.phonemes(line)]
        x=session.run(None,{"input_ids":np.array([[0,*ids,0]],dtype="int64"),
                              "style":vectors[role][len(ids)],"speed":np.array([.96],dtype="float32")})[0].ravel()
        y,_ = g2p.tempo(x)
        # Give the operator a lower, more distant radio sound.
        length=min(int((stop-begin)*RATE),int(len(y)*(1.145 if role=="司机" else 1.035)))
        y=np.interp(np.linspace(0,len(y)-1,length),np.arange(len(y)),y)
        if role=="司机":
            y=sosfilt(butter(2,(125,4300),fs=RATE,btype="bandpass",output="sos"),y)
        y*=.78/max(abs(y))
        point=int(begin*RATE)
        for ch in range(2):
            spoken[point:point+length,ch]+=y
            for offset,s in [(.059,.094),(.13,.036),(.245,.020)]:
                pos=point+int((offset+ch*.008)*RATE)
                spoken[pos:pos+length,ch]+=y*s
        event=dict(text=line,role=role,start=begin,end=round(begin+length/RATE,4),seconds=g2p.elapsed(t))
        events.append(event)
        srt.append(f"{index}\n{g2p.srt_time(begin-.09)} --> {g2p.srt_time(stop)}\n{line}\n")
        print(event,flush=True)
    (HERE/"dialogue.srt").write_text("\n".join(srt),encoding="utf8")
    tt=time.perf_counter()
    rng=np.random.default_rng(3029)
    n=len(spoken)
    t=np.arange(n)/RATE
    def band(lo,hi):
        w=sosfilt(butter(3,(lo,hi),fs=RATE,btype="bandpass",output="sos"),rng.normal(size=n))
        return w/np.std(w)
    def env(a,peak,d):
        return np.minimum(1,np.maximum(0,(t-a)/max(peak-a,.001))) * np.exp(-np.maximum(0,t-peak)/d)
    rain=np.interp(t,[0,2.9,3.7,9.9,11,20.5,22,25,26.8,28.5,30],[.10,.16,.56,.74,.25,.16,.65,.3,.25,.13,0])
    motion=np.interp(t,[0,.12,2.8,3.9,25,25.8,27.7,29.5,30],[.1,1,.4,0,0,.34,1,.10,0])
    track=band(33,165)*(.005+.033*motion)
    for s in (.18,.37,1.03,1.27,2.13,2.47,26.16,26.51,27.12,27.39,27.76,27.97,28.32,28.47):
        track+=env(s,s+.012,.049)*band(85,359)*.052
    for s in (3.26,14,21.57,24.60):
        track+=env(s,s+.02,.103)*band(46,479)*.061
    for ch in range(2):
        layer=track.copy()
        layer+=band(1300,7950)*rain*(.023+.003*np.sin(t*2.8))
        layer+=band(209,900)*rain*.017
        layer+=band(56,540)*motion*.012
        for s in (3.27,21.62,24.52):
            layer+=band(1200,3150)*env(s,s+.06,.23)*.022
        for _ in range(450):
            startp=int(rng.uniform(0,29.91)*RATE)
            z=np.arange(1600)/RATE
            layer[startp:startp+len(z)] += rain[startp]*rng.uniform(.012,.095)*np.sin(z*rng.uniform(13500,38900))*np.exp(-z*181)
        spoken[:,ch]+=layer * np.minimum(1,t*12) * np.minimum(1,(30-t)*2.6)
    wavfile.write(CACHE/"mix.wav",RATE,(np.clip(spoken,-.972,.972)*32767).astype(np.int16))
    record=dict(start=start,end=now(),elapsedS=g2p.elapsed(origin),engine="Kokoro-82M v1.0 INT8 CPU + Misaki",voices=actors,
                parts=events,foley="程序合成雨声、钢轨声、车门气动声。无音乐。",mixS=g2p.elapsed(tt))
    (CACHE/"voice-record.json").write_text(json.dumps(record,ensure_ascii=False,indent=2),encoding="utf8")

if __name__=="__main__": build()

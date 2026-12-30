"""Master the approved local 3D render, speech, copy and original score."""
from pathlib import Path
from datetime import datetime,timezone
from time import perf_counter
import json,os,shutil,subprocess,tempfile,sys

BASE=Path(__file__).resolve().parent
OUT=BASE.parents[1]/"case399"
FILM=Path(os.environ.get("CUP_FILM_TMP",Path(tempfile.gettempdir())/"ainav-cup399"/"film"))/"base.mp4"
FF=os.getenv("FFMPEG") or shutil.which("ffmpeg")
if not FF: raise SystemExit("Set FFMPEG or put ffmpeg on PATH.")
def load(p):return json.loads(p.read_text(encoding="utf-8-sig"))
def now():return datetime.now(timezone.utc).isoformat(timespec="milliseconds")
events=[]
def timed(label,fn):
    a=now(); t=perf_counter()
    fn()
    events.append(dict(name=label,start=a,end=now(),seconds=round(perf_counter()-t,4)))
    print(events[-1],flush=True)
def ff(*args):
    subprocess.run([FF,"-hide_banner","-loglevel","error","-y",*map(str,args)],cwd=OUT,check=True,stdout=subprocess.DEVNULL)
def stamp(sec,srt=False):
    ms=round(sec*1000)
    return f"00:00:{ms//1000:02},{ms%1000:03}" if srt else f"0:00:{ms//1000:02}.{ms%1000//10:02}"
edit=load(BASE/"edit.json")
voice=load(OUT/"trace/tts-neural.json")
brief=load(OUT/"trace/dispatch.json")
llm=load(OUT/"trace/llm.json")
assert llm["original"]==brief["brief"] and llm["order"]["order"]==brief["result"]["order"]
assert brief["result"]["order"]["duration"]==15 and brief["result"]["order"]["images"]==6
assert [x["text"] for x in voice["segments"]]==edit["captions"]
assert voice["seconds"]==15
script=edit["captions"]
def text_outputs():
    copy=[edit["brand"]+"　｜　"+edit["tagline"],"","商品页标题",edit["headline"],"","上新正文",edit["story"],edit["cta"],"","15 秒竖屏片 · 分镜与口播"]
    for i,(x,y) in enumerate(zip(edit["shots"],script)):
        copy.extend(["",f"{5*i:02}–{5*i+5:02} 秒　"+x,"旁白　"+y])
    (OUT/"copy.txt").write_text("\n".join(copy)+"\n",encoding="utf-8")
    (OUT/"trace/copy.json").write_text(json.dumps(dict(original=llm["copy"],final=edit,note="本地千问生成初稿，Codex 终审改写。口播、脚本及分镜为本次创作，无容量、工艺和产地承诺。"),ensure_ascii=False,indent=2),encoding="utf-8")
def subtitles():
    ass=r"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Hero,Noto Serif SC,102,&H00472A0B,&H00472A0B,&H00000000,&H00000000,-1,0,0,0,100,100,12,0,1,0,0,5,0,0,0,1
Style: Stamp,Arial,27,&H00472A0B,&H00472A0B,&H00000000,&H00000000,-1,0,0,0,100,100,7,0,1,0,0,5,0,0,0,1
Style: Sub,Microsoft YaHei,52,&H00F5FCFF,&H00FFFFFF,&H930C0B0A,&H77070605,0,0,0,0,100,100,2,0,1,1.4,1.8,5,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    def line(t,u,style,fx,label):
        return "Dialogue: 1,"+stamp(t)+","+stamp(u)+","+style+",,0,0,0,,{"+fx+"}"+label+"\n"
    ass+=line(.25,4.72,"Stamp",r"\pos(540,207)\fad(450,400)","MORNING BLUE")
    ass+=line(.32,4.72,"Hero",r"\move(540,349,540,305,0,2600)\fad(650,400)","一抹晨蓝")
    ass+=line(10.14,14.96,"Hero",r"\move(540,295,540,254,0,2500)\fad(550,350)",edit["brand"])
    ass+=line(10.86,14.96,"Stamp",r"\pos(540,372)\fad(550,350)","MORNING BLUE")
    srt=[]
    for i,part in enumerate(voice["segments"]):
        a=max(i*5+.05,part["start"]-.13);b=min(i*5+4.85,part["end"]+.43)
        assert a<b
        srt.append(f"{i+1}\n{stamp(a,True)} --> {stamp(b,True)}\n{part['text']}\n")
        ass+=line(a,b,"Sub",r"\pos(540,1560)\blur0.5\fad(160,220)",part["text"].rstrip("。").replace("，","　"))
    (OUT/"captions.srt").write_text("\n".join(srt),encoding="utf-8")
    (OUT/"trace/titles.ass").write_text(ass,encoding="utf-8-sig")
def master():
    # Gentle scrim leaves the product itself ungraded. The narration is centered.
    shade=",".join(f"drawbox=x=0:y={1260+i*15}:w=iw:h=15:color=0x0e1a35@{0.40*min(1,(i/24)**1.3):.3f}:t=fill" for i in range(44))
    vf=shade+",ass=trace/titles.ass,fade=t=in:st=0:d=0.22,fade=t=out:st=14.66:d=0.34"
    af="[1:a]highpass=f=70,acompressor=threshold=0.16:ratio=2.0:attack=12:release=150:makeup=1.5,pan=stereo|c0=c0|c1=c0[vo];[2:a]volume=0.54,afade=t=out:st=13.45:d=1.55[bed];[vo][bed]amix=inputs=2:duration=first,volume=2,alimiter=limit=0.88:level=0:attack=5:release=60,aresample=48000[a]"
    ff("-i",FILM,"-i","voice.wav","-i","score.wav","-filter_complex",af,"-map","0:v:0","-map","[a]","-vf",vf,
       "-c:v","libx264","-preset","veryfast","-crf",17,"-threads",10,"-pix_fmt","yuv420p","-movflags","+faststart","-c:a","aac","-b:a","192k","-ar",48000,"-t","15","morning-blue.mp4")
def preview():
    ff("-ss","2.05","-i","morning-blue.mp4","-frames:v","1","-vf","scale=648:1152","-q:v","2","poster.jpg")
    ff("-i","morning-blue.mp4","-vf",r"select='eq(n,52)+eq(n,162)+eq(n,282)',scale=405:720,tile=3x1","-frames:v","1","-q:v","2","storyboard.jpg")
    ff("-start_number","1","-i","photos/%02d.jpg","-vf","scale=512:512,tile=3x2","-frames:v","1","-q:v","2","gallery.jpg")
    ff("-i","voice.wav","-c:a","libmp3lame","-b:a","160k","voice.mp3")
    ff("-i","score.wav","-c:a","libmp3lame","-b:a","192k","score.mp3")
def main():
    started=now()
    timed("copy",text_outputs)
    timed("captions",subtitles)
    timed("mix_encode",master)
    timed("preview",preview)
    (OUT/"trace/post.json").write_text(json.dumps(dict(start=started,end=now(),steps=events),indent=2),encoding="utf-8")
if __name__=="__main__":main()

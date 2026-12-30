"""Local product photography workflow. No photographs leave the job directory."""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from time import perf_counter

import cv2
import numpy as np
import onnxruntime as ort

HERE = Path(__file__).resolve().parent
CACHE = Path(os.getenv("PRODUCT_VISUAL_HOME", Path(tempfile.gettempdir())/"ainav-product"/"visual"))
FF = os.getenv("FFMPEG") or shutil.which("ffmpeg")
THREADS = max(1,min(int(os.getenv("PRODUCT_THREADS","22")),os.cpu_count() or 4))
cv2.setNumThreads(min(THREADS,6))
SEGM = ("u2netp.onnx","309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8")
DEPTH = ("depth/onnx/model_quantized.onnx","fcf51f1b230362b28690bb9d1809bf0431f29cad20534e3f589bd7285547f20d")
NAMES = ["青影展台","近看纹理","窗边午后","暖调几何","自然天光","微距细节"]


def now():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds")


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def save(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False,indent=2)+"\n", encoding="utf-8")


def timed(steps, name, fn):
    t0, start = perf_counter(), now()
    value = fn()
    event = dict(name=name, start=start, end=now(), seconds=round(perf_counter()-t0,4))
    steps.append(event)
    print(json.dumps(event,ensure_ascii=False),flush=True)
    return value


def infer(rgb, model, size):
    name, expected = model
    binary = CACHE/name
    if not binary.is_file() or hashlib.sha256(binary.read_bytes()).hexdigest()!=expected:
        raise ValueError("本地模型缺失或版本不匹配，请按 visual-models.md 安装 "+name)
    config = ort.SessionOptions()
    config.intra_op_num_threads=min(THREADS,10)
    config.inter_op_num_threads=1
    net = ort.InferenceSession(str(binary),sess_options=config,providers=["CPUExecutionProvider"])
    src = cv2.resize(rgb,size,interpolation=cv2.INTER_CUBIC).astype(np.float32)
    src /= 255.0 if model==DEPTH else max(1,src.max())
    src -= np.float32([.485,.456,.406])
    src /= np.float32([.229,.224,.225])
    result = net.run([net.get_outputs()[0].name],{net.get_inputs()[0].name:src.transpose(2,0,1)[None]})[0].squeeze()
    if not np.isfinite(result).all():
        raise ValueError("视觉模型输出无效，需要检查原图。")
    return cv2.resize(result,(rgb.shape[1],rgb.shape[0]),interpolation=cv2.INTER_LINEAR)


def silhouette(rgb):
    score = infer(rgb,SEGM,(320,320))
    prob = (score-score.min())/max(.001,np.ptp(score))
    alpha = np.clip((prob-.31)*2.5,0,1)
    # Refine neutral, bright studio sweeps near the predicted contour.
    # Only use chroma refinement when it matches the segmentation; retain white product markings.
    edge = np.vstack([rgb[0],rgb[-1],rgb[:,0],rgb[:,-1]])
    if np.mean(np.min(edge,axis=1)>242)>.96:
        chroma = rgb.max(axis=2).astype(np.float32)-rgb.min(axis=2)
        sweep = np.clip(np.maximum((chroma-35)/22,(217-rgb.mean(axis=2))/22),0,1)
        fg,bg = prob>.65,prob<.05
        if fg.any() and bg.any() and sweep[fg].mean()>.95 and sweep[bg].mean()<.05:
            alpha = np.minimum(sweep,np.clip(prob*12,0,1))
            alpha = cv2.morphologyEx(alpha,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
    alpha=cv2.erode(alpha.astype(np.float32),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
    alpha=cv2.GaussianBlur(alpha,(5,5),.72)
    rows,cols=np.where(alpha>.6)
    if len(rows)<alpha.size*.012 or len(rows)>alpha.size*.985:
        raise ValueError("无法可靠识别商品。请换一张单件、背景简洁、轮廓完整的实拍。")
    # Use the bottom band for contact and the mask centroid for detail crops.
    x,y,w,h=cv2.boundingRect((alpha>.6).astype(np.uint8))
    if min(w,h)<24 or max(w/h,h/w)>8:
        raise ValueError("主体太小或太细长，请让单个商品完整占据画面中央。")
    bottom = cols[rows>y+.94*h]
    foot=(np.median(bottom)-x)/w
    span=(np.percentile(bottom,99)-np.percentile(bottom,1))/w
    cx=(cols.mean()-x)/w
    descriptor=dict(width=w,height=h,foot=round(float(foot),6),span=round(max(.08,float(span)),6),
                    center=round(float(cx),6),box=[x,y,w,h],maskCoverage=round(len(rows)/alpha.size,4))
    return alpha,descriptor


def depth_field(rgb,alpha):
    h,w=rgb.shape[:2]
    scale=min(518/min(w,h),798/max(w,h))
    size=tuple(14*max(3,round(a*scale/14)) for a in (w,h))
    depth=infer(rgb,DEPTH,size)
    lo,hi=np.percentile(depth[alpha>.7],[1,99])
    depth=np.clip((depth-lo)/max(.001,hi-lo),0,1)
    return cv2.GaussianBlur(depth,(0,0),max(.8,max(w,h)/400.))


def background(stage, plan):
    mode=os.getenv("PRODUCT_DIFFUSION","auto")
    if mode=="0":
        return dict(width=0,model=None)
    if not (CACHE/"dream"/"unet"/"openvino_model.bin").is_file():
        if mode=="1":
            raise ValueError("已指定扩散模式，但本机缺少 LCM。请先运行 visual-setup.py。")
        return dict(width=0,model=None,warning="扩散模型未安装，使用程序化布景。")
    # Keep OpenVINO and ONNX Runtime in separate processes. Only a fixed, local
    # botanical or architectural prompt goes to the diffusion model.
    is_food = bool(re.search(r"果|茶|豆|柑|橘|橙|柠|菜|咖啡|蜜|花|梨|桃|香|鲜|草|植|农",plan["product"]))
    args=[sys.executable,"-X","utf8",str(HERE/"visual-plate.py"),"garden" if is_food else "studio",str(stage)]
    try:
        subprocess.run(args,timeout=240,check=True)
    except (subprocess.CalledProcessError,subprocess.TimeoutExpired) as exc:
        if mode=="1":
            raise ValueError("扩散底图生成失败，请检查 OpenVINO 组件和模型。") from exc
        return dict(width=0,model=None,warning="本地扩散底图不可用，使用程序化布景。")
    return read(stage/"plate.json")


def compile_renderer(stage):
    cc=shutil.which("g++")
    if not cc:
        raise RuntimeError("需要支持 OpenMP 的 g++。")
    # Dynamic execution is confined to freshly compiled, bundled renderer source.
    source=HERE/"visual-scene.cpp"
    binary=stage/("render.exe" if os.name=="nt" else "render")
    subprocess.run([cc,"-std=c++17","-O3","-march=native","-ffast-math","-fopenmp",str(source),"-o",str(binary)],check=True)
    return binary


def render_cmd(stage,desc,scene,movie):
    geometry = [1080,1920,120] if movie else [1024,1024,1]
    params = [desc[k] for k in ("width","height","foot","span","center","sky")]
    binary=stage/("render.exe" if os.name=="nt" else "render")
    return [str(binary),*map(str,[*geometry,scene,*params,THREADS])]


def run_ffmpeg(cwd,*args,**kwargs):
    subprocess.run([FF,"-loglevel","error","-nostdin","-y",*map(str,args)],cwd=cwd,check=True,**kwargs)


def still(stage,desc,index,out):
    frame=subprocess.check_output(render_cmd(stage,desc,index,False),cwd=stage,timeout=60)
    if len(frame)!=1024*1024*3:
        raise RuntimeError("静帧不完整")
    run_ffmpeg(stage,"-f","rawvideo","-pix_fmt","rgb24","-s","1024x1024","-i","-",
               "-frames:v","1","-q:v","2","-pix_fmt","yuvj444p",out,input=frame)


def photos(job):
    start,t0=now(),perf_counter()
    steps,shots=[],[]
    stage=job/".stage"
    stage.mkdir(exist_ok=True)
    (job/"photos").mkdir(exist_ok=True)
    plan=read(job/"plan.json")
    rgb=cv2.imdecode(np.fromfile(job/"input.jpg",dtype=np.uint8),cv2.IMREAD_COLOR)
    if rgb is None or min(rgb.shape[:2])<96 or max(rgb.shape[:2])>4096:
        raise ValueError("商品图长边应在 4096 像素内，短边至少 96 像素。")
    rgb=cv2.cvtColor(rgb,cv2.COLOR_BGR2RGB)
    alpha,desc=timed(steps,"U²-NetP · 轮廓提取",lambda:silhouette(rgb))
    depth=timed(steps,"Depth Anything V2 Small · 相对深度",lambda:depth_field(rgb,alpha))
    x,y,w,h=desc["box"]
    payload=np.dstack((rgb,np.rint(alpha*255).astype(np.uint8),np.rint(depth*255).astype(np.uint8)))
    payload[y:y+h,x:x+w].tofile(stage/"relief.raw")
    del payload
    plate=timed(steps,"生成场景底图",lambda:background(stage,plan))
    desc["sky"]=plate["width"]
    save(stage/"descriptor.json",desc)
    timed(steps,"编译本机渲染器",lambda:compile_renderer(stage))
    for i,title in enumerate(NAMES):
        rel=f"photos/{i+1:02d}.jpg"
        timed(steps,title,lambda:still(stage,desc,i,job/rel))
        shots.append(dict(id=i+1,title=title,path=rel,seconds=steps[-1]["seconds"]))
    model="U²-NetP + Depth Anything V2 Small"
    if plate["model"]:
        model+=" + "+plate["model"]
    save(job/"visual.json",dict(model=model,engine="ONNX Runtime CPU + C++ OpenMP"+(" + OpenVINO" if plate["model"] else ""),
        device="CPU",method="实拍分割、相对深度、三维布景、接触阴影"+("，第 5 张使用本地扩散背景" if plate["model"] else ""),
        start=start,end=now(),seconds=round(perf_counter()-t0,4),shots=shots,steps=steps,
        segment=desc,plate=plate,warning=plate.get("warning","")+"六张图沿用同一实拍视角。请复核边缘、颜色和商品文字。"))


def subtitles(job):
    plan=read(job/"plan.json")
    styles=r"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes
WrapStyle: 2
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Title,Noto Serif SC,106,&H00F1FAFF,&H00F1FAFF,&HB0233021,&H90233021,-1,0,0,0,100,100,8,0,1,1,2,5,0,0,0,1
Style: Label,Arial,26,&H00EBF6FF,&H00EBF6FF,&H70393024,&H70393024,-1,0,0,0,100,100,9,0,1,1,1,5,0,0,0,1
Style: Caption,Microsoft YaHei,51,&H00F4FAFF,&H00F4FAFF,&H700C1919,&H900C1919,0,0,0,0,100,100,2,0,1,2,2,5,0,0,0,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
"""
    def clean(s):
        return re.sub(r"[\\{}\x00-\x1f]","",s)
    def line(a,b,style,fx,label):
        return f"Dialogue: 0,{a},{b},{style},,0,0,0,,{{{fx}}}{label}\n"
    for i,(a,b,raw,label) in enumerate([
        ("0:00:00.17","0:00:04.73",plan["headline"],"NEW ARRIVAL"),
        ("0:00:10.15","0:00:14.93",plan["product"],"NOW IN STORE")]):
        title=clean(raw)
        units=sum(1 if ord(ch)>127 else .62 for ch in title)
        size=max(28,min(117,int(835/max(1,units))))
        styles+=line(a,b,"Title",r"\move(540,374,540,303,0,3300)\fad(490,360)\fsp3\fs"+str(size),title)
        styles+=line(a,b,"Label",r"\pos(540,173)\fad(530,360)",label)
    text=(job/"captions.srt").read_text(encoding="utf-8-sig").strip()
    segments=re.split(r"\n\s*\n",text)
    if len(segments)!=3:
        raise ValueError("需要三行独立时间码的旁白字幕。")
    for i,segment in enumerate(segments):
        number,timing,caption=segment.split("\n",2)
        start,end=timing.split(" --> ")
        if not all(re.fullmatch(r"00:00:[01]\d,\d{3}",t) for t in (start,end)):
            raise ValueError("字幕时间码不符合 15 秒短片要求。")
        if caption!=plan["captions"][i]:
            raise ValueError("旁白字幕与脚本不符。")
        styles+=line(start[1:-1].replace(",","."),end[1:-1].replace(",","."),
                     "Caption",r"\pos(540,1586)\fad(180,210)\blur0.55",clean(caption).rstrip("。"))
    (job/".stage"/"captions.ass").write_text(styles,encoding="utf-8-sig")


def film(job):
    start,t0=now(),perf_counter()
    steps=[]
    stage=job/".stage"
    desc=read(stage/"descriptor.json")
    timed(steps,"标题与旁白时间轴",lambda:subtitles(job))
    # Apply feathered scrims before placing the titles.
    darken=[]
    for i in range(30):
        for y,a in [(i*20,.39*((30-i)/30)**1.25),(1320+i*20,.50*((i+1)/30)**.9)]:
            darken.append(f"drawbox=x=0:y={y}:w=iw:h=20:color=0x081914@{a:.3f}:t=fill")
    vf=",".join(darken)+",ass=.stage/captions.ass,fade=t=in:st=0:d=0.2,fade=t=out:st=14.68:d=0.32,scale=out_color_matrix=bt709,format=yuv420p"
    args=[FF,"-nostdin","-y","-loglevel","error","-f","rawvideo","-s","1080x1920","-pix_fmt","rgb24","-framerate","24","-i","-",
          "-i","voice.wav","-map","0:v:0","-map","1:a:0","-vf",vf,"-af","highpass=f=65,alimiter=limit=0.93:level=0",
          "-c:v","libx264","-crf","17","-preset","veryfast","-threads",str(min(THREADS,12)),
          "-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-movflags","+faststart",
          "-c:a","aac","-b:a","160k","-ac","2","-ar","48000","-t","15","video.tmp.mp4"]
    with subprocess.Popen(args,cwd=job,stdin=subprocess.PIPE,stdout=subprocess.DEVNULL) as proc:
        for index in (4,1,0):
            def render():
                subprocess.run(render_cmd(stage,desc,index,True),cwd=stage,stdout=proc.stdin,check=True,timeout=300)
            timed(steps,NAMES[index]+" · 渲染 120 帧",render)
        def flush():
            proc.stdin.close()
            if proc.wait(timeout=120):
                raise RuntimeError("FFmpeg 编码失败。")
            (job/"video.tmp.mp4").replace(job/"video.mp4")
        timed(steps,"封装与编码收尾",flush)
    timed(steps,"导出预览封面",lambda:run_ffmpeg(job,"-ss","2.1","-i","video.mp4","-frames:v","1","-vf",
                                 "scale=648:1152","-q:v","2","poster.jpg"))
    save(job/"video.json",dict(model="Depth Anything V2 Small INT8 + U²-NetP",engine="C++ OpenMP + FFmpeg",
        device="CPU",method="复用实拍分割与深度图，用程序化布景、视差和光影制作三镜头，未调用视频扩散模型。",
        start=start,end=now(),seconds=round(perf_counter()-t0,4),steps=steps,fps=24,frames=360,size=[1080,1920]))


def main():
    if len(sys.argv)!=3 or sys.argv[1] not in ("visual","video"):
        raise SystemExit("python visual.py visual|video <jobdir>")
    if not FF:
        raise RuntimeError("请先安装 FFmpeg。")
    job=Path(sys.argv[2]).resolve()
    (photos if sys.argv[1]=="visual" else film)(job)


if __name__=="__main__":
    main()

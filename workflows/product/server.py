"""Single-workstation UI. Local jobs live outside the static site."""
from datetime import datetime, timezone
from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path
import re
import runpy
import secrets
import shutil
import tempfile
from threading import RLock, Thread
import time
import warnings

import requests
from flask import Flask, request, abort, send_from_directory
from PIL import Image, ImageOps, UnidentifiedImageError
from werkzeug.serving import make_server
from engine import HERE, STAGES, PUBLIC, cost, digest, run_step, save, read
from decision import decide, MODEL, DecisionServiceError

ROOT = HERE.parents[1]
verify_delivery = runpy.run_path(str(HERE.parent / "harness" / "verify-delivery.py"))["verify"]
STATE = Path(os.environ.get("AINAV_JOBS",Path(tempfile.gettempdir())/"ainav-product"/"jobs")).resolve()
if ROOT == STATE or ROOT in STATE.parents:
    raise RuntimeError("Private jobs must be outside the website folder")
STATE.mkdir(parents=True, exist_ok=True)
HOST = "127.0.0.1:8791"
N8N = "http://127.0.0.1:8792"
app = Flask(__name__,static_folder=None)
app.config["MAX_CONTENT_LENGTH"]=13*1024*1024
jobs = {}
gate = RLock()
loops = requests.Session()
loops.trust_env = False

def now():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds")

def n8n_ready():
    try:
        return loops.get(N8N+"/healthz/readiness",timeout=1,allow_redirects=False).status_code==200
    except requests.RequestException:
        return False

@app.before_request
def protect():
    if request.host != HOST:
        abort(403)
    if request.headers.get("Sec-Fetch-Site") in {"cross-site","same-site"} and request.path.startswith("/api/"):
        abort(403)
    if request.method not in ("GET","HEAD"):
        origin = request.headers.get("Origin")
        if request.path=="/internal/step":
            if origin or request.headers.get("Sec-Fetch-Mode") or not request.is_json:
                abort(403)
        elif origin!="http://"+HOST or request.headers.get("X-AINav")!="studio":
            abort(403)

@app.after_request
def headers(response):
    response.headers["Referrer-Policy"]="no-referrer"
    response.headers["X-Content-Type-Options"]="nosniff"
    response.headers["X-Frame-Options"]="SAMEORIGIN"
    response.headers["Cross-Origin-Resource-Policy"]="same-origin"
    if request.path.startswith(("/api/","/internal/")):
        response.headers["Cache-Control"]="no-store"
    return response

@app.errorhandler(413)
def too_large(e):
    return {"error":"图片太大，请选 12 MB 以内的照片。"},413

@app.get("/")
def main():
    return send_from_directory(ROOT,"studio-lab.html")

@app.get("/<path:name>")
def assets(name):
    if not re.fullmatch(r"(?:[a-zA-Z0-9_-]+\.(?:html|css|js|png|svg|json)|(?:art|case399|case-citrus|studio-examples|workflows)/[\w./-]+)",name) or ".." in name:
        abort(404)
    return send_from_directory(ROOT,name)

@app.get("/api/status")
def status():
    return {"app":"AINav-product","n8n":n8n_ready(),"hybrid":bool(os.getenv("DEEPSEEK_API_KEY"))}

@app.get("/api/engines")
def engines():
    temp=Path(tempfile.gettempdir())
    llm=Path(os.getenv("PRODUCT_LLM_HOME") or os.getenv("CUP_LLM_HOME") or temp/"ainav-cup399/llm")
    visuals=Path(os.getenv("PRODUCT_VISUAL_HOME",temp/"ainav-product/visual"))
    tts=Path(os.getenv("PRODUCT_TTS_MODELS") or os.getenv("CUP399_TTS_MODELS") or temp/"ainav-cup399/tts")
    try:
        res=loops.get("http://127.0.0.1:8899/health",timeout=(.65,1),allow_redirects=False)
        mobius=res.status_code==200 and res.json().get("model")==MODEL
    except (requests.RequestException,ValueError,AttributeError):
        mobius=False
    return {"qwen":(llm/"model.gguf").is_file(),"n8n":n8n_ready(),"mobius":mobius,
            "vision":all((visuals/path).is_file() for path in ("u2netp.onnx","depth/onnx/model_quantized.onnx")),
            "diffusion":(visuals/"dream/unet/openvino_model.bin").is_file() and os.getenv("PRODUCT_DIFFUSION")!="0",
            "voice":all((tts/path).is_file() for path in ("model_quantized.onnx","tokenizer.json","zf_xiaoxiao.bin")),
            "video":bool(shutil.which(os.getenv("FFMPEG") or "ffmpeg") and shutil.which("ffprobe"))}

@app.post("/api/decide")
def classify():
    if not request.is_json or (request.content_length or 0)>16000:
        return {"error":"请使用短文本。"},400
    payload=request.get_json(silent=True)
    if not isinstance(payload,dict):
        return {"error":"无法识别请求。"},400
    brief,copy,engine=payload.get("brief"),payload.get("copy",""),payload.get("engine","qwen")
    if (not isinstance(brief,str) or not 3<=len(brief.strip())<=600 or not isinstance(copy,str)
            or len(copy)>600 or engine not in ("qwen","mobius")):
        return {"error":"需求 3–600 字，可选草稿至多 600 字。"},400
    try:
        return decide(brief,copy,engine)
    except DecisionServiceError as error:
        if error.status==429:
            return {"error":"MOBIUS 正在处理另一批问题。请等它完成后再试。"},429
        return {"error":f"本机决策服务返回 HTTP {error.status}。请检查模型服务日志。"},503
    except requests.Timeout:
        return {"error":"连接或等待本机决策服务超时。请检查服务负载，避免与重型渲染同时运行。"},504
    except requests.ConnectionError:
        return {"error":"无法连接本机 8899 端口，请确认模型服务已启动。"},503
    except Exception:
        return {"error":("本机 MOBIUS 服务不可用或返回格式不符，请检查 8899 端口和模型版本。"
                         if engine=="mobius" else "千问本机分类失败，请检查权重与运行库。")},503

def dump(key):
    state=jobs[key]["data"]
    save(STATE/key,"report.json",state)

def fail(key,message):
    with gate:
        row=jobs[key]["data"]
        if row["status"] not in ("queued","running"):
            return
        row.update(status="failed",error=message,end=now(),seconds=round(time.monotonic()-jobs[key]["start"],4))
        dump(key)

def step(key,stage):
    with gate:
        job=jobs[key]
        row=job["data"]
        i=len(row["steps"])
        if row["status"]!="queued" or i>=len(STAGES) or stage!=STAGES[i]:
            return False
        row.update(status="running",active=stage,activeAt=now())
        stamp=time.monotonic()
        dump(key)
    try:
        result=run_step(STATE/key,stage,row["mode"]=="hybrid")
    except Exception as e:
        app.logger.warning("Stage failed %s (%s)",stage,type(e).__name__)
        if stage=="plan" and isinstance(e,DecisionServiceError):
            fail(key,f"本机决策服务返回 HTTP {e.status}。请检查负载和模型日志，未更换模型。")
            return False
        if stage=="plan" and isinstance(e,requests.Timeout):
            fail(key,"判单或文案请求超时。请核对模型负载与已授权的云端用量，未自动重试。")
            return False
        fail(key,{"plan":"拆单或文案生成失败。请写明商品名，检查千问权重和所选 API 的配置。",
                  "visual":"商品图生成失败，请检查抠图模型，或换一张主体完整、背景简洁的图。",
                  "voice":"配音生成失败，请检查中文音色、文字和语音依赖。",
                  "video":"视频合成失败，请核对 FFmpeg 和字体。",
                  "pack":"验收未通过，请核对媒体规格、ffprobe 和解码日志。"}[stage]
             if not (stage=="plan" and row.get("decisionEngine")=="mobius") else "MOBIUS 或拆单步骤失败，未切换到其他模型。请核对本地 8899 服务和文本模型。")
        return False
    with gate:
        row["steps"].append(dict(name=stage,start=row["activeAt"],end=now(),seconds=round(time.monotonic()-stamp,4)))
        row[stage]=result
        row.update(status="queued",active=None,seconds=round(time.monotonic()-job["start"],4))
        if stage=="plan" and result.get("warnings"):
            row.update(status="review",end=now())
        if stage=="pack":
            row.update(status="done",end=now(),cost=cost(row["seconds"],row["plan"]["api"]["cny"]))
        job["changed"]=time.monotonic()
        dump(key)
        return row["status"]!="review"

def drive(key):
    job=jobs[key]
    if job["data"]["route"]=="n8n":
        try:
            res=loops.post(N8N+"/webhook/ainav-product",json={"job":key,"token":job["token"]},
                           timeout=12,allow_redirects=False)
            if not 200<=res.status_code<300:
                raise ValueError()
        except (requests.RequestException,ValueError):
            with gate:
                if job["data"]["status"]=="queued" and not job["data"]["steps"]:
                    fail(key,"n8n 没有接收工单，请启动并发布商品工作流。")
        while job["data"]["status"] in ("running","queued"):
            time.sleep(2)
            with gate:
                if job["data"]["status"]=="queued" and time.monotonic()-job["changed"]>90:
                    fail(key,"n8n 长时间没有回调，请检查工作流。")
        return
    for stage in STAGES:
        if not step(key,stage):
            break

@app.post("/internal/step")
def callback():
    body=request.get_json(silent=True)
    if not isinstance(body,dict):
        abort(400)
    key,token=body.get("job"),body.get("token")
    with gate:
        job=jobs.get(key) if isinstance(key,str) else None
        if not job or job["data"]["route"]!="n8n" or not isinstance(token,str) or not re.fullmatch("[a-f0-9]{64}",token) or not secrets.compare_digest(token,job["token"]):
            abort(403)
    if not step(key,body.get("stage")):
        return {"error":"Stopped or out of order"},409
    return {"job":key,"token":token}

def replay(key, fingerprint):
    # Called under gate. The private directory is the durable reservation.
    # An interrupted reservation must never cause a second generation attempt.
    folder=STATE/key
    if not folder.exists():
        return None
    try:
        if (folder.resolve()==folder and (folder/"report.json").is_file()
                and read(folder,"request.json").get("submissionSha256")==fingerprint):
            return {"job":key},202
    except (OSError, ValueError, AttributeError):
        pass
    return {"error":"此订单键已占用，提交内容不同或原工单记录不完整。请核对原单。"},409

@app.post("/api/jobs")
def submit():
    start=time.monotonic()
    began=now()
    order_key=request.headers.get("X-Order-Key")
    if order_key is not None and not re.fullmatch("[a-f0-9]{32}",order_key):
        return {"error":"订单键必须是 32 位小写十六进制字符。"},400
    if (any(len(request.form.getlist(k))>1 for k in ("brief","route","mode","decision","consent"))
            or len(request.files.getlist("image"))>1):
        return {"error":"请提交一份需求和一张实拍图。"},400
    raw_brief=request.form.get("brief","")
    brief=raw_brief.strip()
    route=request.form.get("route","n8n")
    mode=request.form.get("mode","local")
    decision_engine=request.form.get("decision","qwen")
    consent=request.form.get("consent")
    upload=request.files.get("image")
    data=upload.read(12*1024*1024+1) if upload else b""
    if len(data)>12*1024*1024:
        return too_large(None)
    if order_key:
        # Do not store client keys, original uploads or multipart boundaries.
        key=sha256(("ainav-order:v1:"+order_key).encode()).hexdigest()[:32]
        fields=[raw_brief,route,mode,decision_engine,consent,sha256(data).hexdigest()]
        fingerprint=sha256(json.dumps(fields,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()
        with gate:
            prior=replay(key,fingerprint)
            if prior:
                return prior
    if decision_engine not in ("qwen","mobius"):
        return {"error":"未知的判单模型。"},400
    if route not in ("n8n","direct") or mode not in ("local","hybrid") or not 3<=len(brief)<=600:
        return {"error":"请输入 3–600 字的需求并选好路线。"},400
    if mode=="hybrid" and (consent!="yes" or not os.getenv("DEEPSEEK_API_KEY")):
        return {"error":"混合模式需要本机密钥和本单授权。"},400
    if route=="n8n" and not n8n_ready():
        return {"error":"n8n 未就绪，可切换本机直接执行。"},409
    if not upload:
        return {"error":"需要一张实拍图。"},400
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error",Image.DecompressionBombWarning)
            with Image.open(BytesIO(data)) as img:
                if img.format not in {"JPEG","PNG","WEBP"} or min(img.size)<180 or img.width*img.height>32_000_000 or getattr(img,"is_animated",False):
                    raise ValueError()
                img.thumbnail((2500,2500))
                cut=ImageOps.exif_transpose(img).convert("RGBA")
                clean=Image.new("RGB",cut.size,"white")
                clean.paste(cut,mask=cut.getchannel("A"))
    except (ValueError,OSError,SyntaxError,Image.DecompressionBombError,Image.DecompressionBombWarning):
        return {"error":"请选 JPG、PNG 或 WebP 静态实拍图，短边至少 180 像素，总像素不超过 3200 万。"},400
    with gate:
        intake={"brief":brief,"decision":decision_engine}
        if order_key:
            # Another thread may have submitted this order during preflight.
            prior=replay(key,fingerprint)
            if prior:
                return prior
            intake["submissionSha256"]=fingerprint
        else:
            key=secrets.token_hex(16)
        if any(j["data"]["status"] in ("queued","running") for j in jobs.values()):
            return {"error":"这台机器正在处理另一单，完成后再提交。"},409
        folder=STATE/key
        try:
            folder.mkdir()
        except FileExistsError:
            return {"error":"此订单键已占用，请核对原单。"},409
        clean.save(folder/"input.jpg",quality=96,subsampling=0)
        save(folder,"request.json",intake)
        row=dict(brief=brief,route=route,mode=mode,decisionEngine=decision_engine,start=began,steps=[],status="queued",active=None,
                 inputSha256=digest(folder/"input.jpg"),inputSeconds=round(time.monotonic()-start,4))
        if mode=="hybrid":
            row["consent"]={"scope":"product_name_only","provider":"DeepSeek","at":began}
        jobs[key]={"data":row,"token":secrets.token_hex(32),"start":start,"changed":time.monotonic()}
        dump(key)
    Thread(target=drive,args=(key,),daemon=True).start()
    return {"job":key},202

def review_text(value, limit, multiline=False):
    if not isinstance(value,str):
        return ""
    text=value.strip()
    if not 1<=len(text)<=limit or any(not c.isprintable() and not (multiline and c in "\n\r\t") for c in text):
        return ""
    return text

def valid_review(event):
    return (isinstance(event,dict) and isinstance(event.get("sha256"),str)
            and re.fullmatch("[a-f0-9]{64}",event["sha256"])
            and event.get("verdict") in ("approved","changes")
            and review_text(event.get("reviewer"),40) and review_text(event.get("note"),300,True))

@app.route("/api/jobs/<key>/approval",methods=["GET","POST"])
def approval(key):
    if not re.fullmatch("[a-f0-9]{32}",key):
        abort(404)
    folder=STATE/key
    writing=request.method=="POST"
    if writing:
        if not request.is_json or (request.content_length or 0)>16000:
            return {"error":"请用 JSON 提交本次复核。"},400
        body=request.get_json(silent=True)
        if (not valid_review(body) or type(body.get("revision")) is not int or body["revision"]<0):
            return {"error":"请核对包摘要、版本、复核人（1–40 字）、意见（1–300 字）和结论。"},400
    # Keep reviews outside the immutable report and delivery ZIP. No outbound
    # action is taken. Reviewer aliases are local annotations, not identities.
    with gate:
        if not (folder/"report.json").is_file():
            abort(404)
        try:
            for name in ("report.json","delivery.zip","approval.json","approval.json.tmp"):
                path=folder/name
                if path.resolve()!=path:
                    return {"error":"请使用工单目录中的原始文件。"},409
            audit=verify_delivery(folder/"report.json",folder/"delivery.zip")
            if not audit["ok"]:
                return {"error":"校验未通过，暂不能复核。"+audit["errors"][0]},409
            current=audit["zipSha256"]
            history=read(folder,"approval.json") if (folder/"approval.json").exists() else []
            if not isinstance(history,list) or not all(
                    valid_review(e) and set(e)=={"at","reviewer","verdict","note","sha256"}
                    and isinstance(e["at"],str) and e["sha256"]==current for e in history):
                return {"error":"复核记录异常或交付包已更换，请核对原单。"},409
            if writing:
                if body["revision"]!=len(history) or body["sha256"]!=current:
                    return {"error":"复核版本或交付包已变更，请刷新后重新核对。"},409
                history.append(dict(at=now(),reviewer=body["reviewer"].strip(),verdict=body["verdict"],
                                    note=body["note"].strip(),sha256=current))
                save(folder,"approval.json",history)
            return {"revision":len(history),"history":history}
        except (OSError,ValueError,RuntimeError):
            return {"error":"无法核对本机复核记录，请检查工单目录。"},409

@app.get("/api/jobs/<key>")
@app.get("/api/jobs/<key>/<path:name>")
def output(key,name="report.json"):
    if not re.fullmatch("[a-f0-9]{32}",key) or name not in PUBLIC:
        abort(404)
    folder=STATE/key
    # Windows cannot replace a file while a streaming response holds it open.
    # Serialize under the writer lock, then send a snapshot with no open handle.
    if name in ("report.json","delivery.zip"):
        with gate:
            if not (folder/"report.json").is_file() or not (folder/name).is_file():
                abort(404)
            report=read(folder,"report.json")
            if name=="report.json":
                if key not in jobs and report.get("status") in ("queued","running"):
                    report.update(status="failed",active=None,error="本机服务已重启，原流程已中断。请重新提交。")
                return report
            if report["status"]!="done":
                abort(409)
    return send_from_directory(folder,name,as_attachment=name=="delivery.zip",conditional=True)

if __name__=="__main__":
    from werkzeug.serving import WSGIRequestHandler
    class Quiet(WSGIRequestHandler):
        def log_request(self,*args):pass
    server=make_server("127.0.0.1",8791,app,threaded=True,request_handler=Quiet)
    print("http://"+HOST+"/studio-lab.html",flush=True)
    server.serve_forever()

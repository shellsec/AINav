"""Request-scoped, local decision adapter. Never substitute one model for another."""
import json, math, os, re, subprocess, threading, time, unicodedata
from pathlib import Path
import requests

HERE=Path(__file__).resolve().parent
MODEL=os.environ.get("MOBIUS_MODEL","vllm-sr/mobius-1-flash-INT4")
ROUTES={"product":"单个商品的图文、配音或上新宣传视频","drama":"微短剧、漫剧或故事分镜",
        "game":"H5 游戏或互动营销小游戏","shop":"门店小程序、下单、到店自提",
        "blender":"Blender 产品三维外观建模、渲染和 GLB 模型交付","other":"其他或目标不明"}
lock=threading.BoundedSemaphore(1)

class DecisionServiceError(ValueError):
    def __init__(self,status):
        self.status=status
        super().__init__("decision service returned "+str(status))

def mobius(data):
    queries={
        "team":{"type":"choice","instructions":"根据客户需求，这张工单最适合哪类服务？","criteria":ROUTES},
        "review":{"type":"noul","instructions":"是否明确要求额外服务，如支付接入、额外尺寸、多款商品、加急或额外语言？"}}
    if data["草稿"]:
        queries["unsupported"]={"type":"noul","instructions":"草稿是否新增客户需求无法证实的商品参数、价格、功效、产地或认证？"}
    with requests.Session() as client:
        client.trust_env=False
        response=client.post("http://127.0.0.1:8899/v1/decisions",
            json={"model":MODEL,"state":json.dumps(data,ensure_ascii=False),"questions":queries},
            timeout=(2,90),allow_redirects=False)
        if response.status_code!=200:raise DecisionServiceError(response.status_code)
        payload=response.json()
    if payload.get("model")!=MODEL: raise ValueError("model")
    answers=payload["answers"]
    def prob(v):
        if type(v) not in (float,int) or not math.isfinite(v) or not 0<=v<=1:raise ValueError("probability")
        return v
    return dict(route=answers["team"]["choice"],score=prob(answers["team"]["confidence"]),
        extra=prob(answers["review"]["noul"]),
        unsupported=prob(answers["unsupported"]["noul"]) if data["草稿"] else None)

def qwen(data):
    env=os.environ.copy()
    env.pop("DEEPSEEK_API_KEY",None)
    result=subprocess.run(["node",str(HERE/"decision.mjs")],input=json.dumps(data,ensure_ascii=False),
        timeout=100,capture_output=True,encoding="utf8",env=env,check=True,creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0))
    reply=json.loads(result.stdout.strip().splitlines()[-1])
    if type(reply["unsupported"]) is not bool: raise ValueError("output")
    return dict(route=reply["route"],score=None,extra=None,unsupported=reply["unsupported"] if data["草稿"] else None)

BUDGET=re.compile(r"(?:预算|制作费|报价|总价|费用上限)\s*(?:不超过|最多|大概|控制在|约|是|为)?[:￥¥ ]*(\d+(?:\.\d+)?)\s*元?")
CLAIM=re.compile(r"\d+(?:\.\d+)?\s*(?:%|公斤|千克|克|毫升|元|年|天|斤|小时|个月|毫安|瓦|厘米)|有机认证|纯天然|零添加|治愈|保证|永久|包邮|无条件退款|全网最低|百分之百|进口|护眼|终身保修|专利|全国销量第一")

def quantities(text):
    return re.sub(r"(?<=\d),(?=\d{3}(?:\D|$))","",unicodedata.normalize("NFKC",text))

def claims(text):
    # Match whole amounts. A production budget cannot justify a retail price.
    text=BUDGET.sub(" ",text)
    return [re.sub(r"\s+","",m[0]) for m in CLAIM.finditer(text)
            if not re.search(r"(?:并非|没有|不含|不|无|禁止|不可|不要|不能|不支持|不得)\s*$",text[:m.start()])]

def summarize(brief,copy,engine,pred):
    brief,copy=quantities(brief),quantities(copy)
    route=pred["route"]
    if route not in ROUTES:raise ValueError("route")
    reasons=[]
    # A small generative model misses unambiguous service names. Preserve both results.
    matches=[k for k,rx in {
        "blender":r"(?i:(?<![a-z])(?:blender|glb)(?![a-z])|3d\s*建模)|三维建模|外观建模|产品建模|三维模型|立体建模|\.blend\b",
        "shop":r"小程序|自提核销|到店取号",
        "game":r"小游戏|网页游戏|游戏开发|[Hh]5.{0,8}游戏",
        "drama":r"短剧|漫剧|连续剧",
        "product":r"商品图|商品文案|上新|电商主图|产品广告"
    }.items() if re.search(rx,brief)]
    if len(matches)>1:
        reasons.append("同时涉及多个业务，请按交付物拆单")
    elif matches and matches[0]!=route:
        if engine=="qwen":route=matches[0]
        else:reasons.append("分类与明确的业务词不符")
    budget=BUDGET.search(brief)
    tune=re.search(r"(?:无(?:需)?配音|不要配音|横[屏版]|加急|当天交|明天交|多款|多语种|无授权|冒用|抄袭|买断|无限修改)",brief)
    scope=re.sub(r"(?:提供|附上?|上传|给你|发你|已有|现有)\s*\d+\s*张\s*(?:实拍|原图|照片|素材|商品图|产品图)","",brief)
    images=re.findall(r"(\d+)\s*张",scope)
    seconds=re.findall(r"(\d+(?:\.\d+)?)\s*秒",scope)
    changes=re.findall(r"(\d+)\s*(?:轮|次)(?:集中)?(?:修改|调整|返修)",scope)
    if route=="product":
        if budget and float(budget[1])<399:reasons.append("预算低于 399 元套餐")
        if images and list(map(int,images))!=[6]:reasons.append("方图数量与 6 张套餐不符")
        if seconds and list(map(float,seconds))!=[15] or re.search(r"\d+\s*分钟",scope):reasons.append("短片时长与 15 秒套餐不符")
        if changes and list(map(int,changes))!=[1]:reasons.append("套餐含一轮修改，额外修改需确认")
        if tune:reasons.append("发现额外要求或授权问题，请确认")
        if not re.search("商品|上新|拍摄|宣传|产品|主图|海报|电商|实拍|场景图|上架|新品|文案|短片|广告|商品图",brief):
            reasons.append("未找到明确商品制作需求")
        if re.search("小程序|小游戏|短剧|游戏开发|自提核销|建模|三维模型",brief):reasons.append("含跨业务需求，需拆分报价")
    if route=="other":reasons.append("业务类型不明确")
    if engine=="mobius":
        if pred["score"]<.85:reasons.append("分类置信度低于试用阈值 0.85")
        if pred["extra"]>=.5:reasons.append("模型提示存在额外要求")
    flags=[]
    if copy:
        supported=set(claims(brief))
        flags=[word for word in claims(copy) if word not in supported]
        if flags:reasons.append("原话未列出以下承诺或参数："+"、".join(dict.fromkeys(flags)))
        if pred["unsupported"] is True or (engine=="mobius" and pred["unsupported"]>=.5):
            reasons.append("模型提示草稿存在待举证内容")
    return dict(engine=MODEL if engine=="mobius" else "Qwen3-0.6B Q8_0 · CPU + 规则",route=route,
        action="review" if reasons else ("produce" if route=="product" else "route"),
        score=pred["score"],reasons=reasons,checks={"unsupported":pred["unsupported"],"extra":pred["extra"],
        "unverified":flags,"budget":float(budget[1]) if budget else None,"modelRoute":pred["route"],"keywords":matches})

def decide(brief,copy="",engine="qwen"):
    if engine not in ("qwen","mobius"):raise ValueError("engine")
    start=time.perf_counter()
    brief=unicodedata.normalize("NFKC",brief).strip()
    data={"需求":brief,"草稿":copy}
    with lock:
        pred=(qwen if engine=="qwen" else mobius)(data)
    result=summarize(brief,copy,engine,pred)
    result["seconds"]=round(time.perf_counter()-start,4)
    return result

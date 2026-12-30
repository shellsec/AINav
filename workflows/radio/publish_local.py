"""Create internal mockups and a draft pitch. Does not send or publish anything."""
import base64
import csv
import json
import math
import re
import shutil
import sys
from pathlib import Path
from produce import read,dump,digest,ASSETS

out=Path(sys.argv[1]).resolve()
media=out/"social"
kit=out/"kit"
one,two=[call["result"] for call in read(out/"draft.json")["calls"]]
facts=read(out/"facts.json")
title=one["title"]
if title not in ("给桌面一抹橘","转过来才见橘","橘色躲在哪","一圈橘色窄边"):
    raise ValueError("Unapproved title")
heading=title+("？" if title.endswith("哪") else "")
shape=facts["dimensionsMm"]
claim="这是一份外观设计，背面的 USB-C 只是接口造型，未进行试听或充电测试。"

def review():
    import requests
    import time
    for value in [*one.values(),*two.values()]:
        if not value.strip() or re.search(r"实测好用|销量|快充|音质|续航|保证|流量|<|>|https?:",value):
            raise ValueError("Review generated fields before continuing")
    copy="\n\n".join([
        "DUNE / 01　"+heading,
        "品牌合作模拟稿｜AI 辅助撰稿。Blender 原创概念渲染，未发布。",
        "从正面看，刻度窗里的橘色指针只有一条细线。视线往下走，旋钮上也有一道，像是把同一根线折了一下。",
        f"再看左侧。网罩上的 {facts['grilleHoles']} 个小孔，把一整块白色面板分出了明暗。转到背面，才看见一大片橘色，四颗螺钉各守一个角。",
        "模型宽 %g、深 %g、高 %g 厘米，旋钮和底脚都算在内。"%(shape["width"]/10,shape["depth"]/10,shape["height"]/10)+claim,
        one["question"],"#桌面布置 #产品设计 #收音机 #Blender建模"])
    (media/"copy.txt").write_text(copy+"\n",encoding="utf8")
    invitation="\n".join([
        "品牌沟通练习稿 · 待审核，未发送","",
        "您好，我们用一台原创的 DUNE / 01 收音机做了三张设计图，从正面、细节和背面讲清楚同一款产品的配色。",
        "贵品牌下一次上新，最希望大家先看到哪个细节？如果有可公开的新品，"+two["invite"],
        "我们可以先确认灰模，再做三张竖图和配文。发布、投放和二次使用权限分开确认。","",
        "附件为概念样稿，未有真实合作或账号业绩。"])
    (kit/"invitation.txt").write_text(invitation+"\n",encoding="utf8")
    questions={
        "claims":{"type":"noul","instructions":"文稿是否声称已实测音质或充电性能？明确说未测试应答否。"},
        "deal":{"type":"noul","instructions":"文稿是否宣称已经成交或已经正式发布？模拟和未发布应答否。"},
        "concept":{"type":"noul","instructions":"文稿是否明确标注为模拟稿或概念渲染？"}}
    state={"事实":facts,"文稿":copy,"定位":two["intro"],"邀约":invitation}
    body={"model":"vllm-sr/mobius-1-flash-INT4","state":json.dumps(state,ensure_ascii=False),"questions":questions}
    with requests.Session() as client:
        client.trust_env=False
        t=time.perf_counter()
        resp=client.post("http://127.0.0.1:8899/v1/decisions",json=body,allow_redirects=False,timeout=(3,150))
        resp.raise_for_status()
        result=resp.json()
        dt=round(time.perf_counter()-t,4)
    signals={k:float(result["answers"][k]["noul"]) for k in questions}
    assert all(math.isfinite(v) and 0<=v<=1 for v in signals.values())
    flags=[k for k,v in signals.items() if (v>=.5)!=(k=="concept")]
    dump(out/"review.json",dict(model=result["model"],device="CPU",seconds=result["seconds"],requestSeconds=dt,
        questions=questions,signals=signals,manualFlags=flags,scope="文字检查，不含图像与 PDF。只供人审，不自动发布。",
        copySha256=digest(media/"copy.txt"),invitationSha256=digest(kit/"invitation.txt")))

def post():
    from playwright.sync_api import sync_playwright
    shutil.copyfile(ASSETS/"radio-media/review.csv",media/"review.csv")
    layout=(ASSETS/"radio-media/layout.html").read_text("utf8")
    (media/"layout.html").write_text(layout,encoding="utf8")
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chrome")
        p=browser.new_page(viewport=dict(width=1080,height=1440),device_scale_factor=1)
        p.route(re.compile("^https?://"),lambda route:route.abort())
        p.goto((media/"layout.html").as_uri())
        p.locator("article h1").first.evaluate("(el,title)=>el.textContent=title",heading)
        p.locator("article .deck").first.evaluate("(el,text)=>el.textContent=text",one["front"].rstrip("。")+"。")
        p.evaluate("async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))}")
        bad=p.evaluate("""()=>Array.from(document.querySelectorAll('article *')).filter(el=>{
          const r=el.getBoundingClientRect(), b=el.closest('article').getBoundingClientRect();
          return r.left<b.left-1||r.right>b.right+1||r.top<b.top-1||r.bottom>b.bottom+1||
          el.clientWidth&&el.scrollWidth>el.clientWidth+2||el.tagName==='IMG'&&!el.naturalWidth;
        }).map(el=>el.tagName)""")
        if bad:raise RuntimeError("Layout overflow "+str(bad))
        # Freeze the evaluated, locally checked DOM and its new headlines.
        p.evaluate("document.querySelectorAll('script,template').forEach(e=>e.remove())")
        (media/"layout.html").write_text(p.content(),encoding="utf8")
        titles=[]
        for i,item in enumerate(p.locator("article").all(),1):
            assert "合作模拟稿" in item.inner_text() and "外观概念渲染" in item.inner_text()
            titles.append(item.locator("h1").inner_text())
            item.screenshot(path=media/f"0{i}.jpg",type="jpeg",quality=96)
        assert len(titles)==3
        dump(media/"proof.json",dict(chrome=browser.version,titles=titles,overflow=bad,review=read(out/"review.json")["manualFlags"]))
        browser.close()

def pitch():
    import fitz
    from playwright.sync_api import sync_playwright
    titles=read(media/"proof.json")["titles"]
    updates={"name":"桌边观察室","feature":"DUNE / 01 · "+titles[0],"position":two["intro"],
             "platform":"桌面设计 · 品牌提案演示","service1":"三图一文 · 由品牌提供授权模型","rate1":"499",
             "time1":"5 个工作日","service2":"建模与三图一文 · 单款外观","rate2":"1398",
             "time2":"另议排期","rights":"仅作概念展示，含一次校稿。发布、投放与素材使用期限另行约定。",
             "contact":"模拟提案 · 未发送，不对外接单"}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chrome")
        p=browser.new_page(viewport={"width":1440,"height":1024})
        p.route(re.compile("^https?://"),lambda route:route.abort())
        p.goto((ASSETS/"media-kit/index.html").as_uri())
        for k,v in updates.items():p.fill("#"+k,v)
        p.set_input_files("#photo",media/"plates/cover.jpg")
        p.wait_for_function("document.querySelector('#image').src.startsWith('data:image/')&&!document.querySelector('#save').disabled")
        p.check("#appendix")
        p.evaluate("async()=>{await document.fonts.ready; await document.querySelector('#image').decode()}")
        assert not p.inner_text("#problem")
        for selector,name in [("#save","pitch.json"),("#csv","metrics.csv")]:
            with p.expect_download() as dl:p.click(selector)
            dl.value.save_as(kit/name)
        p.pdf(path=kit/"pitch.pdf",print_background=True,prefer_css_page_size=True)
        browser.close()
    doc=read(kit/"pitch.json")
    assert doc["demo"] and doc["appendix"] and doc["values"]["feature"]==updates["feature"]
    assert base64.b64decode(doc["photo"].split(",")[1])==(media/"plates/cover.jpg").read_bytes()
    with (kit/"metrics.csv").open(encoding="utf-8-sig") as f:
        rows=list(csv.reader(f))
        assert len(rows)>=4 and "模拟" in str(rows)
    with fitz.open(kit/"pitch.pdf") as pdf:
        assert len(pdf)==2
        for i,page in enumerate(pdf):
            text="".join(page.get_text().split())
            assert "模拟" in text and ("DUNE" in text if not i else "口径" in text),text[:150]
            page.get_pixmap(matrix=fitz.Matrix(1.4,1.4)).save(kit/f"page{i+1}.png")
    dump(kit/"proof.json",dict(pages=2,previewBytes=(kit/"pitch.pdf").stat().st_size,csvRows=len(rows),
        coverSha256=digest(media/"plates/cover.jpg"),demo=True,sourcePost=updates["feature"]))

if __name__=="__main__":
    {"review":review,"post":post,"kit":pitch}[sys.argv[2]]()

"""Run from project root with Python, Playwright and Chrome. Retest local samples only.
python studio-examples/qa/retest.py
Optional --write replaces report.html and cover.png next to this file.
"""
import argparse
from datetime import datetime
from html import escape
from pathlib import Path
import time
from playwright.sync_api import sync_playwright, expect

HERE=Path(__file__).resolve().parent
ORIGIN="http://127.0.0.1:8791/studio-examples/"
PROBES={
    "media-kit":("招商卡", "清空示例后账号留空，再录入自有名称并核对预览。"),
    "menu":("门店菜单", "改第一项价格，未复核禁止导出。定稿后可导出，刷新仍为新价。"),
    "reconcile":("电商对账", "检查三项异常和净差，切换到补凭证样例确认匹配。"),
}
WIDTHS=(320,390,768,1440)

def check(page,case):
    at=page.locator
    if case=="menu":
        price=at("#items input[placeholder=售价]").first
        assert price.input_value()!="17.50"
        price.fill("17.50")
        expect(at("#png")).to_be_disabled()
        at("#approve").click()
        expect(at("#png")).to_be_enabled()
        page.reload()
        assert float(price.input_value())==17.50
        return "新价 17.50 已保留"
    if case=="reconcile":
        expect(at("#headline")).to_contain_text("3 项待核实")
        expect(at("#balance")).to_have_text("¥-45.00")
        at("#switch").click()
        expect(at("#headline")).to_contain_text("两表逐笔匹配")
        expect(at("#balance")).to_have_text("¥0.00")
        return "3 项异常降至 0 项"
    at("#reset").click()
    at('#confirm [value="yes"]').click()
    expect(at("#name")).to_have_value("")
    at("#name").fill("试用小站")
    expect(at("#p-name")).to_have_text("试用小站")
    return "预览已替换名称"

def run(browser,case,w):
    page=browser.new_page(viewport={"width":w,"height":900})
    page.set_default_timeout(4500)
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    page.on("response",lambda res:errors.append(str(res.status)) if res.status>=400 and not res.url.endswith("favicon.ico") else None)
    start=time.monotonic()
    try:
        page.goto(ORIGIN+case+"/index.html")
        for phase in ("载入","交互后"):
            if phase=="交互后":
                result=check(page,case)
            overflow=page.locator("html").evaluate("(e)=>e.scrollWidth-e.clientWidth")
            if overflow>0:
                raise ValueError(f"{phase}横向溢出 {overflow} 像素")
        if errors:
            raise ValueError("脚本或资源异常")
        return (True,result, time.monotonic()-start)
    except Exception as exc:
        print(case,w,str(exc)[:350])
        return (False,"需在相同宽度复查",time.monotonic()-start)
    finally:
        page.close()

def report(browser,rows):
    all_ok=all(r[2][0] for r in rows)
    total=len(rows)
    passed=sum(r[2][0] for r in rows)
    time_label=datetime.now().astimezone().isoformat(timespec="seconds")
    page="""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>三项工具的浏览器复测报告 · AINav</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#12393d;background:#f0f6f4;font:16px/1.7 'Segoe UI','Microsoft YaHei',sans-serif}main{width:min(920px,94%);margin:24px auto}
article{background:white;padding:clamp(16px,4vw,34px);border-radius:18px}h1{font-size:clamp(24px,4vw,34px);line-height:1.4;margin:0}
h2{margin:15px 0 7px;font-size:18px}p{margin:8px 0}a,b{color:#036854}nav{display:flex;gap:12px;justify-content:space-between;flex-wrap:wrap}
.row{display:grid;grid-template-columns:1fr .8fr .8fr 2fr .8fr;gap:8px;align-items:center;border-bottom:1px solid #dce9e5;padding:8px 0}
.row:first-of-type{color:#587378}em{color:#a62c16}small{color:#516763;overflow-wrap:anywhere}
@media(max-width:580px){.row{font-size:14px;grid-template-columns:1fr .8fr .7fr .75fr}.row span:nth-child(4){grid-column:1/-1;grid-row:2}}
</style><main><nav><a href="../../studio-projects.html#qa">回到接单项目库</a><a href="retest.py" download>下载复测脚本</a></nav><article>"""
    page+=f"<h1>浏览器验收　{passed} / {total} 通过</h1><small>Chrome {escape(browser.version)}　{time_label}</small>"
    page+="<p>使用独立的浏览器环境，先查整页横向溢出，再执行下列动作并复查页面。宽度单位为 CSS 像素。计时包含载入、脚本和等待。</p>"
    for case,(name,hint) in PROBES.items():
        page+=f'<p><a href="../{case}/index.html">{name}</a>　{hint}</p>'
    page+='<div class="row"><span>工具</span><span>宽度</span><span>状态</span><span>输出</span><span>用时</span></div>'
    for case,w,(ok,result,seconds) in rows:
        state="<b>通过</b>" if ok else "<em>复查</em>"
        page+=f'<div class="row"><span>{PROBES[case][0]}</span><span>{w}</span>{state}<span>{result}</span><span>{seconds:.2f} 秒</span></div>'
    page+="""<h2>适用范围</h2><p>结果只代表本机 Chrome 的指定视口与样例，未覆盖真机、其他浏览器、人工视觉签样、真实付款或外部发布。</p>
<h2>怎么复测</h2><p>在本机启动 AINav 8791 服务，安装 Chrome 和 Python 的 playwright 后执行 python studio-examples/qa/retest.py。若某一行失败，在同一宽度重做该项操作，标出出错版本和修复动作，再重测全部页面。报告仅含本轮结果。</p></article></main></html>"""
    (HERE/"report.html").write_text(page,encoding="utf8")
    target=browser.new_page(viewport={"width":970,"height":1100})
    target.goto((HERE/"report.html").as_uri())
    target.locator("article").screenshot(path=HERE/"cover.png")
    target.close()
    return all_ok

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--write",action="store_true")
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(channel="chrome")
        rows=[(case,w,run(browser,case,w)) for case in PROBES for w in WIDTHS]
        print(f"{sum(r[2][0] for r in rows)} of {len(rows)} passed")
        if args.write:
            report(browser,rows)
        browser.close()
        if not all(r[2][0] for r in rows):
            raise SystemExit(1)

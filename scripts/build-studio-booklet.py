"""Build a printable reference from the same 60 questions used by the guide."""
from pathlib import Path
from html import escape
import subprocess
import tempfile
import json
import fitz
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
TARGET=ROOT/'studio-examples/playbook/guide.pdf'
TARGET.parent.mkdir(exist_ok=True)
# Load only repository data. Do not access the user's browser or saved answers.
script="""
global.window={STUDIO_QUESTIONS:[]};
for(const key of ['business','tech','market'])require('./playbook-'+key+'.js');
let src=require('node:fs').readFileSync('studio-playbook.js','utf8');
const group=JSON.parse(src.match(/const groupNames=(\\[.*?\\]);/)[1]);
const refs=Function("return "+src.match(/const refs=(\\{[\\s\\S]*?\\n  \\});/)[1])();
console.log(JSON.stringify([group,window.STUDIO_QUESTIONS,refs]));
"""
groups,data,refs=json.loads(subprocess.check_output(['node','-e',script],cwd=ROOT))
assert len(groups)==10 and len(data)==60
html="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>AI 工作室 60 问 | AINav</title>
<style>
@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;color:#123c40;font:15px/1.57 'Microsoft YaHei','Noto Sans SC',sans-serif}
.page{width:210mm;height:296.6mm;break-after:page;padding:13mm 15mm;display:flex;flex-direction:column;position:relative}
.page:last-child{break-after:auto}p,h1,h2,h3{margin:0}a{text-decoration:none;color:#076956}
header,footer,.bar,nav a{display:flex;align-items:center;justify-content:space-between}
header{font-size:15px;color:#01654d;font-weight:700}footer{font-size:12.5px;color:#426762;border-top:1px solid #bed4ce;padding-top:12px;margin-top:auto}
.ch{font-size:28px;line-height:1.5;margin:3px 0 9px}header span{font-weight:400}
article{border-top:2px solid #126c5c;padding:11px 0;flex-shrink:0;height:79mm}
h3{line-height:1.45;font-size:1.27em;margin:0 0 7px}h3 b{color:#09715d;margin-right:13px}
.reply{font-weight:600;margin-bottom:6px}.point{display:grid;grid-template-columns:85px auto;margin:4px 0;color:#38565b}
.point b{font-size:.91em;color:#076956}.bar{color:#48666a;font-size:.80em;margin-top:9px;gap:8px;justify-content:start}
.tag{background:#e5f2ed;font-size:1em;padding:2px 7px;border-radius:4px}
.splash{background:#123d41;color:white;padding:28px 30px 24px;margin:17px 0 22px;border-radius:12px}
.splash h1{font-size:40px;letter-spacing:-.8px;line-height:1.35}.splash p{font-size:17px;margin-top:8px;color:#ddf8eb}
.series{display:grid;grid-template-columns:repeat(3,1fr);gap:15px}
img{width:100%;display:block;border-radius:7px}.series b{display:block;margin-top:7px;font-size:15px}
nav{display:grid;grid-template-columns:1fr 1fr;gap:3px 30px;margin:10px 0 14px}
nav a{padding:9px 0;border-bottom:1px solid #c8dad5;font-size:16px;font-weight:bold}nav small{font-weight:400;color:#39615e}
.about{font-size:14px;color:#476368}.sheet{margin:6px 0;padding:8px 14px;flex:1;border-top:2px solid #177660}.sheet p{font-size:14px;color:#577376}
.sheet div{height:31px;border-bottom:1px solid #cbdad7}.paper-note{padding:13px 16px;background:#e7f4ed;border-radius:8px}
</style><body>"""
def head(i):
    return f'<header><b>AINav　 /　 创意与经营</b><span>个人 AI 工作室实战手册</span></header>'
def foot(i):
    return f'<footer><a href="#cover">回到目录</a><span>2026-12-30　·　实测与试算分开记录</span><b>{i:02d} / 22</b></footer></section>'
html+='<section class="page" id="cover">'+head(1)+"""
<div class="splash"><h1>AI 工作室 60 问</h1><p>从一次错价练习，到有人愿意为解决问题付费</p></div><div class="series">"""
for img,title in [('menu/cover.png','做一份能用的菜单'),('traffic/01.jpg','用两处错价吸引店长'),('traffic/03.jpg','交一份复核清单')]:
    html+=f'<div><img src="{(ROOT/"studio-examples"/img).as_uri()}"><b>{title}</b></div>'
html+='</div><nav>'
for i,title in enumerate(groups):
    html+=f'<a href="#g{i}">{i+1:02d}　{title}<small>第 {i*2+2} 页</small></a>'
html+='''</nav><p class="paper-note">每次带着一个卡点来，先看答案，再照着“现在做”动手。过不了验收就只改一项，到<a href="#worksheet">最后一页</a>记录和复测。</p>
<p class="about" style="margin-top:12px">“本机验证”只描述对应样本。报价和流量案例是试算或模拟，不能当作收入记录。实操路径相对于本站根目录，部分外部参考需要联网。</p>'''+foot(1)
for i,g in enumerate(groups):
    part=[r for r in data if r[1]==g]
    assert len(part)==6
    for k in range(2):
        n=i*2+k+2
        html+=f'<section id="g{i}p{k}" class="page">'+head(n)
        html+=f'<h2 class="ch" id="g{i}">{i+1:02d}　{g}</h2>' if not k else f'<h2 class="ch">{i+1:02d}　{g}　·　续</h2>'
        for j,row in enumerate(part[k*3:k*3+3]):
            key,group,source,q,reply,do,test,fix,href,level=map(escape,row)
            num=i*6+3*k+j+1
            html+=f'<article><h3><b>{num:02d}</b>{q}</h3><p class="reply">{reply}</p>'
            for label,detail in [('现在做',do),('怎样过关',test),('没过关',fix)]:
                html+=f'<div class="point"><b>{label}</b><p>{detail}</p></div>'
            html+=f'<div class="bar"><span class="tag">{level}</span><span>{source}　/　{href}</span>'
            if key in refs and refs[key][1].startswith("https://"):
                label,url=refs[key]
                html+=f'<a href="{escape(url)}">{escape(label)} ↗</a>'
            html+='</div></article>'
        html+=foot(n)
html+='<section class="page" id="worksheet">'+head(22)+'<h2 class="ch">一轮实验记录</h2>'
for title,tip in [
    ("我在解决第几题？","写下目标用户上次真正做过的一件事，以及你原先的判断。"),
    ("哪条证据会让我改变主意？","写下现有替代方案、反例和出处。"),
    ("怎样用现成的材料试一次？","把要展示的成果和对方要完成的动作写清楚。"),
    ("先约定什么算成功？","记下观察时长、合格样本数、通过门槛和停止条件。"),
    ("实际发生了什么？","列出成功次数、投入、回款与返工。样本不足可以如实记录。"),
    ("下一次只改什么？","记录下次行动、由谁执行、哪一天复查。")]:
    html+=f'<div class="sheet"><h3>{title}</h3><p>{tip}</p><div></div><div></div></div>'
html+=foot(22)+'</body></html>'
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    entry=Path(tmp)/'guide.html'
    entry.write_text(html,encoding='utf-8')
    browser=pw.chromium.launch(channel='chrome')
    p=browser.new_page()
    p.goto(entry.as_uri())
    p.emulate_media(media='print')
    p.evaluate("""async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()));
      for(const el of document.querySelectorAll('article')){
        let s=15.4;
        while(el.querySelector('.bar').getBoundingClientRect().bottom+8>el.getBoundingClientRect().bottom&&s>=13){
          s-=.2;el.style.fontSize=s+'px';
        }
        if(s<12.9)throw Error('Text too dense');
      }
      for(const page of document.querySelectorAll('section'))if(page.scrollHeight>page.clientHeight+1)throw Error(`Page ${page.id} overflow ${page.scrollHeight} > ${page.clientHeight}`);
    }""")
    pdf=p.pdf(prefer_css_page_size=True,print_background=True)
    browser.close()
with fitz.open(stream=pdf,filetype='pdf') as book:
    assert len(book)==22
    for i in range(1,21):
        assert book[i].get_text().count("怎样过关")==3,(i,book[i].get_text()[:80])
    assert len(book[0].get_links())>=11
TARGET.write_bytes(pdf)
print("22 pages, 60 questions",len(pdf))

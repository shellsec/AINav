"""Render three HTML layouts with Chrome. No image post-processing or network requests."""
from pathlib import Path
from time import perf_counter
from zipfile import ZipFile,ZIP_DEFLATED
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parent
FILES=["01.jpg","02.jpg","03.jpg","post.txt","video.txt","README.md"]

def render():
    with sync_playwright() as p:
        browser=p.chromium.launch(channel="chrome")
        page=browser.new_page(viewport={"width":540,"height":740},device_scale_factor=2)
        page.route("http://**/*",lambda route:route.abort())
        page.route("https://**/*",lambda route:route.abort())
        err=[]
        page.on("pageerror",lambda ex:err.append(str(ex)))
        page.goto((ROOT/'layout.html').as_uri())
        page.evaluate("document.fonts.ready")
        assert not err,err
        assert page.locator('.row').count()==16
        assert page.locator('.item').count()==2
        for i,s in enumerate(['one','two','three']):
            frame=page.locator("#"+s)
            gap=frame.evaluate("""a=>{
              const footer=a.querySelector('footer').getBoundingClientRect().top;
              const prev=a.querySelector('footer').previousElementSibling.getBoundingClientRect().bottom;
              return Math.round(footer-prev);
            }""")
            print(s,"gap",gap)
            assert gap>=13,"Please check the content and footer spacing."
            assert frame.evaluate("a=>a.scrollWidth===a.clientWidth&&a.scrollHeight===a.clientHeight")
            assert not frame.evaluate("a=>Array.from(a.querySelectorAll('.row,.money,.drink')).some(el=>el.scrollWidth>el.clientWidth+1)")
            frame.screenshot(type="jpeg",quality=97,path=ROOT/FILES[i],scale="device")
        for name in FILES[:3]:
            size=page.evaluate("""async s=>{let im=new Image();im.src=s;await im.decode();return [im.naturalWidth,im.naturalHeight];}""",name)
            assert size==[1080,1440],size
        browser.close()

def bundle():
    with ZipFile(ROOT/'sample.zip','w',compression=ZIP_DEFLATED) as z:
        for name in FILES:
            z.write(ROOT/name,name)
    with ZipFile(ROOT/'sample.zip') as z:
        assert z.testzip() is None
        assert z.namelist()==FILES
        for name in FILES:
            assert z.read(name)==(ROOT/name).read_bytes()

if __name__=="__main__":
    timer=perf_counter()
    render()
    bundle()
    print(f"Render, decode and package: {perf_counter()-timer:.3f}s, {(ROOT/'sample.zip').stat().st_size} bytes")

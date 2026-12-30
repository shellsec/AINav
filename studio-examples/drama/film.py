"""Fogbridge. Draw original environments, composite at 24 fps, then master H.264."""
import os, subprocess, time, json, sys, math, random, tempfile, hashlib, zipfile
from pathlib import Path
from datetime import datetime, timezone
from functools import lru_cache
import numpy as np
import cv2 as cv
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps
HERE=Path(__file__).resolve().parent
CACHE=Path(os.getenv("FOG_CACHE",Path(tempfile.gettempdir())/"ainav-product/fog"))
CACHE.mkdir(parents=True,exist_ok=True)
W,H=720,1280
FF=os.getenv("FFMPEG","ffmpeg")
cv.setNumThreads(2)
R=random.Random(4718)
def now():return datetime.now(timezone.utc).isoformat(timespec="milliseconds")
def sec(t):return round(time.perf_counter()-t,4)
@lru_cache(maxsize=72)
def font(size,kind):
    name={"serif":"NotoSerifSC-VF.ttf","sans":"msyhbd.ttc","mono":"consolab.ttf","brush":"simkai.ttf"}[kind]
    return ImageFont.truetype(str(Path(os.getenv("FOG_FONTS","C:/Windows/Fonts"))/name),size)
def text(d,xy,s,n,c="#f7eac6",f="serif",anchor="mm",stroke=0):
    d.text(xy,s,font=font(n,f),fill=c,anchor=anchor,stroke_width=stroke,stroke_fill="#04151c")
def gradient(w,h,cols):
    arr=np.zeros((h,1,3),dtype="uint8")
    for i in range(3):arr[:,0,i]=np.interp(np.arange(h),[row[0] for row in cols],[row[1][i] for row in cols])
    return Image.fromarray(arr).resize((w,h))
def glow(im,x,y,r,col,al=155):
    mask=Image.radial_gradient("L").point(lambda p:int((1-p/255)**2*al)).resize((2*r,2*r))
    im.paste(col,(x-r,y-r,x+r,y+r),mask)
def background():
    im=gradient(1080,1800,[(0,(1,12,24)),(380,(14,50,67)),(870,(154,184,167)),(1060,(55,90,98)),(1800,(1,10,16))])
    glow(im,723,460,434,"#ffe3ae",119)
    d=ImageDraw.Draw(im)
    d.ellipse((641,376,790,525),fill="#ecdba8")
    for _ in range(85):
        x=R.randint(-100,990);y=R.randint(382,539)
        d.line((x,y,x+R.randint(50,400),y),"#c3c4a2",1)
    for layer in range(3):
        color=["#45737c","#234856","#092736"][layer]
        x=-16
        while x<1080:
            width=R.randint(46,141)
            y=R.randint(380,719)+layer*83
            if x<850 and x+width>583:y=max(577,y)
            d.rectangle((x,y,x+width,1220),fill=color)
            d.rectangle((x+10,y-21,x+width-22,y),fill=color)
            if R.random()<.65:
                d.line((x+24,y,x+24,y-81),color,3)
                d.ellipse((x+22,y-84,x+26,y-80),"#f28d65")
            for wy in range(y+15,1110,22):
                for wx in range(x+6,x+width-6,14):
                    if R.random()<.44:d.rectangle((wx,wy,wx+5,wy+9),fill=R.choice(["#c2b78d","#8eb2ae","#ca9362","#386370"]))
            x+=width+R.randint(2,22)
    for x,y,w,b in [(47,195,169,"#051b26"),(941,220,183,"#032333"),(798,634,142,"#0e3142")]:
        d.rectangle((x,y,x+w,1160),fill=b)
        for i in range(5):
            for j in range(21):
                d.rectangle((x+11+i*28,y+8+j*37,x+32+i*28,y+31+j*37),fill=R.choice(["#112f38","#113446","#163948","#072637","#ba7558"]))
    d.rectangle((204,485,266,718),fill="#9e453d",outline="#f2865b",width=4)
    for i,c in enumerate("通宵小吃"):text(d,(235,520+i*54),c,35,"#ffe4b6","sans")
    glow(im,231,586,173,"#e14729",78)
    for i in range(7):
        pts=[(x,238+26*i+int(95*math.sin(x/340))+x//5) for x in range(-50,1160,15)]
        d.line(pts,"#071c2a",3 if i%4 else 7)
    for x in (114,904):
        d.rectangle((x,730,x+18,1208),fill="#071d25")
        d.line((x-79,747,x+61,747),"#0a2026",8)
    for y in (732,748,766):
        d.line((0,y,1080,y+35),"#052031",3)
    d.rectangle((0,1100,1080,1192),fill="#061920")
    for x in range(60,1200,409):
        d.polygon([(x,1180),(x+167,1180),(x+118,1250),(x+118,1590),(x+42,1590),(x+42,1250)],fill="#081c24")
    d.rectangle((0,1390,1080,1800),fill="#071d27")
    for _ in range(1200):
        x=R.randint(0,1080); y=R.randint(1392,1800)
        d.line((x,y,x+R.randint(3,48),y),R.choice(["#143445","#757148","#1e4a56","#0e2835","#1e4751"]),R.choice([1,2]))
    return im
def train():
    im=gradient(3400,287,[(0,(35,72,78)),(45,(124,144,131)),(48,(24,46,53)),(193,(18,49,58)),(220,(93,138,137)),(255,(33,62,71)),(285,(4,16,24))])
    d=ImageDraw.Draw(im)
    for y in (18,28,203,211,248,256):
        d.rectangle((0,y,3400,y+4),fill="#071e2b" if y!=211 else "#b22426")
    for x in range(4,3399,139):
        d.rounded_rectangle((x,58,x+129,182),12,fill="#00131f")
        d.rounded_rectangle((x+5,65,x+124,177),8,fill=R.choice(["#e6a864","#e2a867","#b57050","#e8ca8e"]))
        d.line((x+7,75,x+120,75),"#ffe6aa",6)
        d.line((x+18,66,x+18,177),"#473132",4)
        for j in range(3):
            d.line((x+36+29*j,70,x+36+29*j,96),"#44302d",2)
            d.ellipse((x+31+29*j,93,x+41+29*j,103),outline="#69453c",width=2)
        if x%3==0:
            d.ellipse((x+56,119,x+86,148),fill="#17262a")
            d.ellipse((x+32,146,x+106,214),fill="#16222a")
        if x%4==0:d.rectangle((x+4,52,x+6,278),fill="#10202a")
        d.rectangle((x+1,174,x+125,179),fill="#152832")
    return im
def umbrella(d,x,y,r,person=False):
    if person:
        ink="#05161c"
        d.ellipse((x-49,y-53,x+49,y+98),fill=ink)
        d.polygon([(x-26,y+44),(x+32,y+44),(x+68,y+93),(x+91,y+197),(x+64,y+215),(x+47,y+163),(x+93,y+316),(x+27,y+323),(x+30,y+443),(x+56,y+460),(x+5,y+460),(x-5,y+320),(x-22,y+321),(x-14,y+451),(x-72,y+459),(x-72,y+448),(x-48,y+427),(x-54,y+316),(x-96,y+310),(x-57,y+165),(x-64,y+226),(x-92,y+219),(x-77,y+116),(x-47,y+61)],fill=ink)
        d.line((x-72,y+110,x-88,y+215),"#c47045",3)
    d.line((x,y-125,x,y+int(r*.52)),"#162331",6)
    d.arc((x-30,y+int(r*.52)-17,x,y+int(r*.52)+17),0,180,"#3b2020",6)
    d.ellipse((x-r,y-int(r*.13),x+r,y+int(r*.10)),fill="#520e1b")
    top=y-int(r*.54)
    d.line((x,top-14,x,top+4),"#401627",6)
    d.polygon([(x,top),(x+r*.52,top+r*.13),(x+r*.90,y-r*.24),(x+r,y),(x-r,y),(x-r*.90,y-r*.24),(x-r*.52,top+r*.13)],fill="#a32024")
    for i,col in enumerate(["#862123","#bd1d20","#e2331d","#f64426","#dd2924","#b51924","#841c28","#701521"]):
        left=x-r+i*r/4;right=left+r/4
        d.polygon([(x,top),(x+(left-x)*.9,y-.24*r),(left,y),(left+r*.10,y-10),(right,y),(x+(right-x)*.9,y-.24*r)],fill=col)
    for s in (-1,1): d.polygon([(x,top),(x+s*r*.52,top+r*.13),(x+s*r*.90,y-r*.24),(x+s*r*.35,y-r*.21)],fill="#f04128" if s<0 else "#be2323")
    for i in range(9):
        a=(i-4)*r/4
        d.line([(x,top),(x+a*.55,top+r*.15),(x+a*.9,y-r*.24),(x+a,y)],"#8e1925",2)
        d.ellipse((x+a-3,y-3,x+a+3,y+4),fill="#341325")
    d.line([(x-r,y),(x-r*.9,y-r*.24),(x-r*.52,top+r*.13),(x,top)],"#ff8454",3)
def platform(person=False):
    im=gradient(1080,1800,[(0,(8,23,32)),(450,(28,68,77)),(739,(125,174,160)),(998,(70,102,104)),(1280,(15,53,62)),(1800,(5,19,31))])
    d=ImageDraw.Draw(im)
    for x in range(0,1080,15):
        h=R.randint(580,928)
        d.rectangle((x,h,x+13,1220),fill=R.choice(["#365d68","#66867f","#4a6f72"]))
    for i in range(7):
        y=R.randint(580,840);d.line((0,y,1080,y+70),"#31525a",2)
    for x in range(-10,1090,77):
        d.rectangle((x,981,x+7,1244),fill="#143643")
    for y in (985,1043,1165):d.line((0,y,1080,y),"#112f3c",10)
    glow(im,548,977,470,"#f8e3ae",168)
    d.rectangle((0,0,1080,428),fill="#071620")
    for x in range(-210,1400,88):
        d.polygon([(x,359),(x+89,359),(x+105,418),(x+4,418)],fill="#103340",outline="#214451")
        d.polygon([(x,418),(x+40,418),(x+318,0),(x+294,0)],fill="#071b25")
    for x in (90,920):
        d.rectangle((x,421,x+69,1234),fill="#0c2931",outline="#406068",width=3)
        d.rectangle((x+12,422,x+29,1234),fill="#153b42")
        d.polygon([(x,715),(x+69,715),(x+304,429),(x+270,429)],fill="#0c2530")
        d.polygon([(x+70,715),(x+11,715),(x-217,429),(x-175,429)],fill="#0c2530")
        d.rectangle((x-10,1190,x+79,1247),fill="#041c23")
    d.rectangle((0,421,1080,483),fill="#081819")
    d.rectangle((0,423,1080,427),fill="#3c6267")
    d.rounded_rectangle((308,481,768,496),6,fill="#ffe6b3")
    glow(im,523,488,292,"#f9bc66",158)
    for x in (364,716):d.line((x,480,x,609),"#111c26",6)
    d.rounded_rectangle((229,577,851,811),16,fill="#092c38",outline="#adbb9a",width=6)
    d.rounded_rectangle((242,588,838,798),8,outline="#b8d0ac",width=2)
    text(d,(540,670),"雾　桥",103,"#f4e4be","serif")
    text(d,(540,755),"W U   Q I A O",32,"#b9cdb9","mono")
    text(d,(303,675),"07",33,"#d5c59b","mono")
    d.ellipse((259,633,347,721),outline="#ddcd9c",width=3)
    text(d,(778,672),"→",59,"#ddcd9c","sans")
    for _ in range(270):
        x=R.randint(243,837); y=R.randint(592,794); d.line((x,y,x+R.randint(1,9),y+R.randint(0,3)),"#173840",1)
    d.rectangle((0,1236,1080,1800),fill="#102e39")
    for y in (1249,1272,1309,1367,1453,1594):
        d.line((0,y,1080,y),"#37606b",3)
    for x in range(-1400,3200,216):d.line((x,1820,540+(x-540)*.22,1236),"#061925",3)
    d.rectangle((0,1416,1080,1458),fill="#b48a51")
    for x in range(0,1080,14):d.ellipse((x,1428,x+7,1435),fill="#764d35")
    if not person:
        for x in (261,763):
            d.rounded_rectangle((x,1160,x+44,1271),5,fill="#061e2a")
            d.line((x,1189,x,1267),"#657067",4)
        for y in (1010,1048,1086,1141,1178):
            d.rounded_rectangle((209,y,864,y+32),6,fill="#31252a",outline="#926844",width=2)
            d.line((214,y+2,861,y+2),"#d3a068",3)
        umbrella(d,558,1042,215)
    else:
        umbrella(d,543,851,230,True)
    # Vertical wet reflections refracted on each horizontal ripple.
    refl=np.array(im)[840:1240][::-1]
    raw=np.array(im)
    for y in range(1240,1640):
        row=R.randint(0,4)+y-1240
        if row<400 and y%3:
            raw[y]=cv.addWeighted(raw[y],.72,np.roll(refl[row],R.randint(-12,14),axis=0),.28,0)
    return Image.fromarray(raw)

def cabin():
    im=gradient(1080,1800,[(0,(3,12,25)),(710,(65,117,129)),(900,(168,189,162)),(1230,(10,27,38)),(1600,(8,17,25))])
    d=ImageDraw.Draw(im)
    for side in (-1,1):
        for x in range(10,700,60):
            h=R.randint(200,590)
            d.rectangle((579+x*side,960-h,579+(x-55)*side,1110) if side<0 else (579+(x-55)*side,960-h,579+x*side,1110),fill="#39606c")
            for i in range(17):
                wx=579+(x-22)*side;wy=979-i*23
                d.rectangle((wx,wy,wx+8,wy+6),fill=R.choice(["#163a4c","#285365","#9e8b6c"]))
    for y in (642,701,740):d.line((0,y-232,570,978,1080,y-228),"#172937",4)
    for x in (110,240,311,425,685,739,836,958):
        y=int(947-abs(x-578)*.86)
        d.line((x,y,x,1030),"#102e39",9)
        d.ellipse((x-7,y-8,x+7,y+8),fill="#ffe2ab")
        glow(im,x,y,99,"#f2b44d",169)
    d.polygon([(0,0),(1080,0),(1080,434),(0,324)],fill="#06141e")
    d.polygon([(0,296),(1080,413),(1080,468),(0,343)],fill="#112632")
    d.polygon([(0,1060),(640,994),(1080,1040),(1080,1800),(0,1800)],fill="#06121b")
    d.line((425,1031,1080,1070),"#537784",7)
    d.polygon([(790,370),(841,370),(1079,1100),(1010,1100)],fill="#061820")
    # Windscreen bead trails and cab lamp.
    for _ in range(800):
        x=R.randint(6,1050); y=R.randint(473,987); n=R.choice([1,1,2,3,4])
        d.ellipse((x-n,y-n,x+n,y+n),outline="#93a39a")
    d.line((377,364,637,392),"#fcdda7",12)
    glow(im,518,371,315,"#e9ab62",71)
    for x in (645,797,937):
        d.rounded_rectangle((x,1069,x+101,1150),9,fill="#102e35",outline="#2c5964",width=3)
        for k in range(8):
            d.rectangle((x+14+k*10,1101,x+21+k*10,1126),fill="#71b9a2" if k<6 else "#d18252")
    for i in range(4):
        for j in range(8):
            x=665+j*44; y=1173+31*i
            d.rectangle((x,y,x+20,y+19),fill=R.choice(["#55675e","#e6bb81","#163b43","#a04d48"]))
    # Driver profile, cap and hair in silhouette.
    black="#050e16"
    d.polygon([(0,1612),(0,1031),(263,935),(308,852),(458,817),(450,937),(570,1023),(609,1160),(716,1173),(823,1261),(672,1354),(506,1248),(457,1588)],fill=black)
    d.ellipse((217,536,496,879),fill=black)
    d.ellipse((174,741,316,897),fill=black)
    d.polygon([(396,588),(497,607),(510,714),(536,775),(503,784),(512,820),(498,827),(504,846),(488,889),(417,883),(394,888)],fill=black)
    d.line((499,657,509,714,536,775,503,784,512,820,498,827,504,846,488,889,447,886),"#d89260",4)
    d.polygon([(150,617),(171,513),(334,469),(523,503),(546,547),(511,617),(273,668)],fill="#081724")
    d.polygon([(174,622),(505,566),(510,602),(211,665)],fill="#92744f")
    d.polygon([(251,661),(511,595),(636,643),(570,659),(483,647),(303,684)],fill=black)
    d.line((335,469,523,503,546,547,511,595,636,643),"#d39463",4)
    d.ellipse((477,516,508,550),fill="#c69357")
    d.line((70,1050,259,950,436,1013,572,1029),"#324652",8)
    d.line((273,958,424,1073,465,1149),"#d2a974",3)
    d.line((482,699,510,693),"#917353",3)
    d.rectangle((0,1179,425,1800),fill="#04121d")
    d.line((0,1179,425,1179,425,1700),"#324650",6)
    glow(im,738,1157,147,"#ae4b22",66)
    return im

def doors():
    im=gradient(1080,1800,[(0,(4,15,24)),(418,(43,68,75)),(1290,(18,43,50)),(1700,(3,14,22))])
    d=ImageDraw.Draw(im)
    for x in (0,540):
        d.rectangle((x+5,207,x+535,1610),outline="#4a5b5b",width=9)
        d.rounded_rectangle((x+62,436,x+464,1038),54,fill="#091f28",outline="#07171c",width=14)
        d.rounded_rectangle((x+70,445,x+456,1030),49,outline="#61766d",width=5)
        d.line((x+96,825,x+410,530),"#12323d",14)
        d.line((x+112,865,x+420,569),"#13303b",5)
        d.rectangle((x+22,1094,x+515,1136),fill="#9e3435")
        d.line((x+22,1151,x+515,1151),"#a59e7e",7)
        text(d,(x+273,1238),"请 勿 依 靠",32,"#a7afa0","sans")
        d.rectangle((x+535,195,x+540,1606),fill="#020916")
    return im

start=time.perf_counter()
startISO=now()
base=background()
car=train()
bench=platform()
ghost=platform(True)
panel=doors()
driver=cabin()
if not (CACHE/"voice-record.json").exists():raise RuntimeError("Run soundtrack.py first.")
voice=json.loads((CACHE/"voice-record.json").read_text(encoding="utf8"))
stops=[3.69,6.93,10.64,13.8,17.01,21.23,24.48,27.68]
def camera(image,x,y,z):
    width=860/z
    hh=width*16/9
    x=max(width/2,min(x,1080-width/2))
    y=max(hh/2,min(y,1800-hh/2))
    return image.crop((int(x-width/2),int(y-hh/2),int(x+width/2),int(y+hh/2))).resize((W,H),Image.Resampling.BILINEAR)
def ease(f):
    t=max(0,min(1,f));return t*t*(3-2*t)
def train_view(t):
    im=base.copy()
    im.paste(car,(int(-1700+920*min(t,3)-145*min(t,3)**2),813))
    d=ImageDraw.Draw(im)
    for x in range(0,1110,72):d.line((x,1017,x,1106),"#061720",5)
    d.line((0,1017,1080,1017),"#112733",14)
    d.rectangle((0,1090,1080,1115),fill="#09111c")
    return camera(im,501+21*t,876,1.03+t*.018)
# Layered rain, with foreground droplets moving faster than the far curtain.
rng=np.random.default_rng(127)
drops=[(R.random()*840,R.random()*1370,R.random(),R.random()) for _ in range(940)]
grain=rng.normal(0,2.1,(H+40,W+40)).astype(np.int16)
yy,xx=np.mgrid[0:H,0:W]
vig=np.clip((1.1-((xx-W/2)/W)**2*.79-((yy-H*.48)/H)**2*1.56),.04,1)
vig=np.minimum(vig,np.interp(yy,[0,90,912,1080,1280],[.21,.91,1,.61,.15])).astype(np.float32)
def atmosphere(im,t,amount):
    a=np.asarray(im).copy()
    for x,y,layer,k in drops[:int(920*amount)]:
        u=int((x-t*(155+layer*104))%840)-22
        v=int((y+t*(470+layer*1070))%1370)-45
        l=int(9+26*layer**2)
        cv.line(a,(u,v),(u-int(l*.19),v+l),(68+int(k*46),90+int(49*k),98+int(45*k)),1,cv.LINE_AA)
    n=int(t*24)
    g=grain[n%40:n%40+H,(n*13)%40:(n*13)%40+W]
    for c in range(3):
        a[:,:,c]=np.clip(a[:,:,c]*vig+g,0,255).astype(np.uint8)
    return Image.fromarray(a)
def title(d,poster=False):
    y=258 if poster else 438
    text(d,(360,y-96),"T H E   L A S T   T R A I N",17,"#d09260","mono")
    text(d,(360,y),"雾   桥",119,"#f7e7be","serif",stroke=1)
    text(d,(360,y+109),"停　三　十　秒",38,"#f1dab3","serif",stroke=1)
    d.line((111,y+111,186,y+111),"#c28256",2)
    d.line((535,y+111,609,y+111),"#c28256",2)
def frame(n,poster=False):
    t=n/24
    rain=.87
    if poster:
        im=camera(bench,539,1012,1.47)
    elif t<3.7:
        im=train_view(t)
    elif t<7.1:
        p=(t-3.7)/3.4
        im=camera(bench,540,711+97*p,1.27-.065*p)
    elif t<10.9:
        p=(t-7.1)/3.8
        im=camera(bench,535+40*p,1059-25*p,1.74+.26*p)
        d=ImageDraw.Draw(im)
        for i in range(6):
            q=(t*.76+i*.17)%1
            if q<.68:
                x=64+i*100;y=1000+int(math.sin(i*8)*81)
                d.ellipse((x-q*62,y-q*9,x+q*62,y+q*9),outline="#648082",width=1)
    elif t<17.28:
        p=(t-10.9)/6.38
        im=camera(driver,520+55*p,857-105*p,1.05+.09*p if t<14 else 1.63+.31*p)
        rain=.078
        d=ImageDraw.Draw(im)
        if int(t*1.25)%2:d.ellipse((578,439,585,446),fill="#fb523f")
    elif t<21.5:
        p=(t-17.28)/4.22
        im=camera(bench,540,839+32*p,1.3-.17*p).filter(ImageFilter.GaussianBlur(5))
        d=ImageDraw.Draw(im)
        d.rounded_rectangle((83,398,637,833),26,fill="#04141d",outline="#506566",width=8)
        d.rounded_rectangle((98,414,623,818),18,outline="#162f39",width=4)
        text(d,(360,506),"停 靠 计 时",36,"#adad88","sans")
        count=min(30,int(26+(t-17.28)*1.08))
        text(d,(360,652),f"00:{count:02}",145,"#ff763a","mono")
        for y in range(555,731,4):d.line((130,y,591,y),"#502728",1)
        text(d,(360,754),"F O G B R I D G E   /   0 7",17,"#879b92","mono")
        glow(im,363,639,246,"#ff4220",43)
        rain=.08
    else:
        opening=ease((t-21.48)/1.85)
        im=ghost.copy()
        for i in (0,1):
            x=int(i*540+(2*i-1)*429*opening)
            im.paste(panel.crop((540*i,0,540*(i+1),1800)),(x,0))
        im=camera(im,540,938,1.05+max(0,t-22)*.068)
        rain=.72*opening
    im=atmosphere(im,t,rain)
    d=ImageDraw.Draw(im)
    if poster:
        veil=Image.fromarray(np.interp(yy,[0,322,451,607],[231,255,217,0]).astype(np.uint8))
        im.paste("#081b26",(0,0,W,H),veil)
        title(d,True)
        text(d,(360,1124),"夜 行 记　 /　 0 7",23,"#ffe0a7","serif")
        return im
    if t<3.7:
        text(d,(261,180),"2 3  :  5 9",52,"#e8ddbf","mono",stroke=1)
        text(d,(261,242),"雾 桥 线　・　末 班 车",22,"#dfcdab","sans",stroke=1)
    if t>=27.4:
        im=Image.blend(im,Image.new("RGB",(W,H),"#020e15"),.84*ease((t-27.4)/.66))
        if t>=27.84:
            d=ImageDraw.Draw(im)
            title(d)
            text(d,(360,1047),"第  七  站   /   雾  桥",18,"#d29766","serif")
    else:
        for event,stop in zip(voice["parts"],stops):
            if event["start"]-.09<=t<=stop:
                line=event["text"].rstrip("。，")
                clr="#ffe0ac" if event["role"]=="司机" else "#f8f5eb"
                text(d,(360,1092),line,41,clr,"sans",stroke=2)
    fade=min(1,t*3.2,(30-t)*2.6)
    return Image.blend(Image.new("RGB",(W,H),"#030914"),im,fade) if fade<1 else im

def master():
    t=time.perf_counter()
    frame(0,True).save(HERE/"poster.jpg",quality=94)
    sheet=Image.new("RGB",(4*234,2*416))
    for i,ts in enumerate([1.1,4.92,8.5,12,15.42,19.3,25.3,28.6]):
        sheet.paste(frame(round(ts*24)).resize((234,416),Image.Resampling.LANCZOS),(234*(i%4),416*(i//4)))
    sheet.save(HERE/"storyboard.jpg",quality=92)
    prepS=sec(start)
    if "--preview" in sys.argv:return
    render=time.perf_counter()
    cmd=[FF,"-loglevel","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s:v","720x1280","-framerate","24","-i","-",
        "-i",str(CACHE/"mix.wav"),"-vf","scale=out_color_matrix=bt709,format=yuv420p","-c:v","libx264","-crf","23","-preset","veryfast",
        "-threads","8","-colorspace","bt709","-color_trc","bt709","-color_primaries","bt709","-c:a","aac","-b:a","160k",
        "-movflags","+faststart","-t","30",str(HERE/"drama.mp4")]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.DEVNULL) as proc:
        for n in range(720):
            proc.stdin.write(frame(n).tobytes())
            if n%120==0:print(n,sec(render),flush=True)
        proc.stdin.close()
        if proc.wait():raise RuntimeError("Encoding failed.")
    renderS=sec(render)
    t=time.perf_counter()
    subprocess.run([FF,"-loglevel","error","-xerror","-i",str(HERE/"drama.mp4"),"-f","null","-"],check=True,stdout=subprocess.DEVNULL)
    info=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_entries","stream=codec_name,width,height,nb_frames,duration,sample_rate,channels","-of","json",str(HERE/"drama.mp4")]))
    v,a=info["streams"]
    assert int(v["nb_frames"])==720 and int(v["width"])==W and int(v["height"])==H and abs(float(a["duration"])-30)<.1
    record=dict(voice=voice,renderStart=startISO,prepS=prepS,renderS=renderS,qaS=sec(t),streams=info["streams"],qa="PASS",end=now(),
                productionS=round(voice["elapsedS"]+sec(start),4),note="本机语音、音效、正式渲染和解码验收的程序耗时之和，不含创作、开发、试片及等待。")
    (HERE/"timings.json").write_text(json.dumps(record,indent=2,ensure_ascii=False),encoding="utf8")
    print(record["productionS"])
if __name__=="__main__":master()

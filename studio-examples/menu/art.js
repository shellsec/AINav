// Illustration, price table and date share the same coordinate system for both outputs.
window.paintMenu = function (canvas, menu, a4, revision) {
  "use strict";
  const width = a4 ? 2100 : 1080, height = a4 ? 2970 : (menu.rows.length>8 ? 1920 : 1440);
  if(canvas.width !== width) canvas.width = width;
  if(canvas.height !== height) canvas.height = height;
  const H = height * 1080 / width, ctx = canvas.getContext("2d");
  const ink = "#123f37", shade = "#14614b", paper = "#fff9e9", lemon = "#ffdf68";
  const orange = "#f45e21", pink = "#f65748", sun = "#ffb321";
  const sans = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  const serif = '"Noto Serif SC","Songti SC","STSong","SimSun",serif';
  ctx.setTransform(width/1080,0,0,width/1080,0,0);
  function fill(color) { ctx.fillStyle = color; ctx.fill(); }
  function box(x,y,w,h,color) { ctx.fillStyle=color; ctx.fillRect(x,y,w,h); }
  function ellipse(x,y,rx,ry,color,rotation=0) {
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotation,0,Math.PI*2);fill(color);
  }
  function circle(x,y,r,c) {ellipse(x,y,r,r,c);}
  function path(d,c,stroke=0) {
    if(stroke) {ctx.lineWidth=stroke;ctx.strokeStyle=c;ctx.stroke(new Path2D(d));}
    else {ctx.fillStyle=c;ctx.fill(new Path2D(d));}
  }
  function local(x,y,a,fn) {
    ctx.save();ctx.translate(x,y);ctx.rotate(a);fn();ctx.restore();
  }
  function text(s,x,y,size,color,weight=600,align="left",family=sans,max=980) {
    ctx.font=weight+" "+size+"px "+family;
    ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline="middle";
    const metric=ctx.measureText(s);
    const fit=Math.min(1,max/Math.max(1,metric.width));
    ctx.save();ctx.translate(x,y);ctx.scale(fit,Math.max(.80,fit));ctx.fillText(s,0,0);ctx.restore();
  }
  function sparkle(x,y,size) {
    local(x,y,.1,()=>{
      ctx.scale(size,size);
      path("M0 -1 Q.09 -.12 .84 0 Q.09 .12 0 1 Q-.09 .12 -.84 0 Q-.09 -.12 0 -1",paper);
    });
  }
  function leaf(x,y,angle,length,base=ink,top=shade) {
    local(x,y,angle,()=>{
      ctx.scale(length/100,length/100);
      path("M0 0 Q32 -53 100 -6 Q62 36 0 0",base);
      path("M0 0 Q32 -53 100 -6 Q56 -18 0 0",top);
      path("M8 -2 Q52 -15 93 -7","#ffe5a6",1);
    });
  }
  function citrus(x,y,r,turn,rind,pulp) {
    local(x,y,turn,()=>{
      ctx.scale(r/100,r/100);
      circle(0,0,100,rind);circle(0,0,93,paper);
      for(let k=0;k<10;k++) {
        local(0,0,k*Math.PI/5,()=>{
          path("M13 -3 Q31 -10 76 -22 Q84 -23 85 -17 Q89 0 85 17 Q83 24 76 22 L13 3 Q6 1 13 -3",pulp);
          path("M23 -1 Q46 -4 78 -14 Q82 -15 81 -10 Q58 -6 23 -1","#ffffff4a");
          if(k%3) ellipse(56,6,9,2.2,paper,.1);
        });
      }
    });
  }
  function checkers(y,piece,rows) {
    for(let j=0;j<rows;j++) for(let i=0;i<1080/piece;i++) {
      box(i*piece,y+j*piece,piece+.2,piece+.2,(i+j)%2 ? paper : ink);
    }
  }
  // A citrus stall on the waterfront.
  box(0,0,1080,H,paper);box(0,0,1080,377,"#ffe9b0");
  circle(871,166,222,lemon);
  path("M0 317 Q110 250 218 286 T457 292 Q540 240 666 247 Q806 150 982 241 L1080 202 V374 H0Z","#88b4a3");
  path("M0 331 Q73 283 178 319 T473 311 Q668 205 857 278 L1080 225 V383 H0Z",shade);
  box(0,330,1080,49,"#349884");
  for(let j=0;j<4;j++) {
    for(let i=0;i<10;i++) ellipse((i*123+j*57)%1080,336+j*11,24+i*.9,1.7,"#ffe3a4");
  }
  sparkle(598,205,24);sparkle(1043,127,22);sparkle(476,242,16);
  path("M495 178 Q512 167 526 181 Q535 162 552 165",ink,4);
  path("M534 202 Q544 194 554 201 Q560 190 570 191",ink,3);
  ellipse(838,364,227,12,ink);
  leaf(755,324,-2.48,196);leaf(732,313,-1.87,130,shade,"#4f9753");
  leaf(922,317,-.34,205);leaf(941,310,-.88,138,shade,"#4f9753");
  local(851,168,.11,()=>{
    // Orange soda in a tall tapered glass with a bent straw.
    path("M-23 50 L69 -146 L136 -168",ink,20);
    path("M-23 50 L69 -146 L136 -168",paper,10);
    path("M-125 -92 L-89 165 Q-88 180 -74 180 H74 Q88 179 89 165 L125 -92 Z",ink);
    path("M-118 -88 L-82 162 Q-81 172 -70 172 H70 Q80 172 82 162 L118 -88 Z",paper);
    path("M-107 -55 L-75 157 Q-74 165 -66 165 H66 Q74 165 75 157 L107 -55 Z",sun);
    path("M-94 21 Q-54 57 -6 19 T95 18 L75 157 Q74 165 65 165 H-66 Q-75 165 -75 157Z",orange);
    path("M4 -14 L42 -94","#206750",12);
    for (const [x,y,rot] of [[-55,-44,-.31],[3,-24,.16],[57,-45,-.15],[-33,19,.28],[41,33,-.4]]) {
      local(x,y,rot,()=>{
        path("M-20 -26 H16 Q26 -26 26 -16 V17 Q26 26 17 26 H-17 Q-26 26 -26 17 V-20 Q-26 -26 -20 -26", "#fff9e7ad");
        path("M-17 4 V-16 H9",paper,5);
      });
    }
    for (let i=0;i<9;i++) circle(-61+(i*57)%120,38+(i*33)%113,i%2?4:6,lemon);
    path("M-98 -75 L-76 91",paper,7);
    path("M-134 -89 L134 -89",ink,10);
    path("M-127 -89 L127 -89",paper,3);
    citrus(-110,-79,63,.12,orange,sun);
    leaf(-81,-101,-.25,107);
    leaf(-76,-102,-1.05,55,shade,"#549c56");
  });
  circle(950,294,75,orange);ellipse(962,278,58,54,sun);
  leaf(967,226,-.32,104);leaf(963,228,-2.45,78);
  citrus(715,282,92,.1,pink,pink);
  citrus(986,319,54,.05,"#71ad48","#9fcf4e");
  const title=Array.from(menu.name), split=title.length>8;
  if(split) {
    const k=Math.ceil(title.length/2);
    text(title.slice(0,k).join(""),56,61,66,ink,900,"left",serif,578);
    text(title.slice(k).join(""),56,135,66,ink,900,"left",serif,578);
  } else text(menu.name,56,106,Math.min(94,586/title.length),ink,900,"left",serif,588);
  text("果 饮 菜 单",61,split?229:209,41,ink,720);
  box(62,split?185:164,336,4,orange);
  checkers(378,18,2);

  const n=menu.rows.length, start=440, end=H-133;
  const step=(end-start)/Math.max(n,5);
  const nameSize=Math.min(54,step*.465);
  const noteSize=Math.min(33,step*.316);
  menu.rows.forEach((item,i)=>{
    const y=start+(i+.5)*step;
    const value=String(Number(item.price));
    const hasNote=!!item.note;
    const r=Math.min(30,step*.3);
    const color=[orange,shade,"#d74637","#3e7d49"][i%4];
    circle(91,y,r,color);leaf(90,y-r+2,-.43,r*.92);
    text(String(i+1).padStart(2,"0"),91,y+1,r*.92,paper,700,"center","Arial",r*1.6);
    text(item.name,154,y-(hasNote?noteSize*.665:0),nameSize,ink,750,"left",sans,593);
    if(hasNote) text(item.note,155,y+nameSize*.56,noteSize,"#395c4e",480,"left",sans,594);
    text("¥"+value,1016,y,Math.min(63,step*.65),ink,700,"right","Georgia,serif",247);
    if(i<n-1) box(61,y+step/2,958,1.7,"#c9c8a9");
  });
  if(n<5) {
    const y=(end+start+n*step)/2;
    leaf(547,y,-2.8,125);
    leaf(540,y,-.29,127);
    citrus(541,y,42,.02,orange,sun);
  }
  box(0,H-108,1080,108,ink);
  text("单价  ·  人民币元 / 杯",60,H-55,32,paper,550);
  text("V"+revision,564,H-55,30,lemon,600,"center",sans,148);
  text(menu.date.replaceAll("-",".")+" 起",1017,H-55,34,paper,600,"right");
};

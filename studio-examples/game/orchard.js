/* Original canvas game. Local best score only. */
(() => {
  const $=id=>document.getElementById(id), canvas=$("play"), ctx=canvas.getContext("2d");
  const width=390,height=620;
  const bg=document.createElement("canvas");
  bg.width=780;bg.height=1240;
  const c=bg.getContext("2d"); c.scale(2,2);
  function oval(g,x,y,rx,ry,color,angle=0){
    g.beginPath();g.ellipse(x,y,rx,ry,angle,0,Math.PI*2);g.fillStyle=color;g.fill();
  }
  function line(g,x,y,a,b,color,size){
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=color;g.lineWidth=size;g.lineCap="round";g.stroke();
  }
  function fruit(g,x,y,r,unripe=false,tilt=0){
    g.save();g.translate(x,y);g.rotate(tilt);g.scale(r/20,r/20);
    oval(g,0,0,20,19,unripe?"#42834d":"#e5670d");
    oval(g,-1.6,-2.6,18.4,16.8,unripe?"#9ebe49":"#ff9b19");
    oval(g,-9,-9,5,2.3,unripe?"#d5ee81":"#ffda71",-.65);
    for(const [a,b] of [[9,8],[6,11],[12,5]])oval(g,a,b,1.05,1.05,unripe?"#659433":"#e47219");
    line(g,0,-16,-2,-23,"#4c612f",2.5);
    oval(g,6,-21,10,4,"#22754d",-.43);
    g.restore();
  }
  function crate(g,x,y) {
    g.save();g.translate(x,y);
    oval(g,0,24,54,8,"#10362544");
    g.fillStyle="#874929";g.beginPath();g.roundRect(-43,-5,86,31,6);g.fill();
    for(let j=0;j<3;j++) {
      g.fillStyle=j===0?"#ffd06c":"#e69840";
      g.beginPath();g.roundRect(-48+j*2,-9+11*j,96-4*j,9.7,3);g.fill();
      for(const edge of [-1,1])oval(g,edge*(40-2*j),-4+j*11,1.7,1.7,"#86522a");
    }
    oval(g,0,6,15,12,"#fff3b8");fruit(g,0,7,7);
    g.restore();
  }
  function art(){
    const sky=c.createLinearGradient(0,0,0,550);
    sky.addColorStop(0,"#7fd2ce");sky.addColorStop(.65,"#ffefab");sky.addColorStop(1,"#f6bd48");
    c.fillStyle=sky;c.fillRect(0,0,width,height);
    oval(c,241,247,112,112,"#fff6b0");
    for(const [x,y,r] of [[105,70,26],[335,168,20],[104,295,14]]){
      oval(c,x,y,r*2,r*.45,"#fff5ce");
      oval(c,x+8,y-5,r,r*.68,"#fff5ce");
    }
    oval(c,64,505,287,185,"#91bb74",.2);
    oval(c,355,525,294,191,"#5d9e63",-.12);
    for(let i=0;i<19;i++) {
      const x=i*29-76,y=381+Math.cos(i/5)*24;
      oval(c,x,y,19,15,"#377e4e");
      oval(c,x,y-4,17,12,"#69ad59");
      fruit(c,x+3,y-4,4);
    }
    oval(c,45,569,480,170,"#d9da68",.03);
    for(let i=0;i<12;i++)line(c,215,416,(-6+i)*140,610,"#f1e68b",8);
    for(const sign of [-1,1]) {
      c.save();if(sign===1){c.translate(width,0);c.scale(-1,1);}
      line(c,-22,477,12,349,"#824e2b",26);
      for(let i=0;i<34;i++) {
        const x=29+Math.cos(i*2)*23,y=323+Math.sin(i*1.4)*63;
        oval(c,x-25,y,32,27,i%3===0?"#26704b":"#418855");
      }
      for(const [x,y,r] of [[8,326,19],[28,368,23],[34,279,14]])fruit(c,x,y,r,false,-.4);
      for(let i=0;i<28;i++){
        const x=80*Math.cos(i*1.1)+23, y=36*Math.sin(i*1.2);
        oval(c,x,y,35,48,i%3?"#2b7e51":"#155b48",.68);
      }
      for(const [x,y,r] of [[18,99,28],[74,52,21],[111,18,13]])fruit(c,x,y,r,false,.4);
      c.restore();
    }
    for(let i=0;i<24;i++) {
      oval(c,i*18,612+8*Math.cos(i),25,38,i%3?"#1b5343":"#286e49",i*.2);
    }
  }
  art();
  let mode="idle",elapsed=0,basket=195,goal=195,score=0,streak=0,next=0,items=[],particles=[],last=0,target=12;
  const level=$("level"),levelWrap=$("level-wrap");
  const bestKeys={12:"ainav-orchard-best",25:"ainav-orchard-best-25"};
  const records={12:0,25:0};
  const keys=new Set();
  function updateHeads(){
    $("score").textContent=`得分 ${score} / ${target}`;
    $("time").textContent=Math.ceil(30-elapsed)+" 秒";
  }
  function showMenu(heading,text,label){
    $("heads").hidden=true;$("overlay").hidden=false;
    if(levelWrap)levelWrap.hidden=mode==="pause";
    if(level)level.disabled=mode==="pause";
    $("title").textContent=heading;$("description").textContent=text;$("start").textContent=label;
  }
  function begin(){
    if(mode==="play")return;
    if(mode!=="pause"){
      target=level?.value==="25"?25:12;
      score=streak=elapsed=next=0;basket=goal=195;items=[];particles=[];
    }
    $("overlay").hidden=true;$("heads").hidden=false;mode="play";keys.clear();
    updateHeads();
    last=performance.now();requestAnimationFrame(frame);
  }
  function pause(){
    if(mode!=="play")return;
    mode="pause";showMenu("歇口气",`得分 ${score} / ${target}\n还剩 ${Math.ceil(30-elapsed)} 秒`,"继续采摘");
  }
  function finish(){
    mode="done";
    const key=bestKeys[target],won=score>=target;
    let best=Math.max(records[target],score);
    try{
      best=Math.max(best,Number(localStorage.getItem(key))||0);
      localStorage.setItem(key,String(best));
    }catch{}
    records[target]=best;
    showMenu(won?"丰收啦！":"再接一篮",`本轮 ${score} / ${target} · 本档最高 ${best} 分\n${won?"挑战成功，已获得果园勋章":"还差 "+(target-score)+" 分过关"}`,"再玩一局");
  }
  function spawn(){
    const radius=15+Math.random()*7;
    items.push({x:26+Math.random()*338,y:-24,vy:115+Math.random()*46+elapsed*3.7,
      spin:Math.random()*2-1,r:radius,green:Math.random()<.24});
    next=elapsed+.86-.011*elapsed;
  }
  function hit(it){
    streak=it.green?0:streak+1;
    const delta=it.green?-Math.min(2,score):streak%4===0?3:1;
    score=Math.max(0,score+delta);
    particles.push({x:it.x,y:505,life:.7,text:delta>0?"+"+delta:String(delta)});
    for(let i=0;i<8;i++)particles.push({x:it.x,y:520,vx:Math.random()*160-80,vy:-Math.random()*150,life:.45});
  }
  function frame(now){
    if(mode!=="play")return;
    const dt=Math.min(.08,Math.max(0,(now-last)/1000));last=now;elapsed+=dt;
    if(elapsed>=30){finish();return;}
    if(elapsed>=next)spawn();
    if(keys.has("ArrowRight")||keys.has("ArrowLeft"))goal=basket+(keys.has("ArrowRight")?1:-1)*385*dt;
    goal=Math.max(45,Math.min(345,goal));basket+=(goal-basket)*Math.min(1,dt*23);
    ctx.drawImage(bg,0,0);ctx.save();ctx.scale(2,2);
    for(const it of items){
      const prev=it.y;
      it.vy+=144*dt;it.y+=it.vy*dt;
      if(prev+it.r<521 && it.y+it.r>=521){
        if(Math.abs(basket-it.x)<45+it.r*.35){hit(it);it.gone=true;continue;}
        if(!it.green)streak=0;
      }
      fruit(ctx,it.x,it.y,it.r,it.green,it.spin*elapsed);
    }
    items=items.filter(it=>it.y<655&&!it.gone);
    crate(ctx,basket,530);
    for(const p of particles){
      p.life-=dt;ctx.globalAlpha=Math.max(0,Math.min(1,p.life*3));
      if(p.text){
        p.y-=68*dt;ctx.font="bold 25px sans-serif";ctx.fillStyle=p.text.startsWith("+")?"#14392e":"#bf251d";ctx.fillText(p.text,p.x-12,p.y);
      }else{
        p.x+=p.vx*dt;p.vy+=385*dt;p.y+=p.vy*dt;oval(ctx,p.x,p.y,3,3,"#fffb9a");
      }
    }
    ctx.restore();particles=particles.filter(p=>p.life>0);
    updateHeads();
    requestAnimationFrame(frame);
  }
  function move(e){
    const box=canvas.getBoundingClientRect();
    goal=(e.clientX-box.left)*width/box.width;
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);move(e);};
  canvas.onpointermove=move;
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape")pause();
    if(["ArrowRight","ArrowLeft"].includes(e.key)&&mode==="play"){keys.add(e.key);e.preventDefault();}
  });
  document.addEventListener("keyup",e=>keys.delete(e.key));
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
  window.addEventListener("blur",pause);
  $("start").onclick=begin;$("pause").onclick=pause;
  ctx.drawImage(bg,0,0);ctx.scale(2,2);fruit(ctx,176,511,20);fruit(ctx,212,513,18);crate(ctx,195,530);
  ctx.setTransform(1,0,0,1,0,0);
})();

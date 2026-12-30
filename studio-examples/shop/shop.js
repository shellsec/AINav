'use strict';
(() => {
  const host=document.getElementById('app');
  const {init,view,act,key}=FruitShop;
  let data,screen='shop',local=true,asking=false;
  try{data=JSON.parse(localStorage.getItem(key));}catch{local=false;}
  const state=init(data);
  if(state.ticket&&!state.ticket.used) screen='ticket';
  function render() {
    const m=view(state,screen), browse=screen==='shop', confirm=screen==='confirm', ticket=screen==='ticket';
    const header=browse?
      '<div class="brand"><span class="mark"></span>巷口果铺</div>'+
      (m.hasTicket?'<button data-act="ticket" class="history">'+(m.pending?'待取货 '+m.no:'取货记录')+' ›</button>':'<span class="store">南门店 · 到店自提</span>'):
      '<button class="back" data-act="back">‹ 返回果铺</button><b>'+(confirm?'我的购物袋':'取货凭证')+'</b>';
    const promo='<div class="hero"><div class="kicker">今日鲜果</div><h1>橘子正甜！</h1><span>下单取号，到店取货</span><img src="miniprogram/art/hero.png" alt=""></div>';
    const receipt='<div class="receipt"><div>'+(m.used?'本单已核销':'到店出示取货号')+'</div><strong>'+m.no+'</strong><div>巷口果铺 · 南门店</div></div>';
    const info=browse?'挑点新鲜的':confirm?'核对商品':'本单明细';
    const side=confirm?'<button data-act="clear" class="link">清空</button>':(browse?'每日 09:00–20:00':m.count+' 件');
    const rows=(browse?m.goods:m.selected).map(x=>{
      const minus=x.num?'<button aria-label="减少'+x.name+'" data-act="remove" data-i="'+x.i+'">−</button><span>'+x.num+'</span>':'';
      const plus='<button aria-label="加购'+x.name+'" class="plus" data-act="add" data-i="'+x.i+'" '+(x.num===99?'disabled':'')+'>+</button>';
      return '<div class="row"><img src="miniprogram/art/'+x.id+'.png" alt=""><div class="spec"><b>'+x.name+'</b><div class="sub">'+x.detail+'　'+x.unit+'</div><div class="price">¥'+x.price+'</div></div>'+
      (ticket?'<div class="check">× '+x.num+'<b>¥'+x.subtotal+'</b></div>':'<div class="qty">'+minus+plus+'</div>')+'</div>';
    }).join('');
    const cta=m.pending&&ticket?(asking?'done':'redeem'):'next';
    const label=browse&&m.pending?'待取货 '+m.no:m.count?'共 '+m.count+' 件':'购物袋';
    host.innerHTML='<header>'+header+'</header><main>'+(browse?promo:ticket?receipt:'<div class="location">南门店自提　09:00–20:00</div>')+
      '<div class="section"><b>'+info+'</b><span>'+side+'</span></div>'+rows+
      '<div class="notice">'+(local?'仅本机演示':'当前窗口演示')+' · 无需支付，不会发到门店</div></main>'+
      '<footer><div class="pay"><div aria-live="polite">'+(asking?'<button class="cancel" data-act="cancel">取消核销</button>':'<span>'+label+'</span>'+(m.count?'<strong>¥'+m.total+'</strong>':''))+'</div><button data-act="'+cta+'" '+(!m.count&&!m.pending?'disabled':'')+'>'+(asking?'确认取走 '+m.no:m.action)+'</button></div></footer>';
  }
  host.onclick=e=>{
    const button=e.target.closest('button[data-act]');
    if(!button||button.disabled)return;
    const action=button.dataset.act;
    asking=action==='redeem';
    const oldScreen=screen, oldScroll=host.querySelector('main').scrollTop;
    screen=act(state,screen,action,Number(button.dataset.i));
    try{localStorage.setItem(key,JSON.stringify(state));}catch{local=false;}
    render();
    if(oldScreen===screen) {
      host.querySelector('main').scrollTop=oldScroll;
      if(button.dataset.i)host.querySelector('[data-i="'+button.dataset.i+'"][data-act="'+action+'"]')?.focus({preventScroll:true});
    }
  };
  render();
})();

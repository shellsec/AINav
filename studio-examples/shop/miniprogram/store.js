// 金额统一用分。浏览器和微信预览共用这份状态与计价逻辑。
const FruitShop = (() => {
  const key = 'lane-fruit-demo-1';
  const items = [
    {id:'orange',name:'带叶小蜜橘',unit:'500 g / 袋',detail:'薄皮多汁',cents:1290},
    {id:'pear',name:'青皮香梨',unit:'2 枚 / 盒',detail:'清甜爽脆',cents:990},
    {id:'peach',name:'软心蜜桃',unit:'2 枚 / 盒',detail:'香甜软糯',cents:1680}
  ];
  const money = x => (x/100).toFixed(2);
  const clean = cart => items.map((_,i)=>Array.isArray(cart)&&Number.isInteger(cart[i]) ? Math.min(99,Math.max(0,cart[i])):0);
  function init(raw) {
    const state={cart:clean(raw&&raw.cart),ticket:null,seq:0};
    if (raw && Number.isSafeInteger(raw.seq)&&raw.seq>0&&raw.seq<999999999) {
      state.seq=raw.seq;
      if(raw.ticket&&clean(raw.ticket.cart).some(Boolean)) state.ticket={cart:clean(raw.ticket.cart),used:raw.ticket.used===true};
    }
    return state;
  }
  function basket(cart) {
    let sum=0,count=0;
    const goods=items.map((item,i)=>{
      const num=cart[i],subtotal=item.cents*num;
      count+=num;
      sum+=subtotal;
      return {...item,i,num,price:money(item.cents),subtotal:money(subtotal)};
    });
    return {goods,selected:goods.filter(item=>item.num),total:money(sum),count};
  }
  function view(state,screen) {
    const order=state.ticket;
    const pending=!!order&&!order.used;
    const picking=screen==='ticket'&&order;
    const list=basket(picking?order.cart:state.cart);
    return {...list,screen,pending,hasTicket:!!order,used:!!order&&order.used,
      no:'A'+('00'+state.seq).slice(-Math.max(3,String(state.seq).length)),
      action:screen==='confirm'?'确认取号':screen==='ticket'?(pending?'演示核销':'继续选购'):(list.count?'查看购物袋':pending?'查看取货号':'请先选购')};
  }
  function act(state,screen,action,i) {
    if(action==='back')return 'shop';
    if(action==='ticket'&&state.ticket)return 'ticket';
    const pending=state.ticket&&!state.ticket.used;
    if(pending&&action==='add')return 'ticket';
    if(action==='done'&&screen==='ticket'&&pending){state.ticket.used=true;return 'ticket';}
    if(action==='clear'&&screen==='confirm'){state.cart=clean();return 'shop';}
    if((action==='add'||action==='remove')&&screen!=='ticket'&&Number.isInteger(i)&&items[i]) {
      state.cart[i]=Math.min(99,Math.max(0,state.cart[i]+(action==='add'?1:-1)));
      if(!state.cart.some(Boolean)) return 'shop';
    }
    if(action==='next'){
      if(screen==='ticket')return pending?'ticket':'shop';
      if(pending)return 'ticket';
      if(!state.cart.some(Boolean))return 'shop';
      if(screen==='shop')return 'confirm';
      if(screen==='confirm'){
        state.seq++;
        state.ticket={cart:state.cart.slice(),used:false};
        state.cart=clean();
        return 'ticket';
      }
    }
    return screen;
  }
  return {init,view,act,key};
})();
if(typeof module!=='undefined')module.exports=FruitShop;

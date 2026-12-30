const {init,view,act,key}=require('../../store.js');
Page({
  data:{screen:'shop',local:true},
  onLoad() {
    let initial;
    try { initial=wx.getStorageSync(key); } catch { this.setData({local:false}); }
    this.state=init(initial);
    const start=this.state.ticket&&!this.state.ticket.used?'ticket':'shop';
    this.setData(view(this.state,start));
  },
  tap(event) {
    const {action,i}=event.currentTarget.dataset;
    if(action==='next'&&this.data.screen==='ticket'&&this.data.pending){
      wx.showModal({title:'确认模拟核销',content:'将 '+this.data.no+' 标记为已取货。',confirmText:'确认核销',
        success: result=>{if(result.confirm)this.update('done');}});
      return;
    }
    this.update(action,Number(i));
  },
  update(action,i) {
    const next=act(this.state,this.data.screen,action,i);
    try { wx.setStorageSync(key,this.state); } catch { this.setData({local:false}); }
    this.setData(view(this.state,next));
  }
});

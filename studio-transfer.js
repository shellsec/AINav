// Allow one deliberate same-tab handoff. No query strings or background requests.
(() => {
  const local=location.origin==="http://127.0.0.1:8791";
  const key="ainav-studio-transfer";
  function bind(anchor, destination, get) {
    if(!local)return;
    anchor.onclick=e=>{
      if(e.metaKey||e.shiftKey||e.ctrlKey||e.altKey)return;
      const data=get();
      try {
        sessionStorage.removeItem(key);
        if(data && data.brief.trim().length>=3 && data.brief.length<=600)
          sessionStorage.setItem(key,JSON.stringify({...data,destination,expires:Date.now()+45000}));
      } catch { /* plain links still work when storage is blocked */ }
    };
  }
  function receive(destination) {
    if(!local)return;
    try {
      const raw=sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      if(!raw)return;
      const data=JSON.parse(raw);
      if(data.destination===destination && data.expires>Date.now() && typeof data.brief==="string" && data.brief.length<=600)return data;
    } catch {}
  }
  window.studioTransfer={bind,receive,local};
})();

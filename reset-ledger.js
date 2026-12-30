// Editorial ledger. Absolute times include an offset. A date alone has day
// precision: it must never become an observed time or a personal deadline.
const resetLedger = (() => {
  const checked = "2026-12-30T08:49:00+08:00";
  const activity = {
    codex: [
      {kind:"preview", day:"2026-12-29", start:"2026-12-29T16:00:00+08:00", end:"2026-12-30T16:00:00+08:00",
        author:"Tibo", url:"https://x.com/thsottiaux/status/2137714741552595054",
        corroboration:"https://aimodeldb.com/news/2026-12-openai-codex-dec-29-quota-reset",
        note:"回复只说次日。按发帖时的美国太平洋日期换算，可能落在这个范围内。没有公布具体时刻或套餐。"},
      {kind:"report", day:"2026-12-29", author:"Tibo", url:"https://x.com/thsottiaux/status/2137685978311720999",
        corroboration:"https://codex-reset.com.cn/announcements/aa87d6af-a3f1-4fa5-8497-0f5eb7bf6932",
        note:"团队给出发放计划，随后有用户反馈当日上午额度已恢复。未核实全部套餐到账。"},
      {kind:"reset", day:"2026-12-28", author:"Tibo", url:"https://x.com/thsottiaux/status/2137338978378641753",
        corroboration:"https://retroaitracker.com/codex-resets/2026-12-28-reset-completed",
        note:"团队表示已触发重置，账户显示可能有延迟。"}
    ],
    antigravity:[
      {kind:"reset",day:"2026-12-29",author:"Varun",url:"https://x.com/_mohansolo/status/2137657618319728735",
        corroboration:"https://resetnow.ai/en/events/2026-12-29-antigravity-year-end-reset/",
        note:"团队公告涉及 Antigravity 内的 Gemini 用量。账户原有的周刷新时间保持不变。"}
    ],
    claude:[
      {kind:"credit",day:"2026-12-22",author:"Claude 帮助中心",url:"https://support.claude.com/en/articles/19096155-holiday-2026-usage-promotion",
        note:"部分符合条件的订阅用户可手动使用一次，已于北京时间 12 月 25 日 15:59 截止。节日双倍用量另计。"},
      {kind:"credit",day:"2026-11-09",author:"Claude 帮助中心",url:"https://support.claude.com/en/articles/17506494-claude-fable-5-2-launch-offers",
        note:"Fable 5.2 发布活动。部分符合条件的订阅或席位获得 1 至 3 次 Fable 专用重置机会。具体有效期取决于套餐。"},
      {kind:"reset",day:"2026-09-05",author:"Lydia Hallie",url:"https://x.com/lydiahallie/status/2095967323412930677",
        note:"这次仅涉及 Claude Max 套餐的周限额。按发帖北京时间记录。"},
      {kind:"reset",day:"2026-04-23",author:"Anthropic",url:"https://www.anthropic.com/research/april-23-postmortem",
        note:"官方在质量问题复盘中宣布重置所有订阅者的用量。沿用公告日期，未给具体时刻。"}
    ],
    "grok-bot":[
      {kind:"reset",day:"2026-11-10",author:"@bot",url:"https://x.com/bot/status/2119871982946971659",
        corroboration:"https://www.grokati.com/articles/2026-11-09-grok-bot-weekly-limits-reset",
        note:"Grok Bot 宣布全体用户的周限额已重置。日期按发帖北京时间记录。"}
    ],
    minimax:[
      {kind:"pending",day:"2026-12-29",author:"Ronny",url:"https://x.com/ronny_minimax/status/2137814031243358580",
        corroboration:"https://resetbell.dev/en/minimax",note:"团队提到订阅额度重置开始发放，完成范围仍待核对。"},
      {kind:"credit",day:"2026-12-24",author:"Ronny",url:"https://x.com/ronny_minimax/status/2135927331709759927",
        corroboration:"https://www.landian.news/archives/156548.html",note:"另发一次可留存的重置机会，有效时间以账户显示为准。"},
      {kind:"reset",day:"2026-12-24",author:"Ronny",url:"https://x.com/ronny_minimax/status/2135779185893462176",
        corroboration:"https://resetnow.ai/events/2026-12-24-minimax-holiday-usage-reset/",
        note:"面向订阅用户的节日额度恢复。常规窗口从个人首次使用起算。"}
    ]
  };
  function bj(time) { return new Date(time+8*3600000).toISOString().slice(0,16).replace("T"," ").replaceAll("-","/"); }
  function windowText(e) {
    return bj(Date.parse(e.start)).slice(5)+" – "+bj(Date.parse(e.end)).slice(5);
  }
  function summary(id, now=Date.now(), en=false, records=activity[id] || []) {
    const last=records.filter(e=>e.kind==="reset"||e.kind==="report").sort((a,b)=>b.day.localeCompare(a.day))[0];
    const next=records.filter(e=>e.kind==="preview" && Date.parse(e.end)>now)
      .sort((a,b)=>Date.parse(a.start)-Date.parse(b.start))[0];
    const stale=now-Date.parse(checked)>86400000;
    const date=last?.day.replaceAll("-","/");
    const past=last ? date.slice(date.slice(0,4)===bj(now).slice(0,4)?5:0)+(last.kind==="report" ?
      (en?" · user reports":" · 用户反馈"):(en?" · team notice":" · 团队公告")):(en?"No record":"暂无记录");
    const upcoming=next ? windowText(next) : (en?"None on file":"暂无有效预告");
    return {past,upcoming,stale,last,next};
  }
  return {activity,checked,bj,summary,windowText};
})();
if (typeof module!=="undefined") module.exports=resetLedger;

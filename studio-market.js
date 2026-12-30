// 2026-12-30 核对的公开样本。保留原币种和交付范围，挂牌与预算均不能视为成交价。
const studioMarket = {
  subtitles: {
    buyer: "企业培训负责人需要带时间码的字幕和逐字稿，方便同事搜到原话、跳回录像。",
    pitch: "从本地培训机构的录播课入手，用获授权的 2 分钟片段试做双人字幕，确认术语后按课时接单。",
    samples: [
      {tag:"商家挂牌", label:"北京 17 速记 · ¥150/小时", scope:"普通录音整理。字幕整理另列 ¥200/小时，方言或加急另议。", url:"https://17suji.cn/m/list.php?tid=2"},
      {tag:"商家挂牌", label:"AI Admin · ¥29 起/份", scope:"会议纪要分段、提炼重点，按时长另报。转写或提取字幕另列 ¥19 起。", url:"https://www.aiadmin.com/index.php?ac=home_index"},
      {tag:"商家挂牌", label:"Upwork · US$35/场", scope:"30 分钟内的会议录音或笔记整理成纪要和决议，含 1 次修改。", url:"https://www.upwork.com/services/product/admin-customer-support-i-will-create-professional-meeting-minutes-and-action-item-trackers-2108659121043885468"}
    ]
  },
  copy: {
    buyer: "新品密集的小店需要把同一份参数写成商品详情和不同场景的标题。",
    pitch: "找同城市集里准备开网店的摊主，为一款商品试写 3 个标题，选定语气后按系列报价。",
    samples: [
      {tag:"商家挂牌", label:"猪八戒 · ¥9.9/篇", scope:"100 字内商品短文案，AI 辅助、人工整理，24 小时交付，含 1 次修改。", url:"https://www.zbj.com/fw/2395780.html"},
      {tag:"雇主预算", label:"猪八戒 · ¥50/项", scope:"宠物用品小红书文案比稿，未注明字数和篇数，预算为整项金额。", url:"https://m.zbj.com/xq/mC9rfsK8Z1gx51qM.html"}
    ]
  },
  photo: {
    buyer: "家居和食品店主只有白底实拍，想让买家看到商品摆进家里的样子。",
    pitch: "找只有白底图的上新店铺，用店主授权的照片试做一张带水印的场景图，确认光线和颜色再做全套。",
    samples: [
      {tag:"商家挂牌", label:"猪八戒 · ¥50/张", scope:"客供图片和文案，主图改 1 次。同店 1 张主图加 5 屏详情挂牌 ¥299。", url:"https://www.zbj.com/fw/2427253.html"},
      {tag:"雇主预算", label:"猪八戒 · ¥10/项", scope:"两款食品各交场景图和主图，文案可留空。低预算个例，未披露成交价。", url:"https://m.zbj.com/xq/Sz1JVrbcBCXVksju.html"}
    ]
  },
  voice: {
    buyer: "小型展馆和研学基地需要按展品拆分的讲解音频，换展时可以只补录一段。",
    pitch: "联系当地展陈公司，用授权音色做 20 秒快慢两版试听，确认专名读音和使用范围后按展品报价。",
    samples: [
      {tag:"商家挂牌", label:"猪八戒 · ¥9.9/单", scope:"AI 女声短句，交 MP3 或 WAV，含 1 次改稿。20 字限额只适用于免费试听。", url:"https://www.zbj.com/fw/2423492.html"},
      {tag:"商家挂牌", label:"猪八戒 · ¥45/分钟", scope:"单角色配音含视频字幕。无字幕按正文另报 ¥10/百字，音色授权需单独确认。", url:"https://www.zbj.com/fw/2342885.html"},
      {tag:"雇主预算", label:"猪八戒 · ¥1,000–5,000/项目", scope:"游戏 AI 配音、时间轴对齐和后期，含 1 轮修改。总时长未公开。", url:"https://m.zbj.com/xq/B7mrMHwtwofWCTIg.html"}
    ]
  },
  film: {
    buyer: "咖啡店和烘焙店推季节新品，需要一条能发到短视频平台的竖屏预告。",
    pitch: "看同城门店的上新日历，先列出六个镜头，再用授权素材试做 5 秒开场，按月承接新品预告。",
    samples: [
      {tag:"商家挂牌", label:"猪八戒 · ¥39/条", scope:"客供素材剪辑 15–60 秒，含字幕、配乐和 2 次修改。未包含 AI 生成镜头。", url:"https://www.zbj.com/fw/2418510.html"},
      {tag:"雇主预算", label:"猪八戒 · ¥300–500/款", scope:"羊绒衫照片生成 20 秒内商品视频，要求保留绒感和水钻反光。", url:"https://m.zbj.com/xq/oi1Gi0vcQUJcyDVn.html"},
      {tag:"商家挂牌", label:"Upwork · US$70/条", scope:"30 秒 AI 动画广告，6 天交付，含 1 次修改。15 秒基础档 US$35。", url:"https://www.upwork.com/services/product/video-audio-ai-animated-product-ads-2108587848893023378"}
    ]
  },
  solo: {
    buyer: "独立品牌赶新品首发，需要店铺图片、卖点文案和竖屏视频用同一套视觉。",
    pitch: "找每月上新的小品牌，用授权实拍做一张主图和 5 秒动图预览，确认风格后按每款商品打包报价。",
    samples: [
      {tag:"商家挂牌", label:"猪八戒 · ¥399/套", scope:"客供实拍，3 张主图、2 张场景图和 15 秒视频，含 1 次修改。未列配音。", url:"https://www.zbj.com/fw/2416270.html"},
      {tag:"商家挂牌", label:"猪八戒 · ¥99/条", scope:"图文成片含脚本整理、配音和字幕，时长另议，未列独立商品图交付。", url:"https://www.zbj.com/fw/2418313.html"}
    ]
  },
  interview: {
    buyer: "播客主理人和行业媒体想把一次采访拆成节目字幕、图文稿和社交平台预告。",
    pitch: "找更新稳定却很少发预告的播客，用获授权的一期选 3 个时间点，试剪一条后按期续约。",
    samples: [
      {tag:"雇主预算", label:"猪八戒 · 约 ¥1,000/组", scope:"约 12 分钟访谈长片加 6 条各 2 分钟内的切片，按需求正文预算，定价待议。", url:"https://m.zbj.com/xq/fVmPZWH6cQOrFnJu.html"},
      {tag:"商家挂牌", label:"Upwork · US$50/组", scope:"30 分钟以内素材剪出 5 条带字幕的竖屏视频，每条 30–60 秒，2 天交付。", url:"https://www.upwork.com/services/product/development-it-i-will-turn-your-podcast-into-30-viral-ai-shorts-for-tiktok-reels-2079425097504037060"}
    ]
  }
};
if (typeof module !== "undefined") module.exports = studioMarket;

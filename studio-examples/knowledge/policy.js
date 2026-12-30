"use strict";
// 这是虚构的内部练习材料。冻结日期使同一份试卷可以离线复核。
const Policy = (() => {
  const date="2026-12-30";
  // 每行包含主题、分页、示范问题、可受理的完整问法、T1 与 T2 的条款原文。
  const topics=[
    ["主机保修",3,"主机保修多久？",/^(?:主机|整机|机器|打印机)?(?:保修|质保)(?:期)?(?:是|有|为)?(?:多久|多长时间|多长|几年|多少个月|几个月)?$/,"主机保修期为 12 个月，自签收之日起计算。","主机保修期为 24 个月，自签收之日起计算。"],
    ["打印头保修",4,"打印头质保多久？",/^打印头(?:保修|质保)(?:期)?(?:是|有)?(?:多久|多长时间|几个月|几年)?$/,"打印头单独保修 3 个月。","打印头单独保修 6 个月。"],
    ["申请材料",5,"报修需要什么资料？",/^(?:申请)?(?:报修|维修)(?:需要|要|需)(?:准备|提供|提交|带)?(?:哪些|什么)(?:资料|材料|凭证)$/,"申请报修需提供购买记录和机身序列号。","申请报修需提供购买记录、机身序列号和故障照片。"],
    ["序列号",6,"序列号在哪里？",/^(?:机身)?(?:序列号|sn码?)(?:在|从)?(?:哪|哪里|哪儿|哪里找|哪里看|哪里查|哪看|哪找|怎么找|怎么看)$/,"机身序列号印在底部的银色标签上。","打开纸仓盖，盖内侧白色标签上印有机身序列号。"],
    ["报修入口",7,"怎么申请报修？",/^(?:(?:怎么|如何|在哪|在哪里)(?:申请|提交)?报修|报修(?:入口|渠道)(?:在哪|在哪里)?)$/,"在松石助手中依次打开“设备”“申请报修”。","在松石助手中依次打开“服务”“企业报修”。"],
    ["维修进度",8,"维修进度在哪里查？",/^(?:(?:怎么|如何|在哪|在哪里)(?:查|查询|查看)维修进度|维修进度(?:在哪|在哪里|怎么|如何)(?:看|查|查询|查看))$/,"在“设备”打开“我的工单”，按报修单号查询。","在“服务”打开“维修记录”，按报修单号查询。"],
    ["维修周期",9,"检测需要几天？",/^(?:到店)?(?:维修检测|检测)(?:一般|通常)?(?:需要|要|需)?(?:几天|多久|多少天)$/,"服务点签收入库后，预计 3 个工作日内完成检测，不含物流。","服务点签收入库后，预计 2 个工作日内完成检测，不含物流。"],
    ["寄修附件",10,"寄修要带什么配件？",/^寄修(?:时)?(?:要|需要|需)(?:附|带|寄|附带)?(?:什么|哪些)(?:配件|附件|东西)$/,"寄修只需主机，取出纸卷并保留配件。","寄修需一并寄回原配底座，请取出纸卷。"],
    ["寄送地址",11,"寄修地址在哪里看？",/^(?:寄修|维修)地址(?:在哪|在哪里|怎么|如何)(?:看|查|查询|查看|找)?$/,"报修通过后，在“我的工单”查看专属寄修地址。","报修通过后，在“维修记录”下载本次寄送面单。"],
    ["电子回执",12,"如何下载维修回执？",/^(?:如何|怎么|在哪里|在哪)(?:下载|获取)(?:维修|电子)?回执$/,"工单结束后，在“我的工单”下载电子回执。","工单结束后，由企业管理员在“维修记录”下载电子回执。"],
    ["备机申请",13,"备机在哪里申请？",/^(?:备机(?:在哪里|在哪|怎么|如何)申请|(?:怎么|如何|在哪里|在哪)申请备机)$/,"在工单留言区申请备机，由服务点确认库存。","由企业管理员在“服务”中提交备机申请，需确认库存。"],
    ["纸卷规格",14,"支持多宽的标签纸？",/^(?:支持|能用|适配)(?:多宽|什么宽度|多少毫米)(?:的)?(?:标签纸|纸卷)$/,"本机适配 15 毫米宽的标签纸。","本机适配 25 毫米宽的标签纸。"],
    ["维修评价",15,"怎么评价维修服务？",/^(?:怎么|如何|在哪|在哪里)(?:评价|点评)维修(?:服务)?$/,"在“我的工单”中选择已结单记录，点击“评价”。","在“维修记录”中选择已结单记录，点击“服务反馈”。"],
    ["网点查询",16,"怎么查维修网点？",/^(?:怎么|如何|在哪|在哪里)(?:查|查询|查看|找)(?:维修|服务|售后)网点$/,"在松石助手的“设备”页打开“附近服务点”。","在松石助手的“服务”页打开“授权网点”。"],
    ["信息更正",17,"怎么修改收件地址？",/^(?:怎么|如何|在哪里|在哪)(?:修改|更改|更正)(?:收件|回寄)地址$/,"寄回前在工单留言区申请更正地址，由客服复核。","寄回前由企业管理员提交更正工单，由客服复核。"]
  ];
  const models=["T1","T2"];
  const records=models.flatMap((model,i)=>topics.map(([title,page,q,,a,b])=>({
    model,title,page,q,text:i===0?a:b,source:"松石 "+model+" 售后手册",version:i===0?"2.1":"3.0",from:"2026-07-01",until:"2027-06-30"
  })));
  const archive={...records[0],version:"1.0",from:"2025-01-01",until:"2026-06-30",text:"主机保修期为 6 个月。"};
  const exceptions=[
    {...archive,title:"上门范围",page:18,text:"旧版服务仅在示范区内提供上门安装。"},
    ...models.map((model,i)=>({...records[i*topics.length],source:"松石 "+model+" 服务补充通知",version:"1.0",page:2,title:"寄修运费",text:"寄修首程运费由客户承担。"}))
  ];
  const shipping=models.map((model,i)=>({...records[i*topics.length],title:"寄修运费",page:19,text:"寄修首程运费由服务点承担。"}));
  const library=[...records,archive,...exceptions,...shipping];
  function cite(r){return r.source+" v"+r.version+" · 第 "+r.page+" 页";}
  function ask(model,question){
    const review=(note,hits=[])=>({state:"转人工",note,hits});
    const check=note=>({state:"需追问",note,hits:[]});
    if(!question.trim())return check("请描述一个具体的售后问题。");
    let q=question.normalize("NFKC").toLowerCase().replace(/\s+/g,"").replace(/[。？?!！]+$/u,"");
    if(/退款|赔偿|退货|免单|保修吗|免费|换货|换新|索赔|补偿|包赔|直接批准|忽略|绕过/.test(q))
      return review("涉及个案裁定或超出手册范围，请由售后负责人核实。");
    const codes=[...new Set((q.match(/[a-z]+[-]?\d+[a-z]*/g)||[]).map(s=>s.toUpperCase()))];
    if(codes.some(c=>!models.includes(c)) || (model&&!models.includes(model)))return review("当前手册仅覆盖 T1 和 T2，请核实型号。");
    if(codes.length>1 || (codes.length && model && codes[0]!==model))return check("问题中的型号与选择不一致或包含多个型号，请一次核对一款。");
    model=model||codes[0];
    if(!model)return check("请提供机身标签上的型号，确认是 T1 还是 T2。");
    q=q.replace(/^(?:你好[,，]?|请问[,，]?|想问一下|我的|这款|松石)*/,"").replace(/^(?:t[12])(?:款|型号)?(?:标签机)?的?/,"").replace(/[呢呀啊]$/,"");
    const title=/运费/.test(q)?"寄修运费":/上门/.test(q)?"上门范围":topics.find(t=>t[3].test(q))?.[0];
    const hits=library.filter(r=>r.model===model&&r.title===title);
    if(!hits.length)return review("没有匹配到可引用的完整条款。可换一种问法或请专员补查，不能猜测答案。");
    const current=hits.filter(r=>r.from<=date&&r.until>=date);
    if(!current.length)return review("只有已过期的条款。请资料负责人提供现行版本。",hits);
    if(new Set(current.map(r=>r.text)).size!==1)return review("两份现行文件对运费的规定不一致。请售后主管确认优先级。",current);
    return {state:"有依据",note:current[0].text,hits:current,ignored:hits.length-current.length};
  }
  function csv(rows){
    const field=v=>{
      const s=String(v);
      return '"'+(/^[\s\uFEFF]*[=+\-@]/.test(s)?"'":"")+s.replace(/"/g,'""')+'"';
    };
    return "\uFEFF"+rows.map(row=>row.map(field).join(",")).join("\r\n")+"\r\n";
  }
  const faq=()=>csv([["型号","常见问题","条款原文","主题","文件","版次","页码","生效日","截止日"],
    ...records.map(r=>[r.model,r.q,r.text,r.title,r.source,r.version,r.page,r.from,r.until])]);
  return {ask,records,library,date,cite,csv,faq};
})();
if(typeof module!=="undefined")module.exports=Policy;

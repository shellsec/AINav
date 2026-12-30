(() => {
  "use strict";
  const {catalog,boards,compare}=globalThis.PriceExperiment;
  const {rows,expectedTotal,actualTotal}=compare(catalog,boards.before);
  const valid=rows.length===2&&rows[0].sku==="GY-01"&&rows[0].expected===1600&&rows[0].actual===1800
    &&rows[1].sku==="GY-02"&&rows[1].expected===1800&&rows[1].actual===1600
    &&catalog.length===8&&catalog[0].name==="金橘浪花"&&catalog[1].name==="山野青提"
    &&expectedTotal===15100&&actualTotal===15100&&compare(catalog,boards.after).status==="match";
  if(!valid)throw Error("原始数据变化，须先更新三页图文和脚本。");
  const el=(tag,style,content)=>{
    const node=document.createElement(tag);
    node.className=style;
    if(content!=null)node.textContent=content;
    return node;
  };
  function money(price){
    const value=el("span","money");
    value.append(el("i","","¥"),String(price/100));
    return value;
  }
  for(const [title,letter,items,total] of [["店长定价","A",catalog,expectedTotal],["手机菜单","B",boards.before,actualTotal]]){
    const receipt=el("div","receipt"),head=el("div","rec-head");
    head.append(el("span","badge",letter),title);
    receipt.append(head);
    for(const {name,sku,cents} of items){
      const row=el("div","row");
      row.append(el("span","sku",sku),el("span","drink",name),money(cents));
      receipt.append(row);
    }
    const sum=el("div","sum","合计");
    sum.append(money(total));receipt.append(sum);document.querySelector("#receipts").append(receipt);
  }
  function amount(text,num,style=""){
    const part=el("div","amount "+style);
    part.append(el("b","",text),money(num));
    return part;
  }
  for(const {sku,name,expected,actual} of rows){
    const div=el("div","item"),label=el("div","name",name),line=el("div","price-line");
    label.append(el("span","sku",sku));
    line.append(amount("手机错价",actual,"wrong"),el("span","arrow","→"),amount("改回定价",expected),
      el("span","pill"+(actual<expected?" less":""),actual>expected?"高了 2 元":"低了 2 元"));
    div.append(label,line);
    document.querySelector("#corrections").append(div);
  }
})();

(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const tabs = [...document.querySelectorAll("[data-panel]")];
  const pages = [...document.querySelectorAll("[data-shot]")];
  const checks = [...document.querySelectorAll('#rights input')];
  const sheets = [
    ["../radio-media/01.jpg", $("art").alt],
    ["../radio-media/02.jpg", "刻度指针、旋钮和网罩小孔的两张特写"],
    ["../radio-media/03.jpg", "收音机橙色背面，接口仅为造型"],
    ["../media-kit/cover.png", "虚构账号桌边观察室的合作提案首张示意图"]
  ];
  const dialogue = document.querySelector("dialog");
  const text = $("text").textContent;
  $("text").replaceChildren(...text.split("\n\n").map((part,i)=>{
    const block = document.createElement(i===0 ? "strong" : "p");
    block.textContent = part;
    return block;
  }));
  let page = 0;
  let panel = "proof";

  function show(index) {
    page = index;
    const [src, alt] = sheets[index];
    $("art").src = src;
    $("art").alt = alt;
    pages.forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
    $("photos").hidden = index === 3;
    $("zoom").setAttribute("aria-label","放大图片，" + alt);
  }

  function select(which) {
    panel = which;
    tabs.forEach(b => {
      const active = b.dataset.panel === which;
      b.setAttribute("aria-pressed", String(active));
      $(b.dataset.panel).hidden = !active;
    });
    if (which === "pitch") show(3);
    else if (which === "edits") show(1);
    else if (page === 3) show(0);
    $(which).querySelector(".scroll").scrollTop = 0;
    $("package").href = which === "pitch" ? "../media-kit/sample.zip" : "../radio-media/sample.zip";
    $("package").textContent = which === "pitch" ? "提案包 ↓" : "样稿包 ↓";
    $("hint").textContent = which === "pitch" ? "虚构账号 · 模拟数据" : "模拟合作 · 已校稿，未签样";
  }
  tabs.forEach(b => b.onclick = () => select(b.dataset.panel));
  pages.forEach((b,i) => b.onclick = () => show(i));

  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      if(panel === "proof") $("hint").textContent = "已复制全文，含模拟稿说明";
    } catch {
      if(panel !== "proof") return;
      const range = document.createRange();
      range.selectNodeContents($("text"));
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      $("hint").textContent = "已选中全文，请手动复制";
    }
  };

  function status() {
    const n = checks.filter(box => box.checked).length;
    $("count").textContent = "核对进度 " + n + " / " + checks.length;
    $("notice").textContent = n === checks.length
      ? "演练完成。真实合作需另存书面签样与授权。"
      : "按真实合作流程演练，勾选不产生授权。切换案例或刷新后清空。";
  }
  checks.forEach(box => box.onchange = status);
  $("clear").onclick = () => { checks.forEach(box => box.checked=false); status(); };

  function resize(native, target = "center") {
    const viewport = $("window");
    const image = $("large");
    viewport.classList.toggle("native", native);
    $("size").textContent = native ? "适应窗口" : "实际尺寸";
    const [x,y] = target === "dial" ? [.32,.365] : target === "grille" ? [.81,.77] : [.5,.5];
    viewport.scrollLeft = image.offsetWidth * x - viewport.clientWidth / 2;
    viewport.scrollTop = image.offsetHeight * y - viewport.clientHeight / 2;
  }
  function open(detail) {
    if (detail) show(1);
    const [src,alt] = sheets[page];
    const image = $("large");
    image.alt = alt;
    image.onload = () => resize(Boolean(detail), detail);
    image.src = src;
    $("original").href = src;
    dialogue.showModal();
    resize(Boolean(detail), detail);
  }
  $("zoom").onclick = $("magnify").onclick = () => open();
  document.querySelectorAll("[data-detail]").forEach(b => b.onclick = () => open(b.dataset.detail));
  $("size").onclick = $("large").onclick = () => resize(!$("window").classList.contains("native"));
  $("close").onclick = () => dialogue.close();
})();

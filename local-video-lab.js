(() => {
  "use strict";
  // Compare alternatives for the same number of concepts. Selected shots are generated twice.
  function plan({clips,reruns,quick,detail}) {
    if (![clips,reruns,quick,detail].every(Number.isInteger) || clips < 1 || clips > 1000 ||
        reruns < 0 || reruns > clips || quick < 1 || detail < 1 || quick > 86400 || detail > 86400) return null;
    const mixed = clips * quick + reruns * detail;
    const all = clips * detail;
    return {mixed,all,saved:all - mixed};
  }

  function clock(value) {
    return Math.floor(value/60) + " 分 " + value%60 + " 秒";
  }
  function position(seconds, end) {
    return Math.min(end, Math.max(0,seconds));
  }
  if (typeof module !== "undefined") {
    module.exports = {plan,position};
    return;
  }

  const form = document.getElementById("h3-batch");
  const summary = form.querySelector("output");
  function update() {
    const n = plan(Object.fromEntries(Array.from(form.querySelectorAll("input"),el=>[el.name,el.valueAsNumber])));
    if (!n) {
      summary.textContent = "请用整数。候选 1–1000 条，重跑 0 到候选总数，单条用时 1–86400 秒。";
      return;
    }
    const gap = n.saved ? "分两轮" + (n.saved>0 ? "节省 " : "多用 ") + clock(Math.abs(n.saved)) : "两种排法用时相同";
    summary.textContent = "先选再做 " + clock(n.mixed) + " · 全部精做 " + clock(n.all) + "\n" + gap;
  }
  form.oninput = update;
  form.onreset = () => setTimeout(update,0);
  form.onsubmit = e => e.preventDefault();
  update();

  const check = document.getElementById("shot-check");
  const tracks = Array.from(check.querySelectorAll("video"));
  const files = check.querySelectorAll('input[type="file"]');
  const slider = check.querySelector(".shot-range");
  const readout = check.querySelector("output");
  const buttons = check.querySelectorAll("[data-shift]");
  const urls = [null,null];
  const tick = 1/24;
  function show(time) {
    const end = Number(slider.max);
    const t = position(time,end);
    slider.value = t;
    for (const v of tracks) v.currentTime = t;
    readout.textContent = t.toFixed(3) + " 秒 / " + end.toFixed(3) + " 秒 · 两段重合区间";
    buttons[0].disabled = t <= 0;
    buttons[1].disabled = t >= end;
  }
  function refresh() {
    const failed = tracks.findIndex((v,i) => urls[i] && v.error);
    const ready = failed < 0 && tracks.every((v,i) => urls[i] && v.readyState >= 1 && Number.isFinite(v.duration) && v.duration > 0);
    slider.disabled = !ready;
    slider.value = 0;
    slider.max = ready ? Math.min(...tracks.map(v=>v.duration)) : 0;
    for (const b of buttons) b.disabled = !ready;
    if (ready) return show(0);
    readout.textContent = failed >= 0 ? (failed ? "成片" : "原片") + "无法解码，请换用浏览器支持的格式。" :
      urls.every(Boolean) ? "正在读取本地视频…" : "请选择两段视频";
  }
  function replace(i,file) {
    const v = tracks[i];
    if (urls[i]) URL.revokeObjectURL(urls[i]);
    urls[i] = file ? URL.createObjectURL(file) : null;
    v.hidden = !file;
    if (file) v.src = urls[i];
    else v.removeAttribute("src");
    v.load();
    refresh();
  }
  tracks.forEach((v,i) => {
    v.onloadedmetadata = v.onerror = refresh;
    files[i].onchange = () => replace(i,files[i].files[0]);
  });
  slider.oninput = () => show(slider.valueAsNumber);
  for (const b of buttons) b.onclick = () => show(slider.valueAsNumber + Number(b.dataset.shift)*tick);
  document.getElementById("shot-clear").onclick = () => files.forEach((el,i) => {
    el.value = "";
    replace(i,null);
  });
  document.getElementById("shot-open").onclick = () => { check.open = true; };
  if (location.hash === "#shot-check") check.open = true;
})();

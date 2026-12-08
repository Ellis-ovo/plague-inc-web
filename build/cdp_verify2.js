const PORT = 9581, SLEEP = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = list.find(t => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  const pend = new Map(); let id = 1; const exc = [];
  ws.addEventListener("message", (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") exc.push(m.params.exceptionDetails.text);
  });
  await new Promise(r => ws.readyState === 1 ? r() : ws.addEventListener("open", r));
  const send = (m, p = {}) => new Promise(res => { const i = id++; pend.set(i, res); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
  const ev = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result;
  await send("Runtime.enable"); await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://127.0.0.1:8796/index.html#auto30,,smart" });
  await SLEEP(4000);

  const cases = [
    ["土耳其军方接管防疫", "装甲车驶入「安卡拉」街头，军队接管了所有检查站与物资仓库。宵禁令生效——但士兵们也在咳嗽。", "military", "Turkey"],
    ["中国军方接管防疫", "装甲车驶入「北京」街头，军队接管了所有检查站与物资仓库。宵禁令生效。", "military", "China"],
    ["中国首都北京沦陷", "「北京」的医院走廊里躺满了人。市政厅宣布停止一切非必要服务，地铁停运。", "capital_China", "China"],
    ["新西兰首都惠灵顿沦陷", "「惠灵顿」的医院走廊里躺满了人。市政厅宣布停止一切非必要服务。", "capital", "New Zealand"],
    ["中国最高领导人确诊感染", "「北京」总统府发布简短声明：检测呈阳性，已转入隔离。", "president_China", "China"]
  ];
  const out = [];
  for (const [title, text, expect, region] of cases) {
    await ev(`window.__PLAGUE.handleEvent({ kind: "major", region: ${JSON.stringify(region)}, zh: "", cap: "首都",
      title: ${JSON.stringify(title)}, text: ${JSON.stringify(text)}, icon: "🦠", tone: "red" })`);
    await SLEEP(650);
    const info = await ev(`(() => { const i = document.getElementById("majImg");
      return { src: i.currentSrc || i.src, w: i.naturalWidth }; })()`);
    const src = ((info.value && info.value.src) || "").split("/").slice(-1)[0];
    out.push({ title, expect, got: src, ok: src.indexOf(expect) >= 0 && info.value.w > 0 });
    await ev(`document.getElementById("majOk").click()`);
    await SLEEP(400);
  }
  console.log(JSON.stringify(out, null, 1));
  console.log("EXC", exc);
  ws.close();
})();

const PORT = 9578, SLEEP = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = list.find(t => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  const pend = new Map(); let id = 1;
  ws.addEventListener("message", (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); }
  });
  await new Promise(r => ws.readyState === 1 ? r() : ws.addEventListener("open", r));
  const send = (m, p = {}) => new Promise(res => { const i = id++; pend.set(i, res); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
  const ev = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result;
  await send("Runtime.enable"); await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://127.0.0.1:8796/index.html#auto40,,smart" });
  await SLEEP(4000);
  await ev(`window.__PLAGUE.handleEvent({ kind: "major", region: "China", zh: "中国", cap: "北京",
    title: "中国元首确诊感染", text: "「北京」中南海发布紧急通报：国家元首核酸检测呈阳性，已转入指定医疗机构隔离治疗，全国电视讲话取消。",
    icon: "🦠", tone: "red" })`);
  await SLEEP(1200);
  const shot = await send("Page.captureScreenshot", { format: "png" });
  require("fs").writeFileSync("build\\major_photo.png", Buffer.from(shot.data, "base64"));
  console.log("shot ok");
  ws.close();
})();

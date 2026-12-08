const PORT = 9577, SLEEP = (ms) => new Promise(r => setTimeout(r, ms));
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
  await send("Page.navigate", { url: "http://127.0.0.1:8796/index.html#auto40,,smart" });
  await SLEEP(4000);

  const cases = [
    ["中国元首确诊感染", "president_China"],
    ["美国元首确诊感染", "president_USA"],
    ["法国元首确诊感染", "president_Europe"],
    ["印度尼西亚元首确诊感染", "president_SEAsia"],
    ["北京首都沦陷", "capital_China"],
    ["华盛顿首都沦陷", "capital_USA"],
    ["医疗系统崩溃", "medical"],
    ["军方接管城市", "military"],
    ["与病毒共存", "coexist"],
    ["解药研发进展", "cure"],
    ["疫情热区聚集", "hotspot"],
    ["世界局势变化", "news"]
  ];
  const out = [];
  for (const [title, expect] of cases) {
    const region = title.startsWith("美国") || title.startsWith("华盛顿") ? "USA"
      : title.startsWith("北京") ? "China"
      : title.startsWith("法国") ? "France"
      : title.startsWith("印度") ? "Indonesia" : "China";
    await ev(`(() => {
      window.__PLAGUE.handleEvent({ kind: "major", region: ${JSON.stringify(region)},
        zh: "", cap: "首都", title: ${JSON.stringify(title)}, text: "测试", icon: "🦠", tone: "red" });
    })()`);
    await SLEEP(700);
    const info = await ev(`(() => { const i = document.getElementById("majImg");
      return { src: i.currentSrc || i.src, w: i.naturalWidth, vis: !document.getElementById("major").hidden }; })()`);
    const src = (info.value && info.value.src) || "";
    out.push({ title, expect, ok: src.indexOf("img/" + expect) >= 0 && info.value.w > 0, src: src.split("/").slice(-1)[0], w: info.value && info.value.w });
    await ev(`document.getElementById("majOk").click()`);
    await SLEEP(500);
  }
  console.log(JSON.stringify(out, null, 1));
  console.log("EXC", exc);
  ws.close();
})();

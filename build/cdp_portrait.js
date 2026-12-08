const PORT = 9587, SLEEP = (ms) => new Promise(r => setTimeout(r, ms));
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
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await send("Network.setUserAgentOverride", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" });
  await send("Page.navigate", { url: "http://127.0.0.1:8796/index.html#auto30,,smart" });
  await SLEEP(3500);
  await ev(`(() => { const h = document.getElementById("rotHint"); if (h) h.hidden = true;
    const b = document.getElementById("rotHintSkip"); if (b) b.click(); })()`);
  await SLEEP(600);
  const info = await ev(`(() => {
    const r = (s) => { const e = document.querySelector(s); if (!e) return null;
      const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height), Math.round(b.top)]; };
    return { app: r("#app"), bar: r("#statbar"), stage: r("#stage"), map: r("#mapWrap"),
      panel: r("#panel"), rot: document.getElementById("app").classList.contains("rot"),
      day: (window.__PLAGUE && window.__PLAGUE.G.s) ? window.__PLAGUE.G.s.day : -1 };
  })()`);
  console.log("INFO " + JSON.stringify(info.value));
  await send("Page.captureScreenshot", { format: "png" }).then((s) => {
    require("fs").writeFileSync("build\\p1_portrait.png", Buffer.from(s.data, "base64"));
  });
  console.log("EXC", exc);
  ws.close();
})();

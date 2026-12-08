const port = 9581;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  const pend = new Map(); let id = 1; const exc = [];
  ws.addEventListener("message", (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") exc.push((m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text);
  });
  await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener("open", r)));
  const send = (method, params = {}) => new Promise((res) => { const i = id++; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => {
    const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true });
    const res = r.result || {};
    if (res.exceptionDetails) return "THROW:" + JSON.stringify(res.exceptionDetails).slice(0, 500);
    return typeof res.value === "string" ? res.value : JSON.stringify(res.value);
  };
  await send("Runtime.enable"); await send("Page.enable"); await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "https://ellis-ovo.github.io/plague-inc-web/index.html#auto75,,smart" });
  await sleep(7000);
  const trig = await ev(`(() => {
    try {
      const P = window.__PLAGUE;
      P.G.paused = true;
      P.handleEvent({ kind: "major", zh: "美国", cap: "华盛顿", region: "United States of America", flagColor: "#3b6fb6",
        title: "美国总统确诊感染", icon: "🦠", tone: "red", text: "测试文本：总统府发布简短声明。" });
      return "ok";
    } catch (e) { return "ERR " + e.message; }
  })()`);
  await sleep(1200);
  const diag = await ev(`(() => {
    const box = document.getElementById("major");
    if (!box) return "NO-MODAL";
    const img = document.getElementById("majImg");
    const cs = img ? getComputedStyle(img) : null;
    const r = img ? img.getBoundingClientRect() : null;
    return JSON.stringify({
      hidden: box.hidden, cls: box.className,
      hasImg: !!img, complete: img && img.complete, nat: img && img.naturalWidth,
      srcHead: img && img.src ? img.src.slice(0, 40) : "(none)",
      rect: r ? [Math.round(r.width), Math.round(r.height)] : null,
      display: cs ? cs.display : null, opacity: cs ? cs.opacity : null,
      mediaH: (() => { const m = document.querySelector(".maj-media"); return m ? Math.round(m.getBoundingClientRect().height) : null; })(),
    });
  })()`);
  const shot = await send("Page.captureScreenshot", { format: "png" });
  require("fs").writeFileSync("build\\major_live.png", Buffer.from(shot.data, "base64"));
  console.log("TRIG " + trig);
  console.log("DIAG " + diag);
  console.log("EXC " + JSON.stringify(exc));
  ws.close();
})();

const port = 9562;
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
    if (res.exceptionDetails) return "THROW:" + JSON.stringify(res.exceptionDetails).slice(0, 300);
    return res.description ? res.description : JSON.stringify(res.value);
  };
  await send("Runtime.enable"); await send("Page.enable"); await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://127.0.0.1:8794/index.html#auto60,,smart" });
  await sleep(4500);
  const info = await ev(`(() => {
    const G = window.__PLAGUE.G;
    const r = G.s.regions.find(x => x.id === "China");
    window.__PLAGUE.selectRegion(r);
    const el = document.getElementById("rcTags");
    return JSON.stringify({
      hasEngineTraits: !!(window.Engine && Engine.REGION_TRAITS),
      traitKeys: window.Engine ? Object.keys(Engine.REGION_TRAITS).length : -1,
      china: { n: r.trait && r.trait.n, tAw: r.tAw, tCap: r.tCap, tS: r.tS },
      tags: el ? el.textContent.trim() : "NO-EL",
      hidden: el ? el.hidden : null,
      day: G.s.day,
    });
  })()`);
  await sleep(700);
  const shot = await send("Page.captureScreenshot", { format: "png" });
  require("fs").writeFileSync("build\\trait_card2.png", Buffer.from(shot.data, "base64"));
  console.log("INFO " + info);
  console.log("EXC " + JSON.stringify(exc));
  ws.close();
})();

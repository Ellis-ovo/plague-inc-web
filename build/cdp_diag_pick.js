const port = process.argv[2] || 9593;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  const pend = new Map(); let id = 1;
  ws.addEventListener("message", (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); } });
  await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener("open", r)));
  const send = (method, params = {}) => new Promise((res) => { const i = id++; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result;
  await send("Runtime.enable"); await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send("Page.navigate", { url: "http://127.0.0.1:8797/index.html#menu" });
  await sleep(3200);
  const r = await ev(`(() => {
    const G = window.__PLAGUE.G;
    const d = REGION_DEFS.find(x => x.id === "Nigeria");
    const p = Globe.project(d.lon, d.lat);
    const cv = document.getElementById("map");
    const cr = cv.getBoundingClientRect();
    const px = cr.left + p.x, py = cr.top + p.y;
    const el = document.elementFromPoint(px, py);
    const un = Globe.unproject(p.x, p.y);
    return {
      proj: { x: p.x, y: p.y, d: p.d },
      rect: { l: cr.left, t: cr.top, w: cr.width, h: cr.height },
      topEl: el ? (el.id || el.className || el.tagName) : null,
      unproj: un,
      dLonLat: { lon: d.lon, lat: d.lat },
      hitTest: (typeof hitRegion === "function") ? "internal" : "n/a"
    };
  })()`);
  console.log(JSON.stringify(r.value, null, 1));
  const r2 = await ev(`(() => {
    const d = REGION_DEFS.find(x => x.id === "Nigeria");
    const p = Globe.project(d.lon, d.lat);
    const cv = document.getElementById("map");
    const cr = cv.getBoundingClientRect();
    const e = new MouseEvent("click", { clientX: cr.left + p.x, clientY: cr.top + p.y, bubbles: true, cancelable: true });
    document.getElementById("btnPickOrigin").click();
    cv.dispatchEvent(e);
    return { origin: window.__PLAGUE.G.origin, pick: window.__PLAGUE.G.pickMode };
  })()`);
  console.log("synthetic:", JSON.stringify(r2.value));
  ws.close();
})();

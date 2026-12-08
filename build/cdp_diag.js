const fs = require("fs");
const port = 9525;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  const pend = new Map(); let id = 1; const exc = [];
  ws.addEventListener("message", (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") exc.push(m.params.exceptionDetails.text);
  });
  await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener("open", r)));
  const send = (method, params = {}) => new Promise((res) => { const i = id++; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result;
  const shot = async (name) => {
    const s = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync("build\\" + name + ".png", Buffer.from(s.data, "base64"));
  };
  await send("Runtime.enable"); await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://127.0.0.1:8792/index.html#menu" });
  await sleep(4000);
  const diag = await ev(`(() => {
    const out = { w: innerWidth, h: innerHeight, sw: document.documentElement.scrollWidth };
    const ss = document.getElementById('startScreen');
    const cs = getComputedStyle(ss);
    out.ss = { display: cs.display, fd: cs.flexDirection, jc: cs.justifyContent, ai: cs.alignItems, pb: cs.paddingBottom };
    const card = ss.querySelector('.start-card');
    out.card = card ? (() => { const r = card.getBoundingClientRect(); return { t: Math.round(r.top), h: Math.round(r.height), w: Math.round(r.width), cls: card.className }; })() : null;
    const map = document.getElementById('map').getBoundingClientRect();
    out.map = [Math.round(map.width), Math.round(map.height), Math.round(map.top)];
    const wide = [];
    document.querySelectorAll('body *').forEach(el => { const r = el.getBoundingClientRect(); if (r.width > innerWidth + 1 && r.height > 0) wide.push(el.tagName + '.' + (el.className || '').toString().slice(0, 28) + ':' + Math.round(r.width)); });
    out.wide = wide.slice(0, 12);
    return out;
  })()`);
  await shot("n1_menu");
  console.log(JSON.stringify({ diag: diag.value, exc }, null, 1));
  ws.close();
})();

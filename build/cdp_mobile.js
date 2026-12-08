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
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await send("Page.navigate", { url: "http://127.0.0.1:8792/index.html#menu" });
  await sleep(4200);
  await shot("m1_menu");
  const info = await ev(`(() => {
    const c = document.getElementById('map').getBoundingClientRect();
    return { w: innerWidth, h: innerHeight, map: [Math.round(c.width), Math.round(c.height)], tex: Globe.hasTexture(),
             scroll: document.querySelector('#startScreen .start-card').scrollHeight, ch: document.querySelector('#startScreen .start-card').clientHeight };
  })()`);
  await ev(`(() => { const g = document.querySelectorAll('#geneGrid .gcard'); g[0].click(); g[1].click(); g[2].click(); document.getElementById('btnStart').click(); })()`);
  await sleep(1200);
  await ev(`window.__PLAGUE.G.paused = true; window.__PLAGUE.G.s.dna = 40;`);
  await sleep(600);
  await shot("m2_game");
  const st = await ev(`(() => { const g=window.__PLAGUE.G; return { day: g.s.day, tab: g.tab, traits: document.querySelectorAll('#traitList .trait').length }; })()`);
  await ev(`window.__PLAGUE.setTab('intel')`);
  await sleep(600);
  await shot("m3_intel");
  console.log(JSON.stringify({ info: info.value, st: st.value, exc }, null, 1));
  ws.close();
})();

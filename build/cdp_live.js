const port = 9544;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  const pend = new Map(); let id = 1; const exc = []; const failed = [];
  ws.addEventListener("message", (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") exc.push(m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description || m.params.exceptionDetails.text);
    if (m.method === "Network.loadingFailed") failed.push(m.params.errorText);
  });
  await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener("open", r)));
  const send = (method, params = {}) => new Promise((res) => { const i = id++; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result;
  await send("Runtime.enable"); await send("Page.enable"); await send("Network.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "https://ellis-ovo.github.io/plague-inc-web/index.html?nocache=1" });
  await sleep(6000);
  const st = await ev(`(async () => {
    const files = ['index.html','style.css','engine.js','globe.js','game.js','map-data.js','build/earth_tex.js'];
    const out = {};
    for (const f of files) { try { const r = await fetch(f + '?probe=1'); out[f] = r.status; } catch (e) { out[f] = 'ERR'; } }
    return { files: out, tex: typeof Globe !== 'undefined' && Globe.hasTexture(), day: window.__PLAGUE ? window.__PLAGUE.G.s ? 1 : 0 : -1,
             title: document.title, buttons: document.querySelectorAll('#pathogenGrid .pcard').length };
  })()`);
  const shot = await send("Page.captureScreenshot", { format: "png" });
  require("fs").writeFileSync("build\\live_menu.png", Buffer.from(shot.data, "base64"));
  console.log(JSON.stringify({ st: st.value, exc, failed }, null, 1));
  ws.close();
})();

const port = 9560;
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
  const ev = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result;
  await send("Runtime.enable"); await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://127.0.0.1:8793/index.html#auto60,,smart" });
  await sleep(4000);
  const info = await ev(`(() => {
    const G = window.__PLAGUE.G;
    const pick = ["China", "India", "Japan", "North Korea", "Brazil"];
    const out = {};
    for (const id of pick) {
      const r = G.s.regions.find(x => x.id === id);
      out[id] = { name: r.trait ? r.trait.n : null, icon: r.trait ? r.trait.i : null,
                  tS: r.tS, tH: r.tH, tL: r.tL, tAw: r.tAw, tCap: r.tCap, tAir: r.tAir };
    }
    window.__PLAGUE.selectRegion(G.s.regions.find(x => x.id === "Japan"));
    return { out, chips: document.getElementById("rcTags").textContent.trim(), hidden: document.getElementById("rcTags").hidden };
  })()`);
  await sleep(600);
  const shot = await send("Page.captureScreenshot", { format: "png" });
  require("fs").writeFileSync("build\\trait_card.png", Buffer.from(shot.data, "base64"));
  console.log(JSON.stringify({ info: info.value, exc }, null, 1));
  ws.close();
})();

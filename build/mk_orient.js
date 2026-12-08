const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/build/cdp_orient.js";
fs.writeFileSync(p, `
const port = 9611;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const list = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
  const page = list.find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  const pend = new Map(); let id = 1; const exc = [];
  ws.addEventListener("message", (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); } if (m.method === "Runtime.exceptionThrown") exc.push((m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text); });
  await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener("open", r)));
  const send = (method, params = {}) => new Promise((res) => { const i = id++; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }); const res = r.result || {}; if (res.exceptionDetails) return "THROW"; return typeof res.value === "string" ? res.value : JSON.stringify(res.value); };
  const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); require("fs").writeFileSync("build/" + n + ".png", Buffer.from(s.data, "base64")); };
  await send("Runtime.enable"); await send("Page.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1", platform: "iPhone" });
  await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  for (const [w, h, tag] of [[390, 844, "p"], [844, 390, "l"]]) {
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true });
    await send("Page.navigate", { url: "http://127.0.0.1:8796/index.html#menu" });
    await sleep(2600);
    await shot(tag + "1_menu");
    await ev("(() => { const g = document.querySelectorAll('#geneGrid .gcard'); g[0].click(); g[1].click(); g[2].click(); document.getElementById('btnStart').click(); return 1; })()");
    await sleep(1500);
    await shot(tag + "2_game");
    console.log(tag + " " + await ev("(() => { const m = document.getElementById('map'); const a = document.getElementById('app'); return JSON.stringify({rot: a.classList.contains('rot'), map: [m.width, m.height], stage: getComputedStyle(document.getElementById('stage')).gridTemplateColumns}); })()"));
  }
  console.log("EXC " + JSON.stringify(exc));
  ws.close();
})();
`, "utf8");
console.log("ok");

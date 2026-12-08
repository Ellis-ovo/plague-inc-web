const fs = require("fs");
const port = 9531;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  const pend = new Map(); let id = 1; const exc = [];
  ws.addEventListener("message", (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); } if (m.method === "Runtime.exceptionThrown") exc.push(m.params.exceptionDetails.text); });
  await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener("open", r)));
  const send = (method, params = {}) => new Promise((res) => { const i = id++; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result;
  const shot = async (n) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync("build\\" + n + ".png", Buffer.from(s.data, "base64")); };
  await send("Runtime.enable"); await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://127.0.0.1:8792/index.html#menu" });
  await sleep(3800);
  const before = await ev(`JSON.stringify(Globe.getView())`);
  // 在球体中央拖拽 220px
  for (const type of ["mousePressed"]) await send("Input.dispatchMouseEvent", { type, x: 420, y: 420, button: "left", clickCount: 1 });
  for (let i = 1; i <= 8; i++) await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 420 + i * 27, y: 420 + i * 6, button: "left" });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 636, y: 468, button: "left", clickCount: 1 });
  await sleep(400);
  const after = await ev(`JSON.stringify(Globe.getView())`);
  await sleep(900);
  await shot("r1_menu_drag");
  console.log(JSON.stringify({ before, after, exc }, null, 1));
  ws.close();
})();

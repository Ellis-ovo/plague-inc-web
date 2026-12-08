const port = 9601;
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
    if (res.exceptionDetails) return "THROW: " + (res.exceptionDetails.text || "");
    return typeof res.value === "string" ? res.value : JSON.stringify(res.value);
  };
  const shot = async (name) => { const s = await send("Page.captureScreenshot", { format: "png" }); require("fs").writeFileSync("build/" + name + ".png", Buffer.from(s.data, "base64")); };

  await send("Runtime.enable"); await send("Page.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1", platform: "iPhone" });
  await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send("Page.navigate", { url: "http://127.0.0.1:8795/index.html#menu" });
  await sleep(3200);

  const probe = `(() => {
    const a = document.getElementById("app");
    const st = document.getElementById("stage");
    const sb = document.getElementById("statbar");
    return JSON.stringify({
      rot: a.classList.contains("rot"),
      appW: Math.round(a.getBoundingClientRect().width),
      appH: Math.round(a.getBoundingClientRect().height),
      styleH: a.style.height, styleT: a.style.transform,
      map: [document.getElementById("map").width, document.getElementById("map").height],
      cols: getComputedStyle(st).gridTemplateColumns,
      wrap: (() => { const w = document.getElementById("mapWrap").getBoundingClientRect(); return [Math.round(w.width), Math.round(w.height)]; })(),
      stage: (() => { const w = st.getBoundingClientRect(); return [Math.round(w.width), Math.round(w.height)]; })(),
      panel: (() => { const w = document.getElementById("panel").getBoundingClientRect(); return [Math.round(w.width), Math.round(w.height)]; })(),
      statCols: (getComputedStyle(sb).gridTemplateColumns || "").split(" ").length
    });
  })()`;
  console.log("MENU " + await ev(probe));
  await shot("z1_menu_rot");

  await ev(`(() => { const g = document.querySelectorAll("#geneGrid .gcard"); g[0].click(); g[1].click(); g[2].click(); document.getElementById("btnStart").click(); return 1; })()`);
  await sleep(1600);
  console.log("GAME " + await ev(probe));
  await shot("z2_game_rot");
  console.log("EXC " + JSON.stringify(exc));
  ws.close();
})();

const port = 9572;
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
    if (res.exceptionDetails) return "THROW:" + JSON.stringify(res.exceptionDetails).slice(0, 400);
    return typeof res.value === "string" ? res.value : JSON.stringify(res.value);
  };
  await send("Runtime.enable"); await send("Page.enable"); await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://127.0.0.1:8796/index.html#auto75,,smart" });
  await sleep(4500);
  const r1 = await ev(`(() => {
    const G = window.__PLAGUE.G;
    const before = G.s.day;
    window.__PLAGUE.G.paused = true;
    return JSON.stringify({ day: G.s.day, majors: (G.majorQ || []).length });
  })()`);
  const r2 = await ev(`(() => {
    try {
      const G = window.__PLAGUE.G;
      const fake = { kind: "major", zh: "美国", cap: "华盛顿", region: "United States of America", flagColor: "#3b6fb6",
        title: "美国总统确诊感染", icon: "🦠", tone: "red",
        text: "「华盛顿」总统府发布简短声明：总统的新冠检测呈阳性，现已转入地下掩体隔离。全国电视讲话被取消。" };
      // 走真实链路：handleEvent 不对外暴露，直接调用内部弹窗函数
      window.__PLAGUE.handleEvent(fake);
    } catch (e) { return "ERR " + e.message; }
    return "ok";
  })()`);
  await sleep(300);
  const shot1 = await send("Page.captureScreenshot", { format: "png" });
  require("fs").writeFileSync("build\\major_modal.png", Buffer.from(shot1.data, "base64"));
  console.log("R1 " + r1);
  console.log("R2 " + r2);
  console.log("EXC " + JSON.stringify(exc));
  ws.close();
})();

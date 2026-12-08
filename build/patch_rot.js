const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";

/* ---------- CSS：强制横屏 ---------- */
let css = fs.readFileSync(base + "style.css", "utf8");
if (!css.includes("/* 强制横屏 */")) {
  css += `
/* 强制横屏（竖屏手机上把整个 app 旋转 90°，进入游戏时自动开启） */
#app.rot{
  position:fixed;top:0;left:0;
  width:100vh;height:100vw;
  transform-origin:0 0;
  transform:translateX(100vw) rotate(90deg);
  border-radius:0;
}
#rotExit{position:fixed;right:10px;bottom:10px;z-index:9999;display:none;
  width:34px;height:34px;border-radius:10px;border:1px solid rgba(120,150,180,.35);
  background:rgba(12,20,30,.72);color:#9fb6cc;font-size:15px;cursor:pointer;backdrop-filter:blur(6px)}
#app.rot ~ #rotExit{display:block}
`;
}
fs.writeFileSync(base + "style.css", css, "utf8");

/* ---------- globe.js：旋转下的拖拽方向 ---------- */
let gl = fs.readFileSync(base + "globe.js", "utf8");
if (!gl.includes("V.rot")) {
  gl = gl.replace("      const dx = e.clientX - V.lastX, dy = e.clientY - V.lastY;",
`      let dx = e.clientX - V.lastX, dy = e.clientY - V.lastY;
      if (V.rot) { const t = dy; dy = -dx; dx = t; }`);
  gl = gl.replace("  return { init, resize, setView, getView, zoomAt, flyTo, tick, project, visible, unproject, clipRing, fillRing, strokeRing, arc, parseRings, setTexture, imagery, hasTexture, setOffset, state: V };",
    "  return { init, resize, setView, getView, zoomAt, flyTo, tick, project, visible, unproject, clipRing, fillRing, strokeRing, arc, parseRings, setTexture, imagery, hasTexture, setOffset, setRot, state: V };\n  function setRot(v) { V.rot = !!v; }");
}
if (!gl.includes("function setRot(v)")) throw new Error("globe export patch failed");
fs.writeFileSync(base + "globe.js", gl, "utf8");

/* ---------- game.js：进入对局时切横屏 + 坐标映射 ---------- */
let g = fs.readFileSync(base + "game.js", "utf8");
if (!g.includes("function setRot(")) {
  const anchor = "function toMap(";
  if (!g.includes(anchor)) throw new Error("toMap anchor missing");
  const inject = `let G_ROT = false;
function isPortraitPhone() {
  return C.cssW < C.cssH && (window.matchMedia && matchMedia("(pointer:coarse)").matches || innerWidth < 860);
}
function setRot(on) {
  G_ROT = !!on;
  document.getElementById("app").classList.toggle("rot", G_ROT);
  document.body.classList.toggle("rot", G_ROT);
  if (typeof Globe !== "undefined" && Globe.setRot) Globe.setRot(G_ROT);
  const bx = document.getElementById("rotExit");
  if (bx) bx.style.display = G_ROT ? "block" : "none";
  setTimeout(() => { window.dispatchEvent(new Event("resize")); fitMap(); draw(performance.now()); }, 60);
}
`;
  g = g.replace(anchor, inject + anchor);
}
/* 坐标：旋转时把屏幕点换算回画布坐标 */
if (!g.includes("function screenToCanvas(")) {
  const anchor2 = "function hitRegion(";
  const inject2 = `function screenToCanvas(cx, cy) {
  const r = C.cv.getBoundingClientRect();
  if (!G_ROT) {
    return { x: (cx - r.left) / Math.max(1, r.width) * C.cssW, y: (cy - r.top) / Math.max(1, r.height) * C.cssH };
  }
  /* 旋转 90°：视觉 x ↔ 画布 y，视觉 y ↔ 画布 x */
  return { x: (cy - r.top) / Math.max(1, r.height) * C.cssW, y: (r.right - cx) / Math.max(1, r.width) * C.cssH };
}
`;
  g = g.replace(anchor2, inject2 + anchor2);
}
fs.writeFileSync(base + "game.js", g, "utf8");
console.log("patched", g.includes("setRot(on)"), g.includes("screenToCanvas"));

const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
function must(s, a, name) { if (!s.includes(a)) throw new Error("MISS " + name); return s; }

/* ---------- globe.js ---------- */
let gl = fs.readFileSync(base + "globe.js", "utf8");
gl = must(gl, "      const dx = e.clientX - V.lastX, dy = e.clientY - V.lastY;", "dxdy");
gl = gl.replace("      const dx = e.clientX - V.lastX, dy = e.clientY - V.lastY;",
`      let dx = e.clientX - V.lastX, dy = e.clientY - V.lastY;
      if (V.rot) { const t = dy; dy = -dx; dx = t; }`);
gl = must(gl, "  function getView() { return { yaw: V.yaw, pitch: V.pitch, zoom: V.zoom }; }", "getView");
gl = gl.replace("  function getView() { return { yaw: V.yaw, pitch: V.pitch, zoom: V.zoom }; }",
`  function getView() { return { yaw: V.yaw, pitch: V.pitch, zoom: V.zoom }; }
  function setRot(v) { V.rot = !!v; }`);
gl = must(gl, "    setTexture, imagery, setOffset, hasTexture,", "export");
gl = gl.replace("    setTexture, imagery, setOffset, hasTexture,", "    setTexture, imagery, setOffset, hasTexture, setRot, canvasPoint,");
gl = gl.replace("  function setRot(v) { V.rot = !!v; }",
`  function setRot(v) { V.rot = !!v; }
  function canvasPoint(cx, cy) {
    const r = V.cv.getBoundingClientRect();
    if (!V.rot) return { x: cx - r.left, y: cy - r.top };
    return { x: cy - r.top, y: r.right - cx };
  }`);
fs.writeFileSync(base + "globe.js", gl, "utf8");

/* ---------- game.js ---------- */
let g = fs.readFileSync(base + "game.js", "utf8");
g = must(g, "function hitRegion(cssX, cssY) {", "hitRegion");
g = g.replace("function hitRegion(cssX, cssY) {",
`let G_ROT = false;
function isPortraitPhone() {
  return innerWidth < 900 && innerHeight > innerWidth;
}
function setRot(on) {
  G_ROT = !!on;
  const app = document.getElementById("app");
  if (app) app.classList.toggle("rot", G_ROT);
  if (typeof Globe !== "undefined" && Globe.setRot) Globe.setRot(G_ROT);
  setTimeout(() => { window.dispatchEvent(new Event("resize")); fitMap(); draw(performance.now()); }, 80);
}
function canvasXY(e) {
  if (G_ROT) return Globe.canvasPoint(e.clientX, e.clientY);
  const r = C.cv.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function hitRegion(cssX, cssY) {`);

g = must(g, "  const rect = C.cv.getBoundingClientRect();\n  const x = e.clientX - rect.left, y = e.clientY - rect.top;\n  const r = hitRegion(x, y);", "move");
g = g.replace("  const rect = C.cv.getBoundingClientRect();\n  const x = e.clientX - rect.left, y = e.clientY - rect.top;\n  const r = hitRegion(x, y);",
"  const { x, y } = canvasXY(e);\n  const r = hitRegion(x, y);");

g = must(g, "    const rect0 = C.cv.getBoundingClientRect();\n    const rr = hitRegion(e.clientX - rect0.left, e.clientY - rect0.top);", "click1");
g = g.replace("    const rect0 = C.cv.getBoundingClientRect();\n    const rr = hitRegion(e.clientX - rect0.left, e.clientY - rect0.top);",
"    const p0 = canvasXY(e);\n    const rr = hitRegion(p0.x, p0.y);");

g = must(g, "  const r = hitRegion(e.clientX - rect.left, e.clientY - rect.top);", "click2");
g = g.replace("  const r = hitRegion(e.clientX - rect.left, e.clientY - rect.top);",
"  const p1 = canvasXY(e);\n  const r = hitRegion(p1.x, p1.y);");

g = must(g, "function startGame() {", "startGame");
g = g.replace("function startGame() {", "function startGame() {\n  if (isPortraitPhone()) setRot(true);");
fs.writeFileSync(base + "game.js", g, "utf8");
console.log("ok");

const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";

/* ---------------- globe.js：双指缩放 ---------------- */
let gl = fs.readFileSync(base + "globe.js", "utf8");
let gn = 0;
function repG(a, b) { if (!gl.includes(a)) { console.log("GLOBE MISS:", a.slice(0, 60)); return; } gl = gl.split(a).join(b); gn++; }

repG(`  function bind() {
    const cv = V.cv;
    cv.style.touchAction = "none";
    cv.addEventListener("pointerdown", (e) => {
      V.dragging = true; V.moved = 0;
      V.lastX = e.clientX; V.lastY = e.clientY;
      V.vx = 0; V.vy = 0;
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      cv.classList.add("grabbing");
    });`,
`  const PTS = new Map();
  let pinchD = 0;
  function bind() {
    const cv = V.cv;
    cv.style.touchAction = "none";
    cv.addEventListener("pointerdown", (e) => {
      PTS.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (PTS.size === 2) {
        const [a, b] = [...PTS.values()];
        pinchD = Math.hypot(a.x - b.x, a.y - b.y);
        V.dragging = false;
        return;
      }
      V.dragging = true; V.moved = 0;
      V.lastX = e.clientX; V.lastY = e.clientY;
      V.vx = 0; V.vy = 0;
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      cv.classList.add("grabbing");
    });`);

repG(`    cv.addEventListener("pointermove", (e) => {
      if (!V.dragging) { if (V.onHover) V.onHover(e); return; }`,
`    cv.addEventListener("pointermove", (e) => {
      if (PTS.has(e.pointerId)) PTS.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (PTS.size === 2) {
        const [a, b] = [...PTS.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchD > 0 && d > 0) {
          const r = cv.getBoundingClientRect();
          zoomAt(d / pinchD, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        }
        pinchD = d;
        return;
      }
      if (!V.dragging) { if (V.onHover) V.onHover(e); return; }`);

repG(`    const up = (e) => {
      if (!V.dragging) return;
      V.dragging = false;`,
`    const up = (e) => {
      PTS.delete(e.pointerId);
      if (PTS.size < 2) pinchD = 0;
      if (!V.dragging) return;
      V.dragging = false;`);
fs.writeFileSync(base + "globe.js", gl, "utf8");
console.log("globe", gn);

/* ---------------- game.js：菜单/布局适配 ---------------- */
let g = fs.readFileSync(base + "game.js", "utf8");
let n = 0;
function rep(a, b) { if (!g.includes(a)) { console.log("MISS:", a.slice(0, 60)); return; } g = g.split(a).join(b); n++; }

rep(`  Globe.setOffset(-C.cssW * 0.1, -6);
  Globe.setView(0.52, 0.24, 0.96);`,
`  const narrow = C.cssW < 780;
  Globe.setOffset(narrow ? 0 : -C.cssW * 0.1, narrow ? -C.cssH * 0.14 : -6);
  Globe.setView(narrow ? 0.9 : 0.52, 0.24, narrow ? 1.0 : 0.96);`);
fs.writeFileSync(base + "game.js", g, "utf8");
console.log("game", n);

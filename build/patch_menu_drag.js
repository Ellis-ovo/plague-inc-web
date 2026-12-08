const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/game.js";
let g = fs.readFileSync(p, "utf8");
const a = `  const now = performance.now();
  if (G.s) {
    if (now - G.lastPaint > 32) { G.lastPaint = now; draw(now); }`;
const b = `  const now = performance.now();
  if (G.s || G.screen === "menu") {
    if (now - G.lastPaint > 32) { G.lastPaint = now; draw(now); }`;
if (!g.includes(a)) throw new Error("loop anchor missing");
g = g.replace(a, b);
fs.writeFileSync(p, g, "utf8");
console.log("loop patched");

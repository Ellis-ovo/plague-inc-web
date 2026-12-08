const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/game.js";
let g = fs.readFileSync(p, "utf8");
const a = `  if (G.s || G.screen === "menu") {
    if (now - G.lastPaint > 32) { G.lastPaint = now; draw(now); }
    if (now - G.lastHud > 120) {`;
const b = `  if (G.s || G.screen === "menu") {
    if (now - G.lastPaint > 32) { G.lastPaint = now; draw(now); }
  }
  if (G.s) {
    if (now - G.lastHud > 120) {`;
if (!g.includes(a)) throw new Error("anchor missing");
g = g.replace(a, b);
fs.writeFileSync(p, g, "utf8");
console.log("fixed");

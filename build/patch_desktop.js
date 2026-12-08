const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/game.js";
let g = fs.readFileSync(p, "utf8");
const a = `function isPortraitPhone() {
  return innerWidth < 900 && innerHeight > innerWidth;
}`;
const b = `function isPortraitPhone() {
  const touch = (navigator.maxTouchPoints || 0) > 0 ||
    (window.matchMedia && matchMedia("(pointer:coarse)").matches);
  return touch && innerWidth < 900 && innerHeight > innerWidth;
}`;
if (!g.includes(a)) throw new Error("anchor missing");
fs.writeFileSync(p, g.replace(a, b), "utf8");
console.log("touch guard ok");

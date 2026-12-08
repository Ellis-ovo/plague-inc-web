const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
let g = fs.readFileSync(base + "game.js", "utf8");

/* 1) 缩略图：按文案区分 + 地名标签 + 色相偏移 */
g = g.replace(
  'const key = (o.tone || "red") + "|" + (o.icon || "•") + "|" + (o.region || o.zh || "");',
  'const txt = o.text || o.title || "";\n  const key = (o.tone || "red") + "|" + (o.icon || "•") + "|" + txt.slice(0, 48);'
);

/* 2) 在缩略图上写地区名（从「XX」里取），并做色相偏移 */
g = g.replace(
  '  const fc = o.flagColor || "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")";',
  '  let hh = 0; for (let i = 0; i < txt.length; i++) hh = (hh * 31 + txt.charCodeAt(i)) & 0xffff;\n' +
  '  const hs = (hh % 44) - 22;\n' +
  '  const sh = (v) => Math.max(0, Math.min(255, Math.round(v + hs)));\n' +
  '  c = [sh(c[0]), sh(c[1]), sh(c[2])];\n' +
  '  const mz = /「(.+?)」/.exec(txt);\n' +
  '  o.zh = (mz && mz[1]) || o.zh || "";\n' +
  '  const fc = o.flagColor || "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")";'
);
fs.writeFileSync(base + "game.js", g, "utf8");
console.log("art per-text patched");

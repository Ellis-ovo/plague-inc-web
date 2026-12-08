const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/game.js";
let g = fs.readFileSync(p, "utf8");
const oldL = `  const list = [];
  if (grp) list.push("img/" + key + "_" + grp + ".jpg");
  list.push("img/" + key + ".jpg");`;
const newL = `  const list = [];
  if (ev.region) list.push("img/" + key + "_" + ev.region + ".jpg");
  if (grp) list.push("img/" + key + "_" + grp + ".jpg");
  list.push("img/" + key + ".jpg");`;
if (g.indexOf(oldL) < 0) { console.log("MISS list anchor"); process.exit(1); }
g = g.replace(oldL, newL);
fs.writeFileSync(p, g, "utf8");
console.log("per-country chain ok");

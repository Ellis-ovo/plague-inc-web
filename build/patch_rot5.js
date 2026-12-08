const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/game.js";
let g = fs.readFileSync(p, "utf8");
const oldS = `  if (typeof Globe !== "undefined" && Globe.setRot) Globe.setRot(G_ROT);
  setTimeout(() => { fitMap(); draw(performance.now()); }, 60);
}`;
const newS = `  if (typeof Globe !== "undefined" && Globe.setRot) Globe.setRot(G_ROT);
  const relayout = () => { fitMap(); if (typeof Globe !== "undefined") Globe.setRot(G_ROT); draw(performance.now()); };
  requestAnimationFrame(() => requestAnimationFrame(relayout));
  setTimeout(relayout, 200);
  setTimeout(relayout, 600);
}`;
if (g.indexOf(oldS) < 0) { console.log("MISS"); process.exit(1); }
g = g.replace(oldS, newS);
fs.writeFileSync(p, g, "utf8");
console.log("relayout patched");

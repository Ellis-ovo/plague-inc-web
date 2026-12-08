const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/game.js";
let g = fs.readFileSync(p, "utf8");
g = g.replace("const relayout = () => { fitMap();", "const relayout = () => { C.cssW = 0; C.cssH = 0; fitMap();");
fs.writeFileSync(p, g, "utf8");
console.log("reset cache", g.indexOf("C.cssW = 0") > 0);

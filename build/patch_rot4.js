const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
let g = fs.readFileSync(base + "game.js", "utf8");
g = g.replace("  const cc = [sh(c[0]), sh(c[1]), sh(c[2])];\n  c = cc;\n", "  const cc = [sh(c[0]), sh(c[1]), sh(c[2])];\n");
fs.writeFileSync(base + "game.js", g, "utf8");
let s = fs.readFileSync(base + "build/cdp_rot.js", "utf8");
s = s.replace('map: [document.getElementById("map").width, document.getElementById("map").height] }); })()`',
 `map: [document.getElementById("map").width, document.getElementById("map").height], appH: Math.round(document.getElementById("app").getBoundingClientRect().height), stageCols: getComputedStyle(document.getElementById("stage")).gridTemplateColumns, statCols: getComputedStyle(document.getElementById("statbar")).gridTemplateColumns }); })()`);
fs.writeFileSync(base + "build/cdp_rot.js", s, "utf8");
console.log("ok");

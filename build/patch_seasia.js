const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/game.js";
let g = fs.readFileSync(p, "utf8");
if (g.indexOf('"SEAsia"') < 0) {
  g = g.replace(`  if (EU_SET.indexOf(id) >= 0) return "Europe";`,
`  if (EU_SET.indexOf(id) >= 0) return "Europe";
  if (["Indonesia","Thailand","Vietnam","Philippines","Malaysia","Singapore","Myanmar",
       "Cambodia","Laos","Brunei","Timor-Leste"].indexOf(id) >= 0) return "SEAsia";`);
  fs.writeFileSync(p, g, "utf8");
  console.log("SEAsia group ok");
} else console.log("already");

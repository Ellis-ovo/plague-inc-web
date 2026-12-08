const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/game.js";
let g = fs.readFileSync(p, "utf8");
g = g.replace('app.style.transform = "translateX(" + h + "px) rotate(90deg)";',
              'app.style.transform = "translateX(" + w + "px) rotate(90deg)";');
fs.writeFileSync(p, g, "utf8");
console.log("translate fixed");

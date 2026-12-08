const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
let g = fs.readFileSync(base + "game.js", "utf8");
g = g.replace('<button class="primary-btn" id="majOk">继续</button>', '<button class="primary-btn" id="majOk">关闭</button>');
fs.writeFileSync(base + "game.js", g, "utf8");
let c = fs.readFileSync(base + "style.css", "utf8");
if (c.indexOf("/* 重大事件不挡操作 */") < 0) {
  c += "\n/* 重大事件不挡操作 */\n#major{pointer-events:none!important}\n#major .major-card{pointer-events:auto!important;cursor:pointer}\n";
  fs.writeFileSync(base + "style.css", c, "utf8");
}
console.log("ok");

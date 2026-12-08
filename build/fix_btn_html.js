const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/index.html";
let h = fs.readFileSync(p, "utf8");
if (h.indexOf("btnRotate") < 0) {
  h = h.replace('<button id="btnSound" class="tb-btn" title="音效开关">🔊</button>',
    '<button id="btnRotate" class="tb-btn" title="强制翻转横屏 / 竖屏">🔄</button>\n      <button id="btnSound" class="tb-btn" title="音效开关">🔊</button>');
  fs.writeFileSync(p, h, "utf8");
  console.log("inserted");
} else console.log("exists");

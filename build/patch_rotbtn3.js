const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/game.js";
let g = fs.readFileSync(p, "utf8");
const anchor = '  $("btnSound").addEventListener("click", () => {';
if (g.indexOf("$(\"btnRotate\")") < 0) {
  g = g.replace(anchor, `  const rotBtn = $("btnRotate");
  if (rotBtn) {
    rotBtn.addEventListener("click", () => { setRot(!G_ROT); toast(G_ROT ? "已翻转横屏" : "已恢复竖屏"); });
    if (!isPortraitPhone()) rotBtn.style.display = "none";
  }
` + anchor);
  fs.writeFileSync(p, g, "utf8");
  console.log("bind inserted");
} else { console.log("already"); }

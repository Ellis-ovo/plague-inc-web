const fs = require("fs");
let g = fs.readFileSync("game.js", "utf8");

/* 1) 不再自动旋转（旋转后 CSS 布局会错乱），改为提示用户把手机横过来 */
const oldSync = `function syncRot() {`;
const i = g.indexOf(oldSync);
if (i < 0) { console.log("MISS syncRot"); process.exit(1); }
const oldTail = `  if (isPortraitPhone()) setRot(true);
  else if (G_ROT) setRot(false);`;
if (g.indexOf(oldTail) < 0) { console.log("MISS body"); process.exit(1); }
g = g.replace(oldTail,
`  const p = isPortraitPhone();
  const hint = document.getElementById("rotHint");
  if (hint) hint.hidden = !p || G_rotHintOff;
  if (!p && G_ROT) setRot(false);`);
if (g.indexOf("let G_rotHintOff") < 0) g = g.replace("let G_ROT = false;", "let G_ROT = false;\nlet G_rotHintOff = false;");

/* 2) 启动时绑定提示按钮 */
if (g.indexOf("rotHintSkip") < 0) {
  g = g.replace(`  window.addEventListener("orientationchange", syncRot);`,
`  window.addEventListener("orientationchange", syncRot);
  const skip = document.getElementById("rotHintSkip");
  if (skip) skip.addEventListener("click", () => {
    G_rotHintOff = true;
    const h = document.getElementById("rotHint"); if (h) h.hidden = true;
  });`);
}
fs.writeFileSync("game.js", g, "utf8");
console.log("rot hint wired");

const fs = require("fs");
let g = fs.readFileSync("game.js", "utf8");
const old = `  rotT = setTimeout(() => {
    if (isPortraitPhone()) setRot(true);
    else if (G_ROT) setRot(false);
    else fitMap();
  }, 180);`;
const neu = `  rotT = setTimeout(() => {
    const p = isPortraitPhone();
    const hint = document.getElementById("rotHint");
    if (hint) hint.hidden = !p || G_rotHintOff;
    if (!p && G_ROT) setRot(false); else fitMap();
  }, 180);`;
if (g.indexOf(old) < 0) { console.log("MISS"); process.exit(1); }
g = g.replace(old, neu);
if (g.indexOf("let G_rotHintOff") < 0) g = g.replace("let G_ROT = false;", "let G_ROT = false;\nlet G_rotHintOff = false;");
if (g.indexOf("rotHintSkip") < 0) {
  g = g.replace(`  setTimeout(syncRot, 60); syncRot();   /* 启动即判定 */`,
`  setTimeout(syncRot, 60); syncRot();   /* 启动即判定 */
  const skipBtn = document.getElementById("rotHintSkip");
  if (skipBtn) skipBtn.addEventListener("click", () => {
    G_rotHintOff = true;
    const h = document.getElementById("rotHint"); if (h) h.hidden = true;
  });`);
}
fs.writeFileSync("game.js", g, "utf8");
console.log("auto-rotation disabled, hint wired");

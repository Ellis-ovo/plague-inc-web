const fs = require("fs");
let g = fs.readFileSync("game.js", "utf8");
const anchor = `  $("mapWrap").addEventListener("click", onMapClick);`;
if (g.indexOf(anchor) < 0) { console.log("MISS"); process.exit(1); }
g = g.replace(anchor, anchor + `
  /* 选地区模式：捕获阶段监听，避免任何浮层遮挡点击 */
  document.addEventListener("click", function (e) {
    if (!G.pickMode) return;
    if (e.target && e.target.closest && e.target.closest("#pickBar,#btnPickCancel")) return;
    onMapClick(e);
  }, true);`);
fs.writeFileSync("game.js", g, "utf8");
console.log("capture-phase pick bound");

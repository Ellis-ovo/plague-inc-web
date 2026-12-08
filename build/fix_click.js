const fs = require("fs");
let g = fs.readFileSync("game.js", "utf8");
g = g.replace(`  C.cv.addEventListener("click", onMapClick);`,
`  $("mapWrap").addEventListener("click", onMapClick);`);
g = g.replace(`function onMapClick(e) {
  if (e.target !== C.cv) return;`,
`function onMapClick(e) {
  if (e.target.closest && e.target.closest("#pickBar,#mapCtl,#pausedTag,#pops,#regionCard,.map-hint,#toast")) return;
  if (e.target === C.cv || (e.target.closest && e.target.closest("#mapWrap"))) { /* ok */ } else return;`);
fs.writeFileSync("game.js", g, "utf8");
console.log("click handler moved to mapWrap");

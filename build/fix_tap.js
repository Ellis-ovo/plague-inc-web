const fs = require("fs");
let gl = fs.readFileSync("globe.js", "utf8");
gl = gl.replace(`    const up = (e) => {
      PTS.delete(e.pointerId);
      if (PTS.size < 2) pinchD = 0;
      if (!V.dragging) return;
      V.dragging = false;`,
`    const up = (e) => {
      PTS.delete(e.pointerId);
      if (PTS.size < 2) pinchD = 0;
      if (!V.dragging) return;
      const tap = V.moved < 9;
      V.dragging = false;
      if (tap && V.onTap) { try { V.onTap(e); } catch (err) {} }`);
fs.writeFileSync("globe.js", gl, "utf8");

let g = fs.readFileSync("game.js", "utf8");
if (g.indexOf("Globe.onTap") < 0) {
  g = g.replace(`  $("mapWrap").addEventListener("click", onMapClick);`,
`  $("mapWrap").addEventListener("click", onMapClick);
  Globe.onTap = function (e) {
    if (G.pickMode || (!G.s && G.screen === "menu")) onMapClick(e);
  };`);
  fs.writeFileSync("game.js", g, "utf8");
}
console.log("tap hook added");

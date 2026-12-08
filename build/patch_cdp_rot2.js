const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/build/cdp_rot.js";
let s = fs.readFileSync(p, "utf8");
s = s.replace('cols: getComputedStyle(st).gridTemplateColumns,',
 `cols: getComputedStyle(st).gridTemplateColumns,
      wrap: (() => { const w = document.getElementById("mapWrap").getBoundingClientRect(); return [Math.round(w.width), Math.round(w.height)]; })(),
      stage: (() => { const w = st.getBoundingClientRect(); return [Math.round(w.width), Math.round(w.height)]; })(),
      panel: (() => { const w = document.getElementById("panel").getBoundingClientRect(); return [Math.round(w.width), Math.round(w.height)]; })(),`);
fs.writeFileSync(p, s, "utf8");
console.log("probe extended");

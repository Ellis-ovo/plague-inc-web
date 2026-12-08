const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/game.js";
let g = fs.readFileSync(p, "utf8");

if (g.indexOf("function artGroup") < 0) {
  g = g.replace("function majorArt(ev) {",
`/* 地区分组：不同国家用不同配图 */
const EU_SET = ["France","Germany","Italy","Spain","Portugal","Netherlands","Belgium","Switzerland",
  "Austria","Poland","Sweden","Norway","Denmark","Finland","Ireland","England","Greece","Czechia",
  "Hungary","Romania","Bulgaria","Croatia","Serbia","Slovakia","Slovenia","Lithuania","Latvia",
  "Estonia","Iceland","Luxembourg","Malta","Cyprus","Ukraine","Belarus","Moldova","Albania",
  "North Macedonia","Bosnia and Herzegovina","Montenegro"];
function artGroup(ev) {
  const id = ev.region || "";
  if (id === "China") return "China";
  if (id === "USA") return "USA";
  if (EU_SET.indexOf(id) >= 0) return "Europe";
  return "";
}
function majorArt(ev) {`);
}

const oldBlock = `  const img = box.querySelector("#majImg");
  let fallback = "";
  try { fallback = majorArt(ev); } catch (err) { fallback = ""; }
  const photo = ART_PHOTOS[photoKey(ev)];
  img.onerror = () => { img.onerror = null; if (fallback) img.src = fallback; };
  img.src = photo || fallback;`;

const newBlock = `  const img = box.querySelector("#majImg");
  let fallback = "";
  try { fallback = majorArt(ev); } catch (err) { fallback = ""; }
  const key = photoKey(ev);
  const grp = artGroup(ev);
  const list = [];
  if (grp) list.push("img/" + key + "_" + grp + ".jpg");
  list.push("img/" + key + ".jpg");
  let idx = 0;
  img.onerror = () => {
    idx++;
    if (idx < list.length) { img.src = list[idx]; return; }
    img.onerror = null;
    if (fallback) img.src = fallback;
  };
  img.src = list[0];`;

if (g.indexOf(oldBlock) < 0) {
  console.log("MISS major img block");
  process.exit(1);
}
g = g.replace(oldBlock, newBlock);
fs.writeFileSync(p, g, "utf8");
console.log("region art chain ok");

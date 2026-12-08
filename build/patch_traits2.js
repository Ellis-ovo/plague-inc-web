const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";

/* ---- 1. engine: 没有专属特性的地区给一个按贫富推导的兜底特性 ---- */
let e = fs.readFileSync(base + "engine.js", "utf8");
const oldA = `  function applyTraits(regions) {
    for (const r of regions) {
      const t = REGION_TRAITS[r.id] || null;`;
const newA = `  const TRAIT_FALLBACK = [
    { n: "医疗完善", i: "🏥", d: "医疗体系较完善：治愈更快、解药贡献更高", h: 1.1, cr: 1.05 },
    { n: "医疗一般", i: "🩺", d: "医疗水平一般", h: 0.95 },
    { n: "医疗薄弱", i: "💧", d: "卫生系统薄弱：治愈慢、解药贡献低", h: 0.78, cr: 0.8 },
  ];
  function fallbackTrait(def) {
    const w = def.wealth || 0.5;
    const idx = w >= 0.72 ? 0 : w >= 0.42 ? 1 : 2;
    return TRAIT_FALLBACK[idx];
  }
  function applyTraits(regions) {
    for (const r of regions) {
      const t = REGION_TRAITS[r.id] || fallbackTrait(r.def);`;
if (e.indexOf(oldA) < 0) { console.log("MISS fallback anchor"); process.exit(1); }
e = e.replace(oldA, newA);
fs.writeFileSync(base + "engine.js", e, "utf8");

/* ---- 2. game.js: 地区卡显示隐藏特性 ---- */
let g = fs.readFileSync(base + "game.js", "utf8");
const oldB = `  const tags = (E.regionTags ? E.regionTags(r) : []);
  const tagEl = $("rcTags");
  if (tagEl) {
    tagEl.innerHTML = tags.map((t) => '<i class="rtag">' + esc(t) + "</i>").join("");
    tagEl.hidden = tags.length === 0;
  }`;
const newB = `  const tags = (E.regionTags ? E.regionTags(r) : []);
  const tagEl = $("rcTags");
  if (tagEl) {
    const tt = r.trait || (E.regionTraitOf ? E.regionTraitOf(r.id) : null);
    let html = tt
      ? '<i class="rtag trait" title="' + esc(tt.d || "") + '">' + esc((tt.i || "") + " " + tt.n) + "</i>"
      : "";
    html += tags.map((t) => '<i class="rtag">' + esc(t) + "</i>").join("");
    tagEl.innerHTML = html;
    tagEl.hidden = html.length === 0;
  }`;
if (g.indexOf(oldB) < 0) { console.log("MISS card anchor"); process.exit(1); }
g = g.replace(oldB, newB);
fs.writeFileSync(base + "game.js", g, "utf8");

/* ---- 3. style.css: 特性 chip 样式 ---- */
let c = fs.readFileSync(base + "style.css", "utf8");
if (c.indexOf(".rtag.trait") < 0) {
  const anchor = ".rtag{";
  if (c.indexOf(anchor) < 0) { console.log("MISS rtag css"); process.exit(1); }
  c = c.replace(anchor, ".rtag.trait{color:#f2c15c;border-color:rgba(240,176,60,.34);background:rgba(240,176,60,.10)}\n.rtag{");
  fs.writeFileSync(base + "style.css", c, "utf8");
}
console.log("patched engine/game/css");

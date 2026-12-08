const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";

/* ---------- engine: 分级触发 ---------- */
let e = fs.readFileSync(base + "engine.js", "utf8");
if (e.indexOf("const MAJOR_TIER") < 0) {
  const add = `
  /* 重大事件分级：五常（事件门槛最低）> 热门国家 10% > 发达国家 20% */
  const MAJOR_TIER_P5 = { "United States of America": 1, "United Kingdom": 1, France: 1, Russia: 1, China: 1 };
  const MAJOR_TIER_HOT = {
    India: 1, Japan: 1, Brazil: 1, Germany: 1, Italy: 1, Spain: 1, Canada: 1, Australia: 1, Mexico: 1,
    "South Korea": 1, Indonesia: 1, Turkey: 1, "Saudi Arabia": 1, Iran: 1, Israel: 1, Ukraine: 1,
    Vietnam: 1, Thailand: 1, Egypt: 1, Nigeria: 1, "South Africa": 1, Argentina: 1, Poland: 1, Pakistan: 1,
  };
  function majorTier(r) {
    if (MAJOR_TIER_P5[r.id]) return "p5";
    if (MAJOR_TIER_HOT[r.id]) return "hot";
    if ((r.def.wealth || 1) >= 3 || (r.def.health || 0) >= 4) return "dev";
    return null;
  }
  const MAJOR_THRESH = { p5: 0.03, hot: 0.10, dev: 0.20 };
`;
  e = e.replace("  function majorEvents(s, r, events) {", add + "\n  function majorEvents(s, r, events) {");
  e = e.replace("    if ((s.majorCount || 0) >= 22) return;",
    `    if ((s.majorCount || 0) >= 22) return;
    const tier = majorTier(r);
    if (!tier) return;`);
  /* 每个事件的触发门槛按 tier 走 */
  e = e.replace("    if (frac > 0.10) {", "    const T = MAJOR_THRESH[tier];\n    if (frac > T) {");
  e = e.replace("    if (frac > 0.32) {", "    if (frac > Math.max(T, 0.32)) {");
  e = e.replace("    if (deadFrac > 0.018) {", "    if (deadFrac > 0.018 && frac > T) {");
  e = e.replace("    if (r.aware > 0.62 && frac > 0.2) {", "    if (r.aware > 0.62 && frac > Math.max(T, 0.2)) {");
  e = e.replace("    if (frac > 0.55 && s.day > 60) {", "    if (frac > Math.max(T, 0.55) && s.day > 60) {");
  /* 事件里带上国家色，供图片用 */
  fs.writeFileSync(base + "engine.js", e, "utf8");
  console.log("engine tiered");
}

/* ---------- game.js: 每个地区的图片各不相同 ---------- */
let g = fs.readFileSync(base + "game.js", "utf8");
if (g.indexOf("const key = (o.tone || \"red\") + \"|\" + (o.icon || \"•\");") >= 0) {
  g = g.replace('const key = (o.tone || "red") + "|" + (o.icon || "•");',
    'const key = (o.tone || "red") + "|" + (o.icon || "•") + "|" + (o.region || o.zh || "");');
  /* 生成图里画国旗色带 + 地区名 */
  g = g.replace('  x.fillStyle = "rgba(255,255,255,.55)"; x.font = "600 9px sans-serif";\n  x.textAlign = "left"; x.fillText("PLAGUE CORP.", 8, 12);',
    '  const fc = o.flagColor || "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")";\n  x.fillStyle = fc; x.globalAlpha = 0.9; x.fillRect(0, H - 3, W, 3); x.globalAlpha = 1;\n  x.fillStyle = "rgba(255,255,255,.55)"; x.font = "600 9px sans-serif";\n  x.textAlign = "left"; x.fillText("PLAGUE CORP.", 8, 12);\n  if (o.region || o.zh) { x.font = "700 11px \'Microsoft YaHei\',sans-serif"; x.fillStyle = "rgba(255,255,255,.92)"; x.textAlign = "right"; x.fillText(o.zh || "", W - 16, 12); x.textAlign = "left"; }');
  fs.writeFileSync(base + "game.js", g, "utf8");
  console.log("art per-region");
}

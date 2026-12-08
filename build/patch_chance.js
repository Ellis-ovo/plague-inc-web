const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/engine.js";
let e = fs.readFileSync(p, "utf8");

/* 1) 概率表：五常 80% / 发达 20% / 热门 10% */
e = e.replace("const MAJOR_THRESH = { p5: 0.80, hot: 0.10, dev: 0.20 };",
              "const MAJOR_CHANCE = { p5: 0.80, dev: 0.20, hot: 0.10 };");

/* 2) 逻辑：每个国家在疫情开始后掷一次骰子，决定这一局它到底弹不弹 */
e = e.replace("    const T = MAJOR_THRESH[tier];",
`    if (frac > 0.05) {
      if (r.majorRoll === undefined) {
        r.majorRoll = Math.random() < MAJOR_CHANCE[tier] ? 1 : 0;
      }
      if (!r.majorRoll) return;
    } else return;`);
e = e.replace("    if (frac > T) {", "    if (frac > 0.10) {");
e = e.replace("    if (frac > Math.max(T, 0.32)) {", "    if (frac > 0.32) {");
e = e.replace("    if (deadFrac > 0.018 && frac > T) {", "    if (deadFrac > 0.018) {");
e = e.replace("    if (r.aware > 0.62 && frac > Math.max(T, 0.2)) {", "    if (r.aware > 0.62 && frac > 0.2) {");
e = e.replace("    if (frac > Math.max(T, 0.55) && s.day > 60) {", "    if (frac > 0.55 && s.day > 60) {");
e = e.replace("    const tier = majorTier(r);\n    if (!tier) return;",
              "    const tier = majorTier(r);\n    if (!tier) return;\n    if (r.majorRoll === 0) return;");
fs.writeFileSync(p, e, "utf8");
console.log("chance model applied");

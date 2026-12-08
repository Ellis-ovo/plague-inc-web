const fs = require("fs");
const p = "game.js";
let g = fs.readFileSync(p, "utf8");
const start = g.indexOf("function photoKey(ev) {");
if (start < 0) { console.log("MISS photoKey"); process.exit(1); }
const end = g.indexOf("\n}", start) + 2;
const fresh = `function photoKey(ev) {
  const T = ev.title || "";
  const X = T + (ev.text || "");
  const R = [
    ["president", /元首|总统|总理|首相|主席|最高领导人|确诊/],
    ["military",  /军方|军队|军管|接管|戒严|检查站|装甲车/],
    ["capital",   /首都|沦陷|封城/],
    ["medical",   /医院|医疗|病床|崩溃/],
    ["coexist",   /共存|复工|恢复|口罩/],
    ["cure",      /解药|疫苗|实验/],
    ["hotspot",   /聚集|集会|热区|人群/],
  ];
  for (let i = 0; i < R.length; i++) if (R[i][1].test(T)) return R[i][0];
  for (let i = 0; i < R.length; i++) if (R[i][1].test(X)) return R[i][0];
  return "news";
}`;
g = g.slice(0, start) + fresh + g.slice(end);
fs.writeFileSync(p, g, "utf8");
console.log("photoKey rewritten");

const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
let g = fs.readFileSync(base + "game.js", "utf8");

/* bug1: const c 被重新赋值 */
g = g.replace("  c = [sh(c[0]), sh(c[1]), sh(c[2])];", "  const cc = [sh(c[0]), sh(c[1]), sh(c[2])];\n  c = cc;");
if (g.indexOf("  const cc = [sh(") >= 0) {
  g = g.replace("  const fc = o.flagColor || \"rgb(\" + c[0] + \",\" + c[1] + \",\" + c[2] + \")\";",
                "  const fc = o.flagColor || \"rgb(\" + cc[0] + \",\" + cc[1] + \",\" + cc[2] + \")\";");
}

/* bug2: 触屏判定加 UA 兜底 */
g = g.replace(`  const touch = (navigator.maxTouchPoints || 0) > 0 ||
    (window.matchMedia && matchMedia("(pointer:coarse)").matches);`,
`  const touch = (navigator.maxTouchPoints || 0) > 0 ||
    (window.matchMedia && (matchMedia("(pointer:coarse)").matches || matchMedia("(any-pointer:coarse)").matches)) ||
    /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(navigator.userAgent);`);

fs.writeFileSync(base + "game.js", g, "utf8");
console.log("fixed");

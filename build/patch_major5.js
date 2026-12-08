const fs = require("fs");
let e = fs.readFileSync("engine.js", "utf8");
e = e.replace('      if (ev.mod) addMod(s, ev.mod);', '      if (ev.mod) addMod(s, ev.mod);\n      s.majorCount = (s.majorCount || 0) + 1;');
e = e.replace('function majorEvents(s, r, events) {', 'function majorEvents(s, r, events) {\n    if ((s.majorCount || 0) >= 22) return;');
e = e.replace("suppress: 0, r0: 0, dnaRate: 0,", "suppress: 0, r0: 0, dnaRate: 0, majorCount: 0,");
fs.writeFileSync("engine.js", e, "utf8");
let c = fs.readFileSync("style.css", "utf8");
c = c.replace(".maj-foot{display:flex;align-items:center;justify-content:space-between;gap:10px}",
  ".maj-foot{display:flex;align-items:center;justify-content:space-between;gap:8px}\n.maj-foot #majWhere{flex:1;min-width:0;line-height:1.5}\n.maj-foot .primary-btn{flex:0 0 auto;padding:8px 22px;white-space:nowrap}");
fs.writeFileSync("style.css", c, "utf8");
console.log("ok");

const fs = require("fs");
let g = fs.readFileSync("game.js", "utf8");
const start = g.indexOf('  const tags = (E.regionTags ? E.regionTags(r) : []);');
const end = g.indexOf('}\nfunction climateName', start);
if (start < 0 || end < 0) { console.log("MISS block"); process.exit(1); }
const block = g.slice(start, end);
const repl = '  const tagEl = $("rcTags");\n  if (tagEl) { tagEl.hidden = true; tagEl.innerHTML = ""; }\n';
g = g.slice(0, start) + repl + g.slice(end);
fs.writeFileSync("game.js", g, "utf8");
console.log("hidden ok");

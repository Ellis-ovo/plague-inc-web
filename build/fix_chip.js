const fs = require("fs");
let g = fs.readFileSync("game.js", "utf8");
const oldS = `    const tt = r.trait || (E.regionTraitOf ? E.regionTraitOf(r.id) : null);
    let html = tt`;
const newS = `    tagEl.style.cssText = "display:flex;flex-wrap:wrap;gap:5px;width:100%;margin:2px 0 7px";
    const tt = r.trait || (E.regionTraitOf ? E.regionTraitOf(r.id) : null);
    let html = tt`;
if (g.indexOf(oldS) < 0) { console.log("MISS style anchor"); process.exit(1); }
g = g.replace(oldS, newS);
fs.writeFileSync("game.js", g, "utf8");
console.log("inline style ok");

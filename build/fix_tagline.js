const fs = require("fs");
let g = fs.readFileSync("game.js", "utf8");
const oldR = `    (r.def.nb ? r.def.nb.length : 0) + " 个邻国";`;
const newR = `    (r.def.nb ? r.def.nb.length : 0) + " 个邻国" +
    ((r.trait || (E.regionTraitOf && E.regionTraitOf(r.id)))
      ? ' · <b class="rct"><span title="' + esc(((r.trait || E.regionTraitOf(r.id)).d || "")) + '">' +
        esc((r.trait || E.regionTraitOf(r.id)).i + " " + (r.trait || E.regionTraitOf(r.id)).n) + "</span></b>"
      : "");`;
if (g.indexOf(oldR) < 0) { console.log("MISS rcTag"); process.exit(1); }
g = g.replace(oldR, newR);
g = g.replace('  $("rcTag").textContent =', '  $("rcTag").innerHTML =');
fs.writeFileSync("game.js", g, "utf8");
console.log("rcTag patched");

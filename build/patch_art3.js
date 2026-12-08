const fs = require("fs");
let g = fs.readFileSync("game.js", "utf8");
const oldA = `  const thumb = o.art ? popArt(o.art) : '<img class="p-thumb" src="' + eventArt(o) + '" alt="">';`;
const newA = `  const thumb = '<img class="p-thumb" src="' + eventArt(o) + '" alt="">';`;
if (g.indexOf(oldA) < 0) { console.log("MISS"); process.exit(1); }
g = g.replace(oldA, newA);
fs.writeFileSync("game.js", g, "utf8");
console.log("ok");

const fs = require("fs");
let e = fs.readFileSync("engine.js", "utf8");
const oldA = `  function fallbackTrait(def) {
    const w = def.wealth || 0.5;
    const idx = w >= 0.72 ? 0 : w >= 0.42 ? 1 : 2;
    return TRAIT_FALLBACK[idx];
  }`;
const newA = `  function fallbackTrait(def) {
    const w = def.wealth || 1;
    const hh = def.health != null ? def.health : 1;
    const idx = w >= 3 || hh >= 4 ? 0 : hh >= 2 ? 1 : 2;
    return TRAIT_FALLBACK[idx];
  }`;
if (e.indexOf(oldA) < 0) { console.log("MISS"); process.exit(1); }
e = e.replace(oldA, newA);
fs.writeFileSync("engine.js", e, "utf8");
console.log("ok");

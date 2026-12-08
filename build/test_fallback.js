const fs = require("fs"), vm = require("vm");
const ctx = { console, Math, performance: { now: () => Date.now() } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync("map-data.js", "utf8"), ctx);
vm.runInContext(fs.readFileSync("engine.js", "utf8") + "\nglobalThis.__E = Engine; globalThis.__R = REGION_DEFS;", ctx);
const E = ctx.__E, R = ctx.__R;
const s = E.create({ difficulty: "normal", pathogen: "bacteria", origin: "India", genes: [] });
const noTrait = s.regions.filter(r => !r.trait);
console.log("regions without ANY trait:", noTrait.length);
["Peru", "Albania", "Nepal", "Chad", "Luxembourg"].forEach(id => {
  const r = s.regions.find(x => x.id === id);
  if (r) console.log(id, "->", r.trait && (r.trait.i + r.trait.n), "h=" + r.tH, "cr=" + r.tCr);
});

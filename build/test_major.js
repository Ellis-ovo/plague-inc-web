const fs = require("fs"), vm = require("vm");
const ctx = { console, Math };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync("map-data.js", "utf8"), ctx);
vm.runInContext(fs.readFileSync("engine.js", "utf8") + "\nglobalThis.__E = Engine;", ctx);
const E = ctx.__E;
const s = E.create({ difficulty: "normal", pathogen: "bacteria", origin: "United States of America", genes: [] });
s.autoChoice = true;
const majors = [];
for (let d = 0; d < 160 && s.status === "playing"; d++) {
  const ev = E.tick(s, 1);
  for (const x of ev) { if (x.kind === "dilemma") E.chooseDilemma(s, 0); if (x.kind === "major") majors.push(x.day + " " + x.title); }
}
console.log("majors:", majors.length);
majors.slice(0, 8).forEach(t => console.log(" -", t));
console.log("mods:", s.mods.length, s.mods.map(m => m.id).join(","));

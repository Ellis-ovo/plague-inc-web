const fs = require("fs"), vm = require("vm"), path = require("path");
const root = path.join(__dirname, "..");
const src = fs.readFileSync(path.join(root, "map-data.js"), "utf8") + "\n" +
  fs.readFileSync(path.join(root, "engine.js"), "utf8") + "\nglobalThis.__E=Engine;";
const ctx = { console, Math, JSON, Date }; vm.createContext(ctx);
vm.runInContext(src, ctx, { filename: "b.js" });
const E = ctx.__E;
const argv = process.argv.slice(2);
const pathogen = argv[0] || "bacteria", origin = argv[1] || "India", diff = argv[2] || "normal";

function choose(s) {
  const infectedFrac = s.infected / s.pop;
  const kill = infectedFrac > 0.30 || (s.day > 150 && s.cure > 55);
  const tryList = (list) => {
    for (const id of list) {
      const c = E.nextCost(s, id);
      if (c != null && s.dna >= c) return id;
    }
    return null;
  };
  if (!kill) {
    const id = tryList(["air", "water", "rodent", "blood", "insect", "bird", "heat", "cold"]);
    if (id) return id;
    for (const id2 of ["drug", "stealth", "stabil"]) {
      const c = E.nextCost(s, id2);
      if (c != null && s.dna >= c && (s.cure > 25 || id2 === "stealth")) return id2;
    }
    // fallback: cheapest available
    let best = null;
    for (const t of E.TRAITS) {
      const c = E.nextCost(s, t.id);
      if (c == null) continue;
      if (!best || c < best.c) best = { id: t.id, c };
    }
    return best && s.dna >= best.c ? best.id : null;
  }
  return tryList(["total", "necrosis", "organ", "pneumonia", "immune", "drug", "stabil", "stealth", "heat", "cold"]);
}

const s = E.create({ pathogen, difficulty: diff, origin });
for (let d = 1; d <= 900 && s.status === "playing"; d++) {
  s.dna += 0.29;
  for (let k = 0; k < 3; k++) {
    const id = choose(s);
    if (!id) break;
    if (!E.buy(s, id).ok) break;
  }
  E.tick(s, 1);
  if (d % 20 === 0 || d === 1) {
    console.log(`d${String(d).padStart(3)} inf ${(s.infected / s.pop * 100).toFixed(1).padStart(5)}% dead ${(s.dead / s.pop * 100).toFixed(1).padStart(5)}% cure ${s.cure.toFixed(0).padStart(3)} (${s.cureRate.toFixed(3)}%/d) dna ${s.dna.toFixed(0).padStart(3)} tr ${Object.values(s.owned).reduce((a, b) => a + b, 0)} cty ${String(s.infectedCountries).padStart(2)} sev ${s.stats.sev.toFixed(2)} leth ${s.stats.leth.toFixed(2)} resp5 ${s.regions.filter(r => r.resp >= 5).length}`);
  }
}
console.log(s.status, s.day, "cure", s.cure.toFixed(1), "dead%", (s.dead / s.pop * 100).toFixed(1));

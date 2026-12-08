const fs = require("fs");
const vm = require("vm");
const path = require("path");
const root = path.join(__dirname, "..");
const src =
  fs.readFileSync(path.join(root, "map-data.js"), "utf8") + "\n" +
  fs.readFileSync(path.join(root, "engine.js"), "utf8") + "\n" +
  "globalThis.__E = Engine;";
const ctx = { console, Math, JSON, Date };
vm.createContext(ctx);
vm.runInContext(src, ctx, { filename: "bundle.js" });
const E = ctx.__E;

function buyable(s, id) {
  const c = E.canBuy(s, id);
  return c && c.ok ? { t: E.TRAIT_MAP[id], c: c.cost } : null;
}

function firstOk(s, list) {
  for (const id of list) {
    const b = buyable(s, id);
    if (b) return b;
  }
  return null;
}

// 传播优先，但保证不把 DNA 全砸在传播上：留 8 点预算给症状
function pickSmart(s) {
  const infFrac = s.infected / s.pop;
  const kill = infFrac > 0.30 || (s.day > 170 && s.cure > 60);
  if (!kill) {
    const spread = ["air", "water", "insect", "rodent", "bird", "blood", "heat", "cold", "stabil", "stealth"];
    const b = firstOk(s, spread);
    if (b && s.dna < b.c + 8) return firstOk(s, ["cough", "fever", "stealth"]) || b;
    return b || firstOk(s, ["cough", "fever", "vomit", "diarrhea"]);
  }
  return firstOk(s, ["total", "necrosis", "organ", "pneumonia", "immune", "cough", "fever", "vomit", "diarrhea", "drug", "stabil", "stealth", "heat", "cold"]);
}

function pickNaive(s) {
  let best = null;
  for (const t of E.TRAITS) {
    const c = E.canBuy(s, t.id);
    if (!c || !c.ok) continue;
    if (!best || c.cost < best.c) best = { t, c: c.cost };
  }
  return best;
}

function pickLethal(s) {
  return firstOk(s, ["total", "necrosis", "organ", "pneumonia", "immune", "fever", "cough", "rash",
    "air", "heat", "cold", "drug", "water", "blood"]) || pickNaive(s);
}

const POLICIES = { smart: pickSmart, naive: pickNaive, lethal: pickLethal };

const GENE_SETS = {
  none: [],
  dna: ["gDna", "gInf", "gAir"],
  heat: ["gHeat", "gInf", "gTravel" === undefined ? "gAir" : "gAir"],
  stew: ["gStealth", "gDrug", "gDna"],
};

function run(pathogen, diff, policy, origin, genes, maxDay = 1400) {
  const s = E.create({ pathogen, difficulty: diff, origin, genes });
  while (s.status === "playing" && s.day < maxDay) {
    if (s.pendingDilemma) E.chooseDilemma(s, 0);
    for (let k = 0; k < 6; k++) {
      const b = policy(s);
      if (!b) break;
      if (!E.buy(s, b.t.id).ok) break;
    }
    E.tick(s, 1);
  }
  return { status: s.status, day: s.day, cure: s.cure, dead: s.dead / s.pop, inf: s.infected / s.pop };
}

const args = process.argv.slice(2);
const mode = args[0] || "normal";
const N = Number(args[1] || 12);
const polName = args[2] || "smart";
const geneName = args[3] || "none";
const genes = GENE_SETS[geneName] || [];
const policy = POLICIES[polName] || pickSmart;
const diffs = mode === "all" ? ["easy", "normal", "hard"] : [mode];
const pathogens = ["bacteria", "virus", "fungus", "parasite"];
const origins = ["India", "China", "USA", "Brazil", "Nigeria", "Egypt"];

for (const p of pathogens) {
  for (const d of diffs) {
    const res = [];
    for (let i = 0; i < N; i++) res.push(run(p, d, policy, origins[i % origins.length], genes));
    const wins = res.filter((r) => r.status === "win");
    const days = res.map((r) => r.day).sort((a, b) => a - b);
    const med = days[Math.floor(days.length / 2)];
    console.log(
      `${p.padEnd(9)} ${d.padEnd(6)} [${polName}/${geneName}] win ${String(wins.length + "/" + N).padEnd(6)}` +
      ` medianDay ${med} avgCure ${Math.round(res.reduce((a, b) => a + b.cure, 0) / N)}` +
      ` avgDead ${Math.round((res.reduce((a, b) => a + b.dead, 0) / N) * 100)}`
    );
  }
}

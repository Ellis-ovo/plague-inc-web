const fs = require("fs"), vm = require("vm");
const ctx = { window: {}, console };
vm.createContext(ctx);
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
vm.runInContext(fs.readFileSync(base + "map-data.js", "utf8") + "\nglobalThis.__R = REGION_DEFS;", ctx);
vm.runInContext(fs.readFileSync(base + "engine.js", "utf8") + "\nglobalThis.__E = Engine;", ctx);
const E = ctx.__E, R = ctx.__R;
const s = E.create({ pathogen: "bacteria", difficulty: "normal", origin: "China", genes: ["gDna", "gInf", "gTravel"] });
const cnt = {}; let majors = 0;
const order = ["air", "water", "cold", "heat", "insect", "drug", "cough", "fever", "vomit", "diarrhea", "pneumonia", "immune", "organ", "total"];
for (let i = 0; i < 1400 && s.status === "playing"; i++) {
  const evs = E.tick(s, 0.25) || [];
  for (const ev of evs) if (ev.kind === "major") { majors++; cnt[ev.region || "?"] = (cnt[ev.region || "?"] || 0) + 1; }
  if (s.pendingDilemma) E.chooseDilemma(s, 0);
  if (i % 36 === 0) for (const id of order) { const r = E.canBuy(s, id); if (r.ok) E.buy(s, id); }
}
const near = R.filter(r => cnt[r.id]);
console.log(JSON.stringify({ day: Math.round(s.day), majors, countries: near.map(r => r.zh + ":" + cnt[r.id]).slice(0, 24) }, null, 1));

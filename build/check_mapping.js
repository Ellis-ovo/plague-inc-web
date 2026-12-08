const fs = require("fs"), vm = require("vm");
const ctx = { console, Math, Date, JSON, isNaN, parseFloat };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync("map-data.js", "utf8") + "\n" + fs.readFileSync("engine.js", "utf8") +
  "\n;globalThis.__E = Engine; globalThis.__R = REGION_DEFS;", ctx);
const E = ctx.__E;

function photoKey(ev) {
  const t = (ev.title || "") + (ev.text || "");
  if (/元首|总统|首相|主席|确诊/.test(t)) return "president";
  if (/首都|沦陷|封城|宵禁/.test(t)) return "capital";
  if (/医院|医疗|病床|崩溃/.test(t)) return "medical";
  if (/军|接管|戒严|检查站/.test(t)) return "military";
  if (/共存|复工|恢复|口罩/.test(t)) return "coexist";
  if (/解药|疫苗|实验/.test(t)) return "cure";
  if (/聚集|集会|热区|人群/.test(t)) return "hotspot";
  return "news";
}

const s = E.create({ pathogen: "bacteria", difficulty: "normal", origin: "India", genes: ["gDna","gInf","gTravel"] });
const seen = new Map();
for (let i = 0; i < 4000 && s.status === "playing"; i++) {
  const evs = E.tick(s, 0.25);
  if (s.pendingDilemma) E.chooseDilemma(s, 0);
  for (const ev of evs || []) {
    if (ev.kind !== "major") continue;
    const k = photoKey(ev);
    const key = ev.title + " => " + k;
    if (!seen.has(key)) seen.set(key, { title: ev.title, text: (ev.text||"").slice(0, 40), key: k });
  }
}
const rows = [...seen.values()];
console.log(rows.map(r => `${r.key.padEnd(10)} | ${r.title} | ${r.text}`).join("\n"));

const fs = require("fs"), vm = require("vm");
const ctx = { console, Math, performance: { now: () => Date.now() } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync("map-data.js", "utf8"), ctx);
vm.runInContext(fs.readFileSync("engine.js", "utf8") + "\nglobalThis.__E = Engine; globalThis.__R = REGION_DEFS;", ctx);
const E = ctx.__E, R = ctx.__R;
console.log("traits defined:", Object.keys(E.REGION_TRAITS).length, "regions:", R.length);
const missing = R.filter(r => !E.REGION_TRAITS[r.id]).length;
console.log("regions without trait:", missing);
// 打开 autoChoice 并跑 200 天
const out = {};
for (const path of ["bacteria", "virus", "fungus"]) {
  const s = E.create({ difficulty: "normal", pathogen: path, origin: "India", genes: ["gInf", "gDna", "gAir"] });
  s.autoChoice = true;
  const bad = [];
  for (let d = 0; d < 200 && s.status === "playing"; d++) {
    const ev = E.tick(s, 1);
    for (const e of ev) if (e.kind === "dilemma") E.chooseDilemma(s, 0);
    if (!isFinite(s.infected) || !isFinite(s.dead) || !isFinite(s.cure)) { bad.push(s.day); break; }
  }
  out[path] = { day: s.day, inf: +(s.infected / 1e8).toFixed(2), dead: +(s.dead / 1e8).toFixed(2), cure: +s.cure.toFixed(1), status: s.status, bad };
}
console.log(JSON.stringify(out, null, 1));
const s = E.create({ difficulty: "normal", pathogen: "bacteria", origin: "China", genes: [] });
const cn = s.regions.find(r => r.id === "China"), kp = s.regions.find(r => r.id === "North Korea"), nz = s.regions.find(r => r.id === "New Zealand");
console.log("China", cn.trait && cn.trait.n, cn.tAw, cn.tCap, cn.tS);
console.log("DPRK", kp.trait && kp.trait.n, kp.tAir, kp.tSea);
console.log("NZ", nz.trait && nz.trait.n, nz.tAir);

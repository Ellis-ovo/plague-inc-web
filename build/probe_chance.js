const fs=require("fs"),vm=require("vm");const ctx={window:{},console};vm.createContext(ctx);
const Base="C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
vm.runInContext(fs.readFileSync(Base+"map-data.js","utf8")+"\nglobalThis.__R=REGION_DEFS;",ctx);
vm.runInContext(fs.readFileSync(Base+"engine.js","utf8")+"\nglobalThis.__E=Engine;",ctx);
const E=ctx.__E;let hits=0,tot=0;
for(let g=0;g<6;g++){const s=E.create({pathogen:"bacteria",difficulty:"normal",origin:"China",genes:["gDna","gInf","gTravel"]});
 const order=["air","water","cold","heat","insect","drug","cough","fever","vomit","diarrhea","pneumonia","immune","organ","total"];
 let n=0;for(let i=0;i<1400&&s.status==="playing";i++){const evs=E.tick(s,0.25)||[];for(const ev of evs)if(ev.kind==="major")n++;
  if(s.pendingDilemma)E.chooseDilemma(s,0);if(i%36===0)for(const id of order){const r=E.canBuy(s,id);if(r.ok)E.buy(s,id);}}
 hits+=n;tot++;}
console.log(JSON.stringify({runs:tot,avgMajors:+(hits/tot).toFixed(1)}));

const fs = require("fs");
let s = fs.readFileSync("build/cdp_pick3.js", "utf8");
s = s.replace('const d = REGION_DEFS.find(x => x.id === "Brazil");', 'const d = REGION_DEFS.find(x => x.id === (window.__TGT || "India"));');
s = s.replace('await sleep(3200);', 'await sleep(3200);\n  await send("Runtime.evaluate", { expression: `window.__TGT = "Nigeria"` });');
s = s.replace('const P = pos.value;', 'const P = pos.value; console.log("pos", JSON.stringify(P));');
fs.writeFileSync("build/cdp_pick4.js", s, "utf8");
console.log("ok");

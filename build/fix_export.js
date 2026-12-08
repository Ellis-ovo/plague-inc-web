const fs = require("fs");
const p = "engine.js";
let s = fs.readFileSync(p, "utf8");
s = s.replace("    useOp, chooseDilemma, score, fmtShort, revive, regionTags,",
              "    useOp, chooseDilemma, score, fmtShort, revive, regionTags,\n    REGION_TRAITS, regionTraitOf,");
s = s.replace("  function applyTraits(regions) {",
              "  function regionTraitOf(id) { return REGION_TRAITS[id] || null; }\n\n  function applyTraits(regions) {");
fs.writeFileSync(p, s, "utf8");
console.log("export ok", /REGION_TRAITS, regionTraitOf/.test(s));

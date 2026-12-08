const fs = require("fs");
let c = fs.readFileSync("style.css", "utf8");
const m = "/* ==== ROT-FIX-2 ==== */";
if (c.indexOf(m) < 0) {
  c += `
${m}
@media (max-width:920px){
  #app.rot{display:grid!important;grid-template-rows:38px 46px minmax(0,1fr)!important;
    height:100vw!important;width:100vh!important;max-height:none!important;max-width:none!important}
  #app.rot #statbar{height:46px!important;min-height:46px!important;max-height:46px!important;
    grid-auto-rows:46px!important;align-items:stretch!important;overflow:hidden!important;display:grid!important}
  #app.rot #stage{height:calc(100vw - 84px)!important;min-height:0!important;overflow:hidden!important}
}
`;
  fs.writeFileSync("style.css", c, "utf8");
  console.log("rot fix2 appended");
} else console.log("already");

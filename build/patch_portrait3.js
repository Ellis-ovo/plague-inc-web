const fs = require("fs");
let c = fs.readFileSync("style.css", "utf8");
const m = "/* ==== PORTRAIT FIX-3 ==== */";
if (c.indexOf(m) < 0) {
  c += `
${m}
@media (max-width:760px) and (orientation:portrait){
  #statusChip{display:none!important}
  #topbar{justify-content:space-between!important}
  .daybox{flex:0 0 auto!important;gap:2px!important}
  .daybox b{font-size:15px!important}
  .daybox span{font-size:9.5px!important}
  #topbar .spds,.spds{flex:0 0 auto!important;gap:3px!important}
  #btnRotate{display:none!important}
}
`;
  fs.writeFileSync("style.css", c, "utf8");
  console.log("portrait fix3 appended");
} else console.log("already");

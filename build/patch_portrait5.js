const fs = require("fs");
let c = fs.readFileSync("style.css", "utf8");
const m = "/* ==== PORTRAIT FIX-5 ==== */";
if (c.indexOf(m) < 0) {
  c += `
${m}
@media (max-width:760px) and (orientation:portrait){
  .brand .b-name,.brand .b-sub,.brand .b-title{display:none!important}
  .brand{flex:0 0 auto!important;margin-right:2px!important}
  .daybox{margin-right:auto!important;flex:0 0 auto!important}
  .daybox b{font-size:14px!important}
  #topbar .spdrow, #topbar .spds{flex:0 0 auto!important;margin-left:auto!important}
}
`;
  fs.writeFileSync("style.css", c, "utf8");
  console.log("fix5");
} else console.log("already");

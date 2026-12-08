const fs = require("fs");
let c = fs.readFileSync("style.css", "utf8");
const m = "/* ==== PORTRAIT FIX-4 ==== */";
if (c.indexOf(m) < 0) {
  c += `
${m}
@media (max-width:760px) and (orientation:portrait){
  #app{grid-template-rows:46px 68px minmax(0,1fr)!important}
  #topbar{height:46px!important;padding:0 6px!important;gap:3px!important;align-items:center!important}
  .brand{gap:5px!important;flex:0 0 auto!important}
  .brand .b-mark{width:26px!important;height:26px!important;font-size:14px!important}
  .brand .b-name{font-size:12.5px!important;letter-spacing:0!important}
  .daybox{flex:0 0 auto!important;gap:2px!important;white-space:nowrap!important}
  .daybox b{font-size:14px!important;line-height:1!important}
  .daybox span{font-size:9px!important}
  .spd{padding:3px 5px!important;font-size:9.5px!important;min-width:0!important;flex:0 0 auto!important}
  #btnSound{width:30px!important;height:30px!important;padding:0!important;font-size:13px!important;flex:0 0 auto!important}
  #btnRestart{width:30px!important;height:30px!important;padding:0!important;font-size:0!important;
    display:flex!important;align-items:center!important;justify-content:center!important;
    overflow:hidden!important;white-space:nowrap!important;flex:0 0 auto!important}
  #btnRestart::after{content:"↻";font-size:15px!important;line-height:1!important}
  #statbar{grid-auto-rows:34px!important;height:68px!important;min-height:68px!important;max-height:68px!important}
  .stat{padding:2px 7px!important}
  .stat .sl{font-size:7.5px!important}
  .stat .sv{font-size:13.5px!important}
}
`;
  fs.writeFileSync("style.css", c, "utf8");
  console.log("portrait fix4 appended");
} else console.log("already");

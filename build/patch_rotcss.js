const fs = require("fs");
let c = fs.readFileSync("style.css", "utf8");
const marker = "/* ==== ROT-PHONE FINAL ==== */";
if (c.indexOf(marker) < 0) {
  c += `
${marker}
@media (max-width:920px){
  #app.rot{overflow:hidden!important}
  #app.rot #topbar{height:38px!important;padding:0 8px!important;gap:6px!important;min-height:0!important}
  #app.rot .brand{gap:6px!important}
  #app.rot .brand .b-sub{display:none!important}
  #app.rot .brand .b-mark{width:24px!important;height:24px!important;font-size:13px!important}
  #app.rot .brand .b-name{font-size:13px!important;letter-spacing:0!important}
  #app.rot .daybox b{font-size:14px!important}
  #app.rot .mini-row{display:none!important}
  #app.rot .spd{font-size:10px!important;padding:3px 7px!important}

  #app.rot #statbar{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;
    grid-auto-rows:46px!important;height:46px!important;min-height:0!important;height:auto!important;align-items:stretch!important}
  #app.rot .stat{display:flex!important;flex-direction:column!important;justify-content:center!important;
    padding:2px 6px!important;min-height:0!important;overflow:hidden!important}
  #app.rot .stat .sl{font-size:7.5px!important;margin:0 0 1px!important;line-height:1.1!important;letter-spacing:0!important}
  #app.rot .stat .sv{font-size:12.5px!important;line-height:1.05!important}
  #app.rot .stat .ss,#app.rot .stat .bar,#app.rot .stat .sb,#app.rot .stat .prog{display:none!important}

  #app.rot #stage{display:grid!important;grid-template-columns:minmax(0,1fr) 272px!important;
    grid-template-rows:minmax(0,1fr)!important;min-height:0!important;height:100%!important}
  #app.rot #mapWrap{min-height:0!important;height:100%!important}
  #app.rot #panel{display:flex!important;flex-direction:column!important;min-height:0!important;overflow:hidden!important;width:272px!important}
  #app.rot .panel-head{display:none!important}
  #app.rot .tabs{display:flex!important;flex-direction:row!important;gap:4px!important;padding:6px 8px!important}
  #app.rot .tab{font-size:11px!important;padding:5px 4px!important}
  #app.rot #catSeg{display:flex!important;padding:4px 8px!important;gap:4px!important}
  #app.rot .seg{font-size:10.5px!important;padding:4px 6px!important}
  #app.rot #traitList,#app.rot #opList,#app.rot #ctyList,#app.rot .pane{overflow-y:auto!important;min-height:0!important;flex:1 1 auto!important}
  #app.rot .trait{padding:6px 8px!important;gap:7px!important}
  #app.rot .trait .tn2{font-size:11.5px!important}
  #app.rot .trait .td2,#app.rot .trait .th2{font-size:9.5px!important;line-height:1.4!important}
  #app.rot .t-cost{font-size:10px!important;padding:3px 6px!important}
  #app.rot .panel-foot{display:none!important}

  #app.rot #pops{left:8px!important;top:8px!important;width:min(50%,340px)!important;max-width:340px!important;gap:5px!important}
  #app.rot .pop{padding:5px 7px!important;gap:7px!important;border-radius:9px!important}
  #app.rot .pop .p-thumb{width:46px!important;height:32px!important}
  #app.rot .pop .p-ico{width:22px!important;height:22px!important}
  #app.rot .pop .p-title{font-size:10.5px!important}
  #app.rot .pop .p-text{font-size:9.5px!important;line-height:1.35!important}
  #app.rot #chips{display:none!important}
  #app.rot #mapCtl{right:6px!important;gap:4px!important}
  #app.rot #mapCtl button{width:26px!important;height:26px!important;font-size:12px!important}
  #app.rot #pausedTag{bottom:6px!important;font-size:9.5px!important;padding:3px 10px!important}
  #app.rot #regionCard{width:min(74%,300px)!important;max-height:calc(100% - 16px)!important;overflow-y:auto!important}
}
`;
  fs.writeFileSync("style.css", c, "utf8");
  console.log("rot css appended");
} else console.log("already");

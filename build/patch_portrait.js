const fs = require("fs");
let c = fs.readFileSync("style.css", "utf8");
const m = "/* ==== PORTRAIT FINAL ==== */";
if (c.indexOf(m) < 0) {
  c += `
${m}
@media (max-width:760px) and (orientation:portrait){
  #app{display:grid!important;grid-template-rows:44px 64px minmax(0,1fr)!important;
    height:100dvh!important;max-height:100dvh!important;overflow:hidden!important}
  #topbar{height:44px!important;min-height:0!important;padding:0 8px!important;gap:5px!important}
  .brand .b-sub{display:none!important}
  .brand .b-name{font-size:13px!important}
  .brand .b-mark{width:24px!important;height:24px!important;font-size:13px!important}
  .daybox b{font-size:14px!important}
  .mini-row{display:none!important}
  .spd{font-size:10px!important;padding:3px 7px!important}

  #statbar{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;
    grid-auto-rows:32px!important;height:64px!important;min-height:64px!important;max-height:64px!important;
    align-items:stretch!important;overflow:hidden!important}
  .stat{display:flex!important;flex-direction:column!important;justify-content:center!important;
    padding:1px 7px!important;min-height:0!important;overflow:hidden!important}
  .stat .sl{font-size:8px!important;margin:0 0 1px!important;line-height:1.05!important}
  .stat .sv{font-size:14px!important;line-height:1.02!important}
  .stat .ss,.stat .bar,.stat .sb,.stat .prog,.stat .mini{display:none!important}

  #stage{display:grid!important;grid-template-columns:minmax(0,1fr)!important;
    grid-template-rows:minmax(0,44%) minmax(0,56%)!important;min-height:0!important;overflow:hidden!important}
  #mapWrap{min-height:0!important;height:100%!important}
  #panel{width:auto!important;min-height:0!important;overflow:hidden!important;
    border-left:none!important;border-top:1px solid var(--line)!important;display:flex!important;flex-direction:column!important}
  .panel-head{display:none!important}
  .tabs{display:flex!important;flex-direction:row!important;gap:5px!important;padding:7px 10px 5px!important}
  .tab{font-size:12px!important;padding:6px 6px!important}
  #catSeg{display:flex!important;padding:4px 10px!important;gap:5px!important}
  .seg{font-size:11px!important;padding:5px 8px!important}
  #traitList,#opList,#ctyList,.pane{overflow-y:auto!important;min-height:0!important;flex:1 1 auto!important;
    -webkit-overflow-scrolling:touch!important}
  .trait{padding:8px 10px!important;gap:8px!important}
  .trait .tn2{font-size:12.5px!important}
  .trait .td2,.trait .th2{font-size:10px!important;line-height:1.45!important}
  .t-cost{font-size:11px!important;padding:4px 8px!important}
  .panel-foot{display:none!important}

  #feed,#legend,#chips,.map-hint{display:none!important}
  #pops{left:8px!important;right:8px!important;top:8px!important;width:auto!important;max-width:none!important;gap:5px!important}
  .pop{padding:6px 8px!important;gap:8px!important;border-radius:10px!important}
  .pop .p-thumb{width:44px!important;height:30px!important}
  .pop .p-title{font-size:11px!important}
  .pop .p-text{font-size:10px!important;line-height:1.4!important}
  #mapCtl{right:8px!important;gap:5px!important}
  #mapCtl button{width:28px!important;height:28px!important;font-size:13px!important}
  #pausedTag{bottom:6px!important;font-size:10px!important;padding:4px 10px!important}
  #regionCard{width:calc(100% - 24px)!important;max-width:340px!important;max-height:calc(100% - 16px)!important;overflow-y:auto!important}
  #startScreen{align-items:stretch!important;justify-content:flex-start!important;padding:0!important;background:linear-gradient(180deg,rgba(6,10,16,.2) 0%,rgba(6,10,16,.86) 42%,rgba(6,10,16,.97) 100%)!important}
  .start-card{width:auto!important;max-width:none!important;margin:44vh 10px 10px!important;
    max-height:calc(56vh - 14px)!important;border-radius:14px 14px 0 0!important}
  #pathogenGrid{grid-template-columns:repeat(2,1fr)!important;gap:6px!important}
  #geneGrid{grid-template-columns:repeat(2,1fr)!important;gap:6px!important}
  #diffRow{grid-template-columns:repeat(2,1fr)!important;gap:6px!important}
  .pcard,.gcard,.dcard{padding:7px 8px!important}
  .pcard .pd{font-size:9.5px!important;line-height:1.35!important}
  .start-head h1{font-size:20px!important}
  .end-card,#major .major-card{width:calc(100% - 24px)!important;max-width:420px!important}
}
`;
  fs.writeFileSync("style.css", c, "utf8");
  console.log("portrait css appended");
} else console.log("already");

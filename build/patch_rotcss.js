const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
let c = fs.readFileSync(base + "style.css", "utf8");
if (c.indexOf("/* ==== 横屏旋转模式 ==== */") < 0) {
  c += `

/* ==== 横屏旋转模式 ==== */
#app.rot{position:fixed;top:0;left:0;z-index:90;transform-origin:0 0;overflow:hidden;
  display:grid!important;grid-template-rows:46px 70px minmax(0,1fr)!important;max-width:none!important;max-height:none!important}
#app.rot #topbar{padding:0 10px!important;gap:8px}
#app.rot #statbar{grid-template-columns:repeat(6,minmax(0,1fr))!important;grid-auto-rows:auto!important;height:70px!important;min-height:0!important}
#app.rot .stat{padding:3px 8px!important;justify-content:center}
#app.rot .stat .sv{font-size:15px!important;line-height:1.1!important}
#app.rot .stat .sl{font-size:8px!important;margin-bottom:2px!important}
#app.rot #stage{grid-template-columns:minmax(0,1fr) 286px!important;grid-template-rows:minmax(0,1fr)!important}
#app.rot #panel{border-left:1px solid var(--line)!important;border-top:none!important;min-height:0;overflow:hidden}
#app.rot .mini-row{display:flex!important}
#app.rot #feed,#app.rot #legend,#app.rot .map-hint{display:none!important}
#app.rot #mapCtl{right:8px;top:50%;transform:translateY(-50%)}
#app.rot #startScreen{align-items:center!important;justify-content:flex-end!important;padding:10px 16px!important;
  background:linear-gradient(90deg,rgba(6,10,15,0) 0%,rgba(6,10,15,.05) 40%,rgba(6,10,15,.72) 62%,rgba(6,10,15,.92) 100%)!important}
#app.rot .start-card{width:min(430px,50%)!important;max-width:430px!important;max-height:calc(100% - 8px)!important;
  overflow-y:auto!important;padding:13px 15px!important;border-radius:14px}
#app.rot .start-head h1{font-size:19px!important}
#app.rot #pathogenGrid{grid-template-columns:repeat(3,1fr)!important;gap:6px!important}
#app.rot .pcard{padding:6px 7px!important}
#app.rot #geneGrid{grid-template-columns:repeat(3,1fr)!important;gap:6px!important}
#app.rot .gcard{padding:6px 7px!important}
#app.rot #diffRow{grid-template-columns:repeat(4,1fr)!important;gap:6px!important}
#app.rot .dcard{padding:6px 8px!important}
#app.rot .pcard .pd{font-size:9.5px!important;line-height:1.35!important}
#app.rot #pops{width:min(420px,56%)!important}
#app.rot .p-thumb{width:52px!important;height:36px!important}
#app.rot .rc-tag{font-size:9.5px!important}
`;
  fs.writeFileSync(base + "style.css", c, "utf8");
  console.log("rot css added");
}

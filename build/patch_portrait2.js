const fs = require("fs");
let c = fs.readFileSync("style.css", "utf8");
const m = "/* ==== PORTRAIT FIX-2 ==== */";
if (c.indexOf(m) < 0) {
  c += `
${m}
@media (max-width:760px) and (orientation:portrait){
  /* 顶栏：压缩，避免与速度按钮重叠 */
  #topbar{gap:4px!important;padding:0 6px!important;overflow:hidden!important}
  .daybox{min-width:0!important;gap:3px!important}
  .daybox .dl,.daybox .d-suffix{display:none!important}
  #statusChip{font-size:9.5px!important;padding:2px 7px!important;max-width:76px!important;overflow:hidden!important;white-space:nowrap!important}
  .spd{padding:3px 6px!important;font-size:10px!important}
  #btnSound,#btnRestart,#btnRotate{font-size:12px!important}
  /* 面板：恢复主页签，只隐藏副标题 */
  .panel-head{display:block!important}
  #panelSub{display:none!important}
  .panel-head h3{display:none!important}
  .tabs{padding:6px 8px 4px!important;gap:4px!important}
  .tab{font-size:11.5px!important;padding:5px 4px!important}
  #catSeg{padding:3px 8px 5px!important}
  .seg{font-size:10.5px!important;padding:4px 6px!important}
}
`;
  fs.writeFileSync("style.css", c, "utf8");
  console.log("portrait fix2 appended");
} else console.log("already");

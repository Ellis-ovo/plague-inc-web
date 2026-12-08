const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/style.css";
let css = fs.readFileSync(p, "utf8");
const before = css.length;
css = css.replace(/\uFEFF/g, "");
css = css.replace("#startScreen{justify-content:flex-end!important;align-items:stretch!important;padding:0!important;",
  "#startScreen{flex-direction:column!important;justify-content:flex-end!important;align-items:stretch!important;padding:0!important;");
// 手机端 grid 兜底：防止 aside 固定宽度把 stage 撑宽
css = css.replace("  #stage{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) minmax(196px,39vh)}",
  "  #stage{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr) minmax(196px,39vh)!important;min-width:0}\n  #app{min-width:0;max-width:100vw;overflow-x:hidden}\n  #topbar,#statbar,#stage,#panel{min-width:0}");
fs.writeFileSync(p, css, "utf8");
console.log("bom-removed", before - css.length, "len", css.length);

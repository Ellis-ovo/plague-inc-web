const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
let g = fs.readFileSync(base + "game.js", "utf8");
/* 不再自动旋转页面：交给浏览器自然方向 + 竖屏专属排版 */
g = g.replace("  setRot(isPortraitPhone());\n", "  /* 不强制旋转：竖屏用竖屏排版，横屏用横屏排版 */\n");
fs.writeFileSync(base + "game.js", g, "utf8");

let c = fs.readFileSync(base + "style.css", "utf8");
if (c.indexOf("/* ==== 手机横屏（自然方向）==== */") < 0) {
  c += `

/* ==== 手机横屏（自然方向）==== */
@media (orientation:landscape) and (max-height:520px){
  #app{grid-template-rows:44px 62px minmax(0,1fr)!important}
  #statbar{grid-template-columns:repeat(6,minmax(0,1fr))!important;grid-auto-rows:62px!important}
  .stat .sv{font-size:14px!important;line-height:1.05!important}
  .stat .sl{font-size:8px!important;margin-bottom:1px!important}
  #stage{grid-template-columns:minmax(0,1fr) 280px!important;grid-template-rows:minmax(0,1fr)!important}
  #panel{border-left:1px solid var(--line)!important;border-top:none!important}
  #feed,#legend,.map-hint{display:none!important}
  .mini-row{display:flex!important}
  #startScreen{align-items:center!important;justify-content:flex-end!important;padding:10px 14px!important}
  .start-card{width:min(420px,48%)!important;max-height:calc(100% - 8px)!important;overflow-y:auto!important;padding:12px 14px!important}
  .start-head h1{font-size:18px!important}
  #pathogenGrid{grid-template-columns:repeat(3,1fr)!important;gap:6px!important}
  #geneGrid{grid-template-columns:repeat(3,1fr)!important;gap:6px!important}
  #diffRow{grid-template-columns:repeat(4,1fr)!important;gap:6px!important}
}
`;
  fs.writeFileSync(base + "style.css", c, "utf8");
}
console.log("orientation layout added");

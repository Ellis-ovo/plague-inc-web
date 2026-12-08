const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
let css = fs.readFileSync(base + "style.css", "utf8");
// 删掉之前写错类名的手机端 stat 规则
const bad = /  #statbar\{grid-template-columns:repeat\(3,1fr\)!important[^\n]*\n  \.stat\{padding:3px 7px[^\n]*\n  \.stat \.sv\{font-size:14\.5px[^\n]*\n  \.stat \.sl\{font-size:8px[^\n]*\n/;
css = css.replace(bad, "");
css = css.replace(/  \.stat\{padding:4px 8px!important;gap:3px\}\n  \.stat:nth-child\(n\+4\)\{display:block!important\}\n  \.stat \.sl\{[^\n]*\n  \.stat \.sv\{[^\n]*\n  \.stat \.ss,\.stat \.bar\{display:none\}\n/,
`  #statbar{grid-template-columns:repeat(3,1fr)!important;grid-auto-rows:52px!important;height:auto!important;min-height:0}
  .stat{padding:4px 7px!important;overflow:hidden;justify-content:center;gap:0}
  .stat:nth-child(n+4){display:block!important}
  .stat-head{font-size:8.5px!important;letter-spacing:.5px;line-height:1.15;margin-bottom:2px}
  .stat-head .dot{width:5px;height:5px}
  .stat-main b{font-size:14.5px!important;line-height:1.05}
  .stat-sub{display:none!important}
`);
css = css.replace("  .legend{right:6px;bottom:6px;transform:scale(.82);transform-origin:bottom right}", "  .legend{display:none}");
fs.writeFileSync(base + "style.css", css, "utf8");
console.log("patched");

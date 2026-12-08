const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
let css = fs.readFileSync(base + "style.css", "utf8");
css = css.replace("  #statbar{grid-template-columns:repeat(3,1fr)!important;grid-auto-rows:48px!important;height:auto!important;min-height:0}",
  "  #statbar{grid-template-columns:repeat(3,1fr)!important;grid-auto-rows:58px!important;height:auto!important;min-height:0;align-items:stretch}");
css = css.replace("  .stat{padding:3px 7px!important;gap:1px;min-height:0}",
  "  .stat{padding:3px 7px!important;gap:1px;min-height:0;overflow:hidden;justify-content:center}");
css = css.replace("  .stat .sv{font-size:14px;line-height:1.15}", "  .stat .sv{font-size:14.5px;line-height:1.05}");
css = css.replace("  .stat .sl{font-size:8px;letter-spacing:.3px;line-height:1.2}",
  "  .stat .sl{font-size:8px;letter-spacing:.3px;line-height:1.1;margin-bottom:2px}");
css += "\n@media (max-width:440px){#statusChip{display:none!important}#topbar{gap:3px}.daybox b{font-size:14px}.daybox .dl{display:none}}\n";
fs.writeFileSync(base + "style.css", css, "utf8");

let s = fs.readFileSync(base + "build/cdp_mobile.js", "utf8");
s = s.replace("await ev(`document.getElementById('btnStart').click()`);",
  "await ev(`(() => { const g = document.querySelectorAll('#geneGrid .gcard'); g[0].click(); g[1].click(); g[2].click(); document.getElementById('btnStart').click(); })()`);");
fs.writeFileSync(base + "build/cdp_mobile.js", s, "utf8");
console.log("ok");

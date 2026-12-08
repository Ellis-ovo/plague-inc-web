const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
let css = fs.readFileSync(base + "style.css", "utf8");
css = css.replace("  #statbar{grid-template-columns:repeat(3,1fr);grid-auto-rows:53px}",
  "  #statbar{grid-template-columns:repeat(3,1fr)!important;grid-auto-rows:48px!important;height:auto!important;min-height:0}");
css = css.replace("  .stat{padding:4px 8px!important;gap:3px}",
  "  .stat{padding:3px 7px!important;gap:1px;min-height:0}");
css = css.replace("  .stat .sv{font-size:15px}", "  .stat .sv{font-size:14px;line-height:1.15}");
css = css.replace("  .stat .sl{font-size:8.5px;letter-spacing:.6px}", "  .stat .sl{font-size:8px;letter-spacing:.3px;line-height:1.2}");
fs.writeFileSync(base + "style.css", css, "utf8");
console.log("ok");

const fs = require("fs");
let c = fs.readFileSync("style.css", "utf8");
c = c.replace(".maj-foot .primary-btn{flex:0 0 auto;padding:8px 22px;white-space:nowrap}",
              ".maj-foot .primary-btn{flex:0 0 auto;width:auto!important;padding:9px 26px;white-space:nowrap;min-width:132px}");
fs.writeFileSync("style.css", c, "utf8");
console.log("foot btn fixed");

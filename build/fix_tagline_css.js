const fs = require("fs");
let c = fs.readFileSync("style.css", "utf8");
if (c.indexOf(".rct{") < 0) {
  c += "\n.rc-tag b.rct{color:#f2c15c;font-weight:600;border-bottom:1px dotted rgba(240,176,60,.55);cursor:help}\n";
  fs.writeFileSync("style.css", c, "utf8");
}
console.log("css ok");

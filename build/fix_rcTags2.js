const fs = require("fs");
let c = fs.readFileSync("style.css", "utf8");
c = c.replace(".rc-tags{display:flex;flex-wrap:wrap;gap:5px;margin:2px 0 7px}",
              ".rc-tags{display:flex;flex-wrap:wrap;gap:5px;margin:2px 0 7px;width:100%;grid-column:1/-1}");
fs.writeFileSync("style.css", c, "utf8");
console.log("ok");

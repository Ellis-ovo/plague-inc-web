const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/engine.js";
let e = fs.readFileSync(p, "utf8");
if (e.indexOf("const MAJOR_THRESH = { p5: 0.80") < 0) {
  e = e.replace("const MAJOR_THRESH = { p5: 0.03, hot: 0.10, dev: 0.20 };",
                "const MAJOR_THRESH = { p5: 0.80, hot: 0.10, dev: 0.20 };");
  fs.writeFileSync(p, e, "utf8");
  console.log("p5 -> 0.80");
}

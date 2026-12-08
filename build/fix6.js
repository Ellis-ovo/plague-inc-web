const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/style.css";
fs.writeFileSync(p, fs.readFileSync(p, "utf8").replace(/\uFEFF/g, ""), "utf8");
console.log("bom cleaned");

const fs = require("fs");
let g = fs.readFileSync("engine.js", "utf8");
const oldT = `text: "「" + meta.cap + "」总统府发布简短声明：" + meta.l + "的新冠检测呈阳性，现已转入地下掩体隔离。全国电视讲话被取消。",`;
const newT = `text: "「" + meta.cap + "」总统府发布简短声明：" + meta.l + "的新型病毒检测呈阳性，现已转入隔离区接受治疗。全国电视讲话被取消。",`;
if (g.indexOf(oldT) < 0) { console.log("MISS"); process.exit(1); }
g = g.replace(oldT, newT);
fs.writeFileSync("engine.js", g, "utf8");
console.log("wording updated");

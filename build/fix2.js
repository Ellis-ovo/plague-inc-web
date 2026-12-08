const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
let css = fs.readFileSync(base + "style.css", "utf8");
css = css.replace("#startScreen .start-card{width:100%!important;max-width:100%!important;max-height:62vh;margin:0!important;",
  "#startScreen .start-card{width:100%!important;max-width:100%!important;max-height:56vh!important;flex:0 0 auto!important;margin:0!important;");
fs.writeFileSync(base + "style.css", css, "utf8");
let g = fs.readFileSync(base + "game.js", "utf8");
g = g.replace("Globe.setOffset(narrow ? 0 : -C.cssW * 0.1, narrow ? -C.cssH * 0.14 : -6);",
  "Globe.setOffset(narrow ? 0 : -C.cssW * 0.1, narrow ? -C.cssH * 0.30 : -6);");
g = g.replace("Globe.setView(narrow ? 0.9 : 0.52, 0.24, narrow ? 1.0 : 0.96);",
  "Globe.setView(narrow ? 0.9 : 0.52, 0.22, narrow ? 0.9 : 0.96);");
fs.writeFileSync(base + "game.js", g, "utf8");
console.log("ok");

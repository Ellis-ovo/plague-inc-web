const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/style.css";
let css = fs.readFileSync(p, "utf8");
css = css.replace(`#app.rot{
  position:fixed;top:0;left:0;
  width:100vh;height:100vw;`, `#app.rot{
  position:fixed;top:0;left:0;
  width:100vh!important;height:100vw!important;max-width:none!important;max-height:none!important;`);
fs.writeFileSync(p, css, "utf8");
console.log(css.includes("max-width:none!important"));

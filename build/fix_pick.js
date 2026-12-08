const fs = require("fs");
let g = fs.readFileSync("game.js", "utf8");
g = g.replace(`  G.pickMode = true;
  G.hover = null;
  $("startScreen").classList.add("picking"); document.body.classList.add("picking");`,
`  G.pickMode = true;
  G.hover = null;
  $("startScreen").classList.add("picking");
  $("startScreen").style.display = "none";
  document.body.classList.add("picking");`);
g = g.replace(`  G.pickMode = false;
  G.hover = null;
  $("startScreen").classList.remove("picking"); document.body.classList.remove("picking");`,
`  G.pickMode = false;
  G.hover = null;
  $("startScreen").classList.remove("picking");
  $("startScreen").style.display = "";
  document.body.classList.remove("picking");`);
fs.writeFileSync("game.js", g, "utf8");

let c = fs.readFileSync("style.css", "utf8");
const m = "/* ==== PICK FIX ==== */";
if (c.indexOf(m) < 0) {
  c += `
${m}
#startScreen{pointer-events:none!important}
#startScreen .start-card{pointer-events:auto!important}
body.picking #startScreen{display:none!important}
`;
  fs.writeFileSync("style.css", c, "utf8");
}
console.log("pick fix ok");

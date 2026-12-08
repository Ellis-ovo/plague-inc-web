const fs = require("fs");
let g = fs.readFileSync("game.js", "utf8");
g = g.replace("window.__PLAGUE = { G, E, startGame, autoTest, selectRegion, setTab };",
              "window.__PLAGUE = { G, E, startGame, autoTest, selectRegion, setTab, handleEvent, nextMajor };");
fs.writeFileSync("game.js", g, "utf8");
let s = fs.readFileSync("build/cdp_major.js", "utf8");
s = s.replace(`      window.__majTest = fake;
      const evt = new CustomEvent("majortest");
      window.dispatchEvent(evt);`, `      window.__PLAGUE.handleEvent(fake);`);
fs.writeFileSync("build/cdp_major.js", s, "utf8");
console.log("ok");

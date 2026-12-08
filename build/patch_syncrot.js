const fs = require("fs");
let g = fs.readFileSync("game.js", "utf8");
if (g.indexOf("syncRot();   /* 启动即判定 */") < 0) {
  g = g.replace(`  window.addEventListener("orientationchange", syncRot);`,
`  window.addEventListener("orientationchange", syncRot);
  setTimeout(syncRot, 60); syncRot();   /* 启动即判定 */`);
  fs.writeFileSync("game.js", g, "utf8");
  console.log("syncRot boot added");
} else console.log("already");

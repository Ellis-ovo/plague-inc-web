const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/game.js";
let g = fs.readFileSync(p, "utf8");
/* 图库域名在部分网络不可达：改成同域本地图优先，远程仅作备选 */
g = g.replace(/const ART_PHOTOS = \{[\s\S]*?\n\};/,
`const ART_PHOTOS = {
  president: "img/president.jpg",
  capital:   "img/capital.jpg",
  medical:   "img/medical.jpg",
  military:  "img/military.jpg",
  coexist:   "img/coexist.jpg",
  cure:      "img/cure.jpg",
  hotspot:   "img/hotspot.jpg",
  news:      "img/news.jpg",
};`);
fs.writeFileSync(p, g, "utf8");
console.log("local img/ paths set");

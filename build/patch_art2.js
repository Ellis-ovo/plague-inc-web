const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
let g = fs.readFileSync(base + "game.js", "utf8");
if (g.indexOf("function eventArt(") >= 0) { console.log("already"); process.exit(0); }

/* 1) 生成器：所有普通弹窗的缩略图 */
const art = `
/* ---------------- 普通事件的程序化缩略图 ---------------- */
const TONE_RGB = { red: [200, 40, 52], amber: [214, 150, 44], gold: [224, 176, 64], blue: [60, 120, 200], green: [46, 160, 110], purple: [140, 90, 200], cyan: [60, 170, 190] };
function eventArt(o) {
  const key = (o.tone || "red") + "|" + (o.icon || "•");
  G.artCache = G.artCache || {};
  if (G.artCache[key]) return G.artCache[key];
  const W = 320, H = 168;
  const cv = document.createElement("canvas");
  cv.width = W * 2; cv.height = H * 2;
  const x = cv.getContext("2d");
  x.scale(2, 2);
  const c = TONE_RGB[o.tone] || TONE_RGB.red;
  const bg = x.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "rgb(16,12,16)");
  bg.addColorStop(1, "rgba(" + c[0] + "," + c[1] + "," + c[2] + ",.38)");
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  const gl = x.createRadialGradient(W * 0.5, H * 0.55, 6, W * 0.5, H * 0.55, W * 0.55);
  gl.addColorStop(0, "rgba(" + c[0] + "," + c[1] + "," + c[2] + ",.55)");
  gl.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = gl; x.fillRect(0, 0, W, H);
  let seed = 0;
  const src = (o.title || o.text || key);
  for (let i = 0; i < src.length; i++) seed = (seed * 31 + src.charCodeAt(i)) % 9973;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 14; i++) {
    const w = 10 + rnd() * 22, bx = (i / 14) * W + rnd() * 6, bh = 18 + rnd() * 62;
    x.fillStyle = "rgba(6,4,8,.8)";
    x.fillRect(bx, H - bh, w, bh);
  }
  x.font = "46px serif"; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillStyle = "#fff"; x.globalAlpha = 0.96;
  x.fillText(o.icon || "•", W / 2, H * 0.5);
  x.globalAlpha = 1;
  x.fillStyle = "rgba(255,255,255,.55)"; x.font = "600 9px sans-serif";
  x.textAlign = "left"; x.fillText("PLAGUE CORP.", 8, 12);
  x.fillStyle = "rgba(255,70,70,.95)";
  x.beginPath(); x.arc(W - 10, 9, 3, 0, Math.PI * 2); x.fill();
  const url = cv.toDataURL("image/png");
  G.artCache[key] = url;
  return url;
}
`;
g = g.replace("function pushPop(o) {", art + "\nfunction pushPop(o) {");

/* 2) 用图片替换/补充图标 */
const oldA = `  p.innerHTML =
    popArt(o.art) +
    (o.art ? "" : '<div class="p-ico">' + (o.icon || "•") + "</div>") +`;
const newA = `  const thumb = o.art ? popArt(o.art) : '<img class="p-thumb" src="' + eventArt(o) + '" alt="">';
  p.innerHTML =
    thumb +`;
if (g.indexOf(oldA) < 0) { console.log("MISS innerHTML anchor"); process.exit(1); }
g = g.replace(oldA, newA);

fs.writeFileSync(base + "game.js", g, "utf8");

/* 3) 样式 */
let c = fs.readFileSync(base + "style.css", "utf8");
if (c.indexOf(".p-thumb") < 0) {
  c += "\n.pop .p-thumb{flex:0 0 auto;width:64px;height:44px;border-radius:9px;object-fit:cover;border:1px solid rgba(140,170,200,.2);display:block}\n.pop.minor .p-thumb{width:50px;height:36px;border-radius:8px}\n";
  fs.writeFileSync(base + "style.css", c, "utf8");
}
console.log("patched");

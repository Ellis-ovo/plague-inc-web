const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
let g = fs.readFileSync(base + "game.js", "utf8");

/* 1) 可靠的视口尺寸（iOS 地址栏会撑大 innerHeight） */
if (g.indexOf("function viewSize()") < 0) {
  g = g.replace(
    "function setRot(on) {",
    `function viewSize() {
  const de = document.documentElement;
  let w = de.clientWidth || innerWidth;
  let h = de.clientHeight || innerHeight;
  const vv = window.visualViewport;
  if (vv) { w = Math.min(w, Math.round(vv.width)); h = Math.min(h, Math.round(vv.height)); }
  return { w, h };
}
function setRot(on) {`
  );
}

/* 2) setRot 用像素写死尺寸与位移，不再依赖 100vh/100vw */
const oldRot = `function setRot(on) {
  G_ROT = !!on;
  const app = document.getElementById("app");
  if (app) app.classList.toggle("rot", G_ROT);
  if (typeof Globe !== "undefined" && Globe.setRot) Globe.setRot(G_ROT);
  setTimeout(() => { window.dispatchEvent(new Event("resize")); fitMap(); draw(performance.now()); }, 80);
}`;
const newRot = `function setRot(on) {
  G_ROT = !!on;
  const app = document.getElementById("app");
  if (!app) return;
  app.classList.toggle("rot", G_ROT);
  if (G_ROT) {
    const { w, h } = viewSize();
    app.style.width = h + "px";
    app.style.height = w + "px";
    app.style.transform = "translateX(" + h + "px) rotate(90deg)";
  } else {
    app.style.width = "";
    app.style.height = "";
    app.style.transform = "";
  }
  if (typeof Globe !== "undefined" && Globe.setRot) Globe.setRot(G_ROT);
  setTimeout(() => { fitMap(); draw(performance.now()); }, 60);
}`;
if (g.indexOf(oldRot) < 0) { console.log("MISS setRot"); process.exit(1); }
g = g.replace(oldRot, newRot);

/* 3) 进游戏时不再单独转，改为开机就转 + 屏幕变化时跟随 */
g = g.replace("  if (isPortraitPhone()) setRot(true);\n", "");

/* 4) boot 里应用，并监听尺寸变化 */
const oldBoot = `function boot() {
  setupMap();`;
const newBoot = `let rotT = 0;
function syncRot() {
  clearTimeout(rotT);
  rotT = setTimeout(() => {
    if (isPortraitPhone()) setRot(true);
    else if (G_ROT) setRot(false);
    else fitMap();
  }, 180);
}
function boot() {
  setRot(isPortraitPhone());
  window.addEventListener("resize", syncRot);
  window.addEventListener("orientationchange", syncRot);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", syncRot);
  setupMap();`;
if (g.indexOf(oldBoot) < 0) { console.log("MISS boot"); process.exit(1); }
g = g.replace(oldBoot, newBoot);

fs.writeFileSync(base + "game.js", g, "utf8");
console.log("rotation patched");

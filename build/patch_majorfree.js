const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/game.js";
let g = fs.readFileSync(p, "utf8");

/* 1) 弹窗不再暂停游戏 */
g = g.replace(`  box.hidden = false;
  requestAnimationFrame(() => box.classList.add("show"));
  if (G.s && G.s.status === "playing" && !EmissionPaused()) setSpeedKeep(0);
  SFX.bad();`,
`  box.hidden = false;
  requestAnimationFrame(() => box.classList.add("show"));
  /* 不暂停：弹窗只是提示，游戏继续跑 */
  clearTimeout(G.majorTimer);
  G.majorTimer = setTimeout(() => { if (G.majorOpen === ev) closeMajor(); }, 7000);
  SFX.bad();`);

/* 2) 点卡片任意处/点遮罩都能关 */
if (g.indexOf('box.addEventListener("click"') < 0) {
  g = g.replace(`  box.hidden = false;
  requestAnimationFrame(() => box.classList.add("show"));`,
`  box.hidden = false;
  box.onclick = () => closeMajor();
  requestAnimationFrame(() => box.classList.add("show"));`);
}

/* 3) 关闭后自动接下一个（不阻塞） */
g = g.replace(`function closeMajor() {
  const box = G.majorEl;
  if (!box) return;`,
`function closeMajor() {
  clearTimeout(G.majorTimer);
  const box = G.majorEl;
  if (!box) return;`);
fs.writeFileSync(p, g, "utf8");
console.log("major non-blocking patched", g.indexOf("majorTimer") > 0);

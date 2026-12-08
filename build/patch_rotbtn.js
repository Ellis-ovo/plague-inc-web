const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";

/* ---------- 1) 顶栏加「强制翻转」按钮 ---------- */
let h = fs.readFileSync(base + "index.html", "utf8");
if (h.indexOf("btnRotate") < 0) {
  h = h.replace(
    '<button id="btnSound" class="ic" title="静音">',
    '<button id="btnRotate" class="ic" title="强制翻转横屏 / 竖屏" aria-label="强制翻转">🔄</button>\n      <button id="btnSound" class="ic" title="静音">'
  );
  fs.writeFileSync(base + "index.html", h, "utf8");
  console.log("button added");
}

/* ---------- 2) setRot 用 !important 覆盖 CSS，并显式重排 ---------- */
let g = fs.readFileSync(base + "game.js", "utf8");
const oldBody = `  if (G_ROT) {
    const { w, h } = viewSize();
    app.style.width = h + "px";
    app.style.height = w + "px";
    app.style.transform = "translateX(" + w + "px) rotate(90deg)";
  } else {
    app.style.width = "";
    app.style.height = "";
    app.style.transform = "";
  }`;
const newBody = `  if (G_ROT) {
    const { w, h } = viewSize();
    /* CSS 里 .rot 的 width/height 带 !important，这里必须同样用 important 覆盖 */
    app.style.setProperty("width", h + "px", "important");
    app.style.setProperty("height", w + "px", "important");
    app.style.setProperty("transform-origin", "0 0", "important");
    app.style.setProperty("transform", "translateX(" + w + "px) rotate(90deg)", "important");
    app.style.setProperty("position", "fixed", "important");
    app.style.setProperty("top", "0", "important");
    app.style.setProperty("left", "0", "important");
    document.documentElement.classList.add("is-rot");
  } else {
    for (const p of ["width", "height", "transform", "transform-origin", "position", "top", "left"]) {
      app.style.removeProperty(p);
    }
    document.documentElement.classList.remove("is-rot");
  }`;
if (g.indexOf(oldBody) < 0) { console.log("MISS setRot body"); process.exit(1); }
g = g.replace(oldBody, newBody);

/* ---------- 3) 绑定按钮 + 触屏自动显示 ---------- */
const oldBind = `  $("btnSound").addEventListener("click", toggleSound);`;
const newBind = `  $("btnSound").addEventListener("click", toggleSound);
  const rotBtn = $("btnRotate");
  if (rotBtn) {
    rotBtn.addEventListener("click", () => {
      setRot(!G_ROT);
      toast(G_ROT ? "已翻转横屏" : "已恢复竖屏");
    });
    if (!isPortraitPhone()) rotBtn.style.display = "none";
  }`;
if (g.indexOf(oldBind) >= 0 && g.indexOf("btnRotate") < 0) {
  g = g.replace(oldBind, newBind);
} else if (g.indexOf("rotBtn") < 0) {
  console.log("WARN: bind anchor missing");
}
fs.writeFileSync(base + "game.js", g, "utf8");
console.log("game patched");

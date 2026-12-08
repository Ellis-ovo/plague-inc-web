const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";
let g = fs.readFileSync(base + "game.js", "utf8");

if (g.indexOf("function majorArt(") >= 0) { console.log("game already"); process.exit(0); }

/* --- a. handleEvent 分支 --- */
const hAnchor = "function handleEvent(ev) {";
if (g.indexOf(hAnchor) < 0) { console.log("MISS handleEvent"); process.exit(1); }
g = g.replace(hAnchor, `${hAnchor}
  if (ev.kind === "major") {
    G.majorQ.push(ev);
    if (!G.majorOpen) nextMajor();
    return;
  }`);

/* --- b. 生成"AI 画面" + 弹窗 --- */
const code = `
/* ---------------- 重大事件弹窗（程序生成画面） ---------------- */
function majorArt(ev) {
  const W = 460, H = 230;
  const cv = document.createElement("canvas");
  cv.width = W * 2; cv.height = H * 2;
  const x = cv.getContext("2d");
  x.scale(2, 2);
  /* 天空 */
  const sky = x.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#1b0d14");
  sky.addColorStop(0.55, "#3a1420");
  sky.addColorStop(1, "#120a10");
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  /* 远处火光 */
  const glow = x.createRadialGradient(W * 0.72, H * 0.82, 8, W * 0.72, H * 0.82, W * 0.62);
  glow.addColorStop(0, "rgba(255,96,64,.55)");
  glow.addColorStop(0.45, "rgba(200,40,50,.18)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = glow; x.fillRect(0, 0, W, H);
  /* 天际线 */
  let seed = 0;
  for (let i = 0; i < ev.title.length; i++) seed = (seed * 31 + ev.title.charCodeAt(i)) % 9973;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const baseY = H * 0.86;
  for (let i = 0; i < 26; i++) {
    const w = 10 + rnd() * 26;
    const bx = (i / 26) * W + rnd() * 8;
    const bh = 24 + rnd() * 96;
    x.fillStyle = "rgba(8,5,9,.88)";
    x.fillRect(bx, baseY - bh, w, bh);
    /* 窗口灯光 */
    for (let wy = baseY - bh + 8; wy < baseY - 8; wy += 9) {
      for (let wx = bx + 3; wx < bx + w - 4; wx += 8) {
        if (rnd() > 0.62) {
          x.fillStyle = "rgba(255," + (150 + Math.floor(rnd() * 80)) + ",90," + (0.25 + rnd() * 0.5).toFixed(2) + ")";
          x.fillRect(wx, wy, 3, 4);
        }
      }
    }
  }
  /* 地面雾 */
  const fog = x.createLinearGradient(0, baseY - 30, 0, H);
  fog.addColorStop(0, "rgba(180,40,50,0)");
  fog.addColorStop(1, "rgba(120,20,30,.55)");
  x.fillStyle = fog; x.fillRect(0, baseY - 30, W, H - baseY + 30);
  /* 国旗色光带 */
  const flag = ev.flagColor || "#b03a3a";
  x.fillStyle = flag; x.globalAlpha = 0.85; x.fillRect(0, H - 5, W, 5); x.globalAlpha = 1;
  /* 图标 */
  x.font = "64px serif"; x.textAlign = "center"; x.textBaseline = "middle";
  x.globalAlpha = 0.95;
  x.fillText(ev.icon || "🏛", W * 0.5, H * 0.42);
  x.globalAlpha = 1;
  /* 标题 */
  x.font = "700 21px 'Microsoft YaHei',sans-serif";
  x.fillStyle = "#fff";
  x.shadowColor = "rgba(0,0,0,.85)"; x.shadowBlur = 10;
  x.fillText(ev.title, W / 2, H - 42);
  x.shadowBlur = 0;
  /* 台标 */
  x.textAlign = "left"; x.font = "600 11px sans-serif";
  x.fillStyle = "rgba(255,255,255,.62)";
  x.fillText("PLAGUE CORP. · 突发", 14, 20);
  x.fillStyle = "rgba(255,255,255,.5)";
  x.fillText("LIVE", W - 40, 20);
  x.fillStyle = "rgba(255,60,60,.9)";
  x.beginPath(); x.arc(W - 14, 16, 4, 0, Math.PI * 2); x.fill();
  return cv.toDataURL("image/png");
}

function ensureMajorDom() {
  if (G.majorEl) return G.majorEl;
  const box = document.createElement("div");
  box.id = "major";
  box.className = "overlay major-ov";
  box.hidden = true;
  box.innerHTML =
    '<div class="major-card">' +
      '<div class="maj-media"><img id="majImg" alt=""></div>' +
      '<div class="maj-body">' +
        '<div class="maj-kicker">重大事件 · 全球直播</div>' +
        '<h2 id="majTitle"></h2>' +
        '<p id="majText"></p>' +
        '<div class="maj-foot"><span id="majWhere"></span><button class="primary-btn" id="majOk">继续</button></div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(box);
  box.querySelector("#majOk").addEventListener("click", closeMajor);
  box.addEventListener("click", (e) => { if (e.target === box) closeMajor(); });
  G.majorEl = box;
  return box;
}

function nextMajor() {
  if (!G.majorQ.length) { G.majorOpen = null; return; }
  const ev = G.majorQ.shift();
  const box = ensureMajorDom();
  G.majorOpen = ev;
  const img = box.querySelector("#majImg");
  try { img.src = majorArt(ev); } catch (err) { img.removeAttribute("src"); }
  box.querySelector("#majTitle").textContent = ev.title;
  box.querySelector("#majText").textContent = ev.text;
  const where = box.querySelector("#majWhere");
  where.textContent = "📍 " + (ev.zh || "") + (ev.cap ? " · " + ev.cap : "") + " ｜ 第 " + (G.s ? Math.round(G.s.day) : 0) + " 天";
  box.hidden = false;
  requestAnimationFrame(() => box.classList.add("show"));
  if (G.s && G.s.status === "playing" && !EmissionPaused()) setSpeedKeep(0);
  SFX.bad();
}

function closeMajor() {
  const box = G.majorEl;
  if (!box) return;
  box.classList.remove("show");
  box.hidden = true;
  G.majorOpen = null;
  if (G.majorQ.length) setTimeout(nextMajor, 180);
}
function EmissionPaused() { return G.paused; }
function setSpeedKeep(v) { /* 暂停但不改变速度档位 */ G.paused = v === 0 ? true : false; updatePauseTag(); }
`;

/* 插到 finishGame 之前 */
const fAnchor = "function finishGame() {";
if (g.indexOf(fAnchor) < 0) { console.log("MISS finishGame"); process.exit(1); }
g = g.replace(fAnchor, code + "\n" + fAnchor);

/* --- c. G 状态字段 --- */
g = g.replace("const G = {", "const G = { majorQ: [], majorOpen: null, majorEl: null,");

fs.writeFileSync(base + "game.js", g, "utf8");
console.log("game ok");

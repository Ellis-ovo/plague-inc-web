/* ═════════════════════════════════════════════════════════════
   瘟疫公司 v2 — 游戏主程序
   ═════════════════════════════════════════════════════════════ */
(function () {
"use strict";

const E = window.Engine;
const $ = (id) => document.getElementById(id);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/* ---------------- 格式化 ---------------- */
function fmt(n) {
  n = Math.max(0, n);
  if (n >= 1e8) return (n / 1e8).toFixed(2) + "亿";
  if (n >= 1e4) return (n / 1e4).toFixed(1) + "万";
  if (n >= 1000) return (n / 1000).toFixed(1) + "千";
  return String(Math.round(n));
}
function pct(v, d) { return (v * 100).toFixed(d === undefined ? 1 : d) + "%"; }
function sign(v) { return (v >= 0 ? "+" : "") + v.toFixed(2); }
function signedDaily(v) { return (v >= 0 ? "+" : "−") + fmt(Math.abs(v)) + " / 天"; }
function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

const DAY_PER_SEC = 1.0;
const STEP = 0.25;

/* ---------------- 全局状态 ---------------- */
const G = { majorQ: [], majorOpen: null, majorEl: null,
  s: null, screen: "menu", speed: 1, paused: false, acc: 0, last: 0,
  sel: null, hover: null, tab: "evolve", cat: "t",
  ended: false, endAt: 0, endInfo: null,
  genes: new Set(), pathogen: "bacteria", difficulty: "normal", origin: "India",
  bannerQ: [], bannerBusy: false, bannerCur: null, bannerUntil: 0,
  timeline: [], lastBubble: 0, flash: {}, routes: [], pickMode: false,
  sound: true, actx: null,
  lastPaint: 0, lastHud: 0, lastPanel: 0, lastData: 0,
  hintAt: 0, started: false, deathSeen: 0,
  search: "", tplScroll: 0, ctyScroll: 0,
};

/* ---------------- 音效 ---------------- */
function audio() {
  if (!G.sound) return null;
  try {
    if (!G.actx) G.actx = new (window.AudioContext || window.webkitAudioContext)();
    if (G.actx.state === "suspended") G.actx.resume();
    return G.actx;
  } catch (e) { return null; }
}
function beep(freq, dur, type, vol, when) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + (when || 0);
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type || "sine";
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ac.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
const SFX = {
  click() { beep(620, 0.05, "square", 0.025); },
  ok() { beep(720, 0.07, "triangle", 0.05); beep(980, 0.09, "triangle", 0.04, 0.06); },
  err() { beep(180, 0.14, "sawtooth", 0.045); },
  news() { beep(520, 0.1, "sine", 0.05); beep(700, 0.14, "sine", 0.04, 0.09); },
  bad() { beep(150, 0.25, "sawtooth", 0.05); beep(110, 0.35, "sawtooth", 0.04, 0.12); },
  mutate() { beep(330, 0.1, "square", 0.04); beep(495, 0.12, "square", 0.035, 0.07); beep(660, 0.16, "square", 0.03, 0.15); },
  win() { [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.5, "triangle", 0.055, i * 0.16)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => beep(f, 0.55, "sine", 0.05, i * 0.2)); },
};

/* ---------------- 地图绘制（3D 地球） ---------------- */
const C = { cv: null, ctx: null, cssW: 0, cssH: 0, dpr: 1, byId: {}, land: [], dotsKey: "" };

const COL = {
  low: [48, 21, 25],
  inf: [222, 54, 66],
  dead: [38, 14, 20],
  base: [62, 88, 108],
  baseClosed: [44, 58, 72],
  scar: [34, 26, 34],
};
function mix(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}
function infFrac(r) {
  return clamp((r.infected + r.dead) / Math.max(1, r.pop), 0, 1);
}
function baseColor(r) {
  const g = r.closed ? COL.baseClosed : COL.base;
  const f = infFrac(r);
  if (f < 0.0005) return r.ever ? "rgb(46,34,42)" : "rgb(" + g.join(",") + ")";
  const c = mix(g, [150, 52, 58], Math.min(0.62, 0.05 + f * 1.25));
  return "rgb(" + c.join(",") + ")";
}
function regionColor(r) {
  const pop = Math.max(1, r.pop);
  const ever = clamp((r.infected + r.dead) / pop, 0, 1);
  const dead = clamp(r.dead / pop, 0, 1);
  const t = clamp(Math.pow(ever, 0.62), 0, 1);
  const c = mix(COL.low, COL.inf, t);
  const dt = clamp(Math.pow(dead, 0.6) * 1.05, 0, 1);
  const c2 = mix(c, COL.dead, dt);
  return "rgb(" + c2[0] + "," + c2[1] + "," + c2[2] + ")";
}
function pointInRings(rings, lon, lat) {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1];
      const xj = ring[j][0], yj = ring[j][1];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}
function inDef(def, lon, lat) {
  const rings = def.rings;
  return pointInRings(rings, lon, lat) || pointInRings(rings, lon + 360, lat) || pointInRings(rings, lon - 360, lat);
}
function makeDots(def) {
  const rings = def.rings;
  let x0 = 999, x1 = -999, y0 = 999, y1 = -999;
  for (const ring of rings) {
    for (const p of ring) {
      if (p[0] < x0) x0 = p[0];
      if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1];
      if (p[1] > y1) y1 = p[1];
    }
  }
  const target = clamp(Math.round(7 + Math.log10(Math.max(2e5, def.pop * 1e6)) * 3.2), 8, 30);
  const dots = [];
  let tries = 0;
  while (dots.length < target && tries < 3000) {
    tries++;
    const lon = x0 + Math.random() * (x1 - x0);
    const lat = y0 + Math.random() * (y1 - y0);
    if (pointInRings(rings, lon, lat)) {
      let near = false;
      for (const d of dots) {
        if (Math.abs(d[0] - lon) + Math.abs(d[1] - lat) < (x1 - x0) * 0.035) { near = true; break; }
      }
      if (!near) dots.push([lon, lat]);
    }
  }
  return dots;
}

function setupMap() {
  C.cv = $("map");
  Globe.init(C.cv);
  C.land = Globe.parseRings(LAND_G);
  if (typeof EARTH_TEX !== "undefined" && !C.texLoading) {
    C.texLoading = true;
    const im = new Image();
    im.onload = function () { Globe.setTexture(im); C.texReady = true; try { draw(performance.now()); } catch (e) {} };
    im.src = EARTH_TEX;
  }
  C.byId = {};
  for (const def of REGION_DEFS) {
    def.rings = Globe.parseRings(def.g);
    def.dots = makeDots(def);
    C.byId[def.id] = def;
  }
  fitMap();
  window.addEventListener("resize", () => { fitMap(); });
}
function fitMap() {
  const wrap = $("mapWrap");
  const r = wrap.getBoundingClientRect();
  const w = Math.max(320, Math.floor(r.width));
  const h = Math.max(240, Math.floor(r.height));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  C.cssW = w; C.cssH = h; C.dpr = dpr;
  C.cv.style.width = w + "px";
  C.cv.style.height = h + "px";
  Globe.resize(w, h, dpr);
  C.ctx = C.cv.getContext("2d");
}
let G_ROT = false;
let G_rotHintOff = false;
function isPortraitPhone() {
  const touch = (navigator.maxTouchPoints || 0) > 0 ||
    (window.matchMedia && (matchMedia("(pointer:coarse)").matches || matchMedia("(any-pointer:coarse)").matches)) ||
    /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(navigator.userAgent);
  return touch && innerWidth < 900 && innerHeight > innerWidth;
}
function viewSize() {
  const de = document.documentElement;
  let w = de.clientWidth || innerWidth;
  let h = de.clientHeight || innerHeight;
  const vv = window.visualViewport;
  if (vv) { w = Math.min(w, Math.round(vv.width)); h = Math.min(h, Math.round(vv.height)); }
  return { w, h };
}
function setRot(on) {
  G_ROT = !!on;
  const app = document.getElementById("app");
  if (!app) return;
  app.classList.toggle("rot", G_ROT);
  if (G_ROT) {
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
  }
  if (typeof Globe !== "undefined" && Globe.setRot) Globe.setRot(G_ROT);
  const relayout = () => { C.cssW = 0; C.cssH = 0; fitMap(); if (typeof Globe !== "undefined") Globe.setRot(G_ROT); draw(performance.now()); };
  requestAnimationFrame(() => requestAnimationFrame(relayout));
  setTimeout(relayout, 200);
  setTimeout(relayout, 600);
}
function canvasXY(e) {
  if (G_ROT) return Globe.canvasPoint(e.clientX, e.clientY);
  const r = C.cv.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function hitRegion(cssX, cssY) {
  if (!G.s && !G.pickMode && G.screen !== "menu") return null;
  const g = Globe.unproject(cssX, cssY);
  if (!g) return null;
  if (G.s) {
    for (const r of G.s.regions) if (inDef(r.def, g.lon, g.lat)) return r;
    return null;
  }
  for (const d of REGION_DEFS) if (inDef(d, g.lon, g.lat)) return null || d;
  return null;
}
function pickList() {
  return REGION_DEFS.map((def) => ({
    id: def.id, zh: def.zh, x: def.lon, y: def.lat, pop: def.pop * 1e6, def,
    infected: 0, dead: 0, alive: def.pop * 1e6, ever: false, closed: false, aware: 0,
  }));
}

/* ---------- 球体 ---------- */
function drawBackdrop(ctx, W, H) {
  if (!C.bg || C.bgW !== W || C.bgH !== H) {
    const g = ctx.createRadialGradient(W * 0.5, H * 0.45, 10, W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
    g.addColorStop(0, "#0a1622");
    g.addColorStop(0.6, "#060d15");
    g.addColorStop(1, "#03070c");
    C.bg = g; C.bgW = W; C.bgH = H;
  }
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
}
function drawSphere(ctx) {
  const img = Globe.imagery(Math.min(C.cssW, C.cssH) * 1.05);
  if (img) {
    const V = Globe.state;
    const x = V.cx + V.ox - V.R, y = V.cy + V.oy - V.R;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, x, y, V.R * 2, V.R * 2);
    return;
  }
  const V = Globe.state;
  const { cx, cy, R } = V;
  const at = ctx.createRadialGradient(cx, cy, R * 0.94, cx, cy, R * 1.14);
  at.addColorStop(0, "rgba(86,158,226,.18)");
  at.addColorStop(1, "rgba(86,158,226,0)");
  ctx.fillStyle = at;
  ctx.beginPath(); ctx.arc(cx, cy, R * 1.14, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.46, R * 0.05, cx, cy, R * 1.04);
  g.addColorStop(0, "#21425f");
  g.addColorStop(0.55, "#132b41");
  g.addColorStop(1, "#07121d");
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = "rgba(120,190,255,.20)";
  ctx.lineWidth = 1.3; ctx.stroke();
}
function drawGraticule(ctx) {
  ctx.strokeStyle = "rgba(120,178,232,.075)";
  ctx.lineWidth = 0.7;
  for (let lat = -60; lat <= 60; lat += 30) {
    const pts = [];
    for (let lon = -180; lon <= 180; lon += 4) {
      const p = Globe.project(lon, lat);
      if (p.d > 0) pts.push(p);
      else { if (pts.length > 1) strokePoly(ctx, pts); pts.length = 0; }
    }
    if (pts.length > 1) strokePoly(ctx, pts);
  }
  for (let lon = -180; lon < 180; lon += 30) {
    const pts = [];
    for (let lat = -88; lat <= 88; lat += 3) {
      const p = Globe.project(lon, lat);
      if (p.d > 0) pts.push(p);
      else { if (pts.length > 1) strokePoly(ctx, pts); pts.length = 0; }
    }
    if (pts.length > 1) strokePoly(ctx, pts);
  }
}
function strokePoly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
}
function landVisible(def) {
  const dots = def.dots;
  for (let i = 0; i < dots.length; i += 2) if (Globe.visible(dots[i][0], dots[i][1])) return true;
  return false;
}

/* ---------- 城市点 & 弧线 ---------- */
function drawCities(ctx, s, now) {
  const pulse = 0.5 + 0.5 * Math.sin(now / 620);
  for (const r of s.regions) {
    const f = infFrac(r);
    if (f >= 0.6) continue;
    if (!landVisible(r.def)) continue;
    const dots = r.def.dots;
    const n = dots.length;
    const shown = Math.min(n, Math.max(1, Math.ceil(f * n * 1.04)));
    const has = r.infected + r.dead > 0;
    if (!has && !r.ever) continue;
    for (let i = 0; i < n; i++) {
      const p = Globe.project(dots[i][0], dots[i][1]);
      if (p.d <= 0.02) continue;
      const on = i < shown;
      if (on) {
        const a = 0.52 + 0.4 * Math.min(1, f * 3);
        const rr = 1.9 + 1.5 * Math.min(1, f * 3.2) + (f > 0.45 ? 0.35 * pulse : 0);
        const gg = 84 + Math.round(f * 86);
        const bb = 84 + Math.round(f * 30);
        ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255," + gg + "," + bb + "," + a.toFixed(2) + ")";
        ctx.fill();
        if (f > 0.55) {
          ctx.beginPath(); ctx.arc(p.x, p.y, rr + 2.6, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255,140,90,.13)";
          ctx.fill();
        }
      } else if (has) {
        ctx.beginPath(); ctx.arc(p.x, p.y, 0.85, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(210,232,255,.16)";
        ctx.fill();
      }
    }
  }
}
function drawRoutes(ctx, now) {
  if (!G.routes.length) return;
  const s = G.s;
  const byId = {};
  if (s) for (const r of s.regions) byId[r.id] = r.def;
  const COLORS = { air: [126, 196, 255], sea: [86, 224, 205], land: [240, 186, 84] };
  for (const rt of G.routes) {
    const a = byId[rt.from], b = byId[rt.to];
    if (!a || !b) continue;
    const age = (now - rt.t0) / 1000;
    const live = 2.6;
    const k = clamp(1 - (age - live) / 1.6, 0, 1);
    if (k <= 0) continue;
    const col = COLORS[rt.mode] || COLORS.land;
    const pts = Globe.arc(a.lon, a.lat, b.lon, b.lat, 26);
    ctx.strokeStyle = "rgba(" + col.join(",") + "," + (0.30 * k).toFixed(2) + ")";
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    let started = false;
    for (const p of pts) {
      if (p.d > 0) { if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y); }
      else started = false;
    }
    ctx.stroke();
    const t = clamp(age / live, 0, 1);
    const idx = Math.min(pts.length - 1, Math.floor(t * (pts.length - 1)));
    const head = pts[idx];
    if (head.d > 0) {
      ctx.beginPath(); ctx.arc(head.x, head.y, 2.1, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(" + col.join(",") + "," + (0.95 * k).toFixed(2) + ")";
      ctx.fill();
    }
  }
}
function drawTag(ctx, text, x, y, color) {
  ctx.font = '600 11px ui-sans-serif, "Microsoft YaHei", sans-serif';
  const tw = ctx.measureText(text).width;
  const w = tw + 14, h = 19;
  ctx.fillStyle = "rgba(8,12,18,.82)";
  ctx.strokeStyle = color || "rgba(255,255,255,.28)";
  ctx.lineWidth = 1;
  if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 9); ctx.fill(); ctx.stroke(); }
  else { ctx.fillRect(x - w / 2, y - h / 2, w, h); ctx.strokeRect(x - w / 2, y - h / 2, w, h); }
  ctx.fillStyle = color || "#eaf2fa";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 0.5);
}

function draw(now) {
  const ctx = C.ctx, W = C.cssW, H = C.cssH;
  if (!ctx || !W) return;
  ctx.setTransform(C.dpr, 0, 0, C.dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  drawBackdrop(ctx, W, H);
  drawSphere(ctx);
  drawGraticule(ctx);

  const s = G.s;
  /* 陆地底色 */
  ctx.save();
  if (!Globe.hasTexture()) for (const ring of C.land) Globe.fillRing(ring, "#22333f");
  ctx.restore();

  if (s) {
    /* 国家填色 */
    for (const r of s.regions) {
      const f = infFrac(r);
      if (f < 0.6 && !r.ever) continue;
      if (!landVisible(r.def)) continue;
      const col = f >= 0.6 ? regionColor(r) : baseColor(r);
      const wasA = ctx.globalAlpha;
      ctx.globalAlpha = Globe.hasTexture() ? (f >= 0.6 ? 0.68 : 0.34) : 1;
      for (const ring of r.def.rings) Globe.fillRing(ring, col);
      ctx.globalAlpha = wasA;
    }
    /* 国界线 */
    ctx.save();
    ctx.strokeStyle = "rgba(140,178,214,.30)";
    ctx.lineWidth = 0.55;
    for (const r of s.regions) {
      if (!landVisible(r.def)) continue;
      for (const ring of r.def.rings) Globe.strokeRing(ring, "rgba(140,178,214,.28)", 0.55);
    }
    ctx.restore();

    drawCities(ctx, s, now);
    drawRoutes(ctx, now);

    /* 选中 / 悬停 */
    const hi = G.sel;
    if (hi && landVisible(hi.def)) {
      for (const ring of hi.def.rings) Globe.strokeRing(ring, "rgba(255,255,255,.92)", 1.7);
      const p = Globe.project(hi.def.lon, hi.def.lat);
      if (p.d > 0) drawTag(ctx, hi.zh, p.x, p.y - 14, "#ffffff");
    } else if (G.hover && G.hover !== G.sel && landVisible(G.hover.def)) {
      const p = Globe.project(G.hover.def.lon, G.hover.def.lat);
      if (p.d > 0) drawTag(ctx, G.hover.zh, p.x, p.y - 12, "rgba(230,240,250,.9)");
    }
  } else {
    /* 开局：可选国家 */
    for (const def of REGION_DEFS) {
      if (!landVisible(def)) continue;
      for (const ring of def.rings) Globe.strokeRing(ring, "rgba(150,186,220,.34)", 0.6);
    }
    const hov = G.hover;
    if (hov && hov.def) {
      for (const ring of hov.def.rings) Globe.fillRing(ring, "rgba(230,57,70,.22)");
      for (const ring of hov.def.rings) Globe.strokeRing(ring, "rgba(255,255,255,.85)", 1.4);
    }
    const od = C.byId[G.origin];
    if (od && Globe.visible(od.lon, od.lat)) {
      const p = Globe.project(od.lon, od.lat);
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = "#ffcf5a"; ctx.fill();
      ctx.strokeStyle = "rgba(255,207,90,.5)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.stroke();
    }
  }

  /* 暗角 */
  const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.5, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,.55)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

/* ---------------- 提示 ---------------- */
let toastTimer = 0;
function toast(msg, ok) {
  const el = $("toast");
  el.textContent = msg;
  el.className = "toast show" + (ok ? " ok" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = "toast"; }, 2200);
}

/* ---------------- 事件弹窗堆叠 ---------------- */
const POP_MAX = 3;
/* ---------- 事件插画（内联 SVG，currentColor 随色调） ---------- */
const ART = {
  air: '<path d="M33 9 9 19l10 3.5L23 33z" fill="currentColor"/><path d="M19 22.5 33 9" stroke="#0b1018" stroke-width="1.4" opacity=".35"/>',
  sea: '<path d="M6 24h28l-4.5 8h-19z" fill="currentColor"/><path d="M20 8v15" stroke="currentColor" stroke-width="2.6"/><path d="M20 9.5 30 17h-10z" fill="currentColor" opacity=".75"/>',
  land: '<rect x="5" y="15" width="17" height="12" rx="2" fill="currentColor"/><path d="M22 19h6l5 5v3H22z" fill="currentColor" opacity=".8"/><circle cx="11" cy="29" r="3" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="28" cy="29" r="3" fill="none" stroke="currentColor" stroke-width="2.4"/>',
  flame: '<path d="M20 5c7 10 10 13 10 19a10 10 0 0 1-20 0c0-5 3-9 10-19z" fill="currentColor"/><path d="M20 19c2.6 4 4 5.4 4 8a4 4 0 0 1-8 0c0-2.4 1.4-4 4-8z" fill="#0b1018" opacity=".35"/>',
  dna: '<path d="M14 5c0 9 12 9 12 15s-12 6-12 15" stroke="currentColor" stroke-width="3" fill="none"/><path d="M26 5c0 9-12 9-12 15s12 6 12 15" stroke="currentColor" stroke-width="3" fill="none" opacity=".65"/><path d="M15.5 12h9M14 20h12M15.5 28h9" stroke="currentColor" stroke-width="2" opacity=".55"/>',
  cure: '<path d="M16 9h8v8l8 16H8l8-16z" fill="currentColor" opacity=".9"/><rect x="14" y="5" width="12" height="4" rx="2" fill="currentColor"/><path d="M13 26h14" stroke="#0b1018" stroke-width="1.6" opacity=".3"/>',
  news: '<rect x="6" y="9" width="28" height="22" rx="3" fill="currentColor" opacity=".92"/><rect x="10" y="13" width="12" height="3.4" rx="1.2" fill="#0b1018" opacity=".55"/><rect x="10" y="19" width="20" height="2.6" rx="1" fill="#0b1018" opacity=".4"/><rect x="10" y="24" width="14" height="2.6" rx="1" fill="#0b1018" opacity=".4"/>',
  city: '<rect x="6" y="20" width="6" height="14" rx="1" fill="currentColor" opacity=".75"/><rect x="14" y="12" width="6" height="22" rx="1" fill="currentColor"/><rect x="22" y="16" width="6" height="18" rx="1" fill="currentColor" opacity=".85"/><rect x="30" y="24" width="5" height="10" rx="1" fill="currentColor" opacity=".65"/>',
  drop: '<path d="M20 5c6 8 11 12 11 18a11 11 0 0 1-22 0c0-6 5-10 11-18z" fill="currentColor"/><path d="M15 23a5 5 0 0 0 5 5" stroke="#0b1018" stroke-width="2" fill="none" opacity=".3"/>',
  lock: '<rect x="9" y="17" width="22" height="15" rx="3" fill="currentColor"/><path d="M14 17v-4a6 6 0 0 1 12 0v4" stroke="currentColor" stroke-width="3" fill="none"/><circle cx="20" cy="24" r="2.4" fill="#0b1018" opacity=".5"/>',
  star: '<path d="M20 5l4.4 9.6 10.6 1.2-7.9 7.2 2.2 10.4L20 28.8l-9.3 4.6 2.2-10.4L5 15.8l10.6-1.2z" fill="currentColor"/>',
};
function popArt(key) {
  if (!key || !ART[key]) return "";
  return '<span class="p-art"><svg viewBox="0 0 40 40" aria-hidden="true">' + ART[key] + "</svg></span>";
}


/* ---------------- 普通事件的程序化缩略图 ---------------- */
const TONE_RGB = { red: [200, 40, 52], amber: [214, 150, 44], gold: [224, 176, 64], blue: [60, 120, 200], green: [46, 160, 110], purple: [140, 90, 200], cyan: [60, 170, 190] };
function eventArt(o) {
  const txt = o.text || o.title || "";
  const key = (o.tone || "red") + "|" + (o.icon || "•") + "|" + txt.slice(0, 48);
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
  let hh = 0; for (let i = 0; i < txt.length; i++) hh = (hh * 31 + txt.charCodeAt(i)) & 0xffff;
  const hs = (hh % 44) - 22;
  const sh = (v) => Math.max(0, Math.min(255, Math.round(v + hs)));
  const cc = [sh(c[0]), sh(c[1]), sh(c[2])];
  const mz = /「(.+?)」/.exec(txt);
  o.zh = (mz && mz[1]) || o.zh || "";
  const fc = o.flagColor || "rgb(" + cc[0] + "," + cc[1] + "," + cc[2] + ")";
  x.fillStyle = fc; x.globalAlpha = 0.9; x.fillRect(0, H - 3, W, 3); x.globalAlpha = 1;
  x.fillStyle = "rgba(255,255,255,.55)"; x.font = "600 9px sans-serif";
  x.textAlign = "left"; x.fillText("PLAGUE CORP.", 8, 12);
  if (o.region || o.zh) { x.font = "700 11px 'Microsoft YaHei',sans-serif"; x.fillStyle = "rgba(255,255,255,.92)"; x.textAlign = "right"; x.fillText(o.zh || "", W - 16, 12); x.textAlign = "left"; }
  x.fillStyle = "rgba(255,70,70,.95)";
  x.beginPath(); x.arc(W - 10, 9, 3, 0, Math.PI * 2); x.fill();
  const url = cv.toDataURL("image/png");
  G.artCache[key] = url;
  return url;
}

function pushPop(o) {
  if (G.silent) return null;
  const box = $("pops");
  if (!box) return null;
  const p = document.createElement("div");
  p.className = "pop " + (o.tone ? "t-" + o.tone : "") + (o.major ? " major" : " minor");
  const chips = o.chips || [];
  const thumb = '<img class="p-thumb" src="' + eventArt(o) + '" alt="">';
  p.innerHTML =
    thumb +
    '<div class="p-body">' +
      (o.title ? '<div class="p-title">' + esc(o.title) + "</div>" : "") +
      (o.text ? '<div class="p-text">' + esc(o.text) + "</div>" : "") +
      (chips.length ? '<div class="p-chips">' + chips.map(function (c) { return "<i>" + esc(c) + "</i>"; }).join("") + "</div>" : "") +
    "</div>" +
    '<div class="p-bar"></div>';
  box.appendChild(p);
  while (box.children.length > POP_MAX) box.removeChild(box.firstChild);
  const life = o.major ? 6400 : 4000;
  const bar = p.querySelector(".p-bar");
  if (bar) bar.style.animationDuration = life + "ms";
  const kill = function () {
    if (!p.parentNode) return;
    p.classList.add("out");
    setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 260);
  };
  const timer = setTimeout(kill, life);
  p.addEventListener("click", function () { clearTimeout(timer); kill(); });
  return p;
}
function clearPops() {
  const box = $("pops");
  if (box) box.innerHTML = "";
}

/* ---------------- 情报流 ---------------- */
const FEED_MAX = 6;
function pushFeed(ev) {
  const s = G.s;
  const box = $("feed");
  const div = document.createElement("div");
  div.className = "feed-item k-" + (ev.kind || "info");
  div.innerHTML = '<span class="fd">' + (s ? Math.round(s.day) : 0) + "天</span><span>" + esc(ev.text) + "</span>";
  box.appendChild(div);
  while (box.children.length > FEED_MAX) box.removeChild(box.firstChild);
  setTimeout(() => div.classList.add("fade"), 7600);
  setTimeout(() => { if (div.parentNode) div.parentNode.removeChild(div); }, 8800);
  if (ev.kind === "news" || ev.kind === "dilemma" || ev.kind === "mutate" || ev.kind === "end" || ev.kind === "cure") {
    G.timeline.push({ d: s ? Math.round(s.day) : 0, icon: ev.icon || "•", text: ev.text, kind: ev.kind });
    if (G.timeline.length > 40) G.timeline.shift();
  }
}

/* ---------------- 新闻横幅 ---------------- */
const TONE_CLASS = { red: "red", amber: "", gold: "", green: "green", blue: "blue", purple: "red", cyan: "blue" };
function fmtDur(d) { return d >= 999 ? "永久" : "持续 " + Math.round(d) + " 天"; }
const GENE_LABELS = { inf: "传染", heat: "耐热", cold: "耐寒", drug: "抗药", dna: "DNA", stealth: "隐蔽", leth: "致死", mut: "突变", air: "航空", sea: "海运" };
function geneChips(eff) {
  const out = [];
  for (const k in eff) {
    const v = eff[k];
    const name = GENE_LABELS[k] || k;
    if (k === "mut") out.push(name + " ×" + v);
    else out.push(name + " +" + Math.round(v * 100) + "%");
  }
  return out.join(" · ");
}
function effChips(eff, dur) {
  const map = {
    spread: "扩散", air: "航空", sea: "海运", land: "陆路",
    aware: "警觉", cure: "解药", heal: "治愈", cold: "寒带", heat: "热带", leth: "致死",
  };
  const out = [];
  if (eff) {
    for (const k in eff) {
      const v = eff[k];
      let val;
      if (v > 1) val = "+" + Math.round((v - 1) * 100) + "%";
      else if (v > 0) val = "−" + Math.round((1 - v) * 100) + "%";
      else continue;
      out.push((map[k] || k) + " " + val);
    }
  }
  if (dur) out.push(fmtDur(dur));
  return out;
}
function showBanner(ev) {
  if (!ev || !ev.title) return;
  G.bannerQ.push(ev);
  if (!G.bannerBusy) nextBanner();
}
function nextBanner() {
  const el = $("newsBanner");
  const ev = G.bannerQ.shift();
  if (!ev) { G.bannerBusy = false; el.hidden = true; return; }
  G.bannerBusy = true;
  G.bannerCur = ev;
  el.className = "banner " + (TONE_CLASS[ev.tone] || "");
  el.querySelector(".b-ico").textContent = ev.icon || "📰";
  el.querySelector(".b-title").textContent = ev.title;
  el.querySelector(".b-text").textContent = ev.text;
  const chips = el.querySelector(".b-chips");
  chips.innerHTML = "";
  for (const c of effChips(ev.eff, ev.dur)) {
    const i = document.createElement("i");
    i.textContent = c;
    chips.appendChild(i);
  }
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add("show"));
  G.bannerUntil = performance.now() + 5200;
}
function tickBanner(now) {
  if (!G.bannerBusy) return;
  if (now >= G.bannerUntil) {
    const el = $("newsBanner");
    el.classList.remove("show");
    G.bannerBusy = false;
    setTimeout(() => { if (!G.bannerBusy) { el.hidden = true; nextBanner(); } }, 300);
  }
}

/* ---------------- 引擎事件处理 ---------------- */
const TONE_POP = { red: "red", amber: "amber", gold: "amber", green: "green", blue: "blue", cyan: "blue", purple: "purple" };
const SPREAD_META = { air: ["✈️", "航空输入"], sea: ["🚢", "海上输入"], land: ["🚛", "陆路输入"] };
let lastSpreadPop = null, lastSpreadAt = 0, spreadN = 0;
function handleEvent(ev) {
  if (ev.kind === "major") {
    if (G.silent) return;
    G.majorQ.push(ev);
    if (!G.majorOpen) nextMajor();
    return;
  }
  const s = G.s;
  switch (ev.kind) {
    case "spread": {
      pushFeed(ev);
      if (ev.from) G.flash[ev.from] = performance.now();
      if (ev.to) G.flash[ev.to] = performance.now();
      if (ev.from && ev.to) {
        G.routes.push({ from: ev.from, to: ev.to, mode: ev.mode || "land", t0: performance.now() });
        if (G.routes.length > 46) G.routes.shift();
      }
      if (G.silent) break;
      const now = performance.now();
      if (lastSpreadPop && lastSpreadPop.parentNode && now - lastSpreadAt < 1100) {
        spreadN++;
        lastSpreadAt = now;
        const t = lastSpreadPop.querySelector(".p-title");
        if (t) t.textContent = "跨境传播 · 新增 " + spreadN + " 起";
        const tx = lastSpreadPop.querySelector(".p-text");
        if (tx) tx.textContent = ev.text;
      } else {
        const meta = SPREAD_META[ev.mode] || SPREAD_META.land;
        lastSpreadPop = pushPop({ icon: meta[0], title: meta[1], text: ev.text, art: ev.mode });
        lastSpreadAt = now;
        spreadN = 1;
      }
      break;
    }
    case "dilemma":
      pushFeed(ev);
      openDilemma(ev);
      SFX.bad();
      break;
    case "news": {
      pushFeed(ev);
      const def = E.NEWS.find((n) => n.id === ev.id);
      pushPop({
        icon: ev.icon || "📰", title: ev.title, text: ev.text, art: "news",
        tone: TONE_POP[ev.tone] || "",
        chips: effChips(def && def.eff, def && def.dur), major: true,
      });
      SFX.news();
      break;
    }
    case "mutate":
      pushFeed(ev);
      pushPop({ icon: "🧬", title: "病毒突变", text: ev.text, tone: "purple", major: true, art: "dna" });
      SFX.mutate();
      break;
    case "hotspot":
      pushFeed({ kind: "hotspot", text: ev.text });
      G.hotFlash = performance.now();
      pushPop({ icon: "🔥", title: "疫情热区", text: ev.text, tone: "red", major: true, art: "flame" });
      SFX.news();
      break;
    case "hotspotDone":
      pushFeed({ kind: "op", text: ev.text });
      G.flash[ev.id] = performance.now();
      pushPop({ icon: "✅", title: "热区已清除", text: ev.text, tone: "green", major: true, art: "star" });
      SFX.ok();
      break;
    case "hotspotEnd":
      pushFeed({ kind: "warn", text: ev.text });
      pushPop({ icon: "⏳", title: "热区消散", text: ev.text, tone: "amber", art: "flame" });
      break;
    case "region":
      pushFeed(ev);
      G.flash[ev.id] = performance.now();
      if (!G.silent) {
        pushPop({
          icon: ev.icon || "🏛", title: ev.name || "地区事件", text: ev.text, art: "city",
          tone: ev.tone === "green" ? "green" : ev.tone === "amber" ? "amber" : "red",
        });
      }
      break;
    case "close":
      pushFeed(ev);
      pushPop({ icon: "🚧", title: "交通收紧", text: ev.text, tone: "amber", art: "lock" });
      break;
    case "warn":
      pushFeed(ev);
      pushPop({ icon: "⚠", title: "局势变化", text: ev.text, tone: "amber", art: "news" });
      break;
    case "dna":
      pushFeed(ev);
      pushPop({ icon: "🧬", title: "DNA", text: ev.text, tone: "green", art: "drop" });
      break;
    case "cure":
      pushFeed(ev);
      pushPop({ icon: "💉", title: "解药进展", text: ev.text, tone: "blue", major: true, art: "cure" });
      break;
    case "op":
    case "evolve":
      pushFeed(ev);
      break;
    default:
      if (ev.text) {
        pushFeed(ev);
        pushPop({ icon: ev.icon || "•", title: ev.title || "", text: ev.text });
      }
  }
}

/* ---------------- 抉择 ---------------- */
function openDilemma(ev) {
  G.dilemma = ev;
  $("dilIco").textContent = ev.icon || "⚠";
  $("dilTitle").textContent = ev.title;
  $("dilText").textContent = ev.text;
  const box = $("dilOpts");
  box.innerHTML = "";
  const dna = G.s ? G.s.dna : 0;
  ev.options.forEach((o, i) => {
    const b = document.createElement("button");
    b.className = "dil-opt";
    const afford = !o.cost || dna >= o.cost;
    b.innerHTML =
      '<div class="ol"><div class="on2">' + esc(o.label) + '</div>' +
      '<div class="oh">' + esc(o.hint || "") + '</div></div>' +
      (o.cost ? '<div class="oc' + (afford ? "" : " no") + '">' + o.cost + " DNA</div>" : '<div class="oc">免费</div>');
    b.addEventListener("click", () => chooseDilemma(i));
    box.appendChild(b);
  });
  $("dilemma").hidden = false;
  updatePauseTag();
}
function chooseDilemma(idx) {
  if (!G.s || !G.dilemma) return;
  const ev = G.dilemma;
  G.dilemma = null;
  $("dilemma").hidden = true;
  const res = E.chooseDilemma(G.s, idx);
  if (res) {
    pushFeed({ kind: "dilemma", text: "【" + res.title + "】" + res.option + (res.text ? "：" + res.text : "") });
    toast(res.option + (res.text ? " · " + res.text : ""), true);
  }
  SFX.ok();
  updatePauseTag();
  updatePanels(true);
}

/* ---------------- 地图交互 ---------------- */
function selectRegion(r) {
  G.sel = r;
  if (r) {
    renderRegionCard(r);
    $("regionCard").hidden = false;
    G.flash[r.id] = performance.now();
  } else {
    $("regionCard").hidden = true;
  }
  updatePanels(true);
}
function renderRegionCard(r) {
  const pop = Math.max(1, r.pop);
  $("rcName").textContent = r.zh;
  $("rcTag").innerHTML =
    "人口 " + fmt(r.pop) + " · " + climateName(r.def.climate) + " · " +
    (r.def.wealth > 0.7 ? "富裕" : r.def.wealth > 0.4 ? "中等收入" : "贫困") +
    " · 医疗 " + Math.round(Math.min(1, (r.def.health > 1.2 ? r.def.health / 3 : (r.def.health || 0.5))) * 100) + "% · " +
    (r.def.nb ? r.def.nb.length : 0) + " 个邻国" +
    ((r.trait || (E.regionTraitOf && E.regionTraitOf(r.id)))
      ? ' · <b class="rct"><span title="' + esc(((r.trait || E.regionTraitOf(r.id)).d || "")) + '">' +
        esc((r.trait || E.regionTraitOf(r.id)).i + " " + (r.trait || E.regionTraitOf(r.id)).n) + "</span></b>"
      : "");
  $("rcInf").textContent = pct((r.infected + r.dead) / pop, 2);
  $("rcInfBar").style.width = clamp(((r.infected + r.dead) / pop) * 100, 0, 100) + "%";
  $("rcDead").textContent = pct(r.dead / pop, 2);
  $("rcDeadBar").style.width = clamp((r.dead / pop) * 100, 0, 100) + "%";
  $("rcAware").textContent = Math.round(r.aware * 100) + "%";
  $("rcAwareBar").style.width = clamp(r.aware * 100, 0, 100) + "%";
  $("rcActive").textContent = fmt(r.infected);
  $("rcAlive").textContent = fmt(r.alive);
  $("rcResp").textContent = RESP_NAMES[r.resp] || "无";
  const tr = [];
  if (r.cAir) tr.push("航班停飞");
  if (r.cSea) tr.push("港口封锁");
  if (r.cBorder) tr.push("边境关闭");
  $("rcTraffic").textContent = tr.length ? tr.join(" · ") : "正常";
  const badge = $("rcBadge");
  const isHot = G.s && G.s.hotspot && G.s.hotspot.id === r.id;
  if (isHot) {
    badge.textContent = "🔥 疫情热区 · 剩 " + Math.max(0, Math.ceil(G.s.hotspot.until - G.s.day)) + " 天";
    badge.className = "rc-badge hot";
    badge.style.color = "#ffbe40";
  } else if (r.alive < 1) { badge.textContent = "已成死地"; badge.className = "rc-badge"; badge.style.color = "#8b95a3"; }
  else if (r.infected > 0) { badge.textContent = "疫情蔓延"; badge.className = "rc-badge"; badge.style.color = ""; }
  else { badge.textContent = "尚无病例"; badge.className = "rc-badge ok"; badge.style.color = ""; }
  $("rcTarget").textContent = (G.sel && G.sel.id === r.id && G.opTarget) ? "行动目标 ✓" : "设为行动目标";
  const tagEl = $("rcTags");
  if (tagEl) { tagEl.hidden = true; tagEl.innerHTML = ""; }
}
function climateName(c) {
  return { hot: "炎热", cold: "寒冷", arid: "干旱", temperate: "温带" }[c] || "温带";
}
function climateTip(d) {
  if (d.climate === "hot") return "炎热地区：病原体扩散受抑制，需要抗热能力。";
  if (d.climate === "cold") return "寒冷地区：病原体扩散受抑制，需要抗寒能力。";
  if (d.climate === "arid") return "干旱地区：人口稀疏，扩散较慢。";
  return "温带地区：气候宜人，适合低调传播。";
}
function setOrigin(id) {
  if (!C.byId[id]) return;
  G.origin = id;
  updateOriginLabel();
}
function updateOriginLabel() {
  const d = C.byId[G.origin] || REGION_DEFS[0];
  $("originName").textContent = d.zh + " · " + fmt(d.pop * 1e6) + "人 · " + climateName(d.climate);
  $("originHint").textContent = climateTip(d) + " 人口 " + fmt(d.pop * 1e6) + "。";
}
function enterPick() {
  G.pickMode = true;
  G.hover = null;
  $("startScreen").classList.add("picking");
  $("startScreen").style.display = "none";
  document.body.classList.add("picking");
  $("pickBar").hidden = false;
  C.cv.style.cursor = "crosshair";
  draw(performance.now());
}
function exitPick() {
  G.pickMode = false;
  G.hover = null;
  $("startScreen").classList.remove("picking");
  $("startScreen").style.display = "";
  document.body.classList.remove("picking");
  $("pickBar").hidden = true;
  C.cv.style.cursor = "default";
  draw(performance.now());
}

function onMapMove(e) {
  if (!G.s && !G.pickMode) return;
  const { x, y } = canvasXY(e);
  const r = hitRegion(x, y);
  if (r !== G.hover) {
    G.hover = r;
    C.cv.style.cursor = r ? "pointer" : G.pickMode ? "crosshair" : "default";
  }
}
function onMapClick(e) {
  if (e.target.closest && e.target.closest("#pickBar,#mapCtl,#pausedTag,#pops,#regionCard,.map-hint,#toast")) return;
  if (e.target === C.cv || (e.target.closest && e.target.closest("#mapWrap"))) { /* ok */ } else return;
  if (Globe.state.moved > 4) { Globe.state.moved = 0; return; }
  if (!G.s && G.screen === "menu") {
    const p0 = canvasXY(e);
    const rr = hitRegion(p0.x, p0.y);
    if (!rr) return;
    setOrigin(rr.id);
    SFX.click();
    toast("零号感染地区：" + (C.byId[rr.id] ? C.byId[rr.id].zh : rr.id));
    draw(performance.now());
    return;
  }
  if (!G.s && !G.pickMode) return;
  const rect = C.cv.getBoundingClientRect();
  const p1 = canvasXY(e);
  const r = hitRegion(p1.x, p1.y);
  if (G.pickMode) {
    if (!r) return;
    setOrigin(r.id);
    exitPick();
    SFX.ok();
    return;
  }
  selectRegion(r);
}

/* ---------------- HUD ---------------- */
const RESP_NAMES = ["无", "低", "中", "高", "极高", "封锁"];
const STATUS = [
  { t: 0.35, n: "潜伏期", c: 0 },
  { t: 0.75, n: "局部爆发", c: 1 },
  { t: 1.15, n: "全球大流行", c: 2 },
  { t: 1.45, n: "末日降临", c: 3 },
  { t: 9.9, n: "人类灭绝边缘", c: 4 },
];
function statusOf(s) {
  for (const st of STATUS) if (s.pressure < st.t) return st;
  return STATUS[STATUS.length - 1];
}
function setBar(id, v) { const el = $(id); if (el) el.style.width = clamp(v * 100, 0, 100) + "%"; }

function updateHud(s) {
  $("dayNum").textContent = Math.round(s.day);
  const st = statusOf(s);
  const chip = $("statusChip");
  chip.textContent = st.n;
  chip.className = "chip st-" + st.c;
  $("statInf").textContent = fmt(s.everInfected);
  $("statInfSub").textContent = pct(s.everInfected / s.pop, 2) + " 人口";
  $("statAlive").textContent = fmt(s.infected);
  $("statAliveSub").textContent = signedDaily(s.newInf || 0);
  $("statDead").textContent = fmt(s.dead);
  $("statDeadSub").textContent = pct(s.dead / s.pop, 2) + " 人口";
  $("statCure").textContent = s.cure > 0 ? s.cure.toFixed(1) + "%" : "0%";
  $("cureFill").style.width = clamp(s.cure, 0, 100) + "%";
  $("statCureSub").textContent = s.cure >= 99.99 ? "已完成 · 正在扑灭疫情" : "+" + (s.cureRate || 0).toFixed(2) + "% / 天";
  $("statDna").textContent = Math.round(s.dna);
  $("statDnaSub").textContent = "+" + (s.dnaRate || 0).toFixed(1) + " / 天";
  $("statCty").textContent = s.infectedCountries;
  $("statCtyTotal").textContent = s.regions.length;
  $("statCtySub").textContent = s.regions.filter((r) => r.cBorder).length + " 国封锁边境";
  $("miniR0").textContent = (s.r0 || 0).toFixed(1);
  $("miniLeth").textContent = pct(s.stats.leth, 1);
  $("miniMods").textContent = (s.mods || []).length;
  setBar("footSev", clamp(s.stats.sev / 1.2, 0, 1));
  setBar("footLeth", clamp(s.stats.leth / 0.6, 0, 1));
  setBar("footInf", clamp(s.stats.inf / 2, 0, 1));
  $("footSevN").textContent = s.stats.sev.toFixed(2);
  $("footLethN").textContent = pct(s.stats.leth, 1);
  $("footInfN").textContent = s.stats.inf.toFixed(2);

  /* 行动页签提示：有可用行动时亮红点 */
  let opReady = 0;
  for (const op of E.OPS) {
    if (op.only && op.only !== s.pathogen.id) continue;
    if (s.dna >= op.cost && !(s.cd[op.id] > s.day)) opReady++;
  }
  const tOps = document.querySelector('.tab[data-tab="ops"]');
  if (tOps) tOps.classList.toggle("has-new", opReady > 0 && G.tab !== "ops" && G.screen === "play");
  const tEvo = document.querySelector('.tab[data-tab="evolve"]');
  if (tEvo) {
    const aff = E.TRAITS.filter((t) => !t.locked && E.canBuy(s, t.id).ok).length;
    tEvo.classList.toggle("has-new", aff >= 2 && G.tab !== "evolve" && G.screen === "play");
  }
}

/* ---------------- 事件 chips ---------------- */
function renderChips(s) {
  const box = $("chips");
  const mods = (s.mods || []).slice(0, 5);
  box.innerHTML = "";
  for (const m of mods) {
    const d = document.createElement("div");
    const cls = m.tone === "green" ? "green" : m.tone === "blue" ? "blue" : m.tone === "red" ? "red" : "";
    d.className = "chip-mod " + cls;
    d.innerHTML = "<span>" + (m.icon || "•") + "</span><span>" + esc(m.label) + "</span><span class='cd'>" + Math.max(0, Math.ceil(m.until - s.day)) + "天</span>";
    box.appendChild(d);
  }
}

/* ---------------- 进化面板 ---------------- */
const CAT_NAMES = { t: "传播", s: "症状", a: "能力" };
function renderTraits(force) {
  const s = G.s;
  if (!s) return;
  const list = $("traitList");
  const rect = list.scrollTop;
  let html = "";
  for (const t of E.TRAITS) {
    if (t.cat !== G.cat) continue;
    const lv = s.owned[t.id] || 0;
    const chk = E.canBuy(s, t.id);
    let cls = "trait";
    let costHtml;
    if (chk.ok) {
      cls += " can";
      costHtml = chk.cost + "<i>DNA</i>";
    } else if (chk.maxed) {
      cls += " maxed";
      costHtml = "满级";
    } else if (chk.locked) {
      cls += " locked";
      costHtml = "🔒";
    } else {
      cls += " poor";
      costHtml = (chk.cost != null ? chk.cost : E.nextCost(s, t.id) || 0) + "<i>DNA</i>";
    }
    let pips = "";
    for (let i = 0; i < t.max; i++) pips += '<i class="pip' + (i < lv ? " on" : "") + '"></i>';
    html +=
      '<div class="' + cls + '" data-id="' + t.id + '">' +
      '<div class="t-ico">' + t.icon + "</div>" +
      '<div class="t-main"><div class="t-top"><span class="t-name">' + esc(t.name) + '</span>' +
      '<span class="pips">' + pips + "</span></div>" +
      '<div class="t-desc">' + esc(t.hint) + "</div>" +
      (chk.locked ? '<div class="t-lock">🔒 需要先解锁「' + esc(TRAIT_NAME(chk)) + "」</div>" : "") +
      "</div><button class='t-cost'" + (chk.ok ? "" : " disabled") + ">" + costHtml + "</button></div>";
  }
  list.innerHTML = html;
  list.scrollTop = rect;
}
function TRAIT_NAME(chk) {
  const m = /「(.+?)」/.exec(chk.msg || "");
  return m ? m[1] : "前置进化";
}
function onTraitClick(e) {
  const row = e.target.closest(".trait");
  if (!row) return;
  const id = row.dataset.id;
  const chk = E.canBuy(G.s, id);
  if (!chk.ok) {
    SFX.err();
    toast(chk.maxed ? "该进化已满级" : chk.locked ? chk.msg : "DNA 不足，需要 " + (chk.cost || 0) + " 点", false);
    return;
  }
  const res = E.buy(G.s, id);
  if (res.ok) {
    SFX.ok();
    const t = E.TRAIT_MAP[id];
    pushFeed({ kind: "evolve", text: "进化：" + t.name + " " + ["I", "II", "III", "IV", "V"][res.level - 1] });
    renderTraits(true);
    updateHud(G.s);
    updateAllBars(G.s);
  }
}

/* ---------------- 行动面板 ---------------- */
function renderOps() {
  const s = G.s;
  if (!s) return;
  const box = $("opList");
  const hint = $("opHint");
  hint.innerHTML = G.sel
    ? "当前行动目标：<b>" + esc(G.sel.zh) + "</b>（点击地图可更换）"
    : "先在地图上选择一个国家，再使用针对国家的行动。";
  let html = "";
  for (const op of E.OPS) {
    if (op.only && op.only !== s.pathogen.id) continue;
    const cd = (s.cd[op.id] || 0) - s.day;
    const poor = s.dna < op.cost;
    const ready = cd <= 0 && !poor;
    const cls = "op " + (cd > 0 ? "cool" : poor ? "poor" : "ready");
    const cdText = cd > 0 ? "冷却 " + Math.ceil(cd) + " 天" : (poor ? "DNA 不足" : "就绪");
    html +=
      '<div class="' + cls + '" data-op="' + op.id + '">' +
      '<div class="op-top"><span class="op-ico">' + op.icon + '</span><span class="op-name">' + esc(op.name) + "</span>" +
      '<span class="op-cost">' + op.cost + " DNA</span></div>" +
      '<div class="op-desc">' + esc(op.desc) + "</div>" +
      '<div class="op-meta"><span>' + (op.target === "region" ? "目标：单个国家" : "目标：全球") + "</span>" +
      '<span class="cd' + (cd <= 0 ? " ready" : "") + '">' + cdText + "</span></div></div>";
  }
  box.innerHTML = html;
}
function onOpClick(e) {
  const el = e.target.closest(".op");
  if (!el) return;
  const id = el.dataset.op;
  const op = E.OP_MAP[id];
  if (op.target === "region" && !G.sel) {
    SFX.err();
    toast("请先在地图上选择一个国家", false);
    C.cv.style.boxShadow = "inset 0 0 0 2px rgba(240,60,70,.5)";
    setTimeout(() => { C.cv.style.boxShadow = ""; }, 700);
    return;
  }
  const res = E.useOp(G.s, id, G.sel ? G.sel.id : null);
  if (!res.ok) { SFX.err(); toast(res.msg, false); return; }
  SFX.ok();
  pushFeed({ kind: "op", text: res.text });
  toast(res.text, true);
  if (res.region) G.flash[res.region] = performance.now();
  updateHud(G.s);
  updatePanels(true);
  if (G.sel) renderRegionCard(G.sel);
}

/* ---------------- 世界面板 ---------------- */
function renderIntel() {
  const s = G.s;
  if (!s) return;
  let awareSum = 0, closed = 0, fund = 0;
  for (const r of s.regions) {
    awareSum += r.aware;
    if (r.closed) closed++;
    if (r.aware > 0.15) fund += r.def.wealth * (0.55 + r.def.health * 0.09) * r.aware;
  }
  $("intAware").textContent = Math.round((awareSum / s.regions.length) * 100) + "%";
  setBar("intAwareBar", awareSum / s.regions.length);
  $("intClose").textContent = closed + "/" + s.regions.length;
  setBar("intCloseBar", closed / s.regions.length);
  $("intFund").textContent = fund.toFixed(1);
  setBar("intFundBar", fund / 40);

  const ml = $("modList");
  ml.innerHTML = (s.mods || []).map((m) =>
    '<div class="mod-row"><span>' + (m.icon || "•") + "</span><span>" + esc(m.label) + '</span><span class="cd">' + Math.max(0, Math.ceil(m.until - s.day)) + "天</span></div>"
  ).join("") || '<div class="mod-row" style="opacity:.6">暂无世界事件</div>';

  const q = G.search.trim();
  const arr = s.regions.filter((r) => !q || r.zh.indexOf(q) >= 0)
    .slice().sort((a, b) => (b.infected + b.dead) - (a.infected + a.dead));
  $("intCount").textContent = arr.length + " 个地区";
  const cl = $("ctyList");
  const sc = cl.scrollTop;
  cl.innerHTML = arr.map((r) => {
    const infPct = (r.infected + r.dead) / r.pop;
    const respCls = r.resp >= 5 ? " max" : r.resp >= 3 ? " hi" : "";
    return '<div class="cty' + (G.sel && G.sel.id === r.id ? " sel" : "") + '" data-id="' + r.id + '">' +
      '<span class="n">' + esc(r.zh) + "</span>" +
      '<span class="i">' + (infPct > 0 ? pct(infPct, 1) : "—") + "</span>" +
      '<span class="d">' + (r.dead > 0 ? fmt(r.dead) : "—") + "</span>" +
      '<span class="r' + respCls + '">' + (r.resp >= 4 ? "封" : r.resp >= 2 ? "警" : "·") + "</span></div>";
  }).join("");
  cl.scrollTop = sc;
}
function onCtyClick(e) {
  const row = e.target.closest(".cty");
  if (!row) return;
  const r = G.s.regions.find((x) => x.id === row.dataset.id);
  if (r) { selectRegion(r); G.flash[r.id] = performance.now(); if (r.def && r.def.lon != null) Globe.flyTo(r.def.lon, r.def.lat); }
}

/* ---------------- 数据面板 ---------------- */
function renderData() {
  const s = G.s;
  if (!s) return;
  const ever = Math.max(1, s.everInfected);
  const cfr = s.dead / ever;
  const hist = s.hist || [];
  let newInf = 0;
  if (hist.length >= 2) {
    const a = hist[hist.length - 1], b = hist[Math.max(0, hist.length - 2)];
    newInf = Math.max(0, (a.inf - b.inf) / Math.max(1, a.d - b.d));
  }
  const eta = s.cureRate > 0.001 ? Math.max(0, (100 - s.cure) / s.cureRate) : null;
  const kpis = [
    ["R0", (s.r0 || 0).toFixed(2)],
    ["病死率 CFR", pct(cfr, 2)],
    ["新增感染/天", fmt(newInf)],
    ["现存感染", pct(s.infected / s.pop, 1) + " 人口"],
    ["感染国家", s.infectedCountries + " / " + s.regions.length],
    ["解药预计", eta == null ? "未知" : Math.round(eta) + " 天"],
  ];
  $("kpiGrid").innerHTML = kpis.map(([k, v]) => '<div class="kpi"><span>' + k + "</span><b>" + v + "</b></div>").join("");

  drawChart($("chartInf"), hist, s);
  drawCureChart($("chartCure"), hist, s.cure);

  const tl = G.timeline.slice(-14).reverse();
  $("timeline").innerHTML = tl.map((t) =>
    '<div class="tl-row"><span class="d">' + t.d + "天</span><span>" + (t.icon || "•") + '</span><span class="t">' + esc(t.text) + "</span></div>"
  ).join("") || '<div class="tl-row"><span class="t">暂无重大事件</span></div>';
}
function sizeCanvas(cv, h) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = cv.clientWidth || 300;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  const ctx = cv.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}
function drawChart(cv, hist, s) {
  if (!cv) return;
  const h = cv.clientHeight || 74;
  const { ctx, w } = sizeCanvas(cv, h);
  ctx.clearRect(0, 0, w, h);
  if (hist.length < 2) return;
  const pad = 3;
  const maxV = Math.max(1e4, s.pop * 1.02);
  const log = (v) => Math.log10(Math.max(1, v));
  const top = log(maxV);
  const X = (i) => pad + (i / (hist.length - 1)) * (w - pad * 2);
  const Y = (v) => h - pad - (log(v) / top) * (h - pad * 2);
  const line = (key, color, fill) => {
    ctx.beginPath();
    for (let i = 0; i < hist.length; i++) {
      const x = X(i), y = Y(hist[i][key] + 1);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.lineJoin = "round"; ctx.stroke();
    if (fill) {
      ctx.lineTo(X(hist.length - 1), h - pad);
      ctx.lineTo(X(0), h - pad);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, fill); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fill();
    }
  };
  line("inf", "#e63946", "rgba(230,57,70,.22)");
  line("dead", "#8b95a3", "rgba(139,149,163,.16)");
  /* 轴标注 */
  ctx.fillStyle = "rgba(125,146,167,.85)";
  ctx.font = "9px sans-serif";
  ctx.fillText("感染", 5, 11);
  ctx.fillStyle = "rgba(139,149,163,.9)";
  ctx.fillText("死亡", 34, 11);
  ctx.fillStyle = "rgba(125,146,167,.6)";
  ctx.textAlign = "right";
  ctx.fillText(hist[hist.length - 1].d + "天", w - 5, h - 3);
  ctx.textAlign = "left";
}
function drawCureChart(cv, hist, cure) {
  if (!cv) return;
  const h = cv.clientHeight || 74;
  const { ctx, w } = sizeCanvas(cv, h);
  ctx.clearRect(0, 0, w, h);
  const pad = 3;
  ctx.strokeStyle = "rgba(120,150,180,.12)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const y = pad + (i / 4) * (h - pad * 2);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  if (hist.length < 2) return;
  const X = (i) => pad + (i / (hist.length - 1)) * (w - pad * 2);
  const Y = (v) => h - pad - (v / 100) * (h - pad * 2);
  ctx.beginPath();
  for (let i = 0; i < hist.length; i++) {
    const x = X(i), y = Y(hist[i].cure);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.strokeStyle = "#3ea2f0"; ctx.lineWidth = 1.7; ctx.lineJoin = "round"; ctx.stroke();
  ctx.lineTo(X(hist.length - 1), h - pad);
  ctx.lineTo(X(0), h - pad);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "rgba(62,162,240,.3)"); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g; ctx.fill();
  ctx.fillStyle = "#9fd0ff";
  ctx.font = "600 10px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(cure.toFixed(1) + "%", w - 6, 13);
  ctx.textAlign = "left";
}

/* ---------------- 面板切换 ---------------- */
function setTab(tab) {
  G.tab = tab;
  $$(".tab").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  $$(".pane").forEach((p) => p.classList.toggle("on", p.id === "pane-" + tab));
  updatePanels(true);
}
function updatePanels(force) {
  const now = performance.now();
  if (!force && now - G.lastPanel < 420) return;
  G.lastPanel = now;
  if (!G.s) return;
  if (G.tab === "evolve") renderTraits(force);
  else if (G.tab === "ops") renderOps();
  else if (G.tab === "intel") renderIntel();
  else if (G.tab === "data") renderData();
}
function updateAllBars(s) {
  if (G.sel) renderRegionCard(G.sel);
  renderChips(s);
}

/* ---------------- 游戏流程 ---------------- */
/* ---------------- 成就 & 存档 ---------------- */
const ACH_KEY = "plague_ach_v1", SAVE_KEY = "plague_save_v1";
const SYMPTOM_IDS = Object.keys(E.TRAIT_MAP).filter((k) => E.TRAIT_MAP[k].cat === "s");
const ACHIEVEMENTS = [
  { id: "first", icon: "🦠", name: "零号病人", desc: "完成第一局游戏", test: (s, w, n) => n >= 1 },
  { id: "win", icon: "☠", name: "灭世者", desc: "让人类灭绝", test: (s, w) => w },
  { id: "fast", icon: "⚡", name: "闪电瘟疫", desc: "200 天内灭绝人类", test: (s, w) => w && s.day <= 200 },
  { id: "hard", icon: "🌙", name: "噩梦行者", desc: "在困难难度获胜", test: (s, w) => w && s.diff.id === "hard" },
  { id: "brutal", icon: "👹", name: "地狱归来", desc: "在残酷难度获胜", test: (s, w) => w && s.diff.id === "brutal" },
  { id: "allinf", icon: "🌍", name: "无孔不入", desc: "一局内感染全部地区", test: (s) => s.infectedCountries >= s.regions.length },
  { id: "silent", icon: "🔇", name: "寂静无声", desc: "不进化任何症状并获胜", test: (s, w) => w && !SYMPTOM_IDS.some((k) => s.owned[k]) },
  { id: "evolve", icon: "🧬", name: "疯狂进化", desc: "单局购买 20 次进化", test: (s) => Object.keys(s.owned).reduce((a, k) => a + s.owned[k], 0) >= 20 },
  { id: "ops", icon: "🎭", name: "幕后黑手", desc: "单局使用 8 次主动行动", test: (s) => (s.opsUsed || 0) >= 8 },
  { id: "cure80", icon: "💉", name: "逆流而上", desc: "解药超过 80% 时仍获胜", test: (s, w) => w && s.cure >= 80 },
  { id: "diehard", icon: "🛡️", name: "百折不挠", desc: "累计完成 10 局", test: (s, w, n) => n >= 10 },
  { id: "origin8", icon: "🧭", name: "环球零号", desc: "在 8 个不同地区开局", test: (s, w, n, o) => Object.keys(o).length >= 8 },
];

function loadAch() { try { return JSON.parse(localStorage.getItem(ACH_KEY)) || {}; } catch (e) { return {}; } }
function saveAch(o) { try { localStorage.setItem(ACH_KEY, JSON.stringify(o)); } catch (e) {} }
function unlockAchievements(s, win) {
  const a = loadAch();
  a._games = (a._games || 0) + 1;
  a._origins = a._origins || {};
  a._origins[s.origin] = 1;
  const got = [];
  for (const def of ACHIEVEMENTS) {
    if (a[def.id]) continue;
    let ok = false;
    try { ok = def.test(s, win, a._games, a._origins); } catch (e) { ok = false; }
    if (ok) { a[def.id] = Date.now(); got.push(def); }
  }
  saveAch(a);
  return got;
}

function saveGame() {
  if (!G.s || G.ended) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, t: Date.now(), s: G.s })); } catch (e) { /* 空间不足忽略 */ }
}
function readSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } }
function hasSave() { const d = readSave(); return !!(d && d.s && d.s.regions && d.s.day > 0 && d.s.status === "playing"); }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }

/* 结算页成就栏 */
function renderAchievements(newOnes) {
  const a = loadAch();
  let box = $("endAch");
  if (!box) {
    box = document.createElement("div");
    box.id = "endAch";
    const grid = $("endGrid");
    grid.parentNode.insertBefore(box, grid.nextSibling);
  }
  const got = ACHIEVEMENTS.filter((d) => a[d.id]).length;
  box.innerHTML =
    '<div class="ach-h">成就 ' + got + " / " + ACHIEVEMENTS.length + "</div>" +
    '<div class="ach-chips">' +
    ACHIEVEMENTS.map((d) => '<span class="ach' + (a[d.id] ? " on" : "") + '" title="' + esc(d.desc) + '">' + d.icon + " " + d.name + "</span>").join("") +
    "</div>";
  (newOnes || []).forEach((d) => toast("成就解锁：" + d.icon + " " + d.name, true));
}

function startGame() {
  Globe.setOffset(0, 0);
  Globe.setView(0.52, 0.24, 1);
  const genes = Array.from(G.genes);
  if (genes.length !== 3) { SFX.err(); toast("请选择 3 个基因改造", false); return; }
  const s = E.create({ pathogen: G.pathogen, difficulty: G.difficulty, origin: G.origin, genes });
  if (!s || s.error) { SFX.err(); toast((s && s.error) || "创建失败", false); return; }
  s.autoChoice = false;
  G.s = s;
  G.screen = "play";
  G.ended = false;
  G.sel = null;
  G.paused = false;
  G.acc = 0;
  G.timeline = [];
  G.flash = {};
  G.routes = [];
  G.dilemma = null;
  G.hintAt = 0;
  G.deathSeen = 0;
  $("endScreen").hidden = true;
  $("startScreen").hidden = true;
  $("regionCard").hidden = true;
  $("feed").innerHTML = "";
  $("chips").innerHTML = "";
  $("newsBanner").hidden = true;
  G.bannerQ = []; G.bannerBusy = false; clearPops(); G.silent = false;
  setSpeed(1);
  fitMap();
  $("panelSub").textContent = E.PATHOGENS.find((p) => p.id === G.pathogen).name + " · " + E.DIFFS[G.difficulty].name + "难度";
  pushFeed({ kind: "end", text: "零号感染体在「" + s.regions.find((r) => r.id === G.origin).zh + "」苏醒。" });
  updateHud(s);
  updatePanels(true);
  renderChips(s);
  G.gameNo = (G.gameNo || 0) + 1;
  G.lastSaveDay = 0;
  SFX.ok();
}

/* 从存档进入游戏（复用 startGame 的 UI 初始化） */
function loadGame(data) {
  const s = E.revive(data.s);
  if (!s) { toast("存档损坏，无法载入", false); return false; }
  G.pathogen = s.pathogen.id;
  G.difficulty = s.diff.id;
  G.origin = s.origin;
  G.genes = new Set(s.genes || []);
  G.s = s;
  G.screen = "play";
  G.ended = false;
  G.sel = null;
  G.paused = false;
  G.acc = 0;
  G.timeline = [];
  G.flash = {};
  G.dilemma = null;
  G.hintAt = 0;
  G.deathSeen = 0;
  G.lastSaveDay = 0;
  $("endScreen").hidden = true;
  $("startScreen").hidden = true;
  $("regionCard").hidden = true;
  $("feed").innerHTML = "";
  $("chips").innerHTML = "";
  $("newsBanner").hidden = true;
  G.bannerQ = []; G.bannerBusy = false; clearPops(); G.silent = false;
  setSpeed(1);
  fitMap();
  $("panelSub").textContent = E.PATHOGENS.find((p) => p.id === s.pathogen.id).name + " · " + E.DIFFS[s.diff.id].name + "难度";
  pushFeed({ kind: "end", text: "已从第 " + Math.round(s.day) + " 天的存档继续——「" + (s.regions.find((r) => r.id === s.origin) || {}).zh + "」的疫情仍在蔓延。" });
  updateHud(s);
  updatePanels(true);
  renderChips(s);
  return true;
}
function stepGame(dt) {
  const s = G.s;
  const evs = E.tick(s, dt);
  if (evs && evs.length) {
    for (const ev of evs) handleEvent(ev);
  }
  if (!G.ended && s.day - (G.lastSaveDay || 0) >= 5) { G.lastSaveDay = s.day; saveGame(); }
  if (s.status !== "playing" && !G.ended) finishGame();
}

/* ---------------- 重大事件弹窗（程序生成画面） ---------------- */
/* 免费图库图片：想要 AI 图时，把这里换成 img/xxx.jpg 即可 */
const ART_PHOTOS = {
  president: "img/president.jpg",
  capital:   "img/capital.jpg",
  medical:   "img/medical.jpg",
  military:  "img/military.jpg",
  coexist:   "img/coexist.jpg",
  cure:      "img/cure.jpg",
  hotspot:   "img/hotspot.jpg",
  news:      "img/news.jpg",
};
function photoKey(ev) {
  const T = ev.title || "";
  const X = T + (ev.text || "");
  const R = [
    ["president", /元首|总统|总理|首相|主席|最高领导人|确诊/],
    ["military",  /军方|军队|军管|接管|戒严|检查站|装甲车/],
    ["capital",   /首都|沦陷|封城/],
    ["medical",   /医院|医疗|病床|崩溃/],
    ["coexist",   /共存|复工|恢复|口罩/],
    ["cure",      /解药|疫苗|实验/],
    ["hotspot",   /聚集|集会|热区|人群/],
  ];
  for (let i = 0; i < R.length; i++) if (R[i][1].test(T)) return R[i][0];
  for (let i = 0; i < R.length; i++) if (R[i][1].test(X)) return R[i][0];
  return "news";
}
/* 地区分组：不同国家用不同配图 */
const EU_SET = ["France","Germany","Italy","Spain","Portugal","Netherlands","Belgium","Switzerland",
  "Austria","Poland","Sweden","Norway","Denmark","Finland","Ireland","England","Greece","Czechia",
  "Hungary","Romania","Bulgaria","Croatia","Serbia","Slovakia","Slovenia","Lithuania","Latvia",
  "Estonia","Iceland","Luxembourg","Malta","Cyprus","Ukraine","Belarus","Moldova","Albania",
  "North Macedonia","Bosnia and Herzegovina","Montenegro"];
function artGroup(ev) {
  const id = ev.region || "";
  if (id === "China") return "China";
  if (id === "USA") return "USA";
  if (EU_SET.indexOf(id) >= 0) return "Europe";
  if (["Indonesia","Thailand","Vietnam","Philippines","Malaysia","Singapore","Myanmar",
       "Cambodia","Laos","Brunei","Timor-Leste"].indexOf(id) >= 0) return "SEAsia";
  return "";
}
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
        '<div class="maj-foot"><span id="majWhere"></span><button class="primary-btn" id="majOk">关闭</button></div>' +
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
  let fallback = "";
  try { fallback = majorArt(ev); } catch (err) { fallback = ""; }
  const key = photoKey(ev);
  const grp = artGroup(ev);
  const list = [];
  if (ev.region) list.push("img/" + key + "_" + ev.region + ".jpg");
  if (grp) list.push("img/" + key + "_" + grp + ".jpg");
  list.push("img/" + key + ".jpg");
  let idx = 0;
  img.onerror = () => {
    idx++;
    if (idx < list.length) { img.src = list[idx]; return; }
    img.onerror = null;
    if (fallback) img.src = fallback;
  };
  img.src = list[0];
  box.querySelector("#majTitle").textContent = ev.title;
  box.querySelector("#majText").textContent = ev.text;
  const where = box.querySelector("#majWhere");
  where.textContent = "📍 " + (ev.zh || "") + (ev.cap ? " · " + ev.cap : "") + " ｜ 第 " + (G.s ? Math.round(G.s.day) : 0) + " 天";
  box.hidden = false;
  requestAnimationFrame(() => box.classList.add("show"));
  /* 不暂停：弹窗只是提示，游戏继续跑 */
  clearTimeout(G.majorTimer);
  G.majorTimer = setTimeout(() => { if (G.majorOpen === ev) closeMajor(); }, 7000);
  SFX.bad();
}

function closeMajor() {
  clearTimeout(G.majorTimer);
  const box = G.majorEl;
  if (!box) return;
  box.classList.remove("show");
  box.hidden = true;
  G.majorOpen = null;
  if (G.majorQ.length) setTimeout(nextMajor, 180);
}
function EmissionPaused() { return G.paused; }
function setSpeedKeep(v) { /* 暂停但不改变速度档位 */ G.paused = v === 0 ? true : false; updatePauseTag(); }

function finishGame() {
  const s = G.s;
  G.ended = true;
  G.endAt = performance.now() + 700;
  G.paused = true;
  G.silent = false;
  updatePauseTag();
  $("newsBanner").hidden = true;
  G.bannerQ.length = 0; clearPops(); G.silent = false;
  const win = s.status === "win";
  const ever = Math.max(1, s.everInfected);
  const cfr = s.dead / ever;
  const score = E.score(s);
  /* 胜利按分数评 S/A/B/C；失败按人类坚持的时间评 B/C/D */
  const rank = win
    ? (score > 3000 ? "S" : score > 1800 ? "A" : score > 900 ? "B" : "C")
    : (s.cure >= 100 && s.day >= 260 ? "B" : s.cure >= 100 ? "C" : "D");
  G.endInfo = { win, score, rank };
  clearPops();
  $("endScreen").hidden = false;
  const card = $("endScreen").querySelector(".end-card");
  card.className = "end-card " + (win ? "win" : "lose");
  $("endIco").textContent = win ? "☠" : "💉";
  const ruin = !win && s.dead / s.pop > 0.5;
  $("endTitle").textContent = win ? "人类灭绝" : ruin ? "人类惨胜" : "人类幸存";
  $("endDesc").textContent = win
    ? "最后一例人类死亡。城市、实验室与互联网归于寂静——这场瘟疫赢了。"
    : ruin
    ? "解药赶在最后完成了，但世界已十不存一。人类赢了，代价是文明本身。"
    : "解药完成并大规模接种，最后一例感染者被治愈。病原体灭绝。";
  $("endRank").innerHTML = win
    ? '评分 <b>' + score + "</b> · 评级 <b>" + rank + "</b>"
    : '坚持 <b>' + Math.round(s.day) + "</b> 天 · 人类评级 <b>" + rank + "</b>";
  const rows = [
    ["存活天数", Math.round(s.day) + " 天"],
    ["累计感染", fmt(s.everInfected)],
    ["死亡人数", fmt(s.dead)],
    ["病死率", pct(cfr, 1)],
    ["解药进度", s.cure.toFixed(1) + "%"],
    ["感染地区", s.infectedCountries + " / " + s.regions.length],
  ];
  $("endGrid").innerHTML = rows.map(([k, v]) => "<div><span>" + k + "</span><b>" + v + "</b></div>").join("");
  const hl = G.timeline.filter((t) => t.kind === "news" || t.kind === "dilemma" || t.kind === "mutate").slice(-4);
  $("endTimeline").innerHTML = hl.map((t) =>
    '<div class="tl-row"><span class="d">' + t.d + "天</span><span>" + (t.icon || "•") + '</span><span class="t">' + esc(t.text) + "</span></div>"
  ).join("") || "";
  if (win) SFX.win(); else SFX.lose();
  clearSave();
  renderAchievements(unlockAchievements(s, win));
  $("endScreen").scrollTop = 0;
}
function setSpeed(sp) {
  G.speed = sp;
  G.paused = sp === 0;
  $$(".spd").forEach((b) => b.classList.toggle("active", Number(b.dataset.speed) === sp));
  updatePauseTag();
}
function togglePause() {
  if (G.screen !== "play" || G.ended) return;
  setSpeed(G.speed === 0 ? G.lastSpeed || 1 : 0);
  if (G.speed > 0) G.lastSpeed = G.speed;
}
function updatePauseTag() {
  const el = $("pausedTag");
  const show = G.screen === "play" && !G.ended && (G.paused || !!G.dilemma);
  el.hidden = !show;
  if (G.dilemma) el.textContent = "时间静止 · 等待你的抉择";
  else el.textContent = "已暂停 · 按空格继续 · 暂停时仍可进化";
}

/* ---------------- 主循环 ---------------- */
function loop(ts) {
  requestAnimationFrame(loop);
  if (!G.last) G.last = ts;
  const dt = Math.min(0.2, (ts - G.last) / 1000);
  G.last = ts;
  Globe.tick(dt);

  if (G.screen === "play" && G.s && G.s.status === "playing" && !G.paused) {
    G.acc += dt * G.speed * DAY_PER_SEC;
    let guard = 0;
    while (G.acc >= STEP && guard++ < 60) {
      G.acc -= STEP;
      stepGame(STEP);
      if (G.s.status !== "playing") break;
    }
    if (G.s.status !== "playing" && !G.ended) finishGame();
  }

  const now = performance.now();
  if (G.s || G.screen === "menu") {
    if (now - G.lastPaint > 32) { G.lastPaint = now; draw(now); }
  }
  if (G.s) {
    if (now - G.lastHud > 120) {
      G.lastHud = now;
      updateHud(G.s);
      updateAllBars(G.s);
      if (G.hover && !G.sel) { /* noop */ }
    }
    updatePanels(false);
    tickBanner(now);
    if (!G.started) { G.started = true; }
    if (G.s.day > 8 && !G.hintAt && G.s.day < 9) {
      G.hintAt = 1;
      toast("提示：先点开右侧「进化」提升传播，再点地图查看各国疫情", true);
    }
  }
  if (G.ended && G.endAt && now > G.endAt + 400 && $("endScreen").hidden === false) {
    // 已展示
  }
}

/* ---------------- 开始界面 ---------------- */
function buildStart() {
  /* 病原体 */
  const pg = $("pathogenGrid");
  pg.innerHTML = E.PATHOGENS.map((p) =>
    '<div class="pcard' + (p.id === G.pathogen ? " on" : "") + '" data-id="' + p.id + '">' +
    '<div class="pi">' + p.icon + '</div><div class="pn">' + p.name + "</div>" +
    '<div class="pt">' + p.tag + "</div><div class='pd'>" + p.desc + "</div></div>"
  ).join("");
  pg.addEventListener("click", (e) => {
    const c = e.target.closest(".pcard");
    if (!c) return;
    G.pathogen = c.dataset.id;
    $$(".pcard").forEach((x) => x.classList.toggle("on", x.dataset.id === G.pathogen));
    SFX.click();
  });

  /* 难度 */
  const dr = $("diffRow");
  dr.innerHTML = Object.values(E.DIFFS).map((d) =>
    '<div class="dcard' + (d.id === G.difficulty ? " on" : "") + '" data-id="' + d.id + '">' +
    "<div class=\"dhead\"><b>" + d.name + "</b><em>" + d.tag + "</em></div><span>" + d.desc + "</span></div>"
  ).join("");
  dr.addEventListener("click", (e) => {
    const c = e.target.closest(".dcard");
    if (!c) return;
    G.difficulty = c.dataset.id;
    $$(".dcard").forEach((x) => x.classList.toggle("on", x.dataset.id === G.difficulty));
    SFX.click();
  });

  /* 基因 */
  const gg = $("geneGrid");
  gg.innerHTML = E.GENES.map((g) =>
    '<div class="gcard" data-id="' + g.id + '">' +
    '<div class="gi">' + g.icon + '</div><div><div class="gn">' + g.name + "</div>" +
    '<div class="gd">' + g.desc + '</div><div class="gk">' + geneChips(g.eff) + "</div></div></div>"
  ).join("");
  gg.addEventListener("click", (e) => {
    const c = e.target.closest(".gcard");
    if (!c) return;
    const id = c.dataset.id;
    if (G.genes.has(id)) G.genes.delete(id);
    else if (G.genes.size >= 3) { SFX.err(); toast("最多选择 3 个基因", false); return; }
    else G.genes.add(id);
    c.classList.toggle("on", G.genes.has(id));
    $("geneCount").textContent = G.genes.size + "/3";
    SFX.click();
  });

  /* 零号地区（地图点选） */
  $("btnPickOrigin").addEventListener("click", () => { SFX.click(); enterPick(); });
  $("btnPickCancel").addEventListener("click", () => { exitPick(); });
  updateOriginLabel();
}
function showMenu() {
  G.screen = "menu";
  const narrow = C.cssW < 780;
  Globe.setOffset(narrow ? 0 : -C.cssW * 0.1, narrow ? -C.cssH * 0.30 : -6);
  Globe.setView(narrow ? 0.9 : 0.52, 0.22, narrow ? 0.9 : 0.96);
  G.s = null;
  G.ended = false;
  G.dilemma = null;
  $("endScreen").hidden = true;
  $("startScreen").hidden = false;
  $("regionCard").hidden = true;
  $("newsBanner").hidden = true;
  $("chips").innerHTML = "";
  $("pausedTag").hidden = true;
  if (G.pickMode) {
    G.pickMode = false;
    $("startScreen").classList.remove("picking"); document.body.classList.remove("picking");
    $("pickBar").hidden = true;
  }
  refreshContinue();
}

/* 主菜单上的「继续上次」按钮 */
function refreshContinue() {
  const old = $("btnContinue");
  if (old) old.remove();
  const d = readSave();
  if (!d || !d.s || d.s.status !== "playing" || !(d.s.day > 0)) return;
  const b = document.createElement("button");
  b.id = "btnContinue";
  b.className = "btn-continue";
  const zh = (d.s.regions.find((r) => r.id === d.s.origin) || {}).zh || "";
  b.innerHTML = "继续上次 · 第 " + Math.round(d.s.day) + " 天" + (zh ? " · " + zh : "");
  b.addEventListener("click", () => {
    if (loadGame(d)) { SFX.ok(); toast("存档已载入", true); }
  });
  const b2 = document.createElement("button");
  b2.id = "btnDiscard";
  b2.className = "btn-discard";
  b2.textContent = "放弃存档";
  b2.addEventListener("click", () => { clearSave(); refreshContinue(); toast("存档已删除", false); });
  const row = document.createElement("div");
  row.className = "continue-row";
  row.appendChild(b); row.appendChild(b2);
  $("btnStart").parentNode.insertBefore(row, $("btnStart"));
}

/* ---------------- 绑定 ---------------- */
function bind() {
  C.cv.addEventListener("mousemove", onMapMove);
  C.cv.addEventListener("mouseleave", () => { G.hover = null; });
  $("mapWrap").addEventListener("click", onMapClick);
  Globe.onTap = function (e) {
    if (G.pickMode || (!G.s && G.screen === "menu")) onMapClick(e);
  };
  /* 选地区模式：捕获阶段监听，避免任何浮层遮挡点击 */
  document.addEventListener("click", function (e) {
    if (!G.pickMode) return;
    if (e.target && e.target.closest && e.target.closest("#pickBar,#btnPickCancel")) return;
    onMapClick(e);
  }, true);
  const zc = () => { const V = Globe.state; return [V.cx, V.cy]; };
  $("btnZoomIn").addEventListener("click", () => { const c = zc(); Globe.zoomAt(1.28, c[0], c[1]); });
  $("btnZoomOut").addEventListener("click", () => { const c = zc(); Globe.zoomAt(1 / 1.28, c[0], c[1]); });
  $("btnGlobeReset").addEventListener("click", () => Globe.setView(0.35, 0.25, 1));

  $$(".spd").forEach((b) => b.addEventListener("click", () => {
    if (G.screen !== "play") return;
    const sp = Number(b.dataset.speed);
    if (sp > 0) G.lastSpeed = sp;
    setSpeed(sp);
    SFX.click();
  }));
  $("btnRestart").addEventListener("click", () => {
    if (G.s && !G.ended && !confirm("放弃当前对局并重新开始？")) return;
    showMenu();
  });
  const rotBtn = $("btnRotate");
  if (rotBtn) {
    rotBtn.addEventListener("click", () => { setRot(!G_ROT); toast(G_ROT ? "已翻转横屏" : "已恢复竖屏"); });
    if (!isPortraitPhone()) rotBtn.style.display = "none";
  }
  $("btnSound").addEventListener("click", () => {
    G.sound = !G.sound;
    $("btnSound").textContent = G.sound ? "🔊" : "🔇";
    $("btnSound").classList.toggle("off", !G.sound);
    if (G.sound) SFX.click();
  });

  $$(".tab").forEach((b) => b.addEventListener("click", () => { if (G.screen === "play") { setTab(b.dataset.tab); SFX.click(); } }));
  $("catSeg").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    G.cat = b.dataset.cat;
    $$("#catSeg button").forEach((x) => x.classList.toggle("on", x === b));
    renderTraits(true);
    SFX.click();
  });
  $("traitList").addEventListener("click", onTraitClick);
  $("opList").addEventListener("click", onOpClick);
  $("ctyList").addEventListener("click", onCtyClick);
  $("intSearch").addEventListener("input", (e) => { G.search = e.target.value; renderIntel(); });
  $("rcClose").addEventListener("click", () => selectRegion(null));
  $("rcTarget").addEventListener("click", () => {
    if (!G.sel) return;
    G.opTarget = G.sel.id;
    toast("已将「" + G.sel.zh + "」设为行动目标", true);
    renderRegionCard(G.sel);
  });

  $("btnStart").addEventListener("click", () => { startGame(); });
  $("btnAgain").addEventListener("click", () => { startGame(); });
  $("btnBackMenu").addEventListener("click", () => { showMenu(); });
  $("newsBanner").querySelector(".b-close").addEventListener("click", () => {
    $("newsBanner").classList.remove("show");
    $("newsBanner").hidden = true;
    G.bannerBusy = false;
    G.bannerQ = [];
  });

  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape" && G.pickMode) { exitPick(); return; }
    if (e.code === "Space") { e.preventDefault(); if (G.screen === "play") togglePause(); }
    if (e.key === "1" || e.key === "2" || e.key === "3") { if (G.screen === "play") { G.lastSpeed = Number(e.key); setSpeed(Number(e.key)); } }
  });
  window.addEventListener("resize", () => { if (G.s) { fitMap(); } });
}

/* ---------------- 自动测试钩子 ---------------- */
const BOT_ORDER = ["air", "water", "cold", "heat", "insect", "drug", "cough", "fever", "vomit", "diarrhea", "pneumonia", "immune", "organ", "total", "stealth", "stabil", "env", "necrosis", "bird", "rodent", "blood"];
const BOT_SPREAD = ["air", "water", "insect", "rodent", "bird", "blood", "heat", "cold", "stabil", "stealth"];
const BOT_KILL = ["cough", "fever", "vomit", "diarrhea", "pneumonia", "immune", "organ", "necrosis", "total", "drug", "heat", "cold"];
function botBuy(s) {
  const kill = s.infected / s.pop > 0.32 || (s.day > 170 && s.cure > 55);
  for (const id of (kill ? BOT_KILL : BOT_SPREAD)) {
    const chk = E.canBuy(s, id);
    if (chk.ok && E.buy(s, id).ok) return true;
  }
  return false;
}
function autoTest(days, pathogen, mode) {
  G.pathogen = pathogen || "bacteria";
  G.genes = new Set(["gDna", "gInf", "gAir"]);
  startGame();
  G.silent = true;
  const s = G.s;
  const smart = mode === "smart";
  const target = days;
  let guard = 0;
  while (s.day < target && s.status === "playing" && guard++ < 40000) {
    stepGame(STEP);
    if (s.pendingDilemma) {
      if (mode === "smart" && G.dilemma) chooseDilemma(0);
      else if (mode === "smart") E.chooseDilemma(s, 0);
      else s.autoChoice = true;
    }
    if (smart && s.day - (G.lastBuy || 0) >= 9) { G.lastBuy = s.day; for (let k = 0; k < 6; k++) if (!botBuy(s)) break; }
  }
  if (s.status !== "playing") finishGame();
  if (G.dilemma) { G.dilemma = null; $("dilemma").hidden = true; }
  G.paused = true;
  G.silent = false;
  updatePauseTag();
  updateHud(s);
  updatePanels(true);
  draw(performance.now());
}

function parseHash() {
  const h = location.hash.replace(/^#/, "");
  if (!h) return;
  if (h === "menu") { showMenu(); return; }
  const m = /^auto(\d+)(?:,([a-z]*))?(?:,([a-z]*))?$/.exec(h);
  if (m) {
    const days = Number(m[1]);
    const path = m[2] && E.PATHOGENS.some((p) => p.id === m[2]) ? m[2] : "bacteria";
    autoTest(days, path, m[3] || "");
  }
}

/* ---------------- 启动 ---------------- */
let rotT = 0;
function syncRot() {
  clearTimeout(rotT);
  rotT = setTimeout(() => {
    const p = isPortraitPhone();
    const hint = document.getElementById("rotHint");
    if (hint) hint.hidden = !p || G_rotHintOff;
    if (!p && G_ROT) setRot(false); else fitMap();
  }, 180);
}
function boot() {
  /* 不强制旋转：竖屏用竖屏排版，横屏用横屏排版 */
  window.addEventListener("resize", syncRot);
  window.addEventListener("orientationchange", syncRot);
  setTimeout(syncRot, 60); syncRot();   /* 启动即判定 */
  const skipBtn = document.getElementById("rotHintSkip");
  if (skipBtn) skipBtn.addEventListener("click", () => {
    G_rotHintOff = true;
    const h = document.getElementById("rotHint"); if (h) h.hidden = true;
  });
  if (window.visualViewport) window.visualViewport.addEventListener("resize", syncRot);
  setupMap();
  buildStart();
  bind();
  setTab("evolve");
  draw(performance.now());
  requestAnimationFrame(loop);
  parseHash();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();

window.__PLAGUE = { G, E, startGame, autoTest, selectRegion, setTab, handleEvent, nextMajor };
})();

/* ============================================================
   globe.js — 正交投影地球：渲染 / 拖拽 / 缩放 / 经纬度拾取
   视角参数：yaw = 中心经度(rad)，pitch = 中心纬度(rad)，zoom
   ============================================================ */
const Globe = (function () {
  const V = {
    cv: null, ctx: null, cssW: 1, cssH: 1, dpr: 1,
    yaw: 0.52, pitch: 0.22, zoom: 1.0,
    cx: 0, cy: 0, R: 100,
    ca: 1, sa: 0, cp: 1, sp: 0,
    vx: 0, vy: 0, dragging: false, lastX: 0, lastY: 0, moved: 0,
    ox: 0, oy: 0,
    onHover: null, onClick: null,
  };

  function parseRings(str) {
    if (!str) return [];
    const rings = [];
    for (const part of str.split("|")) {
      if (!part) continue;
      const pts = [];
      for (const p of part.split(";")) {
        const i = p.indexOf(",");
        if (i < 0) continue;
        pts.push([+p.slice(0, i), +p.slice(i + 1)]);
      }
      if (pts.length >= 3) rings.push(pts);
    }
    return rings;
  }

  function init(canvas) {
    V.cv = canvas;
    V.ctx = canvas.getContext("2d");
    bind();
  }
  function resize(w, h, dpr) {
    V.cssW = w; V.cssH = h; V.dpr = dpr || 1;
    V.cv.width = Math.round(w * V.dpr);
    V.cv.height = Math.round(h * V.dpr);
    V.cx = w / 2; V.cy = h / 2;
    updateView();
  }
  function baseR() { return Math.min(V.cssW, V.cssH) * 0.455; }
  function updateView() {
    V.ca = Math.cos(V.yaw); V.sa = Math.sin(V.yaw);
    V.cp = Math.cos(V.pitch); V.sp = Math.sin(V.pitch);
    V.R = baseR() * V.zoom;
  }
  /* 经纬度 -> 视图坐标 {x: 东, y: 上, d: 深度(>0 面向观察者)} */
  function vec(lon, lat) {
    const la = lat * Math.PI / 180, lo = lon * Math.PI / 180 - V.yaw;
    const cl = Math.cos(la);
    const x1 = cl * Math.cos(lo), y1 = cl * Math.sin(lo), z1 = Math.sin(la);
    const d = x1 * V.cp + z1 * V.sp;
    const e = y1;
    const u = -x1 * V.sp + z1 * V.cp;
    return [e, d, u];
  }
  function project(lon, lat) {
    const v = vec(lon, lat);
    return { x: V.cx + V.ox + v[0] * V.R, y: V.cy + V.oy - v[2] * V.R, d: v[1] };
  }
  function clipRing(ring) {
    const out = [];
    const n = ring.length;
    let prev = vec(ring[n - 1][0], ring[n - 1][1]);
    let prevIn = prev[1] > 0;
    for (let i = 0; i < n; i++) {
      const cur = vec(ring[i][0], ring[i][1]);
      const curIn = cur[1] > 0;
      if (curIn !== prevIn) {
        const t = prev[1] / (prev[1] - cur[1]);
        let e = prev[0] + (cur[0] - prev[0]) * t;
        let u = prev[2] + (cur[2] - prev[2]) * t;
        const len = Math.hypot(e, u) || 1;
        e /= len; u /= len;
        out.push({ x: V.cx + V.ox + e * V.R, y: V.cy + V.oy - u * V.R });
      }
      if (curIn) out.push({ x: V.cx + V.ox + cur[0] * V.R, y: V.cy + V.oy - cur[2] * V.R });
      prev = cur; prevIn = curIn;
    }
    return out.length >= 3 ? out : null;
  }
  function fillRing(ring, color) {
    const pts = clipRing(ring);
    if (!pts) return false;
    const c = V.ctx;
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
    c.closePath();
    if (color) { c.fillStyle = color; c.fill(); }
    return true;
  }
  function strokeRing(ring, color, width) {
    const pts = clipRing(ring);
    if (!pts) return false;
    const c = V.ctx;
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
    c.closePath();
    c.strokeStyle = color; c.lineWidth = width || 1; c.stroke();
    return true;
  }
  function visible(lon, lat) { return vec(lon, lat)[1] > 0.02; }

  /* 屏幕点 -> 经纬度 */
  function unproject(px, py) {
    const e = (px - V.cx - V.ox) / V.R;
    const u = -(py - V.cy - V.oy) / V.R;
    const r2 = e * e + u * u;
    if (r2 > 1) return null;
    const d = Math.sqrt(1 - r2);
    const x1 = d * V.cp - u * V.sp;
    const z1 = d * V.sp + u * V.cp;
    const lat = Math.asin(Math.max(-1, Math.min(1, z1))) * 180 / Math.PI;
    const lon = (V.yaw + Math.atan2(e, x1)) * 180 / Math.PI;
    return { lon: ((lon + 540) % 360) - 180, lat: lat };
  }
  /* 两点球面弧（抬升一点，避免被地表吞掉） */
  function arc(aLon, aLat, bLon, bLat, steps) {
    const p1 = sph(aLon, aLat), p2 = sph(bLon, bLat);
    const dot = Math.max(-1, Math.min(1, p1[0] * p2[0] + p1[1] * p2[1] + p1[2] * p2[2]));
    const om = Math.acos(dot);
    const sin = Math.sin(om) || 1e-6;
    const n = steps || 24;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = Math.sin((1 - t) * om) / sin, b = Math.sin(t * om) / sin;
      const x = p1[0] * a + p2[0] * b, y = p1[1] * a + p2[1] * b, z = p1[2] * a + p2[2] * b;
      const v = vecV(x * 1.01, y * 1.01, z * 1.01);
      pts.push({ x: V.cx + v[0] * V.R, y: V.cy - v[2] * V.R, d: v[1] });
    }
    return pts;
  }
  function sph(lon, lat) {
    const la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
    return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
  }
  function vecV(x0, y0, z0) {
    const x1 = x0 * V.ca + y0 * V.sa, y1 = y0 * V.ca - x0 * V.sa, z1 = z0;
    const d = x1 * V.cp + z1 * V.sp;
    const e = y1;
    const u = -x1 * V.sp + z1 * V.cp;
    return [e, d, u];
  }

  /* ---------- 卫星影像贴图 ---------- */
  const IMG = { tex: null, data: null, W: 0, H: 0, ready: false, cv: null, ctx: null, key: "" };
  function setTexture(img) {
    if (!img) return;
    IMG.tex = img;
    try {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth || img.width;
      c.height = img.naturalHeight || img.height;
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      IMG.data = g.getImageData(0, 0, c.width, c.height).data;
      IMG.W = c.width; IMG.H = c.height;
      IMG.ready = true;
      IMG.key = "";
    } catch (e) {
      IMG.ready = false;
    }
  }
  function imagery(maxSize) {
    if (!IMG.ready) return null;
    const S = Math.max(220, Math.min(1000, Math.round(V.dragging ? 380 : maxSize)));
    const key = S + "|" + V.yaw.toFixed(4) + "|" + V.pitch.toFixed(4);
    if (IMG.key === key && IMG.cv) return IMG.cv;
    if (!IMG.cv) { IMG.cv = document.createElement("canvas"); IMG.ctx = IMG.cv.getContext("2d"); }
    IMG.cv.width = S; IMG.cv.height = S;
    const out = IMG.ctx.createImageData(S, S);
    const px = out.data;
    const d2 = IMG.data, TW = IMG.W, TH = IMG.H;
    const cp = V.cp, sp = V.sp, cy = V.ca, sy = V.sa;
    const half = S / 2;
    for (let y = 0; y < S; y++) {
      const u = -((y + 0.5) - half) / half;
      for (let x = 0; x < S; x++) {
        const e = ((x + 0.5) - half) / half;
        const r2 = e * e + u * u;
        const o = (y * S + x) * 4;
        if (r2 > 1) { px[o + 3] = 0; continue; }
        const dd = Math.sqrt(1 - r2);
        const x1 = dd * cp - u * sp;
        const z1 = dd * sp + u * cp;
        const lon = Math.atan2(e, x1) ;
        const lat = Math.asin(z1 > 1 ? 1 : z1 < -1 ? -1 : z1);
        let tx = ((lon + V.yaw + Math.PI) / (Math.PI * 2)) * TW;
        let ty = (0.5 - lat / Math.PI) * TH;
        tx = ((tx % TW) + TW) % TW;
        if (ty < 0) ty = 0; else if (ty > TH - 1) ty = TH - 1;
        const x0 = tx | 0, y0 = ty | 0;
        const fx = tx - x0, fy = ty - y0;
        const x1i = (x0 + 1) % TW, y1i = y0 + 1 < TH ? y0 + 1 : y0;
        const a = (y0 * TW + x0) * 4, b = (y0 * TW + x1i) * 4;
        const c2 = (y1i * TW + x0) * 4, d4 = (y1i * TW + x1i) * 4;
        const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
        px[o] = d2[a] * w00 + d2[b] * w10 + d2[c2] * w01 + d2[d4] * w11;
        px[o + 1] = d2[a + 1] * w00 + d2[b + 1] * w10 + d2[c2 + 1] * w01 + d2[d4 + 1] * w11;
        px[o + 2] = d2[a + 2] * w00 + d2[b + 2] * w10 + d2[c2 + 2] * w01 + d2[d4 + 2] * w11;
        const edge = (1 - Math.sqrt(r2)) * S * 0.5;
        px[o + 3] = edge < 1.6 ? Math.round(255 * (edge / 1.6)) : 255;
      }
    }
    IMG.ctx.putImageData(out, 0, 0);
    IMG.key = key;
    return IMG.cv;
  }
  function setOffset(x, y) { V.ox = x || 0; V.oy = y || 0; }
  function hasTexture() { return IMG.ready; }

  function setView(yaw, pitch, zoom) {
    if (yaw != null) V.yaw = yaw;
    if (pitch != null) V.pitch = Math.max(-1.3, Math.min(1.3, pitch));
    if (zoom != null) V.zoom = Math.max(0.85, Math.min(6, zoom));
    updateView();
  }
  function getView() { return { yaw: V.yaw, pitch: V.pitch, zoom: V.zoom }; }
  function setRot(v) { V.rot = !!v; }
  function canvasPoint(cx, cy) {
    const r = V.cv.getBoundingClientRect();
    if (!V.rot) return { x: cx - r.left, y: cy - r.top };
    return { x: cy - r.top, y: r.right - cx };
  }
  function zoomAt(f, px, py) {
    const before = unproject(px, py);
    V.zoom = Math.max(0.85, Math.min(6.5, V.zoom * f));
    updateView();
    const after = unproject(px, py);
    if (before && after) {
      V.yaw += (before.lon - after.lon) * Math.PI / 180;
      V.pitch = Math.max(-1.3, Math.min(1.3, V.pitch - (before.lat - after.lat) * Math.PI / 180));
      updateView();
    }
  }
  function flyTo(lon, lat, z) {
    setView(lon * Math.PI / 180, lat * Math.PI / 180, z || Math.max(V.zoom, 2.0));
  }
  function tick(dt) {
    if (V.dragging) return;
    if (Math.abs(V.vx) < 1e-4 && Math.abs(V.vy) < 1e-4) return;
    V.yaw += V.vx * dt;
    V.pitch = Math.max(-1.3, Math.min(1.3, V.pitch + V.vy * dt));
    V.vx *= Math.pow(0.015, dt);
    V.vy *= Math.pow(0.015, dt);
    updateView();
  }

  const PTS = new Map();
  let pinchD = 0;
  function bind() {
    const cv = V.cv;
    cv.style.touchAction = "none";
    cv.addEventListener("pointerdown", (e) => {
      PTS.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (PTS.size === 2) {
        const [a, b] = [...PTS.values()];
        pinchD = Math.hypot(a.x - b.x, a.y - b.y);
        V.dragging = false;
        return;
      }
      V.dragging = true; V.moved = 0;
      V.lastX = e.clientX; V.lastY = e.clientY;
      V.vx = 0; V.vy = 0;
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      cv.classList.add("grabbing");
    });
    cv.addEventListener("pointermove", (e) => {
      if (PTS.has(e.pointerId)) PTS.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (PTS.size === 2) {
        const [a, b] = [...PTS.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchD > 0 && d > 0) {
          const r = cv.getBoundingClientRect();
          zoomAt(d / pinchD, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        }
        pinchD = d;
        return;
      }
      if (!V.dragging) { if (V.onHover) V.onHover(e); return; }
      let dx = e.clientX - V.lastX, dy = e.clientY - V.lastY;
      if (V.rot) { const t = dy; dy = -dx; dx = t; }
      V.lastX = e.clientX; V.lastY = e.clientY;
      V.moved += Math.abs(dx) + Math.abs(dy);
      const k = 0.0046 / Math.sqrt(V.zoom);
      V.yaw -= dx * k;
      V.pitch = Math.max(-1.3, Math.min(1.3, V.pitch + dy * k));
      V.vx = -dx * k * 14; V.vy = dy * k * 14;
      updateView();
    });
    const up = (e) => {
      PTS.delete(e.pointerId);
      if (PTS.size < 2) pinchD = 0;
      if (!V.dragging) return;
      const tap = V.moved < 9;
      V.dragging = false;
      if (tap && V.onTap) { try { V.onTap(e); } catch (err) {} }
      cv.classList.remove("grabbing");
      try { cv.releasePointerCapture(e.pointerId); } catch (err) {}
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", (e) => {
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    cv.addEventListener("dblclick", () => { setView(0.52, 0.22, 1); });
  }

  return {
    init, resize, setView, getView, zoomAt, flyTo, tick, updateView,
    project, visible, unproject, clipRing, fillRing, strokeRing, arc, parseRings,
    setTexture, imagery, setOffset, hasTexture, setRot, canvasPoint,
    get state() { return V; },
  };
})();
if (typeof module !== "undefined") module.exports = Globe;

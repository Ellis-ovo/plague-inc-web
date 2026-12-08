# -*- coding: utf-8 -*-
import json, math, os

SRC = r"plague/build/world3.dat"
OUT = r"plague/map-data.js"
W, H = 1000.0, 500.0

data = json.load(open(SRC, encoding="utf-8"))

DROP = {"Antarctica", "French Southern and Antarctic Lands", "Fr. S. Antarctic Lands"}

from regions_data import REGION_DEFS, MERGE

PLAYABLE = {d[0] for d in REGION_DEFS}


def rings_of(geom):
    t = geom["type"]
    if t == "Polygon":
        return [geom["coordinates"][0]]
    if t == "MultiPolygon":
        return [p[0] for p in geom["coordinates"]]
    return []


def unwrap(ring):
    """make longitudes continuous across the antimeridian, drop dup closing pt"""
    pts = [[float(x), float(y)] for x, y in ring]
    if len(pts) > 1 and pts[0] == pts[-1]:
        pts = pts[:-1]
    out = []
    prev = pts[0][0]
    off = 0.0
    for x, y in pts:
        x2 = x + off
        while x2 - prev > 180:
            off -= 360
            x2 -= 360
        while x2 - prev < -180:
            off += 360
            x2 += 360
        out.append([x2, y])
        prev = x2
    return out


def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    # iterative RDP
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = pts[a]
        bx, by = pts[b]
        dx, dy = bx - ax, by - ay
        d2 = dx * dx + dy * dy
        best = -1.0
        idx = -1
        for i in range(a + 1, b):
            px, py = pts[i]
            if d2 == 0:
                dist = (px - ax) ** 2 + (py - ay) ** 2
            else:
                t = ((px - ax) * dx + (py - ay) * dy) / d2
                t = max(0.0, min(1.0, t))
                qx, qy = ax + t * dx, ay + t * dy
                dist = (px - qx) ** 2 + (py - qy) ** 2
            if dist > best:
                best = dist
                idx = i
        if best > eps * eps:
            keep[idx] = True
            stack.append((a, idx))
            stack.append((idx, b))
    return [p for p, k in zip(pts, keep) if k]


def to_path(rings, eps, dx=0.0):
    parts = []
    for r in rings:
        pts = unwrap(r)
        if len(pts) < 4:
            continue
        pts = rdp(pts, eps)
        if len(pts) < 3:
            continue
        s = []
        for x, y in pts:
            px = (x + 180.0) / 360.0 * W
            py = (90.0 - y) / 180.0 * H
            s.append("%.1f %.1f" % (px, py))
        parts.append("M" + "L".join(s) + "Z")
    return "".join(parts)


def bbox(rings):
    xs = [p[0] for r in rings for p in r]
    ys = [p[1] for r in rings for p in r]
    return min(xs), min(ys), max(xs), max(ys)


def area(ring):
    a = 0.0
    n = len(ring)
    for i in range(n):
        x1, y1 = ring[i]
        x2, y2 = ring[(i + 1) % n]
        a += x1 * y2 - x2 * y1
    return abs(a) / 2.0


def inside(pt, ring):
    x, y = pt
    c = False
    n = len(ring)
    j = n - 1
    for i in range(n):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi):
            c = not c
        j = i
    return c


def label_point(rings):
    best = max(rings, key=lambda r: area(unwrap(r)))
    r = unwrap(best)
    x0, y0, x1, y1 = bbox([r])
    cands = []
    for gy in range(5):
        for gx in range(5):
            cands.append((x0 + (x1 - x0) * (gx + 0.5) / 5, y0 + (y1 - y0) * (gy + 0.5) / 5))
    cands.sort(key=lambda p: (p[0] - (x0 + x1) / 2) ** 2 + (p[1] - (y0 + y1) / 2) ** 2)
    for p in cands:
        if inside(p, r):
            return p
    return ((x0 + x1) / 2, (y0 + y1) / 2)


feats = {}
for f in data["features"]:
    nm = f["properties"].get("name", "")
    if nm in DROP:
        continue
    feats[nm] = f

# ---------- background land ----------
land_parts = []
LAND_G = []
total_pts = 0
for nm, f in feats.items():
    rs = [r for r in rings_of(f["geometry"]) if len(r) >= 4]
    for r in rs:
        u = unwrap(r)
        if len(u) >= 4:
            LAND_G.append([[round(a, 2), round(b, 2)] for a, b in u])
    p = to_path(rs, 0.22)
    if p:
        land_parts.append(p)
        total_pts += p.count("L")
LAND = "".join(land_parts)

# ---------- playable regions ----------
regions = []
lons, lats = [], []
for nm, zh, pop, clim, wealth, health, air, sea in REGION_DEFS:
    f = feats.get(nm)
    if not f:
        print("MISSING", nm)
        continue
    rs_all = [r for r in rings_of(f["geometry"]) if len(r) >= 6]
    # drop micro islands to keep visual clean
    rs = [r for r in rs_all if abs(area(unwrap(r))) > 0.35]
    if not rs:
        rs = [r for r in rs_all if abs(area(unwrap(r))) > 0.02]
    if not rs and rs_all:
        rs = [max(rs_all, key=lambda r: abs(area(unwrap(r))))]
    path = to_path(rs, 0.09)
    lp = label_point(rs) if rs else None
    if lp is None:
        print("NO LABEL", nm)
        continue
    px = (lp[0] + 180.0) / 360.0 * W
    py = (90.0 - lp[1]) / 180.0 * H
    regions.append({
        "id": nm, "zh": zh, "pop": pop, "climate": clim,
        "wealth": wealth, "health": health, "air": air, "sea": sea,
        "path": path, "x": round(px, 1), "y": round(py, 1),
        "lon": round(lp[0], 1), "lat": round(lp[1], 1),
        "rings": [[[round(a, 2), round(b, 2)] for a, b in unwrap(r)] for r in rs],
    })
    lons.append(px)
    lats.append(py)

# 争议/属地条目并入相邻地区，避免出现独立可玩区
MERGE_POP = {"Taiwan": 23, "Somaliland": 6, "Northern Cyprus": 0.4, "Kosovo": 1.8, "Western Sahara": 0.6}
for srcname, tgtname in MERGE.items():
    srcf = feats.get(srcname)
    if not srcf:
        print("merge missing:", srcname)
        continue
    srs = [r for r in rings_of(srcf["geometry"]) if len(r) >= 6]
    srs = [r for r in srs if abs(area(unwrap(r))) > 0.10]
    spath = to_path(srs, 0.09)
    lp = label_point(srs)
    for reg in regions:
        if reg["id"] == tgtname:
            reg["path"] = reg["path"] + spath
            reg["rings"] = reg["rings"] + [[[round(a, 2), round(b, 2)] for a, b in unwrap(r)] for r in srs]
            reg["pop"] += MERGE_POP.get(srcname, 0.5)
            if lp:
                px = (lp[0] + 180.0) / 360.0 * W
                py = (90.0 - lp[1]) / 180.0 * H
                reg["rings"].append([[round(a, 2), round(b, 2)] for a, b in unwrap(srs[0])])
                reg.setdefault("extra", []).append([round(px, 1), round(py, 1)])
            print("merged", srcname, "->", tgtname, len(spath), "bytes")

# ---------- neighbours: 投影平面上的顶点距离 ----------
def proj_pts(reg):
    pts = []
    for ring in reg["rings"]:
        for lon, lat in ring:
            pts.append(((lon + 180.0) / 360.0 * W, (90.0 - lat) / 180.0 * H))
    return pts

TH = 6.0   # 投影像素，约合 2 度经度

data_pts = []
for reg in regions:
    pts = proj_pts(reg)
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    data_pts.append((pts, min(xs), max(xs), min(ys), max(ys)))
    reg["nb"] = []

MANUAL = [
    ("England", "France"), ("England", "Norway"), ("England", "Ireland"), ("England", "Iceland"),
    ("Japan", "South Korea"), ("Indonesia", "Australia"), ("New Zealand", "Australia"),
    ("Italy", "Spain"), ("Spain", "Morocco"), ("Saudi Arabia", "Egypt"), ("Turkey", "Ukraine"),
    ("India", "Sri Lanka"), ("Sweden", "Denmark"), ("Finland", "Estonia"),
    ("USA", "Cuba"), ("Cuba", "Haiti"), ("Cuba", "The Bahamas"), ("USA", "The Bahamas"),
    ("Haiti", "Dominican Republic"), ("Dominican Republic", "Puerto Rico"),
    ("Turkey", "Cyprus"), ("Greece", "Cyprus"), ("Israel", "Cyprus"),
    ("UAE", "Iran"), ("Qatar", "Iran"), ("Oman", "Iran"),
    ("Madagascar", "Mozambique"), ("Malaysia", "Philippines"), ("Indonesia", "Philippines"),
    ("Fiji", "New Zealand"), ("New Caledonia", "Australia"), ("Solomon Islands", "Papua New Guinea"),
    ("Greenland", "Canada"), ("Greenland", "Iceland"), ("Iceland", "Norway"),
    ("Djibouti", "Yemen"), ("Eritrea", "Yemen"), ("Somalia", "Yemen"),
    ("Micronesia", "Papua New Guinea"), ("Vanuatu", "Fiji"), ("Vanuatu", "Solomon Islands"),
]
manual_pairs = set()
for a, b in MANUAL:
    manual_pairs.add((a, b))
    manual_pairs.add((b, a))

for i in range(len(regions)):
    pa, ax0, ax1, ay0, ay1 = data_pts[i]
    for j in range(i + 1, len(regions)):
        pb, bx0, bx1, by0, by1 = data_pts[j]
        if (ax0 - TH > bx1 or ax1 + TH < bx0 or ay0 - TH > by1 or ay1 + TH < by0):
            continue
        best = 1e9
        for p in pa[::2]:
            px, py = p
            if px < bx0 - TH or px > bx1 + TH or py < by0 - TH or py > by1 + TH:
                continue
            for q in pb[::2]:
                d = math.hypot(px - q[0], py - q[1])
                if d < best:
                    best = d
                    if best < TH:
                        break
            if best < TH:
                break
        if best < TH:
            regions[i]["nb"].append(regions[j]["id"])
            regions[j]["nb"].append(regions[i]["id"])

_byid = {r["id"]: r for r in regions}
for a, b in MANUAL:
    if a in _byid and b in _byid:
        if b not in _byid[a]["nb"]:
            _byid[a]["nb"].append(b)
        if a not in _byid[b]["nb"]:
            _byid[b]["nb"].append(a)

# ---------- write js ----------
def js_str(s):
    return json.dumps(s, ensure_ascii=False)


def enc(rings, eps):
    """简化后编码为 'lon,lat;lon,lat|lon,lat;...'（1 位小数，抗锯齿足够）"""
    out = []
    for r in rings:
        pts = simplify(r, eps)
        if len(pts) < 3:
            pts = r
        out.append(";".join("%.1f,%.1f" % (a, b) for a, b in pts))
    return "|".join(out)


def simplify(pts, eps):
    if eps <= 0 or len(pts) < 4:
        return [[round(a, 1), round(b, 1)] for a, b in pts]
    keep = [True] * len(pts)
    # Douglas-Peucker（闭合环按开放环处理即可）
    def dp(i, j):
        if j <= i + 1:
            return
        x1, y1 = pts[i]
        x2, y2 = pts[j]
        dx, dy = x2 - x1, y2 - y1
        den = math.hypot(dx, dy) or 1e-9
        best, bi = -1.0, -1
        for k in range(i + 1, j):
            px, py = pts[k]
            d = abs(dy * (px - x1) - dx * (py - y1)) / den
            if d > best:
                best, bi = d, k
        if best > eps:
            keep[bi] = True
            dp(i, bi)
            dp(bi, j)
        else:
            for k in range(i + 1, j):
                keep[k] = False
    keep[0] = keep[-1] = True
    dp(0, len(pts) - 1)
    res = [[round(pts[k][0], 1), round(pts[k][1], 1)] for k in range(len(pts)) if keep[k]]
    return res


out = []
out.append("// generated map data — do not edit by hand")
out.append("const LAND_G = %s;" % js_str(enc(LAND_G, 0.30)))
out.append("const REGION_DEFS = [")
for r in regions:
    out.append(
        '{id:%s,zh:%s,pop:%.2f,climate:%s,wealth:%d,health:%d,air:%d,sea:%d,'
        'lon:%.1f,lat:%.1f,nb:%s,g:%s},'
        % (js_str(r["id"]), js_str(r["zh"]), r["pop"], js_str(r["climate"]),
           r["wealth"], r["health"], r["air"], r["sea"], r["lon"], r["lat"],
           js_str(r["nb"]), js_str(enc(r["rings"], 0.24)))
    )
out.append("];")

js = "\n".join(out)
open(OUT, "w", encoding="utf-8").write(js)
print("regions", len(regions), "js bytes", len(js), "land pts", total_pts)
missing = [d[0] for d in REGION_DEFS if d[0] not in feats]
print("missing:", missing)
nb_counts = sorted((len(r["nb"]), r["zh"]) for r in regions)
print("neighbour counts:", nb_counts[:6], "...", nb_counts[-4:])

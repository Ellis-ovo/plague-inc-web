const fs = require("fs");
let g = fs.readFileSync("game.js", "utf8");
g = g.replace('  if (ev.kind === "major") {\n    G.majorQ.push(ev);', '  if (ev.kind === "major") {\n    if (G.silent) return;\n    G.majorQ.push(ev);');
fs.writeFileSync("game.js", g, "utf8");
let c = fs.readFileSync("style.css", "utf8");
if (c.indexOf(".major-card") < 0) {
  c += `
.overlay.major-ov{z-index:70;background:rgba(4,6,9,.82);backdrop-filter:blur(6px)}
.major-card{width:min(520px,92vw);max-height:92vh;overflow:auto;background:#121519;border-radius:16px;border:1px solid rgba(230,57,70,.32);box-shadow:0 26px 70px rgba(0,0,0,.72);transform:translateY(10px) scale(.985);opacity:0;transition:.22s}
.overlay.show .major-card{transform:none;opacity:1}
.maj-media{background:#0b0709;aspect-ratio:2/1;overflow:hidden}
.maj-media img{width:100%;height:100%;object-fit:cover;display:block}
.maj-body{padding:15px 18px 14px}
.maj-kicker{font-size:10.5px;letter-spacing:2.2px;color:#ff5a66;font-weight:800}
.maj-body h2{font-size:20px;line-height:1.3;margin:6px 0 8px;color:#fff;letter-spacing:.3px}
.maj-body p{font-size:13px;line-height:1.8;color:#b9c4d0;margin:0 0 14px}
.maj-foot{display:flex;align-items:center;justify-content:space-between;gap:10px}
.maj-foot #majWhere{font-size:11px;color:#78838f}
@media (max-width:520px){.major-card{width:94vw}.maj-body h2{font-size:17px}}
`;
  fs.writeFileSync("style.css", c, "utf8");
  console.log("css ok");
}
console.log("done");

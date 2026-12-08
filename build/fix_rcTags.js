const fs = require("fs");
let h = fs.readFileSync("index.html", "utf8");
if (h.indexOf('id="rcTags"') < 0) {
  h = h.replace('<div class="rc-badge" id="rcBadge">疫情蔓延</div>',
    '<div class="rc-tags" id="rcTags" hidden></div>\n        <div class="rc-badge" id="rcBadge">疫情蔓延</div>');
  fs.writeFileSync("index.html", h, "utf8");
  console.log("html ok");
} else console.log("html already");
let c = fs.readFileSync("style.css", "utf8");
if (c.indexOf(".rc-tags") < 0) {
  const anchor = ".rc-badge{";
  if (c.indexOf(anchor) < 0) { console.log("MISS badge css"); process.exit(1); }
  c = c.replace(anchor, ".rc-tags{display:flex;flex-wrap:wrap;gap:5px;margin:2px 0 7px}\n.rc-tags .rtag{font-style:normal;font-size:10px;padding:2px 7px;border-radius:9px;border:1px solid rgba(120,150,180,.28);color:#9fb3c8;background:rgba(120,150,180,.10);white-space:nowrap}\n.rc-tags .rtag.trait{color:#f2c15c;border-color:rgba(240,176,60,.34);background:rgba(240,176,60,.10)}\n.rc-badge{");
  fs.writeFileSync("style.css", c, "utf8");
  console.log("css ok");
} else console.log("css already");

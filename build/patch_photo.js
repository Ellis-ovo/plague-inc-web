const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/game.js";
let g = fs.readFileSync(p, "utf8");

/* 1) 图库配置（免费图库：LoremFlickr 按关键词返回真实照片；失败自动回退到程序图） */
if (g.indexOf("const ART_PHOTOS") < 0) {
  g = g.replace("function majorArt(ev) {",
`/* 免费图库图片：想要 AI 图时，把这里换成 img/xxx.jpg 即可 */
const ART_PHOTOS = {
  president: "https://loremflickr.com/1200/675/government,press?lock=17",
  capital:   "https://loremflickr.com/1200/675/city,night?lock=23",
  medical:   "https://loremflickr.com/1200/675/hospital,doctor?lock=31",
  military:  "https://loremflickr.com/1200/675/soldier,military?lock=41",
  coexist:   "https://loremflickr.com/1200/675/crowd,mask?lock=53",
  cure:      "https://loremflickr.com/1200/675/laboratory,science?lock=61",
  hotspot:   "https://loremflickr.com/1200/675/crowd,festival?lock=71",
  news:      "https://loremflickr.com/1200/675/newsroom,television?lock=83",
};
function photoKey(ev) {
  const t = (ev.title || "") + (ev.text || "");
  if (/元首|总统|首相|主席|确诊/.test(t)) return "president";
  if (/首都|沦陷|封城|宵禁/.test(t)) return "capital";
  if (/医院|医疗|病床|崩溃/.test(t)) return "medical";
  if (/军|接管|戒严|检查站/.test(t)) return "military";
  if (/共存|复工|恢复|口罩/.test(t)) return "coexist";
  if (/解药|疫苗|实验/.test(t)) return "cure";
  if (/聚集|集会|热区|人群/.test(t)) return "hotspot";
  return "news";
}
function majorArt(ev) {`);
}

/* 2) 弹窗优先用照片，加载失败回退到 canvas 插画 */
const oldNext = `  const img = box.querySelector("#majImg");
  try { img.src = majorArt(ev); } catch (err) { img.removeAttribute("src"); }`;
if (g.indexOf(oldNext) >= 0) {
  g = g.replace(oldNext, `  const img = box.querySelector("#majImg");
  let fallback = "";
  try { fallback = majorArt(ev); } catch (err) { fallback = ""; }
  const photo = ART_PHOTOS[photoKey(ev)];
  img.onerror = () => { img.onerror = null; if (fallback) img.src = fallback; };
  img.src = photo || fallback;`);
  fs.writeFileSync(p, g, "utf8");
  console.log("photo art wired");
} else {
  console.log("MISS next anchor");
}

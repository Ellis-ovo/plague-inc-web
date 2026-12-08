const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/engine.js";
let src = fs.readFileSync(p, "utf8");

const TABLE = `
  /* ---------------- 现实国情特性（隐藏机制） ---------------- */
  /* s 传播 / h 治愈 / l 致死 / aw 警觉 / cr 解药贡献 / air 航空 / sea 海运 / cap 响应上限 */
  const REGION_TRAITS = {
    China: { n: "严密管控", i: "🛡", d: "基层网格化 + 快速封控：警觉涨得快，响应能到顶", aw: 1.25, cap: 5, s: 0.96 },
    India: { n: "超高密度", i: "🏙", d: "人口稠密、城乡差距大：传播更快，医疗承压", s: 1.18, h: 0.9, l: 1.05 },
    "United States of America": { n: "航空枢纽", i: "✈️", d: "全球航线最密：进出都快；科研强，解药更快", air: 1.25, cr: 1.15, h: 1.05, aw: 0.95 },
    Russia: { n: "凛冬与官僚", i: "❄️", d: "严寒拖慢传播，但行政效率低、响应迟缓", s: 0.9, aw: 0.85, cap: 4, l: 1.05 },
    Japan: { n: "超高龄社会", i: "👴", d: "老龄化极重：致死更高；卫生与医疗好，治愈更快", l: 1.3, h: 1.2, s: 0.88 },
    Germany: { n: "精密医疗", i: "🏥", d: "医疗体系强：治愈更快、解药贡献更高", h: 1.18, cr: 1.12 },
    "United Kingdom": { n: "岛国枢纽", i: "🌫", d: "四面环海但航空极发达：输入输出都快", air: 1.1 },
    France: { n: "社会动员", i: "📣", d: "媒体与公众反应快：警觉上升更快", aw: 1.12 },
    Italy: { n: "老龄之国", i: "🍷", d: "老龄化严重：致死更高", l: 1.22, h: 1.05 },
    Spain: { n: "老龄之国", i: "🍷", d: "老龄化严重：致死更高", l: 1.18 },
    Portugal: { n: "老龄之国", i: "🍷", d: "老龄化严重：致死更高", l: 1.15 },
    Brazil: { n: "贫民窟与热带", i: "🌴", d: "人口密集、卫生条件分化：传播快、医疗弱", s: 1.16, h: 0.86, l: 1.05 },
    Mexico: { n: "代谢病高发", i: "🌮", d: "肥胖与糖尿病高发：重症与死亡更多", l: 1.2, h: 0.9 },
    Nigeria: { n: "医疗薄弱", i: "💧", d: "卫生系统薄弱：治愈慢、解药贡献低；人口密集传播快", s: 1.12, h: 0.76, cr: 0.8 },
    "Democratic Republic of the Congo": { n: "医疗薄弱", i: "💧", d: "卫生系统薄弱：治愈慢、解药贡献低", h: 0.74, cr: 0.78, s: 1.05 },
    "South Africa": { n: "合并症负担", i: "🫁", d: "结核与 HIV 高发：致死显著更高", l: 1.25, h: 0.85 },
    Egypt: { n: "尼罗河走廊", i: "🏞", d: "人口沿河高度集中：传播极快", s: 1.2 },
    Indonesia: { n: "万岛之国", i: "🏝", d: "岛屿分散，海运输入为主，内陆传播偏慢", sea: 1.15, s: 0.95 },
    Philippines: { n: "拥挤岛链", i: "🌪", d: "人口密集、台风频发：传播快、医疗承压", s: 1.1, h: 0.88 },
    Vietnam: { n: "快速封控", i: "🛡", d: "基层动员强、响应迅速", aw: 1.2, cap: 5, h: 0.95 },
    Thailand: { n: "旅游枢纽", i: "🛺", d: "国际游客众多：输入输出都快", air: 1.15 },
    Turkey: { n: "欧亚十字", i: "🌉", d: "横跨两洲，航空与陆路都繁忙", air: 1.12, s: 1.04 },
    "Saudi Arabia": { n: "朝觐季", i: "🕋", d: "每年数百万朝觐者聚集：超级传播风险极高", s: 1.25, air: 1.1 },
    Israel: { n: "应急医疗", i: "💉", d: "应急体系与疫苗研发强：治愈快、解药贡献高", h: 1.2, cr: 1.18 },
    "North Korea": { n: "完全封闭", i: "🚫", d: "对外通道近乎断绝：几乎无法输入，内部一旦破防便迅速蔓延", air: 0.02, sea: 0.02, cr: 0.35, h: 0.6 },
    "South Korea": { n: "追踪强国", i: "📱", d: "接触者追踪与检测强：警觉快、治愈快", aw: 1.18, h: 1.12, cr: 1.1 },
    Australia: { n: "孤悬海外", i: "🦘", d: "四面环海、边境管控严：输入困难；医疗强", air: 0.7, sea: 0.8, h: 1.12, aw: 1.1 },
    "New Zealand": { n: "孤岛防线", i: "🥝", d: "极早封锁边境：输入极少", air: 0.55, sea: 0.75, aw: 1.15, h: 1.15, cap: 5 },
    Canada: { n: "地广人稀", i: "🍁", d: "人口稀疏、严寒：传播偏慢；医疗较好", s: 0.88, h: 1.08, aw: 0.95 },
    Greenland: { n: "极地孤岛", i: "🧊", d: "极寒与极度孤立：传播极慢，医疗资源稀缺", s: 0.6, h: 0.7, air: 0.3, sea: 0.5 },
    Iceland: { n: "孤岛", i: "🌋", d: "岛国人口少，输入困难", air: 0.6, sea: 0.7, s: 0.9 },
    Sweden: { n: "北欧福利", i: "🧬", d: "公共卫生体系完善，治愈快", h: 1.18, cr: 1.05 },
    Norway: { n: "北欧福利", i: "🧬", d: "公共卫生体系完善，治愈快", h: 1.18 },
    Finland: { n: "北欧福利", i: "🧬", d: "公共卫生体系完善，治愈快", h: 1.15, aw: 1.05 },
    Denmark: { n: "北欧福利", i: "🧬", d: "公共卫生体系完善，治愈快", h: 1.15 },
    Switzerland: { n: "药企之国", i: "💊", d: "制药巨头云集：解药研发极快", cr: 1.35, h: 1.2 },
    Singapore: { n: "城市国家", i: "🏙", d: "极高密度但治理极强：追踪与隔离迅速", s: 1.1, aw: 1.25, h: 1.25, cr: 1.15 },
    Ukraine: { n: "战时状态", i: "⚔️", d: "医疗系统被战争削弱：致死更高", h: 0.8, l: 1.12, cr: 0.85 },
    Afghanistan: { n: "医疗崩溃", i: "🩹", d: "医疗几近崩溃：治愈极慢、致死高", h: 0.62, l: 1.12, cr: 0.7 },
    Yemen: { n: "战乱与饥荒", i: "🩹", d: "战乱叠加饥荒：致死率很高", h: 0.6, l: 1.18, cr: 0.68 },
    Pakistan: { n: "人口压力", i: "🏙", d: "人口密集、医疗紧张：传播快", s: 1.14, h: 0.82 },
    Bangladesh: { n: "最密集之地", i: "🌊", d: "全球人口密度最高、洪灾频发：传播极快", s: 1.24, h: 0.78 },
    Ethiopia: { n: "医疗薄弱", i: "💧", d: "卫生系统薄弱，治愈慢", h: 0.75, cr: 0.8 },
    Kenya: { n: "医疗薄弱", i: "💧", d: "卫生系统薄弱，治愈慢", h: 0.78, cr: 0.82 },
    Somalia: { n: "缺医少药", i: "🩹", d: "医疗极度匮乏：致死高", h: 0.6, l: 1.15, cr: 0.65 },
    Sudan: { n: "缺医少药", i: "🩹", d: "医疗极度匮乏", h: 0.64, l: 1.12, cr: 0.68 },
    Cuba: { n: "全民医疗", i: "⚕️", d: "基层医疗与医生密度高：治愈快", h: 1.25, cr: 1.05 },
    Venezuela: { n: "系统崩溃", i: "🩹", d: "经济崩溃导致医疗短缺", h: 0.7, l: 1.1, cr: 0.7 },
    Colombia: { n: "热带人口", i: "🌴", d: "气候湿热、人口密集：传播快", s: 1.08, h: 0.9 },
    Chile: { n: "南美前列", i: "🏥", d: "南美医疗水平较高，治愈快", h: 1.1 },
    "United Arab Emirates": { n: "全球枢纽", i: "🛫", d: "航空枢纽 + 高医疗投入", air: 1.3, h: 1.2, cr: 1.1 },
    Qatar: { n: "全球枢纽", i: "🛫", d: "航空枢纽 + 高医疗投入", air: 1.25, h: 1.2 },
    Mongolia: { n: "极寒内陆", i: "❄️", d: "严寒、人口稀疏：传播慢", s: 0.82, air: 0.8 },
    Kazakhstan: { n: "极寒内陆", i: "❄️", d: "严寒、地广人稀：传播慢", s: 0.86, air: 0.85 },
    Poland: { n: "老龄之国", i: "🍷", d: "老龄化：致死更高", l: 1.12 },
    Romania: { n: "医护外流", i: "🩺", d: "医护外流，医疗承压", h: 0.87, l: 1.08 },
    Greece: { n: "岛屿老龄化", i: "🏛", d: "岛屿众多且老龄化：致死更高", l: 1.12, sea: 1.05 },
    Netherlands: { n: "贸易枢纽", i: "🚢", d: "港口与机场繁忙：输入输出都快", air: 1.15, sea: 1.1 },
    Belgium: { n: "欧洲心脏", i: "🏛", d: "欧盟机构所在地，人员流动密集", air: 1.1, s: 1.05 },
    Ireland: { n: "岛国", i: "🍀", d: "岛国，输入偏难", air: 0.8, sea: 0.85 },
    Iran: { n: "制裁之下", i: "🏙", d: "制裁导致医疗受限、传播较快", h: 0.85, s: 1.08 },
    Iraq: { n: "战后医疗", i: "🩹", d: "战后医疗薄弱", h: 0.72, l: 1.1 },
    Syria: { n: "战乱", i: "🩹", d: "战乱下医疗崩溃", h: 0.62, l: 1.15, cr: 0.65 },
    Lebanon: { n: "经济危机", i: "🩹", d: "经济危机导致医疗短缺", h: 0.7, l: 1.08 },
    Madagascar: { n: "孤岛", i: "🌿", d: "孤岛，输入困难", air: 0.5, sea: 0.7, s: 0.9 },
  };

  function applyTraits(regions) {
    for (const r of regions) {
      const t = REGION_TRAITS[r.id] || null;
      r.trait = t;
      r.tS = t && t.s ? t.s : 1;
      r.tH = t && t.h ? t.h : 1;
      r.tL = t && t.l ? t.l : 1;
      r.tAw = t && t.aw ? t.aw : 1;
      r.tCr = t && t.cr ? t.cr : 1;
      r.tCap = t && t.cap ? t.cap : 5;
      r.tAir = t && t.air != null ? t.air : 1;
      r.tSea = t && t.sea != null ? t.sea : 1;
    }
  }
`;

const anchorA = "  /* ---------------- 现实国情特性（隐藏机制） ---------------- */";
if (src.indexOf(anchorA) >= 0) { console.log("already patched"); process.exit(0); }
if (src.indexOf("  function addGlobalAware(s, d) {") < 0) { console.log("MISS addGlobalAware"); process.exit(1); }
src = src.replace("  function addGlobalAware(s, d) {", TABLE + "\n  function addGlobalAware(s, d) {");

/* create(): 应用特性 */
if (src.indexOf("    const totalPop = regions.reduce(") < 0) { console.log("MISS totalPop"); process.exit(1); }
src = src.replace("    const totalPop = regions.reduce(", "    applyTraits(regions);\n    const totalPop = regions.reduce(");

/* tick 乘子 */
const subs = [
  ["      beta *= (r.spreadMul || 1);", "      beta *= (r.spreadMul || 1) * (r.tS || 1);"],
  ["modEff(s, \"heal\") * (r.healMul || 1) * dt;", "modEff(s, \"heal\") * (r.healMul || 1) * (r.tH || 1) * dt;"],
  ["const dDead = r.infected * st.leth * 0.110 * (1 + modAdd(s, \"leth\")) * dt;", "const dDead = r.infected * st.leth * 0.110 * (1 + modAdd(s, \"leth\")) * (r.tL || 1) * dt;"],
  ["if (r.infected > 0) g *= (0.9 + r.def.wealth * 0.10);", "if (r.infected > 0) g *= (0.9 + r.def.wealth * 0.10) * (r.tAw || 1);"],
  ["      let lv = r.aware < 0.10 ? 0 : r.aware < 0.27 ? 1 : r.aware < 0.44 ? 2 : r.aware < 0.62 ? 3 : r.aware < 0.80 ? 4 : 5;",
   "      let lv = r.aware < 0.10 ? 0 : r.aware < 0.27 ? 1 : r.aware < 0.44 ? 2 : r.aware < 0.62 ? 3 : r.aware < 0.80 ? 4 : 5;\n      if (lv > (r.tCap || 5)) lv = r.tCap || 5;"],
  ["        fund += r.def.wealth * (0.55 + r.def.health * 0.09) * r.aware * collapse;",
   "        fund += r.def.wealth * (0.55 + r.def.health * 0.09) * r.aware * collapse * (r.tCr || 1);"],
  ["* closedAir * open * modEff(s, \"air\")) * dt;", "* closedAir * open * modEff(s, \"air\") * (r.tAir || 1)) * dt;"],
  ["* closedAir * open * modEff(s, \"sea\")) * dt;", "* closedAir * open * modEff(s, \"sea\") * (r.tSea || 1)) * dt;"],
];
for (const [a, b] of subs) {
  if (src.indexOf(a) < 0) { console.log("MISS: " + a.slice(0, 50)); process.exit(1); }
  src = src.replace(a, b);
}

/* 导出 */
src = src.replace("module.exports = {", "module.exports = {\n  REGION_TRAITS,");
src = src.replace("  DIFFS, PATHOGENS", "  DIFFS, PATHOGENS");

fs.writeFileSync(p, src, "utf8");
console.log("engine patched");

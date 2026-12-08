/* =========================================================
   瘟疫公司 · 核心模拟引擎 (DOM-free)
   ========================================================= */
const Engine = (function () {
  "use strict";

  /* ---------------- 难度 ---------------- */
  const DIFFS = {
    easy:   { id:"easy",   name:"简单", tag:"休闲", cure:0.68, dna:1.25, aware:0.82, dnaStart:12,
      desc:"病原体占尽先机，人类反应迟缓。" },
    normal: { id:"normal", name:"普通", tag:"标准", cure:1.00, dna:1.00, aware:1.00, dnaStart:10,
      desc:"势均力敌。人类会全力研发解药。" },
    hard:   { id:"hard",   name:"困难", tag:"噩梦", cure:1.27, dna:0.82, aware:1.12, dnaStart:8,
      desc:"人类反应迅速，解药快到令人绝望。" },
    brutal: { id:"brutal", name:"残酷", tag:"地狱", cure:1.58, dna:0.72, aware:1.22, dnaStart:6,
      desc:"世界卫生组织提前戒备。只有最完美的病原体能撑到最后。" },
  }; 

  /* ---------------- 病原体 ---------------- */
  const PATHOGENS = [
    { id:"bacteria", name:"细菌", icon:"🦠", tag:"均衡",
      inf:1.00, sev:1.00, dna:1.15,
      desc:"结构简单、进化稳定。DNA 获取更多，适合第一次爆发。" },
    { id:"virus", name:"病毒", icon:"🧬", tag:"易变",
      inf:1.16, sev:1.12, dna:1.00, mutate:true,
      desc:"传播更快，但会自行突变出症状——免费的进化，也可能是暴露的代价。" },
    { id:"fungus", name:"真菌", icon:"🍄", tag:"顽强",
      inf:0.90, sev:0.92, dna:1.00, cold:0.20, seed:2.2,
      desc:"孢子难以人传人，却极耐严寒。每次跨越国境都会一次性播撒大量孢子。" },
    { id:"parasite", name:"寄生虫", icon:"🪱", tag:"隐蔽",
      inf:0.96, sev:0.68, dna:1.05, stealth:0.15,
      desc:"症状轻微、极难被察觉。低严重度意味着更晚被发现的疫苗。" },
    { id:"prion", name:"朊病毒", icon:"🧠", tag:"不可检测",
      inf:0.82, sev:0.95, dna:0.95, stealth:0.30, cureMul:0.78,
      desc:"折叠错误的蛋白质，常规检测完全失效。解药研发速度 −22%，但传播很慢。" },
    { id:"nano", name:"纳米病毒", icon:"⚙️", tag:"人造",
      inf:1.26, sev:1.22, dna:1.06, seed:1.6, cureMul:1.28,
      desc:"人工合成的机器病毒，扩散极快。代价是结构太规整：解药研发 +28%。" },
    { id:"bio", name:"生化武器", icon:"☣️", tag:"致命",
      inf:1.08, sev:1.34, dna:0.90, lethMul:1.18, cureMul:0.9,
      desc:"军用级病原体，致死率天生惊人。一旦被发现，人类会不惜代价封锁。" },
  ];

  /* ---------------- 气候 ---------------- */
  const CLIM = {
    hot:       { zh:"炎热", base:0.62, res:"heat" },
    cold:      { zh:"严寒", base:0.58, res:"cold" },
    arid:      { zh:"干旱", base:0.74, res:"heat" },
    temperate: { zh:"温带", base:1.00, res:null   },
  };

  /* ---------------- 进化树 ----------------
     eff: 每一级的加成；k 键:
     inf 传染 / sev 严重 / leth 致死 / cold 抗寒 / heat 抗热
     drug 抗药 / stealth 潜伏 / land 陆路 / air 航空 / sea 海运
  ------------------------------------------ */
  const TRAITS = [
    /* ---- 传播 ---- */
    { id:"air", cat:"t", name:"空气传播", icon:"💨", max:3, cost:[5,10,18],
      eff:[{inf:0.10,air:0.10},{inf:0.15,air:0.15},{inf:0.20,air:0.22}],
      hint:"飞沫与气溶胶。提升总体传染力，让病原体更常登上国际航班。" },
    { id:"water", cat:"t", name:"水源传播", icon:"💧", max:2, cost:[5,11],
      eff:[{inf:0.12,sea:0.18},{inf:0.18,sea:0.26}],
      hint:"污染水体与港口。加快跨洋传播，对沿海人口稠密区尤其有效。" },
    { id:"insect", cat:"t", name:"昆虫传播", icon:"🦟", max:2, cost:[6,13],
      eff:[{inf:0.05,heat:0.18},{inf:0.07,heat:0.24}],
      hint:"蚊虫叮咬。在炎热气候中效率倍增，同时提升耐热。" },
    { id:"rodent", cat:"t", name:"鼠类传播", icon:"🐀", max:2, cost:[6,12],
      eff:[{inf:0.05,land:0.22},{inf:0.07,land:0.34}],
      hint:"啮齿动物穿越国境。显著加快相邻国家之间的陆路扩散。" },
    { id:"bird", cat:"t", name:"鸟类迁徙", icon:"🐦", max:2, cost:[8,15],
      eff:[{air:0.28,land:0.10},{air:0.38,land:0.16}],
      hint:"候鸟不认边境。即使机场关闭，也能把病原体带到远方。" },
    { id:"blood", cat:"t", name:"血液传播", icon:"🩸", max:2, cost:[7,14],
      eff:[{inf:0.10},{inf:0.15}],
      hint:"体液与输血。稳定提升基础传染力，不受气候与交通限制。" },

    /* ---- 症状 ---- */
    { id:"cough", cat:"s", name:"咳嗽", icon:"🤧", max:1, cost:[3],
      eff:[{inf:0.06,sev:0.05}], hint:"最温和的开场症状：一点咳嗽，一点点警觉。" },
    { id:"fever", cat:"s", name:"发热", icon:"🌡️", max:1, cost:[4],
      eff:[{sev:0.10,inf:0.02}], hint:"体温升高，传染性微增，但更容易被体温枪发现。" },
    { id:"rash", cat:"s", name:"皮疹", icon:"🔴", max:1, cost:[4],
      eff:[{inf:0.08,sev:0.02}], hint:"皮肤损伤让病原体更容易离开宿主。" },
    { id:"vomit", cat:"s", name:"呕吐", icon:"🤮", max:2, cost:[5,9],
      eff:[{inf:0.10,sev:0.08},{inf:0.09,sev:0.09}], hint:"剧烈排异，污染周围环境，也惊动周围人群。" },
    { id:"diarrhea", cat:"s", name:"腹泻", icon:"💩", max:1, cost:[5],
      eff:[{inf:0.08,sev:0.04}], hint:"水源污染，安静地扩大传播面。" },
    { id:"pneumonia", cat:"s", name:"肺炎", icon:"🫁", max:2, cost:[8,13],
      eff:[{sev:0.18,leth:0.05,inf:0.05},{sev:0.15,leth:0.06}], hint:"肺部积液。致死性开始显现，也意味着检测与隔离。" },
    { id:"immune", cat:"s", name:"免疫抑制", icon:"🧬", max:1, cost:[10],
      eff:[{leth:0.08,drug:0.10}], hint:"摧毁免疫系统，同时让药物更难奏效。" },
    { id:"organ", cat:"s", name:"器官衰竭", icon:"🫀", max:2, cost:[12,18],
      eff:[{leth:0.12},{leth:0.16}], hint:"多器官连锁崩溃，死亡率陡升。" },
    { id:"necrosis", cat:"s", name:"组织坏死", icon:"🧟", max:1, cost:[16],
      eff:[{leth:0.18,inf:0.10}], hint:"组织液化，尸体本身成为传染源。" },
    { id:"total", cat:"s", name:"全面衰竭", icon:"💀", max:1, cost:[26],
      eff:[{leth:0.45}], hint:"终局症状。宿主在数日内死亡，几乎无人生还。" },

    /* ---- 能力 ---- */
    { id:"cold", cat:"a", name:"抗寒能力", icon:"❄️", max:3, cost:[5,10,17],
      eff:[{cold:0.16},{cold:0.18},{cold:0.22}], hint:"在寒带国家不再被低温压制。" },
    { id:"heat", cat:"a", name:"抗热能力", icon:"🔥", max:3, cost:[5,10,17],
      eff:[{heat:0.16},{heat:0.18},{heat:0.22}], hint:"在热带与干旱地区正常扩散。" },
    { id:"drug", cat:"a", name:"抗药能力", icon:"💊", max:3, cost:[8,14,22],
      eff:[{drug:0.20},{drug:0.22},{drug:0.26}], hint:"直接削弱解药研发与治疗效果。" },
    { id:"stabil", cat:"a", name:"基因稳定", icon:"🧪", max:2, cost:[9,15],
      eff:[{drug:0.08,stealth:0.06},{drug:0.10,stealth:0.08}], hint:"减少突变带来的症状泄露，也让解药更难锁定靶点。" },
    { id:"stealth", cat:"a", name:"潜伏伪装", icon:"🕶️", max:2, cost:[7,13],
      eff:[{stealth:0.15},{stealth:0.20}], hint:"压低症状表现，推迟全球警觉与封锁。" },
    { id:"env", cat:"a", name:"环境适应", icon:"🌍", max:2, cost:[10,18],
      eff:[{hot:0.12,cold:0.12},{hot:0.15,cold:0.15}], hint:"同时适应极寒与酷热，全球无死角。" },
  ];

  /* 前置进化：让树更像一棵树 */
  const REQ = {
    bird:     [["air", 1]],
    pneumonia:[["cough", 1]],
    immune:   [["fever", 1]],
    organ:    [["pneumonia", 1]],
    necrosis: [["organ", 1]],
    total:    [["necrosis", 1]],
  };

  const TRAIT_MAP = {};
  TRAITS.forEach(t => { TRAIT_MAP[t.id] = t; if (REQ[t.id]) t.req = REQ[t.id]; });

  /* ---------------- 基因改造（开局选 3 个） ---------------- */
  const GENES = [
    { id:"gInf",     name:"气溶胶基因", icon:"💨", eff:{ inf:0.12 },
      desc:"基础传染性 +12%，扩散更快。" },
    { id:"gHeat",    name:"嗜热基因",   icon:"🔥", eff:{ heat:0.18 },
      desc:"炎热与干旱地区传播效率 +18%。" },
    { id:"gCold",    name:"嗜冷基因",   icon:"❄️", eff:{ cold:0.18 },
      desc:"严寒地区传播效率 +18%。" },
    { id:"gDrug",    name:"抗药基因",   icon:"💊", eff:{ drug:0.15 },
      desc:"解药研发速度 -15%。" },
    { id:"gDna",     name:"高效转录",   icon:"🧬", eff:{ dna:0.25 },
      desc:"DNA 获取 +25%。" },
    { id:"gStealth", name:"沉默基因",   icon:"🕶️", eff:{ stealth:0.12 },
      desc:"警觉增长 -12%，更晚被发现。" },
    { id:"gLeth",    name:"毒力基因",   icon:"☠️", eff:{ leth:0.15 },
      desc:"致死性 +15%。" },
    { id:"gMut",     name:"突变基因",   icon:"🎲", eff:{ mut:3 },
      desc:"症状自然突变概率 ×3。" },
    { id:"gTravel",  name:"扩散基因",   icon:"✈️", eff:{ air:0.22, sea:0.22 },
      desc:"航空与海运传播 +22%。" },
  ];
  const GENE_MAP = {};
  GENES.forEach(g => { GENE_MAP[g.id] = g; });

  /* ---------------- 主动行动（消耗 DNA + 冷却） ---------------- */
  const OPS = [
    { id:"seed",  name:"超级传播", icon:"🦠", cost:8,  cd:26, target:"region", tone:"red",
      desc:"在目标国家引爆一次超级传播：现存感染 +6%，可能把病原体带进新国家。" },
    { id:"rumor", name:"散播谣言", icon:"📰", cost:6,  cd:22, target:"region", tone:"amber",
      desc:"目标国家警觉 -30%，应对等级下降一级。" },
    { id:"bio",   name:"生物武器", icon:"☣️", cost:16, cd:50, target:"region", tone:"red",
      desc:"目标国家 4% 人口立即死亡，全球警觉 +3。" },
    { id:"cloak", name:"基因伪装", icon:"🧬", cost:12, cd:55, target:"global", tone:"blue",
      desc:"解药进度 -5%，并压制全球警觉 30 天。" },
  ];
  const OP_MAP = {};
  OPS.push(
    { id:"evo", name:"极端进化", icon:"🧫", cost:12, cd:42, target:"global", tone:"green", only:"bacteria",
      desc:"细菌专属：强行催熟一次进化，随机获得一个未拥有的症状。" },
    { id:"recombine", name:"基因重组", icon:"🧬", cost:8, cd:34, target:"global", tone:"blue", only:"virus",
      desc:"病毒专属：重排基因组，解药 -3%，并在 25 天内压制警觉增长。" },
    { id:"spore", name:"孢子爆发", icon:"🍄", cost:10, cd:32, target:"global", tone:"green", only:"fungus",
      desc:"真菌专属：向最多 3 个未感染地区播撒孢子云。" },
    { id:"symbiosis", name:"共生伪装", icon:"🪱", cost:9, cd:36, target:"global", tone:"green", only:"parasite",
      desc:"寄生虫专属：与宿主共生，警觉 -8，25 天内警觉增长减半。" },
    { id:"neuro", name:"神经侵蚀", icon:"🧠", cost:14, cd:42, target:"region", tone:"red", only:"prion",
      desc:"朊病毒专属：目标地区 2% 人口在睡眠中死亡，且不会提升警觉。" },
    { id:"overclock", name:"超频复制", icon:"⚙️", cost:10, cd:34, target:"global", tone:"red", only:"nano",
      desc:"纳米病毒专属：复制频率超频，传播 +30%、航空 +20%，持续 20 天。" },
    { id:"weaponize", name:"武器化菌株", icon:"☣️", cost:15, cd:40, target:"region", tone:"red", only:"bio",
      desc:"生化武器专属：目标地区 3% 人口立即死亡，全球警觉 +5。" },
  );
  OPS.forEach(o => { OP_MAP[o.id] = o; });

  /* ---------------- 特殊事件（自动播报 + 限时增益/减益） ----------------
     eff 键：spread / air / sea / land 传播倍率；aware 警觉增速倍率；
             cure 解药速度倍率；heal 治愈倍率；leth 致死加成
  ------------------------------------------------------------- */
  const NEWS = [
    { id:"coldwave", title:"全球寒潮", icon:"❄️", tone:"cold", w:10, minDay:25,
      text:"北极涡旋南下，北半球气温骤降。寒冷地区的病原体传播明显加快。",
      dur:25, eff:{ cold:1.45, heat:0.8 } },
    { id:"heatwave", title:"极端热浪", icon:"🔥", tone:"hot", w:10, minDay:25,
      text:"连续高温席卷热带与干旱地区，露天人群流动加快。",
      dur:20, eff:{ heat:1.3, cold:0.8 } },
    { id:"flightban", title:"全球航空管制", icon:"✈️", tone:"amber", w:9, minDay:30,
      text:"多国联合实施航空管制，国际航班大面积取消。",
      dur:28, eff:{ air:0.5 } },
    { id:"refugee", title:"难民潮", icon:"🚶", tone:"amber", w:9, minDay:40,
      text:"边境失控，大批人口徒步迁移，陆路传播显著加快，但同时引发警觉。",
      dur:22, eff:{ land:1.75, aware:1.25 } },
    { id:"supply", title:"医疗物资短缺", icon:"🏥", tone:"green", w:9, minDay:45,
      text:"口罩与呼吸机全球断供，医院挤兑，治愈速度大幅下降。",
      dur:24, eff:{ heal:0.4 } },
    { id:"lab", title:"P4 实验室泄漏", icon:"🧪", tone:"red", w:8, minDay:55,
      text:"一座高级别实验室发生事故，部分研究数据流出，解药研发反而加速。",
      instant:{ cure:6 }, eff:{ aware:1.15 }, dur:10 },
    { id:"breakthrough", title:"疫苗研究突破", icon:"💉", tone:"red", w:8, minDay:60,
      text:"跨国团队公布了新的中和抗体，解药研发速度短期内提升。",
      instant:{ cure:8 }, eff:{ cure:1.35 }, dur:25 },
    { id:"protest", title:"反防疫游行", icon:"📣", tone:"green", w:9, minDay:50,
      text:"各地爆发大规模抗议，封控松动，警觉下降，人群聚集反而利于传播。",
      dur:18, eff:{ aware:0.65, spread:1.2 } },
    { id:"screen", title:"机场体温筛查", icon:"🌡️", tone:"amber", w:8, minDay:35,
      text:"全球机场启用红外筛查与健康申报，航空传播受阻。",
      dur:26, eff:{ air:0.68, aware:1.15 } },
    { id:"economy", title:"全球经济衰退", icon:"📉", tone:"blue", w:7, minDay:70,
      text:"疫情拖垮经济，各国疫苗预算被削减，解药研发放缓。",
      dur:30, eff:{ cure:0.65 } },
    { id:"wildlife", title:"野生动物贸易禁令", icon:"🐀", tone:"green", w:6, minDay:40,
      text:"多国取缔野生动物交易与活体运输，鼠类与昆虫传播渠道受挫。",
      dur:25, eff:{ land:0.75, spread:0.92 } },
    { id:"conspiracy", title:"阴谋论盛行", icon:"👽", tone:"green", w:8, minDay:35,
      text:"社交平台上谣言四起，公众不再相信官方通报，警觉增长变慢。",
      dur:22, eff:{ aware:0.55 } },
    { id:"war", title:"局部战争爆发", icon:"💥", tone:"red", w:6, minDay:80,
      text:"两个国家边境冲突升级，医疗系统崩溃，防疫体系名存实亡。",
      dur:26, eff:{ land:1.4, heal:0.7 } },
    { id:"panic", title:"全球恐慌", icon:"😱", tone:"red", w:7, minDay:65,
      text:"死亡人数被媒体曝光，全球陷入恐慌，人口大规模流动。",
      dur:16, eff:{ spread:1.3, aware:1.35 } },
    { id:"superSpreader", title:"超级传播者事件", icon:"🧑‍🤝‍🧑", tone:"hot", w:7, minDay:20,
      text:"一名无症状感染者在万人集会上出现过，一座城市的感染人数暴涨。",
      instant:{ seedRegion:0.012 }, dur:0 },
    { id:"lockdown", title:"全城封锁", icon:"🚧", tone:"amber", w:8, minDay:35,
      text:"一座千万级人口的大都市宣布封城，公共交通全部停运。",
      dur:20, eff:{ spread:0.72, air:0.6 } },
    { id:"mask", title:"口罩令与居家办公", icon:"😷", tone:"blue", w:8, minDay:30,
      text:"各国开始强制戴口罩、推行居家办公，飞沫传播被明显削弱。",
      dur:24, eff:{ spread:0.82, air:0.8 } },
    { id:"aid", title:"国际医疗援助", icon:"🚑", tone:"green", w:7, minDay:45,
      text:"无国界医生组织进驻疫区，医疗资源短暂充盈，治愈速度提升。",
      dur:18, eff:{ heal:1.45, cure:1.08 } },
    { id:"blackmarket", title:"黑市特效药", icon:"💊", tone:"green", w:6, minDay:55,
      text:"黑市上流传一种未经批准的特效药，大量感染者被提前治愈。",
      dur:14, eff:{ heal:1.7, cure:1.12 } },
    { id:"riot", title:"物资抢购与骚乱", icon:"🔥", tone:"red", w:7, minDay:50,
      text:"超市被抢空，城市出现骚乱，人群聚集让病原体如鱼得水。",
      dur:15, eff:{ spread:1.45, land:1.3, heal:0.85 } },
    { id:"airport", title:"全球航空管制", icon:"✈️", tone:"blue", w:7, minDay:40,
      text:"多国联合实施航空管制，国际航班大面积取消。",
      dur:22, eff:{ air:0.55 } },
    { id:"outbreakNews", title:"疫区实地报道", icon:"📺", tone:"hot", w:8, minDay:25,
      text:"战地记者深入疫区直播，镜头里的惨状让全球警觉飙升。",
      dur:0, instant:{ awareAdd:0.10 } },
    { id:"coldchain", title:"冷链运输恢复", icon:"🧊", tone:"green", w:6, minDay:40,
      text:"全球冷链运输恢复正常，但你的病原体在低温里活得更久了。",
      dur:20, eff:{ cold:1.25 } },
    { id:"heatwave", title:"热浪与水源污染", icon:"🌡️", tone:"red", w:6, minDay:45,
      text:"持续高温造成水源污染，腹泻类症状在贫民区迅速蔓延。",
      dur:18, eff:{ spread:1.25, hot:1.15 } },
    { id:"peaceTalk", title:"全球防疫峰会", icon:"🤝", tone:"blue", w:5, minDay:60,
      text:"各国首脑召开紧急峰会，承诺共享数据并加速解药研发。",
      dur:20, eff:{ cure:1.22, aware:1.15 } },
  ];

  /* ---------------- 抉择事件（暂停游戏，玩家做选择） ---------------- */
  const DILEMMAS = [
    { id:"media", id2:"media", title:"媒体风暴", icon:"📰", tone:"amber", minDay:40,
      text:"一名医生在社交平台公开了你的病原体基因序列，全球媒体开始追踪报道。",
      when: () => true,
      options: [
        { label:"收买媒体", hint:"花费 8 DNA，警觉 -12", cost:8,
          apply: s => { addGlobalAware(s, -0.12); return "几家大报撤下报道，公众很快被新话题带走。"; } },
        { label:"伪造变异报告", hint:"花费 4 DNA，解药 -2%，警觉 +4", cost:4,
          apply: s => { s.cure = Math.max(0, s.cure - 2); addGlobalAware(s, 0.04); return "报告称只是普通变异株，研究人员一度放缓了节奏。"; } },
        { label:"不予理会", hint:"警觉 +9，解药 +2%", cost:0,
          apply: s => { addGlobalAware(s, 0.09); s.cure = Math.min(100, s.cure + 2); return "报道持续发酵，各国开始认真对待。"; } },
      ] },
    { id:"lableak", title:"实验室漏洞", icon:"🧪", tone:"red", minDay:50,
      text:"一座 P4 实验室的冷链系统出现故障，研究员正在连夜抢救样本。",
      when: s => s.cure > 12,
      options: [
        { label:"摧毁实验室", hint:"花费 10 DNA，解药 -6%", cost:10,
          apply: s => { s.cure = Math.max(0, s.cure - 6); return "一场「意外火灾」烧毁了整批研究资料。"; } },
        { label:"窃取研究数据", hint:"花费 5 DNA，解药 -3%，DNA +4", cost:5,
          apply: s => { s.cure = Math.max(0, s.cure - 3); s.dna += 4; return "你拿到了他们的数据，还顺手赚了一笔黑市钱。"; } },
        { label:"放任不管", hint:"解药 +4%", cost:0,
          apply: s => { s.cure = Math.min(100, s.cure + 4); return "样本被成功抢救，研究继续推进。"; } },
      ] },
    { id:"patientzero", title:"零号病人", icon:"🕵️", tone:"amber", minDay:30,
      text:"流行病学调查即将锁定最初的感染源，你的藏身之处暴露在即。",
      when: s => s.infectedCountries >= 4,
      options: [
        { label:"灭口", hint:"花费 6 DNA，警觉 -10", cost:6,
          apply: s => { addGlobalAware(s, -0.10); return "调查线索中断，报告被归为「未解之谜」。"; } },
        { label:"让消息扩散", hint:"警觉 +12，传播 +15%（15 天）", cost:0,
          apply: s => { addGlobalAware(s, 0.12); addMod(s, { id:"pz", label:"疫源地恐慌", icon:"😨", tone:"red", dur:15, eff:{ spread:1.15 } }); return "全球媒体开始寻找「零号病人」，人群恐慌加剧。"; } },
      ] },
    { id:"mutation", title:"突变潮", icon:"🧬", tone:"hot", minDay:45,
      text:"病原体在复制中出现了大量新变异，其中一些可能带来致命的新症状。",
      when: s => (s.owned.cough || 0) > 0,
      options: [
        { label:"顺其自然", hint:"随机获得一个症状，严重度上升", cost:0,
          apply: s => { const pool = TRAITS.filter(t => t.cat === "s" && (s.owned[t.id] || 0) < t.max); if (pool.length) { const t = pool[Math.floor(Math.random()*pool.length)]; s.owned[t.id] = (s.owned[t.id]||0)+1; s.stats = computeStats(s); return "病原体自行进化出【" + t.name + "】，症状更加明显。"; } return "没有新的症状出现。"; } },
        { label:"压制突变", hint:"花费 8 DNA，严重度 -0.1，警觉 -8", cost:8,
          apply: s => { s.suppress = (s.suppress || 0) + 1; addGlobalAware(s, -0.08); return "你压制了这批变异，病原体变得更加沉默。"; } },
      ] },
    { id:"war", title:"战争边缘", icon:"💥", tone:"red", minDay:75,
      text:"两个大国因疫情互相指责，边境冲突一触即发。",
      when: s => s.day > 75,
      options: [
        { label:"趁乱扩散", hint:"陆路 +50%（25 天），警觉 +6", cost:0,
          apply: s => { addMod(s, { id:"war", label:"战争混乱", icon:"💥", tone:"red", dur:25, eff:{ land:1.5 } }); addGlobalAware(s, 0.06); return "战火蔓延，边境与防疫体系同时崩溃。"; } },
        { label:"暗中遏制", hint:"警觉 -6，传播 -10%（20 天）", cost:0,
          apply: s => { addGlobalAware(s, -0.06); addMod(s, { id:"peace", label:"外交斡旋", icon:"🕊️", tone:"blue", dur:20, eff:{ spread:0.9 } }); return "在国际组织斡旋下，冲突被暂时压下。"; } },
      ] },
    { id:"cureRush", title:"解药冲刺", icon:"💉", tone:"blue", minDay:80,
      text:"一个跨国联盟宣布将在 100 天内完成解药，并已开始人体试验。",
      when: s => s.cure > 25,
      options: [
        { label:"污染生产线", hint:"花费 12 DNA，解药 -8%", cost:12,
          apply: s => { s.cure = Math.max(0, s.cure - 8); return "一批关键原料被污染，生产线停摆两周。"; } },
        { label:"放任推进", hint:"警觉 +5，解药 +5%", cost:0,
          apply: s => { addGlobalAware(s, 0.05); s.cure = Math.min(100, s.cure + 5); return "联盟的试验顺利推进，解药进度大幅提升。"; } },
      ] },
    { id:"volunteer", title:"疫苗志愿者", icon:"🧪", tone:"blue", minDay:55,
      text:"上万名志愿者报名参加解药临床试验，第一批针剂即将注射。",
      when: s => s.cure > 18,
      options: [
        { label:"混入安慰剂批次", hint:"花费 9 DNA，解药 -6%", cost:9,
          apply: s => { s.cure = Math.max(0, s.cure - 6); return "关键批次被换成生理盐水，试验数据作废重来。"; } },
        { label:"制造严重不良反应", hint:"花费 6 DNA，警觉 +8，解药 -3%", cost:6,
          apply: s => { addGlobalAware(s, 0.08); s.cure = Math.max(0, s.cure - 3); return "几名志愿者出现严重副作用，试验被紧急叫停。"; } },
        { label:"静观其变", hint:"解药 +3%", cost:0,
          apply: s => { s.cure = Math.min(100, s.cure + 3); return "试验平稳推进，数据漂亮得让科学家们振奋。"; } },
      ] },
    { id:"reservoir", title:"野生动物宿主", icon:"🦌", tone:"hot", minDay:50,
      text:"你的病原体在野生动物种群中建立了稳定的储存库，这让它更难被彻底清除。",
      when: s => s.infectedCountries >= 10,
      options: [
        { label:"扩大宿主范围", hint:"花费 7 DNA，抗寒抗热 +25%（25 天）", cost:7,
          apply: s => { addMod(s, { id:"reservoir", label:"野生动物宿主", icon:"🦌", tone:"hot", dur:25, eff:{ cold:1.25, heat:1.25 } }); return "从候鸟到啮齿动物，病原体找到了无数个新家。"; } },
        { label:"保持低调", hint:"警觉 -6", cost:0,
          apply: s => { addGlobalAware(s, -0.06); return "储存库悄无声息地潜伏在森林里。"; } },
      ] },
    { id:"military", title:"军方介入", icon:"🎖️", tone:"red", minDay:70,
      text:"多国军队接管防疫，城市进入戒严状态，街道上空无一人。",
      when: s => s.day > 70,
      options: [
        { label:"袭击补给线", hint:"花费 10 DNA，传播 +20%（20 天），警觉 +5", cost:10,
          apply: s => { addMod(s, { id:"military", label:"军队调动", icon:"🎖️", tone:"red", dur:20, eff:{ spread:1.2, land:1.25 } }); addGlobalAware(s, 0.05); return "军车与部队的调动反而成了传播的快车道。"; } },
        { label:"蛰伏等待", hint:"警觉 -10，传播 -12%（20 天）", cost:0,
          apply: s => { addGlobalAware(s, -0.10); addMod(s, { id:"curfew", label:"戒严蛰伏", icon:"🌙", tone:"blue", dur:20, eff:{ spread:0.88 } }); return "你藏在隔离区的阴影里，等戒严解除。"; } },
      ] },
  ];

  /* ---------------- 工具（clamp 见下方公共段） ---------------- */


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

  function regionTraitOf(id) { return REGION_TRAITS[id] || null; }

  const TRAIT_FALLBACK = [
    { n: "医疗完善", i: "🏥", d: "医疗体系较完善：治愈更快、解药贡献更高", h: 1.1, cr: 1.05 },
    { n: "医疗一般", i: "🩺", d: "医疗水平一般", h: 0.95 },
    { n: "医疗薄弱", i: "💧", d: "卫生系统薄弱：治愈慢、解药贡献低", h: 0.78, cr: 0.8 },
  ];
  function fallbackTrait(def) {
    const w = def.wealth || 1;
    const hh = def.health != null ? def.health : 1;
    const idx = w >= 3 || hh >= 4 ? 0 : hh >= 2 ? 1 : 2;
    return TRAIT_FALLBACK[idx];
  }
  function applyTraits(regions) {
    for (const r of regions) {
      const t = REGION_TRAITS[r.id] || fallbackTrait(r.def);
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


  /* ---------------- 重大事件（国家级，一次性） ---------------- */
  const MAJOR_COUNTRIES = {
    "United States of America": { l: "总统", cap: "华盛顿", f: "#3b6fb6" },
    China: { l: "最高领导人", cap: "北京", f: "#c0392b" },
    Russia: { l: "总统", cap: "莫斯科", f: "#2f5d8f" },
    India: { l: "总理", cap: "新德里", f: "#e08b1f" },
    Japan: { l: "首相", cap: "东京", f: "#c94f5e" },
    "United Kingdom": { l: "首相", cap: "伦敦", f: "#4b5d8a" },
    France: { l: "总统", cap: "巴黎", f: "#3a4f9e" },
    Germany: { l: "总理", cap: "柏林", f: "#6b6f76" },
    Brazil: { l: "总统", cap: "巴西利亚", f: "#2f8f4e" },
    "South Korea": { l: "总统", cap: "首尔", f: "#4a7fc1" },
    Italy: { l: "总理", cap: "罗马", f: "#3f7a4a" },
    Spain: { l: "首相", cap: "马德里", f: "#b8541f" },
    Canada: { l: "总理", cap: "渥太华", f: "#a63a3a" },
    Mexico: { l: "总统", cap: "墨西哥城", f: "#3f7d4f" },
    Turkey: { l: "总统", cap: "安卡拉", f: "#b33a3a" },
    Indonesia: { l: "总统", cap: "雅加达", f: "#b03a3a" },
    Pakistan: { l: "总理", cap: "伊斯兰堡", f: "#2f6f52" },
    Egypt: { l: "总统", cap: "开罗", f: "#b08a2f" },
    "South Africa": { l: "总统", cap: "比勒陀利亚", f: "#2f7a5a" },
    Nigeria: { l: "总统", cap: "阿布贾", f: "#2f8a4a" },
    Iran: { l: "最高领袖", cap: "德黑兰", f: "#4a7a5a" },
    "Saudi Arabia": { l: "国王", cap: "利雅得", f: "#2f7f4f" },
    Australia: { l: "总理", cap: "堪培拉", f: "#2f5a8a" },
    Israel: { l: "总理", cap: "耶路撒冷", f: "#3f6fb0" },
    Ukraine: { l: "总统", cap: "基辅", f: "#3f7fc0" },
    Vietnam: { l: "总理", cap: "河内", f: "#b03a3a" },
    Thailand: { l: "总理", cap: "曼谷", f: "#3f5f9f" },
    Argentina: { l: "总统", cap: "布宜诺斯艾利斯", f: "#3f7fb0" },
    Poland: { l: "总统", cap: "华沙", f: "#a63a5a" },
    Philippines: { l: "总统", cap: "马尼拉", f: "#3f5fa0" },
    Ethiopia: { l: "总理", cap: "亚的斯亚贝巴", f: "#2f7a4a" },
    Kenya: { l: "总统", cap: "内罗毕", f: "#3f7a3f" },
    Colombia: { l: "总统", cap: "波哥大", f: "#b0a02f" },
    Chile: { l: "总统", cap: "圣地亚哥", f: "#a63a3a" },
    Sweden: { l: "首相", cap: "斯德哥尔摩", f: "#3f6fa0" },
    Norway: { l: "首相", cap: "奥斯陆", f: "#a63a4a" },
    Netherlands: { l: "首相", cap: "阿姆斯特丹", f: "#b06a2f" },
    Singapore: { l: "总理", cap: "新加坡", f: "#b03a4a" },
    "New Zealand": { l: "总理", cap: "惠灵顿", f: "#2f5a7a" },
  };

  /* 每国最多触发 5 种，bit 表示已触发 */

  /* 重大事件分级：五常（事件门槛最低）> 热门国家 10% > 发达国家 20% */
  const MAJOR_TIER_P5 = { "United States of America": 1, "United Kingdom": 1, France: 1, Russia: 1, China: 1 };
  const MAJOR_TIER_HOT = {
    India: 1, Japan: 1, Brazil: 1, Germany: 1, Italy: 1, Spain: 1, Canada: 1, Australia: 1, Mexico: 1,
    "South Korea": 1, Indonesia: 1, Turkey: 1, "Saudi Arabia": 1, Iran: 1, Israel: 1, Ukraine: 1,
    Vietnam: 1, Thailand: 1, Egypt: 1, Nigeria: 1, "South Africa": 1, Argentina: 1, Poland: 1, Pakistan: 1,
  };
  function majorTier(r) {
    if (MAJOR_TIER_P5[r.id]) return "p5";
    if (MAJOR_TIER_HOT[r.id]) return "hot";
    if ((r.def.wealth || 1) >= 3 || (r.def.health || 0) >= 4) return "dev";
    return null;
  }
  const MAJOR_CHANCE = { p5: 0.80, dev: 0.20, hot: 0.10 };

  function majorEvents(s, r, events) {
    if ((s.majorCount || 0) >= 22) return;
    const tier = majorTier(r);
    if (!tier) return;
    if (r.majorRoll === 0) return;
    const meta = MAJOR_COUNTRIES[r.id];
    if (!meta) return;
    const frac = (r.infected + r.dead) / Math.max(1, r.pop);
    const deadFrac = r.dead / Math.max(1, r.pop);
    const fire = (bit, ev) => {
      if (r.maj & bit) return;
      r.maj |= bit;
      if (ev.mod) addMod(s, ev.mod);
      s.majorCount = (s.majorCount || 0) + 1;
      events.push(Object.assign({ kind: "major", region: r.id, zh: r.zh, cap: meta.cap, flagColor: meta.f }, ev));
    };

    if (frac > 0.05) {
      if (r.majorRoll === undefined) {
        r.majorRoll = Math.random() < MAJOR_CHANCE[tier] ? 1 : 0;
      }
      if (!r.majorRoll) return;
    } else return;
    if (frac > 0.10) {
      fire(1, {
        title: r.zh + meta.l + "确诊感染",
        text: "「" + meta.cap + "」总统府发布简短声明：" + meta.l + "的新型病毒检测呈阳性，现已转入隔离区接受治疗。全国电视讲话被取消。",
        icon: "🦠", tone: "red",
        mod: { id: "leader-" + r.id, label: meta.cap + "权力真空", icon: "⚖️", tone: "amber", dur: 18, eff: { aware: 1.35 } },
      });
    }
    if (frac > 0.32) {
      fire(2, {
        title: r.zh + "首都" + meta.cap + "沦陷",
        text: "「" + meta.cap + "」的医院走廊里躺满了人。市政厅宣布停止一切非必要服务，地铁停运，超市被抢空。这座城市的实际管理者，已经是你。",
        icon: "🏙", tone: "red",
        mod: { id: "capital-" + r.id, label: meta.cap + "秩序崩溃", icon: "🔥", tone: "red", dur: 26, eff: { spread: 1.16, land: 1.2 } },
      });
    }
    if (deadFrac > 0.018) {
      fire(4, {
        title: r.zh + "医疗系统全面崩溃",
        text: "「" + meta.cap + "」的医护人员在社交媒体上发出最后一条消息：我们没有床位、没有呼吸机、没有防护服。随后信号中断。",
        icon: "🏥", tone: "amber",
        mod: { id: "med-" + r.id, label: r.zh + "医疗崩溃", icon: "💉", tone: "amber", dur: 30, eff: { heal: 0.55, cure: 0.75 } },
      });
    }
    if (r.aware > 0.62 && frac > 0.2) {
      fire(8, {
        title: r.zh + "军方接管防疫",
        text: "装甲车驶入「" + meta.cap + "」街头，军队接管了所有检查站与物资仓库。宵禁令生效——但士兵们也在咳嗽。",
        icon: "🎖", tone: "blue",
        mod: { id: "mil-" + r.id, label: r.zh + "军管", icon: "🎖", tone: "blue", dur: 24, eff: { land: 0.7, spread: 0.9 } },
      });
    }
    if (frac > 0.55 && s.day > 60) {
      fire(16, {
        title: r.zh + "宣布「与病毒共存」",
        text: "「" + meta.cap + "」的发布会上，官员承认已经无法阻断传播，防疫政策转向保经济。股市短暂反弹——然后继续下跌。",
        icon: "📉", tone: "purple",
        mod: { id: "open-" + r.id, label: r.zh + "放开管控", icon: "🔓", tone: "purple", dur: 30, eff: { spread: 1.22, aware: 0.8 } },
      });
    }
  }

  function addGlobalAware(s, d) {
    for (const r of s.regions) r.aware = clamp(r.aware + d, 0, 1);
  }

  function addMod(s, m) {
    m.until = s.day + (m.dur || 20);
    m.key = m.id + "-" + Math.random().toString(36).slice(2, 6);
    if (!m.eff) m.eff = {};
    const old = s.mods.find(x => x.id === m.id);
    if (old) { old.until = m.until; return old; }
    s.mods.push(m);
    return m;
  }

  function modEff(s, key) {
    let f = 1;
    for (const m of s.mods) if (m.eff && m.eff[key] != null) f *= m.eff[key];
    return f;
  }
  function modAdd(s, key) {
    let a = 0;
    for (const m of s.mods) if (m.eff && m.eff[key] != null) a += m.eff[key];
    return a;
  }

  /* ---------------- 工具 ---------------- */
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const distKm = (a, b) => {
    const dx = a.x - b.x, dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy) * 40;
  };

  /* ---------------- 创建世界 ---------------- */
  function create(opts) {
    const diff = DIFFS[opts.difficulty] || DIFFS.normal;
    const path = PATHOGENS.find(p => p.id === opts.pathogen) || PATHOGENS[0];
    const regions = REGION_DEFS.map(def => {
      const r = {
        id: def.id, zh: def.zh, def,
        pop: def.pop * 1e6, alive: def.pop * 1e6,
        infected: 0, dead: 0, aware: 0, resp: 0,
        cAir: false, cSea: false, cBorder: false, ever: false,
        x: def.x, y: def.y, nb: def.nb,
        peak: 0, ev: 0, maj: 0, spreadMul: 1, healMul: 1, evUntil: 0,
      };
      Object.defineProperty(r, "closed", {
        enumerable: false,
        get: function () { return this.cAir || this.cSea || this.cBorder; },
      });
      return r;
    });
    applyTraits(regions);
    const totalPop = regions.reduce((s, r) => s + r.pop, 0);
    const s = {
      t: 0, day: 1, dna: diff.dnaStart, dnaFloat: 0,
      regions, pop: totalPop, infected: 0, dead: 0, everInfected: 0,
      cure: 0, cureRate: 0, cureMilestone: 0, milestone: 0,
      pathogen: path, diff,
      owned: {}, stats: null,
      log: [], status: "playing", result: null,
      origin: opts.origin,
      infectedCountries: 0, deadCountries: 0,
      peakInfected: 0, peakDead: 0,
      genes: (opts.genes || []).filter(id => GENE_MAP[id]),
      mods: [], hist: [], cd: {}, opsUsed: 0,
      pendingDilemma: null, autoChoice: true,
      nextEvent: 0, newsCount: 0, dilemmaCount: 0, mutationCount: 0,
  hotspot: null, nextHot: 22 + Math.random() * 12, hotDone: 0,
      suppress: 0, r0: 0, dnaRate: 0, majorCount: 0,
    };
    s.nextEvent = 26 + Math.random() * 14;
    const o = regions.find(r => r.id === opts.origin) || regions[0];
    o.infected = 20000;
    o.ever = true;
    o.peak = 20000;
    s.infected = 20000;
    s.everInfected = 20000;
    s.infectedCountries = 1;
    s.stats = computeStats(s);
    pushLog(s, "outbreak", "零号病人出现在" + o.zh + "，一场无人知晓的爆发开始了。");
    return s;
  }

  /* ---------------- 属性计算 ---------------- */
  function computeStats(s) {
    const acc = { inf:0, sev:0, leth:0, cold:0, heat:0, drug:0, stealth:0, land:0, air:0, sea:0 };
    for (const tr of TRAITS) {
      const lv = s.owned[tr.id] || 0;
      for (let i = 0; i < lv && i < tr.eff.length; i++) {
        const e = tr.eff[i];
        for (const k in e) acc[k] += e[k];
      }
    }
    /* 基因改造 */
    const g = { inf:0, leth:0, cold:0, heat:0, drug:0, stealth:0, dna:0, mut:0, air:0, sea:0 };
    for (const id of s.genes || []) {
      const ge = GENE_MAP[id];
      if (!ge) continue;
      for (const k in ge.eff) g[k] += ge.eff[k];
    }
    const p = s.pathogen;
    return {
      inf: p.inf * (0.17 + 0.13 * acc.inf) * (1 + g.inf),
      sev: clamp(acc.sev * p.sev - (s.suppress || 0) * 0.1, 0, 1.6),
      leth: clamp(acc.leth * (1 + g.leth) * (p.lethMul || 1), 0, 0.95),
      cold: acc.cold + (p.cold || 0) + g.cold,
      heat: acc.heat + g.heat,
      drug: clamp(acc.drug + g.drug, 0, 0.9),
      stealth: clamp(acc.stealth + (p.stealth || 0) + g.stealth, 0, 0.85),
      land: acc.land, air: acc.air + g.air, sea: acc.sea + g.sea,
      dna: g.dna, mut: g.mut,
    };
  }

  function climateFactor(r, st, s) {
    const c = CLIM[r.def.climate] || CLIM.temperate;
    let f = c.base;
    if (c.res === "heat") f += st.heat * 0.88;
    if (c.res === "cold") f += st.cold * 0.92;
    if (s) {
      if (c.res === "heat") f *= modEff(s, "heat");
      if (c.res === "cold") f *= modEff(s, "cold");
    }
    return clamp(f, 0.25, 1.65);
  }

  /* ---------------- 日志 ---------------- */
  function pushLog(s, kind, text) {
    s.log.push({ day: s.day, kind, text });
    if (s.log.length > 240) s.log.shift();
  }

  /* ---------------- 每回合 ---------------- */
  function tick(s, dt) {
    const events = [];
    if (s.status !== "playing") return events;
    dt = dt || 1;

    /* 待处理的抉择事件：模拟暂停，等玩家做决定 */
    if (s.pendingDilemma) {
      if (s.autoChoice) {
        const ev = chooseDilemma(s, autoPick(s, s.pendingDilemma.def));
        if (ev) events.push(ev);
      } else {
        return events;
      }
    }

    s.t += dt;
    s.day = Math.max(1, Math.floor(s.t) + 1);
    const st = (s.stats = computeStats(s));
    if (s.mods.length) s.mods = s.mods.filter(m => m.until > s.day);

    /* --- 1. 各地区感染演化 --- */
    let newInf = 0;
    for (const r of s.regions) {
      if (r.infected < 0.5) { r.infected = 0; continue; }
      const clim = climateFactor(r, st, s);
      let beta = st.inf * clim * modEff(s, "spread");
      beta *= 1 - r.resp * 0.07;
      beta *= 1 - r.def.health * 0.035;
      beta *= (r.spreadMul || 1) * (r.tS || 1);
      beta *= 1 - (s.cure / 100) * 0.82;
      beta = Math.max(0, beta);
      if (s.cure >= 100) beta = 0;
      const sus = Math.max(0, r.alive - r.infected);
      // 亚线性易感项：疫情后期仍有足够的传播压力，避免"烧尽"式的戛然而止
      const susFrac = Math.pow(clamp(sus / Math.max(1, r.alive), 0, 1), 0.42);
      const dNew = beta * r.infected * susFrac * dt;
      const healRate = s.cure >= 100 ? 0.10 : 0.040;
      const dHeal = r.infected * clamp((s.cure - 15) / 85, 0, 1) * healRate * (1 - st.drug * 0.45) * modEff(s, "heal") * (r.healMul || 1) * (r.tH || 1) * dt;
      const dDead = r.infected * st.leth * 0.110 * (1 + modAdd(s, "leth")) * (r.tL || 1) * dt;
      let next = r.infected + dNew - dHeal - dDead;
      if (next < 0) next = 0;
      r.dead += Math.min(r.infected + dNew, dDead);
      r.alive = Math.max(0, r.alive - Math.min(r.infected + dNew, dDead));
      r.infected = next;
      newInf += dNew;
      if (r.infected > r.peak) r.peak = r.infected;
      if (r.infected > 0 && !r.ever) {
        r.ever = true;
        s.infectedCountries++;
      }
      regionEvents(s, r, events);
      majorEvents(s, r, events);
    }

    /* --- 2. 全球合计数 --- */
    let inf = 0, dead = 0, deadCountries = 0;
    for (const r of s.regions) {
      inf += r.infected; dead += r.dead;
      if (r.dead > r.pop * 0.02) deadCountries++;
    }
    s.infected = inf; s.dead = dead; s.deadCountries = deadCountries;
    s.everInfected = Math.max(s.everInfected, inf + dead);
    s.peakInfected = Math.max(s.peakInfected, inf);
    s.peakDead = Math.max(s.peakDead, dead);
    s.newInf = newInf / dt;
    s.pressure = (inf / s.pop) * 2 + (s.infectedCountries / s.regions.length) * 0.8 + st.sev * 0.2;

    /* 全球感染里程碑奖励 */
    const pct = s.everInfected / s.pop;
    while (pct >= (s.milestone + 1) * 0.1 && s.milestone < 9) {
      s.milestone++;
      s.dna += 4;
      events.push({ kind:"dna", text:"全球感染率达到 " + s.milestone * 10 + "%，获得 4 DNA。" });
    }

    /* --- 3. 警觉与应对 --- */
    const worldFrac = inf / s.pop;
    const closed = [], warned = [];
    for (const r of s.regions) {
      const frac = r.infected / r.pop;
      const press = Math.min(1, frac * 45);
      let g = (0.0010 + st.sev * 0.0075 + press * (0.0020 + st.sev * 0.016)) * (1 - st.stealth * 0.55) * s.diff.aware * modEff(s, "aware");
      g += worldFrac * 0.16 * (1 - st.stealth * 0.35);
      if (r.infected > 0) g *= (0.9 + r.def.wealth * 0.10) * (r.tAw || 1);
      r.aware = clamp(r.aware + g * dt, 0, 1);

      const old = r.resp;
      let lv = r.aware < 0.10 ? 0 : r.aware < 0.27 ? 1 : r.aware < 0.44 ? 2 : r.aware < 0.62 ? 3 : r.aware < 0.80 ? 4 : 5;
      if (lv > (r.tCap || 5)) lv = r.tCap || 5;
      if (lv > old) {
        r.resp = lv;
        r._respChanged = true;
      }
      if (r.resp >= 4 && !r.cAir && (r.def.air >= 2 || Math.random() < 0.55)) {
        r.cAir = true;
        closed.push(r.zh + "停飞国际航班");
      }
      if (r.resp >= 5 && !r.cSea) {
        r.cSea = true;
        closed.push(r.zh + "封锁港口");
      }
      if (r.resp >= 5 && !r.cBorder) {
        r.cBorder = true;
        closed.push(r.zh + "关闭陆地边境");
      }
      if (r.resp >= 3 && !r._lockLogged && r.infected > 0) {
        r._lockLogged = true;
        warned.push(r.zh);
      }
    }
    if (closed.length === 1) {
      events.push({ kind:"close", minor:true, from:null, text:closed[0] + "。" });
    } else if (closed.length > 1) {
      events.push({ kind:"close", minor:true, from:null, text:closed.length + " 个地区收紧交通：" + closed.slice(0, 3).join("、") + "等。" });
    }
    if (warned.length) {
      events.push({ kind:"warn", minor:true, from:null, text:"⚠ " + warned.slice(0, 3).join("、") + (warned.length > 3 ? " 等 " + warned.length + " 个地区" : "") + "宣布进入公共卫生紧急状态。" });
    }

    /* --- 4. 跨境传播 --- */
    const spreadEvents = spreadTick(s, st, dt);
    events.push(...spreadEvents);

    /* --- 5. 解药 --- */
    let fund = 0;
    for (const r of s.regions) {
      if (r.aware > 0.15) {
        const collapse = 1 - Math.min(0.40, (r.dead / r.pop) * 0.60);
        fund += r.def.wealth * (0.55 + r.def.health * 0.09) * r.aware * collapse * (r.tCr || 1);
      }
    }
    /* 地区数量越多，解药资金池越大，这里按地区数归一化以保持节奏一致 */
    fund *= 30 / Math.max(1, s.regions.length);
    s.cureRate = 0.011 * fund * (1 - Math.min(0.55, st.drug * 0.62)) * s.diff.cure * modEff(s, "cure") * (s.pathogen.cureMul || 1);
    if (s.cure < 100) {
      s.cure = Math.min(100, s.cure + s.cureRate * dt);
      const marks = [25, 50, 75, 95, 100];
      for (const m of marks) {
        if (s.cure >= m && s.cureMilestone < m) {
          s.cureMilestone = m;
          if (m === 100) {
            events.push({ kind:"cure", text:"解药研制成功！全球开始大规模接种。" });
            pushLog(s, "cure", "解药研制成功，人类开始反攻。");
          } else {
            events.push({ kind:"cure", text:"世卫组织：解药研发进度达到 " + m + "%。" });
            pushLog(s, "cure", "解药研发进度 " + m + "%");
          }
        }
      }
    }

    /* --- 6. DNA --- */
    // 新增感染带来的 DNA + 基础被动收入（保证后期仍能买进化）
    const dnaGain = (newInf / (3e6 + s.everInfected * 0.04)) * s.diff.dna * (s.pathogen.dna || 1) * (1 + (st.dna || 0));
    const passive = (0.04 + 0.15 * (s.everInfected / s.pop)) * s.diff.dna * (s.pathogen.dna || 1) * (1 + (st.dna || 0));
    s.dnaRate = dnaGain + passive;
    s.dnaFloat += (dnaGain + passive) * dt;
    if (s.dnaFloat >= 1) {
      const g = Math.floor(s.dnaFloat);
      s.dnaFloat -= g;
      s.dna += g;
    }

    /* --- 7. 病毒突变 --- */
    if (s.pathogen.mutate && s.t > 12 && Math.random() < 0.010 * (1 + (st.mut || 0)) * dt) {
      const pool = TRAITS.filter(t => t.cat === "s" && (s.owned[t.id] || 0) < t.max);
      if (pool.length) {
        const t = pool[Math.floor(Math.random() * pool.length)];
        s.owned[t.id] = (s.owned[t.id] || 0) + 1;
        s.stats = computeStats(s);
        s.mutationCount++;
        events.push({ kind:"mutate", title:"病毒突变", icon:"🧬", text:"病毒发生突变，自行进化出【" + t.name + "】。" });
        pushLog(s, "mutate", "突变：" + t.name);
      }
    }

    /* --- 8. 历史采样 / 实时指标 --- */
    const lastH = s.hist[s.hist.length - 1];
    if (s.day % 2 === 0 && (!lastH || lastH.d !== s.day)) {
      s.hist.push({ d: s.day, inf: inf, dead: dead, cure: s.cure });
      if (s.hist.length > 400) s.hist.shift();
    }
    s.r0 = clamp(st.inf * 12 * (1 + st.sev * 0.15) * (1 - (s.cure / 100) * 0.6), 0.4, 9.9);

    /* --- 9. 特殊事件 --- */
    if (!s.pendingDilemma && s.day >= s.nextEvent) scheduleEvent(s, events);

    /* --- 9.5 疫情热区：抢先感染的额外奖励，制造中期目标 --- */
    if (!s.hotspot && !s.pendingDilemma && s.day >= (s.nextHot || 0)) {
      const cands = s.regions.filter((r) => r.pop > 8000000 && (r.infected + r.dead) / r.pop < 0.25);
      if (cands.length) {
        const hr = cands[Math.floor(Math.random() * cands.length)];
        s.hotspot = { id: hr.id, until: s.day + 60 };
        s.nextHot = s.day + 45 + Math.random() * 25;
        events.push({
          kind: "hotspot", id: hr.id, zh: hr.zh,
          text: "「" + hr.zh + "」正在举办大型集会，成为疫情热区：60 天内感染该地，额外获得 6 DNA。",
        });
      } else s.nextHot = s.day + 30;
    }
    if (s.hotspot) {
      const hr = s.regions.find((r) => r.id === s.hotspot.id);
      if (hr && (hr.infected > 0 || hr.dead > 0)) {
        addDna(s, 6);
        s.hotDone = (s.hotDone || 0) + 1;
        events.push({ kind: "hotspotDone", id: hr.id, zh: hr.zh, text: "热区突破：「" + hr.zh + "」已被感染，获得 6 DNA。" });
        s.hotspot = null;
      } else if (s.day >= s.hotspot.until) {
        events.push({ kind: "hotspotEnd", id: hr ? hr.id : "", zh: hr ? hr.zh : "", text: "疫情热区「" + (hr ? hr.zh : "") + "」的集会已经散去。" });
        s.hotspot = null;
      }
    }

    /* --- 10. 结束判定 --- */
    if (s.dead >= s.pop * 0.985) {
      s.status = "win"; s.result = "win";
      events.push({ kind:"end", text:"人类文明已经终结。" });
    } else if (s.cure >= 100 && s.infected < s.pop * 0.0008 && s.t > 5) {
      s.status = "lose"; s.result = "lose";
      events.push({ kind:"end", text:"最后一例感染者被治愈，病原体灭绝。" });
    } else if (s.infected < 1 && s.dead > 0 && s.cure >= 99) {
      s.status = "lose"; s.result = "lose";
    }
    return events;
  }

  /* ---------------- 传播 ---------------- */
  function spreadTick(s, st, dt) {
    const events = [];
    const closedAir = 1 - clamp(s.cure / 130, 0, 0.8);
    const srcs = s.regions.filter(r => r.infected > 280);
    let jumps = 0;
    const CAP = Math.min(7, 1 + Math.floor(s.day / 18));
    for (const r of srcs) {
      if (jumps >= CAP) break;
      const frac = r.infected / r.pop;
      const pressure = clamp(0.22 + frac * 4, 0.22, 1.2);
      const seed = clamp(Math.log10(Math.max(10, r.infected)) / 7, 0.2, 1.45);

      /* 航空（边境关闭后仍有少量偷渡/走私输入） */
      if (r.def.air > 0) {
        const open = r.cAir ? 0.05 : 1;
        const p = Math.min(0.26, 0.060 * seed * (0.45 + r.def.air * 0.35) * (1 + st.air * 1.5) * pressure * closedAir * open * modEff(s, "air") * (r.tAir || 1)) * dt;
        if (Math.random() < p) { jump(s, r, "air", events); jumps++; continue; }
      }
      /* 海运 */
      if (r.def.sea > 0) {
        const open = r.cSea ? 0.07 : 1;
        const p = Math.min(0.20, 0.021 * seed * (0.4 + r.def.sea * 0.5) * (1 + st.sea * 1.5) * pressure * closedAir * open * modEff(s, "sea") * (r.tSea || 1)) * dt;
        if (Math.random() < p) { jump(s, r, "sea", events); jumps++; continue; }
      }
      /* 陆路 */
      if (r.nb.length) {
        const open = r.cBorder ? 0.3 : 1;
        for (const nid of r.nb) {
          if (jumps >= CAP) break;
          const n = s.regions.find(x => x.id === nid);
          if (!n || n.infected > 0) continue;
          const leak = n.cBorder ? 0.12 : 1;
          const p = Math.min(0.46, 0.032 * seed * (1 + st.land * 1.3) * (1 - n.resp * 0.05) * open * leak * modEff(s, "land")) * dt;
          if (Math.random() < p) {
            infectNew(s, n, r, "land", events);
            jumps++;
          }
        }
      }
    }
    return events;
  }

  function jump(s, from, mode, events) {
    const cands = s.regions.filter(r => r.infected < 1 && r.id !== from.id);
    if (!cands.length) return;
    const pool = [];
    let total = 0;
    for (const c of cands) {
      const d = Math.max(120, distKm(from, c));
      const w = c.pop * Math.exp(-d / (mode === "air" ? 4200 : 3200)) * (0.6 + c.def.wealth * 0.2);
      total += w;
      pool.push([c, total]);
    }
    let x = Math.random() * total;
    let dest = pool[pool.length - 1][0];
    for (const [c, acc] of pool) { if (x <= acc) { dest = c; break; } }
    infectNew(s, dest, from, mode, events);
  }

  function infectNew(s, dest, from, mode, events) {
    const seedN = Math.max(300, Math.floor((300 + Math.random() * 1700) * (s.pathogen.seed || 1)));
    dest.infected += seedN;
    dest._prev = (dest._prev || 0) + seedN;
    dest.ever = true;
    s.infected += seedN;
    s.everInfected += seedN;
    s.infectedCountries++;
    s.dna += 1;
    const via = mode === "air" ? "航班" : mode === "sea" ? "货轮" : "边境";
    const txt = dest.zh + "出现首例感染，病原体经" + via + "自" + from.zh + "传入。";
    events.push({ kind:"spread", from:from.id, to:dest.id, mode, text:txt });
    pushLog(s, "spread", txt);
  }

  /* ---------------- 购买进化 ---------------- */
  function nextCost(s, id) {
    const t = TRAIT_MAP[id];
    const lv = s.owned[id] || 0;
    if (!t || lv >= t.max) return null;
    return t.cost[lv];
  }

  function buy(s, id) {
    const t = TRAIT_MAP[id];
    if (!t) return { ok:false, msg:"未知进化" };
    const lv = s.owned[id] || 0;
    if (lv >= t.max) return { ok:false, msg:"已满级" };
    const miss = (t.req || []).find(q => (s.owned[q.id] || 0) < q.lv);
    if (miss) return { ok:false, msg:"需要先解锁「" + TRAIT_MAP[miss.id].name + "」" };
    const c = t.cost[lv];
    if (s.dna < c) return { ok:false, msg:"DNA 不足" };
    s.dna -= c;
    s.owned[id] = lv + 1;
    s.stats = computeStats(s);
    pushLog(s, "evolve", "进化：" + t.name + " " + ["I","II","III","IV","V"][lv]);
    return { ok:true, level:lv + 1, cost:c };
  }

  /* ---------------- 地区独立事件 ---------------- */
  const REGION_EVENTS = [
    { bit:1, icon:"🎩", name:"元首感染",
      when: (r, s, f) => f > 0.12 && r.aware > 0.22,
      text: (r) => "「" + r.zh + "」国家元首确诊，内阁集体隔离，当地应对能力骤降。",
      apply: (r, s) => { r.aware *= 0.78; r.resp = Math.max(0, r.resp - 1); } },
    { bit:2, icon:"🏛️", name:"首都沦陷",
      when: (r, s, f) => f > 0.42,
      text: (r) => "「" + r.zh + "」首都的医院全面崩溃，政府撤入地下掩体，防疫指挥中断。",
      apply: (r, s) => { r.spreadMul = 1.28; r.evUntil = s.day + 30; r.aware *= 0.8; addGlobalAware(s, 2); } },
    { bit:4, icon:"⚰️", name:"政治瘫痪",
      when: (r, s, f) => f > 0.6,
      text: (r) => "「" + r.zh + "」议会停摆、官员大批病倒，国家机器陷入瘫痪。",
      apply: (r, s) => { r.aware *= 0.4; r.resp = 0; r.cAir = false; r.cSea = false; r.cBorder = false; } },
    { bit:8, icon:"🏥", name:"医疗崩溃",
      when: (r, s, f) => f > 0.3 && s.cure < 60,
      text: (r) => "「" + r.zh + "」医疗系统超载，患者只能躺在走廊里等待。",
      apply: (r, s) => { r.healMul = 0.45; r.evUntil = s.day + 35; } },
    { bit:16, icon:"🔥", name:"社会动荡",
      when: (r, s, f) => f > 0.18 && r.aware > 0.4,
      text: (r) => "「" + r.zh + "」爆发抢购与骚乱，隔离令形同虚设。",
      apply: (r, s) => { r.spreadMul = 1.18; r.evUntil = s.day + 25; r.aware *= 0.85; } },
    { bit:32, icon:"🎖️", name:"军队介入",
      when: (r, s, f) => f > 0.35 && r.resp >= 3,
      text: (r) => "「" + r.zh + "」军队上街执行封控，物资配送却被军管拖慢。",
      apply: (r, s) => { r.spreadMul = 0.85; r.evUntil = s.day + 30; r.aware = Math.min(1, r.aware + 0.12); } },
  ];
  function regionEvents(s, r, events) {
    if (r.infected < 1) return;
    if (r.evUntil && s.day > r.evUntil) { r.spreadMul = 1; r.healMul = 1; r.evUntil = 0; }
    if (r.ev === 63) return;
    const frac = (r.infected + r.dead) / Math.max(1, r.pop);
    for (const def of REGION_EVENTS) {
      if (r.ev & def.bit) continue;
      if (!def.when(r, s, frac)) continue;
      r.ev = (r.ev || 0) | def.bit;
      def.apply(r, s);
      events.push({ kind: "region", id: r.id, icon: def.icon, name: def.name, text: def.text(r) });
      break;
    }
  }
  function regionTags(r) {
    const t = [];
    if (r.resp === 0 && r.aware > 0.3) t.push("政治瘫痪");
    if ((r.spreadMul || 1) > 1.05) t.push("社会动荡");
    if ((r.spreadMul || 1) < 0.95) t.push("军管封锁");
    if ((r.healMul || 1) < 0.9) t.push("医疗崩溃");
    return t;
  }

  function addDna(s, n) {
    s.dna += n;
  }

  function fmtShort(n) {
    n = Math.max(0, n);
    if (n >= 1e8) return (n / 1e8).toFixed(2) + "亿";
    if (n >= 1e4) return (n / 1e4).toFixed(1) + "万";
    return Math.round(n).toString();
  }

  /* ---------------- 事件调度 ---------------- */
  function pickRegionByPop(s) {
    const alive = s.regions.filter(r => r.alive > 1e6);
    if (!alive.length) return null;
    let total = 0;
    for (const r of alive) total += r.pop;
    let x = Math.random() * total;
    for (const r of alive) { x -= r.pop; if (x <= 0) return r; }
    return alive[alive.length - 1];
  }

  function applyInstant(s, def, events) {
    const ins = def.instant || {};
    if (ins.cure) s.cure = clamp(s.cure + ins.cure, 0, 100);
    if (ins.awareAdd) addGlobalAware(s, ins.awareAdd);
    if (ins.seedRegion) {
      const r = pickRegionByPop(s);
      if (!r) return;
      const add = Math.floor(r.pop * ins.seedRegion);
      if (!r.ever) {
        r.infected += add; r.ever = true; s.infectedCountries++;
        s.everInfected += add;
      } else {
        r.infected = Math.min(r.alive, r.infected + add);
      }
      r.peak = Math.max(r.peak || 0, r.infected);
      s.infected += add;
      events.push({ kind:"spread", from:r.id, text:"超级传播者现身「" + r.zh + "」，当地感染人数暴涨 " + fmtShort(add) + "。" });
    }
  }

  function scheduleEvent(s, events) {
    s.nextEvent = s.day + 18 + Math.random() * 16;
    const cand = DILEMMAS.filter(d => s.day >= (d.minDay || 0) && (!d.when || d.when(s)));
    if (cand.length && Math.random() < 0.32) {
      const def = cand[Math.floor(Math.random() * cand.length)];
      s.pendingDilemma = { def, day: s.day };
      s.dilemmaCount++;
      pushLog(s, "dilemma", "【" + def.title + "】" + def.text);
      events.push({
        kind:"dilemma", id:def.id, title:def.title, text:def.text, icon:def.icon, tone:def.tone,
        options: def.options.map(o => ({ label:o.label, hint:o.hint, cost:o.cost || 0 })),
      });
      return;
    }
    const pool = NEWS.filter(n => s.day >= (n.minDay || 0) && (!n.when || n.when(s)));
    if (!pool.length) return;
    let total = 0;
    for (const n of pool) total += n.w;
    let x = Math.random() * total, def = pool[pool.length - 1];
    for (const n of pool) { x -= n.w; if (x <= 0) { def = n; break; } }
    if (def.dur) addMod(s, { id: def.id, label: def.title, icon: def.icon, tone: def.tone, dur: def.dur, eff: def.eff });
    if (def.instant) applyInstant(s, def, events);
    s.newsCount++;
    pushLog(s, "news", "【" + def.title + "】" + def.text);
    events.push({ kind:"news", id:def.id, title:def.title, text:def.text, icon:def.icon, tone:def.tone, dur:def.dur || 0 });
  }

  function autoPick(s, def) {
    for (let i = 0; i < def.options.length; i++) {
      const o = def.options[i];
      if (!o.cost || o.cost <= s.dna) return i;
    }
    return def.options.length - 1;
  }

  function chooseDilemma(s, idx) {
    const pd = s.pendingDilemma;
    if (!pd) return null;
    const def = pd.def;
    s.pendingDilemma = null;
    s.nextEvent = s.day + 16 + Math.random() * 18;
    let i = Math.max(0, Math.min(def.options.length - 1, idx | 0));
    if (def.options[i].cost && s.dna < def.options[i].cost) i = autoPick(s, def);
    const opt = def.options[i] || def.options[def.options.length - 1];
    if (opt.cost) s.dna = Math.max(0, s.dna - opt.cost);
    let text = "";
    try {
      text = opt.apply(s) || "";
    } catch (e) {
      text = "";
    }
    s.stats = computeStats(s);
    pushLog(s, "choice", "【" + def.title + "】" + opt.label + (text ? "：" + text : ""));
    return { kind:"choice", id:def.id, title:def.title, text, option: opt.label, icon:def.icon, tone:def.tone };
  }

  /* ---------------- 主动行动 ---------------- */
  function useOp(s, id, regionId) {
    const op = OP_MAP[id];
    if (!op) return { ok:false, msg:"未知行动" };
    if (s.status !== "playing") return { ok:false, msg:"对局已结束" };
    const cd = s.cd[id] || 0;
    if (cd > s.day) return { ok:false, msg:"冷却中，还需 " + Math.ceil(cd - s.day) + " 天" };
    if (s.dna < op.cost) return { ok:false, msg:"DNA 不足，需要 " + op.cost + " 点" };
    let r = null;
    if (op.target === "region") {
      r = s.regions.find(x => x.id === regionId);
      if (!r) return { ok:false, msg:"请先选择目标国家" };
      if (r.alive < 1) return { ok:false, msg:"该地区已无人生还" };
    }
    s.dna -= op.cost;
    s.cd[id] = s.day + op.cd;
    s.opsUsed = (s.opsUsed || 0) + 1;
    let text = "";
    if (id === "seed") {
      let add;
      if (!r.ever) {
        add = Math.max(20000, Math.floor(r.pop * 0.012));
        r.infected += add;
        r.ever = true;
        s.infectedCountries++;
      } else {
        add = Math.min(Math.max(0, r.alive - r.infected), Math.floor(r.pop * 0.06));
        r.infected += add;
      }
      r.peak = Math.max(r.peak || 0, r.infected);
      s.infected += add;
      s.everInfected += add;
      text = add >= 10000
      ? "超级传播在「" + r.zh + "」引爆，新增 " + fmtShort(add) + " 名感染者。"
      : "超级传播在「" + r.zh + "」试了一下，但当地已几乎没有易感人群。";
    } else if (id === "rumor") {
      r.aware = clamp(r.aware - 0.30, 0, 1);
      if (r.resp > 0) r.resp--;
      text = "「" + r.zh + "」被谣言淹没：警觉 -30%，应对等级降为「" +
        ["无", "低", "中", "高", "极高", "封锁"][r.resp] + "」。";
    } else if (id === "bio") {
      const kill = Math.floor(r.pop * 0.04);
      r.dead += kill;
      r.alive = Math.max(0, r.alive - kill);
      s.dead += kill;
      addGlobalAware(s, 0.03);
      text = "生物武器在「" + r.zh + "」释放，" + fmtShort(kill) + " 人当场死亡。";
    } else if (id === "cloak") {
      s.cure = Math.max(0, s.cure - 5);
      addMod(s, { id:"cloak", label:"基因伪装", icon:"🧬", tone:"blue", dur:30, eff:{ aware:0.55 } });
      text = "基因伪装生效：解药进度 -5%，全球警觉被压制 30 天。";
    } else if (id === "evo") {
      const pool = TRAITS.filter(t => t.cat === "s" && (s.owned[t.id] || 0) < t.max);
      if (pool.length) {
        const t = pool[Math.floor(Math.random() * pool.length)];
        s.owned[t.id] = (s.owned[t.id] || 0) + 1;
        s.stats = computeStats(s);
        text = "细菌被强行催熟，进化出【" + t.name + "】。";
      } else {
        text = "所有症状都已经写进基因组了。";
      }
    } else if (id === "recombine") {
      s.cure = Math.max(0, s.cure - 3);
      addMod(s, { id:"recombine", label:"基因重组", icon:"🧬", tone:"blue", dur:25, eff:{ aware:0.65 } });
      text = "基因组被重新排列：解药 -3%，警觉增长被压制 25 天。";
    } else if (id === "spore") {
      let n = 0, added = 0;
      for (let k = 0; k < 3; k++) {
        const cand = s.regions.filter(x => !x.ever && x.alive > 1e6);
        if (!cand.length) break;
        const t = cand[Math.floor(Math.random() * cand.length)];
        const add = Math.max(2000, Math.floor(t.pop * 0.004));
        t.infected += add;
        t.ever = true;
        t.peak = Math.max(t.peak || 0, t.infected);
        s.infected += add;
        s.everInfected += add;
        s.infectedCountries++;
        n++; added += add;
      }
      text = n ? "孢子云在 " + n + " 个新地区降落，播撒 " + fmtShort(added) + " 名感染者。" : "孢子没能找到新的落脚点。";
    } else if (id === "symbiosis") {
      addGlobalAware(s, -0.08);
      addMod(s, { id:"symbiosis", label:"共生伪装", icon:"🪱", tone:"green", dur:25, eff:{ aware:0.5 } });
      text = "病原体与宿主达成共生：警觉 -8，25 天内几乎不再被发现。";
    } else if (id === "neuro") {
      const kill = Math.floor(r.pop * 0.02);
      r.dead += kill;
      r.alive = Math.max(0, r.alive - kill);
      s.dead += kill;
      text = "神经侵蚀在「" + r.zh + "」蔓延，" + fmtShort(kill) + " 人在睡梦中死去。";
    } else if (id === "overclock") {
      addMod(s, { id:"overclock", label:"超频复制", icon:"⚙️", tone:"red", dur:20, eff:{ spread:1.3, air:1.2 } });
      text = "复制频率超频：传播 +30%，持续 20 天。";
    } else if (id === "weaponize") {
      const kill = Math.floor(r.pop * 0.03);
      r.dead += kill;
      r.alive = Math.max(0, r.alive - kill);
      s.dead += kill;
      addGlobalAware(s, 0.05);
      text = "武器化菌株在「" + r.zh + "」释放，" + fmtShort(kill) + " 人死亡，警觉 +5。";
    }
    pushLog(s, "op", text);
    return { ok:true, text, region: r ? r.id : null };
  }

  /* 存档恢复：重新挂上 region.closed getter，补偿派生字段 */
  function revive(s) {
    if (!s || !s.regions) return null;
    for (const r of s.regions) {
      if (!Object.prototype.hasOwnProperty.call(r, "closed")) {
        Object.defineProperty(r, "closed", {
          configurable: true,
          get() { return this.cAir || this.cSea || this.cBorder; },
        });
      }
      r.infected = Number(r.infected) || 0;
      r.dead = Number(r.dead) || 0;
      if (r.ev == null) r.ev = 0;
      if (r.spreadMul == null) r.spreadMul = 1;
      if (r.healMul == null) r.healMul = 1;
      if (r.evUntil == null) r.evUntil = 0;
      r.aware = Number(r.aware) || 0;
    }
    s.mods = s.mods || [];
    s.hist = s.hist || [];
    s.owned = s.owned || {};
    s.cd = s.cd || {};
    s.log = s.log || [];
    s.pendingDilemma = null;
    s.autoChoice = false;
    s.status = "playing";
    s.stats = computeStats(s);
    return s;
  }

  function canBuy(s, id) {
    const t = TRAIT_MAP[id];
    if (!t) return { ok:false, msg:"未知进化" };
    const lv = s.owned[id] || 0;
    if (lv >= t.max) return { ok:false, maxed:true, msg:"已满级" };
    const miss = (t.req || []).find(q => (s.owned[q.id] || 0) < q.lv);
    if (miss) return { ok:false, locked:true, msg:"需要先解锁「" + TRAIT_MAP[miss.id].name + "」" };
    const c = t.cost[lv];
    if (s.dna < c) return { ok:false, poor:true, cost:c, msg:"DNA 不足" };
    return { ok:true, cost:c };
  }

  function score(s) {
    const killed = s.dead / 1e6;
    const diffMul = s.diff.id === "hard" ? 1.7 : s.diff.id === "easy" ? 0.7 : 1;
    const win = s.status === "win";
    return Math.round(killed * diffMul + (win ? 600 : 0) + (win ? Math.max(0, 420 - s.day) : 0));
  }

  return {
    DIFFS, PATHOGENS, TRAITS, TRAIT_MAP, CLIM,
    GENES, GENE_MAP, OPS, OP_MAP, NEWS, DILEMMAS,
    create, tick, computeStats, buy, canBuy, nextCost, addDna, pushLog,
    useOp, chooseDilemma, score, fmtShort, revive, regionTags,
    REGION_TRAITS, regionTraitOf,
  };
})();

if (typeof module !== "undefined" && module.exports) module.exports = Engine;
if (typeof globalThis !== "undefined") globalThis.Engine = Engine;

const fs = require("fs");
const base = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/";

/* ================= 1. engine.js: 重大事件 ================= */
let e = fs.readFileSync(base + "engine.js", "utf8");
if (e.indexOf("MAJOR_COUNTRIES") >= 0) { console.log("engine already"); }
else {
  const code = `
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
  function majorEvents(s, r, events) {
    const meta = MAJOR_COUNTRIES[r.id];
    if (!meta) return;
    const frac = (r.infected + r.dead) / Math.max(1, r.pop);
    const deadFrac = r.dead / Math.max(1, r.pop);
    const fire = (bit, ev) => {
      if (r.maj & bit) return;
      r.maj |= bit;
      if (ev.mod) addMod(s, ev.mod);
      events.push(Object.assign({ kind: "major", region: r.id, zh: r.zh, cap: meta.cap, flagColor: meta.f }, ev));
    };

    if (frac > 0.10) {
      fire(1, {
        title: r.zh + meta.l + "确诊感染",
        text: "「" + meta.cap + "」总统府发布简短声明：" + meta.l + "的新冠检测呈阳性，现已转入地下掩体隔离。全国电视讲话被取消。",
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
`;
  const anchor = "  function addGlobalAware(s, d) {";
  if (e.indexOf(anchor) < 0) { console.log("MISS addGlobalAware"); process.exit(1); }
  e = e.replace(anchor, code + "\n" + anchor);

  /* 调用点：地区循环末尾 */
  const callAnchor = "      regionEvents(s, r, events);";
  if (e.indexOf(callAnchor) < 0) { console.log("MISS regionEvents call"); process.exit(1); }
  e = e.replace(callAnchor, "      regionEvents(s, r, events);\n      majorEvents(s, r, events);");

  /* region 初始化加 maj */
  e = e.replace("peak: 0, ev: 0, spreadMul: 1, healMul: 1, evUntil: 0,",
                "peak: 0, ev: 0, maj: 0, spreadMul: 1, healMul: 1, evUntil: 0,");
  /* 事件应用 mod：在 tick 里处理 major 的 mod —— 统一在 handleEvent 不方便，此处直接在 push 时应用 */
  fs.writeFileSync(base + "engine.js", e, "utf8");
  console.log("engine ok");
}

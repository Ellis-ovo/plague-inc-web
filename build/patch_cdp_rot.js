const fs = require("fs");
const p = "C:/Users/Administrator/Documents/deepseek-harness/default-workspace/plague-site/build/cdp_rot.js";
let s = fs.readFileSync(p, "utf8");
if (s.indexOf("setTouchEmulationEnabled") < 0) {
  s = s.replace('await send("Emulation.setDeviceMetricsOverride"',
`await send("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1", platform: "iPhone" });
  await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await send("Emulation.setDeviceMetricsOverride"`);
  fs.writeFileSync(p, s, "utf8");
  console.log("ua patched");
}

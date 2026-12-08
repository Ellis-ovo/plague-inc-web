const fs = require("fs");
let h = fs.readFileSync("index.html", "utf8");
if (h.indexOf("rotHint") < 0) {
  h = h.replace("</body>", `<div id="rotHint" hidden>
  <div class="rh-card">
    <div class="rh-ico">📱</div>
    <h2>把手机横过来</h2>
    <p>横屏下地球更大、数据条和进化面板都能完整显示。</p>
    <button class="primary-btn" id="rotHintSkip">继续竖屏玩</button>
  </div>
</div>
</body>`);
  fs.writeFileSync("index.html", h, "utf8");
  console.log("hint markup ok");
} else console.log("markup exists");

const fs = require("fs");
let c = fs.readFileSync("style.css", "utf8");
if (c.indexOf("#rotHint{") < 0) {
  c += `
#rotHint{position:fixed;inset:0;z-index:400;display:flex;align-items:center;justify-content:center;
  background:rgba(6,10,16,.92);backdrop-filter:blur(6px);padding:24px}
#rotHint[hidden]{display:none}
#rotHint .rh-card{width:min(340px,88vw);text-align:center;background:#0e1621;border:1px solid var(--line);
  border-radius:16px;padding:26px 20px 22px;box-shadow:0 18px 60px rgba(0,0,0,.6)}
#rotHint .rh-ico{font-size:40px;transform:rotate(90deg);display:inline-block;margin-bottom:10px}
#rotHint h2{font-size:18px;margin:0 0 8px;color:#eaf2fb}
#rotHint p{font-size:12.5px;line-height:1.7;color:#8b9bab;margin:0 0 18px}
#rotHint .primary-btn{width:100%}
`;
  fs.writeFileSync("style.css", c, "utf8");
  console.log("hint css ok");
} else console.log("css exists");

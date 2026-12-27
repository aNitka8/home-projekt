import fs from "node:fs";
const base = fs.readFileSync("og-hp.html", "utf8");
const bars = '<rect width="1200" height="16" fill="#1c6f7a"/><rect y="614" width="1200" height="16" fill="#1c6f7a"/>';
if (!base.includes(bars)) throw new Error("brak wzorca");
const frame = (c) => `<rect x="9" y="9" width="1182" height="612" rx="6" fill="none" stroke="${c}" stroke-width="18"/>`;
fs.writeFileSync("og-v7.html", base.replace(bars, frame("#111111")));
fs.writeFileSync("og-v8.html", base.replace(bars, frame("#f2b705")));
console.log("ok");

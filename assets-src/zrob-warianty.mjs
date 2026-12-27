import fs from "node:fs";
const base = fs.readFileSync("og-hp.html", "utf8");
const bars = '<rect width="1200" height="16" fill="#1c6f7a"/><rect y="614" width="1200" height="16" fill="#1c6f7a"/>';
const bg = '<rect width="1200" height="630" fill="#fff"/><rect width="1200" height="630" fill="url(#kr)"/>';
if (!base.includes(bars) || !base.includes(bg)) throw new Error("brak wzorca");
const mk = (name, color, line) => {
  let s = base.replace(bg, `<rect width="1200" height="630" fill="${color}"/><rect width="1200" height="630" fill="url(#kr)"/>`)
    .replace('stroke="#c9d0cb" stroke-width="1" opacity=".55"', 'stroke="#ffffff" stroke-width="1" opacity=".08"')
    .replace(bars, line ? '<rect x="0" y="606" width="1200" height="8" fill="#ffffff"/>' : "");
  fs.writeFileSync(name + ".html", s);
};
mk("og-v1", "#2a2e32", false);
mk("og-v2", "#1c6f7a", false);
mk("og-v3", "#1c6f7a", true);
mk("og-v4", "#2a2e32", true);
console.log("ok");

import fs from "node:fs";
const EOL = "\r\n";
const links = ['<link rel="icon" type="image/svg+xml" href="/favicon.svg">', '<link rel="apple-touch-icon" href="/apple-touch-icon.png">'].join(EOL) + EOL;
const og = [
  '<meta property="og:image" content="https://homeprojekt.eu/og-image.png">',
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="630">',
  '<meta property="og:image:alt" content="Home Projekt – biuro projektowe Anity Uchnast-Klimczyk">',
  '<meta name="twitter:card" content="summary_large_image">',
  '<meta name="twitter:title" content="Home Projekt – Anita Uchnast-Klimczyk | Biuro projektowe">',
  '<meta name="twitter:image" content="https://homeprojekt.eu/og-image.png">'
].join(EOL) + EOL;
let s = fs.readFileSync("index.html", "utf8");
const k = '<meta property="og:url" content="https://homeprojekt.eu/">' + EOL;
if (!s.includes(k)) throw new Error("brak og:url");
if (!s.includes("og:image")) { s = s.replace(k, k + og + links); fs.writeFileSync("index.html", s); }
let p = fs.readFileSync("polityka-prywatnosci.html", "utf8");
if (!p.includes("favicon.svg")) { p = p.replace("</head>", links + "</head>"); fs.writeFileSync("polityka-prywatnosci.html", p); }
console.log("ok");

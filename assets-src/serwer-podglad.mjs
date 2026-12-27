import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const root = path.resolve(process.argv[2]), port = Number(process.argv[3]);
const types = {".html":"text/html; charset=utf-8",".png":"image/png",".svg":"image/svg+xml",".css":"text/css",".js":"text/javascript",".txt":"text/plain",".xml":"application/xml",".jpg":"image/jpeg"};
http.createServer((req,res)=>{
  let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(f,(e,d)=>{ if(e){res.writeHead(404);return res.end("404");} res.writeHead(200,{"Content-Type":types[path.extname(f)]||"application/octet-stream"}); res.end(d); });
}).listen(port,"127.0.0.1",()=>console.log("ok "+port));

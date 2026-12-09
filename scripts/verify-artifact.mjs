import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import fsp from "node:fs/promises";
import { chromium } from "playwright-core";
const ROOT=process.argv[2]||"/tmp/sitecheck"; const PORT=4455; const O=`http://127.0.0.1:${PORT}`;
const M={".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".json":"application/json",".webmanifest":"application/manifest+json",".svg":"image/svg+xml",".woff2":"font/woff2",".txt":"text/plain; charset=utf-8"};
const srv=http.createServer(async(req,res)=>{let f=path.join(ROOT,decodeURIComponent(new URL(req.url,O).pathname));let st=await fsp.stat(f).catch(()=>null);if(st?.isDirectory()){f=path.join(f,"index.html");st=await fsp.stat(f).catch(()=>null);}if(!st){res.writeHead(404).end("nf");return;}res.writeHead(200,{"content-type":M[path.extname(f)]||"application/octet-stream"});fs.createReadStream(f).pipe(res);});
await new Promise(r=>srv.listen(PORT,"127.0.0.1",r));
const b=await chromium.launch({executablePath:"/usr/bin/google-chrome",headless:true});
const p=await b.newPage({viewport:{width:390,height:844}});
const errs=[]; p.on("pageerror",e=>errs.push(String(e))); p.on("console",m=>{if(m.type()==="error")errs.push(m.text().slice(0,120));});
for (const [route,expect] of [["/","إشارة"],["/learn/","المنهج"],["/learn/l1-1-1/","أهداف الدرس"],["/dictionary/","القاموس"],["/settings/","إعداداتك"]]) {
  const r=await p.goto(O+route,{waitUntil:"networkidle"});
  const t=await p.locator("body").innerText();
  console.log(route, r.status(), t.includes(expect) ? "OK" : "MISSING:"+expect);
}
await p.goto(O+"/learn/l1-1-1/",{waitUntil:"networkidle"});
await p.getByRole("button",{name:/علّم الدرس كمكتمل/}).click();
await p.waitForTimeout(800);
await p.reload({waitUntil:"networkidle"});
await p.waitForTimeout(1200);
const t=await p.locator("body").innerText();
console.log("lesson persisted on dropped artifact:", t.includes("الدرس مكتمل"));
console.log("console errors:", errs.slice(0,3));
await b.close(); srv.close();

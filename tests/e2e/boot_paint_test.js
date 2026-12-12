// The start screen must paint BEFORE the three CDN scripts have downloaded (owner, 2026-12-12: "when open mobile app first appear black screen").
// Usage: node boot_paint_test.js [folder with index.html]   (default = the repo root)
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=process.argv[2]?path.resolve(process.argv[2]):path.resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.webmanifest':'application/json'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});const pg=await ctx.newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
let held=[];
// slow CDN: every cdn / fonts request is held 3.5 s
await pg.route(/cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/,async r=>{await new Promise(res=>setTimeout(res,3500));try{await r.abort();}catch(e){}});
await pg.route('**/*.supabase.co/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'commit'});
await pg.waitForTimeout(1200);
const early=await pg.evaluate(()=>{const s=document.querySelector('.boot-splash');const cs=s&&getComputedStyle(s);return{splash:!!s,htmlVisible:getComputedStyle(document.documentElement).visibility,bg:getComputedStyle(document.documentElement).backgroundColor,w:s?s.getBoundingClientRect().width:0,h:s?s.getBoundingClientRect().height:0,ready:document.readyState};});
check('at 1.2 s (CDN still downloading) the start screen is in the page, visible and full size',early.splash&&early.htmlVisible==='visible'&&early.w>=380&&early.h>=800,early);
const rgb=(early.bg.match(/\d+/g)||[]).map(Number);
check('the page background is a light page colour, not black / transparent',rgb.length>=3&&rgb.slice(0,3).every(v=>v>230)&&(rgb[3]===undefined||rgb[3]>0),early.bg);
await pg.screenshot({path:'/tmp/boot_early.png'});
const tags=await pg.evaluate(()=>[...document.querySelectorAll('link[rel="apple-touch-startup-image"]')].map(l=>l.getAttribute('href')));
check('launch images are declared for the iPhone sizes',tags.length>=10,tags.length);
check('every launch image file exists',tags.every(h=>fs.existsSync(path.join(ROOT,h))),tags.filter(h=>!fs.existsSync(path.join(ROOT,h))));
check('no script errors while waiting',errs.length===0,errs);
await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);})();

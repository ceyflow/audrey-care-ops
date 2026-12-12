// PC sign-in: what is typed must be readable (owner, 2026-12-12: "cant see what is typing" - white text on a white field).
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/json'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f));});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
const measure=()=>{const parse=c=>{const m=c.match(/[\d.]+/g).map(Number);if(m.length<4)m.push(1);return m};const lum=a=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(a[0])+.7152*f(a[1])+.0722*f(a[2])};
 const bgOf=e=>{const L=[];for(let n=e;n;n=n.parentElement){const a=parse(getComputedStyle(n).backgroundColor);if(a[3]>0)L.push(a);if(a[3]>=1)break}let c=[255,255,255];for(let i=L.length-1;i>=0;i--){const a=L[i];c=[0,1,2].map(k=>a[k]*a[3]+c[k]*(1-a[3]))}return c};
 return ['#login-name','#login-password'].map(s=>{const e=document.querySelector(s);const f=parse(getComputedStyle(e).color),b=bgOf(e);const l1=lum(f),l2=lum(b);return +((Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)).toFixed(2)})};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
 for(const [name,vp,touch] of [['PC 1366',{width:1366,height:800},false],['PC 1920',{width:1920,height:1000},false],['PC 1100 (phone sign-in layout under 881 px)',{width:800,height:900},false],['phone 390',{width:390,height:844},true]]){
  const ctx=await b.newContext({viewport:vp,hasTouch:touch,isMobile:touch});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.route('**/*.supabase.co/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
  await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#login-name');await pg.waitForTimeout(700);
  await pg.fill('#login-name','Vihanga');await pg.fill('#login-password','secret12');
  const r=await pg.evaluate(measure);
  check(name+': typed name and password have readable contrast (>= 4.5)',r.every(x=>x>=4.5),r);
  check(name+': no script errors',errs.length===0,errs);
  await ctx.close();}
 await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);})();

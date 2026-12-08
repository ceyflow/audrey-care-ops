const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'}[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f));});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const vp of [{n:'desk',w:1280,h:900},{n:'phone',w:390,h:844}]){
 const ctx=await b.newContext({viewport:{width:vp.w,height:vp.h},serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','gmp'],permissions:{}}];state.session={name:'V',role:'Admin',staffName:'V'};state.loaded=true;state._navReplace=true;
  state.gmpChecklistEntries=[];state.page='gmp';state.filters.docsTab='gmp';state.filters.gmpSection='cleaning';state.filters.gmpChecklistView=null;state.filters.gmpChecklistPeriod='2026-12';state.filters.gmpChecklistDay=7;render();});
 await pg.waitForSelector('.gd-days');await pg.waitForTimeout(1500);
 const r=await pg.evaluate(()=>{const g=document.querySelector('.gd-days');const kids=[...g.children];const wd=kids.slice(0,7).map(k=>k.innerText);const d1=g.querySelector('[data-gd-day="1"]').getBoundingClientRect();const mon=kids[0].getBoundingClientRect(),tue=kids[1].getBoundingClientRect();const d8=g.querySelector('[data-gd-day="8"]').getBoundingClientRect();const d31=g.querySelector('[data-gd-day="31"]').getBoundingClientRect();return {wd,blanks:g.querySelectorAll('.gd-blank').length,d1x:d1.left,tuex:tue.left,d1y:d1.top,d8x:d8.left,d8y:d8.top,d31col:Math.round((d31.left-mon.left)/(tue.left-mon.left)),w:d1.width,sw:document.documentElement.scrollWidth,iw:innerWidth}});
 check(vp.n+': Mon-first header',r.wd.join()==='Mon,Tue,Wed,Thu,Fri,Sat,Sun',r.wd);
 check(vp.n+': 1 Dec 2026 is a Tuesday = 1 blank before it, under Tue',r.blanks===1&&Math.abs(r.d1x-r.tuex)<1,r);
 check(vp.n+': 8 Dec is the next Tuesday one row down',Math.abs(r.d8x-r.d1x)<1&&r.d8y>r.d1y,r);
 check(vp.n+': 31 Dec is a Thursday (col 3)',r.d31col===3,r.d31col);
 check(vp.n+': no sideways scroll',r.sw<=r.iw+1,[r.sw,r.iw]);
 await pg.click('[data-gd-day="12"]');await pg.waitForTimeout(100);
 check(vp.n+': clicking a day still selects it',await pg.evaluate(()=>document.querySelector('.gd-day.sel').dataset.gdDay)==='12');
 await pg.click('[data-gd-nav="next"]');await pg.waitForTimeout(400);check(vp.n+': strip next arrow goes to January 2027 (Fri start = 4 blanks)',await pg.evaluate(()=>/JANUARY 2027/.test(document.querySelector('.gd-strip-h').innerText)&&document.querySelectorAll('.gd-blank').length===4));await pg.click('[data-gd-nav="prev"]');await pg.waitForTimeout(400);check(vp.n+': prev arrow returns to December',await pg.evaluate(()=>/DECEMBER 2026/.test(document.querySelector('.gd-strip-h').innerText)));
 await pg.locator('.gd-strip').screenshot({path:`${process.env.S}/cal_${vp.n}.png`});
 check(vp.n+': no errors',errs.length===0,errs);await ctx.close();}
console.log(`${pass} passed, ${fail} failed`);await b.close();server.close();})();

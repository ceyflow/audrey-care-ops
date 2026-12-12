const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
fs.mkdirSync('ddout',{recursive:true});
for(const vp of [{n:'desk',w:1280,h:900},{n:'phone',w:390,h:844}]){
 console.log('\n=== '+vp.n);
 const ctx=await b.newContext({viewport:{width:vp.w,height:vp.h},deviceScaleFactor:2});const pg=await ctx.newPage();const errs=[];
 pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|favicon/i.test(m.text()))errs.push(m.text())});
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.addInitScript(()=>{try{localStorage.setItem('audrey_pc_ui','0');localStorage.setItem('audrey_ios_ui','0')}catch(e){}});await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}}];
  state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;state.orders=[];state.page='dashboard';render();});
 await pg.waitForSelector('.dash-date');
 for(const [tod,hour] of [['sunrise',7],['sun',13],['sunset',18],['night',22]]){
  await pg.evaluate(h=>{const R=Date;const fake=new R(2026,11,2,h,24,0);window.__RealDate=window.__RealDate||R;
   const F=class extends R{constructor(...a){a.length?super(...a):super(fake.getTime())}static now(){return fake.getTime()}};window.Date=F;render();},hour);
  await pg.waitForTimeout(2600);
  const r=await pg.evaluate(()=>{const c=document.querySelector('.dash-date');const g=s=>{const e=c.querySelector(s);return e?e.getBoundingClientRect():null};const cr=c.getBoundingClientRect();
   const inside=s=>{const e=g(s);return e&&e.left>=cr.left-1&&e.right<=cr.right+1&&e.top>=cr.top-1&&e.bottom<=cr.bottom+1};
   return{tod:c.dataset.tod,h:Math.round(cr.height),w:Math.round(cr.width),greetIn:inside('.dd-greet'),numIn:inside('.dd-num'),metaIn:inside('.dd-meta'),footIn:inside('.dd-foot'),overlapNumMeta:(()=>{const a=g('.dd-num'),m=g('.dd-meta');return a.right>m.left+1})(),stars:getComputedStyle(c.querySelector('.dd-stars')).display,text:c.innerText.replace(/\n+/g,' | '),hs:document.documentElement.scrollWidth>innerWidth+1}});
  check(`${vp.n} ${tod}: sky + fits inside the card, nothing overlaps`,r.tod===tod&&r.greetIn&&r.numIn&&r.metaIn&&r.footIn&&!r.overlapNumMeta&&!r.hs,r);
  check(`${vp.n} ${tod}: stars only at night`,(r.stars==='block')===(tod==='night'));
  await pg.locator('.dash-date').screenshot({path:`ddout/${vp.n}-${tod}.png`});
 }
 // redraw does not replay entrance
 const before=await pg.evaluate(()=>document.querySelector('.dash-date').classList.contains('dd-play'));
 await pg.waitForTimeout(2600);await pg.evaluate(()=>render());
 check(`${vp.n}: a plain redraw does not replay the entrance`,!(await pg.evaluate(()=>document.querySelector('.dash-date').classList.contains('dd-play'))));
 // week strip still works
 await pg.click('[data-dash-week="1"]');await pg.waitForTimeout(200);
 check(`${vp.n}: week strip still navigates`,await pg.evaluate(()=>!!document.querySelector('.dash-day.sel')));
 check(`${vp.n}: no page errors`,errs.length===0,errs);
 await ctx.close();
}
await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);})();

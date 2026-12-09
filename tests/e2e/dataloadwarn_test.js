// The red "Couldn't load your data" bar: a rounded card on a phone (not an oval), never on the sign-in page (owner, 2026-12-09, phone screenshot).
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}const t={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.css':'text/css','.webmanifest':'application/json'}[path.extname(f)]||'application/octet-stream';r.writeHead(200,{'content-type':t});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
 for(const vp of [{width:390,height:844},{width:1280,height:800}]){
  const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
  await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(700);
  const W=vp.width;
  await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};state.session=null;hideDataLoadWarning();showDataLoadWarning();});
  check(`${W}: signed out -> the bar is NOT shown`, !(await pg.$('#data-load-warning')));
  await pg.evaluate(()=>{state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard'],permissions:{}}];state.session={name:'T',role:'Admin',staffName:'T'};state.loaded=true;showDataLoadWarning();});
  const m=await pg.evaluate(()=>{const e=document.getElementById('data-load-warning');if(!e)return null;const r=e.getBoundingClientRect(),cs=getComputedStyle(e),t=e.querySelector('span').getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height),rad:parseFloat(cs.borderTopLeftRadius),vw:innerWidth,btn:!!document.getElementById('data-load-retry'),textW:Math.round(t.width),left:Math.round(r.left),right:Math.round(r.right)};});
  check(`${W}: signed in -> the bar shows`, !!m, m);
  check(`${W}: it is a rounded card, not a pill (radius <= 20)`, m && m.rad<=20, m&&m.rad);
  check(`${W}: it fits the screen and the text is not squeezed into a tall blob`, m && m.left>=0 && m.right<=m.vw && m.h<=110 && m.textW>=140, m);
  // sign out -> the next draw removes it
  await pg.evaluate(()=>{state.session=null;render();});
  await pg.waitForTimeout(200);
  check(`${W}: after signing out the bar is gone from the sign-in page`, !(await pg.$('#data-load-warning')));
  check(`${W}: no page errors`, errs.length===0, errs);
  await ctx.close();
 }
 console.log('\n'+pass+' passed, '+fail+' failed'); await b.close(); server.close(); process.exit(fail?1:0);
})();

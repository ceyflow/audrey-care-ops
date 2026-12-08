const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.webmanifest':'application/json'};
const server = http.createServer((req,res)=>{ let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/index.html'; const f=path.join(ROOT,p); if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();} res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','service-worker-allowed':'/'}); fs.createReadStream(f).pipe(res); });
let pass=0,fail=0; const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''));};
(async()=>{
  await new Promise(r=>server.listen(0,r)); const port=server.address().port;
  const browser=await chromium.launch(); const ctx=await browser.newContext(); await ctx.grantPermissions(['notifications'],{origin:'http://localhost:'+port}); const page=await ctx.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push(e.message));
  await page.route('**/*.supabase.co/**', r=>{ if(r.request().method()==='OPTIONS') return r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}); return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}); });
  await page.goto(`http://localhost:${port}/index.html`); await page.waitForSelector('#app *'); await page.waitForTimeout(800);
  const marker = ()=>page.evaluate(async()=>{ const c=await caches.open('audrey-auth'); return !!(await c.match(location.origin+'/__signed_out__')); });
  // sign-in clears, sign-out sets
  await page.evaluate(async()=>{ window.handleExpiredSignIn=async()=>{}; window.pingServerLastSeen=async()=>{}; state.session={name:'Admin',role:'Admin',staffName:'Admin'}; state.auth={...state.auth,migratedToSupabaseAuth:false}; await pushSetSignedOutMarker(true); saveSession(); });
  await page.waitForTimeout(300); check('sign-in clears the signed-out marker', (await marker())===false);
  await page.evaluate(async()=>{ await logOut(); }); await page.waitForTimeout(300);
  check('log out sets the marker', (await marker())===true);
  // the real service worker
  const sw = await page.evaluate(async()=>{ const reg=await navigator.serviceWorker.ready; return {scope:reg.scope, active:!!reg.active}; });
  check('service worker active', sw.active, sw);
  const cdp = await ctx.newCDPSession(page);
  const regs=[]; await cdp.send('ServiceWorker.enable'); cdp.on('ServiceWorker.workerRegistrationUpdated', e=>regs.push(...e.registrations));
  await page.waitForTimeout(500);
  const regId = regs.length ? regs[regs.length-1].registrationId : null;
  const notes = ()=>page.evaluate(async()=>{ const reg=await navigator.serviceWorker.ready; return (await reg.getNotifications()).map(n=>n.title+'|'+n.body+'|'+n.tag); });
  if(!regId){ console.log('NOTE: no registrationId from CDP, push delivery part skipped'); }
  else{
    await cdp.send('ServiceWorker.deliverPushMessage',{origin:`http://localhost:${port}`,registrationId:regId,data:JSON.stringify({title:'Nuwan',body:'hello',tag:'t1',thread:null})}); await page.waitForTimeout(1500);
    const n1=await notes(); check('signed OUT: a push shows nothing on the device', n1.filter(x=>x.startsWith('Nuwan')).length===0 && n1.filter(x=>x.endsWith('signed-out')).length===0, n1);
    await page.evaluate(()=>pushSetSignedOutMarker(false)); await page.waitForTimeout(200);
    await cdp.send('ServiceWorker.deliverPushMessage',{origin:`http://localhost:${port}`,registrationId:regId,data:JSON.stringify({title:'Nuwan',body:'hello',tag:'t2',thread:null})}); await page.waitForTimeout(1500);
    const n2=await notes(); check('signed IN: the same push still shows the notification', n2.some(x=>x.startsWith('Nuwan|hello')), n2);
  }
  check('no page errors', errs.length===0, errs);
  await browser.close(); server.close(); console.log(`\n${pass} passed, ${fail} failed`);
})();

// PC sign-in plays the animated factory story (owner, 2026-12-10: "Deploy"); a phone never draws it; the Login page setting can switch it off.
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}const t={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.css':'text/css','.webmanifest':'application/json'}[path.extname(f)]||'application/octet-stream';r.writeHead(200,{'content-type':t});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
 for(const vp of [{width:1280,height:800},{width:1920,height:1080},{width:1366,height:640},{width:393,height:852}]){
  const ctx=await b.newContext({viewport:{width:vp.width,height:vp.height},hasTouch:vp.width<500,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
  await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('.login-screen',{timeout:8000});await pg.waitForTimeout(900);
  const W=vp.width,H=vp.height,phone=W<=880;
  const m=await pg.evaluate(()=>{const a=document.querySelector('#login-anim'),s=a&&a.querySelector('svg'),il=document.querySelector('.login-illustration').getBoundingClientRect(),ar=a?a.getBoundingClientRect():null;const cs=a?getComputedStyle(a):null;return {has:!!a,svg:!!s,shapes:s?s.querySelectorAll('*').length:0,disp:cs&&cs.display,aw:ar&&Math.round(ar.width),ah:ar&&Math.round(ar.height),ilW:Math.round(il.width),ilH:Math.round(il.height),ilBg:getComputedStyle(document.querySelector('.login-illustration')).backgroundImage,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}});
  if(phone){ check(`${W}: phone does not show the animation`, m.disp==='none'||!m.has, m); }
  else{
   check(`${W}x${H}: the scene is drawn (svg with many shapes)`, m.svg && m.shapes>300, m.shapes);
   check(`${W}x${H}: it is shown in the space left of the form panel, inside the pane`, m.disp==='block' && Math.abs(m.aw-(m.ilW-440))<3 && m.ah<=m.ilH, m);
   check(`${W}x${H}: no photo behind it, no sideways scroll`, !/url\(/.test(m.ilBg) && m.sw<=m.cw, [m.ilBg.slice(0,40),m.sw,m.cw]);
   const f1=await pg.evaluate(()=>document.querySelector('#login-anim').innerHTML.length+':'+document.querySelector('#login-anim').innerHTML.slice(2000,2400));
   await pg.waitForTimeout(700);
   const f2=await pg.evaluate(()=>document.querySelector('#login-anim').innerHTML.length+':'+document.querySelector('#login-anim').innerHTML.slice(2000,2400));
   const moved=await pg.evaluate(()=>new Promise(res=>{const el=document.querySelector('#login-anim');const a=el.innerHTML;setTimeout(()=>res(el.innerHTML!==a),400)}));
   check(`${W}x${H}: it moves (frames differ)`, moved);
   const lg=await pg.evaluate(()=>{const im=document.querySelector('#login-anim image');return im?im.getAttribute('href'):null});
   check(`${W}x${H}: the real Audrey logo file is drawn in the scene`, /assets\/brand\/audrey-logo\.png$/.test(lg||''), lg);
   const dk=await pg.evaluate(()=>({logo:getComputedStyle(document.querySelector('.login-illustration-logo')).filter,h:getComputedStyle(document.querySelector('.login-hero-greeting')).color}));
   check(`${W}x${H}: logo black and greeting dark on the pale pane`, /brightness\(0\)/.test(dk.logo) && /rgb\(27, 42, 85\)/.test(dk.h), dk);
   // survives a redraw of the page: same clock, new host, still moving
   const keep=await pg.evaluate(async()=>{const before=document.querySelector('#login-anim');render();await new Promise(r=>setTimeout(r,120));const after=document.querySelector('#login-anim');const s=after&&after.querySelector('svg');return {newNode:before!==after,svg:!!s}});
   check(`${W}x${H}: a page redraw re-mounts it at once`, keep.svg, keep);
   // typing in the form still works
   await pg.fill('#login-name','Test');check(`${W}x${H}: the form still takes typing`, (await pg.inputValue('#login-name'))==='Test');
   await pg.screenshot({path:`/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/loginanim_${W}.png`});
  }
  // switch off: the photo / gradient comes back
  if(!phone){
   await pg.evaluate(()=>{state.loginCustomization={...(state.loginCustomization||{}),heroAnimation:false};render();});await pg.waitForTimeout(150);
   const off=await pg.evaluate(()=>({host:!!document.querySelector('#login-anim'),cls:document.querySelector('.login-illustration').className}));
   check(`${W}x${H}: with the setting off there is no animation host`, !off.host && !/has-anim/.test(off.cls), off);
  }
  check(`${W}: no page errors`, errs.length===0, errs);
  await ctx.close();
 }

 // tab switch / slow frames must never freeze the animation for good (owner, 2026-12-10)
 {const ctx=await b.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'});const pg=await ctx.newPage();
  await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
  await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('.login-screen',{timeout:8000});await pg.waitForTimeout(1500);
  // simulate a PC that suddenly takes 300 ms and then 120 ms per frame for a while, then recovers
  await pg.evaluate(()=>{window.__d0=LoginScene.draw;let k=0;LoginScene.draw=function(t,o){const s=performance.now(),ms=k<4?300:(k<40?120:0);k++;while(performance.now()-s<ms){}return window.__d0.call(this,t,o)}});
  await pg.waitForTimeout(7000);
  await pg.evaluate(()=>{LoginScene.draw=window.__d0});await pg.waitForTimeout(3500);
  const st=await pg.evaluate(()=>LoginAnim._state());
  check('slow frames: still running and the rate recovers to 30 fps', st.running && st.fps===30, st);
  const moves=await pg.evaluate(()=>new Promise(res=>{const el=document.querySelector('#login-anim');const a=el.innerHTML;setTimeout(()=>res(el.innerHTML!==a),500)}));
  check('slow frames: the picture still moves afterwards', moves);
  // tab hidden then shown again: the loop is alive
  await pg.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'))});await pg.waitForTimeout(800);
  const moves2=await pg.evaluate(()=>new Promise(res=>{const el=document.querySelector('#login-anim');const a=el.innerHTML;setTimeout(()=>res(el.innerHTML!==a),500)}));
  check('tab hidden and shown again: it moves', moves2);
  await ctx.close();}
 // reduced motion = one still picture
 {const ctx=await b.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce',serviceWorkers:'block'});const pg=await ctx.newPage();
  await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
  await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('.login-screen',{timeout:8000});await pg.waitForTimeout(600);
  const a=await pg.evaluate(()=>document.querySelector('#login-anim').innerHTML);await pg.waitForTimeout(700);
  const c=await pg.evaluate(()=>document.querySelector('#login-anim').innerHTML);
  check('reduced motion: a picture is drawn and it does not move', a.length>1000 && a===c, [a.length,a===c]);await ctx.close();}
 console.log('\n'+pass+' passed, '+fail+' failed'); await b.close(); server.close(); process.exit(fail?1:0);
})();
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x).slice(0,240):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const rm of ['no-preference','reduce']){
 console.log('\n=== motion: '+rm);
 const ctx=await b.newContext({viewport:{width:1440,height:900},reducedMotion:rm});const pg=await ctx.newPage();const errs=[];
 pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(500);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;state.orders=[];
  state.personalNotes=[{id:'N1',ownerName:'Vihanga',text:'Return orders check',color:'#2F6FE4',remindAt:new Date(Date.now()+36e5).toISOString(),fired:false,sharedWith:[]}];state.page='dashboard';render();});
 await pg.waitForTimeout(300);
 await pg.evaluate(()=>{window.__an=[];['animationstart','animationend'].forEach(t=>document.addEventListener(t,e=>window.__an.push(t[9]+':'+e.animationName),true));});
 // press the real bell with a real mouse click
 const fab=await pg.locator('#btn-notes-fab-toggle').boundingBox();
 await pg.mouse.click(fab.x+fab.width/2,fab.y+fab.height/2);await pg.waitForSelector('#nq-open-ws');await pg.evaluate(()=>document.getElementById('nq-open-ws').click());await pg.waitForSelector('#notes-ws');
 await pg.waitForTimeout(60);
 const early=await pg.evaluate(()=>{const w=document.querySelector('.nw-win'),r=w.getBoundingClientRect();return {w:Math.round(r.width),cls:w.className,origin:w.style.transformOrigin,fab:(()=>{const f=document.getElementById('btn-notes-fab-toggle').getBoundingClientRect();return [Math.round(f.left+f.width/2),Math.round(f.top+f.height/2)]})(),box:[Math.round(r.left),Math.round(r.top)]}});
 if(rm==='no-preference'){
  check('open: the window starts SMALL near the bell (zoom from the bell)',early.w<700&&/nw-in/.test(early.cls),early);
  await pg.waitForTimeout(1900);   // the helper classes are removed at about 1.5 s: 1.4 s was a coin flip
  const end=await pg.evaluate(()=>{const w=document.querySelector('.nw-win'),r=w.getBoundingClientRect();return {w:Math.round(r.width),cls:w.className,cc:document.querySelectorAll('.nw-cc').length,an:window.__an.join(',')}});
  check('open: it ends at full size, helper classes are cleaned up, animations ran',end.w>1100&&!/nw-in/.test(end.cls)&&end.cc===0&&/s:nw-zoom-in/.test(end.an)&&/e:nw-zoom-in/.test(end.an),end);
  // redraw must not replay
  await pg.evaluate(()=>{window.__an=[];render();});await pg.waitForTimeout(200);
  check('a redraw does NOT replay the opening',await pg.evaluate(()=>!window.__an.some(a=>/nw-zoom-in|nw-rise/.test(a))));
  // close with X: animates, then removes
  await pg.evaluate(()=>{window.__an=[]});
  await pg.evaluate(()=>document.getElementById('nw-close').click());await pg.waitForTimeout(120);
  const mid=await pg.evaluate(()=>({still:!!document.getElementById('notes-ws'),cls:document.querySelector('.nw-win')&&document.querySelector('.nw-win').className,open:state._nw.open,closing:state._nw.closing}));
  check('close: the window is still on screen while it shrinks back (class nw-out)',mid.still&&/nw-out/.test(mid.cls)&&mid.closing,mid);
  await pg.waitForTimeout(450);
  check('close: removed after the animation, state reset',await pg.evaluate(()=>!document.getElementById('notes-ws')&&state._nw.open===false&&state._nw.closing===false&&state._nw.draft===null));
  // reopen works and a second quick click while closing is ignored
  await pg.mouse.click(fab.x+fab.width/2,fab.y+fab.height/2);await pg.waitForSelector('#nq-open-ws');await pg.evaluate(()=>document.getElementById('nq-open-ws').click());await pg.waitForSelector('#notes-ws');await pg.waitForTimeout(1300);
  await pg.evaluate(()=>{const b=document.getElementById('btn-notes-fab-toggle');b.click();b.click();});await pg.waitForTimeout(600);
  check('bell pressed twice quickly while it is open closes it once, cleanly',await pg.evaluate(()=>!document.getElementById('notes-ws')&&state._nw.open===false));
  await pg.mouse.click(fab.x+fab.width/2,fab.y+fab.height/2);await pg.waitForSelector('#nq-open-ws');await pg.evaluate(()=>document.getElementById('nq-open-ws').click());await pg.waitForSelector('#notes-ws');await pg.waitForTimeout(1300);
  await pg.screenshot({path:'nwout/anim-open.png'});
 } else {
  check('reduced motion: the window opens at once at full size, no animation classes',early.w>1100&&!/nw-in/.test(early.cls),early);
  await pg.evaluate(()=>document.getElementById('nw-close').click());await pg.waitForTimeout(80);
  check('reduced motion: it closes at once',await pg.evaluate(()=>!document.getElementById('notes-ws')));
 }
 check('no page errors',errs.length===0,errs);
 await ctx.close();
}
await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);})();

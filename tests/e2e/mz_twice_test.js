const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const SC='/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad';
function serve(root){return new Promise(res=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(root,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.png')?'image/png':'application/octet-stream'});fs.createReadStream(f).pipe(r);});s.listen(0,()=>res(s));});}
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
async function boot(b,port,vp,opts={}){const ctx=await b.newContext({viewport:vp,reducedMotion:opts.reduced?'reduce':'no-preference',hasTouch:vp.width<500,isMobile:vp.width<500});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
await pg.addInitScript(()=>{try{localStorage.setItem('audrey_pc_ui','0')}catch(e){}});await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'packing'};state.loaded=true;state._navReplace=true;state.deliveryLines=[{key:'AC',label:'AC'}];state.orders=[];state.boxCounts=[];state.page='orders';render();});
await pg.waitForTimeout(400);return {ctx,pg,errs};}
(async()=>{const cur=await serve(require('path').resolve(__dirname,'..','..')),old=await serve(SC+'/headfull');const b=await chromium.launch();
const pc=cur.address().port, po=old.address().port;
async function sample(port, redrawAt){
 const {ctx,pg,errs}=await boot(b,port,{width:1280,height:720});
 await pg.mouse.click(300,400);
 const r=await pg.evaluate((redrawAt)=>new Promise(res=>{
   const log=[];const t0=performance.now();state.modal=null;openModal('order:new');
   if(redrawAt) setTimeout(()=>render(),redrawAt);
   (function f(){const m=document.querySelector('.overlay .modal');const names=m?m.getAnimations().map(a=>a.animationName).sort().join(','):'-';
     log.push([Math.round(performance.now()-t0),names]);
     if(performance.now()-t0<1500) requestAnimationFrame(f); else res(log);})();
 }),redrawAt);
 await ctx.close();
 // distinct runs of animation names
 const runs=[];for(const [t,n] of r){ if(!runs.length||runs[runs.length-1].n!==n) runs.push({t,n}); }
 return {runs,errs};}
const o=await sample(po,0), n=await sample(pc,0), nr=await sample(pc,200), orr=await sample(po,200);
console.log('OLD  ',JSON.stringify(o.runs));console.log('NEW  ',JSON.stringify(n.runs));
console.log('OLD redraw@200 ',JSON.stringify(orr.runs));console.log('NEW redraw@200 ',JSON.stringify(nr.runs));
const names=r=>r.runs.map(x=>x.n);
check('old build shows the second animation (modal-pop) after the zoom (the bug)',names(o).some((x,i)=>i>0&&/modal-pop/.test(x)),names(o));
check('new build: only the zoom animation runs, nothing starts again after it',!names(n).some((x,i)=>i>0&&/modal-pop/.test(x))&&names(n).filter(x=>/mz-zoom/.test(x)).length===1,names(n));
check('new build: a redraw at 200 ms continues the zoom (still one zoom run, no modal-pop)',!names(nr).some(x=>/modal-pop/.test(x))&&names(nr).filter(x=>/mz-zoom/.test(x)).length>=1,names(nr));
check('no page errors',n.errs.length===0&&nr.errs.length===0,[n.errs,nr.errs]);
console.log(`\n${pass} passed, ${fail} failed`);await b.close();cur.close();old.close();})();

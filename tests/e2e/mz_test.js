const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const SC='/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad';
function serve(root){return new Promise(res=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(root,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.png')?'image/png':'application/octet-stream'});fs.createReadStream(f).pipe(r);});s.listen(0,()=>res(s));});}
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
async function boot(b,port,vp,opts={}){const ctx=await b.newContext({viewport:vp,reducedMotion:opts.reduced?'reduce':'no-preference',hasTouch:vp.width<500,isMobile:vp.width<500});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
await pg.addInitScript(()=>{try{localStorage.setItem('audrey_pc_ui','0')}catch(e){}});await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'packing'};state.loaded=true;state._navReplace=true;state.deliveryLines=[{key:'AC',label:'AC'}];state.orders=[];state.boxCounts=[];state.page='orders';render();});
await pg.waitForTimeout(400);return {ctx,pg,errs};}
(async()=>{const cur=await serve(require('path').resolve(__dirname,'..','..')),old=await serve(SC+'/oldfull');const b=await chromium.launch();
const pc=cur.address().port, po=old.address().port;
// ---- functional (current build)
{const {ctx,pg,errs}=await boot(b,pc,{width:1280,height:720});
 await pg.mouse.move(300,400);await pg.mouse.down();await pg.mouse.up();
 await pg.evaluate(()=>openModal('order:new'));await pg.waitForTimeout(60);
 const a=await pg.evaluate(()=>{const m=document.querySelector('.overlay .modal');return m?{cls:m.className,origin:m.style.transformOrigin,anim:getComputedStyle(m).animationName,ovCls:document.querySelector('.overlay').className}:null});
 check('desktop: window opens with the zoom class and animation',a&&/mz-in/.test(a.cls)&&/mz-zoom/.test(a.anim)&&/mz-in/.test(a.ovCls),a);
 const mm=await pg.evaluate(()=>{const m=document.querySelector('.overlay .modal'),o=document.querySelector('.overlay').getBoundingClientRect();return {ox:parseFloat(m.style.transformOrigin),oy:parseFloat(m.style.transformOrigin.split(' ')[1]),left:o.left+m.offsetLeft,top:o.top+m.offsetTop}});
 check('desktop: the zoom starts at the pressed point (300,400)',Math.abs(mm.ox+mm.left-300)<2&&Math.abs(mm.oy+mm.top-400)<2,mm);
 await pg.waitForTimeout(900);
 check('desktop: classes and inline styles are removed afterwards (nothing left on the window)',await pg.evaluate(()=>{const m=document.querySelector('.overlay .modal');return !/mz-in/.test(m.className)&&!m.style.transformOrigin&&!m.style.getPropertyValue('--mz-s')&&!/mz-in/.test(document.querySelector('.overlay').className)}));
 await pg.evaluate(()=>render());await pg.waitForTimeout(80);
 check('desktop: a redraw while the window is open does NOT replay it',await pg.evaluate(()=>!document.querySelector('.mz-in')));
 await pg.evaluate(()=>closeModal());await pg.waitForTimeout(100);
 // opened with no press (e.g. by code / keyboard): from the centre, smaller start
 await pg.waitForTimeout(2200);await pg.evaluate(()=>openModal('order:new'));await pg.waitForTimeout(60);
 const k=await pg.evaluate(()=>{const m=document.querySelector('.overlay .modal');return {origin:m.style.transformOrigin,s:m.style.getPropertyValue('--mz-s')}});
 check('desktop: with no recent press it grows gently from the centre',k.origin==='50% 50%'&&k.s==='.9',k);
 check('desktop: no page errors',errs.length===0,errs);await ctx.close();}
// reduced motion
{const {ctx,pg}=await boot(b,pc,{width:1280,height:720},{reduced:true});await pg.mouse.click(300,400);await pg.evaluate(()=>openModal('order:new'));await pg.waitForTimeout(60);
 check('reduced motion: no animation class',await pg.evaluate(()=>!document.querySelector('.mz-in')));await ctx.close();}
// phone keeps its bottom sheet
{const {ctx,pg}=await boot(b,pc,{width:390,height:844});await pg.evaluate(()=>openModal('order:new'));await pg.waitForTimeout(60);
 check('phone: unchanged (no zoom class, still the bottom-sheet animation)',await pg.evaluate(()=>{const m=document.querySelector('.overlay .modal');return !!m&&!document.querySelector('.mz-in')&&getComputedStyle(m).animationName==='ios-sheet-up'}));await ctx.close();}
// ---- speed: frame times while a window opens, old vs new (software rendering, the slow case)
async function frames(port){const {ctx,pg}=await boot(b,port,{width:1280,height:720});const out=[];
 for(let i=0;i<6;i++){await pg.mouse.click(300+i*20,400);
  const r=await pg.evaluate(()=>new Promise(res=>{const t=[];let last=performance.now();const end=last+900;state.modal=null;openModal('order:new');(function f(n){t.push(n-last);last=n;if(n<end)requestAnimationFrame(f);else res(t)})(performance.now());}));
  out.push(...r.slice(1));await pg.evaluate(()=>closeModal());await pg.waitForTimeout(2200);}
 await ctx.close();out.sort((a,b)=>a-b);const avg=out.reduce((a,b)=>a+b,0)/out.length;return {n:out.length,avg:+avg.toFixed(1),p95:+out[Math.floor(out.length*.95)].toFixed(1),max:+out[out.length-1].toFixed(1),slow:out.filter(x=>x>33).length};}
const fo=await frames(po), fn=await frames(pc);
console.log('old build frames:',JSON.stringify(fo));console.log('new build frames:',JSON.stringify(fn));
check('speed: new build no slower than ~1.5x the old one on average frame time (software rendering)',fn.avg<=fo.avg*1.5+2,[fo.avg,fn.avg]);
console.log(`\n${pass} passed, ${fail} failed`);await b.close();cur.close();old.close();})();

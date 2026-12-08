const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=process.env.ROOT||require('path').resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x).slice(0,260):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const vp of [{n:'desk',w:1100,h:560},{n:'phone',w:390,h:700}]){
 console.log('\n=== '+vp.n);
 const ctx=await b.newContext({viewport:{width:vp.w,height:vp.h}});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(500);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;state.orders=[];state.page='orders';render();openModal('order:new');});
 await pg.waitForSelector('.modal');await pg.waitForTimeout(600);
 // type in the Product / task box, scroll the modal down
 await pg.evaluate(()=>{const ed=document.querySelector('[data-richtext-input="product"]')||document.querySelector('[data-richtext-input]');ed.focus();ed.innerHTML='ss<br><br>s<br>s<br>s<br>s<br>s<br>s<br>s';const m=document.querySelector('.modal');m.scrollTop=Math.max(0,m.scrollHeight);window.__st=m.scrollTop;});
 await pg.waitForTimeout(100);
 const before=await pg.evaluate(()=>{const m=document.querySelector('.modal'),o=document.querySelector('.overlay');return {modal:m.scrollTop,overlay:o?o.scrollTop:0,max:m.scrollHeight-m.clientHeight,ed:document.querySelector('[data-richtext-input]').innerText.replace(/\n+/g,'|')}});
 // what happens when you come back to the tab: any redraw
 await pg.evaluate(()=>{render();});await pg.waitForTimeout(150);
 const after=await pg.evaluate(()=>{const m=document.querySelector('.modal'),o=document.querySelector('.overlay');return {modal:m.scrollTop,overlay:o?o.scrollTop:0,ed:document.querySelector('[data-richtext-input]').innerText.replace(/\n+/g,'|'),focused:document.activeElement&&document.activeElement.matches('[data-richtext-input]')}});
 check(`${vp.n}: the window is scrolled before the redraw (test is meaningful)`,before.modal>50||before.overlay>50,before);
 check(`${vp.n}: a redraw (tab comeback) keeps the window's scroll position`,Math.abs(after.modal-before.modal)<3&&Math.abs(after.overlay-before.overlay)<3,{before,after});
 check(`${vp.n}: typed text kept`,after.ed===before.ed,after.ed);
 // several redraws + a different modal must still start at the top
 await pg.evaluate(()=>{render();render();});await pg.waitForTimeout(100);
 check(`${vp.n}: still in place after more redraws`,await pg.evaluate(b=>Math.abs((document.querySelector('.modal').scrollTop)-b)<3,before.modal));
 await pg.evaluate(()=>{closeModal();openModal('order:new');});await pg.waitForTimeout(200);
 check(`${vp.n}: a freshly opened window starts at the top`,await pg.evaluate(()=>document.querySelector('.modal').scrollTop===0&&(document.querySelector('.overlay')||{scrollTop:0}).scrollTop===0));
 check(`${vp.n}: no page errors`,errs.length===0,errs);
 await ctx.close();
}
await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);})();

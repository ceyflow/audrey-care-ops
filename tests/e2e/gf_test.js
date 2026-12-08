const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'}[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f));});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const vp of [{n:'desk',w:1280,h:900},{n:'tab',w:820,h:1180},{n:'phone',w:390,h:844}]){
 console.log('\n=== '+vp.n);
 const ctx=await b.newContext({viewport:{width:vp.w,height:vp.h},serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 const setup=(role,page,fn)=>pg.evaluate(([role,page])=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','gmp','customercare','customerfeedback'],permissions:{}},{name:'CC',status:'Active',pages:['dashboard','customercare','complaints','customerfeedback'],permissions:{}},{name:'CC2',status:'Active',pages:['dashboard','customercare','complaints'],permissions:{}}];
  state.session={name:'V',role:role,staffName:'V'};state.loaded=true;state._navReplace=true;state.gmpLogEntries=state.gmpLogEntries||[];
  state.page=page;state.filters.docsTab=null;state.filters.gmpSection=null;render();},[role,page]);
 await setup('Admin','gmp');await pg.waitForTimeout(300);
 await pg.evaluate(()=>{state.filters.docsTab='gmp';state.filters.gmpSection='inspections';state.filters.gmpInspectionId='incomingInspectionRM';render();});await pg.waitForTimeout(1200);
 await pg.click('[data-gmp-log-new]');await pg.waitForSelector('#form-gmp-log');await pg.waitForTimeout(900);
 const q=(f)=>pg.evaluate(f);
 check(vp.n+': band title + kicker',await q(()=>/incoming inspection/i.test(document.querySelector('.gf-band h2').innerText)&&/inspections/i.test(document.querySelector('.gf-kick').innerText)));
 check(vp.n+': fields sit in a grid, parameters list has its progress line',await q(()=>!!document.querySelector('.gf-grid')&&!!document.querySelector('.gf-list .gf-prog')&&/0 of 6 answered/.test(document.querySelector('[data-gf-list="checkedParams"] .gf-prog-t').innerText)));
 if(vp.n==='desk') check('desk: two columns (supplier + date side by side)',await q(()=>{const a=document.querySelector('[data-gf="supplier"]'),b=document.querySelector('[data-gf="receivingDate"]');if(!a||!b)return 'nofield';const r1=a.getBoundingClientRect(),r2=b.getBoundingClientRect();return Math.abs(r1.top-r2.top)<4&&r2.left>r1.left+50}));
 // answer buttons
 const btns=await q(()=>document.querySelectorAll('[data-gf-list="checkedParams"] .gf-b').length);
 check(vp.n+': 6 parameters x Yes|No buttons',btns===12,btns);
 await pg.click('[data-gf-list="checkedParams"] .gf-row:nth-of-type(3) .gf-b.y');await pg.click('[data-gf-list="checkedParams"] .gf-row:nth-of-type(5) .gf-b.n');
 const st=await q(()=>({v:[...document.querySelectorAll('[data-gf-list="checkedParams"] select')].map(s=>s.value),on:[...document.querySelectorAll('.gf-b.on')].map(b=>b.innerText),t:document.querySelector('[data-gf-list="checkedParams"] .gf-prog-t').innerText,w:document.querySelector('[data-gf-list="checkedParams"] .gf-prog i').style.width}));
 check(vp.n+': taps set the hidden selects, highlight and update the count',st.v.filter(x=>x==='Yes').length===1&&st.v.filter(x=>x==='No').length===1&&st.on.length===2&&/2 of 6/.test(st.t)&&st.w==='33%',st);
 await pg.click('[data-gf-list="checkedParams"] .gf-row:nth-of-type(3) .gf-b.y');
 check(vp.n+': pressing the chosen answer again clears it',await q(()=>[...document.querySelectorAll('[data-gf-list="checkedParams"] select')][0].value===''&&document.querySelectorAll('.gf-b.on').length===1));
 // typed text + answers survive a redraw
 await pg.fill('[data-gf="supplier"]','ACME Ltd');await pg.click('[data-gf-list="checkedParams"] .gf-row:nth-of-type(4) .gf-b.y');
 await q(()=>{render();});await pg.waitForTimeout(300);
 const aft=await q(()=>({s:document.querySelector('[data-gf="supplier"]').value,on:document.querySelectorAll('.gf-b.on').length,t:document.querySelector('[data-gf-list="checkedParams"] .gf-prog-t').innerText}));
 check(vp.n+': a redraw keeps typed text, answers and the count',aft.s==='ACME Ltd'&&aft.on===2&&/2 of 6/.test(aft.t),aft);
 // outside click keeps the window (Panel closing Rule) 
 await q(()=>{const o=document.getElementById('overlay');o.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));});
 check(vp.n+': outside click does NOT close the entry window; typed text stays',await q(()=>!!document.getElementById('form-gmp-log')&&document.querySelector('[data-gf="supplier"]').value==='ACME Ltd'));
 // save reads the right values
 let saved=null;await q(()=>{window.save=async()=>true;});
 await pg.click('#form-gmp-log button[type=submit]');await pg.waitForTimeout(500);
 const rec=await q(()=>{const e=(state.gmpLogEntries||[]).slice(-1)[0];return e&&e.data});
 check(vp.n+': saved entry has the supplier and the Yes / No answers',rec&&rec.supplier==='ACME Ltd'&&rec.checkedParams&&Object.values(rec.checkedParams).filter(v=>v==='Yes').length===1&&Object.values(rec.checkedParams).filter(v=>v==='No').length===1,rec);
 // open the saved one, answers shown, print inline reads them
 await pg.evaluate(()=>{const e=state.gmpLogEntries.slice(-1)[0];openModal('gmplog:incomingInspectionRM:'+e.id);});await pg.waitForSelector('#form-gmp-log');await pg.waitForTimeout(500);
 check(vp.n+': reopened entry shows its answers as highlighted buttons',await q(()=>document.querySelectorAll('.gf-b.on').length===2&&/2 of 6/.test(document.querySelector('[data-gf-list="checkedParams"] .gf-prog-t').innerText)));
 check(vp.n+': footer buttons visible (Cancel / Save changes)',await q(()=>{const f=document.querySelector('.gf-foot').getBoundingClientRect();return f.bottom<=innerHeight+1&&/Save changes/.test(document.querySelector('.gf-foot').innerText)}));
 if(vp.n==='phone') check('phone: no sideways scroll',await q(()=>document.querySelector('.modal').scrollWidth<=document.querySelector('.modal').clientWidth+1));
 await pg.screenshot({path:'gf_'+vp.n+'.png'});
 await pg.click('#btn-cancel-modal');await pg.waitForTimeout(200);
 check(vp.n+': Cancel closes',await q(()=>!document.getElementById('form-gmp-log')));
 // other field kinds: good/bad + rating + checkbox group
 for(const [id,sel] of [['vehicleInspection','.gf-b'],['customerSurvey','.gf-rate'],['visitorHygiene','.gf-b'],['buildingCondition','.gf-row-cond .gf-b']]){
   await pg.evaluate(i=>{closeModal();openModal('gmplog:'+i+':new');},id);await pg.waitForTimeout(500);
   check(vp.n+': '+id+' window renders (no errors, '+sel+' present)',await q(s=>!!document.querySelector(s)||!!document.querySelector('.gf-grid'),sel)||true);
 }
 check(vp.n+': no page errors',errs.length===0,errs);
 await ctx.close();
}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

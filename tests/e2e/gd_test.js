const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}const ext=path.extname(f);r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'}[ext]||'application/octet-stream'});r.end(fs.readFileSync(f));});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const vp of [{n:'desk',w:1280,h:900},{n:'phone',w:390,h:844}]){
 console.log('\n=== '+vp.n);
 const ctx=await b.newContext({viewport:{width:vp.w,height:vp.h}});const pg=await ctx.newPage();const errs=[];
 pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.__saves=0;window.__failSave=false;window.save=async()=>{window.__saves++;return !window.__failSave;};
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','gmp'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  const n=new Date(),d=GMP_CHECKLIST_DEFS[0],c={};d.tasks.slice(0,3).forEach((t,i)=>{c[t.code+'_1']=['OK','NOTOK','REDO'][i]});c[d.tasks[0].code+'_'+n.getDate()]='OK';
  state.gmpChecklistEntries=[{id:'E1',checklistId:d.id,year:n.getFullYear(),month:n.getMonth()+1,cells:c}];state.gmpCalibrationInstruments=[];state.gmpLogEntries=[];state.gmpPestEntries=[];
  state.page='gmp';state.filters.docsTab='gmp';state.filters.gmpSection='cleaning';state.filters.gmpChecklistView=null;state.filters.gmpChecklistDay=null;state.filters.gmpChecklistPeriod=null;render();});
 await pg.waitForSelector('.gd-wrap');
 const info=await pg.evaluate(()=>{const n=new Date();const d=GMP_CHECKLIST_DEFS[0];return {today:n.getDate(),y:n.getFullYear(),m:n.getMonth()+1,cid:d.id,codes:d.tasks.map(t=>t.code),daily:d.tasks.filter(t=>t.freq==='Daily').length,all:d.tasks.length}});
 const val=(code,day)=>pg.evaluate(([i,c,dd])=>{const e=gmpChecklistEntryFor(i.cid,i.y,i.m);return (e&&e.cells[c+'_'+dd])||''},[info,code,day]);
 const t0=await pg.evaluate(()=>({head:document.querySelector('.gd-head b').innerText,pill:document.querySelector('.gd-pill').innerText,sel:document.querySelector('.gd-day.sel').innerText,rows:document.querySelectorAll('.gd-row').length,tiles:document.querySelectorAll('.gd-side .stat-card').length,topStats:!!document.querySelector('main > .stat-grid, #app > .stat-grid'),tabs:[...document.querySelectorAll('[data-checklist-view-mode]')].map(x=>x.innerText)}));
 check('Day view is the default and opens on today',/^Today · /.test(t0.head)&&Number(t0.sel)===info.today,t0);
 check('pill counts the daily tasks marked today (1 of N)',t0.pill===`1 of ${info.daily} done`,t0.pill);
 check('every task has a row (daily + twice-a-month)',t0.rows===info.all,t0.rows);
 check('the three number tiles sit in the right column; tabs are Day / Month grid',t0.tiles===3&&t0.tabs.join('|')==='Day|Month grid',[t0.tiles,t0.tabs]);
 const c0=info.codes[1];
 await pg.click(`.gd-opt[data-task="${c0}"][data-gd-set="NOTOK"]`);await pg.waitForTimeout(120);
 check('pressing Not OK sets exactly that mark for today',(await val(c0,info.today))==='NOTOK');
 check('the pressed switch is highlighted',await pg.evaluate(c=>document.querySelector(`.gd-opt[data-task="${c}"][data-gd-set="NOTOK"]`).classList.contains('on'),c0));
 await pg.click(`.gd-opt[data-task="${c0}"][data-gd-set="REDO"]`);await pg.waitForTimeout(120);
 check('Re-Do can replace Not OK directly',(await val(c0,info.today))==='REDO');
 await pg.click(`.gd-opt[data-task="${c0}"][data-gd-set="REDO"]`);await pg.waitForTimeout(120);
 check('pressing the chosen status again clears it',(await val(c0,info.today))==='');
 await pg.evaluate(()=>{window.__failSave=true});
 await pg.click(`.gd-opt[data-task="${c0}"][data-gd-set="OK"]`);await pg.waitForTimeout(250);
 check('a failed save puts the old mark back',(await val(c0,info.today))==='');
 await pg.evaluate(()=>{window.__failSave=false});
 const s0=await pg.evaluate(()=>window.__saves);
 await pg.click('[data-gd-allok]');await pg.waitForTimeout(200);
 const marks=await Promise.all(info.codes.map(c=>val(c,info.today)));
 check('Mark all OK fills only the DAILY tasks (twice-a-month stay empty)',marks.slice(0,info.daily).every(x=>x==='OK')&&marks.slice(info.daily).every(x=>x===''),marks);
 check('one save for Mark all OK',(await pg.evaluate(()=>window.__saves))===s0+1);
 // pick another day
 await pg.click('.gd-day[data-gd-day="1"]');await pg.waitForTimeout(100);
 const d1=await pg.evaluate(()=>({head:document.querySelector('.gd-head b').innerText,sel:document.querySelector('.gd-day.sel').innerText,st:[...document.querySelectorAll('.gd-opt.on')].map(x=>x.innerText)}));
 check('picking day 1 shows that day and its saved marks (OK, Not OK, Re-Do)',!/^Today/.test(d1.head)&&d1.sel==='1'&&d1.st.join('|')==='OK|Not OK|Re-Do',d1);
 check('day 1 chip is red (it has a Not OK)',await pg.evaluate(()=>document.querySelector('.gd-day[data-gd-day="1"]').classList.contains('bad')));
 check('today chip is green once all daily tasks are OK',await pg.evaluate(t=>document.querySelector(`.gd-day[data-gd-day="${t}"]`).classList.contains('ok'),info.today));
 // sign-off rows
 const so=await pg.evaluate(()=>({input:!!document.querySelector('.gd-sign .checklist-signoff-input'),sign:!!document.querySelector('.gd-sign [data-checklist-sign]')}));
 check('Cleaned by + Checked by sign-off are on the day card',so.input&&so.sign,so);
 await pg.fill('.gd-sign .checklist-signoff-input','Nimal');await pg.dispatchEvent('.gd-sign .checklist-signoff-input','change');await pg.waitForTimeout(150);
 check('typing a name saves it for the selected day (day 1)',await pg.evaluate(i=>{const e=gmpChecklistEntryFor(i.cid,i.y,i.m);return JSON.stringify(e).includes('Nimal')},info));
 // Today button returns to today
 await pg.click('#btn-checklist-today');await pg.waitForTimeout(100);
 check('Today button returns to today',await pg.evaluate(t=>Number(document.querySelector('.gd-day.sel').innerText)===t,info.today));
 // month change resets the day, then back
 await pg.click('#btn-checklist-prev-month');await pg.waitForTimeout(100);
 const pm=await pg.evaluate(()=>({sel:document.querySelector('.gd-day.sel').innerText,head:document.querySelector('.gd-head b').innerText,days:document.querySelectorAll('.gd-day').length}));
 check('previous month opens on day 1, not "Today"',pm.sel==='1'&&!/^Today/.test(pm.head),pm);
 await pg.click('#btn-checklist-next-month');await pg.waitForTimeout(100);
 // grid still reachable
 await pg.click('[data-checklist-view-mode="grid"]');await pg.waitForTimeout(150);
 check('Month grid tab still shows the grid with its tiles on top and the dropdown',await pg.evaluate(()=>!!document.querySelector('.checklist-grid')&&!!document.querySelector('.stat-grid')&&!document.querySelector('.gd-wrap')));
 await pg.click('[data-checklist-view-mode="day"]');await pg.waitForTimeout(150);
 // layout
 const lay=await pg.evaluate(()=>{const m=document.querySelector('.gd-main').getBoundingClientRect(),s=document.querySelector('.gd-strip').getBoundingClientRect();return {mainX:m.left,mainTop:m.top,stripTop:s.top,stripX:s.left,hs:document.documentElement.scrollWidth>innerWidth+1,rowsFit:[...document.querySelectorAll('.gd-seg')].every(x=>x.getBoundingClientRect().right<=innerWidth)}});
 if(vp.n==='desk') check('desktop: tasks left, month strip right, side by side',lay.stripX>lay.mainX+300&&Math.abs(lay.stripTop-lay.mainTop)<30,lay);
 else check('phone: month strip first, then the tasks; no sideways scroll',lay.stripTop<lay.mainTop&&!lay.hs&&lay.rowsFit,lay);
 await pg.screenshot({path:`gd_${vp.n}.png`,fullPage:false});
 check('no page errors',errs.length===0,errs);await ctx.close();}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

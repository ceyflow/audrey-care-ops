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
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','gmp','staff'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  const names=['Chamalka','Daham','Dushan','Madushanka','Prabhath','Sahansi','Vishmika','Rumesh','Manoj','Nelum'];
  state.staff=names.map((n,i)=>({id:'S'+i,name:n,title:'',category:'operation'}));state.gmpHygieneRoster=[];state.gmpChecklistEntries=[];state.gmpCalibrationInstruments=[];state.gmpLogEntries=[];state.gmpPestEntries=[];
  state.page='gmp';state.filters.docsTab='gmp';state.filters.gmpSection='inspections';state.filters.gmpInspectionId='employeeHygiene';state.filters.gmpHygieneDate=null;state._hySearch='';render();});
 await pg.waitForSelector('.hy-grid');
 const rows=()=>pg.evaluate(()=>[...document.querySelectorAll('.hy-grid tbody tr[data-hy-name]')].map(tr=>tr.querySelector('.hy-nm b').innerText));
 let r0=await rows();
 check('roster = the Staff list, A-Z (10 people)',r0.length===10&&r0[0]==='Chamalka'&&r0.join()===[...r0].sort((a,b)=>a.localeCompare(b)).join(),r0);
 // add a staff member the same way the Staff page does (state.staff) -> appears
 await pg.evaluate(()=>{state.staff=[...state.staff,{id:'S99',name:'Ayesha',title:'',category:'operation'}];render();});
 await pg.waitForSelector('.hy-grid');
 let r1=await rows();
 check('a person added on the Staff page appears here at once (sorted in)',r1.length===11&&r1[0]==='Ayesha',r1.slice(0,3));
 // remove one -> disappears
 await pg.evaluate(()=>{state.staff=state.staff.filter(x=>x.id!=='S3');render();});
 await pg.waitForSelector('.hy-grid');
 let r2=await rows();
 check('a person removed from Staff disappears (no record that day)',r2.length===10&&!r2.includes('Madushanka'),r2.length);
 const today=await pg.evaluate(()=>todayStr());
 const cell=(id,i)=>`.hy-c[data-gmp-hygiene-cell="${id}|${i}"]`;
 const get=(id,i)=>pg.evaluate(([d,id,i])=>{const r=gmpHygieneRosterFor(d);return !!(r&&r.entries[id]&&r.entries[id].checks[i])},[today,id,i]);
 await pg.click(cell('S0',0));await pg.waitForTimeout(100);
 check('tick one box: saved + shown at once',(await get('S0',0))&&await pg.evaluate(s=>document.querySelector(s).classList.contains('on'),cell('S0',0)));
 check('row counter says 1/10',(await pg.evaluate(()=>document.querySelector('tr[data-hy-name="chamalka"] .hy-prog').innerText))==='1/10');
 await pg.click(cell('S0',0));await pg.waitForTimeout(100);
 check('tapping again unticks it',!(await get('S0',0)));
 await pg.click('[data-gmp-hygiene-row="S1"]');await pg.waitForTimeout(100);
 const all10=await pg.evaluate(d=>{const r=gmpHygieneRosterFor(d);return GMP_HYGIENE_CHECKS.every((_,i)=>r.entries.S1.checks[i])},today);
 check('"All" ticks the whole row, counter 10/10 and button turns into Clear',all10&&(await pg.evaluate(()=>document.querySelector('tr[data-hy-name="daham"] .hy-prog').classList.contains('full')&&document.querySelector('[data-gmp-hygiene-row="S1"]').innerText==='Clear')));
 await pg.click('[data-gmp-hygiene-row="S1"]');await pg.waitForTimeout(100);
 check('"Clear" empties the row again',!(await get('S1',4)));
 await pg.evaluate(()=>{window.__failSave=true});
 await pg.click(cell('S2',3));await pg.waitForTimeout(250);
 check('a failed save puts the tick back',!(await get('S2',3)));
 await pg.evaluate(()=>{window.__failSave=false});
 const s0=await pg.evaluate(()=>window.__saves);
 await pg.click('[data-gmp-hygiene-allday]');await pg.waitForTimeout(150);
 const everyone=await pg.evaluate(d=>{const r=gmpHygieneRosterFor(d);return state.staff.every(x=>GMP_HYGIENE_CHECKS.every((_,i)=>r.entries[x.id]&&r.entries[x.id].checks[i]))},today);
 check('"Mark everyone satisfied" ticks all 10 x everyone in ONE save',everyone&&(await pg.evaluate(()=>window.__saves))===s0+1);
 check('summary reads "11 of ..." / all fully checked',/10 of 10 fully checked/.test(await pg.evaluate(()=>document.querySelector('.hy-sum').innerText)),await pg.evaluate(()=>document.querySelector('.hy-sum').innerText));
 // remarks keep the name; removed staff with a record stay visible that day
 await pg.fill('[data-gmp-hygiene-remarks="S5"]','Gloves worn');await pg.dispatchEvent('[data-gmp-hygiene-remarks="S5"]','change');await pg.waitForTimeout(100);
 check('remarks saved with the person\'s name',await pg.evaluate(d=>{const e=gmpHygieneRosterFor(d).entries.S5;return e.remarks==='Gloves worn'&&e.name==='Sahansi'},today));
 await pg.evaluate(()=>{state.staff=state.staff.filter(x=>x.id!=='S5');render();});await pg.waitForSelector('.hy-grid');
 const gone=await pg.evaluate(()=>[...document.querySelectorAll('.hy-grid tbody tr[data-hy-name]')].map(tr=>tr.innerText.replace(/\s+/g,' ')).find(t=>/Sahansi/.test(t)));
 check('a removed person who WAS checked that day stays visible on that day, marked as no longer on the list',/no longer on the Staff list/.test(gone||''),gone);
 await pg.evaluate(()=>{const d=new Date();d.setDate(d.getDate()-1);state.filters.gmpHygieneDate=localDateKey(d);render();});await pg.waitForSelector('.hy-grid');
 check('on another day she is not listed',!(await rows()).includes('Sahansi'));
 // search (needs > 8 people)
 await pg.fill('#hy-search','nel');await pg.waitForTimeout(100);
 const vis=await pg.evaluate(()=>[...document.querySelectorAll('.hy-grid tbody tr[data-hy-name]')].filter(t=>!t.hidden).map(t=>t.dataset.hyName));
 check('search filters in place',vis.length===1&&vis[0]==='nelum',vis);
 await pg.fill('#hy-search','zzz');await pg.waitForTimeout(80);
 check('"No person matches" line',await pg.evaluate(()=>!document.querySelector('.hy-none').hidden));
 await pg.fill('#hy-search','');await pg.waitForTimeout(60);
 // sign-off
 await pg.fill('[data-gmp-hygiene-field="checkedBy"]','Nimal');await pg.dispatchEvent('[data-gmp-hygiene-field="checkedBy"]','change');await pg.waitForTimeout(100);
 check('Checked by saved for the shown day',await pg.evaluate(()=>{const r=gmpHygieneRosterFor(state.filters.gmpHygieneDate);return r&&r.checkedBy==='Nimal'}));
 const lay=await pg.evaluate(()=>({hs:document.documentElement.scrollWidth>innerWidth+1,sc:!!document.querySelector('.hy-scroll'),legend:document.querySelectorAll('.hy-key .hy-num').length}));
 check('no page-level sideways scroll; the key above the table lists the 10 checks',!lay.hs&&lay.sc&&lay.legend===10,lay);
 await pg.evaluate(()=>{state.filters.gmpHygieneDate=null;render();});await pg.waitForSelector('.hy-grid');await pg.waitForTimeout(200);
 await pg.screenshot({path:`hy_${vp.n}.png`});
 check('no page errors',errs.length===0,errs);await ctx.close();}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
const PAGES=['dashboard','orders','customercare','orderinquiry','complaints','ongoingorders','ratings','customers','bulksms','gmp','staff','attendance','chat','settings'];
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const vp of [{n:'desk',w:1280,h:900},{n:'phone',w:390,h:844}]){
 console.log('\n=== '+vp.n);
 const pg=await (await b.newContext({viewport:{width:vp.w,height:vp.h}})).newPage();const errs=[];
 pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|favicon/i.test(m.text()))errs.push(m.text())});
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate((pages)=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages,permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  const d=new Date(),dd=d.getDate(),y=d.getFullYear(),m=d.getMonth()+1;
  state.orders=[{id:'O1',orderNumber:'SO1',customer:'A',stage:3,customerRating:5,createdAt:new Date().toISOString(),history:[]},{id:'O2',orderNumber:'SO2',customer:'B',stage:3,customerRating:4,createdAt:new Date().toISOString(),history:[]},{id:'O3',orderNumber:'SO3',customer:'C',stage:1,createdAt:new Date().toISOString(),history:[]}];
  state.staffCategories=[{key:'operation',label:'Operation'},{key:'sales',label:'Sales'}];
  state.staff=[{id:'S1',name:'Nimal',title:'Lead',category:'operation',phone:'0772227915'},{id:'S2',name:'Kamal',title:'',category:'sales'},{id:'S3',name:'Amal',title:'Packer',category:'operation',phone:'+94 71 123 4567'}];
  // GMP data: one cleaning checklist with today's marks, an overdue calibration
  const def=GMP_CHECKLIST_DEFS[0],cells={};def.tasks.filter(t=>t.freq==='Daily').slice(0,3).forEach((t,i)=>{cells[t.code+'_'+dd]=i===0?'NOTOK':'OK';});
  state.gmpChecklistEntries=[{id:'E1',checklistId:def.id,year:y,month:m,cells}];
  state.gmpCalibrationInstruments=[{id:'C1',name:'Scale',nextCalibration:'2020-01-01'}];state.gmpLogEntries=[];state.gmpPestEntries=[];
  state.page='customercare';render();},PAGES);
 await pg.waitForSelector('.landing-card');
 const cc=await pg.evaluate(()=>({cards:[...document.querySelectorAll('.landing-card')].map(c=>c.innerText.replace(/\n+/g,' | ')),side:[...document.querySelectorAll('.sidebar .nav-item[data-nav]')].map(b=>b.dataset.nav)}));
 check('Customer Care hub has a Customer ratings card showing the average and count',cc.cards.some(c=>/Customer ratings \| 4\.5 ★ · 2 ratings/.test(c)),cc.cards);
 if(vp.n==='desk') check('the sidebar no longer has its own Customer ratings row',!cc.side.includes('ratings')&&cc.side.includes('customercare'),cc.side);
 await pg.click('.landing-card[data-nav="ratings"]');await pg.waitForTimeout(250);
 const rp=await pg.evaluate(()=>({page:state.page,txt:document.querySelector('main').innerText.slice(0,160).replace(/\n+/g,' | '),active:vp=>[...document.querySelectorAll('.sidebar .nav-item.active')].map(b=>b.dataset.nav)}));
 const act=await pg.evaluate(()=>[...document.querySelectorAll('.sidebar .nav-item.active,.sidebar .nav-item[aria-current]')].map(b=>b.dataset.nav));
 check('the card opens the ratings page',rp.page==='ratings'&&/Ratings received/.test(rp.txt),rp);
 if(vp.n==='desk') check('Customer Care stays highlighted in the sidebar while on Customer ratings',act.includes('customercare'),act);
 // ---- GMP
 await pg.evaluate(()=>{state.page='gmp';state.filters.docsTab='gmp';state.filters.gmpSection=null;render();});await pg.waitForSelector('.landing-card');
 const g=await pg.evaluate(()=>[...document.querySelectorAll('.landing-card')].map(c=>c.innerText.replace(/\n+/g,' | ')));
 check('GMP hub: Cleaning shows today\'s progress and what needs attention',g.some(c=>/Cleaning \| Today 3 of \d+ marked · 1 need attention/.test(c)),g);
 check('GMP hub: Maintenance shows overdue calibrations; Pest says nothing logged',g.some(c=>/Maintenance & Calibration \| 1 calibration overdue/.test(c))&&g.some(c=>/Pest Control Monitoring \| Nothing logged this month/.test(c)),g);
 await pg.evaluate(()=>{state.filters.gmpSection='cleaning';state.filters.gmpChecklistView='grid';render();});await pg.waitForSelector('.stat-grid');
 const cl=await pg.evaluate(()=>({stats:[...document.querySelectorAll('.stat-card')].map(c=>c.innerText.replace(/\n+/g,' ')),todayTh:document.querySelectorAll('th.ck-today').length,todayTd:document.querySelectorAll('td.ck-today').length,btn:!!document.getElementById('btn-checklist-today'),hs:document.documentElement.scrollWidth>innerWidth+1}));
 check('Cleaning page: Marked today / month filled / Not OK numbers',cl.stats.length===3&&/Marked today 3 of/.test(cl.stats[0])&&/Not OK \/ Redo 1 need attention/.test(cl.stats[2]),cl.stats);
 check('today\'s column is highlighted and a Today button scrolls to it',cl.todayTh===1&&cl.todayTd>=5&&cl.btn,cl);
 // ---- Team members
 await pg.evaluate(()=>{state.page='staff';state.filters.staffTab='team';state._tmCat='';render();});await pg.waitForSelector('.tm-row');
 const t=await pg.evaluate(()=>({names:[[...document.querySelectorAll('#tm-body .tm-row')].map(r=>r.querySelector('.tm-name').textContent).join('+')],cats:[...document.querySelectorAll('#tm-body .tm-row')].map(r=>r.querySelector('.tm-c-cat').innerText.trim()),chips:[...document.querySelectorAll('.tm-chip')].map(c=>c.innerText.replace(/\n/g,' ')),phones:[...document.querySelectorAll('.tm-c-mob')].filter(p=>p.querySelector('a[href^=tel]')).map(p=>({tel:p.querySelector('a[href^=tel]').getAttribute('href'),wa:p.querySelector('a[href*="wa.me"]').getAttribute('href')}))}));
 check('one table row per person, grouped by category and alphabetical inside it',t.names.join('|')==='Amal+Nimal+Kamal'||t.names.join('|')==='Kamal+Amal+Nimal',[t.names,t.cats]);
 check('category chips with counts',t.chips.join(',')==='Everyone 3,Operation 2,Sales 1',t.chips);
 check('a mobile number shows Call and WhatsApp buttons in the right international form',t.phones.length===2&&t.phones.some(p=>p.tel==='tel:+94772227915'&&p.wa==='https://wa.me/94772227915')&&t.phones.some(p=>p.tel==='tel:+94711234567'),t.phones);
 await pg.click('[data-tm-cat-chip="sales"]');await pg.waitForTimeout(150);
 check('a category chip filters the cards in place',await pg.evaluate(()=>[...document.querySelectorAll('#tm-body .tm-row')].filter(c=>c.style.display!=='none').map(c=>c.querySelector('.tm-name').textContent).join()==='Kamal'));
 await pg.fill('#tm-search','zzz');check('chip + search together show "No one matches"',await pg.evaluate(()=>document.getElementById('tm-nomatch').style.display!=='none'));
 await pg.fill('#tm-search','');await pg.click('[data-tm-cat-chip=""]');await pg.waitForTimeout(100);
 await pg.fill('#tm-search','0772');check('search also finds a phone number',await pg.evaluate(()=>[...document.querySelectorAll('#tm-body .tm-row')].filter(c=>c.style.display!=='none').length===1));
 await pg.fill('#tm-search','');
 // the table: header row, ONE action per row, Photo / Remove only inside the Edit window
 const tb=await pg.evaluate(()=>({head:[...document.querySelectorAll('.tm-th div')].map(d=>d.innerText).join(','),acts:[...document.querySelectorAll('#tm-body .tm-row')].map(r=>r.querySelectorAll('button,label').length),remove:document.querySelectorAll('#tm-body [data-remove-staff]').length}));
 if(vp.n==='desk') check('table has a header row and only ONE button (Edit) per row, no Photo / Remove on the page',/name,title,category,mobile/i.test(tb.head)&&tb.acts.every(n=>n===1)&&tb.remove===0,tb);
 else check('phone: rows keep one Edit button each',tb.acts.every(n=>n===1),tb);
 await pg.waitForTimeout(1500);await pg.screenshot({path:'team-page-'+vp.n+'.png'});
 await pg.evaluate(()=>{const s=state.staff.find(x=>x.name==='Kamal');openModal('staff:'+s.id);});await pg.waitForSelector('#form-add-staff');
 const ed=await pg.evaluate(()=>({photo:!!document.querySelector('#form-add-staff .staff-photo-input'),remove:!!document.querySelector('#form-add-staff [data-remove-staff]'),hs:document.querySelector('.modal').scrollWidth>document.querySelector('.modal').clientWidth+1}));
 check(vp.n+': the Edit window holds Photo and Remove person',ed.photo&&ed.remove&&!ed.hs,ed);
 await pg.screenshot({path:'team-table-'+vp.n+'.png'});await pg.evaluate(()=>closeModal());
 // add / edit with a phone
 await pg.evaluate(()=>openModal('staff:new'));await pg.waitForSelector('#form-add-staff');
 await pg.fill('[name="staffName"]','Zara');await pg.fill('[name="staffPhone"]','abc');await pg.click('#form-add-staff button[type="submit"]');await pg.waitForTimeout(200);
 check('an invalid mobile number is refused with a message and nothing is added',await pg.evaluate(()=>!state.staff.some(s=>s.name==='Zara')&&/valid mobile/i.test(document.body.innerText)));
 await pg.fill('[name="staffPhone"]','077 111 2222');await pg.click('#form-add-staff button[type="submit"]');await pg.waitForTimeout(300);
 check('a valid mobile number is saved with the person',await pg.evaluate(()=>(state.staff.find(s=>s.name==='Zara')||{}).phone==='077 111 2222'));
 check('no horizontal scroll',!(await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));
 check('no page errors',errs.length===0,errs);
}
await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);})();

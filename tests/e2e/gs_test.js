const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'}[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f));});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const vp of [{n:'desk',w:1280,h:900},{n:'phone',w:390,h:844}]){
 console.log('\n=== '+vp.n);
 const ctx=await b.newContext({viewport:{width:vp.w,height:vp.h},serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 const setup=(role)=>pg.evaluate((role)=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.__saves=[];window.save=async(k)=>{window.__saves.push(k+':'+JSON.stringify(state[k]).length);return true;};
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','gmp'],permissions:{}},{name:'Viewer',status:'Active',pages:['dashboard','gmp'],permissions:{}}];
  state.session={name:'V',role:role,staffName:'V'};state.loaded=true;state._navReplace=true;state.gmpChecklistEntries=state.gmpChecklistEntries||[];
  state.page='gmp';state.filters.docsTab=null;state.filters.gmpSection=null;render();},role);
 await setup('Admin');await pg.waitForTimeout(1300);
 const hub=await pg.evaluate(()=>[...document.querySelectorAll('.landing-card')].map(c=>c.innerText.replace(/\s+/g,' ').trim()));
 check(vp.n+': hub has GMP Checklists + Waste Water only (no Document Library)',hub.length===2&&!hub.some(t=>/Document Library/.test(t)),hub);
 await pg.evaluate(()=>{state.filters.docsTab='gmp';state.filters.gmpSection='cleaning';state.filters.gmpChecklistView=null;state.filters.gmpChecklistId='labCleaning';render();});
 await pg.waitForSelector('#btn-gs-add');
 check(vp.n+': + Add sheet chip is after the 9 built-in chips',await pg.evaluate(()=>{const c=[...document.querySelectorAll('.gh-chips .gh-tab')];return c.length===10&&c[9].id==='btn-gs-add'}));
 await pg.click('#btn-gs-add');await pg.waitForSelector('#form-gmp-sheet');
 await pg.fill('#gs-name','Boiler Room Cleaning');await pg.fill('#gs-area','Boiler');await pg.fill('#gs-t-01','Sweep the floor');
 await pg.click('#btn-gs-addtask');await pg.waitForTimeout(150);
 await pg.fill('#gs-t-02','Check the pressure gauge');await pg.selectOption('#gs-f-02','Twice a Month');
 await pg.click('#btn-gs-addtask');await pg.waitForTimeout(150);await pg.fill('#gs-t-03','temp');
 await pg.click('[data-gs-del-task="03"]');await pg.waitForTimeout(150);
 check(vp.n+': 2 task rows left, typed text kept after add / remove',await pg.evaluate(()=>[document.getElementById('gs-t-01').value,document.getElementById('gs-t-02').value,document.getElementById('gs-f-02').value,!document.getElementById('gs-t-03')].join('|'))==='Sweep the floor|Check the pressure gauge|Twice a Month|true');
 // Panel closing rule
 await pg.mouse.click(4,4);await pg.waitForTimeout(150);
 check(vp.n+': outside click keeps the window and typed text',await pg.evaluate(()=>!!document.getElementById('form-gmp-sheet')&&document.getElementById('gs-name').value==='Boiler Room Cleaning'));
 await pg.click('#form-gmp-sheet button[type=submit]');await pg.waitForTimeout(500);
 const r=await pg.evaluate(()=>({sheets:state.gmpChecklistSheets,sel:state.filters.gmpChecklistId,chips:[...document.querySelectorAll('.gh-chips .gh-tab')].map(c=>c.innerText),rows:[...document.querySelectorAll('.gd-row .gd-name')].map(x=>x.innerText),meta:document.querySelector('.gh-meta3').innerText.replace(/\s+/g,' '),saves:window.__saves,modal:state.modal}));
 check(vp.n+': saved one sheet with 2 tasks, selected, chip added, window closed',r.sheets.length===1&&r.sheets[0].tasks.length===2&&r.sel===r.sheets[0].id&&r.chips.includes('Boiler Room Cleaning')&&!r.modal,r);
 check(vp.n+': Day view lists the new tasks',r.rows.length===2&&/Sweep the floor/.test(r.rows[0]),r.rows);
 // mark something and print-all includes it
 await pg.click('.gd-opt[data-task="01"][data-gd-set="OK"]');await pg.waitForTimeout(150);
 const mk=await pg.evaluate(()=>{const id=state.filters.gmpChecklistId;const e=(state.gmpChecklistEntries||[]).find(x=>x.checklistId===id);return e&&Object.values(e.cells)});
 check(vp.n+': a mark saves on the custom sheet',mk&&mk.includes('OK'),mk);
 const rep=await pg.evaluate(()=>{window.print=()=>{};printGmpChecklistReport(true);return document.querySelectorAll('#print-area .gmp-rep').length+'/'+gmpAllChecklistDefs().length});
 check(vp.n+': Print all lists includes the new sheet (10 pages)',rep==='10/10',rep);
 // edit
 await pg.click('#btn-gs-edit');await pg.waitForSelector('#form-gmp-sheet');
 check(vp.n+': edit opens filled',await pg.evaluate(()=>document.getElementById('gs-name').value==='Boiler Room Cleaning'&&document.getElementById('gs-t-02').value==='Check the pressure gauge'));
 await pg.fill('#gs-t-02','Check the gauge');await pg.click('#form-gmp-sheet button[type=submit]');await pg.waitForTimeout(400);
 check(vp.n+': edit saved, still one sheet, mark kept',await pg.evaluate(()=>state.gmpChecklistSheets.length===1&&state.gmpChecklistSheets[0].tasks[1].label==='Check the gauge'&&state.gmpChecklistSheets[0].tasks[0].code==='01'));
 // dup name
 await pg.click('#btn-gs-add');await pg.waitForSelector('#form-gmp-sheet');await pg.fill('#gs-name','lab cleaning');await pg.fill('#gs-t-01','x');await pg.click('#form-gmp-sheet button[type=submit]');await pg.waitForTimeout(250);
 check(vp.n+': a duplicate name is refused',await pg.evaluate(()=>state.gmpChecklistSheets.length===1&&!!document.getElementById('form-gmp-sheet')));
 await pg.click('#form-gmp-sheet #btn-cancel-modal');await pg.waitForTimeout(200);
 // delete
 await pg.click('#btn-gs-edit');await pg.waitForSelector('#btn-gs-delete');await pg.click('#btn-gs-delete');await pg.waitForSelector('#btn-confirm-action');await pg.click('#btn-confirm-action');await pg.waitForTimeout(500);
 const del=await pg.evaluate(()=>({n:state.gmpChecklistSheets.length,ent:(state.gmpChecklistEntries||[]).length,sel:state.filters.gmpChecklistId,chips:document.querySelectorAll('.gh-chips .gh-tab').length}));
 check(vp.n+': delete removes the sheet and its marks, back to Lab Cleaning',del.n===0&&del.ent===0&&del.sel==='labCleaning'&&del.chips===10,del);
 // role without permission
 await pg.evaluate(()=>{state.userRoles.find(x=>x.name==='Viewer').permissions={gmp_sheets_manage:false};state.session={name:'W',role:'Viewer',staffName:'W'};state.gmpChecklistSheets=[{id:'GS1',name:'Extra',area:'',responsibility:'',accountability:'',tasks:[{code:'01',label:'T',freq:'Daily'}]}];render();});
 await pg.waitForTimeout(300);
 check(vp.n+': role without the permission sees the extra sheet but no Add / Edit',await pg.evaluate(()=>!document.getElementById('btn-gs-add')&&!document.getElementById('btn-gs-edit')&&[...document.querySelectorAll('.gh-chips .gh-tab')].some(c=>c.innerText==='Extra')));
 check(vp.n+': no errors',errs.length===0,errs);await ctx.close();}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

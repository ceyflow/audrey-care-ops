const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
const pg=await (await b.newContext({viewport:{width:1280,height:900}})).newPage();const errs=[];
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|favicon/i.test(m.text()))errs.push(m.text())});
await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;window.__saveOk=true;
 window.save=async()=>window.__saveOk;
 state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','rnd'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
 const now=new Date().toISOString();const mk=(i,n,st,o,x)=>Object.assign({id:'P'+i,name:n,stage:st,outcome:o||'',createdAt:now,history:[{stage:st,at:now,by:'x'}],log:[]},x||{});
 state.rndProjects=[mk(3,'Shampoo Mint',3),mk(5,'Body Wash Oud',3,'success'),mk(6,'Sanitizer X',3,'quarantined',{quarantineReason:'smell'}),mk(7,'Gel Review',2)];
 state.rndChemists=[];state.filters.rndView='board';state.page='rnd';render();});
const btns=()=>pg.evaluate(()=>[...document.querySelectorAll('.drawer .modal-actions button')].map(b=>b.innerText.trim()));
const st=id=>pg.evaluate(id=>{const p=byId(state.rndProjects,id);return{stage:p.stage,outcome:p.outcome,reason:p.quarantineReason||null,hist:p.history.length}},id);
await pg.evaluate(()=>openModal('rnd:P3'));await pg.waitForTimeout(300);
let b1=await btns();
check('Completed, outcome not set: Back to Review, Mark as Success and Mark as Quarantined are offered',b1.includes('Back to Review')&&b1.includes('Mark as Success')&&b1.includes('Mark as Quarantined'),b1);
await pg.click('#btn-rnd-success');await pg.waitForTimeout(400);
check('Mark as Success sets the outcome at once',(await st('P3')).outcome==='success');
b1=await btns();check('Success product no longer offers Mark as Success',!b1.includes('Mark as Success')&&b1.includes('Mark as Quarantined'),b1);
// quarantine from completed
await pg.click('#btn-quarantine-rnd');await pg.waitForTimeout(300);
await pg.fill('input[name="value"], textarea[name="value"], #form-prompt-action [name="value"]','too thick');
await pg.evaluate(()=>document.getElementById('form-prompt-action').requestSubmit());await pg.waitForTimeout(500);
check('Mark as Quarantined asks for a reason and saves it',await st('P3').then(s=>s.outcome==='quarantined'&&s.reason==='too thick'),await st('P3'));
// switching to Success clears the reason
await pg.evaluate(()=>{closeModal();openModal('rnd:P3')});await pg.waitForTimeout(300);
await pg.click('#btn-rnd-success');await pg.waitForTimeout(400);
check('Marking Success afterwards clears the quarantine reason',await st('P3').then(s=>s.outcome==='success'&&s.reason===null),await st('P3'));
// back to review
await pg.click('#btn-rnd-to-review');await pg.waitForTimeout(300);
check('Back to Review asks first, naming the outcome that will be cleared',await pg.evaluate(()=>/Move back to Review/.test(document.body.innerText)&&/Success/.test(document.querySelector('#btn-confirm-action').closest('.modal').innerText)));
await pg.click('#btn-cancel-confirm-action');await pg.waitForTimeout(300);
check('Cancel changes nothing',(await st('P3')).stage===3);
await pg.click('#btn-rnd-to-review');await pg.waitForTimeout(300);await pg.click('#btn-confirm-action');await pg.waitForTimeout(500);
let s3=await st('P3');
check('Confirming moves it to Review with the outcome cleared and a history entry',s3.stage===2&&s3.outcome===''&&s3.reason===null&&s3.hist===2,s3);
check('the window closed',await pg.evaluate(()=>!state.modal));
// failed save restores
await pg.evaluate(()=>{window.__saveOk=false;openModal('rnd:P5')});await pg.waitForTimeout(300);
await pg.click('#btn-rnd-to-review');await pg.waitForTimeout(300);await pg.click('#btn-confirm-action');await pg.waitForTimeout(600);
let s5=await st('P5');
check('a failed save puts the product back as it was (Completed, Success, same history)',s5.stage===3&&s5.outcome==='success'&&s5.hist===1,s5);
await pg.evaluate(()=>{window.__saveOk=true;closeModal();});
// the Review-stage product still has its own buttons, none of the completed ones
await pg.evaluate(()=>openModal('rnd:P7'));await pg.waitForTimeout(300);
const b7=await btns();check('a Review product keeps Transfer to Completed / Quarantined and has no completed-only buttons',b7.includes('Transfer to Completed')&&b7.includes('Transfer to Quarantined')&&!b7.includes('Back to Review')&&!b7.includes('Mark as Success'),b7);
// outcome dropdown + save still works and clears reason
await pg.evaluate(()=>{closeModal();openModal('rnd:P6')});await pg.waitForTimeout(300);
await pg.selectOption('select[name="outcome"]','success');await pg.evaluate(()=>document.getElementById('form-rnd-edit').requestSubmit());await pg.waitForTimeout(500);
check('changing the Outcome box to Success and saving also clears the reason',await st('P6').then(s=>s.outcome==='success'&&s.reason===null),await st('P6'));
// read-only role sees none
await pg.evaluate(()=>{state.userRoles=[{name:'Viewer',status:'Active',pages:['rnd'],permissions:{}}];state.session={name:'V',role:'Viewer',staffName:'V'};closeModal();openModal('rnd:P5')});await pg.waitForTimeout(300);
const bv=await btns();check('a role without edit / move rights sees none of the new buttons',!bv.includes('Back to Review')&&!bv.includes('Mark as Success'),bv);
check('no JS errors',errs.length===0,errs);
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

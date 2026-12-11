// R&D chemist attendance: Print button + print preview window (owner, 2026-12-11).
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const [w,h,name] of [[1280,900,'desktop'],[390,844,'phone']]){
const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:w<500,isMobile:w<500});const pg=await ctx.newPage();const errs=[];
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|favicon/i.test(m.text()))errs.push(m.text())});
await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
 window.__printed=0;window.print=()=>{window.__printed++;};
 state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','rnd'],permissions:{}},{name:'Viewer',status:'Active',pages:['dashboard','rnd'],permissions:{rnd_print_attendance:false}},{name:'Reader',status:'Active',pages:['dashboard','rnd'],permissions:{}}];
 state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
 state.rndChemists=[{id:'C1',name:'Sudath'},{id:'C2',name:'Nimali'}];
 const rec=(id,c,n,date,i,o)=>({id,chemistId:c,chemistName:n,date,loginAt:date+'T'+i+':00',logoutAt:o?date+'T'+o+':00':null});
 state.rndAttendance=[rec('A1','C1','Sudath','2026-12-10','13:46'),rec('A2','C1','Sudath','2026-12-03','15:45'),rec('A3','C2','Nimali','2026-12-03','09:00','11:30'),rec('A4','C1','Sudath','2026-11-17','10:03','17:05'),rec('A5','C2','Nimali','2026-11-12','14:05','16:00')];
 state.filters.rndView='chemists';state.page='rnd';render();});
await pg.waitForTimeout(300);
const btn=w>500?'#btn-rnd-att-print':'#btn-rnd-att-print-m';
check(name+': Print button is on the Attendance tab',await pg.locator(btn).isVisible());
check(name+': every month heading has Print month',(await pg.locator('[data-rnd-att-print-month]:visible').count())===2);
check(name+': no custom preview window exists any more',!(await pg.evaluate(()=>typeof rndAttPrintModal!=='undefined')));
const grab=()=>pg.evaluate(()=>({printed:window.__printed,text:document.getElementById('print-area').innerText,sheets:document.querySelectorAll('#print-area .gmp-rep').length,style:(document.getElementById('gmp-report-page')||{}).textContent||'',rows:[...document.querySelectorAll('#print-area .gmp-rep')].map(s=>s.querySelectorAll('thead + tbody tr').length)}));
await pg.click(btn);await pg.waitForTimeout(400);
let r=await grab();
check(name+': Print opens the browser print window for the newest month (December): 2 sheets, one per chemist',r.printed===1&&r.sheets===2&&/December/.test(r.text)&&!/November/.test(r.text),{printed:r.printed,sheets:r.sheets});
check(name+': the sheet looks like the staff attendance sheet (company, title - year, Name, Month, In Time / Out Time, 31 rows, Authorised by)',/Audrey Care/.test(r.text)&&/R&D chemist attendance/i.test(r.text)&&/Name/.test(r.text)&&/Month/.test(r.text)&&/In Time/.test(r.text)&&/Out Time/.test(r.text)&&r.rows.every(x=>x===31)&&/Authorised by/i.test(r.text),r.rows);
check(name+': Nimali Dec 3 (9:00 AM - 11:30 AM, 2 h 30 min) and Sudath Dec 10 with no logout are on the sheets',/9:00 AM/.test(r.text)&&/11:30 AM/.test(r.text)&&/2 h 30 min/.test(r.text)&&/1:46 PM/.test(r.text)&&/No out time/i.test(r.text)&&/Days present/.test(r.text));
check(name+': A4 portrait, a page per sheet',/portrait/.test(r.style)&&/page-break-after:always/.test(r.style));
// a selected month
await pg.evaluate(()=>{window.__printed=0;});
await pg.locator('[data-rnd-att-print-month="2026-11"]:visible').first().click();await pg.waitForTimeout(400);
r=await grab();
check(name+': Print month on the November heading prints November only',r.printed===1&&/November/.test(r.text)&&!/December/.test(r.text)&&r.sheets===2,{printed:r.printed,sheets:r.sheets});
// real PDF page count (print CSS applied)
if(w>500){
  const pdf=await pg.pdf({format:'A4',margin:{top:'10mm',bottom:'10mm',left:'10mm',right:'10mm'},preferCSSPageSize:true});
  const pages=(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length;
  check(name+': the 2 sheets print as exactly 2 A4 pages',pages===2,pages);
}
// permission
await pg.evaluate(()=>{state.session={name:'V',role:'Viewer',staffName:'V'};render();});await pg.waitForTimeout(250);
check(name+': a role with the switch off has no Print or Print month button',(await pg.locator(btn).count())===0&&(await pg.locator('[data-rnd-att-print-month]').count())===0);
await pg.evaluate(()=>{window.__printed=0;printRndAttendance();});
check(name+': and the function refuses without the switch',(await pg.evaluate(()=>window.__printed))===0);
await pg.evaluate(()=>{state.session={name:'R',role:'Reader',staffName:'R'};render();});await pg.waitForTimeout(250);
check(name+': a role with the R&D page and no saved value keeps it (default)',await pg.locator(btn).isVisible());
check(name+': no JS errors',errs.length===0,errs);
await ctx.close();}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

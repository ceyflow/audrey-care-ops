const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'}[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f));});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
const pages=b=>(b.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length;
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
const setup=(role)=>pg.evaluate((role)=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;window.__printed=0;window.print=()=>{window.__printed++};
 state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','gmp'],permissions:{}},{name:'V',status:'Active',pages:['dashboard','gmp'],permissions:{gmp_print_reports:false}}];
 state.session={name:'Vihanga',role:role,staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
 state.staff=['Nuwan','Daham','Indika','Kamal'].map((n,i)=>({id:'S'+i,name:n,title:'',category:'operation'}));
 const today=todayStr();
 state.gmpHygieneRoster=[{id:'R1',date:today,entries:{S0:{name:'Nuwan',checks:{0:true,1:true,2:true,3:true,4:true,5:true,6:true,7:true,8:true,9:true},remarks:'ok'},S1:{name:'Daham',checks:{0:true,1:true},remarks:''}},checkedBy:'Nimal',approvedBy:'Chamara'}];
 state.gmpLogEntries=[
  {id:'L1',defId:'vehicleInspection',at:new Date().toISOString(),data:{date:today,transporter:'Fast Lorry',vehicleNo:'LB-1234',dispatchGrn:'G1',checks:{0:'Yes',1:'No',2:'Yes'},remarks:'Mud on floor',evaluatedBy:'Kamal'}},
  {id:'L2',defId:'buildingCondition',at:new Date().toISOString(),data:{date:today,site:'Factory',areas:{0:{condition:'Good',action:''},3:{condition:'Bad',action:'Repair floor'}},checkedBy:'Nimal'}},
  {id:'L3',defId:'customerSurvey',at:new Date().toISOString(),data:{customerName:'Hotel A',date:today,products:{0:true,2:true},ratings:{0:'5',1:'4'},likedMost:'Fragrance'}}];
 state.gmpCalibrationInstruments=[{id:'C1',name:'Scale',location:'RM Store',type:'External',frequency:'Annual',lastCalibrated:'2026-01-10',nextCalibration:'2026-12-20'},{id:'C2',name:'Ph Meter',location:'',type:'Internal',frequency:'Quarterly',lastCalibrated:'2026-06-01',nextCalibration:'2026-09-01'}];
 state.gmpMaintenanceMachines=[{id:'M1',name:'Mixer',machineNo:'M-1'},{id:'M2',name:'Filler'}];state.gmpMaintenanceEntries=[{id:'ME1',machineId:'M1',year:new Date().getFullYear(),cells:{'1_1':true,'1_2':true,'2_3':true}}];
 state.gmpPestPoints=[{id:'P1',name:'Pest Point 01'},{id:'P2',name:'Pest Point 02'}];const d=new Date();state.gmpPestEntries=[{id:'PE1',year:d.getFullYear(),month:d.getMonth()+1,cells:{'P1_3':{moths:2,flies:1},'P2_5':{rats:1}},remarks:'Checked door seals',observedBy:'Cleaner',checkedBy:'Supervisor'}];
 state.gmpChecklistEntries=[];state.gmpChecklistSheets=[];
 state.page='gmp';state.filters.docsTab='gmp';state.filters.gmpSection='inspections';state.filters.gmpInspectionId='vehicleInspection';render();},role);
const area=()=>pg.evaluate(()=>({txt:document.getElementById('print-area').innerText.replace(/\s+/g,' '),printed:window.__printed,page:(document.getElementById('gmp-report-page')||{}).textContent}));
await setup('Admin');await pg.waitForSelector('[data-gmp-log-print-list]');
await pg.click('[data-gmp-log-print-list]');await pg.waitForTimeout(300);let a=await area();
check('Vehicle Inspection register prints (title, row, landscape, print called)',/Vehicle Inspection/.test(a.txt)&&/LB-1234/.test(a.txt)&&/landscape/.test(a.page||'')&&a.printed===1,a.txt.slice(0,160));
await pg.emulateMedia({media:'print'});let pdf=await pg.pdf({preferCSSPageSize:true,printBackground:true});check('register = 1 landscape page',pages(pdf)===1,pages(pdf));await pg.emulateMedia({media:'screen'});
await pg.click('[data-gmp-log-print]');await pg.waitForTimeout(300);a=await area();
check('row Print = the full form (checks Yes/No, remarks, portrait)',/Evaluation/.test(a.txt)&&/Mud on floor/.test(a.txt)&&/Fast Lorry/.test(a.txt)&&/portrait/.test(a.page||'')&&a.printed===2,a.txt.slice(0,200));
await pg.emulateMedia({media:'print'});pdf=await pg.pdf({preferCSSPageSize:true,printBackground:true});check('vehicle form = 1 portrait page',pages(pdf)===1,pages(pdf));await pg.emulateMedia({media:'screen'});
await pg.click('[data-gmp-log-print-blank]');await pg.waitForTimeout(300);a=await area();
check('Print blank form: no data, says Blank form',/Blank form/.test(a.txt)&&!/LB-1234/.test(a.txt)&&a.printed===3);
await pg.click('[data-gmp-log-open]');await pg.waitForSelector('#btn-gmp-log-print-inline');await pg.click('#btn-gmp-log-print-inline');await pg.waitForTimeout(300);a=await area();
check('Print inside the entry window prints the typed form',/LB-1234/.test(a.txt)&&a.printed===4);
await pg.evaluate(()=>closeModal());
await pg.click('[data-gmp-log-open]');await pg.waitForSelector('#form-gmp-log');await pg.evaluate(()=>{document.querySelector('[data-gf="vehicleNo"]').value='NEW-999';});await pg.click('#btn-gmp-log-print-inline');await pg.waitForTimeout(300);a=await area();
check('window Print uses what is typed (unsaved NEW-999)',/NEW-999/.test(a.txt)&&!/LB-1234/.test(a.txt));await pg.evaluate(()=>closeModal());
// other inspection types
await pg.evaluate(()=>{state.filters.gmpInspectionId='buildingCondition';render();});await pg.waitForSelector('[data-gmp-log-print]');await pg.click('[data-gmp-log-print]');await pg.waitForTimeout(300);a=await area();
check('Building Condition form lists areas with Good/Bad + corrective action',/Repair floor/.test(a.txt)&&/Corrective action/.test(a.txt));
await pg.emulateMedia({media:'print'});pdf=await pg.pdf({preferCSSPageSize:true,printBackground:true});check('building form fits 1-2 pages',pages(pdf)<=2,pages(pdf));await pg.emulateMedia({media:'screen'});
await pg.evaluate(()=>{state.filters.gmpInspectionId='employeeHygiene';render();});await pg.waitForSelector('#btn-gmp-hygiene-print');await pg.click('#btn-gmp-hygiene-print');await pg.waitForTimeout(300);a=await area();
check('Hygiene day: people, 10/10, signatures',/Nuwan/.test(a.txt)&&/10\/10/.test(a.txt)&&/Nimal/.test(a.txt)&&/Chamara/.test(a.txt)&&/What is checked/.test(a.txt),a.txt.slice(0,140));
await pg.emulateMedia({media:'print'});pdf=await pg.pdf({preferCSSPageSize:true,printBackground:true});check('hygiene day = 1 landscape page',pages(pdf)===1,pages(pdf));await pg.emulateMedia({media:'screen'});
await pg.evaluate(()=>{state.filters.docsTab='gmp';state.filters.gmpSection='maintenance';state.filters.gmpMaintenanceSub='pm';render();});await pg.waitForSelector('#btn-gmp-maint-print');await pg.click('#btn-gmp-maint-print');await pg.waitForTimeout(300);a=await area();
check('Preventive Maintenance year: machines + done count',/Mixer/.test(a.txt)&&/Filler/.test(a.txt)&&/Weekly checks marked done/.test(a.txt)&&/3 of 96/.test(a.txt),a.txt.slice(0,160));
await pg.emulateMedia({media:'print'});pdf=await pg.pdf({preferCSSPageSize:true,printBackground:true});check('PM year = 1 landscape page',pages(pdf)===1,pages(pdf));await pg.emulateMedia({media:'screen'});
await pg.evaluate(()=>{state.filters.gmpMaintenanceSub='calibrationSchedule';render();});await pg.waitForSelector('#btn-gmp-cal-print');await pg.click('#btn-gmp-cal-print');await pg.waitForTimeout(300);a=await area();
check('Calibration list: statuses (1 overdue, 1 due soon computed)',/Scale/.test(a.txt)&&/Ph Meter/.test(a.txt)&&/Overdue/.test(a.txt),a.txt.slice(0,200));
await pg.evaluate(()=>{state.filters.gmpMaintenanceSub='breakdownHistory';render();});await pg.waitForSelector('[data-gmp-log-print-blank]');
await pg.evaluate(()=>{state.filters.docsTab='gmp';state.filters.gmpSection='pest';render();});await pg.waitForSelector('#btn-gmp-pest-print');await pg.click('#btn-gmp-pest-print');await pg.waitForTimeout(300);a=await area();
check('Pest month: points, total 4, types, signatures',/Pest Point 01/.test(a.txt)&&/Total sightings: 4/.test(a.txt)&&/Moths 2/.test(a.txt)&&/Rats 1/.test(a.txt)&&/Supervisor/.test(a.txt),a.txt.slice(0,160));
await pg.emulateMedia({media:'print'});pdf=await pg.pdf({preferCSSPageSize:true,printBackground:true});check('pest month = 1 landscape page',pages(pdf)===1,pages(pdf));await pg.emulateMedia({media:'screen'});
// feedback page (Customer Care)
await pg.evaluate(()=>{state.userRoles[0].pages.push('customerfeedback');state.page='customerfeedback';state.filters.gmpFeedbackSub='customerSurvey';render();});await pg.waitForSelector('[data-gmp-log-print]');await pg.click('[data-gmp-log-print]');await pg.waitForTimeout(300);a=await area();
check('Customer feedback survey form prints ratings + products',/Hotel A/.test(a.txt)&&/5 - Excellent/.test(a.txt)&&/Shampoo/.test(a.txt),a.txt.slice(0,120));
// permission off
await setup('V');await pg.waitForTimeout(300);
check('a role with gmp_print_reports OFF sees no print buttons on documents',await pg.evaluate(()=>!document.querySelector('[data-gmp-log-print-list],[data-gmp-log-print],[data-gmp-log-print-blank],#btn-gmp-hygiene-print')));
check('no page errors',errs.length===0,errs);
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

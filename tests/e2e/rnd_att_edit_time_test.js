// R&D attendance: an Admin changes the date / time of a login or logout with the calendar + clock picker (owner, 2026-12-11).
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
await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=(m)=>{(window.__logs=window.__logs||[]).push(m);};window.__saveOk=true;window.save=async()=>window.__saveOk;
 state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','rnd'],permissions:{}},{name:'Sub Admin',status:'Active',pages:['dashboard','rnd'],permissions:{}},{name:'Granted',status:'Active',pages:['dashboard','rnd'],permissions:{rnd_edit_attendance_time:true,notes_access:false}}];
 state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
 state.rndChemists=[{id:'C1',name:'Sudath'}];
 const rec=(id,date,i,o)=>({id,chemistId:'C1',chemistName:'Sudath',date,loginAt:new Date(date+'T'+i+':00').toISOString(),logoutAt:o?new Date(date+'T'+o+':00').toISOString():''});
 state.rndAttendance=[rec('A1','2026-12-03','15:45'),rec('A2','2026-12-01','12:30','17:00'),rec('A3','2026-11-26','14:42')];
 state.filters.rndView='chemists';state.page='rnd';render();});
await pg.waitForTimeout(300);
const editBtn=pg.locator('[data-edit-rnd-att-time="A1"]:visible').first();
check(name+': Admin sees Edit time on a recent attendance row',await editBtn.isVisible());
await editBtn.click();await pg.waitForTimeout(300);
check(name+': the window shows the chemist, Login and Logout',await pg.evaluate(()=>/Change attendance time/.test(document.body.innerText)&&/Sudath/.test(document.body.innerText)&&/3:45 PM/.test(document.querySelector('.rae-row').innerText)));
// cancel the picker: nothing changes
await pg.click('[data-rae-pick="in"]');await pg.waitForTimeout(250);
check(name+': pressing Change opens the calendar + clock picker (the Notes one)',await pg.locator('.notes-dt-card').isVisible()&&await pg.locator('.notes-cal').isVisible());
await pg.click('#notes-dt-cancel');await pg.waitForTimeout(250);
check(name+': Cancel on the picker keeps the old time and the window',!(await pg.locator('.notes-dt-card').count())&&await pg.evaluate(()=>/3:45 PM/.test(document.querySelector('.rae-row').innerText)&&!!state._rndAttEdit));
// pick Dec 2, 3:15 PM
await pg.click('[data-rae-pick="in"]');await pg.waitForTimeout(250);
await pg.click('[data-dt-day="2"]');await pg.waitForTimeout(150);
await pg.click('[data-clock-num="3"]');await pg.waitForTimeout(150);
await pg.click('[data-clock-num="15"]');await pg.waitForTimeout(150);
await pg.click('[data-dt-ampm="PM"]');await pg.waitForTimeout(150);
await pg.screenshot({path:'/tmp/rae_'+name+'_picker.png'});
await pg.click('#notes-dt-ok');await pg.waitForTimeout(300);
const shown=await pg.evaluate(()=>document.querySelector('.rae-row').innerText.replace(/\s+/g,' '));
check(name+': OK puts the new login (Dec 2, 3:15 PM) into the window, nothing saved yet',/3:15 PM/.test(shown)&&/Dec 2/.test(shown)&&await pg.evaluate(()=>state.rndAttendance[0].date==='2026-12-03'),shown);
// logout set
await pg.click('[data-rae-pick="out"]');await pg.waitForTimeout(250);
await pg.click('[data-dt-day="2"]');await pg.waitForTimeout(100);await pg.click('[data-clock-num="5"]');await pg.waitForTimeout(100);await pg.click('[data-clock-num="30"]');await pg.waitForTimeout(100);await pg.click('[data-dt-ampm="PM"]');await pg.click('#notes-dt-ok');await pg.waitForTimeout(250);
check(name+': a logout can be set (5:30 PM)',await pg.evaluate(()=>/5:30 PM/.test(document.querySelectorAll('.rae-row')[1].innerText)));
// logout before login refused
await pg.click('[data-rae-pick="out"]');await pg.waitForTimeout(250);
await pg.click('[data-dt-day="2"]');await pg.waitForTimeout(100);await pg.click('[data-clock-num="1"]');await pg.waitForTimeout(100);await pg.click('[data-clock-num="0"]');await pg.waitForTimeout(100);await pg.click('[data-dt-ampm="PM"]');await pg.click('#notes-dt-ok');await pg.waitForTimeout(250);
await pg.click('#btn-rae-save');await pg.waitForTimeout(300);
check(name+': a logout before the login is refused and nothing is saved',await pg.evaluate(()=>!!document.getElementById('btn-rae-save')&&state.rndAttendance[0].date==='2026-12-03'));
// fix logout
await pg.click('[data-rae-pick="out"]');await pg.waitForTimeout(250);
await pg.click('[data-dt-day="2"]');await pg.waitForTimeout(100);await pg.click('[data-clock-num="5"]');await pg.waitForTimeout(100);await pg.click('[data-clock-num="30"]');await pg.waitForTimeout(100);await pg.click('[data-dt-ampm="PM"]');await pg.click('#notes-dt-ok');await pg.waitForTimeout(250);
// outside click keeps the window (form window)
await pg.mouse.click(4,4);await pg.waitForTimeout(250);
check(name+': an outside click keeps the window (Panel closing Rule)',await pg.evaluate(()=>!!document.getElementById('btn-rae-save')));
await pg.click('#btn-rae-save');await pg.waitForTimeout(400);
const rec=await pg.evaluate(()=>{const a=state.rndAttendance.find(x=>x.id==='A1');return {date:a.date,in:new Date(a.loginAt).getHours()+':'+new Date(a.loginAt).getMinutes(),out:new Date(a.logoutAt).getHours()+':'+new Date(a.logoutAt).getMinutes(),by:a.editedBy,log:(window.__logs||[]).slice(-1)[0]};});
check(name+': Save writes the day, login and logout, who edited, and logs it',rec.date==='2026-12-02'&&rec.in==='15:15'&&rec.out==='17:30'&&rec.by==='Vihanga'&&/Changed the attendance of Sudath/.test(rec.log||''),rec);
check(name+': the window closed and the list shows the new day',await pg.evaluate(()=>!document.getElementById('btn-rae-save')&&/2026-12-02/.test(document.body.innerText)));
// duplicate day refused: move A3 onto Dec 1 (A2 is there)
await pg.locator('[data-edit-rnd-att-time="A3"]:visible').first().click();await pg.waitForTimeout(250);
await pg.click('[data-rae-pick="in"]');await pg.waitForTimeout(250);
await pg.evaluate(()=>{}); 
// go to December
await pg.click('[data-dt-month="1"]');await pg.waitForTimeout(150);await pg.click('[data-dt-day="1"]');await pg.waitForTimeout(100);await pg.click('[data-clock-num="9"]');await pg.waitForTimeout(100);await pg.click('[data-clock-num="0"]');await pg.waitForTimeout(100);await pg.click('[data-dt-ampm="AM"]');await pg.click('#notes-dt-ok');await pg.waitForTimeout(250);
await pg.click('#btn-rae-save');await pg.waitForTimeout(300);
check(name+': moving onto a day that chemist already has a record on is refused',await pg.evaluate(()=>state.rndAttendance.find(x=>x.id==='A3').date==='2026-11-26'&&!!document.getElementById('btn-rae-save')));
// clear logout on A2
await pg.evaluate(()=>closeModal());await pg.waitForTimeout(200);
await pg.locator('[data-edit-rnd-att-time="A2"]:visible').first().click();await pg.waitForTimeout(250);
await pg.click('[data-rae-clear="out"]');await pg.waitForTimeout(200);await pg.click('#btn-rae-save');await pg.waitForTimeout(300);
check(name+': No logout clears the logout',await pg.evaluate(()=>!state.rndAttendance.find(x=>x.id==='A2').logoutAt));
// failed save rolls back
await pg.evaluate(()=>{window.__saveOk=false;window.__editedAtBefore=state.rndAttendance.find(x=>x.id==='A2').editedAt;});
await pg.locator('[data-edit-rnd-att-time="A2"]:visible').first().click();await pg.waitForTimeout(250);
await pg.click('[data-rae-pick="out"]');await pg.waitForTimeout(250);await pg.click('[data-dt-day="1"]');await pg.waitForTimeout(100);await pg.click('[data-clock-num="6"]');await pg.waitForTimeout(100);await pg.click('[data-clock-num="0"]');await pg.waitForTimeout(100);await pg.click('[data-dt-ampm="PM"]');await pg.click('#notes-dt-ok');await pg.waitForTimeout(250);
await pg.click('#btn-rae-save');await pg.waitForTimeout(400);
check(name+': a failed save puts the old values back',await pg.evaluate(()=>!state.rndAttendance.find(x=>x.id==='A2').logoutAt&&state.rndAttendance.find(x=>x.id==='A2').editedAt===window.__editedAtBefore));
await pg.evaluate(()=>{window.__saveOk=true;});
// permission
await pg.evaluate(()=>{state.session={name:'S',role:'Sub Admin',staffName:'S'};render();});await pg.waitForTimeout(250);
check(name+': Sub Admin has no Edit time by default (Admin only)',(await pg.locator('[data-edit-rnd-att-time]').count())===0);
await pg.evaluate(()=>{state.session={name:'G',role:'Granted',staffName:'G'};render();});await pg.waitForTimeout(250);
check(name+': a role switched on gets it',(await pg.locator('[data-edit-rnd-att-time]:visible').count())>0);
await pg.locator('[data-edit-rnd-att-time]:visible').first().click();await pg.waitForTimeout(250);
await pg.click('[data-rae-pick="in"]');await pg.waitForTimeout(250);
check(name+': the picker also opens for a role with Notes switched off',await pg.locator('.notes-dt-card').isVisible());
await pg.click('#notes-dt-cancel');await pg.waitForTimeout(200);
check(name+': no JS errors',errs.length===0,errs);
await ctx.close();}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

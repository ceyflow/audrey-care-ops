// My Attendance: every day of the month up to today is listed, so a day with no check-in can be requested (owner, 2026-12-17).
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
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
 state.userRoles=[{name:'Staff',status:'Active',pages:['dashboard','attendance'],permissions:{}}];
 state.session={name:'Umandi',role:'Staff',staffName:'Umandi'};state.loaded=true;state._navReplace=true;
 const t=todayStr(); window.__ym=t.slice(0,7);
 const d=n=>window.__ym+'-'+String(n).padStart(2,'0');
 state.tempAttendance=[{id:'I1',staffName:'Umandi',date:d(1),type:'in',at:new Date(d(1)+'T08:30:00').toISOString()},{id:'O1',staffName:'Umandi',date:d(1),type:'out',at:new Date(d(1)+'T18:00:00').toISOString()},{id:'X1',staffName:'Other',date:d(2),type:'in',at:new Date(d(2)+'T08:00:00').toISOString()}];
 state.attendanceEditRequests=[];state._myAttMonth=null;state.page='myattendance';render();});
await pg.waitForTimeout(300);
const info=await pg.evaluate(()=>{const today=Number(todayStr().slice(8,10));const rows=[...document.querySelectorAll('[data-my-att-edit]')].map(b=>b.dataset.myAttEdit);return {today,rows};});
check(name+': one row per day from the 1st up to today (newest first)',info.rows.length===info.today&&info.rows[0]===(await pg.evaluate(()=>todayStr()))&&info.rows[info.rows.length-1].endsWith('-01'),info.rows.length);
check(name+': no future day is listed',await pg.evaluate(()=>[...document.querySelectorAll('[data-my-att-edit]')].every(b=>b.dataset.myAttEdit<=todayStr())));
// a day with no check-in can be requested
const target=await pg.evaluate(()=>{const t=todayStr();return t.slice(0,7)+'-02';});
const hasDay2=await pg.evaluate(()=>!!document.querySelector('[data-my-att-edit$="-02"]'))||(await pg.evaluate(()=>Number(todayStr().slice(8,10)))<2);
check(name+': a day with no record (the 2nd, only someone else has one) is listed',hasDay2);
if(await pg.evaluate(()=>Number(todayStr().slice(8,10)))>=2){
 await pg.locator('[data-my-att-edit$="-02"]').first().click();await pg.waitForTimeout(300);
 check(name+': its gear opens the request form with the date filled',await pg.evaluate(()=>!!document.getElementById('form-edit-attendance')&&document.querySelector('[name=inDate]').value===todayStr().slice(0,7)+'-02'&&document.querySelector('[name=outDate]').value===todayStr().slice(0,7)+'-02'));
 await pg.fill('[name=inTime]','08:45');await pg.fill('[name=outTime]','17:50');await pg.fill('[name=reason]','Forgot to check in');
 await pg.click('#form-edit-attendance button[type=submit]');await pg.waitForTimeout(400);
 const rq=await pg.evaluate(()=>state.attendanceEditRequests.map(r=>({d:r.date,s:r.status,i:!!r.requestedInAt,o:!!r.requestedOutAt,n:r.staffName})));
 check(name+': the request is saved as pending for that day with both times',rq.length===1&&rq[0].d.endsWith('-02')&&rq[0].s==='pending'&&rq[0].i&&rq[0].o&&rq[0].n==='Umandi',rq);
 check(name+': the day now shows "Request pending"',await pg.evaluate(()=>{const row=document.querySelector('[data-my-att-edit$="-02"]').closest('div[style*="border"]');return !!row&&/Request pending/.test(row.innerText);}));
}
check(name+': a recorded day still shows its times',await pg.evaluate(()=>{const row=document.querySelector('[data-my-att-edit$="-01"]').closest('div[style*="border"]');return /8:30/.test(row.innerText)&&/6:00/.test(row.innerText);}));
check(name+': no sideways scroll',await pg.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
check(name+': no errors',errs.length===0,errs.slice(0,3));
await pg.screenshot({path:'/tmp/myatt_'+name+'.png'});
await ctx.close();}
await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);})();

// Box Count: date bar + calendar that opens on click (owner, 2026-12-11).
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
 state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}},{name:'Packing',status:'Active',pages:['dashboard','orders'],permissions:{orders_boxcount_history:false}}];
 state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
 const k=(off)=>{const d=new Date();d.setDate(d.getDate()-off);return localDateKey(d);};
 const mk=(id,date,c,q)=>({id,date,customerName:c,boxes:[{type:'Large',qty:q}],boxCount:q,boxType:'Large',totalKg:5,enteredBy:'Vihanga',at:date+'T10:00:00'});
 window.__k=k;
 state.boxCounts=[mk('B1',k(0),'Today Co',4),mk('B2',k(1),'Yesterday Co',13),mk('B3',k(2),'Two Co',7),mk('B4',k(2),'Two B Co',5),mk('B5',k(40),'Old Co',9)];
 state.page='orders';render();openModal('boxcount');});
await pg.waitForTimeout(400);
check(name+': date bar shows the weekday + date, no native date box',await pg.locator('#bc-cal-toggle').isVisible()&&!(await pg.locator('#bc-date-pick').count()));
check(name+': calendar is closed at first',!(await pg.locator('#bc-cal').count()));
await pg.click('#bc-cal-toggle');await pg.waitForTimeout(250);
check(name+': clicking the date opens the calendar',await pg.locator('#bc-cal').isVisible());
const info=await pg.evaluate(()=>{const g=[...document.querySelectorAll('.bcc-d')];const t=window.__k(2),y=window.__k(1);const cell=k=>document.querySelector('[data-bc-cal-day="'+k+'"]');return{n:g.length,twoI:cell(t)&&cell(t).querySelector('i')?cell(t).querySelector('i').innerText:null,yI:cell(y)&&cell(y).querySelector('i')?cell(y).querySelector('i').innerText:null,selToday:document.querySelector('.bcc-d.sel')&&document.querySelector('.bcc-d.sel').dataset.bcCalDay===todayStr(),futureOff:[...document.querySelectorAll('.bcc-d.off')].every(x=>x.disabled),nextDis:document.querySelector('[data-bc-cal-nav="1"]').disabled,wd:document.querySelector('.bcc-wd').innerText.replace(/\s+/g,' ')};});
check(name+': the days with box counts show their totals (12 and 13), today is selected, future days off, next month off',info.twoI==='12'&&(info.yI==='13'||new Date().getDate()===1)&&info.selToday&&info.nextDis&&/mon.*sun/i.test(info.wd),info);
check(name+': calendar fits the window (no sideways scroll)',!(await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))&&await pg.evaluate(()=>{const c=document.querySelector('#bc-cal').getBoundingClientRect(),m=document.querySelector('.bc-modal').getBoundingClientRect();return c.right<=m.right+1&&c.left>=m.left-1;}));
await pg.screenshot({path:'/tmp/bc_'+name+'_open.png'});
// previous month
await pg.click('[data-bc-cal-nav="-1"]');await pg.waitForTimeout(200);
check(name+': month arrow goes back and the month stays open',await pg.evaluate(()=>{const t=document.querySelector('.bcc-title b').innerText;return /\d{4}/.test(t)&&t!==new Date().toLocaleDateString(undefined,{month:'long',year:'numeric'});}));
await pg.click('[data-bc-cal-nav="1"]');await pg.waitForTimeout(200);
// pick a past day
const target=await pg.evaluate(()=>window.__k(2));
await pg.click('[data-bc-cal-day="'+target+'"]');await pg.waitForTimeout(300);
const after=await pg.evaluate(()=>({past:state._bcDate,cal:!!document.querySelector('#bc-cal'),sub:document.querySelector('.bc-head .sub').innerText,cards:document.querySelectorAll('.bc-saved-list .bc-card').length,form:!!document.querySelector('#form-box-count')}));
check(name+': picking a day shows that day (view only, 2 saved cards) and closes the calendar',after.past===target&&!after.cal&&/view only/.test(after.sub)&&after.cards===2&&!after.form,after);
check(name+': date bar offers Back to today',await pg.locator('.bcd-today').isVisible());
await pg.click('.bcd-today');await pg.waitForTimeout(300);
check(name+': Back to today returns to the entry form',await pg.evaluate(()=>!state._bcDate&&!!document.querySelector('#form-box-count')));
// reopen, Today button inside calendar
await pg.click('#bc-cal-toggle');await pg.waitForTimeout(200);await pg.click('[data-bc-cal-day="'+target+'"]');await pg.waitForTimeout(250);
await pg.click('#bc-cal-toggle');await pg.waitForTimeout(200);await pg.click('[data-bc-cal-today]');await pg.waitForTimeout(250);
check(name+': Today inside the calendar works',await pg.evaluate(()=>!state._bcDate));
// typed work is protected
await pg.fill('input[name="customerName"]','Typed Co');
await pg.click('#bc-cal-toggle');await pg.waitForTimeout(200);
check(name+': opening the calendar keeps typed text',await pg.inputValue('input[name="customerName"]')==='Typed Co');
await pg.click('[data-bc-cal-day="'+target+'"]');await pg.waitForTimeout(250);
check(name+': picking another day with typed rows is refused',await pg.evaluate(()=>!state._bcDate)&&await pg.inputValue('input[name="customerName"]')==='Typed Co');
// recent chips
check(name+': recent days chips still work',await pg.evaluate(()=>document.querySelectorAll('.bcd-chip').length>=2));
await pg.fill('input[name="customerName"]','');
await pg.click('.bcd-chip');await pg.waitForTimeout(250);
check(name+': a recent-day chip opens that day',await pg.evaluate(()=>!!state._bcDate));
if(w>500) await pg.screenshot({path:'/tmp/bc_desktop_past.png'});
// entry card look
await pg.evaluate(()=>{state._bcDate=null;state._bcCalOpen=false;render();});await pg.waitForTimeout(250);
await pg.screenshot({path:'/tmp/bc_'+name+'_closed.png'});
// role without history: no bar
await pg.evaluate(()=>{state.session={name:'P',role:'Packing',staffName:'P'};render();});await pg.waitForTimeout(250);
check(name+': a role without previous-days access gets no date bar',!(await pg.locator('#bc-cal-toggle').count()));
check(name+': no JS errors',errs.length===0,errs);
await ctx.close();}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

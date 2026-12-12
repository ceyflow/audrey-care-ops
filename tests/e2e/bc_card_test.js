const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..'), OUT='/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/bccard';fs.mkdirSync(OUT,{recursive:true});
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.png')?'image/png':'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const [w,h,name,role] of [[1280,720,'desktop Admin','Admin'],[390,844,'phone Admin','Admin']]){
const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:w<500,isMobile:w<500,deviceScaleFactor:2});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.__saved=0;window.save=async()=>{window.__saved++;return true};
 state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'packing'};state.loaded=true;state._navReplace=true;state.deliveryLines=[{key:'AC',label:'AC'}];state.orders=[];
 const d=todayStr(),t=m=>new Date(Date.now()-m*60000).toISOString();
 state.boxCounts=[
  {id:'B1',date:d,customerName:'kamali',boxes:[{type:'Large',qty:1},{type:'Medium',qty:1}],boxCount:2,boxType:'x',totalKg:5,enteredBy:'packing',at:t(5),ackedByAdmin:true},
  {id:'B2',date:d,customerName:'dutch point',boxes:[{type:'Small',qty:1}],boxCount:1,boxType:'Small',totalKg:2,enteredBy:'packing',at:t(6),ackedByAdmin:true},
  {id:'B3',date:d,customerName:'Sunliya Resort and Spa Hotel Colombo',boxes:[{type:'Large',qty:3},{type:'Soap',qty:1},{type:'Sample',qty:2}],boxCount:6,boxType:'x',totalKg:45.5,enteredBy:'Rumesh',at:t(7),ackedByAdmin:true},
  {id:'B4',date:d,customerName:'cash customer',boxes:[{type:'Sample',qty:1}],boxCount:1,boxType:'Sample',enteredBy:'packing',at:t(8),ackedByAdmin:true}];
 state.page='orders';render();openModal('boxcount');});
await pg.waitForTimeout(500);
const m=await pg.evaluate(()=>{const cs=[...document.querySelectorAll('.bc-saved .bc-card')];const nm=cs.map(c=>c.querySelector('.bc2-name'));const fs=e=>parseFloat(getComputedStyle(e).fontSize);return {n:cs.length,nameFs:fs(nm[0]),kgFs:fs(cs[0].querySelector('.bc2-kg b')),pillFs:fs(cs[0].querySelector('.bc-pill')),h:Math.round(cs[0].getBoundingClientRect().height),dotsTop:cs.every(c=>{const d=c.querySelector('.bc2-dots').getBoundingClientRect(),r=c.getBoundingClientRect();return d.right<=r.right&&d.top-r.top<22&&r.right-d.right<20}),dotsRight:cs.every(c=>{const d=c.querySelector('.bc2-dots').getBoundingClientRect(),r=c.getBoundingClientRect();return r.right-d.right<20}),boxTexts:cs.map(c=>c.querySelector('.bc2-bx').textContent.trim()),noMeta:!/packing ·|Rumesh ·/.test(document.querySelector('.bc-saved-list').innerText),kgTexts:cs.map(c=>c.querySelector('.bc2-kg').innerText.replace(/\s+/g,' ')),popHidden:[...document.querySelectorAll('.bc2-pop')].every(p=>p.hidden),truncOk:nm[2].scrollWidth>=nm[2].clientWidth,sideways:document.documentElement.scrollWidth>innerWidth+1};});
if(/desktop/.test(name)) check(name+': 4 one-line rows (PC): name 15px, kg 16px, chips 12px, each row shows its total boxes next to the kg',m.n===4&&m.nameFs===15&&m.kgFs===16&&m.pillFs===12&&m.h<80&&m.boxTexts.every(x=>/^\d+ box(es)?$/.test(x)),m);
 else check(name+': 4 cards, name 17px, kg 22px, chips 13.5px, cards compact',m.n===4&&m.nameFs===17&&m.kgFs===22&&m.pillFs===13.5&&m.h<100,m);
if(/desktop/.test(name)) check(name+': the 3 dots sit at the right end of every row',m.dotsRight); else check(name+': 3 dots sit in the upper right corner of every card',m.dotsTop);
check(name+': who/when text is gone from the card face; kg shown, missing kg shows a dash',m.noMeta&&m.kgTexts[0]==='5 kg'&&m.kgTexts[2]==='45.5 kg'&&m.kgTexts[3]==='– kg',m.kgTexts);
check(name+': menus start closed, no sideways overflow',m.popHidden&&!m.sideways);
await pg.screenshot({path:`${OUT}/${name.replace(/\W+/g,'_')}-cards.png`});
// open menu
await pg.click('[data-bc-menu="B3"]');await pg.waitForTimeout(200);
const o=await pg.evaluate(()=>{const p=document.querySelector('.bc2-pop-portal');const items=p?[...p.querySelectorAll('button')].map(x=>x.innerText.trim()):[];const r=p&&p.getBoundingClientRect();return {open:!!p&&!p.hidden,items,inView:r&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,expanded:document.querySelector('[data-bc-menu="B3"]').getAttribute('aria-expanded'),parentIsBody:p&&p.parentElement===document.body,infoHidden:p&&p.querySelector('.bc2-info').hidden};});
check(name+': 3 dots opens Info / Edit / Delete, fully on screen',o.open&&o.items.join('|')==='Info|Edit|Delete'&&o.inView&&o.expanded==='true'&&o.infoHidden,o);
await pg.click('.bc2-pop-portal [data-bc-info]');await pg.waitForTimeout(150);
const inf=await pg.evaluate(()=>{const i=document.querySelector('.bc2-pop-portal .bc2-info');return {vis:!i.hidden,text:i.innerText.replace(/\s+/g,' ')}});
check(name+': Info shows who saved it and when',inf.vis&&/Saved by Rumesh/.test(inf.text)&&/\d/.test(inf.text),inf);
await pg.screenshot({path:`${OUT}/${name.replace(/\W+/g,'_')}-menu.png`});
// outside click closes
await pg.mouse.click(5,5);await pg.waitForTimeout(200);
check(name+': an outside click closes the menu, the Box Count window stays',await pg.evaluate(()=>!document.querySelector('.bc2-pop-portal')&&!!document.querySelector('.bc-modal')&&document.querySelector('[data-bc-menu="B3"]').getAttribute('aria-expanded')==='false'));
// Escape
await pg.click('[data-bc-menu="B1"]');await pg.keyboard.press('Escape');await pg.waitForTimeout(150);
check(name+': Escape closes the menu',await pg.evaluate(()=>!document.querySelector('.bc2-pop-portal')));
// opening another closes first
await pg.click('[data-bc-menu="B1"]');await pg.waitForTimeout(100);await pg.evaluate(()=>document.querySelector('[data-bc-menu="B2"]').click());await pg.waitForTimeout(150);   // (B1's open menu now lies over B2's dots in the one-column PC list, so press B2's button from the page)
check(name+': only one menu open at a time',await pg.evaluate(()=>document.querySelectorAll('.bc2-pop-portal').length===1&&document.querySelector('.bc2-pop-portal').dataset.bcPop==='B2'));
await pg.keyboard.press('Escape');await pg.waitForTimeout(100);
// Edit
await pg.click('[data-bc-menu="B2"]');await pg.waitForTimeout(100);await pg.click('.bc2-pop-portal [data-edit-box-count]');await pg.waitForTimeout(400);
check(name+': Edit (from the menu) opens the edit card and closes the menu',await pg.evaluate(()=>!!document.querySelector('[data-box-count-edit-row="B2"]')&&!document.querySelector('.bc2-pop-portal')));
await pg.evaluate(()=>document.querySelector('[data-cancel-box-count-edit]').click());await pg.waitForTimeout(250);
// Delete
await pg.click('[data-bc-menu="B4"]');await pg.waitForTimeout(100);await pg.click('.bc2-pop-portal [data-delete-box-count]');await pg.waitForTimeout(300);
check(name+': Delete (from the menu) opens the question',await pg.evaluate(()=>!!document.getElementById('btn-confirm-action')&&!document.querySelector('.bc2-pop-portal')));
await pg.evaluate(()=>document.getElementById('btn-cancel-confirm-action').click());await pg.waitForTimeout(300);
check(name+': Cancel on the delete question removes nothing (Delete itself needs the password)',await pg.evaluate(()=>state.boxCounts.length===4&&!!state.boxCounts.find(x=>x.id==='B4')));
await pg.evaluate(()=>{if(!document.querySelector('.bc-modal')){openModal('boxcount');}});await pg.waitForTimeout(300);
// redraw while a menu is open leaves no orphan on body
await pg.evaluate(()=>{const b=document.querySelector('[data-bc-menu="B1"]');b.click();});await pg.waitForTimeout(100);
await pg.evaluate(()=>render());await pg.waitForTimeout(300);
check(name+': a redraw with a menu open leaves no stray menu behind',await pg.evaluate(()=>document.querySelectorAll('.bc2-pop-portal').length===0));
// previous day (read only): dots with Info only
await pg.evaluate(()=>{state.boxCounts.push({id:'P1',date:'2026-12-03',customerName:'old day',boxes:[{type:'Small',qty:2}],boxCount:2,boxType:'Small',totalKg:3,enteredBy:'packing',at:'2026-12-03T10:00:00.000Z',ackedByAdmin:true});state._bcDate='2026-12-03';render();});await pg.waitForTimeout(400);
const ro=await pg.evaluate(()=>{const c=document.querySelector('.bc-saved .bc-card');const pop=c&&c.querySelector('.bc2-pop');return {has:!!c,items:pop?[...pop.querySelectorAll('button')].map(x=>x.dataset.bcInfo?'Info':(x.dataset.editBoxCount?'Edit':'Delete')):[],name:c&&c.querySelector('.bc2-name').innerText};});
check(name+': a previous day is view only (Info, no Edit / Delete)',ro.has&&ro.items.join()==='Info',ro);
check(name+': no page errors',errs.length===0,errs);
await ctx.close();}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

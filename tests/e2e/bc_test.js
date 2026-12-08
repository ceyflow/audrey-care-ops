const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const [w,h,name] of [[1280,900,'desktop'],[390,844,'phone']]){
const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:w<500,isMobile:w<500,deviceScaleFactor:2});const pg=await ctx.newPage();const errs=[];
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|favicon/i.test(m.text()))errs.push(m.text())});
await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
 state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'packing'};state.loaded=true;state._navReplace=true;
 state.deliveryLines=[{key:'AC',label:'AC'}];state.orders=[];
 const d=todayStr(),t=h=>new Date(Date.now()-h*60000).toISOString();
 state.boxCounts=[
  {id:'B1',date:d,customerName:'danidu',boxes:[{type:'Small',qty:2}],boxCount:2,boxType:'Small',totalKg:7,enteredBy:'packing',at:t(5),ackedByAdmin:true},
  {id:'B2',date:d,customerName:'ceylon healing',boxes:[{type:'Medium',qty:1}],boxCount:1,boxType:'Medium',totalKg:10,enteredBy:'packing',at:t(6),ackedByAdmin:true},
  {id:'B3',date:d,customerName:'turbo',boxes:[{type:'Large',qty:3},{type:'Soap',qty:1}],boxCount:4,boxType:'Large 3, Soap 1',totalKg:45,enteredBy:'packing',at:t(7),ackedByAdmin:true},
  {id:'B4',date:d,customerName:'old style entry',boxType:'Small',boxCount:1,enteredBy:'packing',at:t(8),ackedByAdmin:true}];
 state.page='orders';render();openModal('boxcount');});
await pg.waitForTimeout(500);
const info=await pg.evaluate(()=>({hero:document.querySelector('.bc-hero-n b')&&document.querySelector('.bc-hero-n b').innerText,heroTypes:[...document.querySelectorAll('.bc-hero-t')].map(x=>x.innerText.replace(/\s+/g,' ')),rows:document.querySelectorAll('.bc-saved .bc-card').length,pills:[...document.querySelectorAll('.bc-saved .bc-card')].map(c=>[...c.querySelectorAll('.bc-pill')].map(p=>p.innerText.replace(/\s+/g,' ').trim()).join('+')),kg:[...document.querySelectorAll('.bc-kg-chip')].map(x=>x.innerText),acts:document.querySelectorAll('[data-edit-box-count],[data-delete-box-count]').length,hs:document.documentElement.scrollWidth>innerWidth+1}));
check(name+': hero shows the day total (8 boxes) and a tile per type present',info.hero==='8'&&info.heroTypes.length===4&&/3 Large/.test(info.heroTypes.join())&&/1 Soap/.test(info.heroTypes.join()),info);
check(name+': 4 rows, type chips beside the name, kg chip, old-style entry still readable',info.rows===4&&info.pills.join('|')==='2 Small|1 Medium|3 Large+1 Soap|1 Small'&&info.kg.join()==='7 kg,10 kg,45 kg',info);
check(name+': edit + delete buttons present on every row, nothing sideways',info.acts===8&&!info.hs);
// colours differ per type
check(name+': each type has its own colour',await pg.evaluate(()=>{const c=t=>getComputedStyle([...document.querySelectorAll('.bc-saved .bc-pill')].find(p=>p.textContent.includes(t))).backgroundColor;return new Set(['Large','Medium','Small','Soap'].map(c)).size===4}));
// edit flow
await pg.evaluate(()=>document.querySelector('[data-edit-box-count="B1"]').click());await pg.waitForTimeout(300);
check(name+': Edit still opens the edit card',await pg.evaluate(()=>!!document.querySelector('[data-box-count-edit-row="B1"]')));
await pg.evaluate(()=>document.querySelector('[data-cancel-box-count-edit]').click());await pg.waitForTimeout(200);
// select all + delete selected
await pg.evaluate(()=>document.getElementById('chk-box-count-select-all').click());await pg.waitForTimeout(200);
check(name+': Select all ticks the rows and shows Delete selected',await pg.evaluate(()=>document.querySelectorAll('.bc-saved .bc-card.sel').length===4&&!!document.getElementById('btn-box-count-delete-selected')));
await pg.evaluate(()=>document.getElementById('chk-box-count-select-all').click());await pg.waitForTimeout(200);
// single delete
await pg.evaluate(()=>document.querySelector('[data-delete-box-count="B2"]').click());await pg.waitForTimeout(300);
check(name+': Delete opens the question',await pg.evaluate(()=>/Delete/.test(document.body.innerText)&&!!document.getElementById('btn-confirm-action')));
await pg.evaluate(()=>document.getElementById('btn-cancel-confirm-action').click());await pg.waitForTimeout(300);
{const el=await pg.$('.bc-saved');await el.scrollIntoViewIfNeeded();await el.screenshot({path:`bc_${name}.png`});}
// previous day view still works for history
check(name+': no JS errors',errs.length===0,errs);
await ctx.close();}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

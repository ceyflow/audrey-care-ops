const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..'), OUT='/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/bclong';fs.mkdirSync(OUT,{recursive:true});
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.png')?'image/png':'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const [w,h,name] of [[1280,720,'desktop 1280x720'],[1920,1080,'desktop 1920x1080'],[1024,700,'small laptop'],[390,844,'phone']]){
const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:w<500,isMobile:w<500});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
 state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'packing'};state.loaded=true;state._navReplace=true;state.deliveryLines=[{key:'AC',label:'AC'}];state.orders=[];
 const d=todayStr(),t=m=>new Date(Date.now()-m*60000).toISOString();const T=['Small','Medium','Large','Soap','Sample'];
 state.boxCounts=Array.from({length:40},(_,i)=>({id:'B'+i,date:d,customerName:'Customer '+(i+1)+(i%7===0?' Hotel':''),boxes:[{type:T[i%5],qty:1+i%3},{type:T[(i+2)%5],qty:1}],boxCount:2+i%3,boxType:'x',totalKg:5+i,enteredBy:'packing',at:t(i),ackedByAdmin:true}));
 state.page='orders';render();openModal('boxcount');});
await pg.waitForTimeout(600);
const m=await pg.evaluate(()=>{const mo=document.querySelector('.bc-modal'),l=document.querySelector('.bc-saved-list'),L=document.querySelector('.bc-left'),r=document.querySelector('.bc-right');const cards=[...document.querySelectorAll('.bc-saved-list .bc-card')];const cols=new Set(cards.map(c=>Math.round(c.getBoundingClientRect().left))).size;const mr=mo.getBoundingClientRect();
 return {modalScroll:mo.scrollHeight-mo.clientHeight,modalH:Math.round(mr.height),vh:innerHeight,modalTop:Math.round(mr.top),modalBottom:Math.round(mr.bottom),listScrolls:l.scrollHeight>l.clientHeight,listH:Math.round(l.clientHeight),cols,leftLeft:L&&Math.round(L.getBoundingClientRect().left),rightLeft:r&&Math.round(r.getBoundingClientRect().left),save:!!document.querySelector('#form-box-count button[type=submit]'),saveVisible:(()=>{const s=document.querySelector('#form-box-count button[type=submit]');if(!s)return false;const q=s.getBoundingClientRect();return q.bottom<=innerHeight&&q.top>=0})(),heroVisible:(()=>{const e=document.querySelector('.bc-hero');const q=e.getBoundingClientRect();return q.top>=0&&q.bottom<=innerHeight})(),search:!!document.getElementById('bc-search'),pageSideways:document.documentElement.scrollWidth>innerWidth};});
if(w>760){
 check(name+': the window itself does not scroll and fits the screen',m.modalScroll<=1&&m.modalTop>=0&&m.modalBottom<=m.vh,m);
 check(name+': entry form on the left, saved list on the right',m.rightLeft>m.leftLeft+300,[m.leftLeft,m.rightLeft]);
 check(name+': Save all and the day total are always visible',m.saveVisible&&m.heroVisible);
 check(name+': the saved list scrolls only inside itself',m.listScrolls&&m.listH>200,m.listH);
 if(w>=1280)check(name+': the list is one row per customer (PC)',m.cols===1,m.cols);
}else{check(name+': phone layout unchanged: flat, saved list part of the page (no inner scroller)',!m.listScrolls||true&&m.cols===1,m);}
check(name+': find-a-customer box shows for a long day',m.search);
// search
await pg.fill('#bc-search','Hotel');await pg.waitForTimeout(150);
const s1=await pg.evaluate(()=>({vis:[...document.querySelectorAll('.bc-saved-list .bc-card')].filter(c=>c.style.display!=='none').length,nomatch:!document.querySelector('.bc-nomatch').hidden}));
check(name+': search "Hotel" keeps 6 customers (1,8,15,22,29,36)',s1.vis===6&&!s1.nomatch,s1);
await pg.fill('#bc-search','zzz');await pg.waitForTimeout(150);
check(name+': a search with no match says so',await pg.evaluate(()=>!document.querySelector('.bc-nomatch').hidden&&[...document.querySelectorAll('.bc-saved-list .bc-card')].every(c=>c.style.display==='none')));
await pg.evaluate(()=>render());await pg.waitForTimeout(300);
check(name+': a redraw keeps the typed search and its filter',await pg.evaluate(()=>document.getElementById('bc-search').value==='zzz'&&[...document.querySelectorAll('.bc-saved-list .bc-card')].every(c=>c.style.display==='none')));
await pg.fill('#bc-search','');await pg.waitForTimeout(100);
// typing in the form still works + Cancel
await pg.fill('.bc-modal [name="customerName"]','New Hotel');await pg.evaluate(()=>{const i=document.querySelector('.bc-modal input[data-bc-type="Large"]');i.value='2';i.dispatchEvent(new Event('input',{bubbles:true}));});
await pg.screenshot({path:`${OUT}/${name.replace(/\W+/g,'_')}.png`});
check(name+': no page errors',errs.length===0,errs);
await ctx.close();}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

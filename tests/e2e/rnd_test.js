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
 state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','rnd'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
 const now=new Date().toISOString();const mk=(i,n,st,o)=>({id:'P'+i,name:n,stage:st,outcome:o||'',createdAt:now,history:[],log:[]});
 state.rndProjects=[mk(1,'Aloe Gel',1),mk(2,'Hand Wash Lime',2),mk(3,'Shampoo Mint',3),mk(4,'Conditioner Rose',3),mk(5,'Body Wash Oud',3,'success'),mk(6,'Sanitizer X',3,'quarantined')];
 state.rndChemists=[];state.filters.rndView='board';state.page='rnd';render();});
await pg.waitForTimeout(300);
const vis=sel=>pg.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>e.offsetParent!==null).map(e=>e.innerText.replace(/\s+/g,' ').trim()),sel);
const sel='.rnd-outcome-label[data-rnd-outcome-view]';
const go=async k=>{ if(w>500){ await pg.click(`${sel}[data-rnd-outcome-view="${k}"]`); } else if(k==='all'){ await pg.click('.rnd-m-stage[data-rnd-outcome-view="all"]'); } else { await pg.click('#btn-rnd-m-dots'); await pg.waitForTimeout(150); await pg.click(`.rnd-m-row[data-rnd-outcome-view="${k}"]`); } await pg.waitForTimeout(300); };
const getChips=async()=>{ if(w>500) return vis(sel); const st=await vis('.rnd-m-stage[data-rnd-outcome-view="all"]'); await pg.click('#btn-rnd-m-dots'); await pg.waitForTimeout(150); const rows=await vis('.rnd-m-row'); await pg.click('#rnd-m-bg'); await pg.waitForTimeout(150); return [...st.map(x=>x.replace(/^(\d+) Completed$/,'Completed · $1')),...rows.map(x=>x.replace(/^\W*(\S.*?) (\d+)$/,'$1 · $2'))]; };

let chips=await getChips();
check(name+': Completed (4), Success, Quarantined and Not set (2) are all reachable',chips.length===4&&/Completed/.test(chips[0])&&/4/.test(chips[0])&&/not set/i.test(chips[3])&&/2/.test(chips[3]),chips);
await go('unset');
let cards=await pg.evaluate(()=>[...document.querySelectorAll('.card[data-rnd]')].map(c=>c.innerText.replace(/\s+/g,' ')));
check(name+': Not set shows the 2 products moved from Review without an outcome',cards.length===2&&cards.every(c=>/Outcome not set/.test(c))&&cards.some(c=>/Shampoo Mint/.test(c)),cards);
await go('all');
cards=await pg.evaluate(()=>[...document.querySelectorAll('.card[data-rnd]')].map(c=>c.innerText.replace(/\s+/g,' ')));
check(name+': Completed shows all 4 with their outcome',cards.length===4&&cards.some(c=>/Success/.test(c))&&cards.some(c=>/Quarantined/.test(c))&&cards.filter(c=>/not set/.test(c)).length===2,cards);
check(name+': a hint explains how to set the outcome',await pg.evaluate(()=>/set its outcome/.test(document.body.innerText)));
// open one and set outcome
await pg.click('.card[data-rnd="P3"]');await pg.waitForTimeout(400);
await pg.selectOption('select[name="outcome"]','success');
await pg.evaluate(()=>{const f=document.querySelector('.drawer form');f&&f.requestSubmit();});await pg.waitForTimeout(700);
check(name+': setting the outcome on a card moves it to Success',await pg.evaluate(()=>byId(state.rndProjects,'P3').outcome==='success'));
await pg.evaluate(()=>closeModal());await pg.waitForTimeout(200);
chips=await getChips();
check(name+': counts update (Success 2, Not set 1)',/2/.test(chips[1])&&/1/.test(chips[3]),chips);
// back to board
await pg.locator('.tab[data-rnd-view-mode="board"]:visible').first().click();await pg.waitForTimeout(300);
check(name+': Products tab returns to the board',await pg.evaluate(()=>state.filters.rndView==='board'&&!!document.querySelector('.rnd-board')));
check(name+': no sideways scroll, no JS errors',!(await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))&&errs.length===0,errs);
await ctx.close();}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

// Phone R&D = "Version A" (owner, 2026-12-19): search, one stage strip with counts, a 3-dots menu (Success / Quarantined / Outcome not set), card meta (owner + days in stage). PC is unchanged.
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=process.argv[2]?path.resolve(process.argv[2]):path.resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
async function boot(w,h,unset){const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:w<500,isMobile:w<500});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(unset=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','rnd'],permissions:{}}];state.session={name:'V',role:'Admin',staffName:'V'};state.loaded=true;state._navReplace=true;
  const d=n=>new Date(Date.now()-n*86400000).toISOString();const mk=(i,n,st,o,who,age)=>({id:'P'+i,name:n,stage:st,outcome:o||'',createdAt:d(age+3),history:[{stage:st,at:d(age),by:'x'}],chemist:who,log:[]});
  state.rndProjects=[mk(1,'Aloe Gel',0,'','Nimali',2),mk(2,'Hand Wash Lime',1,'','Kasun',6),mk(3,'Shampoo Mint',2,'','Dilini',9),mk(4,'Conditioner Rose',2,'','Nimali',3),mk(5,'Body Wash Oud',3,'success','Kasun',20),mk(6,'Sanitizer X',3,'quarantined','Dilini',12)].concat(unset?[mk(7,'Face Serum',3,'','Nimali',5)]:[]);
  state.rndChemists=[];state.filters.rndView='board';state._rndBoardMobileStage=2;state._rndMenuOpen=false;state._rndMq='';state.page='rnd';render();},unset);
 await pg.waitForTimeout(400);return {ctx,pg,errs};}
const vis=(pg,s)=>pg.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>e.offsetParent!==null).map(e=>e.innerText.replace(/\s+/g,' ').trim()),s);
// ---- phone
{const {ctx,pg,errs}=await boot(390,844,true);
 check('strip: 4 stages with counts (1, 1, 2, 3), Review is the open one',JSON.stringify(await vis(pg,'.rnd-m-stage'))===JSON.stringify(['1 Trial list','1 Formulating','2 Review','3 Completed'])&&await pg.evaluate(()=>document.querySelector('.rnd-m-stage.on').innerText.includes('Review')));
 check('old tiles and pill tabs are gone on the phone',await pg.evaluate(()=>!document.querySelector('.rnd-stat-tile,.rnd-pill-tab')));
 check('the long subtitle is hidden',await pg.evaluate(()=>{const p=document.querySelector('.ios-lt p');return !p||p.offsetParent===null}));
 check('3-dots button is visible, 44 px high, with a red dot (a completed product has no outcome)',await pg.evaluate(()=>{const e=document.getElementById('btn-rnd-m-dots');const r=e.getBoundingClientRect();return r.height>=44&&r.width>=40&&!!e.querySelector('.rnd-m-reddot')}));
 const cards=await vis(pg,'.board-mobile .card[data-rnd]');
 check('cards show the chemist and days in stage',cards.length===2&&/Dilini.*9 days/.test(cards[0])&&/Nimali.*3 days/.test(cards[1]),cards);
 await pg.click('.rnd-m-stage:has-text("Formulating")');await pg.waitForTimeout(300);
 check('tapping a stage shows that stage',JSON.stringify(await vis(pg,'.board-mobile .card[data-rnd]')).includes('Hand Wash Lime'));
 await pg.click('#btn-rnd-m-dots');await pg.waitForTimeout(200);
 const rows=await vis(pg,'.rnd-m-row');
 check('menu lists Success 1, Quarantined 1, Outcome not set 1',rows.length===3&&/Success.*1/.test(rows[0])&&/Quarantined.*1/.test(rows[1])&&/Outcome not set.*1/.test(rows[2]),rows);
 check('menu rows are at least 44 px high and inside the screen',await pg.evaluate(()=>[...document.querySelectorAll('.rnd-m-row')].every(e=>{const r=e.getBoundingClientRect();return r.height>=44&&r.left>=0&&r.right<=innerWidth})));
 await pg.click('#rnd-m-bg',{position:{x:20,y:600}});await pg.waitForTimeout(200);
 check('an outside tap closes the menu and keeps the stage',await pg.evaluate(()=>!document.querySelector('.rnd-m-menu')&&state.filters.rndView==='board'));
 await pg.click('#btn-rnd-m-dots');await pg.waitForTimeout(150);await pg.click('.rnd-m-row[data-rnd-outcome-view="quarantined"]');await pg.waitForTimeout(300);
 const q=await vis(pg,'.card[data-rnd]');
 check('Quarantined opens only the quarantined product, menu closed, Completed highlighted',q.length===1&&/Sanitizer X/.test(q[0])&&await pg.evaluate(()=>!document.querySelector('.rnd-m-menu')&&document.querySelector('.rnd-m-stage.on').innerText.includes('Completed')),q);
 check('a removable chip names the view',/Quarantined · 1/.test((await vis(pg,'.rnd-m-chip'))[0]||''));
 await pg.click('.rnd-m-chip');await pg.waitForTimeout(300);
 check('the chip (x) goes back to all Completed (3)',(await vis(pg,'.card[data-rnd]')).length===3);
 await pg.fill('#rnd-m-search','face');await pg.waitForTimeout(200);
 check('search filters in place (only Face Serum) and keeps the box',JSON.stringify(await vis(pg,'.card[data-rnd]')).includes('Face Serum')&&(await vis(pg,'.card[data-rnd]')).length===1&&await pg.inputValue('#rnd-m-search')==='face');
 await pg.fill('#rnd-m-search','');await pg.waitForTimeout(150);
 await pg.click('.rnd-m-stage:has-text("Review")');await pg.waitForTimeout(300);
 check('Review stage tap leaves the outcome view',await pg.evaluate(()=>state.filters.rndView==='board'&&document.querySelector('.rnd-m-stage.on').innerText.includes('Review')));
 check('+ product and Attendance are still there',await pg.evaluate(()=>!!document.getElementById('btn-new-rnd-m')&&!!document.querySelector('[data-rnd-view-mode="chemists"]')));
 check('no sideways scroll, no JS errors',!(await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))&&errs.length===0,errs);await ctx.close();}
// ---- no unset products: no red dot
{const {ctx,pg}=await boot(390,844,false);check('no red dot when every completed product has an outcome',await pg.evaluate(()=>!document.querySelector('.rnd-m-reddot')));await ctx.close();}
// ---- PC unchanged
{const {ctx,pg,errs}=await boot(1280,900,true);
 check('PC: the phone strip / menu are not shown, the PC outcome buttons are',await pg.evaluate(()=>{const v=s=>[...document.querySelectorAll(s)].some(e=>e.offsetParent!==null);return !v('.rnd-m-strip')&&v('.rnd-outcome-label[data-rnd-outcome-view]')&&v('.rnd-board')}));
 check('PC: no JS errors',errs.length===0,errs);await ctx.close();}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();process.exit(fail?1:0);})();

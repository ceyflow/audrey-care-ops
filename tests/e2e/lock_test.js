const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x).slice(0,300):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
fs.mkdirSync('lockout',{recursive:true});
const ctx=await b.newContext({viewport:{width:1440,height:900}});const pg=await ctx.newPage();const errs=[];
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|favicon/i.test(m.text()))errs.push(m.text())});
await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};
  window.__saves=0;window.__failSave=false;window.save=async(k)=>{window.__saves++;return !window.__failSave;};
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}},{name:'Packing',status:'Active',pages:['dashboard','orders'],permissions:{}}];
  state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  state.staff=[{id:'s1',name:'Vihanga'},{id:'s2',name:'Nimal'},{id:'s3',name:'Kamal'}];
  state.orders=[{id:'O1',number:'SO2611100',customer:'Hilton Colombo',stage:0},{id:'O2',number:'SO2611101',customer:'MAPA',stage:1}];
  const H=3600e3,now=Date.now(),iso=ms=>new Date(now+ms).toISOString();
  state.personalNotes=[
   {id:'N1',ownerName:'Vihanga',text:'Return orders check\nMAPA, Shivora',color:'#2F6FE4',remindAt:iso(-24*60e3),fired:true,sharedWith:[],repeat:'daily',priority:'high',label:'Orders',checklist:[{id:'c1',text:'MAPA',done:false},{id:'c2',text:'Shivora',done:false},{id:'c3',text:'Hilton',done:false}],link:{type:'order',id:'O1',label:'SO2611100 · Hilton Colombo'}},
   {id:'N2',ownerName:'Vihanga',text:'10,000 Sanitary Bands to Packing',color:'#D4A017',remindAt:iso(5*H),fired:false,sharedWith:['Nimal'],assignee:'Nimal',label:'Dispatch',pinned:true},
   {id:'N3',ownerName:'Vihanga',text:'Old plain note without any new field',color:'#2E9E5B',remindAt:null,fired:false,sharedWith:[]},
   {id:'N4',ownerName:'Kamal',text:'Hand-wash machine list',color:'#2E9E5B',remindAt:iso(30*H),fired:false,sharedWith:['Vihanga']},
   {id:'N5',ownerName:'Vihanga',text:'Slipper stock for Foresta',color:'#8B5CF6',remindAt:iso(-3*H),fired:true,sharedWith:[],done:true,doneAt:iso(-2*H)}];
  state.page='dashboard';render();});
 await pg.waitForTimeout(300);
 const q=s=>pg.evaluate(s);
 // fake lottie so the test does not depend on the CDN: counts loads and draws one svg
 await q(()=>{window.__loads=0;window.__destroys=0;Object.keys(_dallyOrbInstances).forEach(k=>delete _dallyOrbInstances[k]);window.lottie={loadAnimation:o=>{window.__loads++;o.container.innerHTML='<svg data-orb="1"></svg>';return {destroy(){window.__destroys++}}}};
   state.page='dashboard';render();});
 await pg.waitForTimeout(200);
 const tag=await q(()=>{const n=document.getElementById('dally-orb-topbar');n.__mark='A';return !!n&&!!n.querySelector('svg')});
 check('orb is mounted once at the start',tag&&await q(()=>window.__loads===1),await q(()=>window.__loads));
 for(let i=0;i<5;i++){await q(()=>render());}
 const r=await q(()=>{const n=document.getElementById('dally-orb-topbar');return {same:n.__mark==='A',loads:window.__loads,destroys:window.__destroys,svg:!!n.querySelector('svg'),cls:n.className}});
 check('5 redraws (clicks) keep the SAME orb node, no reload, no destroy',r.same&&r.loads===1&&r.destroys===0&&r.svg,r);
 // a click on a nav item redraws too
 await q(()=>{const b=document.querySelector('[data-nav="orders"]');b&&b.click()});await pg.waitForTimeout(200);
 check('navigating keeps the orb',await q(()=>document.getElementById('dally-orb-topbar').__mark==='A'&&window.__loads===1));
 // Dally panel: its own orbs mount once, are destroyed when closed
 await q(()=>openModal('aibot'));await pg.waitForTimeout(200);
 const m1=await q(()=>({loads:window.__loads,hdr:!!document.getElementById('dally-orb-empty')||!!document.getElementById('dally-orb-header')}));
 await q(()=>render());await q(()=>render());
 check('panel orb loads once across redraws',await pg.evaluate(l=>window.__loads===l,m1.loads),m1);
 await q(()=>closeModal());await pg.waitForTimeout(100);
 check('panel orb is destroyed when the panel closes',await q(()=>window.__destroys===1),await q(()=>window.__destroys));
 // ---- background lock ----
 await q(()=>{document.body.style.minHeight='3000px';state.page='dashboard';render();window.scrollTo(0,400)});await pg.waitForTimeout(150);
 const y0=await q(()=>window.scrollY);
 check('page can scroll when nothing is open',y0>=300&&await q(()=>!document.documentElement.classList.contains('bg-locked')),y0);
 await q(()=>openModal('order:new'));await pg.waitForTimeout(200);
 check('open window: page is locked',await q(()=>document.documentElement.classList.contains('bg-locked')&&getComputedStyle(document.documentElement).overflow==='hidden'));
 await pg.mouse.move(700,450);await pg.mouse.wheel(0,600);await pg.waitForTimeout(250);
 check('wheel over the window does not move the page behind',await q(()=>window.scrollY)===y0,await q(()=>window.scrollY));
 await q(()=>render());
 check('a redraw keeps it locked and the scroll position',await q(()=>document.documentElement.classList.contains('bg-locked'))&&await q(()=>window.scrollY)===y0);
 await q(()=>closeModal());await pg.waitForTimeout(150);
 check('closing unlocks and keeps the place on the page',await q(()=>!document.documentElement.classList.contains('bg-locked')&&window.scrollY===400),await q(()=>window.scrollY));
 await pg.mouse.wheel(0,300);await pg.waitForTimeout(200);
 check('page scrolls again after closing',await q(()=>window.scrollY)>y0,await q(()=>window.scrollY));
 // notes workspace + quick popup
 await q(()=>{const b=document.getElementById('btn-notes-fab-toggle');b.click()});await pg.waitForTimeout(250);
 check('small notes popup does not lock the page (it is a popover)',await q(()=>!document.documentElement.classList.contains('bg-locked')));
 await q(()=>document.getElementById('nq-open-ws').click());await pg.waitForTimeout(1300);
 check('notes workspace locks the page',await q(()=>document.documentElement.classList.contains('bg-locked')));
 await q(()=>document.getElementById('nw-close').click());await pg.waitForTimeout(700);
 check('closing the workspace unlocks',await q(()=>!document.documentElement.classList.contains('bg-locked')));
 // modal scrolls inside itself
 await q(()=>openModal('order:new'));await pg.waitForTimeout(200);
 check('window has overscroll containment',await q(()=>getComputedStyle(document.querySelector('.overlay')).overscrollBehaviorY==='contain'));
 check('no page errors',errs.length===0,errs);
 console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();process.exit(fail?1:0);})();

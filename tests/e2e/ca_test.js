const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x).slice(0,300):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
fs.mkdirSync('caout',{recursive:true});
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
 await q(()=>{
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','settings'],permissions:{}},
   {name:'Sub Admin',status:'Active',pages:['dashboard','complaints'],permissions:{complaints_manage:true,complaints_full_edit:true,complaints_restore:true}},
   {name:'Customer care representative',status:'Active',pages:['dashboard','complaints'],permissions:{complaints_manage:true}},
   {name:'Packing',status:'Active',pages:['dashboard','complaints'],permissions:{complaints_view_ongoing:true}},
   {name:'Driver',status:'Active',pages:['driverrun'],permissions:{}},
   {name:'Old',status:'Inactive',pages:[],permissions:{complaints_manage:true}}];
  state.complaintCategories=['Product quality issue','Delivery delay','Other'];state.complaintPriorities=['Low','Medium','High'];
  state.complaints=[{id:'C1',customer:'A',category:'Delivery delay',priority:'High',status:'Open'},{id:'C2',customer:'B',category:'Delivery delay',priority:'Medium',status:'In Progress'},{id:'C3',customer:'C',category:'Other',priority:'Low',status:'Closed',archived:true},{id:'C4',customer:'D',category:'Other',priority:'Low',status:'Resolved'}];
  state.page='settings';state._settingsOpenPanel='settings-complaint-access';render();});
 await pg.waitForTimeout(300);
 const r=await q(()=>({stats:[...document.querySelectorAll('.ca-stat')].map(x=>x.innerText.replace(/\s+/g,' ')),chips:[...document.querySelectorAll('.ca-chip')].map(x=>x.innerText.replace(/\s+/g,' ')),steps:[...document.querySelectorAll('.ca-step')].map(x=>x.querySelector('.ca-n').innerText+' '+x.querySelector('.ca-s').innerText),rows:[...document.querySelectorAll('.ca-table tbody tr')].map(x=>x.innerText.replace(/\s+/g,' ').trim()),link:document.querySelector('.ca-link').innerText,rb:!!document.getElementById('btn-manage-complaint-reasons'),pb:!!document.getElementById('btn-manage-complaint-priorities')}));
 console.log(JSON.stringify(r,null,1));
 check('stats: 3 active, 1 archive, 3 reasons, 3 priorities, roles',/^3 Active/.test(r.stats[0])&&/^1 In the Archive/.test(r.stats[1])&&/^3 Reasons/.test(r.stats[2])&&/^3 Priority/.test(r.stats[3])&&/^4 Roles with access/.test(r.stats[4]),r.stats);
 check('reason usage counts (Delivery delay 2, Other 2, Product quality 0)',r.chips.some(c=>/Delivery delay 2/.test(c))&&r.chips.some(c=>/Other 2/.test(c))&&r.chips.some(c=>/Product quality issue 0/.test(c)),r.chips);
 check('priority usage counts',r.chips.some(c=>/High 1/.test(c))&&r.chips.some(c=>/Low 2/.test(c)),r.chips);
 check('status flow counts of ACTIVE complaints',r.steps.join('|')==='1 Open|0 Assigned|1 In Progress|1 Resolved|0 Closed',r.steps);
 check('who can do what: Admin full + all ticks, Sub Admin some, Packing ongoing only, Driver / inactive handled',/Admin Full ✓ ✓ ✓ ✓ ✓ ✓ ✓/.test(r.rows.find(x=>/^Admin/.test(x))||'')&&/Sub Admin Full ✓ – ✓ – – – –/.test(r.rows.find(x=>/^Sub Admin/.test(x))||'')&&/Packing Ongoing only/.test(r.rows.join('|'))&&/Driver No access/.test(r.rows.join('|'))&&!/^Old/.test(r.rows.join('|')),r.rows);
 check('Manage buttons still there',r.rb&&r.pb);
 await q(()=>document.getElementById('btn-manage-complaint-reasons').click());await pg.waitForTimeout(200);
 check('Manage reasons still opens its window',await q(()=>state.modal==='complaintreasons'&&!!document.querySelector('[data-nav-group="complaintreasons"]')));
 await q(()=>closeModal());await pg.waitForTimeout(100);
 await q(()=>{window.__copied=null;Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__copied=t}},configurable:true});document.getElementById('btn-ca-copy-link').click()});await pg.waitForTimeout(150);
 check('Copy link copies the customer complaint link',await q(()=>/#complaint$/.test(window.__copied||'')),await q(()=>window.__copied));
 await q(()=>document.querySelector('[data-settings-jump="settings-role-permissions"]').click());await pg.waitForTimeout(200);
 check('"Change in User role permission" jumps there',await q(()=>state._settingsOpenPanel==='settings-role-permissions'));
 await pg.screenshot({path:'caout/x.png'});
 await q(()=>{state._settingsOpenPanel='settings-complaint-access';render();});await pg.waitForTimeout(200);
 await pg.screenshot({path:'caout/desktop.png',fullPage:true});
 await pg.setViewportSize({width:390,height:844});await pg.waitForTimeout(300);await q(()=>render());await pg.waitForTimeout(200);
 check('phone: no horizontal page overflow',await q(()=>document.documentElement.scrollWidth<=window.innerWidth+1),await q(()=>[document.documentElement.scrollWidth,window.innerWidth]));
 await pg.screenshot({path:'caout/phone.png',fullPage:true});
 check('no page errors',errs.length===0,errs);
 console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();process.exit(fail?1:0);})();

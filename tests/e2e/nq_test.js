const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x).slice(0,300):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
fs.mkdirSync('nqout',{recursive:true});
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
 await q(()=>{document.getElementById('btn-notes-fab-toggle').click()});await pg.waitForTimeout(500);
 const r0=await q(()=>({pop:!!document.getElementById('nq-pop'),ws:!!document.getElementById('notes-ws'),oldPop:!!document.getElementById('notes-fab-popup'),title:document.querySelector('.nq-head h3').innerText,tabs:[...document.querySelectorAll('.nq-tab')].map(t=>t.innerText.replace(/\s+/g,' ')),secs:[...document.querySelectorAll('#nq-pop .nw-sec')].map(s=>s.innerText.replace(/\s+/g,' ')),items:document.querySelectorAll('#nq-pop .nw-it').length,chips:[...document.querySelectorAll('.nq-chips .nw-chip')].map(c=>c.innerText.trim()),ow:!!document.getElementById('nq-open-ws'),x:!!document.getElementById('nq-close')}));
 check('desktop bell opens the small popup first (not the workspace)',r0.pop&&!r0.ws&&!r0.oldPop,r0);
 check('header: title, Open workspace, X',r0.title==='Notes & Reminders'&&r0.ow&&r0.x,r0);
 check('tabs Today 2 (overdue+today) / Upcoming 2 / Done 1',/Today\s*2/.test(r0.tabs[0])&&/Upcoming\s*2/.test(r0.tabs[1])&&/Done\s*1/.test(r0.tabs[2]),r0.tabs);
 check('Overdue + faded Tomorrow groups on Today tab, the next Today note is the Up next card',/overdue/i.test(r0.secs.join("|"))&&/tomorrow/i.test(r0.secs.join("|"))&&await q(()=>{const f=document.querySelector('#nq-pop .nq-focus');return !!f&&/UP NEXT/.test(f.innerText)&&f.dataset.nqOpen==='N2'&&!document.querySelector('#nq-pop .nq-inb[data-nq-open="N2"]')}),r0.secs);
 check('quick add chips Today / Tomorrow / Time / Priority / List',r0.chips.join('|').match(/Today.*Tomorrow.*Time.*Priority.*List/s),r0.chips);
 await pg.screenshot({path:'nqout/1-popup.png'});
 // entrance only once
 const a1=await q(()=>document.getElementById('nq-pop').classList.contains('nq-anim'));
 await q(()=>render());const a2=await q(()=>document.getElementById('nq-pop').classList.contains('nq-anim'));
 check('entrance animation only on the opening render',a1===true&&a2===false,[a1,a2]);
 check('Up next card has Done and Snooze; inbox rows have a Snooze and a Done button',await q(()=>{const f=document.querySelector('#nq-pop .nq-focus');const r=document.querySelector('#nq-pop .nq-inb[data-nq-open="N1"]');return /Done/.test(f.innerText)&&/Snooze/.test(f.innerText)&&!!r.querySelector('[data-nq-snzopen]')&&!!r.querySelector('[data-nq-toggle]')&&!!r.querySelector('.nq-ic')}));
 await q(()=>document.querySelector('#nq-pop .nq-inb[data-nq-open="N1"] [data-nq-snzopen]').click());await pg.waitForTimeout(150);
 check('Snooze opens 10 min / 1 hour / Tomorrow 9 AM under that note (and does not open the workspace)',await q(()=>{const b=[...document.querySelectorAll('#nq-pop .nq-inb[data-nq-open="N1"] [data-nq-snz]')].map(x=>x.innerText);return b.join('|')==='10 min|1 hour|Tomorrow 9 AM'&&!document.getElementById('notes-ws')}));
 const before=await q(()=>state.personalNotes.find(n=>n.id==='N1').remindAt);
 await q(()=>document.querySelector('#nq-pop [data-nq-snz="60"]').click());await pg.waitForTimeout(300);
 check('Snooze 1 hour moves the reminder to about an hour from now',await q(()=>{const n=state.personalNotes.find(x=>x.id==='N1');const d=new Date(n.remindAt).getTime()-Date.now();return d>55*60e3&&d<65*60e3&&n.fired===false&&!document.querySelector('#nq-pop [data-nq-snz]')}),before);
 // outside click keeps it open (Panel closing Rule) and typed text kept
 await q(()=>{const e=document.getElementById('nq-quick');e.value='Half typed';e.dispatchEvent(new Event('input',{bubbles:true}))});
 await pg.mouse.click(10,10);await pg.waitForTimeout(150);
 check('outside click keeps the popup open and the typed text',await q(()=>!!document.getElementById('nq-pop')&&document.getElementById('nq-quick').value==='Half typed'));
 await q(()=>render());
 check('a redraw keeps the typed text',await q(()=>document.getElementById('nq-quick').value==='Half typed'));
 // tick circle
 const s0=await q(()=>window.__saves);
 await q(()=>document.querySelector('#nq-pop [data-nq-open="N2"] [data-nq-toggle]').click());await pg.waitForTimeout(200);
 const t=await q(()=>({done:state.personalNotes.find(n=>n.id==='N2').done,saves:window.__saves,gone:!document.querySelector('#nq-pop [data-nq-open="N2"]'),pop:!!document.getElementById('nq-pop'),tab:document.querySelector('.nq-tab').innerText.replace(/\s+/g,' ')}));
 check('tick marks done instantly, saves, stays in the popup, counts update',t.done&&t.saves>s0&&t.gone&&t.pop&&/Today\s*1/.test(t.tab),t);
 // done tab
 await q(()=>document.querySelector('[data-nq-tab="done"]').click());await pg.waitForTimeout(100);
 check('Done tab lists finished notes',await q(()=>document.querySelectorAll('#nq-pop .nq-inb.dn').length===2));
 await q(()=>document.querySelector('#nq-pop [data-nq-open="N2"] [data-nq-toggle]').click());await pg.waitForTimeout(150);
 check('un-tick reopens it',await q(()=>!state.personalNotes.find(n=>n.id==='N2').done));
 await q(()=>document.querySelector('[data-nq-tab="upcoming"]').click());await pg.waitForTimeout(100);
 check('Upcoming tab: Tomorrow / Later / No date',await q(()=>{const s=[...document.querySelectorAll('#nq-pop .nw-sec')].map(x=>x.innerText);return s.length>=2&&document.querySelectorAll("#nq-pop .nq-inb").length===2}));
 // quick add smart + chips
 await q(()=>{document.querySelector('[data-nq-tab="today"]').click()});await pg.waitForTimeout(80);
 await q(()=>{const e=document.getElementById('nq-quick');e.value='call Kamal tomorrow 3pm';e.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('nq-add').click()});await pg.waitForTimeout(250);
 const nn=await q(()=>{const n=state.personalNotes[state.personalNotes.length-1];const d=new Date(n.remindAt);return {text:n.text,h:d.getHours(),tom:d.toDateString()===new Date(Date.now()+864e5).toDateString(),val:document.getElementById('nq-quick').value}});
 check('quick add parses "call Kamal tomorrow 3pm" and clears the box',nn.text==='Call Kamal'&&nn.h===15&&nn.tom&&nn.val==='',nn);
 await q(()=>document.querySelector('[data-nq-qa="tomorrow"]').click());await pg.waitForTimeout(80);
 await q(()=>document.querySelector('[data-nq-qa="pri"]').click());await pg.waitForTimeout(80);
 await q(()=>{const e=document.getElementById('nq-quick');e.value='Order boxes';e.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('nq-add').click()});await pg.waitForTimeout(250);
 const n2=await q(()=>{const n=state.personalNotes[state.personalNotes.length-1];return {text:n.text,pri:n.priority,tom:new Date(n.remindAt).toDateString()===new Date(Date.now()+864e5).toDateString(),h:new Date(n.remindAt).getHours()}});
 check('Tomorrow + Priority chips apply to the new note',n2.text==='Order boxes'&&n2.pri==='high'&&n2.tom&&n2.h===9,n2);
 await q(()=>document.querySelector('[data-nq-qa="list"]').click());await pg.waitForTimeout(80);
 await q(()=>{const e=document.getElementById('nq-quick');e.value='Packing; tape; labels';e.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('nq-add').click()});await pg.waitForTimeout(250);
 check('List chip makes a checklist note',await q(()=>{const n=state.personalNotes[state.personalNotes.length-1];return n.text==='Packing'&&n.checklist.length===2}));
 // Time chip opens the picker and hands back
 await q(()=>document.querySelector('[data-nq-qa="time"]').click());await pg.waitForTimeout(150);
 check('Time chip opens the clock picker',await q(()=>!!document.getElementById('notes-dt-overlay')));
 await q(()=>document.getElementById('notes-dt-ok').click());await pg.waitForTimeout(150);
 check('picker OK sets the chip and keeps the popup',await q(()=>!!document.getElementById('nq-pop')&&!!state._nq.qa.date&&!!state._nq.qa.time&&!document.getElementById('notes-dt-overlay')),await q(()=>state._nq.qa));
 await q(()=>document.querySelector('[data-nq-qa="time"]').click());await pg.waitForTimeout(100);
 await q(()=>document.getElementById('notes-dt-cancel').click());await pg.waitForTimeout(100);
 // Open workspace
 await q(()=>document.getElementById('nq-open-ws').click());await pg.waitForSelector('#notes-ws');await pg.waitForTimeout(1300);
 check('Open workspace closes the popup and shows the full workspace',await q(()=>!document.getElementById('nq-pop')&&!!document.querySelector('#notes-ws .nw-win')&&!!document.getElementById('nw-title')||!!document.querySelector('#notes-ws .nw-det')));
 await pg.screenshot({path:'nqout/2-workspace.png'});
 // bell closes the workspace, then opens popup again
 await q(()=>document.getElementById('btn-notes-fab-toggle').click());await pg.waitForTimeout(700);
 check('bell closes the workspace',await q(()=>!document.getElementById('notes-ws')&&!document.getElementById('nq-pop')));
 await q(()=>document.getElementById('btn-notes-fab-toggle').click());await pg.waitForTimeout(300);
 // tapping a note opens the workspace on that note
 await q(()=>document.querySelector('#nq-pop [data-nq-open]').click());await pg.waitForSelector('#notes-ws');await pg.waitForTimeout(1300);
 check('tapping a note in the popup opens the workspace on that note',await q(()=>{const f=document.querySelector('#notes-ws .nw-it.sel');return !document.getElementById('nq-pop')&&!!f&&state._nw.draft&&state._nw.draft.id===f.dataset.nwOpen}));
 await q(()=>document.getElementById('nw-close').click());await pg.waitForTimeout(700);
 // X closes
 await q(()=>document.getElementById('btn-notes-fab-toggle').click());await pg.waitForTimeout(250);
 await q(()=>document.getElementById('nq-close').click());await pg.waitForTimeout(150);
 check('X closes the popup',await q(()=>!document.getElementById('nq-pop')));
 // empty state
 await q(()=>{state.personalNotes=[];state._nq.open=true;render()});await pg.waitForTimeout(150);
 check('empty popup shows a friendly line',await q(()=>/All caught up/.test(document.querySelector('#nq-pop .nq-list').innerText)));
 // phone keeps the old panel
 await pg.setViewportSize({width:390,height:844});await pg.waitForTimeout(300);
 await q(()=>{state._nq.open=false;state._notesFabOpen=false;render()});
 await q(()=>{const b=document.getElementById('btn-header-notes-toggle')||document.getElementById('btn-notes-fab-toggle');b.click()});await pg.waitForTimeout(300);
 check('phone: still the small notes panel, no desktop popup',await q(()=>!!document.getElementById('notes-fab-popup')&&!document.getElementById('nq-pop')&&!document.getElementById('notes-ws')));
 check('no page errors',errs.length===0,errs);
 console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();process.exit(fail?1:0);})();

const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x).slice(0,300):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
fs.mkdirSync('nwout',{recursive:true});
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
 // desktop: the FAB opens the workspace
 await pg.evaluate(()=>{const f=document.getElementById('btn-notes-fab-toggle');f&&f.click()});
 await pg.waitForSelector('#nq-open-ws');
 check('desktop: the bell opens the small popup first, not the workspace',await pg.evaluate(()=>!!document.querySelector('.nq-pop,#nq-open-ws')&&!document.getElementById('notes-ws')));
 await pg.evaluate(()=>document.getElementById('nq-open-ws').click());
 await pg.waitForSelector('#notes-ws');await pg.waitForTimeout(500);
 check('desktop: Open workspace opens the big workspace window',await pg.evaluate(()=>!!document.querySelector('#notes-ws .nw-win')));
 const r0=await pg.evaluate(()=>({items:document.querySelectorAll('#notes-ws .nw-it').length,secs:[...document.querySelectorAll('#notes-ws .nw-sec')].map(s=>s.innerText.replace(/\s+/g,' ')),rail:[...document.querySelectorAll('.nw-ri')].map(x=>x.innerText.replace(/\s+/g,' ')),sel:state._nw.sel,title:document.getElementById('nw-title')&&document.getElementById('nw-title').value}));
 check('list: Pinned, Overdue, Later/Tomorrow and No date sections; open notes only',r0.items===4&&/pinned/i.test(r0.secs.join('|'))&&/overdue/i.test(r0.secs.join('|'))&&/no date/i.test(r0.secs.join('|')),r0);
 check('rail counts: All 4, Overdue 1, Done 1, Shared 1',/All notes 4/.test(r0.rail[0])&&/Overdue 1/.test(r0.rail[2])&&/Done 1/.test(r0.rail.join('|'))&&/Shared with me 1/.test(r0.rail.join('|')),r0.rail);
 check('first note is opened in the editor',r0.sel&&r0.title,r0);
 await pg.screenshot({path:'nwout/1-open.png'});
 // old plain note opens fine
 await pg.evaluate(()=>nwOpenNote('N3'));await pg.waitForTimeout(100);
 check('an old note with no new fields opens and shows its title',await pg.evaluate(()=>document.getElementById('nw-title').value==='Old plain note without any new field'));
 // checklist tick (saved note) is instant + saved
 await pg.evaluate(()=>nwOpenNote('N1'));await pg.waitForTimeout(100);
 const s0=await pg.evaluate(()=>window.__saves);
 await pg.evaluate(()=>document.querySelector('[data-nw-tick="c1"]').click());await pg.waitForTimeout(150);
 const t1=await pg.evaluate(()=>({done:state.personalNotes.find(n=>n.id==='N1').checklist.find(c=>c.id==='c1').done,saves:window.__saves,txt:document.querySelector('[data-nw-detail]').innerText.includes('1 of 3')}));
 check('ticking a checklist line saves at once and updates the progress',t1.done===true&&t1.saves>s0&&t1.txt,t1);
 // typed but unsaved title survives a tick
 await pg.evaluate(()=>{const e=document.getElementById('nw-title');e.value='Return orders check EDITED';});
 await pg.evaluate(()=>document.querySelector('[data-nw-tick="c2"]').click());await pg.waitForTimeout(150);
 check('an unsaved title typed in the editor survives an instant action',await pg.evaluate(()=>document.getElementById('nw-title').value==='Return orders check EDITED'));
 // Save persists the edit
 await pg.evaluate(()=>{document.getElementById('nw-body').value='MAPA, Shivora, Hilton';document.querySelector('[data-nw-save]').click()});await pg.waitForTimeout(200);
 check('Save writes title + details + keeps checklist / repeat / link',await pg.evaluate(()=>{const n=state.personalNotes.find(x=>x.id==='N1');return n.text==='Return orders check EDITED\nMAPA, Shivora, Hilton'&&n.repeat==='daily'&&n.link.id==='O1'&&n.checklist.length===3&&n.priority==='high'}));
 // snooze
 await pg.evaluate(()=>document.querySelector('[data-nw-snooze="60"]').click());await pg.waitForTimeout(150);
 check('snooze 1 hour moves the reminder ~1 h ahead and re-arms it',await pg.evaluate(()=>{const n=state.personalNotes.find(x=>x.id==='N1');const d=new Date(n.remindAt)-Date.now();return d>55*60e3&&d<65*60e3&&n.fired===false}));
 // done on a repeating note: stays open, moves to next day, ticks reset
 await pg.evaluate(()=>document.querySelector('.nw-act [data-nw-toggle]').click());await pg.waitForTimeout(150);
 check('Done on a repeating note keeps it open for the next time and clears the ticks',await pg.evaluate(()=>{const n=state.personalNotes.find(x=>x.id==='N1');return !n.done&&new Date(n.remindAt)-Date.now()>5*3600e3&&n.checklist.every(c=>!c.done)&&!!n.lastDoneAt}));
 // done on a normal note
 await pg.evaluate(()=>document.querySelector('[data-nw-open="N3"] [data-nw-toggle]').click());await pg.waitForTimeout(150);
 check('tick circle marks a note done (moves to Done)',await pg.evaluate(()=>{const n=state.personalNotes.find(x=>x.id==='N3');return n.done&&n.doneAt&&!document.querySelector('[data-nw-open="N3"]')}));
 // search
 await pg.evaluate(()=>{const s=document.getElementById('nw-search');s.focus();s.value='sanitary';s.dispatchEvent(new Event('input',{bubbles:true}))});await pg.waitForTimeout(150);
 check('search narrows the list',await pg.evaluate(()=>document.querySelectorAll('#notes-ws .nw-it').length===1&&document.activeElement.id==='nw-search'));
 await pg.evaluate(()=>{const s=document.getElementById('nw-search');s.value='';s.dispatchEvent(new Event('input',{bubbles:true}))});await pg.waitForTimeout(100);
 // rail nav
 await pg.evaluate(()=>document.querySelector('[data-nw-nav="done"]').click());await pg.waitForTimeout(100);
 check('Done tab lists finished notes (2)',await pg.evaluate(()=>document.querySelectorAll('#notes-ws .nw-it.dn').length===2));
 await pg.evaluate(()=>document.querySelector('[data-nw-nav="label:Dispatch"]').click());await pg.waitForTimeout(100);
 check('label filter works',await pg.evaluate(()=>document.querySelectorAll('#notes-ws .nw-it').length===1));
 await pg.evaluate(()=>document.querySelector('[data-nw-nav="all"]').click());await pg.waitForTimeout(100);
 // quick add with smart date
 await pg.evaluate(()=>{const q=document.getElementById('nw-quick');q.value='call Kamal tomorrow 3pm';q.dispatchEvent(new Event('input',{bubbles:true}))});
 check('smart date pill shows "Tomorrow, 3:00 PM"',await pg.evaluate(()=>{const p=document.getElementById('nw-det');return p.style.display!=='none'&&/Tomorrow, 3:00/.test(p.textContent)}),await pg.evaluate(()=>document.getElementById('nw-det').textContent));
 await pg.evaluate(()=>document.getElementById('nw-quick-add').click());await pg.waitForTimeout(200);
 const nn=await pg.evaluate(()=>{const n=state.personalNotes[state.personalNotes.length-1];const d=new Date(n.remindAt);return {text:n.text,h:d.getHours(),m:d.getMinutes(),tomorrow:d.toDateString()===new Date(Date.now()+864e5).toDateString(),sel:state._nw.sel===n.id}});
 check('quick add saves "Call Kamal" for tomorrow 3 PM and selects it',nn.text==='Call Kamal'&&nn.h===15&&nn.m===0&&nn.tomorrow&&nn.sel,nn);
 // checklist quick add
 await pg.evaluate(()=>document.querySelector('[data-nw-qa="list"]').click());
 await pg.evaluate(()=>{const q=document.getElementById('nw-quick');q.value='Dispatch checks; count boxes; print invoices';q.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('nw-quick-add').click()});await pg.waitForTimeout(200);
 check('Checklist chip turns "a; b; c" into a title and items',await pg.evaluate(()=>{const n=state.personalNotes[state.personalNotes.length-1];return n.text==='Dispatch checks'&&n.checklist.length===2}));
 // priority chip cycles
 await pg.evaluate(()=>{document.querySelector('[data-nw-qa="pri"]').click()});
 check('priority chip cycles High',await pg.evaluate(()=>state._nw.qa.pri==='high'));
 // new note via editor + link + assign + repeat
 await pg.evaluate(()=>nwNewNote());await pg.waitForTimeout(100);
 await pg.evaluate(()=>{document.getElementById('nw-title').value='Lorry booking';document.getElementById('nw-repeat').value='weekly';nwCapture();});
 await pg.evaluate(()=>document.querySelector('[data-nw-save]').click());await pg.waitForTimeout(150);
 check('weekly repeat without a reminder time is refused with a hint',await pg.evaluate(()=>!state.personalNotes.some(n=>n.text==='Lorry booking')));
 await pg.evaluate(()=>{state._nw.draft.date=localDateKey(new Date(Date.now()+864e5));state._nw.draft.time='08:30';render();});
 await pg.evaluate(()=>{const q=document.getElementById('nw-link-q');q.value='mapa';q.dispatchEvent(new Event('input',{bubbles:true}))});
 await pg.evaluate(()=>document.querySelector('[data-nw-link-pick]').click());await pg.waitForTimeout(100);
 await pg.evaluate(()=>{document.getElementById('nw-assign').value='Kamal';nwCapture();render()});await pg.waitForTimeout(100);
 await pg.evaluate(()=>document.querySelector('[data-nw-save]').click());await pg.waitForTimeout(200);
 const nl=await pg.evaluate(()=>state.personalNotes.find(n=>n.text==='Lorry booking'));
 check('a new note keeps repeat, order link and assignee (assignee is also shared with)',nl&&nl.repeat==='weekly'&&nl.link&&nl.link.id==='O2'&&nl.assignee==='Kamal'&&nl.sharedWith.includes('Kamal'),nl);
 await pg.screenshot({path:'nwout/2-edit.png'});
 // views
 await pg.evaluate(()=>document.querySelector('[data-nw-view="timeline"]').click());await pg.waitForTimeout(150);
 check('timeline view draws a "now" line and today notes',await pg.evaluate(()=>!!document.querySelector('.nw-now')&&document.querySelectorAll('.nw-ev').length>=2));
 await pg.screenshot({path:'nwout/3-timeline.png'});
 await pg.evaluate(()=>document.querySelector('[data-nw-view="week"]').click());await pg.waitForTimeout(150);
 check('week view has 7 columns, today highlighted, notes inside',await pg.evaluate(()=>document.querySelectorAll('.nw-wd').length===7&&!!document.querySelector('.nw-wd.today')&&document.querySelectorAll('.nw-wd .c').length>=2));
 await pg.screenshot({path:'nwout/4-week.png'});
 await pg.evaluate(()=>document.querySelector('[data-nw-week="1"]').click());await pg.waitForTimeout(100);
 check('next week arrow works',await pg.evaluate(()=>state._nw.week===1));
 await pg.evaluate(()=>document.querySelector('[data-nw-week="0"]').click());
 await pg.evaluate(()=>{const c=document.querySelector('.nw-wd .c');c&&c.click()});await pg.waitForTimeout(150);
 check('clicking a note in Week goes back to the list with it open',await pg.evaluate(()=>state._nw.view==='list'&&!!state._nw.draft));
 // outside click does not close (Panel closing Rule)
 await pg.evaluate(()=>document.getElementById('notes-ws').dispatchEvent(new MouseEvent('mousedown',{bubbles:true})));
 await pg.evaluate(()=>document.getElementById('notes-ws').click());await pg.waitForTimeout(100);
 check('click on the dim background does NOT close it',await pg.evaluate(()=>state._nw.open&&!!document.getElementById('notes-ws')));
 // redraw keeps typed text + does not replay animation
 await pg.evaluate(()=>{document.getElementById('nw-title').value='typed not saved';});
 await pg.evaluate(()=>render());await pg.waitForTimeout(100);
 check('a redraw (poll) keeps the typed title and does not replay the entrance',await pg.evaluate(()=>document.getElementById('nw-title').value==='typed not saved'&&!document.querySelector('.nw-win').classList.contains('nw-in')));
 // failed save rolls back
 await pg.evaluate(()=>{window.__failSave=true;nwOpenNote('N2');});await pg.waitForTimeout(100);
 await pg.evaluate(()=>document.querySelector('[data-nw-pin]').click());await pg.waitForTimeout(250);
 check('a failed save puts the change back (pin)',await pg.evaluate(()=>state.personalNotes.find(n=>n.id==='N2').pinned===true));
 await pg.evaluate(()=>{window.__failSave=false;});
 // delete uses confirm + instant removal
 const before=await pg.evaluate(()=>state.personalNotes.length);
 await pg.evaluate(()=>{nwOpenNote('N3')});
 await pg.evaluate(()=>{state._nw.nav='done';nwOpenNote('N3');});await pg.waitForTimeout(100);
 await pg.evaluate(()=>document.querySelector('[data-nw-delete]').click());await pg.waitForTimeout(150);
 check('delete asks first',await pg.evaluate(()=>state.modal==='confirmaction'));
 await pg.evaluate(()=>state._confirmAction.onConfirm());await pg.waitForTimeout(200);
 check('confirmed delete removes the note at once',await pg.evaluate(b=>state.personalNotes.length===b-1,before));
 // shared-with-me note: read only except tick/done
 await pg.evaluate(()=>{state._nw.nav='shared';nwOpenNote('N4')});await pg.waitForTimeout(100);
 check('a note shared WITH me is read only (title disabled) but can be marked done',await pg.evaluate(()=>document.getElementById('nw-title').disabled&&!document.querySelector('[data-nw-save]')&&!!document.querySelector('.nw-act [data-nw-toggle]')));
 // alert
 await pg.evaluate(()=>{state._nw.nav='all';state.personalNotes.find(n=>n.id==='N2').remindAt=new Date(Date.now()-1000).toISOString();state.personalNotes.find(n=>n.id==='N2').fired=false;checkDueNotes();});await pg.waitForTimeout(250);
 check('a due note raises the new reminder alert with snooze / open / done',await pg.evaluate(()=>!!document.querySelector('.nw-alert-card')&&document.querySelectorAll('[data-nw-alert]').length>=5));
 await pg.screenshot({path:'nwout/5-alert.png'});
 await pg.evaluate(()=>document.querySelector('[data-nw-alert="s10"]').click());await pg.waitForTimeout(200);
 check('Snooze 10 min on the alert closes it and moves the reminder',await pg.evaluate(()=>{const n=state.personalNotes.find(x=>x.id==='N2');const d=new Date(n.remindAt)-Date.now();return !document.querySelector('.nw-alert-card')&&d>9*60e3&&d<11*60e3&&n.fired===false}));
 // done notes never alert
 const doneN=await pg.evaluate(()=>{state._dueNoteAlert=null;const n=state.personalNotes.find(x=>x.id==='N2');n.done=true;n.remindAt=new Date(Date.now()-5000).toISOString();n.fired=false;checkDueNotes();return !!state._dueNoteAlert});
 check('a note that is done never raises an alert',doneN===false);
 // permissions
 await pg.evaluate(()=>{state.userRoles.find(r=>r.name==='Admin').permissions={notes_assign:false,notes_attach:false};});
 // Admin is always on; test a non-admin
 await pg.evaluate(()=>{state.session={name:'Pack',role:'Packing',staffName:'Pack'};state.userRoles.find(r=>r.name==='Packing').permissions={notes_access:true};nwNewNote();});await pg.waitForTimeout(150);
 const pm=await pg.evaluate(()=>({assign:!!document.getElementById('nw-assign'),att:!!document.querySelector('[data-nw-att]')}));
 check('Packing with notes_access inherits assign + photo (default = notes_access)',pm.assign&&pm.att,pm);
 await pg.evaluate(()=>{state.userRoles.find(r=>r.name==='Packing').permissions={notes_access:true,notes_assign:false,notes_attach:false};render();});await pg.waitForTimeout(150);
 const pm2=await pg.evaluate(()=>({assign:!!document.getElementById('nw-assign'),att:!!document.querySelector('[data-nw-att]')}));
 check('switching them off in Settings hides assign + photo',!pm2.assign&&!pm2.att,pm2);
 await pg.evaluate(()=>{state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};render();});
 // phone: popup still used, done notes hidden there
 await pg.setViewportSize({width:390,height:844});await pg.waitForTimeout(300);
 await pg.evaluate(()=>{state._nw.open=false;state._notesFabOpen=false;render();});
 await pg.evaluate(()=>{const f=document.getElementById('btn-header-notes-toggle')||document.getElementById('btn-notes-fab-toggle');f.click()});await pg.waitForTimeout(300);
 check('phone: the small panel still opens (no workspace)',await pg.evaluate(()=>!!document.getElementById('notes-fab-popup')&&!document.getElementById('notes-ws')));
 check('phone: finished notes are not listed in the small panel',await pg.evaluate(()=>!document.getElementById('notes-fab-popup').innerText.includes('Slipper stock')));
 check('no page errors',errs.length===0,errs);
await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);})();

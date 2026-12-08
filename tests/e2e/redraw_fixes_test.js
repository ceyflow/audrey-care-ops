const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x).slice(0,300):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
fs.mkdirSync('rfout',{recursive:true});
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
 const anims=()=>q(()=>document.getAnimations().filter(a=>a instanceof CSSAnimation&&a.effect.getTiming().iterations!==Infinity&&a.playState==='running'&&a.currentTime<400).map(a=>a.animationName));
 // toast
 await q(()=>{state.page='dashboard';render();showToast('Saved',9000)});await pg.waitForTimeout(700);
 const fresh=await q(()=>document.querySelector('.toast').classList.contains('t-new')&&!!document.querySelector('.toast svg path'));
 await q(()=>render());
 check('toast: pops once, not again on a redraw (and the tick is still drawn)',fresh&&!(await anims()).length&&await q(()=>!document.querySelector('.toast').classList.contains('t-new')&&getComputedStyle(document.querySelector('.toast svg path')).strokeDashoffset==='0px'),await anims());
 await q(()=>{showToast('Another',9000)});await pg.waitForTimeout(100);
 check('toast: a NEW message pops again',await q(()=>document.querySelector('.toast').classList.contains('t-new')));
 // chat notice
 await q(()=>{state.toast=null;state.chatNotice={sender:'Kamal',preview:'hello',thread:null};state.chatUnread=true;render()});await pg.waitForTimeout(500);
 const cn1=await q(()=>document.getElementById('chat-notice-popup').classList.contains('cn-new'));await q(()=>render());
 check('chat notice: enters once, not on a redraw',cn1&&!(await anims()).length,await anims());
 // reminder alert
 await q(()=>{state.chatNotice=null;state.personalNotes=[{id:'N1',ownerName:'Vihanga',text:'Call',remindAt:new Date().toISOString(),fired:true,sharedWith:[]}];state._dueNoteAlert={id:'N1'};render()});await pg.waitForTimeout(500);
 const al1=await q(()=>document.getElementById('notes-due-overlay').classList.contains('al-new'));await q(()=>render());
 check('reminder alert: enters + rings once, not on a redraw',al1&&!(await anims()).length,await anims());
 await q(()=>{state._dueNoteAlert=null;render()});
 // inner scroll kept (a wide table)
 await q(()=>{state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','customers'],permissions:{}}];state.customers=[{id:'C1',name:'Alpha',phone:'1',status:'Active'}];state.page='customers';render()});await pg.waitForTimeout(400);
 const sc=await q(()=>{const e=[...document.querySelectorAll('#app *')].find(e=>e.scrollWidth-e.clientWidth>8&&/(auto|scroll)/.test(getComputedStyle(e).overflowX));if(!e)return null;e.scrollLeft=90;return e.scrollLeft});
 await q(()=>render());
 check('wide table keeps its sideways scroll through a redraw',sc>0&&await q(()=>{const e=[...document.querySelectorAll('#app *')].find(e=>e.scrollWidth-e.clientWidth>8&&/(auto|scroll)/.test(getComputedStyle(e).overflowX));return e.scrollLeft}).then(v=>v===sc),sc);
 await q(()=>{state.page='dashboard';render();});await q(()=>{state.page='customers';render()});
 check('a fresh visit of the page starts at 0 (no scroll carried over)',await q(()=>{const e=[...document.querySelectorAll('#app *')].find(e=>e.scrollWidth-e.clientWidth>8&&/(auto|scroll)/.test(getComputedStyle(e).overflowX));return !e||e.scrollLeft===0}));
 // column picker ticks survive a redraw
 await q(()=>{state.page='itemlist';state.userRoles[0].pages.push('itemlist');openModal('itemcolumns')});await pg.waitForTimeout(300);
 const was=await q(()=>{const c=document.querySelector('.item-column-toggle');c.click();return c.checked});
 await q(()=>render());
 check('Item List column picker: an unsaved tick survives a redraw',await q(()=>document.querySelector('.item-column-toggle').checked)===was,was);
 await q(()=>{closeModal();openModal('customercolumns')});await pg.waitForTimeout(300);
 const was2=await q(()=>{const c=document.querySelector('.customer-column-toggle');c.click();return c.checked});await q(()=>render());
 check('Customers column picker: an unsaved tick survives a redraw',await q(()=>document.querySelector('.customer-column-toggle').checked)===was2);
 await q(()=>closeModal());
 // photo lightbox survives a redraw
 await q(()=>{state.complaints=[{id:'CP1',customer:'A',category:'Other',priority:'Low',status:'Open',createdAt:new Date().toISOString(),updates:[],photos:[{url:'data:image/gif;base64,R0lGODlhAQABAAAAACw='}]}];state.userRoles[0].pages.push('complaints');state.page='complaints';render();openModal('complaint:CP1')});await pg.waitForTimeout(400);
 const hasThumb=await q(()=>!!document.querySelector('.photo-thumb'));
 if(hasThumb){await q(()=>document.querySelector('.photo-thumb').click());await q(()=>render());
  check('an open photo stays open when the page redraws behind it',await q(()=>document.getElementById('photo-lightbox').classList.contains('open')&&document.getElementById('photo-lightbox').classList.contains('lb-still')));
  await q(()=>document.getElementById('btn-close-lightbox').click());await q(()=>render());
  check('closing the photo keeps it closed after a redraw',await q(()=>!document.getElementById('photo-lightbox').classList.contains('open')));}
 else { await q(()=>{closeModal();state.orders=[{id:'O1',orderNumber:'SO1',customer:'X',product:'p',stage:0,priority:'Medium',courierService:'CityPak',createdAt:new Date().toISOString(),history:[]}];state.userRoles[0].pages.push('orders');state.page='orders';render();openModal('order:O1')});await pg.waitForTimeout(400); const has=await q(()=>!!document.getElementById('photo-lightbox')); await q(()=>{state._lightboxUrl='data:image/gif;base64,R0lGODlhAQABAAAAACw=';render();});
  check('an open photo (remembered url) is re-opened without animation after a redraw',has&&await q(()=>{const l=document.getElementById('photo-lightbox');return l.classList.contains('open')&&l.classList.contains('lb-still')&&getComputedStyle(l).display==='flex'}));
  await q(()=>{closeModal();render();}); check('the remembered photo is forgotten when its window closes',await q(()=>state._lightboxUrl===null||state._lightboxUrl===undefined||!document.getElementById('photo-lightbox'))); }
 await q(()=>closeModal());
 // daysAgo / agoText
 check('daysAgo never prints NaN; "today" is not followed by "ago"',await q(()=>daysAgo(undefined)==='—'&&daysAgo('garbage')==='—'&&agoText(new Date().toISOString())==='today'&&agoText(new Date(Date.now()-3*864e5).toISOString())==='3 days ago'&&agoText(null)==='—'));
 // colour sheet swatch does not widen the window
 await q(()=>{state.page='blending';state.userRoles[0].pages.push('blending','blendingdept');openModal('colorsheetnew')});await pg.waitForTimeout(400);
 check('Add color sheet window has no hidden sideways scroll',await q(()=>{const m=document.querySelector('.modal');return m.scrollWidth<=m.clientWidth+1}),await q(()=>{const m=document.querySelector('.modal');return [m.scrollWidth,m.clientWidth]}));
 await q(()=>closeModal());
 // phone More sheet slides once
 await pg.setViewportSize({width:390,height:844});await pg.waitForTimeout(400);
 await q(()=>{state.page='dashboard';state._moreFabOpen=true;state._moreFabFresh=true;render()});await pg.waitForTimeout(600);
 const mf=await q(()=>!!document.querySelector('.more-fab-sheet')&&getComputedStyle(document.querySelector('.more-fab-sheet')).transform);
 await q(()=>render());
 check('phone More sheet: redraw while open does not hide / re-slide it',!(await anims()).length&&await q(()=>getComputedStyle(document.querySelector('.more-fab-sheet')).transform==='none'||/matrix\(1, 0, 0, 1, 0, 0\)/.test(getComputedStyle(document.querySelector('.more-fab-sheet')).transform)),mf);
 // complaint update: a double press adds ONE update
 await pg.setViewportSize({width:1280,height:800});
 await q(()=>{window.save=async()=>{await new Promise(r=>setTimeout(r,600));return true};state.complaints=[{id:'CP9',customer:'A',category:'Other',priority:'Low',status:'Open',createdAt:new Date().toISOString(),updates:[],photos:[]}];state.userRoles[0].pages.push('complaints');state.page='complaints';state._dueNoteAlert=null;render();openModal('complaint:CP9')});await pg.waitForTimeout(400);
 await q(()=>{const f=document.getElementById('form-complaint');f.elements['logUpdate'].value='Called the customer';const b=document.getElementById('btn-add-complaint-update');b.click();b.click();});await pg.waitForTimeout(1500);
 check('complaint: pressing + Add update twice adds ONE update',await q(()=>state.complaints[0].updates.filter(u=>u.note==='Called the customer').length===1),await q(()=>state.complaints[0].updates.length));
 check('no page errors',errs.length===0,errs);
 console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();process.exit(fail?1:0);})();

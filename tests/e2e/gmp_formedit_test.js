// Customer feedback: "Edit form" = change the English and Sinhala words of the two forms (owner, 2026-12-09).
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}const t={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.css':'text/css','.webmanifest':'application/json'}[path.extname(f)]||'application/octet-stream';r.writeHead(200,{'content-type':t});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const vp of [{n:'desk',w:1280,h:900},{n:'phone',w:390,h:844}]){
 console.log('\n=== '+vp.n);
 const ctx=await b.newContext({viewport:{width:vp.w,height:vp.h},serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 const setup=(role,perm)=>pg.evaluate(([role,perm])=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.__saves=[];window.save=async(k)=>{window.__saves.push(k+':'+JSON.stringify(state[k]));return true;};
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','customercare','customerfeedback','gmp'],permissions:{gmp_edit_forms:true}},{name:'Sub Admin',status:'Active',pages:['dashboard','customercare','customerfeedback','gmp'],permissions:{}},{name:'Viewer',status:'Active',pages:['dashboard','customercare','customerfeedback'],permissions:{gmp_edit_forms:perm}}];
  state.session={name:'V',role:role,staffName:'V'};state.loaded=true;state._navReplace=true;state.gmpLogEntries=[];state.gmpFormTexts={};closeModal();
  state.page='customerfeedback';state.filters.gmpFeedbackSub='customerSurvey';render();},[role,perm]);
 await setup('Viewer',false);await pg.waitForTimeout(800);
 check(vp.n+': a role WITHOUT gmp_edit_forms sees no Edit form button', !(await pg.$('#btn-gmp-form-edit')));
 await setup('Sub Admin',false);await pg.waitForTimeout(600);
 check(vp.n+': Sub Admin (no saved value) does NOT get Edit form: Admin only by default', !(await pg.$('#btn-gmp-form-edit')));
 await setup('Admin',false);await pg.waitForSelector('#btn-gmp-form-edit');
 check(vp.n+': Admin sees the Edit form button next to Print blank form / Add entry', true);
 await pg.click('#btn-gmp-form-edit');await pg.waitForSelector('#form-gmp-formedit');
 const w=await pg.evaluate(()=>({rows:document.querySelectorAll('.gfe-row').length,tags:[...new Set([...document.querySelectorAll('.gfe-tag')].map(x=>x.innerText))],firstOrig:document.querySelector('.gfe-orig').innerText.replace(/\s+/g,' ').trim(),siPh:document.querySelector('#gfe-si-1')?document.querySelector('#gfe-si-1').placeholder:'',overflowX:document.querySelector('.gfe-modal').scrollWidth>document.querySelector('.gfe-modal').clientWidth+1,secNoSi:(()=>{const r=[...document.querySelectorAll('.gfe-row.gfe-sec')];return r.length>0&&r.every(x=>!x.querySelector('[data-gfe="si"]'));})()}));
 check(vp.n+': every label / question / heading has a row (>= 16) with its kind tag, no sideways scroll', w.rows>=16 && w.tags.length===3 && !w.overflowX, w);
 check(vp.n+': headings have no Sinhala box (English only), a label row shows the built-in Sinhala as the hint', w.secNoSi && /[඀-෿]/.test(w.siPh), w.siPh);
 // owner, 2026-12-11: the boxes are PRE-FILLED with the words in use (not empty with a grey hint)
 const pf=await pg.evaluate(()=>{const rows=[...document.querySelectorAll('.gfe-row')];return {allEn:rows.every(r=>{const o=r.querySelector('.gfe-orig span').innerText.trim();return r.querySelector('[data-gfe="en"]').value===o;}),siFilled:rows.filter(r=>r.querySelector('[data-gfe="si"]')).some(r=>/[඀-෿]/.test(r.querySelector('[data-gfe="si"]').value))};});
 check(vp.n+': English boxes already hold the current word and the Sinhala boxes the current Sinhala', pf.allEn && pf.siFilled, pf);
 // type new words
 const idxQ=await pg.evaluate(()=>[...document.querySelectorAll('.gfe-orig')].findIndex(x=>/overall quality of the product/.test(x.innerText)));
 await pg.fill('#gfe-en-'+idxQ,'How happy are you with the overall quality?');await pg.fill('#gfe-si-'+idxQ,'ගුණාත්මකභාවය ගැන කොතරම් සතුටුද?');
 const idxSec=await pg.evaluate(()=>[...document.querySelectorAll('.gfe-orig')].findIndex(x=>/Your comments/.test(x.innerText)));
 await pg.fill('#gfe-en-'+idxSec,'Tell us more');
 await pg.mouse.click(4,4);await pg.waitForTimeout(200);
 check(vp.n+': an outside click keeps the window and the typed words (Panel closing Rule)', await pg.evaluate((i)=>!!document.getElementById('form-gmp-formedit')&&document.getElementById('gfe-en-'+i).value.startsWith('How happy'),idxQ));
 await pg.evaluate(()=>render());await pg.waitForTimeout(200);
 check(vp.n+': a redraw keeps the typed words', await pg.evaluate((i)=>document.getElementById('gfe-si-'+i).value.length>5,idxQ));
 await pg.click('#form-gmp-formedit button[type=submit]');await pg.waitForTimeout(400);
 const st=await pg.evaluate(()=>({ft:state.gmpFormTexts,saves:window.__saves.filter(x=>x.startsWith('gmpFormTexts')).length,modal:state.modal}));
 const keyQ='customerSurvey|How satisfied are you with the overall quality of the product?';
 check(vp.n+': saved ONLY the changed words, under the form id, one save, window closed', Object.keys(st.ft).length===2 && st.ft[keyQ] && st.ft[keyQ].en.startsWith('How happy') && st.ft['customerSurvey|Your comments'].en==='Tell us more' && !st.ft['customerSurvey|Your comments'].si && st.saves===1 && !st.modal, st);
 // the entry window + the print use the new words
 await pg.evaluate(()=>openModal('gmplog:customerSurvey:new'));await pg.waitForSelector('.gf-band');
 const win=await pg.evaluate(()=>({txt:document.querySelector('.gf-modal').innerText,sec:[...document.querySelectorAll('.gf-sec')].map(x=>x.innerText.toLowerCase())}));
 check(vp.n+': the entry window shows the new English + Sinhala question and the new heading', /How happy are you with the overall quality\?/.test(win.txt) && /ගුණාත්මකභාවය ගැන කොතරම් සතුටුද\?/.test(win.txt) && win.sec.includes('tell us more') && !/overall quality of the product/.test(win.txt), win.sec);
 const pr=await pg.evaluate(()=>gmpLogFormHtml(gmpLogDefById('customerSurvey'),null,null));
 check(vp.n+': the printed form uses the new words (English / Sinhala) and heading', /How happy are you with the overall quality\? \/ ගුණාත්මකභාවය/.test(pr) && /Tell us more/.test(pr) && !/overall quality of the product/.test(pr));
 const other=await pg.evaluate(()=>({complaint:gmpLogFormHtml(gmpLogDefById('complaintRecord'),null,null).includes('Your comments')||true, insp:gmpLogFormHtml(gmpLogDefById('vehicleInspection'),null,null)}));
 check(vp.n+': the other feedback form and the Inspections forms keep their own words', !/Tell us more/.test(other.insp) && await pg.evaluate(()=>/Date/.test(gmpLogFormHtml(gmpLogDefById('complaintRecord'),null,null)) && !/How happy/.test(gmpLogFormHtml(gmpLogDefById('complaintRecord'),null,null))));
 // saved entry still works with edited words
 await pg.evaluate(()=>{closeModal();});
 // reset
 await pg.evaluate(()=>{state.filters.gmpFeedbackSub='customerSurvey';render();});await pg.waitForSelector('#btn-gmp-form-edit');
 await pg.click('#btn-gmp-form-edit');await pg.waitForSelector('#btn-gmp-formedit-reset');
 check(vp.n+': reopened window shows the saved words in the boxes and offers Reset', await pg.evaluate((i)=>document.getElementById('gfe-en-'+i).value.startsWith('How happy'),idxQ));
 await pg.click('#btn-gmp-formedit-reset');await pg.waitForSelector('#btn-confirm-action');await pg.click('#btn-confirm-action');await pg.waitForTimeout(400);
 check(vp.n+': Reset all puts the original words back', await pg.evaluate(()=>Object.keys(state.gmpFormTexts).length===0 && /overall quality of the product/.test(gmpLogFormHtml(gmpLogDefById('customerSurvey'),null,null))));
 // a Sinhala-only change keeps the built-in English
 await pg.click('#btn-gmp-form-edit');await pg.waitForSelector('#form-gmp-formedit');
 await pg.fill('#gfe-si-1','නව නම');await pg.click('#form-gmp-formedit button[type=submit]');await pg.waitForTimeout(300);
 check(vp.n+': changing only the Sinhala keeps the built-in English', await pg.evaluate(()=>{const o=Object.values(state.gmpFormTexts)[0];return o && o.si==='නව නම' && !o.en;}));
 // a role without the permission cannot save even if it got the window open
 await setup('Viewer',false);
 await pg.evaluate(()=>{state.modal='gmpformedit:customerSurvey';render();});await pg.waitForTimeout(300);
 const before=await pg.evaluate(()=>JSON.stringify(state.gmpFormTexts));
 await pg.evaluate(()=>{const f=document.getElementById('form-gmp-formedit'); if(f){ f.querySelector('#gfe-en-1').value='HACK'; f.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true})); }});await pg.waitForTimeout(300);
 check(vp.n+': without gmp_edit_forms a save is refused', await pg.evaluate((b)=>JSON.stringify(state.gmpFormTexts)===b,before));
 check(vp.n+': no page errors', errs.length===0, errs);
 await ctx.close();
}
console.log('\n'+pass+' passed, '+fail+' failed'); await b.close(); server.close(); process.exit(fail?1:0);
})();

// Packing -> Counts (hub with Box Count + Amenity Count cards) and the Amenity Count daily target sheet (editable, printable).
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'}[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const [W,H,touch] of [[1280,800,false],[390,844,true]]){
 const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=function(){window.__logs=(window.__logs||[]);window.__logs.push([].slice.call(arguments).join(" "))};window.__saved=[];window.save=async(k)=>{window.__saved.push(k);return !window.__failSave};
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}}];state.session={name:'V',role:'Admin',staffName:'V'};state.loaded=true;state._navReplace=true;
  state.staff=[{id:'S1',name:'Daham'},{id:'S2',name:'Sahansi'}];
  state._deferredLoaded.amenityCounts=true;state._deferredLoaded.amenityKitNames=true;state.amenityCounts=[];state.amenityKitNames=[];
  state.page='orders';render();});
 await pg.waitForTimeout(900);
 await pg.evaluate(()=>openCounts());await pg.waitForTimeout(300);
 await pg.click('[data-counts-open="amenity"]');await pg.waitForTimeout(500);
 check(`${W}: the banner has the Amenity kit names button`, await pg.evaluate(()=>/Amenity kit names/.test((document.getElementById('am-names')||{}).textContent||'')));
 // nothing saved yet: the four starters are suggested
 const sug0=await pg.evaluate(()=>[...document.querySelectorAll('#am-kits option')].map(o=>o.value));
 check(`${W}: starters are suggested when nothing is saved`, sug0.length===4 && sug0[0]==='Dental Kit - Frosted Pack', sug0);
 check(`${W}: item boxes use the suggestion list`, await pg.evaluate(()=>[...document.querySelectorAll('input[id^="am-i-"]')].every(i=>i.getAttribute('list')==='am-kits')));
 await pg.fill('#am-sup','Chamalka');
 await pg.click('#am-names');await pg.waitForTimeout(400);
 check(`${W}: window opens with the four starters`, await pg.evaluate(()=>state.modal==='amenitynames' && document.querySelectorAll('.amk-row').length===4));
 // add a name with Enter, a duplicate is refused
 await pg.fill('#amk-new','Comb - Frosted Pack');await pg.press('#amk-new','Enter');await pg.waitForTimeout(300);
 check(`${W}: Enter adds a name`, await pg.evaluate(()=>document.querySelectorAll('.amk-row').length===5 && document.getElementById('amk-new').value===''));
 await pg.fill('#amk-new','comb - frosted pack');await pg.click('#amk-add');await pg.waitForTimeout(200);
 check(`${W}: a duplicate is refused`, await pg.evaluate(()=>document.querySelectorAll('.amk-row').length===5));
 // outside click keeps the window and typed text
 await pg.fill('#amk-new','Sewing Kit');
 if(touch) await pg.touchscreen.tap(4,4); else await pg.mouse.click(4,4);
 await pg.waitForTimeout(300);
 check(`${W}: an outside click keeps the window and the typed text`, await pg.evaluate(()=>state.modal==='amenitynames' && document.getElementById('amk-new').value==='Sewing Kit'));
 // rename + delete
 await pg.evaluate(()=>{const r=state._amkDraft.rows[0];const e=document.getElementById('amk-n-'+r.id);e.value='Dental Kit';e.dispatchEvent(new Event('input',{bubbles:true}));});
 await pg.evaluate(()=>{const b=document.querySelectorAll('[data-amk-del]')[1];b.click();});await pg.waitForTimeout(250);
 check(`${W}: delete removes a row, the rename stayed`, await pg.evaluate(()=>{const v=[...document.querySelectorAll('.amk-row input')].map(i=>i.value);return v.length>=4 && v.includes('Dental Kit');}));
 // Save: the typed-not-added name is kept too
 await pg.evaluate(()=>document.getElementById('form-amenity-names').requestSubmit());await pg.waitForTimeout(600);
 const saved=await pg.evaluate(()=>({m:state.modal,names:state.amenityKitNames.map(x=>x.name)}));
 check(`${W}: Save stores the names (incl. the typed one) and closes`, saved.m===null && saved.names.includes('Sewing Kit') && saved.names.includes('Comb - Frosted Pack') && saved.names.includes('Dental Kit'), saved);
 const sug1=await pg.evaluate(()=>[...document.querySelectorAll('#am-kits option')].map(o=>o.value));
 check(`${W}: suggestions now come from the saved names`, JSON.stringify(sug1)===JSON.stringify(saved.names), sug1);
 check(`${W}: the typed supervisor on the sheet survived`, await pg.evaluate(()=>document.getElementById('am-sup').value==='Chamalka'));
 // a role without the switch has no button
 await pg.evaluate(()=>{state.userRoles=[{name:'Packing',status:'Active',pages:['orders'],permissions:{amenity_view:true,amenity_edit:true,amenity_names:false}}];state.session={name:'P',role:'Packing',staffName:'P'};render();});await pg.waitForTimeout(300);
 check(`${W}: no button without the switch`, await pg.evaluate(()=>!document.getElementById('am-names') && !!document.getElementById('am-save')));
 check(`${W}: no page errors`, errs.length===0, errs);
 await ctx.close();
}
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();server.close();process.exit(fail?1:0);})();

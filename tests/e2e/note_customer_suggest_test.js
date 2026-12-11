// Customer name suggestions while writing a note (owner, 2026-12-11: "when note creating at least suggest customer name").
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'}[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const [W,H,touch] of [[1280,800,false],[390,844,true]]){
 const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Packing',status:'Active',pages:['dashboard','orders'],permissions:{notes_access:true}}];state.session={name:'Nimal',role:'Packing',staffName:'Nimal'};state.loaded=true;state._navReplace=true;
  state.customers=[];   // a role WITHOUT the Customers page: the names come from the orders
  state.orders=[{id:'O1',orderNumber:'SO1',customer:'Fort Windshire',stage:0},{id:'O2',orderNumber:'SO2',customer:'Fort Wellington Hotel',stage:1},{id:'O3',orderNumber:'SO3',customer:'Orelia Villa',stage:1},{id:'O4',orderNumber:'SO4',customer:'fort windshire',stage:1}];
  state.personalNotes=[];state.page='dashboard';render();});
 await pg.waitForTimeout(500);
 const sel=touch?'#note-compose-text':'#nw-quick';
 await pg.evaluate((touch)=>{ if(touch){ state._notesFabOpen=true; state._notesFabFresh=true; } else { nwS().open=true; } state.page='dashboard'; render(); },touch);
 await pg.waitForSelector(sel);await pg.waitForTimeout(500);
 const names=()=>pg.evaluate(()=>[...document.querySelectorAll('#noa-sug [data-noa-sug]')].map(b=>b.textContent));
 await pg.click(sel);await pg.keyboard.type('call fort',{delay:30});await pg.waitForTimeout(150);
 let n=await names();
 check(`${W}: typing "fort" lists the matching customers from the orders (no duplicates)`, n.length===2 && n.includes('Fort Windshire') && n.includes('Fort Wellington Hotel'), n);
 await pg.keyboard.type('w',{delay:30});await pg.waitForTimeout(100);await pg.keyboard.type('ind',{delay:30});await pg.waitForTimeout(150);
 n=await names();check(`${W}: it narrows while typing ("fortwind" matches "Fort Windshire", spaces ignored)`, n.length===1 && n[0]==='Fort Windshire', n);
 const box=await pg.evaluate(()=>{const b=document.getElementById('noa-sug').getBoundingClientRect();return {l:b.left,r:b.right,w:innerWidth,t:b.top,bt:b.bottom,h:innerHeight}});
 check(`${W}: the list is on screen`, box.l>=0&&box.r<=box.w&&box.t>=0&&box.bt<=box.h, box);
 // pick by tap / click
 if(touch) await pg.tap('[data-noa-sug="0"]'); else await pg.click('[data-noa-sug="0"]');
 await pg.waitForTimeout(250);
 const v=await pg.evaluate((sel)=>({v:document.querySelector(sel).value,list:!!document.getElementById('noa-sug'),focus:document.activeElement&&document.activeElement.id}),sel);
 check(`${W}: picking replaces the typed words with the full name`, v.v==='call Fort Windshire ' && !v.list, v);
 check(`${W}: the box keeps focus after picking`, v.focus===sel.slice(1), v);
 // keyboard: arrows + Enter; Tab picks the first; Enter alone does not pick
 await pg.fill(sel,'');await pg.keyboard.type('ore',{delay:30});await pg.waitForTimeout(150);
 n=await names();check(`${W}: the start of the name matches ("ore" -> Orelia Villa)`, n.length===1&&n[0]==='Orelia Villa', n);
 await pg.fill(sel,'');await pg.keyboard.type('vil',{delay:30});await pg.waitForTimeout(150);
 n=await names();check(`${W}: the last word as the start of any word of a name ("vil" -> Orelia Villa)`, n.length===1&&n[0]==='Orelia Villa', n);
 await pg.keyboard.press('Escape');await pg.waitForTimeout(100);
 check(`${W}: Escape hides the list`, await pg.evaluate(()=>!document.getElementById('noa-sug')));
 await pg.fill(sel,'');await pg.keyboard.type('fort',{delay:30});await pg.waitForTimeout(150);
 await pg.keyboard.press('ArrowDown');await pg.keyboard.press('ArrowDown');await pg.keyboard.press('Enter');await pg.waitForTimeout(200);
 const v2=await pg.evaluate((sel)=>document.querySelector(sel).value,sel);
 check(`${W}: arrow keys + Enter pick the highlighted one`, /^Fort (Windshire|Wellington Hotel) $/.test(v2), v2);
 await pg.fill(sel,'');await pg.keyboard.type('fort',{delay:30});await pg.waitForTimeout(150);await pg.keyboard.press('Tab');await pg.waitForTimeout(200);
 const v3=await pg.evaluate((sel)=>document.querySelector(sel).value,sel);
 check(`${W}: Tab picks the first suggestion`, /^Fort (Windshire|Wellington Hotel) $/.test(v3), v3);
 // no suggestion for unrelated words / short fragments, and nothing breaks without data
 await pg.fill(sel,'');await pg.keyboard.type('buy mi',{delay:30});await pg.waitForTimeout(150);
 check(`${W}: no list for unrelated text`, await pg.evaluate(()=>!document.getElementById('noa-sug')));
 await pg.evaluate(()=>{state.orders=[];state.customers=[];});await pg.fill(sel,'');await pg.keyboard.type('fort',{delay:30});await pg.waitForTimeout(150);
 check(`${W}: no list when there are no customer names`, await pg.evaluate(()=>!document.getElementById('noa-sug')));
 // customers list names are used too
 await pg.evaluate(()=>{state.customers=[{id:'C9',name:'Zeta Hotel'}];});await pg.fill(sel,'');await pg.keyboard.type('zet',{delay:30});await pg.waitForTimeout(150);
 n=await names();check(`${W}: names from the Customers list are offered too`, n.length===1&&n[0]==='Zeta Hotel', n);
 check(`${W}: no page errors`, errs.length===0, errs);
 await pg.screenshot({path:`/tmp/noa_sug_${W}.png`});
 await ctx.close();
}
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();server.close();process.exit(fail?1:0);})();

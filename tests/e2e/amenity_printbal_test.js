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
 const ids=await pg.evaluate(()=>state._amen.rows.map(r=>r.id));
 await pg.fill('#am-t-'+ids[0],'2000');await pg.fill('#am-a-'+ids[0],'1450');
 const cols=async blank=>pg.evaluate((b)=>{const h=document.createElement('div');h.innerHTML=amenityPrintHtml(b);return {ths:[...h.querySelectorAll('th')].map(t=>t.textContent.trim()),tds:h.querySelector('tbody tr').children.length,cols:h.querySelectorAll('col').length,all:[...h.querySelectorAll('tbody tr')].every(r=>r.children.length===h.querySelectorAll('th').length)};},blank);
 let c=await cols(false);
 check(`${W}: default prints the Balance column`, c.ths.includes('Balance') && c.tds===6 && c.cols===6 && c.all, c);
 check(`${W}: the Print balance tick is on and visible`, await pg.evaluate(()=>{const e=document.getElementById('am-printbal');return !!e && e.checked && e.offsetParent!==null;}));
 await pg.evaluate(()=>{const e=document.getElementById('am-printbal');e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));});
 c=await cols(false);
 check(`${W}: unticked = no Balance column, every row has 5 cells`, !c.ths.includes('Balance') && c.tds===5 && c.cols===5 && c.all, c);
 c=await cols(true);
 check(`${W}: the blank sheet follows it too`, !c.ths.includes('Balance') && c.all, c);
 await pg.evaluate(()=>render());await pg.waitForTimeout(300);
 check(`${W}: the choice survives a redraw and is remembered on this device`, await pg.evaluate(()=>!document.getElementById('am-printbal').checked && localStorage.getItem('audrey_am_printbal')==='0'));
 if(W>=761){
  await pg.evaluate(()=>{state._amen.rows.forEach(r=>{});amenityPrint(false);});await pg.waitForTimeout(500);
  const pdf=await pg.evaluate(()=>{const a=document.getElementById('print-area');return {hasBal:/Balance/.test(a.textContent),has:/Dental Kit/.test(a.textContent),bal550:/550/.test(a.textContent)};});
  check(`${W}: the print area has the items but no Balance / 550`, pdf.has && !pdf.hasBal && !pdf.bal550, pdf);
  await pg.pdf({format:'A4',landscape:true}).then(b=>check(`${W}: still one landscape page`, (b.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length===1));
 }
 await pg.evaluate(()=>{const e=document.getElementById('am-printbal');e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}));});
 check(`${W}: ticking it again brings the column back`, (await cols(false)).ths.includes('Balance'));
 check(`${W}: no page errors`, errs.length===0, errs);
 await ctx.close();
}
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();server.close();process.exit(fail?1:0);})();

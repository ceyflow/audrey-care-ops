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
 if(W>=761){
  for(const blank of [false,true]){
   await pg.evaluate((b)=>{window.appPrint=function(){};amenityPrint(b);},blank);await pg.waitForTimeout(400);
   const spec=await pg.evaluate(()=>({css:document.getElementById('gmp-report-page').textContent,s:appPrintPageSpec()}));
   check(`${W}: ${blank?'blank':'filled'} sheet has a 25 mm LEFT margin in the page rule`, /margin:10mm 10mm 10mm 25mm/.test(spec.css), spec.css);
   check(`${W}: the iPhone PDF path reads the same margins`, spec.s.ml===25 && spec.s.mr===10 && spec.s.mg===10 && spec.s.mb===10 && spec.s.w===297, spec.s);
   const buf=await pg.pdf({preferCSSPageSize:true,printBackground:true});
   const pages=(buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length;
   check(`${W}: ${blank?'blank':'filled'} sheet is still ONE landscape page`, pages===1, pages);
   fs.writeFileSync('/tmp/amenity_margin_'+(blank?'blank':'filled')+'.pdf',buf);
  }
 }
 // the other prints keep their single-value margins
 const other=await pg.evaluate(()=>{const el=document.createElement('style');el.id='gmp-report-page';el.textContent='@page{size:A4 landscape;margin:8mm}';document.head.appendChild(el);const r=appPrintPageSpec();el.remove();return r;});
 check(`${W}: a single margin value still means the same on all four sides`, other.ml===8 && other.mr===8 && other.mg===8 && other.mb===8, other);
 check(`${W}: no page errors`, errs.length===0, errs);
 await ctx.close();
}
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();server.close();process.exit(fail?1:0);})();

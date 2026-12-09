// Printing on an iPhone Home Screen app (owner, 2026-12-09: "in here print button not working"): window.print() does nothing there, so every Print button now goes through appPrint(),
// which draws the same #print-area sheet into a PDF and offers Share / Print. Needs the CDN (html2canvas + jsPDF) once; skipped with a message if it cannot be reached.
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}const t={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.css':'text/css','.webmanifest':'application/json'}[path.extname(f)]||'application/octet-stream';r.writeHead(200,{'content-type':t});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
const pages=b=>(b.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length;
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,serviceWorkers:'block',acceptDownloads:true});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;window.__printed=0;window.print=()=>{window.__printed++};
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','gmp'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  const d=GMP_CHECKLIST_DEFS[0],c={};d.tasks.forEach((t,i)=>{for(let day=1;day<=4;day++)c[t.code+'_'+day]='OK';});c[d.tasks[1].code+'_2']='NOTOK';
  state.gmpChecklistEntries=[{id:'E1',checklistId:d.id,year:2026,month:12,cells:c}];state.gmpCalibrationInstruments=[];state.gmpLogEntries=[];state.gmpPestEntries=[];
  state.page='gmp';state.filters.docsTab='gmp';state.filters.gmpSection='cleaning';state.filters.gmpChecklistView='grid';state.filters.gmpChecklistId=d.id;state.filters.gmpChecklistPeriod='2026-12';render();});
 await pg.waitForSelector('#btn-checklist-print',{timeout:8000});
 // 1) a normal browser: still window.print()
 await pg.tap('#btn-checklist-print');await pg.waitForTimeout(500);
 check('normal browser: Print month still calls window.print() and shows no PDF card',await pg.evaluate(()=>window.__printed===1&&!document.getElementById('pdfr')));
 // 2) iPhone Home Screen app (forced): PDF path
 await pg.evaluate(()=>{window.__forcePdfPrint=true;});
 await pg.tap('#btn-checklist-print');
 let ready=true;try{await pg.waitForSelector('#pdfr',{timeout:45000});}catch(e){ready=false;}
 if(!ready){ console.log('SKIP: the PDF libraries could not be loaded from the CDN here ->',errs); check('CDN reachable (needed once for this test)',false); }
 else{
  const r=await pg.evaluate(async()=>{const f=window.__pdfReadyFile;const buf=new Uint8Array(await f.arrayBuffer());let s='';for(let i=0;i<buf.length;i++)s+=String.fromCharCode(buf[i]);return {name:f.name,type:f.type,size:f.size,head:s.slice(0,5),pageCount:(s.match(/\/Type\s*\/Page[^s]/g)||[]).length,mb:(s.match(/\/MediaBox\s*\[[^\]]*\]/)||[''])[0],printed:window.__printed,card:document.getElementById('pdfr').innerText.replace(/\s+/g,' '),openHref:document.getElementById('pdfr-open').href.slice(0,5)};});
  check('PDF made on the phone: a real PDF file with a name',r.head==='%PDF-'&&r.type==='application/pdf'&&/^Audrey-\d{8}-\d{4}\.pdf$/.test(r.name)&&r.size>8000,r);
  check('the monthly report is ONE landscape page (A4 297 x 210)',r.pageCount===1&&/MediaBox \[0 0 84[12]\.\d+ 59[56]\.\d+\]/.test(r.mb),[r.pageCount,r.mb]);
  check('window.print() was NOT called a second time (the PDF path replaced it)',r.printed===1);
  check('the card says it is ready and has Share / Print + Open + Close',/Your PDF is ready/.test(r.card)&&/Share \/ Print/.test(r.card)&&/Open the PDF/.test(r.card)&&/Close/.test(r.card)&&r.openHref==='blob:');
  await pg.screenshot({path:'/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/pdf_ready.png'});
  // share button uses the share sheet with the file
  await pg.evaluate(()=>{window.__shared=null;navigator.canShare=()=>true;navigator.share=async(d)=>{window.__shared={n:d.files[0].name,t:d.title};};});
  await pg.tap('#pdfr-share');await pg.waitForTimeout(300);
  check('Share / Print hands the PDF to the iPhone share sheet',await pg.evaluate(()=>!!window.__shared&&/\.pdf$/.test(window.__shared.n)),await pg.evaluate(()=>window.__shared));
  await pg.tap('#pdfr-close');await pg.waitForTimeout(200);
  check('Close removes the card',await pg.evaluate(()=>!document.getElementById('pdfr')));
  // print ALL lists = one page per checklist
  await pg.evaluate(()=>document.getElementById('btn-checklist-print-all').click());await pg.waitForTimeout(4000);await pg.waitForSelector('#pdfr',{timeout:60000});
  const n=await pg.evaluate(async()=>{const f=window.__pdfReadyFile;const buf=new Uint8Array(await f.arrayBuffer());let s='';for(let i=0;i<buf.length;i++)s+=String.fromCharCode(buf[i]);return {pages:(s.match(/\/Type\s*\/Page[^s]/g)||[]).length,defs:gmpAllChecklistDefs().length};});
  check('Print all lists = one PDF page per checklist',n.pages===n.defs,n);
 }
 check('no page errors',errs.length===0,errs);
 console.log('\n'+pass+' passed, '+fail+' failed'); await b.close(); server.close(); process.exit(fail?1:0);
})();

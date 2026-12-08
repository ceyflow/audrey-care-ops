const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT=require('path').resolve(__dirname,'..','..'), OUT='/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/qr'; fs.mkdirSync(OUT,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''));};
(async()=>{
  await new Promise(r=>server.listen(0,r)); const port=server.address().port;
  const browser=await chromium.launch(); const ctx=await browser.newContext({viewport:{width:1280,height:900},deviceScaleFactor:2}); const page=await ctx.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push(e.message));
  await page.route('**/*.supabase.co/**', r=>{ if(r.request().method()==='OPTIONS') return r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}); return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}); });
  await page.goto(`http://localhost:${port}/index.html`); await page.waitForSelector('#app *'); await page.waitForTimeout(700);
  await page.evaluate(async()=>{ await ensureQrLib(); });
  const measure=(over)=>page.evaluate((over)=>{
    const T=Object.assign({}, printTpl('sticker'), over||{});
    const host=document.createElement('div'); host.id='qh'; host.style.cssText='position:fixed;left:20px;top:20px;z-index:99999;background:#ccc;padding:10px;'; host.innerHTML=vesselStickerHtml(peSampleStickerData(), T); document.body.appendChild(host);
    const st=host.querySelector('.vsticker').getBoundingClientRect(), qr=host.querySelector('.vs-qrbox'), qb=qr?qr.getBoundingClientRect():null, co=host.querySelector('.vs-co'), cb=co?co.getBoundingClientRect():null, w=host.querySelector('.vs-write').getBoundingClientRect(), lines=[...host.querySelectorAll('.vs-l')].map(l=>l.getBoundingClientRect());
    const out={stTop:st.top, stBottom:st.bottom, qrTop:qb&&qb.top, qrBottom:qb&&qb.bottom, qrH:qb&&qb.height, coTop:cb&&cb.top, coBottom:cb&&cb.bottom, writeH:w.height, lastLineBottom:lines.length?lines[lines.length-1].bottom:null, mm:st.height/50};
    host.remove(); return out; }, over);
  const d=await measure({}); const px=d.mm;
  check('default size: everything inside the label, company name visible', d.coBottom<=d.stBottom+0.5 && d.qrBottom<=d.coTop+0.5, d);
  const a=await measure({qrSize:18}), b=await measure({qrSize:22}), c=await measure({qrSize:40});
  check('bigger QR (18, 22): QR TOP moves UP, QR bottom and company name stay in place', a.qrTop<d.qrTop-2 && b.qrTop<a.qrTop-2 && Math.abs(a.qrBottom-d.qrBottom)<1.5 && Math.abs(b.qrBottom-d.qrBottom)<1.5 && Math.abs(b.coTop-d.coTop)<1.5, {d:[d.qrTop,d.qrBottom,d.coTop].map(Math.round), a:[a.qrTop,a.qrBottom,a.coTop].map(Math.round), b:[b.qrTop,b.qrBottom,b.coTop].map(Math.round)});
  check('the empty writing space gives way (gets smaller), the detail lines above stay', a.writeH<d.writeH-1 && Math.abs(a.lastLineBottom-d.lastLineBottom)<0.5, {w:[d.writeH,a.writeH,b.writeH].map(x=>+(x/px).toFixed(1)), line:[d.lastLineBottom,a.lastLineBottom]});
  check('QR 22 mm does not remove the company name', b.coBottom<=b.stBottom+0.5, b);
  check('QR 40 mm (too big): capped, the company name and the lines above are still all there', c.coBottom<=c.stBottom+0.5 && c.qrTop>=c.lastLineBottom-0.5 && c.qrH/px<=27, {qrMm:+(c.qrH/px).toFixed(1), coBottom:c.coBottom, stBottom:c.stBottom});
  const n=await measure({showCompany:false, qrSize:22}); check('company name off: QR can use that room, still inside', n.qrBottom<=n.stBottom+0.5, n);
  const q=await measure({showQr:false}); check('QR off: unchanged, company still inside', q.qrTop===null && q.coBottom<=q.stBottom+0.5);
  const small=await measure({qrSize:10}); check('smaller QR: stays at the bottom (room opens above it)', Math.abs(small.qrBottom-d.qrBottom)<1.5 && small.qrTop>d.qrTop, {sm:small.qrBottom,d:d.qrBottom});
  // visual + PDF
  for(const [nm,over] of [['default',{}],['qr22',{qrSize:22}],['qr40',{qrSize:40}]]){
    await page.evaluate((over)=>{ const T=Object.assign({}, printTpl('sticker'), over); const host=document.createElement('div'); host.id='qh'; host.style.cssText='position:fixed;left:0;top:0;z-index:99999;background:#fff;padding:12px;zoom:3;'; host.innerHTML=vesselStickerHtml(peSampleStickerData(), T); document.body.appendChild(host); }, over);
    await page.screenshot({path:`${OUT}/${nm}.png`, clip:{x:0,y:0,width:520,height:520}}); await page.evaluate(()=>document.getElementById('qh').remove());
  }
  // Settings -> Prints edits -> Batch sticker preview with a big QR size
  await page.evaluate(()=>{
    window.handleExpiredSignIn=async()=>{}; window.pingServerLastSeen=async()=>{}; window.logActivity=()=>{}; window.save=async()=>true;
    state.session={name:'Admin',role:'Admin',staffName:'Admin'}; state.loaded=true; state._navReplace=true; state.page='settings';
  });
  const pdfOk=await page.evaluate(()=>{ const T=Object.assign({}, printTpl('sticker'), {qrSize:22}); document.getElementById('print-area').innerHTML=vesselStickerHtml(peSampleStickerData(), T); const st=document.createElement('style'); st.textContent='@page{size:50mm 50mm;margin:0}'; document.head.appendChild(st); return true; });
  await page.emulateMedia({media:'print'}); const pdf=await page.pdf({width:'50mm',height:'50mm',printBackground:true,preferCSSPageSize:true});
  const pages=(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length; check('QR 22 mm prints on exactly one 50 x 50 mm page', pages===1, pages);
  check('no page errors', errs.length===0, errs);
  await browser.close(); server.close(); console.log(`\n${pass} passed, ${fail} failed`);
})();

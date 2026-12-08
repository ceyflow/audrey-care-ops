const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..'), OUT='/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/attall';
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1400,height:1000}});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
await pg.evaluate(()=>{window.save=async()=>true;window.logActivity=()=>{};window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logOut=async()=>{};state.session={name:'Admin',role:'Admin',staffName:'Admin'};state.loaded=true;state.page='settings';state._navReplace=true;state.filters=state.filters||{};render();});
await pg.waitForTimeout(500);
const r=await pg.evaluate(()=>{ const keys=[...PRINT_DEFS.attendance.groups.flatMap(g=>g.fields.map(f=>f.k))]; const dup=keys.filter((k,i)=>keys.indexOf(k)!==i);
  const T=printDefaults('attendance'); let html=''; try{ state._peId='attendance'; html=renderPrintEditsPanel(); }catch(e){ html='ERR '+e.message; }
  return {keys:keys.length,dup,def:{s:T.startTime,e:T.endTime,f:T.otFrom,n:T.otNeeds,r:T.otRate,p:T.signPosition},hasFields:['startTime','otRate','signPosition','showSign','showWorked','wNoOut'].every(k=>keys.includes(k)),editor:html.slice(0,60),editorHasTimes:/Work starts/.test(html)&&/Position of who signs/.test(html)};});
check('no duplicate field keys',r.dup.length===0,r.dup);
check('defaults 08:30 / 18:00 / 18:00 / 19:00, rate 0, position Operations Manager',r.def.s==='08:30'&&r.def.e==='18:00'&&r.def.f==='18:00'&&r.def.n==='19:00'&&r.def.r===0&&r.def.p==='Operations Manager',r.def);
check('new fields exist',r.hasFields);
check('editor draws the new groups',r.editorHasTimes&&!/^ERR/.test(r.editor),r.editor);
// invalid typed times fall back
const f=await pg.evaluate(()=>{state.printTemplates={attendance:{startTime:'abc',endTime:'25:99',otFrom:'',otNeeds:'7pm',otRate:'x'}};const R=attRules();return R;});
check('bad typed values fall back to the defaults',f.start===510&&f.end===1080&&f.otFrom===1080&&f.otNeeds===1140&&f.rate===0,f);
// 31-day PDF one page, with pay on and a long position
const html=await pg.evaluate(()=>{state.printTemplates={attendance:{otRate:750,signPosition:'Operations Manager'}};const d=peSampleAttendance();d.signPosition='Deputy General Manager (Operations)';return attendancePrintHtml(d,printTpl('attendance'));});
const pp=await ctx.newPage();await pp.setContent('<html><body style="margin:0">'+html+'</body></html>');
await pp.pdf({path:OUT+'/s31b.pdf',format:'A4',margin:{top:'12mm',bottom:'12mm',left:'12mm',right:'12mm'}});
const pdf=fs.readFileSync(OUT+'/s31b.pdf').toString('latin1');const pages=(pdf.match(/\/Type\s*\/Page[^s]/g)||[]).length;
check('31 days + pay + long position + 12 mm margins = ONE page',pages===1,pages);
await pp.screenshot({path:OUT+'/s31b.png',fullPage:true});
check('no page errors',errs.length===0,errs);
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

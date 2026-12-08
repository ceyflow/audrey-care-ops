// Rapid clicks on the cleaning grid against the REAL save / merge / kvSet code with a slow in-memory database.
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||require('path').resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}const ext=path.extname(f);r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'}[ext]||'application/octet-stream'});r.end(fs.readFileSync(f));});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const [label,delay] of [['fast server (40 ms)',40],['slow server (350 ms)',350]]){
 console.log('\n=== '+label);
 const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];
 pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate((delay)=>{
  window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};
  const table={};window.__table=table;window.__writes=0;
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  supabaseClient.auth.getSession=async()=>({data:{session:{user:{id:'u1'}}}});
  supabaseClient.from=(tbl)=>{ const q={_k:null,_op:'select',_val:null};
    q.select=()=>q; q.eq=(c,v)=>{q._k=v;return q;}; q.delete=()=>{q._op='delete';return q;};
    q.upsert=(row)=>{q._op='upsert';q._row=row;return q;};
    q.maybeSingle=async()=>{await sleep(delay);return {data:table[q._k]!==undefined?{value:JSON.parse(JSON.stringify(table[q._k]))}:null,error:null}};
    q.then=(res,rej)=>(async()=>{await sleep(delay);if(q._op==='upsert'){table[q._row.key]=JSON.parse(JSON.stringify(q._row.value));window.__writes++;return {error:null}}if(q._op==='delete'){delete table[q._k];return {error:null}}return {error:null}})().then(res,rej);
    return q; };
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','gmp'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  const d=GMP_CHECKLIST_DEFS[0],n=new Date();
  const e={id:'E1',checklistId:d.id,year:n.getFullYear(),month:n.getMonth()+1,cells:{},updatedAt:new Date().toISOString()};gmpChecklistExtraRows(d).forEach(r=>{e[r.key]={};});
  table.gmpChecklistEntries=[e];state.gmpChecklistEntries=JSON.parse(JSON.stringify([e]));snapshotBaseline('gmpChecklistEntries');
  state.page='gmp';state.filters.docsTab='gmp';state.filters.gmpSection='cleaning';state.filters.gmpChecklistView=null;state.filters.gmpChecklistDay=null;state.filters.gmpChecklistPeriod=null;state.filters.gmpChecklistId=d.id;render();},delay);
 await pg.waitForSelector('.gd-wrap');
 const tasks=await pg.evaluate(()=>GMP_CHECKLIST_DEFS[0].tasks.map(t=>t.code));
 const picks=[[tasks[0],'OK'],[tasks[1],'OK'],[tasks[2],'NOTOK'],[tasks[3],'OK'],[tasks[4],'REDO'],[tasks[5],'OK']];
 for(const [code,k] of picks){ await pg.click(`.gd-opt[data-task="${code}"][data-gd-set="${k}"]`); await pg.waitForTimeout(45); }
 await pg.waitForTimeout(delay*14+1500);
 const res=await pg.evaluate(()=>{const d=GMP_CHECKLIST_DEFS[0],n=new Date(),day=n.getDate();const srv=window.__table.gmpChecklistEntries[0].cells;const loc=gmpChecklistEntryFor(d.id,n.getFullYear(),n.getMonth()+1).cells;return {server:Object.keys(srv).length,local:Object.keys(loc).length,writes:window.__writes,ui:document.querySelectorAll('.gd-opt.on').length}});
 check(label+': all 6 quick marks are on the SERVER',res.server===6,res);
 check(label+': all 6 quick marks stay on the SCREEN',res.local===6&&res.ui===6,res);
 // quick clicking on the same cell back and forth ends where the last click left it
 const c0=tasks[6];
 for(const k of ['OK','NOTOK','REDO','REDO','OK']){ await pg.click(`.gd-opt[data-task="${c0}"][data-gd-set="${k}"]`); await pg.waitForTimeout(40); }
 await pg.waitForTimeout(delay*14+1200);
 const fin=await pg.evaluate(c=>{const d=GMP_CHECKLIST_DEFS[0],n=new Date(),day=n.getDate();return {server:window.__table.gmpChecklistEntries[0].cells[c+'_'+day]||'',local:gmpChecklistEntryFor(d.id,n.getFullYear(),n.getMonth()+1).cells[c+'_'+day]||''}},c0);
 check(label+': the same cell clicked 5 times quickly (OK, Not OK, Re-Do, Re-Do = clear, OK) ends on OK on the screen AND the server',fin.server==='OK'&&fin.local==='OK',fin);
 check('no page errors',errs.length===0,errs);
 await ctx.close();}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

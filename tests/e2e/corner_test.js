const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
function serve(root){return new Promise(res=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(root,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}const ext=path.extname(f);r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'}[ext]||'application/octet-stream'});r.end(fs.readFileSync(f));});s.listen(0,()=>res(s));});}
const SC='/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad';
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
async function run(port,label){
 const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','settings','orders','staff'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  state.page='settings';state.filters.settingsPanel=null;render();});
 await pg.waitForSelector('#settings-jump-grid .landing-card');await pg.waitForTimeout(400);
 const out={};
 async function probe(sel,which){
  const r=await pg.evaluate(s=>{const e=document.querySelector(s);const q=e.getBoundingClientRect();return {l:q.left,t:q.top,r:q.right,b:q.bottom}},sel);
  // pointer in the bottom-right corner, 1px inside
  const x=(r.l+r.r)/2,y=r.b-1;
  await pg.mouse.move(r.l+20,r.t+20);await pg.waitForTimeout(400);
  await pg.mouse.move(x,y);
  const samples=[];
  for(let i=0;i<14;i++){await pg.waitForTimeout(60);samples.push(await pg.evaluate(([s,x,y])=>{const e=document.querySelector(s);return +(e.getBoundingClientRect().top).toFixed(1)+'|'+(e.matches(':hover')?1:0)},[sel,x,y]));}
  const tops=new Set(samples.map(v=>v.split('|')[0])), hovers=new Set(samples.map(v=>v.split('|')[1]));
  return {samples,distinctTops:tops.size,hoverStates:hovers.size};
 }
 out.landing=await probe('#settings-jump-grid .landing-card:nth-child(1)');
 await pg.mouse.move(5,5);
 await b.close();return out;}
(async()=>{const cur=await serve(require('path').resolve(__dirname,'..','..')),old=await serve(SC+'/headfull');
 const o=await run(old.address().port),n=await run(cur.address().port);
 console.log('OLD landing',JSON.stringify(o.landing));console.log('NEW landing',JSON.stringify(n.landing));
 check('old build flickers at the corner (reproduces the bug)',o.landing.distinctTops>1||o.landing.hoverStates>1,o.landing);
 check('new build: card does not move and the hover stays steady at the corner',n.landing.distinctTops===1&&n.landing.hoverStates===1,n.landing);
 console.log(`\n${pass} passed, ${fail} failed`);cur.close();old.close();})();

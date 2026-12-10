// Hub cards: the red count badge (Complaints 3 ...) must sit fully INSIDE its card on a PC and a phone (it used to be clipped by overflow:hidden).
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'}[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const [W,H,touch] of [[1280,800,false],[390,844,true]]){
 const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});const pg=await ctx.newPage();
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders','customercare','complaints','ratings','orderinquiry','customerfeedback'],permissions:{}}];state.session={name:'V',role:'Admin',staffName:'V'};state.loaded=true;state._navReplace=true;
  state.complaints=[1,2,3].map(i=>({id:'K'+i,customerName:'C'+i,reason:'x',priority:'high',status:'Open',createdAt:new Date().toISOString(),updates:[]}));state.page='customercare';render();});
 await pg.waitForTimeout(1500);
 const r=await pg.evaluate(()=>{const c=[...document.querySelectorAll('.landing-card')].find(x=>x.querySelector('.landing-card-badge'));if(!c)return null;const b=c.querySelector('.landing-card-badge').getBoundingClientRect(),k=c.getBoundingClientRect();const t=document.elementFromPoint((b.left+b.right)/2,(b.top+b.bottom)/2);return {inside:b.left>=k.left&&b.right<=k.right&&b.top>=k.top&&b.bottom<=k.bottom,onTop:!!(t&&t.closest('.landing-card-badge'))};});
 check(`${W}: Complaints badge exists`, !!r);
 check(`${W}: badge is fully inside its card`, r&&r.inside, r);
 check(`${W}: badge is on top (not hidden under the card)`, r&&r.onTop, r);
 await ctx.close();}
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();server.close();process.exit(fail?1:0);})();

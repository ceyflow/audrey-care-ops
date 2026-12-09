// Profile details (full name) is reachable from the header menu on a PC too, for every role (owner, 2026-12-09: "everyone should be able to change their own name too").
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}const t={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.css':'text/css','.webmanifest':'application/json'}[path.extname(f)]||'application/octet-stream';r.writeHead(200,{'content-type':t});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
 for(const vp of [{width:1280,height:800},{width:390,height:844}]){
  const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
  await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
  for(const role of ['Packing','Admin']){
   await pg.evaluate((role)=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.loadMyProfile=async()=>{};
    state.userRoles=[{name:role,status:'Active',pages:['dashboard','orders'],permissions:{}}];
    state.session={name:'Tester',role:role,staffName:'Tester'};state.loaded=true;state._myProfile={loaded:true,fullName:'Test Person',mobile:''};state.modal=null;state.page='dashboard';render();},role);
   await pg.waitForTimeout(300);
   const trig=await pg.evaluate(()=>{const b=document.querySelector('.topbar .avatar, #btn-header-menu, .header-avatar, [id*="header-menu"]');return b?b.id||b.className:null;});
   // open the account menu via state, then check the button is visible
   const vis=await pg.evaluate(()=>{state._headerMenuOpen=true;state.headerMenuOpen=true;render();const el=document.getElementById('btn-profile-details');if(!el)return {found:false};const t=el.querySelector('span:nth-child(2)')||el;const r=t.getBoundingClientRect();return {found:true,shown:getComputedStyle(el).display!=='none'&&r.width>0&&r.height>0,text:t.textContent};});
   check(`${vp.width}px ${role}: Profile details button is visible`, vis.found&&vis.shown, vis);
   const open=await pg.evaluate(()=>{openModal('profiledetails');return document.getElementById('profile-fullname')?document.getElementById('profile-fullname').value:null;});
   await pg.waitForTimeout(300);
   check(`${vp.width}px ${role}: the Full name box opens with the current name`, open==='Test Person' || await pg.$eval('#profile-fullname',e=>e.value).catch(()=>null)==='Test Person');
   await pg.evaluate(()=>{closeModal();state._headerMenuOpen=false;state.headerMenuOpen=false;});
  }
  check(`${vp.width}px no page errors`, errs.length===0, errs);
  await ctx.close();
 }
 console.log('\n'+pass+' passed, '+fail+' failed'); await b.close(); server.close(); process.exit(fail?1:0);
})();

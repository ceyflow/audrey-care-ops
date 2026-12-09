// Settings -> User account setup -> Edit account: an Admin can change someone's SIGN-IN name (owner, 2026-12-09).
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}const t={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.css':'text/css','.webmanifest':'application/json'}[path.extname(f)]||'application/octet-stream';r.writeHead(200,{'content-type':t});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
 for(const vp of [{width:1280,height:800},{width:390,height:844}]){
  const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
  await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
  const W=vp.width;
  await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=(m)=>{(window.__logs=window.__logs||[]).push(m);};
   window.__rpc=[];window.__rpcResult={data:{ok:true},error:null};
   supabaseClient.rpc=async(fn,args)=>{window.__rpc.push({fn,args});return window.__rpcResult;};
   window.saveAuth=async()=>{window.__authSaved=JSON.parse(JSON.stringify(state.auth.secureAccounts));return true;};
   window.syncProfileRole=async()=>({ok:true});
   state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','settings'],permissions:{}}];
   state.auth={...state.auth,migratedToSupabaseAuth:true,secureAccounts:[{name:'Vihanga',role:'Admin'},{name:'Nilupul',role:'Customer care representative',fullName:''},{name:'Dushan',role:'Customer care representative',fullName:''}]};
   state.personalNotes=[{id:'N1',ownerName:'Nilupul',text:'a',sharedWith:['Dushan']},{id:'N2',ownerName:'Dushan',text:'b',sharedWith:['Nilupul'],assignee:'Nilupul'},{id:'N3',ownerName:'Vihanga',text:'c'}];
   state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state.page='dashboard';
   state._editSecureAccountName='Nilupul';openModal('editsecureaccount');});
  await pg.waitForTimeout(300);
  check(`${W}: the User login box is an editable field with the current name`, await pg.$eval('#edit-account-login',e=>!e.readOnly && e.value==='Nilupul'));
  // duplicate name refused, no server call
  await pg.fill('#edit-account-login','dushan'); await pg.click('#form-edit-secure-account button[type=submit]'); await pg.waitForTimeout(200);
  check(`${W}: a name someone else already has is refused (no server call, window stays open)`, (await pg.evaluate(()=>window.__rpc.length))===0 && !!(await pg.$('#form-edit-secure-account')));
  // server error keeps the window open
  await pg.evaluate(()=>{window.__rpcResult={data:null,error:{message:'User already registered'}};});
  await pg.fill('#edit-account-login','Nilupul Perera'); await pg.click('#form-edit-secure-account button[type=submit]'); await pg.waitForTimeout(300);
  check(`${W}: a server refusal keeps the window open and changes nothing`, !!(await pg.$('#form-edit-secure-account')) && await pg.evaluate(()=>state.auth.secureAccounts.some(r=>r.name==='Nilupul')));
  // success
  await pg.evaluate(()=>{window.__rpcResult={data:{ok:true},error:null};window.__rpc=[];});
  await pg.fill('#edit-account-login','  Nilupul   Perera '); await pg.click('#form-edit-secure-account button[type=submit]'); await pg.waitForTimeout(400);
  const r=await pg.evaluate(()=>({rpc:window.__rpc,acc:state.auth.secureAccounts.map(a=>a.name),saved:window.__authSaved&&window.__authSaved.map(a=>a.name),notes:state.personalNotes,modal:state.modal,logs:window.__logs}));
  check(`${W}: the rename calls admin_rename_login once with old and new (spaces tidied)`, r.rpc.length===1 && r.rpc[0].fn==='admin_rename_login' && r.rpc[0].args.p_old==='Nilupul' && r.rpc[0].args.p_new==='Nilupul Perera', r.rpc);
  check(`${W}: the account list shows the new name`, r.acc.includes('Nilupul Perera') && !r.acc.includes('Nilupul') && r.saved && r.saved.includes('Nilupul Perera'), r.acc);
  check(`${W}: the person's notes, shares and assignments follow the new name`, r.notes[0].ownerName==='Nilupul Perera' && r.notes[1].sharedWith[0]==='Nilupul Perera' && r.notes[1].assignee==='Nilupul Perera' && r.notes[1].ownerName==='Dushan' && r.notes[0].sharedWith[0]==='Dushan' && !('assignee' in r.notes[0]), r.notes);
  check(`${W}: the window closes and the change is logged`, !r.modal && r.logs.some(l=>/Renamed sign-in name "Nilupul" → "Nilupul Perera"/.test(l)), r.logs);
  // own account is read only
  await pg.evaluate(()=>{state._editSecureAccountName='Vihanga';openModal('editsecureaccount');}); await pg.waitForTimeout(300);
  check(`${W}: your OWN sign-in name is read only (another Admin changes it)`, await pg.$eval('#edit-account-login',e=>e.readOnly));
  // unchanged name does not call the server
  await pg.evaluate(()=>{window.__rpc=[];state._editSecureAccountName='Dushan';openModal('editsecureaccount');}); await pg.waitForTimeout(300);
  await pg.click('#form-edit-secure-account button[type=submit]'); await pg.waitForTimeout(300);
  check(`${W}: saving with the name unchanged makes no rename call`, (await pg.evaluate(()=>window.__rpc.length))===0);
  check(`${W}: no page errors`, errs.length===0, errs);
  await ctx.close();
 }
 console.log('\n'+pass+' passed, '+fail+' failed'); await b.close(); server.close(); process.exit(fail?1:0);
})();

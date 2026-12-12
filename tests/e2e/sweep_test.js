// Click sweep (quick by default: 5 buttons per page, PC light + phone dark; FULL=1 = 45 per page, all four looks): every page and Settings panel as Admin, light AND dark, PC AND phone. Presses every visible button / link that is safe to press
// and fails on any uncaught page error or console error. (Supabase is stubbed; sign-out / password buttons are skipped.)
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'../..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/json'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f));});
let pass=0,fail=0;const ck=(n,ok,d)=>{ok?pass++:fail++;console.log((ok?'PASS ':'FAIL ')+n+(ok?'':'  -> '+JSON.stringify(d)));};
const PAGES=['dashboard','orders','customercare','orderinquiry','ongoingorders','blendingdept','blending','recipes','recipelibrary','costing','customers','suppliers','itemlist','complaints','deliveryruns','ordersprocess','gmp','rnd','staff','chat','bulksms','customerfeedback','ratings','attendance','settings','sections'];
async function run(b,port,vp,dark,touch){
 const ctx=await b.newContext({viewport:vp,hasTouch:touch,isMobile:touch});const pg=await ctx.newPage();const errs=[];
 pg.on('pageerror',e=>errs.push('pageerror: '+e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::|supabase|favicon|CORS/i.test(m.text()))errs.push('console: '+m.text().slice(0,160));});
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 if(dark) await pg.addInitScript(()=>{try{localStorage.setItem('audrey_dark','1')}catch(e){}});
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(500);
 await pg.evaluate(pages=>{
  window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;window.saveQuietly=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages,permissions:{}}];
  state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  const day=86400000,now=Date.now();let k=0;const mk=(ago,stage,due)=>({id:'O'+(++k),orderNumber:'SO'+(1000+k),customer:'Cust '+k,product:'Shampoo',stage,priority:['Low','Medium','High'][k%3],courierService:'CityPak',createdAt:new Date(now-ago*day).toISOString(),completedAt:stage===3?new Date(now-(ago-0.2)*day).toISOString():null,dueDate:new Date(now+due*day).toISOString().slice(0,10),history:[{stage:0,at:new Date(now-ago*day).toISOString(),by:'Packing'}]});
  const o=[];for(let i=0;i<24;i++)o.push(mk(i%9,i%4,i%5-1));state.orders=o;state.deliveryLines=[{key:'CityPak',label:'CityPak'}];
  state.customers=[{id:'C1',name:'Fort Windshire',status:'Active'}];state.staff=[{id:'S1',name:'Vihanga',category:'Management'}];
  state.blendBatches=[{id:'B1',product:'Shampoo',batchNo:'B-1',machine:'Machine 1',createdAt:new Date().toISOString(),startedAt:new Date().toISOString(),history:[{at:new Date().toISOString()}]}];
 },PAGES);
 const skip=/log ?out|sign ?out|change password|switch/i;
 for(const p of PAGES){
  const before=errs.length;
  const count=async()=>{await pg.evaluate(p=>{state.page=p;state.modal=null;render();},p);await pg.waitForTimeout(250);return pg.evaluate(()=>[...document.querySelectorAll('main button, main a[href], main [data-nav], .sidebar [data-nav]')].filter(e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return r.width>2&&r.height>2&&cs.visibility!=='hidden'&&!e.disabled;}).length);};
  const n=Math.min(await count(), process.env.FULL==='1'?45:5);let clicked=0;
  for(let i=0;i<n;i++){
   await pg.evaluate(p=>{state.page=p;state.modal=null;render();},p);await pg.waitForTimeout(120);
   const ok=await pg.evaluate(i=>{const els=[...document.querySelectorAll('main button, main a[href], main [data-nav], .sidebar [data-nav]')].filter(e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return r.width>2&&r.height>2&&cs.visibility!=='hidden'&&!e.disabled;});const e=els[i];if(!e)return false;const t=(e.textContent||'')+(e.id||'');if(/log ?out|sign ?out|change password|switch/i.test(t))return false;e.click();return true;},i);
   if(ok)clicked++;await pg.waitForTimeout(90);
  }
  ck(`${dark?'dark':'light'} ${vp.width}px  ${p}: ${clicked} buttons pressed, no errors`, errs.length===before, errs.slice(before,before+2));
 }
 await ctx.close();
}
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
 const full=process.env.FULL==='1';
 await run(b,port,{width:1440,height:900},false,false);
 if(full){ await run(b,port,{width:1440,height:900},true,false);
 await run(b,port,{width:390,height:844},false,true); }
 await run(b,port,{width:390,height:844},true,true);
 console.log(`${pass} passed, ${fail} failed`);await b.close();server.close();process.exit(fail?1:0);})();

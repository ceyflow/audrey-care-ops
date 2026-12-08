const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||require('path').resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}const ext=path.extname(f);r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'}[ext]||'application/octet-stream'});r.end(fs.readFileSync(f));});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const [label,real,role,sms] of [['two orders moved quickly, REAL save + slow db',true,'Admin',false]]){
 console.log('\n=== '+label);
 const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];
 pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text().slice(0,160))});
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(([real,role,sms])=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};
  const table={};window.__table=table;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  if(real){supabaseClient.auth.getSession=async()=>({data:{session:{user:{id:'u1'}}}});
   supabaseClient.from=()=>{const q={};q.select=()=>q;q.eq=(c,v)=>{q._k=v;return q};q.delete=()=>q;q.upsert=(row)=>{q._row=row;q._op='up';return q};
    q.maybeSingle=async()=>{await sleep(600);return {data:table[q._k]!==undefined?{value:JSON.parse(JSON.stringify(table[q._k]))}:null,error:null}};
    q.then=(res,rej)=>(async()=>{await sleep(600);if(q._op==='up'){table[q._row.key]=JSON.parse(JSON.stringify(q._row.value));}return {error:null}})().then(res,rej);return q;};}
  else{window.save=async()=>true;}
  if(sms){window.SMS_CONFIGURED_OVERRIDE=1;}
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}},{name:'Packing',status:'Active',pages:['dashboard','orders'],permissions:{}}];
  state.session={name:'Vihanga',role:role,staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  state.deliveryLines=[{key:'CityPak',label:'CityPak Deliveries'},{key:'AC Delivery',label:'AC Deliveries'}];
  const mk=(id,num,stage,courier)=>({id,orderNumber:num,customer:'Cust '+num,product:'Aqua Shower Gel - 7',stage,courierService:courier,priority:'high',createdAt:new Date().toISOString(),dueDate:'2026-12-01',history:[{stage:0,at:new Date().toISOString(),by:'x'}]});
  state.orders=[mk('O1','SO2612039',2,'AC Delivery'),mk('O2','SO2611083',2,'AC Delivery'),mk('O3','SO1',0,'AC Delivery'),mk('O4','SO2',3,'AC Delivery')];
  table.orders=JSON.parse(JSON.stringify(state.orders));snapshotBaseline('orders');
  state.page='orders';state._oqLine='AC Delivery';state._oqStage=2;render();},[real,role,sms]);
 await pg.waitForSelector('.oq-card, .oq');await pg.waitForTimeout(300);
 const info=await pg.evaluate(()=>({btn:!!document.querySelector('[data-oq-advance="O1"]'),cards:document.querySelectorAll('.oq-card').length,txt:(document.querySelector('[data-oq-advance="O1"]')||{}).innerText}));
 check(label+': the button is there',info.btn,info);
 if(!info.btn){await ctx.close();continue;}
 const tap=async(id)=>{await pg.evaluate(id=>{const e=document.querySelector(`[data-oq-advance="${id}"]`);if(e)e.scrollIntoView({block:'center'})},id);await pg.waitForTimeout(120);const pos=await pg.evaluate(id=>{const e=document.querySelector(`[data-oq-advance="${id}"]`);if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},id);if(pos)await pg.touchscreen.tap(...pos);};
 await tap('O1');await pg.waitForTimeout(700);
 await pg.evaluate(()=>{archivePickedUp('AC Delivery');document.getElementById('btn-confirm-action').click();});
 await pg.waitForTimeout(9000);
 const r=await pg.evaluate(()=>({local:['O1','O4'].map(i=>!!byId(state.orders,i).archived),server:['O1','O4'].map(i=>!!(window.__table.orders).find(o=>o.id===i).archived)}));
 check(label+': both picked-up orders are archived on the SCREEN',r.local[0]&&r.local[1],r);
 check(label+': and archived on the SERVER (stay archived)',r.server[0]&&r.server[1],r);
 check('no page errors',errs.length===0,errs);
 await ctx.close();}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

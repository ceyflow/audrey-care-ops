// shared setup for phone packing tests
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
async function open(){await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});
const pg=await ctx.newPage();const errs=[];
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|favicon/i.test(m.text()))errs.push(m.text())});
await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
 state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
 state.deliveryLines=[{key:'CityPak',label:'CityPak'},{key:'AC',label:'AC Delivery'}];
 const d=3600e3,now=Date.now(),td=new Date(),dk=n=>{const x=new Date(td.getFullYear(),td.getMonth(),td.getDate()+n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 const mk=(i,c,line,stage,pri,due,assignee,agoH,prod,notes,color)=>({id:'O'+i,orderNumber:'SO26110'+i,customer:c,product:prod||'Shampoo 30ml x 200',stage,priority:pri,courierService:line,notes:notes||'',color:color||null,assignee:assignee||null,dueDate:due,phone:'0771234567',createdAt:new Date(now-agoH*d).toISOString(),completedAt:stage===3?new Date(now-d).toISOString():null,history:[{stage,at:new Date(now-agoH*d).toISOString(),by:'x'}]});
 state.orders=[mk(1,'Pitch Capital','CityPak',0,'High',dk(-3),'Vihanga',30,'Hand soap 30ml x 500<br>Conditioner 30ml x 500<br>Shower gel 30ml x 500<br>Body lotion 30ml x 100','Hand print only','#8450d8'),mk(2,'Star Gate Hotels','CityPak',0,'Medium',dk(0),'Packing',6,'50ml Stickers'),mk(3,'Inax Pvt','CityPak',1,'High',dk(1),null,2),mk(4,'Bappas Place','AC',0,'High',dk(-1),null,50),mk(5,'Intage Cabana','AC',0,'Low',dk(5),'Vihanga',1),
  mk(6,'Raawana Marketing','AC',2,'High',dk(0),'Packing',3),mk(7,'Ranvel Holdings','AC',3,'High',dk(-9),null,3)];
 state.page='orders';render();});
await pg.waitForSelector('.oq');
return {pg,errs,b,server};}
module.exports={open,check,summary:()=>({pass,fail})};

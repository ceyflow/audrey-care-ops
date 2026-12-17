// Bulk SMS -> Outstanding: importing a CSV must show what it imported (owner, 2026-12-17: "only show imported notification but dont showing anything").
// Cause: the phone column of the owner's file was not recognised, so every row was saved WITHOUT a phone and the list hid every row without one.
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'}[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const [W,H,touch] of [[1280,800,false],[390,844,true]]){
 const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=function(){};window.__saved=[];window.save=async(k)=>{window.__saved.push(k);return true};
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','bulksms'],permissions:{}}];state.session={name:'V',role:'Admin',staffName:'V'};state.loaded=true;state._navReplace=true;
  state.outstandingRecipients=[];state.outstandingReminderTemplate={text:'Hi {name} {amount}'};state.bulkSmsTab='outstanding';state.page='bulksms';render();});
 await pg.waitForTimeout(700);
 const imp=async(csv)=>{await pg.evaluate(async c=>{state.modal=null;state.bulkSmsCustomers.clear();await importOutstandingCsv(new File([c],'x.csv',{type:'text/csv'}));},csv);await pg.waitForTimeout(350)};
 const view=()=>pg.evaluate(()=>({rows:document.querySelectorAll('.bulksms-customer-row').length,nophone:document.querySelectorAll('.out-nophone').length,stat:[...document.querySelectorAll('.stat-card')].map(c=>c.textContent.replace(/\s+/g,' ').trim()),modal:state.modal,alert:state._alertInfo&&state._alertInfo.title,msg:state._alertInfo&&state._alertInfo.message,send:(document.getElementById('bulksms-send-count')||{}).textContent,hint:!!document.getElementById('outstanding-nophone-hint')}));
 // 1) headers the old code did not know: Mobile No / Balance Due
 await imp('Customer,Mobile No,Balance Due,Due Date\nHotel A,0771234567,"15,000.00",22/12/2026\nHotel B,0712345678,2500,2026-12-30\nHotel C,94775551234,900,');
 let v=await view();
 check(`${W}: Mobile No / Balance Due are understood, 3 rows listed with phones`, v.rows===3 && v.nophone===0 && !v.alert, v);
 // 2) Tel. / Outstanding Amt / Due On, semicolon + BOM
 await pg.evaluate(()=>{state.outstandingRecipients=[];});
 await imp('\ufeffClient Name;Tel.;Outstanding Amt;Due On\nShop A;0771110001;5000;01/01/2027\nShop B;0771110002;7000;02/01/2027');
 v=await view();
 check(`${W}: BOM + semicolon file with Tel. / Outstanding Amt works`, v.rows===2 && v.nophone===0, v);
 // 3) an unlabeled phone column is found by looking at the numbers
 await pg.evaluate(()=>{state.outstandingRecipients=[];});
 await imp('Customer,Reference,Amount\nVilla A,0773332221,4000\nVilla B,0773332222,6000\nVilla C,0773332223,1000');
 v=await view();
 check(`${W}: a phone column with an odd header is found by its numbers`, v.rows===3 && v.nophone===0, v);
 // 4) a file with no phone column at all: rows stay visible and marked, a window says what was understood
 await pg.evaluate(()=>{state.outstandingRecipients=[];});
 await imp('Name,Amount\nCafe A,3000\nCafe B,4000');
 v=await view();
 check(`${W}: no phone column -> rows are still listed, marked "No phone"`, v.rows===2 && v.nophone===2 && v.hint, v);
 check(`${W}: ... and a window explains it`, /please check/i.test(v.alert||'') && /No phone column/.test(v.msg||'') && /Name: "Name"/.test(v.msg||'') && /Phone: not found/.test(v.msg||''), v.msg);
 check(`${W}: the Owing count and total include them`, /Owing \(from CSV\)\s*2/.test(v.stat[0]) && /Rs\. 7000\.00/.test(v.stat[1]) && /Without a phone number\s*2/.test(v.stat[2]||''), v.stat);
 // selecting them counts for Delete but not for Send
 await pg.evaluate(()=>{document.getElementById('bulksms-select-all-customers').click();});await pg.waitForTimeout(250);
 v=await view();
 check(`${W}: select all picks them, Send counts 0, Delete is enabled`, await pg.evaluate(()=>state.bulkSmsCustomers.size===2 && !document.getElementById('btn-delete-selected-outstanding').disabled && document.getElementById('bulksms-send-count').textContent==='0'), v.send);
 // 4b) names that match ONE customer borrow that customer's phone (the Customers list is only read)
 await pg.evaluate(()=>{state.outstandingRecipients=[];state.customers=[{id:'C1',name:'Cafe A',shortName:'CA',phone:'0775550001'},{id:'C2',name:'Dup',phone:'0775550002'},{id:'C3',name:'Dup',phone:'0775550003'},{id:'C4',name:'Cafe B',shortName:'',phone:'0775550004'}];window.__custBefore=JSON.stringify(state.customers);});
 await imp('Name,Amount\nCafe A,3000\nca,100\nDup,500\nCafe B,4000\nNobody,50');
 v=await view();
 check(`${W}: names matching one customer borrow the phone; two customers with the same name do not; Customers untouched`, await pg.evaluate(()=>{const g=n=>state.outstandingRecipients.find(r=>r.name===n);return g('Cafe A').phone==='0775550001' && g('ca').phone==='0775550001' && g('Cafe B').phone==='0775550004' && !g('Dup').phone && !g('Nobody').phone && JSON.stringify(state.customers)===window.__custBefore}), v.nophone);
 await pg.evaluate(()=>{state.customers=[];state.outstandingRecipients=[];});
 await imp('Name,Amount\nCafe A,3000\nCafe B,4000');
 // 5) re-import the same names WITH phones: the same two people are updated (not duplicated) and get their phones
 await imp('Name,Phone,Amount\nCafe A,0774440001,3000\nCafe B,0774440002,4000');
 v=await view();
 check(`${W}: re-import fills the phones of the same 2 people (no duplicates)`, v.rows===2 && v.nophone===0 && !v.hint && await pg.evaluate(()=>state.outstandingRecipients.length===2 && state.outstandingRecipients.every(r=>r.phone)), v);
 // 6) no amount column: a window lists the file's columns, nothing is saved
 const before=await pg.evaluate(()=>state.outstandingRecipients.length);
 await imp('Name,Phone,Notes\nX,0771,hello');
 v=await view();
 check(`${W}: no amount column -> window lists the columns, nothing imported`, /Could not read/.test(v.alert||'') && /Columns in your file: Name, Phone, Notes/.test(v.msg||'') && await pg.evaluate(n=>state.outstandingRecipients.length===n,before), v.msg);
 // 7) the live case: 48 rows with amounts and dates but no phone (what the owner had saved) are visible now
 await pg.evaluate(()=>{state.modal=null;state.outstandingRecipients=Array.from({length:48},(_,i)=>({id:'R'+i,name:'Customer '+i,phone:'',outstandingAmount:1000+i,outstandingDueDate:'2026-12-20'}));render();});await pg.waitForTimeout(300);
 v=await view();
 check(`${W}: 48 saved rows without a phone are listed (they were hidden)`, v.rows===48 && v.nophone===48 && v.hint && /Owing \(from CSV\)\s*48/.test(v.stat[0]), v.stat);
 // 8) a row WITH a phone is sendable, the confirm counts only phones
 await pg.evaluate(()=>{state.outstandingRecipients[0].phone='0771234567';state.bulkSmsCustomers.clear();state.bulkSmsCustomers.add('R0');state.bulkSmsCustomers.add('R1');render();});await pg.waitForTimeout(250);
 v=await view();
 check(`${W}: Send counts only people with a phone`, v.send==='1', v.send);
 check(`${W}: no page errors`, errs.length===0, errs);
 await ctx.close();
}
await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();

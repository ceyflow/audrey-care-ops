// Notes that name a customer -> popup on the Packing board when that customer's order is there.
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'}[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const [W,H,touch] of [[1280,800,false],[390,844,true]]){
 const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{localStorage.removeItem('audrey_note_order_seen');window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Packing',status:'Active',pages:['dashboard','orders'],permissions:{notes_access:true}}];state.session={name:'Nimal',role:'Packing',staffName:'Nimal'};state.loaded=true;state._navReplace=true;
  state.customers=[{id:'C1',name:'Cinnamon Grand Colombo',shortName:'CinGrand'}];
  state.orders=[{id:'O1',orderNumber:'SO100',customer:'Cinnamon Grand Colombo',stage:0,product:'Shampoo 5L',createdAt:new Date().toISOString()},
    {id:'O2',orderNumber:'SO101',customer:'Orelia Villa',stage:1,product:'Soap',createdAt:new Date().toISOString()},
    {id:'O3',orderNumber:'SO102',customer:'Cinnamon Grand Colombo',stage:3,product:'old',createdAt:new Date().toISOString()},
    {id:'O4',orderNumber:'SO103',customer:'Cinnamon Grand Colombo',stage:0,archived:true,createdAt:new Date().toISOString()}];
  state.personalNotes=[
    {id:'N1',ownerName:'Nimal',text:'Cinnamon grand: send 20 extra soaps\nand a free sample',createdAt:new Date().toISOString()},
    {id:'N2',ownerName:'Kamal',text:'cinnamon grand secret',createdAt:new Date().toISOString()},
    {id:'N3',ownerName:'Nimal',text:'call CinGrand about the invoice',createdAt:new Date().toISOString()},
    {id:'N4',ownerName:'Nimal',text:'Cinnamon Grand old thing',done:true,createdAt:new Date().toISOString()},
    {id:'N5',ownerName:'Nimal',text:'buy milk',createdAt:new Date().toISOString()},
    {id:'N6',ownerName:'Nimal',text:'Orelia Villa wants less foam',sharedWith:[],createdAt:new Date().toISOString()},
    {id:'N7',ownerName:'Kamal',text:'cinnamon grand shared',sharedWith:['Nimal'],createdAt:new Date().toISOString()}];
  state.page='dashboard';render();});
 await pg.waitForTimeout(700);
 check(`${W}: no popup on the dashboard`, await pg.evaluate(()=>state.modal===null));
 await pg.evaluate(()=>{state.page='orders';render();});await pg.waitForTimeout(900);
 const r=await pg.evaluate(()=>({m:state.modal,ids:(state._noa?state._noa.pairs:[]).map(p=>p.noteId+'>'+p.orderId).sort(),orders:[...document.querySelectorAll('.noa-ot b')].map(e=>e.textContent),notes:document.querySelectorAll('.noa-note').length}));
 check(`${W}: popup opens on the Packing board`, r.m==='ordernotes', r);
 check(`${W}: matches own + shared notes on open orders only (name, short name, linked ignored here)`, JSON.stringify(r.ids)===JSON.stringify(['N1>O1','N3>O1','N6>O2','N7>O1']), r.ids);
 check(`${W}: done / other-person / unrelated notes and picked-up / archived orders are left out`, r.notes===4 && r.orders.length===2, r);
 await pg.screenshot({path:`/tmp/noa_${W}.png`});
 const fit=await pg.evaluate(()=>{const m=document.querySelector('.noa-modal').getBoundingClientRect();return m.right<=innerWidth+1&&m.bottom<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1;});
 check(`${W}: window fits the screen`, fit);
 // redraw does not repeat / nothing replays after close
 await pg.evaluate(()=>render());await pg.waitForTimeout(200);
 check(`${W}: a redraw keeps the same single window`, await pg.evaluate(()=>document.querySelectorAll('.noa-modal').length===1));
 // note done
 await pg.click('[data-noa-done="N1"]');await pg.waitForTimeout(300);
 check(`${W}: Note done marks it done and removes it from the popup`, await pg.evaluate(()=>state.personalNotes.find(n=>n.id==='N1').done===true && document.querySelectorAll('.noa-note').length===3));
 // outside click closes (viewer)
 if(touch) await pg.touchscreen.tap(4,4); else await pg.mouse.click(4,4);
 await pg.waitForTimeout(300);
 check(`${W}: an outside click closes it`, await pg.evaluate(()=>state.modal===null));
 await pg.evaluate(()=>{state.page='dashboard';render();});await pg.waitForTimeout(200);
 await pg.evaluate(()=>{state.page='orders';render();});await pg.waitForTimeout(900);
 check(`${W}: coming back does not show the same notes again`, await pg.evaluate(()=>state.modal===null));
 // a NEW order for the same customer pops up again
 await pg.evaluate(()=>{state.orders=[{id:'O9',orderNumber:'SO200',customer:'Cinnamon Grand Colombo',stage:0,createdAt:new Date().toISOString()},...state.orders];render();});await pg.waitForTimeout(900);
 const r2=await pg.evaluate(()=>({m:state.modal,ids:(state._noa?state._noa.pairs:[]).map(p=>p.noteId+'>'+p.orderId).sort()}));
 check(`${W}: a new order from the same customer shows the notes again`, r2.m==='ordernotes' && JSON.stringify(r2.ids)===JSON.stringify(['N3>O9','N7>O9']), r2);
 // Open order
 await pg.click('[data-noa-order="O9"]');await pg.waitForTimeout(400);
 check(`${W}: Open order opens that order`, await pg.evaluate(()=>state.modal==='order:O9'));
 await pg.evaluate(()=>closeModal());
 // Got it
 await pg.evaluate(()=>{localStorage.removeItem('audrey_note_order_seen');state.modal=null;render();});await pg.waitForTimeout(900);
 check(`${W}: opens again after seen list cleared`, await pg.evaluate(()=>state.modal==='ordernotes'));
 await pg.click('[data-noa-close]');await pg.waitForTimeout(300);
 check(`${W}: Got it closes`, await pg.evaluate(()=>state.modal===null));
 // permission off
 await pg.evaluate(()=>{localStorage.removeItem('audrey_note_order_seen');state.userRoles[0].permissions.notes_order_alert=false;state.page='dashboard';render();});await pg.waitForTimeout(200);
 await pg.evaluate(()=>{state.page='orders';render();});await pg.waitForTimeout(900);
 check(`${W}: no popup when the switch is off`, await pg.evaluate(()=>state.modal===null));
 // archive view = no popup
 await pg.evaluate(()=>{state.userRoles[0].permissions.notes_order_alert=true;state.ordersView='archive';render();});await pg.waitForTimeout(900);
 check(`${W}: no popup in the Archive view`, await pg.evaluate(()=>state.modal===null));
 // typed without the space / only the first word of a longer name (owner, 2026-12-11: note "Fortwindshire", customer "Fort Windshire")
 const m=await pg.evaluate(()=>{const o=(c)=>({id:'X',customer:c,stage:0});const n=(t)=>({id:'Z',ownerName:'Nimal',text:t});
   return {a:noaMatch(n('Fortwindshire needs 5 extra soaps'),o('Fort Windshire')), b:noaMatch(n('fort windshire: call first'),o('Fort Windshire')), c:noaMatch(n('Fortwindshire hotel note'),o('Fortwindshire Boutique Hotel')), d:noaMatch(n('Hotel order tomorrow'),o('Hotel Sunshine')), e:noaMatch(n('Fort Wellington'),o('Fort Windshire')), f:noaMatch(n('Private jobs'),o('Private Limited Co'))};});
 check(`${W}: "Fortwindshire" (no space) matches the customer "Fort Windshire"`, m.a&&m.b, m);
 check(`${W}: first word of a longer customer name matches, generic words and other names do not`, m.c&&!m.d&&!m.e&&!m.f, m);
 check(`${W}: no page errors`, errs.length===0, errs);
 await ctx.close();
}
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();server.close();process.exit(fail?1:0);})();

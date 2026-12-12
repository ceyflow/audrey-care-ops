const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const vp of [{n:'phone',w:390,h:844,touch:true}]){   // the desktop bell opens the small quick popup (nq_test.js), not this panel
 console.log('\n=== '+vp.n);
 const ctx=await b.newContext({viewport:{width:vp.w,height:vp.h},hasTouch:vp.touch,isMobile:vp.touch});const pg=await ctx.newPage();const errs=[];
 pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}}];
  state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;state.orders=[];state.page='dashboard';
  state.notes=[{id:'n1',text:'Call supplier',ownerName:'Vihanga',color:'#2F6FE4',sharedWith:[]},{id:'n2',text:'Pay invoice',ownerName:'Vihanga',color:'#E4872F',sharedWith:[]}];render();});
 await pg.waitForTimeout(400);
 // count how many times the popup's entrance animation STARTS
 await pg.evaluate(()=>{window.__anim=0;document.addEventListener('animationstart',e=>{if(e.animationName==='notes-panel-in')window.__anim++},true);});
 const toggle=vp.touch?'#btn-header-notes-toggle':'#btn-notes-fab-toggle';
 const has=await pg.evaluate(s=>!!document.querySelector(s)&&getComputedStyle(document.querySelector(s)).display!=='none',toggle);
 const sel=has?toggle:(vp.touch?'#btn-notes-fab-toggle':'#btn-header-notes-toggle');
 await pg.evaluate(s=>{const e=document.querySelector(s);e&&e.click()},sel);
 await pg.waitForSelector('#notes-fab-popup');await pg.waitForTimeout(700);
 check(`${vp.n}: opening plays the entrance exactly once`,await pg.evaluate(()=>window.__anim)===1,await pg.evaluate(()=>window.__anim));
 // redraws while open (poll, data arriving) must not replay it
 await pg.evaluate(()=>{render();render();});await pg.waitForTimeout(600);
 check(`${vp.n}: redraws while open do not replay it`,await pg.evaluate(()=>window.__anim)===1,await pg.evaluate(()=>window.__anim));
 // type, then click outside: popup must stay, nothing redrawn, text kept, no new animation
 await pg.fill('#note-compose-text','half typed');
 await pg.evaluate(()=>{window.__node=document.getElementById('notes-fab-popup')});
 for(let i=0;i<3;i++){await pg.evaluate(()=>document.getElementById('notes-fab-backdrop').click());await pg.waitForTimeout(300);}
 const r=await pg.evaluate(()=>({same:document.getElementById('notes-fab-popup')===window.__node,val:document.getElementById('note-compose-text').value,anim:window.__anim,open:state._notesFabOpen}));
 check(`${vp.n}: 3 outside clicks: popup stays, same element (no redraw), typed text kept, no animation replay`,r.same&&r.val==='half typed'&&r.anim===1&&r.open,r);
 // share list still closes on outside click
 await pg.evaluate(()=>{state._noteShareOpen=true;render();});
 await pg.evaluate(()=>document.getElementById('notes-fab-backdrop').click());await pg.waitForTimeout(200);
 check(`${vp.n}: outside click still closes the share list`,await pg.evaluate(()=>state._noteShareOpen===false&&state._notesFabOpen===true));
 // X closes; reopening plays once more
 await pg.evaluate(()=>document.getElementById('notes-fab-close').click());await pg.waitForTimeout(200);
 check(`${vp.n}: X closes it`,await pg.evaluate(()=>!document.getElementById('notes-fab-popup')));
 await pg.evaluate(s=>document.querySelector(s).click(),sel);await pg.waitForTimeout(700);
 check(`${vp.n}: reopening plays the entrance once`,await pg.evaluate(()=>window.__anim)===2,await pg.evaluate(()=>window.__anim));
 check(`${vp.n}: no page errors`,errs.length===0,errs);
 await ctx.close();
}
await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);})();

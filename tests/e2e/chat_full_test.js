// Chat on a phone is a full-screen pane under the iOS layer: no top bar, no page padding, no gap (owner, 2026-12-09, screenshot: chat floated in a card with a big empty area below).
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}const t={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.css':'text/css','.webmanifest':'application/json'}[path.extname(f)]||'application/octet-stream';r.writeHead(200,{'content-type':t});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
 const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','chat'],permissions:{}}];state.session={name:'V',role:'Admin',staffName:'V'};state.loaded=true;state.page='chat';render();});
 await pg.waitForTimeout(1200);
 const m=await pg.evaluate(()=>{const g=s=>document.querySelector(s),r=e=>{const x=e.getBoundingClientRect();return [Math.round(x.left),Math.round(x.top),Math.round(x.right),Math.round(x.bottom)]};return {cls:document.documentElement.className,tb:getComputedStyle(g('.topbar')).display,tab:getComputedStyle(g('.mobile-tabbar')).display,pad:getComputedStyle(g('main.page')).padding,main:r(g('main.page')),wa:g('.wa')&&r(g('.wa')),vh:innerHeight};});
 check('iOS layer is on for this test',/ios-ui/.test(m.cls),m.cls);
 check('chat: no top bar and no tab bar',m.tb==='none'&&m.tab==='none',m);
 check('chat: no page padding, the chat fills the whole screen',m.pad==='0px'&&m.main.join()==='0,0,390,'+m.vh&&m.wa&&m.wa.join()==='0,0,390,'+m.vh,m);
 check('no page errors',errs.length===0,errs);
 console.log('\n'+pass+' passed, '+fail+' failed'); await b.close(); server.close(); process.exit(fail?1:0);
})();

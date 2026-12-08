const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
async function boot(role,page,extra){
 const ctx=await b.newContext({viewport:{width:1280,height:800}});const pg=await ctx.newPage();const errs=[];
 pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{window.__spoken=[];try{Object.defineProperty(navigator,'userActivation',{value:{hasBeenActive:false},configurable:true})}catch(e){}class U{constructor(t){this.text=t}};window.SpeechSynthesisUtterance=U;Object.defineProperty(window,'speechSynthesis',{value:{speak(u){window.__spoken.push(u.text);setTimeout(()=>u.onend&&u.onend(),30)},cancel(){},getVoices(){return []},addEventListener(){}},configurable:true});
  window.AudioContext=class{constructor(){this.state='running';this.currentTime=0;this.destination={}}resume(){}createOscillator(){return{type:'',frequency:{value:0},connect(){},start(){},stop(){}}}createGain(){return{gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}};});
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(([role,page])=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=async()=>{};window.save=async()=>true;try{localStorage.clear()}catch(e){}
  state.userRoles=[{name:role,status:'Active',pages:['dashboard','orders','chat'],permissions:{}}];state.session={name:role,role,staffName:role};state.loaded=true;state._navReplace=true;
  state.deliveryLines=[{key:'CityPak',label:'Citypak deliveries'}];state.orders=[];state.voiceAnnouncements=[];state.staff=[];
  const c=c2();c.booted=true;c.meId='me';c.threads=[{id:'T',kind:'team',name:'Team chat'}];c.cur='T';c.view='conv';c.msgs=[];
  state.page=page;state._voInit=false;render();},[role,page]);
 await pg.waitForTimeout(400);return {pg,ctx,errs};
}
const incoming=(pg,id,text)=>pg.evaluate(([id,text])=>{state.voiceAnnouncements=[{id,kind:'say',text,repeat:1,by:'Vihanga',at:new Date().toISOString()},...state.voiceAnnouncements];voCheck();},[id,text]);

// 1. Packing role on the Packing board, nothing ever switched on
let {pg,ctx,errs}=await boot('Packing','orders');
check('Packing role: sound is ON by default (no switch pressed)',await pg.evaluate(()=>voOn()===true&&localStorage.getItem('audrey_voice_on')===null));
check('no tap yet: the "tap anywhere once" pill is shown',await pg.evaluate(()=>!!document.getElementById('vo-hint')&&voReady()===false));
await pg.mouse.click(300,500);await pg.waitForTimeout(200);
check('after ONE tap the pill is gone and the screen is ready',await pg.evaluate(()=>!document.getElementById('vo-hint')&&voReady()===true));
await incoming(pg,'A1','Lunch time');await pg.waitForFunction(()=>window.__spoken.includes('Lunch time'),null,{timeout:6000});
check('Packing board speaks an incoming announcement automatically',await pg.evaluate(()=>window.__spoken.filter(t=>t==='Lunch time').length===1));
check('banner shows too',await pg.evaluate(()=>!!document.getElementById('vo-banner')));
check('no errors',errs.length===0,errs);await ctx.close();

// 2. Packing role on another page (chat) still auto
({pg,ctx,errs}=await boot('Packing','chat'));
check('Packing role on the Chat page: sound still ON, header button shows 🔊',await pg.evaluate(()=>voOn()&&document.getElementById('btn-vo-toggle').classList.contains('on')||document.getElementById('btn-vo-toggle').classList.contains('wait')));
await pg.mouse.click(300,500);
await incoming(pg,'B1','Tea break');await pg.waitForFunction(()=>window.__spoken.includes('Tea break'),null,{timeout:6000});
check('speaks on the chat page too',true);await ctx.close();

// 3. Packing turns it OFF on purpose: stays off
({pg,ctx}=await boot('Packing','orders'));
await pg.evaluate(()=>{localStorage.setItem('audrey_voice_on','0');render();});await pg.mouse.click(300,500);
await incoming(pg,'C1','Muted one');await pg.waitForTimeout(2000);
check('a deliberate OFF wins over the automatic default',await pg.evaluate(()=>!window.__spoken.includes('Muted one')&&!document.getElementById('vo-hint')));await ctx.close();

// 4. Admin on the chat page: not automatic; on the Packing board: automatic
({pg,ctx}=await boot('Admin','chat'));
check('Admin on the Chat page: sound OFF by default',await pg.evaluate(()=>voOn()===false));
await pg.mouse.click(300,500);
await incoming(pg,'D1','Admin silent');await pg.waitForTimeout(1800);
check('Admin on the Chat page: banner only, not spoken',await pg.evaluate(()=>!window.__spoken.includes('Admin silent')&&!!document.getElementById('vo-banner')));
await pg.evaluate(()=>{state._voBanner=null;state.page='orders';render();});
check('Admin opening the Packing board: sound switches on by itself',await pg.evaluate(()=>voOn()===true));
await incoming(pg,'D2','Board open');await pg.waitForFunction(()=>window.__spoken.includes('Board open'),null,{timeout:6000});
check('and speaks there',true);await ctx.close();

// 5. Phone-ish: pill fits
const c5=await b.newContext({viewport:{width:390,height:800},isMobile:true,hasTouch:true});const p5=await c5.newPage();
await p5.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
await p5.addInitScript(()=>{try{Object.defineProperty(navigator,'userActivation',{value:{hasBeenActive:false},configurable:true})}catch(e){}class U{};window.SpeechSynthesisUtterance=U;Object.defineProperty(window,'speechSynthesis',{value:{speak(){},cancel(){},getVoices(){return []},addEventListener(){}},configurable:true});});
await p5.goto(`http://localhost:${port}/index.html`);await p5.waitForSelector('#app *');await p5.waitForTimeout(600);
await p5.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=async()=>{};window.save=async()=>true;try{localStorage.clear()}catch(e){}
 state.userRoles=[{name:'Packing',status:'Active',pages:['orders'],permissions:{}}];state.session={name:'Packing',role:'Packing',staffName:'Packing'};state.loaded=true;state._navReplace=true;state.deliveryLines=[{key:'CityPak',label:'C'}];state.orders=[];state.voiceAnnouncements=[];state.page='orders';state._voInit=false;render();});
await p5.waitForTimeout(400);
check('[phone] the pill fits the screen',await p5.evaluate(()=>{const h=document.getElementById('vo-hint');if(!h)return false;const r=h.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1}));
await c5.close();
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

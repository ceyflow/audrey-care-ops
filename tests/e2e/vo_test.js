const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const phone of [false,true]){
 const tag=phone?'[phone] ':'[desktop] ';
 const ctx=await b.newContext(phone?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:900}});
 const pg=await ctx.newPage();const errs=[];
 pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|favicon/i.test(m.text()))errs.push(m.text())});
 await pg.addInitScript(()=>{
  window.__spoken=[];window.__chimes=0;
  class U{constructor(t){this.text=t;}}
  window.SpeechSynthesisUtterance=U;
  Object.defineProperty(window,'speechSynthesis',{value:{speak(u){window.__spoken.push(u.text);setTimeout(()=>u.onend&&u.onend(),30)},cancel(){},getVoices(){return [{name:'Test Voice',lang:'en-GB'}]},addEventListener(){}},configurable:true});
  window.AudioContext=class{constructor(){this.state='running';this.currentTime=0;this.destination={};}resume(){}createOscillator(){window.__chimes++;return{type:'',frequency:{value:0},connect(){},start(){},stop(){}}}createGain(){return{gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}};
 });
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 const old={id:'VA-OLD1',kind:'say',text:'Old message before load',repeat:1,by:'X',at:new Date(Date.now()-3600e3).toISOString()};
 await pg.evaluate((old)=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=async()=>{};window.__saves=[];window.save=async(k)=>{window.__saves.push(JSON.parse(JSON.stringify(state[k])));return true;};
  try{localStorage.clear()}catch(e){}
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders','chat'],permissions:{}},{name:'Packing',status:'Active',pages:['orders','chat'],permissions:{}}];
  state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  state.deliveryLines=[{key:'CityPak',label:'Citypak deliveries'}];state.orders=[];state.voiceAnnouncements=[old];state.staff=[];const c=c2();c.booted=true;c.meId='me';c.threads=[{id:'T',kind:'team',name:'Team chat'}];c.cur='T';c.view='conv';c.msgs=[{id:'M1',sender:'me',sender_name:'Vihanga',body:'hi',created_at:new Date().toISOString()}];state.page='chat';state._voInit=false;render();},old);
 await pg.waitForTimeout(300);
 if(!phone){
  check(tag+'Team chat header has the Announce + sound buttons for Admin',await pg.evaluate(()=>!!document.querySelector('.wa-head .wa-head-vo #btn-vo-announce')&&!!document.querySelector('.wa-head .wa-head-vo #btn-vo-toggle')));
  check(tag+'the Packing board has NO Announce button / chip any more',await pg.evaluate(()=>{const keep=state.page;state.page='orders';render();const r=!document.getElementById('btn-vo-announce')&&!document.getElementById('btn-vo-toggle');state.page='chat';render();return r}));
  check(tag+'header buttons do not overlap the title',await pg.evaluate(()=>{const n=document.querySelector('.wa-head-tap').getBoundingClientRect(),v=document.querySelector('.wa-head-vo').getBoundingClientRect();return n.right<=v.left+1}));
  check(tag+'sound button starts OFF',await pg.evaluate(()=>document.getElementById('btn-vo-toggle').classList.contains('off')&&!!document.querySelector('#btn-vo-toggle svg')));
  check(tag+'old message at load was not spoken / no banner',await pg.evaluate(()=>window.__spoken.length===0&&!document.getElementById('vo-banner')));
  // turn sound on
  await pg.click('#btn-vo-toggle');await pg.waitForFunction(()=>window.__spoken.length>=1,null,{timeout:5000});
  check(tag+'turning sound on speaks a confirmation',await pg.evaluate(()=>window.__spoken[0]==='Announcement sound is on'));
  check(tag+'sound button now ON',await pg.evaluate(()=>document.getElementById('btn-vo-toggle').classList.contains('on')&&!!document.querySelector('#btn-vo-toggle svg')));
  // open modal
  await pg.click('#btn-vo-announce');await pg.waitForSelector('#ann-text');
  await pg.fill('#ann-text','half typed');
  await pg.mouse.click(4,4);await pg.waitForTimeout(250);
  check(tag+'outside click CLOSES the window',await pg.evaluate(()=>!document.getElementById('ann-text')&&!state.modal));
  await pg.click('#btn-vo-announce');await pg.waitForSelector('#ann-text');await pg.fill('#ann-text','half typed');
  await pg.click('[data-ann-chip="Lunch time"]');
  check(tag+'quick chip fills the box',await pg.evaluate(()=>document.getElementById('ann-text').value==='Lunch time'));
  await pg.fill('#ann-text','');check(tag+'Announce is disabled while the box is empty',await pg.evaluate(()=>document.getElementById('btn-ann-send').disabled===true&&document.getElementById('ann-count').textContent==='0 / 200'));await pg.click('[data-ann-chip="Lunch time"]');
  await pg.click('[data-ann-rep="3"]');await pg.click('[data-ann-rep="2"]');
  check(tag+'repeat control: 2x selected',await pg.evaluate(()=>document.querySelector('[data-ann-rep="2"]').classList.contains('on')&&!document.querySelector('[data-ann-rep="3"]').classList.contains('on')));
  check(tag+'character counter + chip highlight',await pg.evaluate(()=>document.getElementById('ann-count').textContent==='10 / 200'&&document.querySelector('[data-ann-chip="Lunch time"]').classList.contains('on')&&document.getElementById('btn-ann-send').disabled===false));
  const before=await pg.evaluate(()=>window.__spoken.length);
  await pg.click('#btn-ann-send');
  await pg.waitForFunction(n=>window.__spoken.length>=n+2,before,{timeout:8000});
  const sp=await pg.evaluate(()=>window.__spoken.slice());
  check(tag+'Announce now speaks the message twice by itself',sp.slice(before).join('|')==='Lunch time|Lunch time',sp);
  check(tag+'a chime played',await pg.evaluate(()=>window.__chimes>=3));
  const saved=await pg.evaluate(()=>window.__saves[window.__saves.length-1]);
  check(tag+'saved: newest first, 1 say record + the old one',saved&&saved[0].text==='Lunch time'&&saved[0].by==='Vihanga'&&saved[0].repeat===2&&saved.length===2,saved&&saved.map(r=>r.text));
  check(tag+'box cleared after sending, window still open',await pg.evaluate(()=>document.getElementById('ann-text')&&document.getElementById('ann-text').value===''));
  check(tag+'no banner on the sender (own send)',await pg.evaluate(()=>!document.getElementById('vo-banner')));
  // sound off: send => no speech
  await pg.evaluate(()=>{localStorage.setItem('audrey_voice_on','0');render();});
  const n2=await pg.evaluate(()=>window.__spoken.length);
  await pg.fill('#ann-text','Silent one');await pg.click('#btn-ann-send');await pg.waitForTimeout(2200);
  check(tag+'sound off here => nothing spoken',await pg.evaluate(n=>window.__spoken.length===n,n2));
  // quick save / remove
  await pg.fill('#ann-text','Team meeting at 3');await pg.click('#btn-ann-save-quick');await pg.waitForTimeout(250);
  check(tag+'quick message saved + shows as chip',await pg.evaluate(()=>!!document.querySelector('[data-ann-chip="Team meeting at 3"]')&&state.voiceAnnouncements.some(r=>r.kind==='quick')));
  await pg.click('[data-ann-chip-del]');await pg.waitForTimeout(250);
  check(tag+'quick message removed',await pg.evaluate(()=>!document.querySelector('[data-ann-chip="Team meeting at 3"]')));
  // Test here
  const n3=await pg.evaluate(()=>window.__spoken.length);
  await pg.fill('#ann-text','Testing one two');await pg.click('#btn-ann-test');await pg.waitForFunction(n=>window.__spoken.length>n,n3,{timeout:6000});
  check(tag+'Test here speaks once',await pg.evaluate(n=>window.__spoken[n]==='Testing one two',n3));
  // history say again
  check(tag+'history lists sent messages',await pg.evaluate(()=>document.querySelectorAll('.vo-h').length>=2));
  await pg.click('#btn-cancel-modal');await pg.waitForTimeout(200);
  check(tag+'Close closes it',await pg.evaluate(()=>!document.getElementById('ann-text')));
  // incoming from another device (sound ON)
  await pg.evaluate(()=>{localStorage.setItem('audrey_voice_on','1');render();});
  const n4=await pg.evaluate(()=>window.__spoken.length);
  await pg.evaluate(()=>{state.voiceAnnouncements=[{id:'VA-NEW1',kind:'say',text:'Lunch time everyone',repeat:1,by:'Rumesh',at:new Date().toISOString()},...state.voiceAnnouncements];voCheck();});
  await pg.waitForFunction(n=>window.__spoken.length>n,n4,{timeout:6000});
  check(tag+'incoming message is spoken automatically (sound on)',await pg.evaluate(n=>window.__spoken[n]==='Lunch time everyone',n4));
  check(tag+'banner shown with the text',await pg.evaluate(()=>{const b=document.getElementById('vo-banner');return !!b&&b.textContent.includes('Lunch time everyone')&&b.classList.contains('vo-new')}));
  await pg.evaluate(()=>render());await pg.waitForTimeout(100);
  check(tag+'a redraw does not replay the banner animation',await pg.evaluate(()=>{const b=document.getElementById('vo-banner');return !!b&&!b.classList.contains('vo-new')}));
  // same id again: not spoken twice
  const n5=await pg.evaluate(()=>window.__spoken.length);
  await pg.evaluate(()=>{voCheck();render();});await pg.waitForTimeout(1800);
  check(tag+'same message is never spoken twice',await pg.evaluate(n=>window.__spoken.length===n,n5));
  // stale message (10 min old) ignored
  await pg.evaluate(()=>{state.voiceAnnouncements=[{id:'VA-STALE',kind:'say',text:'Stale',repeat:1,by:'Z',at:new Date(Date.now()-600e3).toISOString()},...state.voiceAnnouncements];voCheck();});
  await pg.waitForTimeout(1800);
  check(tag+'a message older than 5 minutes is ignored',await pg.evaluate(()=>!window.__spoken.includes('Stale')));
  // banner play + dismiss
  const n6=await pg.evaluate(()=>window.__spoken.length);
  await pg.click('#btn-vo-banner-play');await pg.waitForFunction(n=>window.__spoken.length>n,n6,{timeout:6000});
  check(tag+'banner Play speaks',await pg.evaluate(n=>window.__spoken[n]==='Lunch time everyone',n6));
  await pg.click('#btn-vo-banner-close');await pg.waitForTimeout(150);
  check(tag+'banner dismisses',await pg.evaluate(()=>!document.getElementById('vo-banner')));
  // sound off device: incoming shows banner but no speech
  await pg.evaluate(()=>{localStorage.setItem('audrey_voice_on','0');render();});
  const n7=await pg.evaluate(()=>window.__spoken.length);
  await pg.evaluate(()=>{state.voiceAnnouncements=[{id:'VA-NEW2',kind:'say',text:'Tea break',repeat:1,by:'R',at:new Date().toISOString()},...state.voiceAnnouncements];voCheck();});
  await pg.waitForTimeout(1800);
  check(tag+'sound-off device: banner yes, speech no',await pg.evaluate(n=>window.__spoken.length===n&&!!document.getElementById('vo-banner'),n7));
  // Packing role: no Announce button, but the chip
  await pg.evaluate(()=>{state.session={name:'Packing',role:'Packing',staffName:'Packing'};render();});await pg.waitForTimeout(200);
  check(tag+'role without permission: no Announce button, sound button still there',await pg.evaluate(()=>!document.getElementById('btn-vo-announce')&&!!document.getElementById('btn-vo-toggle')));
  check(tag+'role without permission cannot send',await pg.evaluate(async()=>{const before=window.__saves.length;const r=await voSend('hack',1);return r===false&&window.__saves.length===before}));
 } else {
  check(tag+'chat header has Announce + sound buttons on the phone',await pg.evaluate(()=>!!document.querySelector('.wa-head-vo #btn-vo-announce')&&!!document.querySelector('.wa-head-vo #btn-vo-toggle')));
  check(tag+'chat title is not covered by the buttons',await pg.evaluate(()=>{const n=document.querySelector('.wa-head-tap').getBoundingClientRect(),v=document.querySelector('.wa-head-vo').getBoundingClientRect();return n.right<=v.left+1&&v.right<=innerWidth+1}));
  await pg.click('#btn-vo-announce');await pg.waitForSelector('#ann-text');
  check(tag+'announce window opens and fits the screen',await pg.evaluate(()=>{const m=document.querySelector('.vo-modal').getBoundingClientRect();return m.left>=0&&m.right<=innerWidth+1}));
  await pg.fill('#ann-text','Phone typed');await pg.touchscreen.tap(4,4);await pg.waitForTimeout(400);
  check(tag+'outside tap closes it',await pg.evaluate(()=>!document.getElementById('ann-text')));
  await pg.click('#btn-vo-announce');await pg.waitForSelector('#ann-text');
  await pg.click('#btn-cancel-modal');await pg.waitForTimeout(200);
  await pg.evaluate(()=>{state.voiceAnnouncements=[{id:'VA-P1',kind:'say',text:'Lunch time',repeat:1,by:'R',at:new Date().toISOString()},...state.voiceAnnouncements];voCheck();});await pg.waitForTimeout(300);
  check(tag+'banner fits the phone width and sits at the TOP on the chat page',await pg.evaluate(()=>{const b=document.getElementById('vo-banner');if(!b)return false;const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top<200&&b.classList.contains('vo-top')}));
 }
 check(tag+'no console errors',errs.length===0,errs.slice(0,3));
 await ctx.close();
}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

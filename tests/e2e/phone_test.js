const {open,check,summary}=require('./phone_head.js');
(async()=>{const {pg,errs,b,server}=await open();await pg.waitForTimeout(400);
const q=()=>pg.evaluate(()=>({line:state._oqLine,stage:state._oqStage,cards:document.querySelectorAll('.oq-card').length,hs:document.documentElement.scrollWidth>innerWidth+1,sub:document.querySelector('.oq-sub').innerText.replace(/\n/g,' '),chipsOn:[...document.querySelectorAll('.oq-chip.on')].map(x=>x.innerText.replace(/\s+/g,' '))}));
let s=await q();
check('opens on the FIRST list (CityPak), no "All lines" chip',await pg.evaluate(()=>[...document.querySelectorAll('.oq-chip')].map(x=>x.querySelector('.oq-chip-t').innerText).join('|')==='CityPak|AC Delivery'),s);
check('order on screen: list chips come before the stage tabs, both inside the sticky block',await pg.evaluate(()=>{const c=document.querySelector('.oq-ctl');const l=c.querySelector('.oq-lines'),t=c.querySelector('.oq-stages');return !!l&&!!t&&(l.compareDocumentPosition(t)&4)!==0}));
check('CityPak / Received shows only CityPak orders (2) and the sub line names the list',s.cards===2&&/CityPak/.test(s.sub)&&!s.hs,s);
check('stage tab counts follow the chosen list',await pg.evaluate(()=>[...document.querySelectorAll('.oq-stage-n')].map(x=>x.innerText).join()==='2,1,0,0'));
check('list chip counts = open orders in that list (CityPak 3, AC 3)',await pg.evaluate(()=>[...document.querySelectorAll('.oq-chip-n')].map(x=>x.innerText).join()==='3,3'));
// choose AC
await pg.tap('[data-oq-line="AC"]');await pg.waitForTimeout(450);s=await q();
check('tapping AC Delivery switches the list (2 in Received) and keeps the stage',s.line==='AC'&&s.cards===2&&/AC Delivery/.test(s.sub),s);
check('stage counts for AC',await pg.evaluate(()=>[...document.querySelectorAll('.oq-stage-n')].map(x=>x.innerText).join()==='2,0,1,1'));
// sticky
await pg.evaluate(()=>window.scrollTo(0,500));await pg.waitForTimeout(250);
const st=await pg.evaluate(()=>{const c=document.querySelector('.oq-ctl').getBoundingClientRect(),t=document.querySelector('.oq-top-tools').getBoundingClientRect();return{ctlTop:Math.round(c.top),ctlH:Math.round(c.height),toolsBottom:Math.round(t.bottom),pos:getComputedStyle(document.querySelector('.oq-ctl')).position,scrolled:scrollY}});
check('list chips + stage tabs stay under the header while scrolling (search scrolled away)',st.pos==='sticky'&&st.toolsBottom<=st.ctlTop&&st.ctlTop<130&&st.ctlH<150,st);
await pg.evaluate(()=>window.scrollTo(0,0));
// new order button = chosen list
check('+ New order opens the form for the CHOSEN list (AC)',await (async()=>{await pg.tap('#btn-oq-fab');await pg.waitForTimeout(400);return pg.evaluate(()=>state.modal)})()==='order:new:AC');
await pg.touchscreen.tap(4,4);await pg.waitForTimeout(400);
check('the form stays when the dim background is tapped (Panel closing Rule)',await pg.evaluate(()=>/^order:new/.test(state.modal||'')));
await pg.evaluate(()=>{closeModal();window.scrollTo(0,0)});await pg.waitForTimeout(600);
await pg.tap('[data-oq-line="CityPak"]');await pg.waitForTimeout(500);
check('after choosing CityPak the button opens a CityPak order',await (async()=>{await pg.tap('#btn-oq-fab');await pg.waitForTimeout(400);return pg.evaluate(()=>state.modal)})()==='order:new:CityPak');
await pg.evaluate(()=>{closeModal();window.scrollTo(0,0)});await pg.waitForTimeout(600);
// swipe
const swipe=async(dx)=>{await pg.evaluate(dx=>{const el=document.getElementById('oq-list');const mk=(t,x)=>new TouchEvent(t,{bubbles:true,changedTouches:[new Touch({identifier:1,target:el,clientX:x,clientY:400})]});el.dispatchEvent(mk('touchstart',200));el.dispatchEvent(mk('touchend',200+dx));},dx);await pg.waitForTimeout(300)};
await swipe(-150);s=await q();check('swipe left goes to Processing (same list)',s.stage===1&&s.line==='CityPak'&&s.cards===1,s);
await swipe(-150);await swipe(-150);await swipe(-150);s=await q();check('swipe stops at Picked up',s.stage===3,s);
await swipe(150);s=await q();check('swipe right goes back',s.stage===2);
await swipe(30);s=await q();check('a small move does nothing',s.stage===2);
await pg.tap('[data-oq-stage="0"]');await pg.waitForTimeout(500);s=await q();check('stage tab tap works',s.stage===0&&s.cards===2,s);
// search is inside the chosen list
await pg.fill('#oq-search','star');await pg.waitForTimeout(500);s=await q();check('search looks inside the chosen list',s.cards===1,s);
await pg.fill('#oq-search','bappas');await pg.waitForTimeout(500);s=await q();check('an order of the OTHER list is not found (Bappas is AC)',s.cards===0&&await pg.evaluate(()=>/No order matches/.test(document.querySelector('.oq-empty').innerText)),s);
await pg.fill('#oq-search','');await pg.waitForTimeout(500);
// advance
await pg.evaluate(()=>{window.triggerAutoOrderSms=async()=>{}});
await pg.tap('.oq-card[data-order="O2"] [data-oq-advance]');await pg.waitForTimeout(800);
check('the big next-stage button moves the order',await pg.evaluate(()=>byId(state.orders,'O2').stage===1));
check('card tap opens the order',await (async()=>{await pg.tap('.oq-card .oq-name');await pg.waitForTimeout(400);return pg.evaluate(()=>/^order:/.test(state.modal||''))})());
await pg.evaluate(()=>closeModal());await pg.waitForTimeout(300);
// single line: no chips
await pg.evaluate(()=>{state.deliveryLines=[{key:'CityPak',label:'CityPak'}];render();});await pg.waitForTimeout(300);
check('with ONE list there is no list chooser and every order shows',await pg.evaluate(()=>!document.querySelector('.oq-lines')&&!!document.querySelector('.oq-stages')));
await pg.screenshot({path:'ph_after.png'});
check('no JS errors',errs.length===0,errs);
const r=summary();console.log(`\n${r.pass} passed, ${r.fail} failed`);await b.close();server.close();})();

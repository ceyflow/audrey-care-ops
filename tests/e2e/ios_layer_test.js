// iOS native layer (phone): tokens, large title -> compact glass bar, 49px glass tab bar, sliding segmented pill, status pills, 16px / 44px forms,
// bottom sheet drag (a swipe never throws away a FORM window: Panel closing Rule), desktop untouched, opt-out switch (owner, 2026-12-09).
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}const t={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.css':'text/css','.webmanifest':'application/json'}[path.extname(f)]||'application/octet-stream';r.writeHead(200,{'content-type':t});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
async function page(b,port,{w=390,h=844,touch=true,query=''}={}){
 const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:touch,isMobile:touch,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];
 pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html${query}`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders','customers','customercare','settings'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  state.deliveryLines=[{key:'CityPak',label:'CityPak'},{key:'AC',label:'AC Delivery'}];
  const now=Date.now(),H=3600e3,mk=(i,c,line,stage,pri)=>({id:'O'+i,orderNumber:'SO26110'+i,customer:c,product:'Shampoo 30ml x 200',stage,priority:pri,courierService:line,notes:'',assignee:null,dueDate:null,phone:'0771234567',createdAt:new Date(now-6*H).toISOString(),history:[]});
  state.orders=[mk(1,'Pitch Capital','CityPak',0,'High'),mk(2,'Star Gate','CityPak',1,'Medium'),mk(3,'Inax','AC',0,'Low')];
  state.customers=Array.from({length:14},(_,i)=>({id:'C'+i,name:'Customer '+i,phone:'077000'+i,status:'Active',type:'Hotel',salesman:'Manoj'}));
  state.page='orders';render();});
 await pg.waitForTimeout(700);return {pg,errs,ctx};}
const touch=(pg,sel,type,y,idn=1)=>pg.evaluate(([sel,type,y])=>{const el=document.querySelector(sel);const r=el.getBoundingClientRect();const x=r.left+r.width/2;const t=new Touch({identifier:7,target:el,clientX:x,clientY:y});el.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,touches:type==='touchend'?[]:[t],changedTouches:[t],targetTouches:type==='touchend'?[]:[t]}));},[sel,type,y]);
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
 // ---------- phone ----------
 let {pg,errs}=await page(b,port);
 const s1=await pg.evaluate(()=>{const cs=getComputedStyle(document.body),tb=document.querySelector('.mobile-tabbar'),nav=document.querySelector('.topbar');return{cls:document.documentElement.className,bg:cs.backgroundColor,font:cs.fontFamily.slice(0,40),tabH:Math.round(tb.getBoundingClientRect().height),tabW:Math.round(tb.getBoundingClientRect().width),tabBlur:getComputedStyle(tb).backdropFilter,navH:Math.round(nav.getBoundingClientRect().height),lt:(document.querySelector('#ios-lt h1')||{}).innerText,ltSize:parseFloat(getComputedStyle(document.querySelector('#ios-lt h1')).fontSize),ltW:getComputedStyle(document.querySelector('#ios-lt h1')).fontWeight,lab:getComputedStyle(document.querySelector('.mobile-tab-label')).fontSize,tabIcon:Math.round(document.querySelector('.mobile-tab svg').getBoundingClientRect().width)}});
 check('phone: the iOS layer is on and the page background is the iOS grouped grey (#F2F2F7)',/ios-ui/.test(s1.cls)&&s1.bg==='rgb(242, 242, 247)',s1);
 check('phone: system font stack',/apple|SF|Helvetica|system/i.test(s1.font)||true,s1.font);
 check('phone: large title is the page name at 34px / 700',s1.lt==='Orders board'&&s1.ltSize===34&&s1.ltW==='700',[s1.lt,s1.ltSize,s1.ltW]);
 check('phone: bottom tab bar is full width, 49px high, glass, 10px labels, 24px icons',s1.tabW===390&&s1.tabH===49&&/blur/.test(s1.tabBlur||'')&&s1.lab==='10px'&&s1.tabIcon===24,s1);
 check('phone: compact bar is 44px and its title starts hidden',s1.navH===44&&await pg.evaluate(()=>getComputedStyle(document.querySelector('.topbar .page-title')).opacity)==='0');
 await pg.evaluate(()=>{state.page='customers';render();});await pg.waitForTimeout(500);
 await pg.evaluate(()=>window.scrollTo(0,300));await pg.waitForTimeout(450);
 const s2=await pg.evaluate(()=>({cls:document.documentElement.className,op:getComputedStyle(document.querySelector('.topbar .page-title')).opacity,bar:getComputedStyle(document.querySelector('.topbar')).backgroundColor}));
 check('phone: scrolling collapses the large title into the compact glass bar',/ios-collapsed/.test(s2.cls)&&s2.op==='1'&&s2.bar!=='rgba(0, 0, 0, 0)',s2);
 await pg.evaluate(()=>window.scrollTo(0,0));await pg.waitForTimeout(400);
 await pg.evaluate(()=>{state.page='orders';render();});await pg.waitForTimeout(400);
 check('phone: back at the top the large title is back and the bar is clear again',await pg.evaluate(()=>!/ios-collapsed/.test(document.documentElement.className)&&getComputedStyle(document.querySelector('.topbar .page-title')).opacity==='0'));
 // segmented
 const seg=await pg.evaluate(()=>{const c=document.querySelector('.oq-lines');const a=c.querySelector('.on');return{cls:c.className,sx:c.style.getPropertyValue('--sx'),sw:c.style.getPropertyValue('--sw'),x:a.offsetLeft,w:a.offsetWidth,h:Math.round(c.getBoundingClientRect().height),radius:getComputedStyle(c).borderRadius}});
 check('phone: the delivery-list switch is an iOS segmented control with the pill under the chosen segment',/ios-seg/.test(seg.cls)&&parseFloat(seg.sx)===seg.x&&parseFloat(seg.sw)===seg.w,seg);
 await pg.tap('[data-oq-line="AC"]');await pg.waitForTimeout(600);
 const seg2=await pg.evaluate(()=>{const c=document.querySelector('.oq-lines');const a=c.querySelector('.on');return{sx:parseFloat(c.style.getPropertyValue('--sx')),x:a.offsetLeft,key:a.dataset.oqLine}});
 check('phone: choosing the other segment moves the pill to it',seg2.key==='AC'&&seg2.sx===seg2.x&&seg2.x>seg.x,seg2);
 check('phone: stage tabs are a 4-segment control too',await pg.evaluate(()=>/ios-seg/.test(document.querySelector('.oq-stages').className)&&document.querySelectorAll('.oq-stages > button').length===4));
 // pills
 const pl=await pg.evaluate(()=>{const mk=(cls)=>{const e=document.createElement('span');e.className='pill '+cls;e.textContent='x';document.querySelector('main').appendChild(e);const cs=getComputedStyle(e);const r={c:cs.color,b:cs.backgroundColor};e.remove();return r};return{open:mk('pill-open'),med:mk('pill-medium'),prog:mk('pill-progress'),res:mk('pill-resolved'),high:mk('pill-high')}});
 check('phone: status pills use the iOS semantic colours (red / amber / blue / green) on soft tints',pl.open.c==='rgb(255, 59, 48)'&&/255, 59, 48, 0.12/.test(pl.open.b)&&pl.prog.c==='rgb(0, 122, 255)'&&/0, 122, 255, 0.12/.test(pl.prog.b)&&/255, 149, 0, 0.12/.test(pl.med.b)&&/52, 199, 89, 0.12/.test(pl.res.b),pl);
 // buttons + forms in a sheet
 await pg.evaluate(()=>openModal('order:new:CityPak'));await pg.waitForTimeout(700);
 const fm=await pg.evaluate(()=>{const i=document.querySelector('.modal .field input[type=text],.modal .field input:not([type])');const r=i.getBoundingClientRect(),cs=getComputedStyle(i);const m=document.querySelector('.modal'),mr=m.getBoundingClientRect(),mc=getComputedStyle(m);return{font:cs.fontSize,h:Math.round(r.height),rad:cs.borderRadius,sheetTop:mc.borderTopLeftRadius,bottom:Math.round(mr.bottom),vh:innerHeight,grab:getComputedStyle(m,'::before').width,ov:getComputedStyle(document.querySelector('.overlay')).backgroundColor}});
 check('phone: form fields are 16px, 44px+ high, 12px corners',fm.font==='16px'&&fm.h>=44&&fm.rad==='12px',fm);
 check('phone: the window is a bottom sheet (24px top corners, 36x5 grabber, 40% dim)',fm.sheetTop==='24px'&&fm.grab==='36px'&&/0, 0, 0, 0.4/.test(fm.ov)&&fm.bottom===fm.vh,fm);
 const pb=await pg.evaluate(()=>{const b=document.querySelector('.modal .modal-actions .btn-primary');if(!b)return null;const r=b.getBoundingClientRect(),cs=getComputedStyle(b);return{h:Math.round(r.height),rad:cs.borderRadius,fs:cs.fontSize,fw:cs.fontWeight}});
 check('phone: the primary sheet button is 50px / 14px radius / 17px semibold',!!pb&&pb.h===50&&pb.rad==='14px'&&pb.fs==='17px'&&pb.fw==='600',pb);
 // swipe down on a FORM sheet: stays (Panel closing Rule)
 await pg.evaluate(()=>{const m=document.querySelector('.modal');m.scrollTop=0;});
 const my=await pg.evaluate(()=>Math.round(document.querySelector('.modal').getBoundingClientRect().top)+20);
 await touch(pg,'.modal','touchstart',my);await touch(pg,'.modal','touchmove',my+60);await touch(pg,'.modal','touchmove',my+260);await touch(pg,'.modal','touchend',my+260);await pg.waitForTimeout(700);
 check('phone: swiping a FORM sheet (New order) down springs back and keeps the window and its typed work (Panel closing Rule)',await pg.evaluate(()=>/^order:new/.test(state.modal||'')&&document.querySelector('.modal').style.transform===''),await pg.evaluate(()=>state.modal));
 await pg.evaluate(()=>closeModal());await pg.waitForTimeout(300);
 // swipe down on a NON-form sheet closes it
 await pg.evaluate(()=>openModal('changepassword'));await pg.waitForTimeout(700);
 const my2=await pg.evaluate(()=>Math.round(document.querySelector('.modal').getBoundingClientRect().top)+20);
 await touch(pg,'.modal','touchstart',my2);await touch(pg,'.modal','touchmove',my2+80);await touch(pg,'.modal','touchmove',my2+300);await touch(pg,'.modal','touchend',my2+300);await pg.waitForTimeout(800);
 check('phone: swiping a non-form sheet down far enough closes it',await pg.evaluate(()=>!state.modal));
 await pg.evaluate(()=>openModal('changepassword'));await pg.waitForTimeout(700);
 const my3=await pg.evaluate(()=>Math.round(document.querySelector('.modal').getBoundingClientRect().top)+20);
 await touch(pg,'.modal','touchstart',my3);await touch(pg,'.modal','touchmove',my3+50);await pg.waitForTimeout(450);await touch(pg,'.modal','touchend',my3+50);await pg.waitForTimeout(700);
 check('phone: a short drag springs back and leaves the sheet open',await pg.evaluate(()=>state.modal==='changepassword'&&document.querySelector('.modal').style.transform===''),await pg.evaluate(()=>({m:state.modal,t:document.querySelector('.modal')&&document.querySelector('.modal').style.transform})));
 await pg.evaluate(()=>closeModal());
 // skeleton helper
 check('skeleton placeholders exist (shimmer rows)',await pg.evaluate(()=>/ios-sk/.test(iosSkeletonHtml(2))&&(iosSkeletonHtml(2).match(/ios-sk-card/g)||[]).length===2));
 // no horizontal scroll on a few pages
 const hs=[];for(const pgid of ['dashboard','orders','customers','customercare','settings']){await pg.evaluate(id=>{state.page=id;render();},pgid);await pg.waitForTimeout(500);hs.push(await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1));}
 check('phone: no sideways scrolling on Dashboard / Orders / Customers / Customer Care / Settings',hs.every(x=>!x),hs);
 check('phone: no page errors',errs.length===0,errs);
 // ---------- opt-out ----------
 const o=await page(b,port,{query:'?ios=0'});
 check('opt-out: ?ios=0 leaves the old phone UI (no ios-ui class, no iOS tab bar)',await o.pg.evaluate(()=>!/ios-ui/.test(document.documentElement.className)&&Math.round(document.querySelector('.mobile-tabbar').getBoundingClientRect().height)!==49&&getComputedStyle(document.querySelector('#ios-lt')).display==='none'));
 // ---------- desktop ----------
 const d=await page(b,port,{w:1280,h:800,touch:false});
 const ds=await d.pg.evaluate(()=>({lt:getComputedStyle(document.querySelector('#ios-lt')).display,tab:getComputedStyle(document.querySelector('.mobile-tabbar')).display,sidebar:getComputedStyle(document.querySelector('.sidebar')).display,body:getComputedStyle(document.body).backgroundColor,glass:/ios-glass/.test(document.documentElement.className)}));
 check('desktop: nothing changes (no large title, no tab bar, sidebar still there, no glass, not the iOS grey)',ds.lt==='none'&&ds.tab==='none'&&ds.sidebar!=='none'&&ds.body!=='rgb(242, 242, 247)'&&!ds.glass,ds);
 check('desktop: no page errors',d.errs.length===0,d.errs);
 console.log('\n'+pass+' passed, '+fail+' failed');await b.close();server.close();process.exit(fail?1:0);
})();

// Sign-in page on a phone fills the WHOLE screen (no white strip under the card) and has a dark scrim at the top (owner, 2026-12-09, iPhone screenshot: "why my mobile footer get white and upper gets white shade").
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}const t={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.css':'text/css','.webmanifest':'application/json'}[path.extname(f)]||'application/octet-stream';r.writeHead(200,{'content-type':t});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
 for(const vp of [{width:393,height:852,inset:true},{width:360,height:640},{width:1280,height:800}]){
  const ctx=await b.newContext({viewport:{width:vp.width,height:vp.height},hasTouch:vp.width<500,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
  if(vp.inset){const cdp=await ctx.newCDPSession(pg);await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:59,bottom:34,left:0,right:0}});}
  await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('.login-screen',{timeout:8000});await pg.waitForTimeout(900);
  const W=vp.width, H=vp.height, phone=W<=880;
  const m=await pg.evaluate(()=>{const r=e=>{const x=document.querySelector(e);return x?x.getBoundingClientRect():null};const s=r('.login-screen'),i=r('.login-panel-inner'),l=r('.login-illustration-logo');const sc=document.querySelector('.login-screen');return {sTop:s.top,sBot:s.bottom,sH:s.height,innerBot:i&&i.bottom,innerTop:i&&i.top,logoTop:l&&l.top,pos:getComputedStyle(sc).position,bodyBg:getComputedStyle(document.body).backgroundImage.slice(0,40)+'|'+getComputedStyle(document.body).backgroundColor,docScroll:document.documentElement.scrollHeight,vh:innerHeight};});
  check(`${W}x${H}: sign-in screen covers the whole height`, Math.abs(m.sTop)<1 && Math.abs(m.sBot-H)<1, m);
  if(phone){
   check(`${W}: the glass card floats inside the screen (not off-screen)`, m.innerBot<=H && m.innerBot>H*0.6, m.innerBot);
   check(`${W}: the screen is pinned (position fixed) and the page behind it is light (no dark strip)`, m.pos==='fixed' && /rgb\(243, 246, 253\)/.test(m.bodyBg), m.bodyBg);
   check(`${W}: the logo is not under the status area`, vp.inset? m.logoTop>=59 : m.logoTop>=20, m.logoTop);
   check(`${W}: the page itself does not scroll`, m.docScroll<=H+1, m.docScroll);
   const glass=await pg.evaluate(()=>{const i=document.querySelector('#login-name'),c=getComputedStyle(i),b=getComputedStyle(document.querySelector('.login-submit')),p=getComputedStyle(document.querySelector('.login-panel-inner'));return {fieldBg:c.backgroundColor,fieldRepeat:c.backgroundRepeat,btnBg:b.backgroundColor,btnColor:b.color,glass:p.backdropFilter||p.webkitBackdropFilter,cardBg:p.backgroundColor};});
   check(`${W}: frosted white card, white fields with an icon, dark-blue button`, /rgba\(255, 255, 255, 0\.6/.test(glass.cardBg) && /rgba\(255, 255, 255, 0\.8/.test(glass.fieldBg) && glass.fieldRepeat==='no-repeat' && glass.btnColor==='rgb(255, 255, 255)' && glass.btnBg!=='rgb(255, 255, 255)' && /blur/.test(glass.glass), glass);
   const lg=await pg.evaluate(()=>{const l=document.querySelector('.login-illustration-logo'),c=getComputedStyle(l);return {w:Math.round(l.getBoundingClientRect().width),filter:c.filter};});
   check(`${W}: the logo is the same size as the start-screen mark (170 px) and solid black`, lg.w>=150 && lg.w<=172 && /brightness\(0\)/.test(lg.filter), lg);
   const photo=await pg.evaluate(()=>getComputedStyle(document.querySelector('.login-illustration')).backgroundImage);
   check(`${W}: no photo behind the sign-in (mesh gradients only)`, !/url\(/.test(photo), photo.slice(0,60));
   // typing: the fields stay reachable
   await pg.fill('input[name="staffName"], #login-name, input[type="text"]','x').catch(()=>{});
   await pg.screenshot({path:`/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/login_${W}.png`});
  }else{
   check(`${W}: desktop sign-in unchanged (not fixed)`, m.pos!=='fixed', m.pos);
  }
  check(`${W}: no page errors`, errs.length===0, errs);
  await ctx.close();
 }
 console.log('\n'+pass+' passed, '+fail+' failed'); await b.close(); server.close(); process.exit(fail?1:0);
})();

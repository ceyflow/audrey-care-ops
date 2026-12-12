// Phone start screen = "Portal reveal" with the AUDREY wordmark + "Operations" in the centre: a circle opens from the centre, two dashed rings appear, ten module icons fly out onto them and keep orbiting.
// Nothing else on a phone (no "Care Operations", "Getting things ready", progress bar, footer, dots). A PC keeps the plain start screen. Checked by pausing every animation at set moments.
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path'),http=require('http');
const ROOT=path.resolve(__dirname,'..','..');
const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace(/<script[\s\S]*?<\/script>/g,'').replace(/html\{ visibility:hidden;[^}]*\}/,'');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/'){r.writeHead(200,{'content-type':'text/html'});return r.end(html);}const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':'image/png'});r.end(fs.readFileSync(f));});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
const at=async(pg,t)=>{await pg.evaluate(t=>document.getAnimations().forEach(a=>{a.pause();a.currentTime=t*1000;}),t);await pg.waitForTimeout(60);};
const info=pg=>pg.evaluate(()=>{const r=e=>e.getBoundingClientRect();const l=document.querySelector('.boot-logo-img'),st=document.querySelector('.pr-stage'),lr=r(l),cx=lr.x+lr.width/2,cy=lr.y+lr.height/2;
  const tiles=[...document.querySelectorAll('.pr-ti')].map(e=>{const q=r(e);return {d:Math.hypot(q.x+q.width/2-cx,q.y+q.height/2-cy),w:q.width,op:+getComputedStyle(e.parentElement).opacity};});
  return{logo:{x:lr.x,y:lr.y,w:lr.width,h:lr.height,op:+getComputedStyle(l).opacity,cx,cy},clip:getComputedStyle(st).clipPath,tiles,tag:+getComputedStyle(document.querySelector('.pr-tag')).opacity,W:innerWidth,H:innerHeight};});
for(const [W,H] of [[390,844],[320,568],[430,932]]){
 const pg=await b.newPage({viewport:{width:W,height:H}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('http://localhost:'+port+'/');
 const only=await pg.evaluate(()=>({tag:getComputedStyle(document.querySelector('.boot-tag')).display,dots:getComputedStyle(document.querySelector('.boot-dots')).display,foot:!!document.querySelector('.boot-foot'),tiles:document.querySelectorAll('.pr-t').length,rings:document.querySelectorAll('.pr-ring').length,txt:document.querySelector('.boot-splash').innerText.replace(/\s+/g,' ').trim()}));
 check(`${W}: wordmark + Operations + 10 icons + 2 rings, and no other text or footer`, only.tag==='none'&&only.dots==='none'&&!only.foot&&only.tiles===10&&only.rings===2&&only.txt.toLowerCase()==='operations', only);
 await at(pg,0.05); let m=await info(pg); check(`${W}: 0.05 s the circle has not opened and the wordmark is hidden`, /circle\(0px/.test(m.clip)&&m.logo.op<.05, {clip:m.clip,op:m.logo.op});
 await at(pg,0.7); m=await info(pg); check(`${W}: 0.7 s the circle is opening and icons are leaving the centre`, /circle\(/.test(m.clip)&&!/circle\(0px/.test(m.clip)&&m.tiles.some(t=>t.op>0&&t.d<150), {clip:m.clip,tiles:m.tiles.map(t=>[Math.round(t.d),+t.op.toFixed(2)])});
 await at(pg,2.0); m=await info(pg);
 const inner=m.tiles.slice(0,4),outer=m.tiles.slice(4),sc=W<360?.82:1;
 check(`${W}: 2.0 s ten icons sit on the two rings (105 px and 165 px from the centre)`, inner.every(t=>Math.abs(t.d-105*sc)<4&&t.op===1)&&outer.every(t=>Math.abs(t.d-165*sc)<4&&t.op===1), m.tiles.map(t=>Math.round(t.d)));
 check(`${W}: the wordmark is 150 px wide, fully visible and centred on the screen; Operations shows`, Math.abs(m.logo.w-150)<2&&m.logo.op===1&&Math.abs(m.logo.cx-W/2)<2&&Math.abs(m.logo.cy-H/2)<H*0.08&&m.tag===1, m.logo);
 check(`${W}: the icons keep their size (inner 50, outer 60)`, inner.every(t=>Math.abs(t.w-50*sc)<2)&&outer.every(t=>Math.abs(t.w-60*sc)<2), m.tiles.map(t=>Math.round(t.w)));
 await at(pg,9.0); const m2=await info(pg); check(`${W}: later the icons still orbit at the same distances (never frozen, never drifting)`, m2.tiles.every((t,i)=>Math.abs(t.d-m.tiles[i].d)<2), m2.tiles.map(t=>Math.round(t.d)));
 await pg.evaluate(()=>document.getElementById('boot-reveal').classList.add('boot-settled'));await pg.waitForTimeout(60);
 m=await info(pg); check(`${W}: after the settle step nothing is clipped and the wordmark stays visible`, m.clip==='none'&&m.logo.op===1, {clip:m.clip,op:m.logo.op});
 check(`${W}: no script errors`, errs.length===0, errs);
 await pg.close();}
{const pg=await b.newPage({viewport:{width:1280,height:800}});await pg.goto('http://localhost:'+port+'/');
 const d=await pg.evaluate(()=>({tag:getComputedStyle(document.querySelector('.boot-tag')).display,dots:getComputedStyle(document.querySelector('.boot-dots')).display,stage:getComputedStyle(document.querySelector('.pr-stage')).display,ptag:getComputedStyle(document.querySelector('.pr-tag')).display,anim:getComputedStyle(document.querySelector('.boot-logo-img')).animationName}));
 check('1280: a PC keeps the plain start screen (Operations + dots, focus-pull logo, no icons)', d.tag!=='none'&&d.dots!=='none'&&d.stage==='none'&&d.ptag==='none'&&/bootFocusPull/.test(d.anim), d);await pg.close();}
{const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const pg=await ctx.newPage();await pg.goto('http://localhost:'+port+'/');await pg.waitForTimeout(150);
 const d=await pg.evaluate(()=>({clip:getComputedStyle(document.querySelector('.pr-stage')).clipPath,op:+getComputedStyle(document.querySelector('.boot-logo-img')).opacity,tag:+getComputedStyle(document.querySelector('.pr-tag')).opacity,anims:document.getAnimations().length,tile:+getComputedStyle(document.querySelector('.pr-fly')).opacity}));
 check('reduced motion: the finished picture (icons on the rings, wordmark, Operations), nothing moving', d.clip==='none'&&d.op===1&&d.tag===1&&d.tile===1&&d.anims===0, d);await ctx.close();}
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();server.close();process.exit(fail?1:0);})();

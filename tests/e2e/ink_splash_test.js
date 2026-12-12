// Phone start screen = "Ink reveal": the AUDREY mark is written in by a blue light bar, a line draws under it, a faint shimmer repeats.
// Nothing else on a phone (no Operations, dots, footer, icons). A PC keeps the plain start screen. Checked by pausing every animation at set moments.
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path'),http=require('http');
const ROOT=path.resolve(__dirname,'..','..');
const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace(/<script[\s\S]*?<\/script>/g,'').replace(/html\{ visibility:hidden;[^}]*\}/,'');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/'){r.writeHead(200,{'content-type':'text/html'});return r.end(html);}const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200);r.end(fs.readFileSync(f));});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
const at=async(pg,t)=>{await pg.evaluate(t=>document.getAnimations().forEach(a=>{a.pause();a.currentTime=t*1000;}),t);await pg.waitForTimeout(60);};
const info=pg=>pg.evaluate(()=>{const r=e=>e?e.getBoundingClientRect():null;const l=document.querySelector('.boot-logo-img'),bar=document.querySelector('.ink-bar'),ln=document.querySelector('.ink-line');
  const lr=r(l),cs=getComputedStyle(l);return{logo:{x:lr.x,y:lr.y,w:lr.width,h:lr.height,clip:cs.clipPath,op:+cs.opacity},bar:{x:r(bar).x,w:r(bar).width,op:+getComputedStyle(bar).opacity,top:r(bar).top},line:{w:r(ln).width,y:r(ln).y},W:innerWidth,H:innerHeight};});
for(const [W,H] of [[390,844],[320,568],[430,932]]){
 const pg=await b.newPage({viewport:{width:W,height:H}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('http://localhost:'+port+'/');
 const only=await pg.evaluate(()=>({tag:getComputedStyle(document.querySelector('.boot-tag')).display,dots:getComputedStyle(document.querySelector('.boot-dots')).display,foot:!!document.querySelector('.boot-foot'),scene:!!document.querySelector('.pr-scene'),icons:document.querySelectorAll('.bt,.pr-ic').length,txt:document.querySelector('.boot-splash').innerText.trim()}));
 check(`${W}: only the AUDREY mark: no Operations, dots, footer or icons`, only.tag==='none'&&only.dots==='none'&&!only.foot&&!only.scene&&only.icons===0&&only.txt==='', only);
 await at(pg,0.1); let m=await info(pg); check(`${W}: 0.1 s nothing of the mark is drawn yet`, /100%/.test(m.logo.clip), m.logo);
 await at(pg,1.0); m=await info(pg); check(`${W}: 1.0 s the mark is half written and the bar sits inside it`, !/100%/.test(m.logo.clip) && m.bar.op>.9 && m.bar.x>m.logo.x && m.bar.x<m.logo.x+m.logo.w, m);
 await at(pg,2.0); m=await info(pg); check(`${W}: 2.0 s fully written, bar gone, line drawn under it`, (m.logo.clip==='none'||/^inset\(0px 0% 0px 0px\)$/.test(m.logo.clip)||/^inset\(0px\)$/.test(m.logo.clip)) && m.bar.op===0 && m.line.w>100 && m.line.y>m.logo.y+m.logo.h-4, m);
 check(`${W}: the mark is 170 px wide and centred on the visible screen`, Math.abs(m.logo.w-170)<2 && Math.abs(m.logo.x+m.logo.w/2-W/2)<2 && Math.abs(m.logo.y+m.logo.h/2-H/2)<H*0.08, m);
 await at(pg,2.4+0.9); m=await info(pg); check(`${W}: the shimmer shows again while it idles`, m.bar.op>0.2, m.bar);
 await pg.evaluate(()=>document.getElementById('boot-reveal').classList.add('boot-settled'));await pg.waitForTimeout(60);
 m=await info(pg); check(`${W}: after the settle step the mark stays fully visible`, m.logo.op===1 && m.logo.clip==='none', m.logo);
 check(`${W}: no script errors`, errs.length===0, errs);
 await pg.close();}
{const pg=await b.newPage({viewport:{width:1280,height:800}});await pg.goto('http://localhost:'+port+'/');
 const d=await pg.evaluate(()=>({tag:getComputedStyle(document.querySelector('.boot-tag')).display,dots:getComputedStyle(document.querySelector('.boot-dots')).display,bar:getComputedStyle(document.querySelector('.ink-bar')).display,line:getComputedStyle(document.querySelector('.ink-line')).display,anim:getComputedStyle(document.querySelector('.boot-logo-img')).animationName}));
 check('1280: a PC keeps the plain start screen (Operations + dots, focus-pull logo, no ink bar)', d.tag!=='none'&&d.dots!=='none'&&d.bar==='none'&&d.line==='none'&&/bootFocusPull/.test(d.anim), d);await pg.close();}
{const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const pg=await ctx.newPage();await pg.goto('http://localhost:'+port+'/');await pg.waitForTimeout(150);
 const d=await pg.evaluate(()=>({clip:getComputedStyle(document.querySelector('.boot-logo-img')).clipPath,op:+getComputedStyle(document.querySelector('.boot-logo-img')).opacity,bar:getComputedStyle(document.querySelector('.ink-bar')).display,line:document.querySelector('.ink-line').getBoundingClientRect().width,anims:document.getAnimations().length}));
 check('reduced motion: the finished picture (mark + line), nothing moving', d.clip==='none'&&d.op===1&&d.bar==='none'&&d.line>100&&d.anims===0, d);await ctx.close();}
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();server.close();process.exit(fail?1:0);})();

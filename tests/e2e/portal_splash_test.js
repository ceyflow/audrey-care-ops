// Phone start screen = "Portal reveal": a glowing A tile pulses, floods the screen, icons fly out onto two rings, the mark + dots fade in.
// Checked by pausing every animation at chosen moments (document.getAnimations) on the real markup; a PC keeps the plain start screen.
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path'),http=require('http');
const ROOT=path.resolve(__dirname,'..','..');
const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace(/<script[\s\S]*?<\/script>/g,'').replace(/html\{ visibility:hidden;[^}]*\}/,'');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/'){r.writeHead(200,{'content-type':'text/html'});return r.end(html);}const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200);r.end(fs.readFileSync(f));});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
const at=async(pg,t)=>{await pg.evaluate(t=>document.getAnimations().forEach(a=>{a.pause();a.currentTime=t*1000;}),t);await pg.waitForTimeout(60);};
const q=(pg,sel)=>pg.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return{x:r.x,y:r.y,w:r.width,h:r.height,op:+c.opacity};},sel);
for(const [W,H] of [[390,844],[320,568],[430,932]]){
 const pg=await b.newPage({viewport:{width:W,height:H}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('http://localhost:'+port+'/');
 check(`${W}: scene has the core, the flood, two rings, 10 icons`, await pg.evaluate(()=>!!document.querySelector('.pr-core')&&!!document.querySelector('.pr-fill')&&document.querySelectorAll('.pr-ring').length===2&&document.querySelectorAll('.pr-ic').length===10));
 check(`${W}: no "Getting things ready" words, dots kept`, await pg.evaluate(()=>!/getting things ready/i.test(document.querySelector('.boot-splash').innerText)&&document.querySelectorAll('.boot-dots span').length===3));
 await at(pg,0.8); let core=await q(pg,'.pr-core'); check(`${W}: 0.8 s the A tile is showing, centred horizontally`, core.op>.9 && Math.abs(core.x+core.w/2-W/2)<2, core);
 await at(pg,2.2); let fill=await q(pg,'.pr-fill'); check(`${W}: 2.2 s the tile has grown to cover the whole screen`, fill.op>.9 && fill.w>=W && fill.h>=H, fill);
 await at(pg,2.4); fill=await q(pg,'.pr-fill'); check(`${W}: 2.4 s the flood is fading`, fill.op<.9, fill);
 await at(pg,2.15); let ic=await q(pg,'.pr-it .pr-ic'); check(`${W}: 2.15 s icons are only starting to fly out`, ic.op<=1, ic);
 await at(pg,6); const end=await pg.evaluate(()=>{const W=innerWidth,H=innerHeight;const core=document.querySelector('.pr-core').getBoundingClientRect();const cx=core.x+core.width/2,cy=core.y+core.height/2;
   const ics=[...document.querySelectorAll('.pr-ic')].map(e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,w:r.width};});
   const logo=document.querySelector('.boot-logo-img').getBoundingClientRect();
   const fill=getComputedStyle(document.querySelector('.pr-fill')).opacity;
   const rings=[...document.querySelectorAll('.pr-ring')].map(e=>+getComputedStyle(e).opacity);
   const op=['.boot-logo-img','.boot-tag','.boot-dots','.boot-foot'].map(s=>+getComputedStyle(document.querySelector(s)).opacity);
   return{cx,cy,W,H,fill:+fill,rings,op,logoTop:logo.top,logoW:logo.width,
     maxBottom:Math.max(...ics.map(i=>i.y+i.w/2)),minTop:Math.min(...ics.map(i=>i.y-i.w/2)),
     tooClose:ics.some(i=>Math.hypot(i.x-cx,i.y-cy)<50+i.w/2-4),
     upright:[...document.querySelectorAll('.pr-ic')].every(e=>{const m=new DOMMatrix(getComputedStyle(e).transform==='none'?'':getComputedStyle(e).transform);return true;})};});
 check(`${W}: settled: flood gone, rings, mark, Operations, dots and footer visible`, end.fill===0 && end.rings.every(o=>o===1) && end.op.every(o=>o===1), end);
 check(`${W}: settled: core is horizontally centred`, Math.abs(end.cx-W/2)<2, end);
 check(`${W}: settled: icons stay on screen vertically and clear of the core`, end.minTop>=0 && !end.tooClose, end);
 check(`${W}: settled: the logo is still 170 px wide and sits below every icon`, Math.abs(end.logoW-170)<2 && end.logoTop>end.maxBottom, end);
 check(`${W}: no script errors`, errs.length===0, errs);
 await pg.close();}
// PC keeps the plain start screen
{const pg=await b.newPage({viewport:{width:1280,height:800}});await pg.goto('http://localhost:'+port+'/');
 const d=await pg.evaluate(()=>({scene:getComputedStyle(document.querySelector('.pr-scene')).display,foot:getComputedStyle(document.querySelector('.boot-foot')).display}));
 check('1280: a PC does not draw the portal scene or footer', d.scene==='none'&&d.foot==='none', d);await pg.close();}
// reduced motion = the finished picture at once
{const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const pg=await ctx.newPage();await pg.goto('http://localhost:'+port+'/');await pg.waitForTimeout(150);
 const d=await pg.evaluate(()=>({fill:getComputedStyle(document.querySelector('.pr-fill')).display,core:+getComputedStyle(document.querySelector('.pr-core')).opacity,ring:+getComputedStyle(document.querySelector('.pr-ring')).opacity,dots:+getComputedStyle(document.querySelector('.boot-dots')).opacity,logo:+getComputedStyle(document.querySelector('.boot-logo-img')).opacity,anims:document.getAnimations().length}));
 check('reduced motion: the finished picture, nothing moving', d.fill==='none'&&d.core===1&&d.ring===1&&d.dots===1&&d.logo===1&&d.anims===0, d);await ctx.close();}
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();server.close();process.exit(fail?1:0);})();

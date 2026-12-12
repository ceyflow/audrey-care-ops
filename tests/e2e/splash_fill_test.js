// The phone start screen must reach (and pass) the bottom of the screen, with the logo still centred; a PC is unchanged.
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path'),http=require('http');
const ROOT=path.resolve(__dirname,'..','..');
const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace(/<script[\s\S]*?<\/script>/g,'').replace(/html\{ visibility:hidden;[^}]*\}/,'');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/'){r.writeHead(200,{'content-type':'text/html'});return r.end(html);}const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200);r.end(fs.readFileSync(f));});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const [W,H] of [[393,852],[360,640],[1280,800]]){const pg=await b.newPage({viewport:{width:W,height:H}});await pg.goto('http://localhost:'+port+'/');await pg.waitForTimeout(1200);
 const m=await pg.evaluate(()=>{const s=document.querySelector('.boot-splash').getBoundingClientRect(),l=document.querySelector('.boot-reveal').getBoundingClientRect(),t=document.querySelector('.pr-scene').getBoundingClientRect();return {vh:innerHeight,top:s.top,bottom:s.bottom,logoMid:(l.top+l.bottom)/2,layerBottom:t.bottom,scrollH:document.documentElement.scrollHeight};});
 if(W<=760){check(`${W}: the splash reaches past the bottom edge`, m.top===0 && m.bottom>=m.vh+100, m);
  check(`${W}: the icon scene still fits the visible screen`, Math.abs(m.layerBottom-m.vh)<2, m);
  check(`${W}: the logo sits in the lower half under the icons`, m.logoMid>m.vh*0.55 && m.logoMid<m.vh*0.8, m);
  check(`${W}: the page does not scroll`, m.scrollH<=m.vh+1, m);}
 else check(`${W}: a PC splash is exactly the screen`, m.top===0 && m.bottom===m.vh, m);
 await pg.close();}
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();server.close();process.exit(fail?1:0);})();

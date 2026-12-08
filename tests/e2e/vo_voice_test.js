const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.png')?'image/png':'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
const BASIC=[{name:'Microsoft David - English (United States)',lang:'en-US',localService:true},{name:'Microsoft Zira - English (United States)',lang:'en-US',localService:true},{name:'Microsoft Hazel - English (United Kingdom)',lang:'en-GB',localService:true}];
const EDGE=[...BASIC,{name:'Microsoft Aria Online (Natural) - English (United States)',lang:'en-US',localService:false},{name:'Microsoft Sonia Online (Natural) - English (United Kingdom)',lang:'en-GB',localService:false},{name:'Microsoft Thilini Online (Natural) - Sinhala (Sri Lanka)',lang:'si-LK',localService:false},{name:'Microsoft Saranya Online (Natural) - Tamil (Sri Lanka)',lang:'ta-LK',localService:false}];
const CHROME=[{name:'Microsoft David - English (United States)',lang:'en-US',localService:true},{name:'Google UK English Female',lang:'en-GB',localService:false},{name:'Google US English',lang:'en-US',localService:false}];
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const [label,voices,ua] of [['basic',BASIC,'Mozilla/5.0 Chrome/120'],['edge',EDGE,'Mozilla/5.0 Chrome/120 Edg/120'],['chrome',CHROME,'Mozilla/5.0 Chrome/120']]){
 const ctx=await b.newContext({userAgent:ua});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(v=>{class U{};window.SpeechSynthesisUtterance=U;window.__v=v;Object.defineProperty(window,'speechSynthesis',{value:{speak(u){setTimeout(()=>u.onend&&u.onend(),30)},cancel(){},getVoices(){return window.__v},addEventListener(){}},configurable:true});},voices);
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(500);
 await pg.evaluate(()=>{try{localStorage.clear()}catch(e){}});
 const r=await pg.evaluate(()=>({en:(voPickVoice('Lunch time').voice||{}).name,si:(voPickVoice('දිවා ආහාර වේලාව').voice||{}).name,ta:(voPickVoice('மதிய உணவு நேரம்').voice||{}).name,hasNat:voHasNatural(),opts:voVoiceOptions(),hint:voVoiceHintHtml()}));
 if(label==='basic'){
  check('basic only: still picks an English voice (no crash)',/Hazel|David|Zira/.test(r.en),r.en);
  check('basic only: shows the "use Microsoft Edge" tip',/Microsoft Edge/.test(r.hint)&&!r.hasNat);
  check('basic only: Sinhala has no voice -> flagged missing',await pg.evaluate(()=>voPickVoice('දිවා ආහාර වේලාව').missing===true));
 }
 if(label==='edge'){
  check('Edge: English picks the natural UK voice (Sonia), not David / Zira',/Sonia/.test(r.en),r.en);
  check('Edge: Sinhala picks Thilini',/Thilini/.test(r.si),r.si);
  check('Edge: Tamil picks a natural Tamil voice',/Saranya/.test(r.ta),r.ta);
  check('Edge: green "natural voice available" message',r.hasNat&&/natural, human-sounding/.test(r.hint));
  check('Edge: list shows ★ on natural voices, English first, "Microsoft" stripped',/★ Sonia Online \(Natural\)/.test(r.opts)&&r.opts.indexOf('Sonia')<r.opts.indexOf('Thilini')&&!/>Microsoft /.test(r.opts));
  check('Edge: Automatic option names the chosen voice',/Automatic · Sonia/.test(r.opts),r.opts.slice(0,90));
  await pg.evaluate(()=>localStorage.setItem('audrey_voice_name','Microsoft Aria Online (Natural) - English (United States)'));
  check('a voice picked by hand always wins for English',await pg.evaluate(()=>/Aria/.test(voPickVoice('Lunch time').voice.name)));
  check('...but a Sinhala message still uses the Sinhala voice',await pg.evaluate(()=>/Thilini/.test(voPickVoice('දිවා ආහාර වේලාව').voice.name)));
 }
 if(label==='chrome'){
  check('Chrome: picks Google UK English (network voice) over David',/Google UK English Female/.test(r.en),r.en);
 }
 check(label+': no errors',errs.length===0,errs);await ctx.close();
}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

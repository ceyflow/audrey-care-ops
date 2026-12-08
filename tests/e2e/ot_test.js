const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.png')?'image/png':'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();const pg=await (await b.newContext()).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(500);
const r=await pg.evaluate(()=>{
 const at=(h,m)=>({at:new Date(2026,11,5,h,m).toISOString()});
 const cases=[[17,0],[18,0],[18,30],[18,59],[19,0],[19,30],[20,0],[21,15]].map(([h,m])=>[h+':'+String(m).padStart(2,'0'),attendanceOtMinutes(at(h,m))]);
 state.tempAttendance=[
  {staffName:'Chamalka',date:'2026-12-01',type:'in',at:new Date(2026,11,1,7,56).toISOString()},{staffName:'Chamalka',date:'2026-12-01',type:'out',at:new Date(2026,11,1,10,51).toISOString()},
  {staffName:'Chamalka',date:'2026-12-02',type:'in',at:new Date(2026,11,2,8,30).toISOString()},{staffName:'Chamalka',date:'2026-12-02',type:'out',at:new Date(2026,11,2,18,15).toISOString()},
  {staffName:'Chamalka',date:'2026-12-03',type:'in',at:new Date(2026,11,3,8,20).toISOString()},{staffName:'Chamalka',date:'2026-12-03',type:'out',at:new Date(2026,11,3,18,59).toISOString()},
  {staffName:'Chamalka',date:'2026-12-04',type:'in',at:new Date(2026,11,4,8,0).toISOString()},{staffName:'Chamalka',date:'2026-12-04',type:'out',at:new Date(2026,11,4,20,0).toISOString()},
  {staffName:'Chamalka',date:'2026-12-05',type:'in',at:new Date(2026,11,5,8,0).toISOString()},{staffName:'Chamalka',date:'2026-12-05',type:'out',at:new Date(2026,11,5,19,30).toISOString()}];
 state.attendanceAbsences=[];
 state.printTemplates={attendance:{showWorked:true}};
 const html=attendancePrintHtml(attendancePrintData('Chamalka','2026-12'));
 const trs=html.split('</tr>').filter(x=>/<td/.test(x)).map(tr=>[...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m=>m[1].replace(/<[^>]+>/g,'').trim())).filter(c=>/^\d+$/.test(c[0])&&c.length>=4).slice(0,5);
 const rows=trs;
 return {cases,rows,total:/Total OT\s*<b[^>]*>([^<]*)</.exec(html)&&/Total OT\s*<b[^>]*>([^<]*)</.exec(html)[1],head:/OT Hours[^<]*<span[^>]*>([^<]*)</.exec(html)&&/OT Hours[^<]*<span[^>]*>([^<]*)</.exec(html)[1]};
});
const m=Object.fromEntries(r.cases);
check('17:00 and 18:00 and 18:30 -> no OT',m['17:00']===0&&m['18:00']===0&&m['18:30']===0,m);
check('18:59 (6.59 pm) -> no OT',m['18:59']===0);
check('19:00 -> 1 hour (counted from 6 pm)',m['19:00']===60);
check('19:30 -> 1h 30m',m['19:30']===90);
check('20:00 (8 pm) -> 2 hours',m['20:00']===120);
check('21:15 -> 3h 15m',m['21:15']===195);
check('sheet rows in minutes: day1 none, day2 18:15 none, day3 18:59 none, day4 8pm = 120 min, day5 7:30pm = 90 min',r.rows[0][4]==='—'&&r.rows[1][4]==='—'&&r.rows[2][4]==='—'&&r.rows[3][4]==='2 h (120 min)'&&r.rows[4][4]==='1 h 30 min (90 min)',r.rows.map(x=>x[4]));
check('Total OT = 210 min',r.total==='3 h 30 min (210 min)',r.total);
check('column note updated',/after 7pm, counted from 6pm/.test(r.head),r.head);
check('no errors',errs.length===0,errs);
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.json')?'application/json':'application/octet-stream'});fs.createReadStream(f).pipe(r)});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
 const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 const uploads=[];
 await pg.route('**/*.supabase.co/**',r=>{const q=r.request();const u=q.url();if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}});
  if(/\/storage\/v1\/object\/gmp-files\//.test(u)&&q.method()==='POST'){uploads.push(u.split('/gmp-files/')[1]);return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({Key:'gmp-files/x'})});}
  r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'})});
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 const saved=[];
 await pg.evaluate(([PNG])=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.__saved=[];window.save=async(k)=>{window.__saved.push(k);return true};window.saveQuietly=async(k)=>{window.__saved.push(k);return true};
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','gmp','staff'],permissions:{}}];
  state.session={name:'V',role:'Admin',staffName:'V'};state.loaded=true;state._navReplace=true;
  state.gmpChecklistEntries=[{id:'E1',checklistId:'labCleaning',year:2026,month:12,cells:{},cleanedBy:{1:'Kamal'},checkedBy:{1:{name:'Rumesh',dataUrl:PNG},2:{name:'Viha',dataUrl:PNG}},updatedAt:''}];
  state.staff=[{id:'S1',name:'Nelum',photo:PNG},{id:'S2',name:'Kamal',photo:null},{id:'S3',name:'Dush',photo:'https://x/y.jpg'}];
  state.page='gmp';render();},[PNG]);
 await pg.waitForTimeout(500);
 await pg.evaluate(()=>migrateRowImagesToStorage());await pg.waitForTimeout(800);
 const r=await pg.evaluate(()=>({sig:state.gmpChecklistEntries[0].checkedBy,clean:state.gmpChecklistEntries[0].cleanedBy,photos:state.staff.map(s=>s.photo),saved:window.__saved}));
 check('2 signatures + 1 staff photo uploaded (3 files)',uploads.length===3,uploads);
 check('signatures now hold links, names kept, plain-text sign-off untouched',/^https?:\/\/.*\/storage\/v1\/object\/public\/gmp-files\/signatures\//.test(r.sig[1].dataUrl)&&r.sig[1].name==='Rumesh'&&/signatures\//.test(r.sig[2].dataUrl)&&r.clean[1]==='Kamal',r.sig);
 check('staff photo is a link; no photo / existing link untouched',/gmp-files\/staff-photos\//.test(r.photos[0])&&r.photos[1]===null&&r.photos[2]==='https://x/y.jpg',r.photos);
 check('both rows saved once each',r.saved.filter(k=>k==='gmpChecklistEntries').length===1&&r.saved.filter(k=>k==='staff').length===1,r.saved);
 await pg.evaluate(()=>migrateRowImagesToStorage());await pg.waitForTimeout(400);
 check('second run is a no-op (nothing uploaded again)',uploads.length===3,uploads.length);
 // upload failure keeps the picture
 await pg.unroute('**/*.supabase.co/**');
 await pg.route('**/*.supabase.co/**',r=>{const q=r.request();if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}});if(/storage/.test(q.url()))return r.fulfill({status:500,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"message":"nope"}'});r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'})});
 const kept=await pg.evaluate(async(PNG)=>await imageToAppBucket(PNG,'signatures'),PNG);
 check('a failed upload keeps the picture inside the row',kept===PNG);
 // non-image / link passes through
 check('a link or empty value passes through',await pg.evaluate(async()=>(await imageToAppBucket('https://a/b.png','x'))==='https://a/b.png'&&(await imageToAppBucket('', 'x'))===''&&(await imageToAppBucket(null,'x'))===null));
 // rendering: signature link used as the image source; sign pad loads a link with crossOrigin
 await pg.evaluate(()=>{state.filters.docsTab='gmp';state.filters.gmpSection='cleaning';state.filters.gmpChecklistView='grid';state.filters.gmpChecklistId='labCleaning';state.filters.gmpChecklistPeriod='2026-12';render();});await pg.waitForTimeout(1500);
 check('grid draws the stored signature from its link',await pg.evaluate(()=>[...document.querySelectorAll('.checklist-sign-thumb img')].some(i=>/gmp-files\/signatures\//.test(i.src))));
 await pg.evaluate(()=>{const b=document.querySelector('[data-checklist-sign]');b.click();});await pg.waitForTimeout(600);
 check('sign pad opens with the existing link as its image (crossOrigin set before load)',await pg.evaluate(()=>{const c=document.getElementById('sign-pad-canvas');return !!c&&/gmp-files\/signatures\//.test(c.dataset.existing)}));
 check('no page errors',errs.length===0,errs);
 console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();

// Customers / Item List / Suppliers CSV imports: headers written other ways, a BOM, ; or tab files, a phone column found by its values.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let pass = 0, fail = 0; const check = (n, ok, x) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  -> ' + JSON.stringify(x) : '')); };
(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port; const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' }); const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.route('**/*.supabase.co/**', r => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } }) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }));
  await pg.goto(`http://localhost:${port}/index.html`); await pg.waitForSelector('#app *'); await pg.waitForTimeout(600);
  await pg.evaluate(() => { window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logActivity = () => {}; window.save = async () => true; window.__toasts = []; window.showToast = m => window.__toasts.push(m);
    state.session = { name: 'Vihanga', role: 'Admin' }; state.loaded = true; state._navReplace = true; state.customers = []; state.inventoryItems = []; state.suppliers = []; });
  const run = (fn, text) => pg.evaluate(async ([fn, text]) => { window.__toasts = []; await window[fn](new File([text], 'x.csv')); return window.__toasts.slice(); }, [fn, text]);

  // customers: BOM + "Customer" / "Mobile No." / "City / Area" headers
  let t = await run('importCustomersCsv', '\ufeffCustomer,Mobile No.,Address,City / Area\nHotel Rose,0771234567,1 Main St,Galle\nCafe Blue,0712223344,2 Sea Rd,Matara\n');
  let c = await pg.evaluate(() => state.customers.map(x => [x.name, x.phone, x.address, x.cityArea]));
  check('customers: "Customer / Mobile No. / City / Area" + BOM are all recognised', c.length === 2 && c.some(r => r[0] === 'Hotel Rose' && r[1] === '0771234567' && r[2] === '1 Main St' && r[3] === 'Galle'), c);
  check('customers: the header row did not become a customer', !c.some(r => /^customer$/i.test(r[0])));
  // semicolon file
  await pg.evaluate(() => { state.customers = []; });
  await run('importCustomersCsv', 'Name;Phone;Address\nHotel Rose;0771234567;1 Main St\n');
  c = await pg.evaluate(() => state.customers.map(x => [x.name, x.phone, x.address]));
  check('customers: a ; separated file works', c.length === 1 && c[0][1] === '0771234567' && c[0][2] === '1 Main St', c);
  // phone found by values
  await pg.evaluate(() => { state.customers = []; });
  t = await run('importCustomersCsv', 'Name,Contacts,Address\nHotel Rose,0771234567,1 Main St\nCafe Blue,0712223344,2 Sea Rd\n');
  c = await pg.evaluate(() => state.customers.map(x => [x.name, x.phone]));
  check('customers: a phone column with an odd header is found by its values', c.length === 2 && c.every(r => /^07/.test(r[1])), c);
  // no phone at all -> the toast says so
  await pg.evaluate(() => { state.customers = []; });
  t = await run('importCustomersCsv', 'Name,Address\nHotel Rose,1 Main St\n');
  check('customers: a file with no phone column says so in the message', t.some(m => /no phone column/i.test(m)), t);
  // old plain file still works
  await pg.evaluate(() => { state.customers = []; });
  await run('importCustomersCsv', 'Name,Phone,Address\nHotel Rose,0771234567,1 Main St\n');
  check('customers: the plain Name,Phone,Address file still imports', await pg.evaluate(() => state.customers.length === 1 && state.customers[0].phone === '0771234567'));

  // items: "Item Name" / "Unit Cost" / "Unit of Measure"
  await run('importItemsCsv', 'Item Code,Item Name,Unit of Measure,Unit Cost\nRM001,Glycerin,kg,450.50\n');
  let it = await pg.evaluate(() => state.inventoryItems.map(x => [x.category, x.name, x.uom, x.standardCost]));
  check('items: Item Code / Item Name / Unit of Measure / Unit Cost are recognised', it.length === 1 && it[0][0] === 'RM001' && it[0][1] === 'Glycerin' && it[0][2] === 'kg' && it[0][3] === 450.5, it);

  // suppliers: BOM + "Supplier Name" / "Mobile No" / "E-mail"
  await run('importSuppliersCsv', '\ufeffSupplier Name,Mobile No,E-mail,Address\nAcme Chem,0771112223,a@acme.lk,Colombo\n');
  let su = await pg.evaluate(() => state.suppliers.map(x => [x.name, x.phone, x.email, x.address]));
  check('suppliers: "Supplier Name / Mobile No / E-mail" + BOM are recognised', su.length === 1 && su[0][0] === 'Acme Chem' && su[0][1] === '0771112223' && su[0][2] === 'a@acme.lk' && su[0][3] === 'Colombo', su);
  await pg.evaluate(() => { state.suppliers = []; });
  await run('importSuppliersCsv', 'Name\tPhone\nAcme Chem\t0771112223\n');
  check('suppliers: a tab separated file works', await pg.evaluate(() => state.suppliers.length === 1 && state.suppliers[0].phone === '0771112223'));

  check('no page errors', errs.length === 0, errs.slice(0, 3));
  await b.close(); server.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();

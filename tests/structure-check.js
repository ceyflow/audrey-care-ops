#!/usr/bin/env node
// Static structure check for index.html (no browser needed, takes a few seconds).   node tests/structure-check.js [--verbose]
// HARD problems (exit code 1):   syntax errors, undefined names, a name declared twice, duplicate keys in an object, unreachable code,
//                                a permission used in code but missing from PERMISSION_REGISTRY, a data key granted to a page but never loaded.
// SOFT findings (listed, never fail):   functions that nothing calls (dead code), registry switches nothing checks, the biggest functions, file size.
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const VERBOSE = process.argv.includes('--verbose');
function need(name, optional) {
  const roots = ['', path.join(cp.execSync('npm root -g').toString().trim(), 'eslint', 'node_modules') , '/opt/node-tools/node_modules', cp.execSync('npm root -g').toString().trim()];
  for (const r of roots) { try { return require(r ? require.resolve(name, { paths: [r] }) : name); } catch (e) {} }
  if (optional) return null;
  console.error('Missing dependency "' + name + '". Install it (npm i -D ' + name + ') or run where it is available.'); process.exit(2);
}
const acorn = need('acorn'), { Linter } = need('eslint');
const file = path.join(__dirname, '..', 'index.html');
const html = fs.readFileSync(file, 'utf8');
const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="(?!text\/javascript)[^"]*")[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(s => s.trim().length > 50);
const main = scripts.reduce((a, b) => (b.length > a.length ? b : a), '');
const hard = [], soft = [];
const sec = t => console.log('\n== ' + t);

// ---- 1. syntax + lint ------------------------------------------------------------------------------------------------------------------------
sec('1. Syntax and code-quality rules (' + scripts.length + ' inline scripts, main = ' + main.split('\n').length + ' lines)');
let ast = null;
const comments = [];
try { ast = acorn.parse(main, { ecmaVersion: 'latest', sourceType: 'script', locations: true, onComment: comments }); }
catch (e) { hard.push('SYNTAX ERROR in the main script: ' + e.message); }
// the script with every comment blanked out (same length / line numbers), so rules never trip over text that only EXPLAINS a rule
let mainNC = main; if (comments.length) { const a = main.split(''); comments.forEach(c => { for (let i = c.start; i < c.end; i++) if (a[i] !== '\n') a[i] = ' '; }); mainNC = a.join(''); }
const extraGlobals = ['supabase', 'lottie', 'L', 'qrcode', 'Chart', 'jsQR', 'pdfjsLib', 'caches'];   // libraries loaded by <script src> and secure-context-only browser objects
const g = {}; JSON.parse(fs.readFileSync(path.join(__dirname, 'browser-globals.json'), 'utf8')).forEach(n => g[n] = 'writable'); extraGlobals.forEach(n => g[n] = 'readonly');   // browser-globals.json = every name a real Chromium window has (made once with Playwright)
const linter = new Linter({ configType: 'flat' });
const cfg = [{ languageOptions: { ecmaVersion: 'latest', sourceType: 'script', globals: g },
  rules: { 'no-undef': 'error', 'no-redeclare': 'error', 'no-dupe-keys': 'error', 'no-dupe-else-if': 'error', 'no-dupe-args': 'error', 'no-unreachable': 'error', 'no-const-assign': 'error',
           'no-func-assign': 'error', 'no-self-assign': 'error', 'no-unsafe-finally': 'error', 'no-unused-vars': ['warn', { vars: 'all', args: 'none', caughtErrors: 'none' }] } }];
const lintMsgs = [];
// the small inline scripts share the main script's top-level names (one page = one global scope)
const mainNames = []; if (ast) ast.body.forEach(n => { if (n.type === 'VariableDeclaration') n.declarations.forEach(d => d.id.name && mainNames.push(d.id.name)); else if ((n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') && n.id) mainNames.push(n.id.name); });
scripts.forEach((code, i) => linter.verify(code, code === main ? cfg : [{ ...cfg[0], languageOptions: { ...cfg[0].languageOptions, globals: { ...g, ...Object.fromEntries(mainNames.map(n => [n, 'writable'])) } } }], { filename: 'inline-' + i + '.js' }).forEach(m => { m.script = code === main ? 'main script' : 'small inline script ' + (i + 1); lintMsgs.push(m); }));
const hardRules = new Set(['no-undef', 'no-redeclare', 'no-dupe-keys', 'no-dupe-else-if', 'no-dupe-args', 'no-unreachable', 'no-const-assign', 'no-func-assign', 'no-self-assign', 'no-unsafe-finally']);
lintMsgs.filter(m => m.fatal).forEach(m => hard.push('PARSE: ' + m.message + ' (' + m.script + ' line ' + m.line + ')'));
lintMsgs.filter(m => !m.fatal && hardRules.has(m.ruleId)).forEach(m => hard.push(m.ruleId + ': ' + m.message + ' (' + m.script + ' line ' + m.line + ')'));
// dead functions = declared function names reported as unused, minus anything referenced from an inline handler or a string
const inlineHandlerNames = new Set([...html.matchAll(/\bon[a-z]+\s*=\s*\\?["']\s*([A-Za-z_$][\w$]*)\s*\(/g)].map(m => m[1]));
const dead = [];
lintMsgs.filter(m => m.ruleId === 'no-unused-vars').forEach(m => {
  const name = (m.message.match(/'([^']+)' is (?:defined|assigned)/) || [])[1]; if (!name) return;
  if (m.script !== 'main script') return;
  const lines = main.split('\n'), l = lines[m.line - 1] || '';
  if (!new RegExp('^(?:async\\s+)?function\\s+' + name.replace(/\$/g, '\\$') + '\\b').test(l)) return;   // only top-level function declarations
  if (inlineHandlerNames.has(name)) return;
  if (new RegExp('[\'"`.\\[]' + name.replace(/\$/g, '\\$') + '[\'"`\\]]').test(main)) return;            // referenced by name in a string / window['x']
  dead.push(name + ' (line ' + m.line + ')');
});
console.log('   lint errors: ' + hard.length + ',   functions nothing calls: ' + dead.length);
if (dead.length) soft.push('DEAD CODE: ' + dead.length + ' function(s) nothing calls (candidates to delete): ' + (VERBOSE ? dead.join(', ') : dead.slice(0, 12).join(', ') + (dead.length > 12 ? ', ... (use --verbose)' : '')));

// ---- 2. constants evaluated from the script ---------------------------------------------------------------------------------------------------
sec('2. Data keys, pages and permissions');
function constant(name) {
  if (!ast) return undefined;
  for (const n of ast.body) if (n.type === 'VariableDeclaration') for (const d of n.declarations) if (d.id.name === name && d.init) {
    try { return vm.runInNewContext('(' + main.slice(d.init.start, d.init.end) + ')', {}, { timeout: 2000 }); } catch (e) { return undefined; }
  }
  return undefined;
}
const SYNCED = constant('SYNCED_KEYS'), DEFERRED = constant('DEFERRED_KEYS'), DEFERRED_PAGES = constant('DEFERRED_KEY_PAGES'), PAGE_KEYS = constant('PAGE_DATA_KEYS'),
      REGISTRY = constant('PERMISSION_REGISTRY'), ASSIGNABLE = constant('ASSIGNABLE_ROLE_PAGES'), PAGE_META = constant('PAGE_META');
if (!SYNCED || !PAGE_KEYS || !REGISTRY) hard.push('Could not read SYNCED_KEYS / PAGE_DATA_KEYS / PERMISSION_REGISTRY from the script (did they move or stop being plain literals?)');
else {
  const loaded = new Set([...SYNCED, ...(DEFERRED || [])]);
  // a) every key granted to a page must be loadable
  // 'chat' is not a real row any more: a role_data_access row with data_key 'chat' is how the database decides who may use the Chat page, so it stays on purpose.
  const ACCESS_MARKERS = new Set(['chat', 'ordersArchive']),   // 'ordersArchive' = the second orders row, fetched together with `orders` by the first load (see ORDERS_ARCHIVE_KEY); not a SYNCED key on purpose
       STALE_GRANTS = new Set(['chat -> chatTheme']);   // chatTheme: the old chat themes were not carried over; the grant is harmless and only goes away with the next PAGE_DATA_KEYS_VERSION change
  const notLoaded = [], markers = [], stale = []; Object.entries(PAGE_KEYS).forEach(([pg, keys]) => (keys || []).forEach(k => { if (!loaded.has(k)) (ACCESS_MARKERS.has(k) ? markers : STALE_GRANTS.has(pg + ' -> ' + k) ? stale : notLoaded).push(pg + ' -> ' + k); }));
  console.log('   data keys: ' + SYNCED.length + ' synced + ' + (DEFERRED || []).length + ' deferred;  pages with grants: ' + Object.keys(PAGE_KEYS).length);
  if (notLoaded.length) hard.push('DATA: granted to a page but never loaded (not in SYNCED_KEYS / DEFERRED_KEYS): ' + notLoaded.join(', '));
  if (stale.length) soft.push('DATA: stale grant, harmless (known): ' + stale.join(', '));
  if (markers.length) console.log('   access-marker keys (not real rows, on purpose): ' + markers.join(', '));
  // b) every deferred key is reachable from some page
  const reach = new Set(Object.values(DEFERRED_PAGES || {}).flat());
  const unreachable = (DEFERRED || []).filter(k => !reach.has(k) && !(new RegExp('ensure' + k.replace(/^./, c => c.toUpperCase()) + 'Loaded').test(main)));   // blendArchive has its own loader if (unreachable.length) soft.push('DATA: deferred keys no page ever asks for (check DEFERRED_KEY_PAGES): ' + unreachable.join(', '));
  // c) synced keys that no page grants (only shared settings / always-needed rows should be here)
  const granted = new Set(Object.values(PAGE_KEYS).flat()); const free = SYNCED.filter(k => !granted.has(k));
  if (free.length) soft.push('DATA: synced keys no page grants (fine for shared settings, check the rest): ' + free.join(', '));
  // d) permissions used in code vs registry
  const ids = new Set(REGISTRY.map(p => p.id)); const dup = REGISTRY.map(p => p.id).filter((x, i, a) => a.indexOf(x) !== i);
  if (dup.length) hard.push('PERMISSIONS: duplicate ids in PERMISSION_REGISTRY: ' + [...new Set(dup)].join(', '));
  const used = new Set(); for (const m of main.matchAll(/\b(?:can|roleCan|rolePermEffective|permDefault|canDo)\(\s*(?:[A-Za-z_$][\w$.]*\s*,\s*)?'([a-z][a-z0-9_]*)'\s*\)/g)) used.add(m[1]);
  const pageish = new Set(Object.keys(PAGE_KEYS)); // a few helpers take a page id, not a permission id
  const missing = [...used].filter(u => u !== 'id' && !ids.has(u) && !pageish.has(u));   // 'id' only appears in a comment that explains the helper
  console.log('   permissions: ' + ids.size + ' in the registry, ' + used.size + ' distinct ids checked in code');
  if (missing.length) hard.push('PERMISSIONS: checked in code but missing from PERMISSION_REGISTRY (no switch in Settings): ' + missing.join(', '));
  const unused = [...ids].filter(i => !used.has(i) && !new RegExp("['\"`]" + i + "['\"`]").test(main.replace(/\{dept:[^}]*\}/g, '')));
  if (unused.length) soft.push('PERMISSIONS: registry switches no code checks (dead switches?): ' + unused.join(', '));
  // e) pages
  if (ASSIGNABLE && PAGE_META) { const noMeta = ASSIGNABLE.filter(p => !(p in PAGE_META)); if (noMeta.length) soft.push('PAGES: assignable pages without PAGE_META (title / subtitle): ' + noMeta.join(', ')); }
}

// ---- 2b. the owner's standing rules, checked in the source -------------------------------------------------------------------------------------
sec('2b. Standing rules from CLAUDE.md');
{
  // (1) Panel closing Rule: a window with a <form> must be in the overlay's "do not close on outside click" list
  const fnAt = main.indexOf('function modalIsFormWindow(');   // the list lives in modalIsFormWindow() (used by the outside click AND the sheet swipe-down)
  const handler = fnAt < 0 ? '' : main.slice(fnAt, main.indexOf('\n}', fnAt));
  const prefixes = [...handler.matchAll(/(?:startsWith\('([^']+)'\)|===\s*'([^']+)')/g)].map(m => m[1] || m[2]).filter(p => p !== 'confirmaction');
  const covered = t => prefixes.some(p => p.split(':')[0] === t);
  const DELIBERATE = new Set(['blend', 'announce']);   // owner decisions: the batch window and the Announce window close on an outside click
  const uncovered = [], total = [];
  for (const m of main.matchAll(/if\(type==='([A-Za-z0-9_]+)'\)\s*return\s+([A-Za-z0-9_$]+)\(/g)) {
    const [, type, fn] = m; const at = main.search(new RegExp('\\n(?:async )?function ' + fn.replace(/\$/g, '\\$') + '\\('));
    if (at < 0) continue; const next = main.slice(at + 10).search(/\n(?:async )?function /); const body = main.slice(at, next < 0 ? undefined : at + 10 + next);
    if (/<form[\s>]/.test(body)) { total.push(type); if (!covered(type) && !DELIBERATE.has(type)) uncovered.push(type + ' (' + fn + ')'); }
  }
  console.log('   Panel closing Rule: ' + total.length + ' form windows found, ' + prefixes.length + ' prefixes in the exempt list');
  if (!prefixes.length) hard.push('RULE: could not find the Panel closing Rule exempt list in the overlay handler (did the code move?)');
  if (uncovered.length) soft.push('PANEL CLOSING RULE: form windows that an outside click CAN close (typed text is lost): ' + uncovered.join(', ') + '  (CLAUDE.md lists the ones that follow the rule; add the prefix to the overlay handler to apply it)');
  // (2) esc() inside <textarea> shows literal <br>: must be escBody()
  const ta = [...mainNC.matchAll(/<textarea[^>]*>\$\{esc\(/g)].length; if (ta) hard.push('RULE: ' + ta + ' <textarea> body(ies) use esc() instead of escBody() (shows literal <br>)');
  // (3) sign-out must end only this device
  const so = [...mainNC.matchAll(/auth\.signOut\(\s*\)/g)].length; if (so) hard.push('RULE: ' + so + ' call(s) to auth.signOut() without {scope:\'local\'} (would sign the person out on every device)');
  // (4) no backdrop-filter on always-visible surfaces (exception: the phone iOS glass bars, only under html.ios-glass = touch screens, owner 2026-12-09)
  const bad = []; for (const m of html.replace(/\/\*[\s\S]*?\*\//g, ' ').matchAll(/([^{}]+)\{[^{}]*backdrop-filter\s*:\s*(?!none)[^;}]+/g)) { const sel = m[1].trim().split('\n').pop(); if (/(^|[\s,>])\.(sidebar|topbar|panel|stat-card|card|session-chip)(?![\w-])/.test(sel) && !/(modal|overlay|drawer|popup|pop\b)/.test(sel) && !/\.ios-glass/.test(sel)) bad.push(sel.slice(0, 60)); }
  if (bad.length) hard.push('RULE: backdrop-filter on an always-visible surface (slows older PCs): ' + [...new Set(bad)].join(' | '));
  // (5) never keep a whole base64 picture inside shared data: flag very long data:image literals in the script itself
  const lit = [...main.matchAll(/data:image\/[a-z+]+;base64,[A-Za-z0-9+\/=]{20000,}/g)].length; if (lit) soft.push('SIZE: ' + lit + ' embedded picture(s) over 20 KB inside the script (the logo; served by GitHub Pages, not counted by Supabase, but every visitor downloads the page with them)');
}

// ---- 3. size / shape ---------------------------------------------------------------------------------------------------------------------------
sec('3. Size and shape (information only)');
if (ast) {
  const fns = []; (function walk(n) { if (!n || typeof n.type !== 'string') return;
    if ((n.type === 'FunctionDeclaration') && n.id) fns.push({ name: n.id.name, lines: n.loc.end.line - n.loc.start.line + 1, line: n.loc.start.line });
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } })(ast);
  fns.sort((a, b) => b.lines - a.lines);
  const top = ast.body.filter(n => n.type === 'FunctionDeclaration').length;
  console.log('   index.html: ' + html.split('\n').length + ' lines, ' + Math.round(html.length / 1024) + ' KB;  top-level functions: ' + top + ';  all functions: ' + fns.length);
  console.log('   biggest functions: ' + fns.slice(0, 8).map(f => f.name + ' (' + f.lines + ' lines)').join(', '));
  const over = fns.filter(f => f.lines > 400); if (over.length) soft.push('SHAPE: ' + over.length + ' function(s) over 400 lines (hard to review): ' + over.map(f => f.name + ' ' + f.lines).join(', '));
}
const v9 = path.join(__dirname, '..', 'audrey-care-ops-v9.html');
if (fs.existsSync(v9) && fs.readFileSync(v9, 'utf8') !== html) hard.push('FILES: index.html and audrey-care-ops-v9.html are not identical (they must always be copies of each other).');
const meta = html.match(/<meta name="app-build" content="(\d{14})">/); if (!meta) hard.push('FILES: <meta name="app-build"> stamp is missing or not 14 digits.');

// ---- report ------------------------------------------------------------------------------------------------------------------------------------
console.log('\n' + (hard.length ? 'PROBLEMS (' + hard.length + '):' : 'No hard problems.')); hard.slice(0, VERBOSE ? 1e9 : 40).forEach(h => console.log('  x ' + h));
if (hard.length > 40 && !VERBOSE) console.log('  ... ' + (hard.length - 40) + ' more (use --verbose)');
console.log('\nFINDINGS (' + soft.length + '):'); soft.forEach(s => console.log('  - ' + s));
process.exit(hard.length ? 1 : 0);

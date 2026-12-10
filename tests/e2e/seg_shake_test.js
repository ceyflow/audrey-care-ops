// Packing phone queue: tapping a stage tab must NOT animate the delivery-line bar (CityPak / AC) -> it used to "shake".
const { open, check, summary } = require('./phone_head.js');
(async () => {
  const { pg, b, server, errs } = await open();
  await pg.evaluate(() => { state._oqLine = 'AC'; render(); });
  await pg.waitForTimeout(1800);
  for (const sel of ['[data-oq-stage="1"]', '[data-oq-stage="2"]', '[data-oq-stage="0"]']) {
    await pg.tap(sel);
    const r = await pg.evaluate(async () => {
      const seen = new Set();
      for (let i = 0; i < 14; i++) {
        await new Promise(r => requestAnimationFrame(r));
        document.getAnimations().forEach(a => {
          const e = a.effect && a.effect.target;
          if (e && e.closest && e.closest('.oq-lines')) seen.add((a.transitionProperty || a.animationName) + '@' + e.className);
        });
      }
      return [...seen];
    });
    check('no animation inside the delivery-line bar after ' + sel, r.length === 0, r);
    await pg.waitForTimeout(600);
  }
  // the pill of the stage bar still slides to the tapped stage (a real change)
  await pg.tap('[data-oq-stage="3"]');
  const moved = await pg.evaluate(async () => {
    let any = false;
    for (let i = 0; i < 6; i++) { await new Promise(r => requestAnimationFrame(r)); if (document.getAnimations().some(a => a.transitionProperty === 'transform' && a.effect.target.closest && a.effect.target.closest('.oq-stages'))) any = true; }
    return any;
  });
  check('stage pill still slides when the stage really changes', moved);
  // the bar sits on the chosen segment (--sx = its offsetLeft)
  await pg.waitForTimeout(700);
  const ok = await pg.evaluate(() => ['.oq-lines', '.oq-stages'].every(s => { const c = document.querySelector(s); const on = c.querySelector('.on'); return parseFloat(c.style.getPropertyValue('--sx')) === on.offsetLeft; }));
  check('pills rest under the chosen segment', ok);
  check('no page errors', errs.length === 0, errs);
  await b.close(); server.close();
  const s = summary(); console.log(s.pass + ' passed, ' + s.fail + ' failed'); process.exit(s.fail ? 1 : 0);
})();

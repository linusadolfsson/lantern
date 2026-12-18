/* Runs the built workspace in a real browser against an in-memory database and reports every error.
   It covers the first day: the empty workspace, the Set up button, the tour, every page, editing a text,
   adding a risk and a playtest, the keyboard, adding a world and removing the example game.
   It does not test the Firebase access rules or the setup tools.
   Run: npm test            Needs Playwright and Chrome: npm install --no-save playwright && npx playwright install chrome */
const http = require('http'), fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { console.error('Playwright is not installed. Run: npm install --no-save playwright && npx playwright install chrome'); process.exit(1); }
const root = path.join(__dirname, '..'), out = path.join(root, '.test-site'), scenario = process.argv[2] || 'fresh', shots = path.join(root, '.test-shots'); fs.mkdirSync(shots, { recursive: true });
{ const r = spawnSync('node', ['setup.js'], { cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { LANTERN_CONFIG: path.join(__dirname, 'test.config.json'), LANTERN_OUT: out }) }); if (r.status !== 0) { console.error(r.stdout + r.stderr); process.exit(1); } }
const dir = path.join(out, 'public');
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' };
const server = http.createServer((q, r) => { let p = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(dir) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(dir, 'index.html'); r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port, base = 'http://localhost:' + port;
  const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + String(e.message).slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push('CONSOLE ' + m.text().slice(0, 300)); });
  await page.route('**/*', route => { const u = route.request().url(); if (u.startsWith(base)) return route.continue(); const m = /firebasejs\/[^/]+\/(firebase-[a-z]+\.js)/.exec(u); if (m) return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'mock', m[1])) }); return route.abort(); });
  const out = [], log = (...a) => { out.push(a.join(' ')); console.log(...a); };
  const go = async hash => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(450); };
  const shot = async name => { await page.screenshot({ path: path.join(shots, name + '.png') }); };
  const text = async () => (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ');
  if (scenario === 'slowrules') {
    /* A new project refuses everyone for a while. The page should say so, try again by itself, and then offer the setup. */
    await page.addInitScript(() => { try { if (!sessionStorage.getItem('mock-deny-until')) sessionStorage.setItem('mock-deny-until', String(Date.now() + 20000)); } catch (e) {} });
    await page.goto(base + '/'); await page.waitForTimeout(1500); const t1 = await text(); log('while refused:', /Waiting for the database/.test(t1) ? 'waiting page shown' : 'UNEXPECTED: ' + t1.slice(0, 120));
    await page.waitForTimeout(34000); const t2 = await text(); log('after the rules arrive:', /Set up the workspace/.test(t2) ? 'setup offered' : 'UNEXPECTED: ' + t2.slice(0, 120));
    log('TOTAL errors:', errs.length); await browser.close(); server.close(); process.exit(errs.length || !/Set up the workspace/.test(t2) ? 1 : 0);
  }
  if (scenario === 'viewer') await page.addInitScript(() => { window.__MOCK_USER = { email: 'someone@elsewhere.com', uid: 'u2' }; });
  await page.goto(base + '/'); await page.waitForTimeout(1500);
  let t = await text(); log('first page:', t.slice(0, 160)); await shot('01-first');
  if (scenario === 'viewer') { log('errors:', errs.length, errs.join('\n')); await browser.close(); server.close(); return; }
  if (/Set up the workspace/.test(t)) {
    await page.click('[data-lsetup="all"]'); await page.waitForTimeout(2500); t = await text(); log('after setup:', t.slice(0, 200)); await shot('02-after-setup');
    for (let i = 0; i < 6; i++) { const b = await page.$('[data-tour="next"]'); if (!b) break; if (i === 0) await shot('03-tour'); await b.click(); await page.waitForTimeout(150); }
    log('tour open after clicking through:', !!(await page.$('[data-tour]')));
  }
  const counts = await page.evaluate(() => { const o = {}; for (const k of window.__MOCK_DB.keys()) { const c = k.split('/')[0]; o[c] = (o[c] || 0) + 1; } return o; }); log('database:', JSON.stringify(counts));
  const routes = (process.argv[3] || '#/start,#/home,#/journey,#/level/world1-1,#/level/world1-Boss,#/intensity,#/decisions,#/doc/story,#/cutscenes,#/d,#/d/doc,#/d/t/vision,#/d/t/char-player1,#/d/cat/levels,#/d/cat/enemies,#/d/controls,#/d/flows,#/d/names,#/d/open,#/d/prod,#/d/scope,#/d/risks,#/d/playtests,#/d/cat/pipelines,#/m,#/m/media,#/m/stores,#/m/titles,#/m/titleprops,#/m/pictures,#/m/proposals,#/m/press,#/m/studio,#/m/downloads,#/questions,#/changes,#/comments,#/data,#/access,#/compare,#/search').split(',');
  for (const r of routes) { const n0 = errs.length; await go(r); const tx = await text(); const bad = /does not exist|undefined|NaN|\[object Object\]|\{\{[A-Z_]+\}\}/.exec(tx); log((errs.length > n0 ? 'ERR ' : bad ? 'ODD ' : 'ok  ') + r.padEnd(24) + ' ' + tx.length + (bad ? '  «' + tx.slice(Math.max(0, bad.index - 60), bad.index + 40) + '»' : '') + (errs.length > n0 ? '  ' + errs.slice(n0).join(' | ') : '')); await shot('p' + r.replace(/[^a-z0-9]+/gi, '_')); }
  if (scenario === 'fresh') {
    await go('#/d/controls'); const kb = await page.$('[data-c2p="kb"]'); if (kb) { await kb.click(); await page.waitForTimeout(300); log('keyboard keys:', await page.$$eval('[data-kb]', e => e.length)); await shot('kb'); }
    await go('#/data'); await page.waitForTimeout(600); await shot('settings');
    /* Changing the structure: a new chapter, a level removed and put back, an act added, acts switched off, then every Narrative page again. */
    const click = async sel => { const el = await page.$(sel); if (!el) { errs.push('MISSING ' + sel); return; } await el.click(); await page.waitForTimeout(450); };
    const st = () => page.evaluate(() => { const s = window.__MOCK_DB.get('meta/structure'); return { acts: s.acts.length, levels: s.order.length, noActs: !!s.noActs, returns: s.returnsAfter.length, gone: Object.values((s.bin || {}).levels || {}).flat().length + Object.keys((s.bin || {}).chapters || {}).length }; });
    await page.fill('[data-stadd="a2"] [name=name]', 'Frozen Peaks'); await page.selectOption('[data-stadd="a2"] [name=levels]', '2'); await page.click('[data-stadd="a2"] button[type=submit]'); await page.waitForTimeout(700); log('structure, chapter added:', JSON.stringify(await st()));
    await go('#/level/frozenpeaks-1'); log('new level page:', /Frozen Peaks · Level 1/i.test(await text()) ? 'shown' : 'NOT SHOWN'); await go('#/data'); await page.waitForTimeout(300);
    await click('[data-st="lv-del"][data-a="world1-2"]'); const afterDel = await st(); await go('#/journey'); const j1 = await text(); await go('#/data'); await page.waitForTimeout(300);
    await click('[data-st="lv-restore"][data-a="world1-2"]'); log('level removed and put back:', JSON.stringify(afterDel), '->', JSON.stringify(await st()), '| journey without it rendered:', j1.length > 500);
    await click('[data-st="lv-add"][data-a="world2"][data-b="level"]'); await click('[data-st="ch-move"][data-a="frozenpeaks"][data-b="-1"]'); await click('[data-st="act-add"]'); log('level, move and act added:', JSON.stringify(await st()));
    await shot('structure'); await click('[data-stopt="noacts"]'); await click('[data-stopt="home"]'); log('acts and home switched off:', JSON.stringify(await st()));
    for (const r of ['#/start', '#/home', '#/journey', '#/intensity', '#/level/world2-4', '#/level/frozenpeaks-Boss', '#/decisions', '#/d/scope', '#/search']) { const n0 = errs.length; await go(r); const tx = await text(); log((errs.length > n0 ? 'ERR ' : (await page.evaluate(() => [...document.querySelectorAll('.tact>.sideh,.acthead,.actcol>.eyebrow,.lact>h2,.oact>h2,.lhero .eyebrow')].some(e => e.offsetParent !== null && /\bact (i|v|\d)/i.test(e.innerText)))) ? 'ACT? ' : 'ok  ') + r + ' with the changed structure ' + tx.length); }
    await shot('journey-noacts'); await go('#/data'); await page.waitForTimeout(300); await click('[data-stopt="noacts"]'); await click('[data-stopt="home"]');
    /* Importing your own material: a file of texts and story beats, then a file of design pages with a question. */
    for (const f of ['my-story.json', 'my-design.json']) { await go('#/data'); await page.waitForTimeout(400); await page.setInputFiles('#importfile', path.join(__dirname, 'fixtures', f)); await page.waitForTimeout(1500); }
    log('import:', JSON.stringify(await page.evaluate(() => { const d = window.__MOCK_DB; return { title: (d.get('content/level.world2-1.title') || {}).value, original: (d.get('content/level.world2-1.title') || {}).original, beat: !!d.get('records/import-beat-1'), page: (d.get('dtopics/lamp-carrying') || {}).title, question: !!d.get('comments/import-q-1'), log: (document.getElementById('importlog') || {}).innerText } })).slice(0, 420));
    await go('#/d/t/lamp-carrying'); log('imported design page:', /cannot climb/.test(await text()));
    await go('#/level/world2-1'); log('imported level:', /The first gear/.test(await text()) && /The lamp is too heavy/.test(await text()));
    await go('#/data'); await page.waitForTimeout(500); const dr = await page.$('[data-demoremove]'); if (dr && await dr.isVisible()) { await dr.click(); await page.waitForTimeout(100); await (await page.$('[data-demoremove]')).click(); await page.waitForTimeout(900); log('after demo removal:', JSON.stringify(await page.evaluate(() => ({ demo: window.__MOCK_DB.has('meta/demo'), risks: [...window.__MOCK_DB.keys()].filter(k => k.startsWith('risks/')).length, title: window.__MOCK_DB.get('content/level.world1-1.title').value })))); } else log('demo remove button not visible');
  }
  if (scenario === 'fresh') {
    await go('#/level/world1-2'); const w0 = await page.evaluate(() => window.__MOCK_WRITES.length);
    const eb = await page.$('[data-act="editmode"]'); if (eb) { await eb.click(); await page.waitForTimeout(300); const ce = await page.$('main [contenteditable="true"]'); if (ce) { await ce.click(); await page.keyboard.type(' edited'); await page.keyboard.press('Tab'); await page.waitForTimeout(700); } log('edit: editable found', !!ce, '| writes', (await page.evaluate(() => window.__MOCK_WRITES.slice(-4))).join(', ')); await shot('editing'); const eb2 = await page.$('[data-act="editmode"]'); if (eb2) await eb2.click(); }
    await go('#/d/risks'); const rn = await page.$('[data-risknew]'); if (rn) { await rn.click(); await page.waitForTimeout(300); const ti = await page.$('form [name=title]'); if (ti) { await ti.fill('A test risk'); const sb = await page.$('form button[type=submit]'); if (sb) await sb.click(); await page.waitForTimeout(600); } log('risk added:', await page.evaluate(() => [...window.__MOCK_DB.entries()].filter(([k, v]) => k.startsWith('risks/') && v.title === 'A test risk').length)); }
    await go('#/d/playtests'); const pa = await page.$('[data-ptadd]'); if (pa) { await pa.click(); await page.waitForTimeout(300); await page.fill('[data-ptform] [name=links]', 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view'); await page.fill('[data-ptform] [name=ms]', 'Alpha test'); await page.click('[data-ptform] button[type=submit]'); await page.waitForTimeout(700); log('playtest added:', await page.evaluate(() => [...window.__MOCK_DB.keys()].filter(k => k.startsWith('playtests/')).length), '| page:', (await text()).match(/Alpha test[^.]{0,60}/)); await shot('playtests'); }
  }
  log('TOTAL errors:', errs.length); errs.slice(0, 30).forEach(e => log('  ' + e));
  await browser.close(); server.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error('RUN FAILED', e); process.exit(1); });

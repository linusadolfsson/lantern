#!/usr/bin/env node
/* Builds a demo of the workspace that runs with no Firebase at all: a static folder you can put on any web host.
   The database is replaced by an in-memory stand-in, filled with the example game. Everything can be clicked and
   edited, and a reload puts it back. Run: npm run demo   The result is in ./demo
   Set LANTERN_REPO_URL to make the banner link to your repository. */
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const root = path.join(__dirname, '..'), build = path.join(root, '.demo-build'), out = path.join(root, 'demo'), repo = process.env.LANTERN_REPO_URL || '';
const cfg = { studio: 'Your Studio', studioShort: 'STUDIO', game: 'Lumen', home: 'The Workshop', domain: 'example.com', partner: 'Publisher', partnerLong: 'Publisher', slack: false,
  firebase: { apiKey: 'demo', authDomain: 'demo.example.com', projectId: 'demo', storageBucket: 'demo.example.com', messagingSenderId: '0', appId: 'demo' } };
fs.rmSync(build, { recursive: true, force: true }); fs.mkdirSync(build, { recursive: true }); fs.writeFileSync(path.join(build, 'config.json'), JSON.stringify(cfg));
const r = spawnSync('node', ['setup.js'], { cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { LANTERN_CONFIG: path.join(build, 'config.json'), LANTERN_OUT: path.join(build, 'site') }) });
if (r.status !== 0) { console.error(r.stdout + r.stderr); process.exit(1); }
fs.rmSync(out, { recursive: true, force: true }); fs.cpSync(path.join(build, 'site', 'public'), out, { recursive: true }); fs.rmSync(build, { recursive: true, force: true });

/* 1. The stand-ins take the place of the Firebase libraries. */
fs.mkdirSync(path.join(out, 'demo-mock'), { recursive: true });
for (const f of fs.readdirSync(path.join(root, 'test', 'mock'))) fs.copyFileSync(path.join(root, 'test', 'mock', f), path.join(out, 'demo-mock', f));
let app = fs.readFileSync(path.join(out, 'app.js'), 'utf8'), n = 0;
app = app.replace(/https:\/\/www\.gstatic\.com\/firebasejs\/[^/'"]+\/(firebase-[a-z]+\.js)/g, (m, f) => { n++; return './demo-mock/' + f; });
if (n < 3) { console.error('The Firebase imports were not found in app.js.'); process.exit(1); }
fs.writeFileSync(path.join(out, 'app.js'), app);

/* 2. The example game, written straight into the stand-in database in the shapes the workspace itself would write. */
const read = f => JSON.parse(fs.readFileSync(path.join(root, 'starter', f), 'utf8')), base = read('base.json'), design = read('design-base.json'), demo = read('demo.json');
const by = 'you@example.com', at = new Date().toISOString(), st = o => Object.assign({}, o, { updatedBy: by, updatedAt: at }), db = {};
db['meta/structure'] = st(base.structure); db['meta/baseline'] = st({ rows: [], sourceDate: base.sourceDate }); db['meta/demo'] = st({ on: true, values: demo.content, docs: [] });
for (const [k, v] of Object.entries(base.content)) db['content/' + k] = st(v);
for (const [k, v] of Object.entries(design.content)) db['content/' + k] = st({ value: v, original: v });
for (const [k, v] of Object.entries(demo.content)) db['content/' + k] = Object.assign(db['content/' + k] || st({ original: '' }), { value: v });
for (const [k, v] of Object.entries(base.stages)) db['stages/' + k] = st(Object.assign({}, v, demo.stages[k] ? { intensity: demo.stages[k] } : {}));
for (const [k, v] of Object.entries(base.docs)) db['docs/' + k] = st(v);
for (const t of design.topics) { const o = Object.assign({}, t); delete o.id; db['dtopics/' + t.id] = st(o); }
demo.records.forEach(x => { db['records/' + x.id] = st(Object.assign({ demo: true }, x)); db['meta/demo'].docs.push('records/' + x.id); });
demo.risks.forEach((x, i) => { db['risks/demo-risk-' + i] = st(Object.assign({ demo: true, internal: false, n: i + 1, createdBy: by, createdAt: at }, x)); db['meta/demo'].docs.push('risks/demo-risk-' + i); });
demo.issues.forEach((x, i) => { db['issues/demo-issue-' + i] = st(Object.assign({ demo: true, internal: false, n: i + 1 }, x)); db['meta/demo'].docs.push('issues/demo-issue-' + i); });
demo.questions.forEach((q, i) => { db['comments/demo-q-' + i] = { demo: true, target: q.target, kind: 'question', for: '', text: q.text, by, at, resolved: false, parent: null, quote: null }; db['meta/demo'].docs.push('comments/demo-q-' + i); });
/* The demo wears a look of its own, set the way an admin would set it under Appearance. */
db['meta/look'] = st(JSON.parse(fs.readFileSync(path.join(root, 'assets', 'demo-look.json'), 'utf8')));
/* People from outside the studio, one per role, so the demo can be seen through their eyes. */
const ROLES = [['admin', 'Studio admin', 'you@example.com', 'You'], ['editor', 'Publisher, may edit', 'editor@publisher.example', 'Publisher Editor'], ['commenter', 'Publisher, may comment', 'commenter@publisher.example', 'Publisher Commenter'], ['viewer', 'Guest, read only', 'viewer@publisher.example', 'Guest Viewer']];
ROLES.slice(1).forEach(r => { db['members/' + r[2]] = { role: r[0], name: r[3], addedBy: by, addedAt: at, source: 'manual' }; });
fs.writeFileSync(path.join(out, 'demo-mock', 'seed.json'), JSON.stringify(db));

/* 3. The page says that it is a demo, and who you are in it. */
let html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
const banner = `<div id="demobar">This is a demo of Lantern with an example game. Click around and edit anything: nothing is saved, and a reload puts it back. <label>See it as <select id="demorole" aria-label="See the demo as"></select></label>${repo ? ` <a href="${repo}">Get your own workspace</a>` : ''}</div>
<style>#demobar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:500;max-width:min(760px,92vw);padding:9px 18px;border-radius:999px;background:#f3ecd9;color:#10201f;font:600 13px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.45);text-align:center}#demobar a{color:#8a3b12;margin-left:8px;white-space:nowrap}#demobar{border-radius:18px}#demobar label{white-space:nowrap;margin-left:6px}#demobar select{width:auto;display:inline-block;font:inherit;color:inherit;background:#fffaf0;border:1px solid #c9bd9c;border-radius:8px;padding:2px 6px;margin-left:4px}@media print{#demobar{display:none}}</style>
<script>(function () { var R = ${JSON.stringify(ROLES)}, k = 'admin'; try { k = sessionStorage.getItem('lantern-demo-role') || 'admin'; } catch (e) {}
  var r = R.filter(function (x) { return x[0] === k; })[0] || R[0]; window.__MOCK_USER = { email: r[2], uid: 'demo-' + r[0], displayName: r[3] }; window.__MOCK_SEED_URL = 'demo-mock/seed.json';
  var s = document.getElementById('demorole'); R.forEach(function (x) { var o = document.createElement('option'); o.value = x[0]; o.textContent = x[1]; o.selected = x[0] === r[0]; s.appendChild(o); });
  s.addEventListener('change', function () { try { sessionStorage.setItem('lantern-demo-role', s.value); } catch (e) {} location.reload(); }); })();</script>`;
if (!/<script type="module" src="app\.js">/.test(html)) { console.error('The app script tag was not found in index.html.'); process.exit(1); }
html = html.replace('<script type="module" src="app.js">', banner + '\n<script type="module" src="app.js">').replace(/<title>[^<]*<\/title>/, '<title>Lantern demo</title>');
fs.writeFileSync(path.join(out, 'index.html'), html); fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('Built ./demo: ' + Object.keys(db).length + ' documents of example content. Open it through a web server, for example: npx serve demo');

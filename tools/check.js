#!/usr/bin/env node
/* Checks that everything the workspace needs is in place, and says in plain words what is missing.
   Run: npm run check */
const { c, say, readCfg, consoleUrl, hasFirebase } = require('./lib');
const rows = [];
const add = (state, label, text) => rows.push([state, label, text]);
const get = async (url, opt) => { try { const r = await fetch(url, Object.assign({ signal: AbortSignal.timeout(12000) }, opt)); let body = ''; try { body = await r.text(); } catch (e) {} return { status: r.status, body }; } catch (e) { return { status: 0, body: String(e && e.message || e) }; } };

async function main(quiet) {
  const cfg = readCfg();
  if (!cfg) { add('bad', 'Settings', 'studio.config.json is missing or is not valid JSON. Run: npm run init'); return done(quiet); }
  const f = cfg.firebase || {}, pid = f.projectId || '';
  const miss = ['studio', 'game', 'domain'].filter(k => !cfg[k]).concat(['apiKey', 'projectId', 'appId'].filter(k => !f[k] || /PASTE_|^your-project$/.test(f[k])).map(k => 'firebase.' + k));
  if (miss.length) { add('bad', 'Settings', 'Not filled in: ' + miss.join(', ') + '. Run: npm run init'); return done(quiet); }
  add(/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(cfg.domain) ? 'ok' : 'bad', 'Settings', cfg.studio + ' / ' + cfg.game + '. Admins: everyone at @' + cfg.domain + '.');
  if (/^(gmail|googlemail|outlook|hotmail|yahoo|icloud)\./i.test(cfg.domain)) add('bad', 'Sign-in domain', '@' + cfg.domain + ' is a public mail service. Everyone with such an address would be an admin.');
  add(hasFirebase() ? 'ok' : 'bad', 'Firebase tools', hasFirebase() ? 'Installed.' : 'Not installed. Run: npm install -g firebase-tools');

  const db = await get('https://firestore.googleapis.com/v1/projects/' + pid + '/databases/(default)/documents/meta/structure?key=' + encodeURIComponent(f.apiKey));
  if (db.status === 403 && !/has not been used|is disabled|SERVICE_DISABLED/i.test(db.body)) add('ok', 'Database', 'Exists, and is closed to people who are not signed in.');
  else if (db.status === 200) add('bad', 'Database', 'It can be read without signing in. The rules have not been deployed. Run: npm run deploy');
  else if (db.status === 404 && /does not exist|NOT_FOUND/i.test(db.body) && /database/i.test(db.body)) add('na', 'Database', 'Not created yet. It is created when the site is deployed: npm start');
  else if (db.status === 404) add('ok', 'Database', 'Exists. Nothing has been set up in it yet.');
  else if (db.status === 400 && /API key/i.test(db.body)) add('bad', 'Database', 'The apiKey in your settings is not accepted. Run: npm run init');
  else if (db.status === 403 && /has not been used|is disabled|SERVICE_DISABLED/i.test(db.body)) add('na', 'Database', 'Not switched on yet. That happens when the site is deployed: npm start');
  else add('na', 'Database', 'Could not be checked (' + (db.status || 'no answer') + ').');

  const au = await get('https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=' + encodeURIComponent(f.apiKey), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ providerId: 'google.com', continueUri: 'http://localhost' }) });
  if (au.status === 200 && /authUri/.test(au.body)) add('ok', 'Google sign-in', 'Switched on.');
  else if (/OPERATION_NOT_ALLOWED|CONFIGURATION_NOT_FOUND|disabled/i.test(au.body)) add('bad', 'Google sign-in', 'Not switched on. Open ' + consoleUrl(pid, 'authentication/providers') + ', choose Google and Enable.');
  else add('na', 'Google sign-in', 'Could not be checked. Make sure Google is enabled at ' + consoleUrl(pid, 'authentication/providers'));

  const site = (cfg.siteUrl || 'https://' + (cfg.hostingSite || pid) + '.web.app').replace(/\/+$/, '');
  const pg = await get(site + '/');
  if (pg.status === 200 && /Workspace/.test(pg.body)) {
    add('ok', 'The site', 'Live at ' + site);
    const st = await get(site + '/starter/base.json'); add(st.status === 200 && /workspace-base/.test(st.body) ? 'ok' : 'bad', 'Starter content', st.status === 200 && /workspace-base/.test(st.body) ? 'In place. The Set up button in the workspace will find it.' : 'Missing from the site. Run: npm run deploy');
  } else if (pg.status === 200) add('na', 'The site', site + ' answers, but with something else than this workspace.');
  else if (pg.status === 0) add('na', 'The site', site + ' could not be reached from this computer just now. Open it in a browser to see.');
  else add('na', 'The site', 'Not deployed yet. Run: npm start');
  return done(quiet);
}
function done(quiet) {
  const bad = rows.filter(r => r[0] === 'bad').length;
  if (!quiet || bad) { say(''); rows.forEach(([s, l, t]) => say((s === 'ok' ? c.ok('✓') : s === 'bad' ? c.bad('✗') : c.dim('?')) + ' ' + c.b(l) + '  ' + t)); say(bad ? '\n' + c.bad(bad + (bad === 1 ? ' thing needs' : ' things need') + ' fixing.') + ' Fix and run this again.' : '\n' + c.ok('Everything that could be checked looks right.')); }
  return bad;
}
if (require.main === module) main().then(bad => process.exit(bad ? 1 : 0));
module.exports = { check: main, rows };

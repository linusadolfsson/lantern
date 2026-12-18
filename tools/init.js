#!/usr/bin/env node
/* Guided setup. Asks a few questions, does what can be done for you, and writes studio.config.json.
   Run: npm run init   (npm start runs it for you when there are no settings yet) */
const { c, say, step, run, fb, hasFirebase, ask, yes, readCfg, writeCfg, consoleUrl, openUrl } = require('./lib');

async function main() {
  const old = readCfg() || {}, cfg = Object.assign({ studio: '', studioShort: '', game: '', home: 'Home', domain: '', partner: 'Partner', partnerLong: '', partnerDomain: '', partnerGroup: '', siteUrl: '', jiraBase: '', jiraKey: 'GAME', region: 'europe-west1', slack: false, firebase: {} }, old);
  say(c.b('\nLantern setup') + '\nA few questions, then your workspace is ready to deploy. Press Enter to accept a suggestion in [brackets].');

  step('1. The Firebase tools');
  if (!hasFirebase()) {
    say('The Firebase command line tools are not installed.');
    if (await yes('Install them now with "npm install -g firebase-tools"?')) run('npm', ['install', '-g', 'firebase-tools'], true);
    if (!hasFirebase()) { say(c.bad('Still not found.') + ' Install them yourself with: npm install -g firebase-tools\nThen run npm start again.'); process.exit(1); }
  }
  say(c.ok('✓') + ' Firebase tools found.');

  step('2. Signing in to Google');
  let accounts = fb(['login:list']) || [];
  if (!Array.isArray(accounts) || !accounts.length) { say('A browser window opens. Sign in with the account that should own the workspace.'); run('firebase', ['login'], true); accounts = fb(['login:list']) || []; }
  const email = Array.isArray(accounts) && accounts[0] ? String((accounts[0].user || accounts[0]).email || '') : '';
  say(email ? c.ok('✓') + ' Signed in as ' + email : c.dim('Could not read which account is signed in. Carrying on.'));

  step('3. About your studio and game');
  const dom = email.includes('@') && !/@(gmail|googlemail|outlook|hotmail|yahoo|icloud)\./.test(email) ? email.split('@')[1] : '';
  cfg.studio = await ask('Studio name, as it should be written', cfg.studio && cfg.studio !== 'Example Studio' ? cfg.studio : '');
  cfg.studioShort = await ask('Short form for the corner of the page', cfg.studioShort && cfg.studioShort !== 'EXAMPLE' ? cfg.studioShort : cfg.studio.split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 5) || cfg.studio);
  cfg.game = await ask('Game name or working title', cfg.game && cfg.game !== 'Our Game' ? cfg.game : '');
  for (;;) { cfg.domain = (await ask('Your sign-in domain. Everyone with an address at this domain becomes an admin', cfg.domain && cfg.domain !== 'examplestudio.com' ? cfg.domain : dom)).toLowerCase().replace(/^@/, ''); if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(cfg.domain)) break; say(c.bad('That should look like mystudio.com')); }
  if (/^(gmail|googlemail|outlook|hotmail|yahoo|icloud)\./.test(cfg.domain)) say(c.bad('Careful: ') + 'everyone in the world with an @' + cfg.domain + ' address would be an admin. Use a domain only your studio has.'), (await yes('Use it anyway?', false)) || process.exit(1);
  cfg.home = await ask('What is the place the player returns to between levels called? Home is fine if there is none', cfg.home || 'Home');
  const p = await ask('Who do you work with, for example your publisher? Leave empty if nobody yet', cfg.partner && cfg.partner !== 'Publisher' && cfg.partner !== 'Partner' ? cfg.partner : '');
  cfg.partner = p || 'Partner'; cfg.partnerLong = cfg.partnerLong && cfg.partnerLong !== 'Publisher Inc.' ? cfg.partnerLong : cfg.partner;
  if (cfg.partnerDomain === 'publisher.com') cfg.partnerDomain = ''; if (cfg.partnerGroup === 'partners@examplestudio.com') cfg.partnerGroup = '';

  writeCfg(cfg); /* saved already, so the answers survive if a later step stops */

  step('4. The Firebase project');
  let pid = (cfg.firebase || {}).projectId || '';
  if (!pid || /^your-project$/.test(pid) || !(await yes('Use the project "' + pid + '" from your settings?'))) {
    const list = fb(['projects:list']) || [];
    if (Array.isArray(list) && list.length) { say('Your projects:'); list.slice(0, 30).forEach((p, i) => say('  ' + (i + 1) + '. ' + p.projectId + c.dim(p.displayName ? '  ' + p.displayName : ''))); say('  n. Create a new one'); }
    const pick = await ask(list.length ? 'Number, or n for a new project' : 'Type an existing project id, or n to create one', list.length ? 'n' : '');
    if (/^\d+$/.test(pick) && list[Number(pick) - 1]) pid = list[Number(pick) - 1].projectId;
    else if (pick.toLowerCase() === 'n') {
      /* Project ids are unique across all of Google, so a plain name is often taken. A short number makes it free. */
      const stem = (String(cfg.game || 'game').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'game').slice(0, 14);
      for (let tries = 0; ; tries++) {
        pid = (await ask('Id for the new project: lower-case letters, digits and hyphens, 6 to 30 characters. It must be unique in the world', stem + '-workspace-' + String(Math.floor(1000 + Math.random() * 9000)))).toLowerCase();
        if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(pid)) { say(c.bad('That id will not work.') + ' Start with a letter, use only lower-case letters, digits and hyphens, 6 to 30 characters.'); continue; }
        say('Creating ' + pid + '. This takes a minute.');
        if (run('firebase', ['projects:create', pid, '--display-name', (cfg.game || 'Game') + ' workspace'], true).code === 0) break;
        say(c.bad('\nThe project could not be created.') + ' Most often the id is already taken by someone else. Try another one.');
        if (tries >= 4) { say('Or create the project by hand at https://console.firebase.google.com and run this again, then pick it from the list.'); process.exit(1); }
      }
    } else pid = pick;
  }
  if (!/^[a-z][a-z0-9-]{4,29}$/.test(pid)) { say(c.bad('"' + pid + '" does not look like a project id.')); process.exit(1); }

  step('5. Connecting the site to the project');
  let sdk = null, apps = fb(['apps:list', 'WEB', '--project', pid]);
  if (Array.isArray(apps) && !apps.length) { say('Registering the site as a web app in the project.'); fb(['apps:create', 'WEB', 'Lantern', '--project', pid]); apps = fb(['apps:list', 'WEB', '--project', pid]); }
  if (Array.isArray(apps) && apps[0]) { const r = fb(['apps:sdkconfig', 'WEB', apps[0].appId, '--project', pid]); sdk = r && (r.sdkConfig || (r.fileContents && (() => { try { return JSON.parse(String(r.fileContents).replace(/^[^{]*/, '').replace(/[^}]*$/, '')); } catch (e) { return null; } })())); }
  if (!sdk || !sdk.apiKey) {
    say('That could not be done automatically. Do it by hand:\n  1. Open ' + consoleUrl(pid, 'settings/general') + '\n  2. Under "Your apps", add a Web app (the </> button).\n  3. Copy the firebaseConfig block and paste it here, then press Enter twice.');
    let text = ''; for (;;) { const line = await ask(''); if (!line && text) break; text += line + '\n'; }
    const g = k => { const m = new RegExp(k + '["\']?\\s*:\\s*["\']([^"\']+)["\']').exec(text); return m ? m[1] : ''; };
    sdk = { apiKey: g('apiKey'), authDomain: g('authDomain'), projectId: g('projectId') || pid, storageBucket: g('storageBucket'), messagingSenderId: g('messagingSenderId'), appId: g('appId') };
    if (!sdk.apiKey || !sdk.appId) { say(c.bad('No apiKey and appId were found in what you pasted.')); process.exit(1); }
  }
  cfg.firebase = { apiKey: sdk.apiKey, authDomain: sdk.authDomain || pid + '.firebaseapp.com', projectId: sdk.projectId || pid, storageBucket: sdk.storageBucket || pid + '.firebasestorage.app', messagingSenderId: sdk.messagingSenderId || '', appId: sdk.appId };
  say(c.ok('✓') + ' Connected to ' + pid + '.');

  step('6. The database');
  const dbs = fb(['firestore:databases:list', '--project', pid]);
  if (dbs && JSON.stringify(dbs).includes('(default)')) say(c.ok('✓') + ' The database exists.');
  else {
    say('The project has no database yet. It is created when the site is deployed. Where should it be? It cannot be moved later.\n  1. Europe (eur3)\n  2. United States (nam5)\n  3. Asia, Tokyo (asia-northeast1)\n  4. Australia, Sydney (australia-southeast1)');
    cfg.dbLocation = { 1: 'eur3', 2: 'nam5', 3: 'asia-northeast1', 4: 'australia-southeast1' }[await ask('Number', '1')] || 'eur3';
    cfg.region = { eur3: 'europe-west1', nam5: 'us-central1', 'asia-northeast1': 'asia-northeast1', 'australia-southeast1': 'australia-southeast1' }[cfg.dbLocation];
    say(c.ok('✓') + ' It will be created in ' + cfg.dbLocation + '.');
  }

  step('7. Google sign-in');
  say('This one step has to be done in the browser. The page is opening now. If it does not, open:\n  ' + consoleUrl(pid, 'authentication/providers') + '\nThere: choose Get started if you see it, then Google, switch on Enable, pick a support email and Save.');
  openUrl(consoleUrl(pid, 'authentication/providers'));
  await ask('Press Enter when it is done');

  writeCfg(cfg);
  say('\n' + c.ok('✓ Saved studio.config.json.') + ' You can open it and change anything later, then run npm start again.');
}
main().catch(e => { console.error(c.bad('Setup stopped: ') + (e && e.message || e)); process.exit(1); });

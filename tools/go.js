#!/usr/bin/env node
/* One command from nothing to a live workspace: asks what it needs, checks, builds and deploys.
   Run: npm start        Add video upload later with: npm start -- --video */
const fs = require('fs'), path = require('path');
const { root, cfgPath, c, say, step, run, readCfg, ask, yes, consoleUrl, openUrl } = require('./lib');

async function main() {
  const video = process.argv.includes('--video');
  const cfg0 = readCfg();
  if (!cfg0 || !cfg0.firebase || !cfg0.firebase.apiKey || /PASTE_/.test(cfg0.firebase.apiKey)) {
    const r = run('node', [path.join('tools', 'init.js')], true); if (r.code !== 0) process.exit(1);
  }
  const cfg = readCfg(), pid = cfg.firebase.projectId;
  step('Checking'); delete require.cache[require.resolve('./check')];
  const { check, rows } = require('./check'); await check(true);
  const blocking = rows.filter(r => r[0] === 'bad' && !/The site|Starter content|Google sign-in/.test(r[1]) && !/rules have not been deployed/.test(r[2]));
  const signin = rows.find(r => r[1] === 'Google sign-in' && r[0] === 'bad'); if (signin) say(c.bad('! ') + 'Google sign-in does not look switched on yet. The site will deploy, but nobody can sign in until it is: ' + consoleUrl(pid, 'authentication/providers'));
  if (blocking.length) { say(c.bad('\nThese need fixing before the site can go live:')); blocking.forEach(r => say('  ✗ ' + r[1] + ': ' + r[2])); process.exit(1); }
  say(c.ok('✓') + ' Ready to deploy.');

  step('Building the site'); if (run('node', ['setup.js'], true).code !== 0) process.exit(1);

  const site0 = path.join(root, 'site'); /* firebase.json lives in the built site, so the deploy runs from there */
  let only = 'hosting,firestore:rules';
  if (video) {
    step('Video and picture upload');
    say('This needs the pay-as-you-go plan and Storage switched on:\n  1. Upgrade at ' + consoleUrl(pid, 'usage/details') + '\n  2. Open ' + consoleUrl(pid, 'storage') + ' and choose Get started. Pick the region ' + (cfg.region || 'europe-west1') + '.');
    await ask('Press Enter when both are done');
    say('Installing what the video converter needs. This can take a few minutes.');
    if (run('npm', ['--prefix', path.join('site', 'functions'), 'install', '--no-audit', '--no-fund'], true).code !== 0) process.exit(1);
    only += ',storage,functions'; process.env.FUNCTIONS_DISCOVERY_TIMEOUT = '120';
  }
  step('Deploying to ' + pid);
  let d = run('firebase', ['deploy', '--only', only, '--project', pid], true, site0);
  if (d.code !== 0 && video) { say('\nThe first deploy of the converter often fails while Google sets up its accounts. Waiting two minutes and trying once more.'); await new Promise(r => setTimeout(r, 120000)); d = run('firebase', ['deploy', '--only', only, '--project', pid], true, site0); }
  if (d.code !== 0 && !video) { say('\nA new project sometimes needs a minute before its services answer. Waiting a minute and trying once more.'); await new Promise(r => setTimeout(r, 60000)); d = run('firebase', ['deploy', '--only', only, '--project', pid], true, site0); }
  if (d.code !== 0) { say(c.bad('\nThe deploy did not finish.') + ' The message above says why. docs/SETUP.md has a section on the common causes.'); process.exit(1); }

  const site = (cfg.siteUrl || 'https://' + (cfg.hostingSite || pid) + '.web.app').replace(/\/+$/, '');
  step('Checking the live site'); await new Promise(r => setTimeout(r, 3000));
  { delete require.cache[require.resolve('./check')]; const again = require('./check'); await again.check(false); }
  say('\n' + c.ok(c.b('Your workspace is live: ' + site)));
  say('\nNext:\n  1. Open it and sign in with your @' + cfg.domain + ' account.\n  2. Press "Set up the workspace". That is all.\n  3. Invite others under Access, in the menu at your name.' + (video ? '' : '\n\nTo add video and picture upload later: npm start -- --video'));
  if (process.stdin.isTTY && await yes('\nOpen it in your browser now?')) openUrl(site);
}
main().catch(e => { console.error(c.bad('Stopped: ') + (e && e.message || e)); process.exit(1); });

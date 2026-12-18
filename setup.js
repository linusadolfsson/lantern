#!/usr/bin/env node
/* Builds the site from ./src and studio.config.json into ./site. Run: npm run build
   Nothing is sent anywhere. Deploying is a separate step (npm run deploy). */
const fs = require('fs'), path = require('path');
const here = __dirname, srcDir = path.join(here, 'src'), cfgPath = process.env.LANTERN_CONFIG || path.join(here, 'studio.config.json');
if (!fs.existsSync(cfgPath)) { console.error('Copy studio.config.example.json to studio.config.json and fill it in first.'); process.exit(1); }
const c = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const need = ['studio', 'game', 'domain', 'firebase'];
for (const k of need) if (!c[k]) { console.error('studio.config.json is missing "' + k + '".'); process.exit(1); }
for (const k of ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'appId']) if (!c.firebase[k] || /PASTE_/.test(c.firebase[k])) { console.error('studio.config.json: firebase.' + k + ' is not filled in.'); process.exit(1); }
if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(c.domain)) { console.error('"domain" should look like yourstudio.com'); process.exit(1); }
const key = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '') || 'x';
const js = s => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/`/g, '\\`').replace(/\$\{/g, '\\${').replace(/[\r\n]+/g, ' ').replace(/</g, '&lt;');
const short = c.studioShort || c.studio, partner = c.partner || 'Partner';
const T = {
  STUDIO: js(c.studio), STUDIO_SHORT: js(short), STUDIO_KEY: key(c.domain.split('.')[0]),
  GAME: js(c.game), GAME_KEY: key(c.game), HOME: js(c.home || 'Home'),
  DOMAIN: c.domain.toLowerCase(), DOMAIN_RE: c.domain.toLowerCase().replace(/[.]/g, '\\.'), DOMAIN_RULE: c.domain.toLowerCase().replace(/[.]/g, '[.]'),
  PARTNER: js(partner), PARTNER_LONG: js(c.partnerLong || partner), PARTNER_KEY: key(String(c.partnerDomain || partner).split('.')[0]),
  PARTNER_DOMAIN: String(c.partnerDomain || 'partner.com').toLowerCase(), PARTNER_GROUP: js(String(c.partnerGroup || '').toLowerCase()),
  PARTNER_JIRA_EXAMPLE: 'https://example.atlassian.net/browse/' + (c.jiraKey || 'GAME') + '-123',
  SITE_URL: String(c.siteUrl || '').replace(/\/+$/, ''), JIRA_BASE: c.jiraBase ? String(c.jiraBase).replace(/\/*$/, '/') : '', JIRA_KEY: String(c.jiraKey || 'GAME').toUpperCase(),
  FIREBASE_CONFIG: JSON.stringify(c.firebase), STORAGE_BUCKET: c.firebase.storageBucket, PROJECT_ID: c.firebase.projectId, HOSTING_SITE: c.hostingSite || c.firebase.projectId,
  REGION: c.region || 'europe-west1',
  SLACK_ON: c.slack === true ? 'true' : 'false',
  WORDMARK_SIZE: String(Math.max(48, Math.min(150, Math.round(760 / Math.max(4, short.length)))))
};
const out = process.env.LANTERN_OUT || path.join(here, 'site'); fs.rmSync(out, { recursive: true, force: true });
const text = /\.(js|html|rules|json)$/i, skip = new Set();
let left = [];
(function walk(dir, rel) {
  for (const n of fs.readdirSync(dir)) {
    if (!rel && skip.has(n)) continue; if (n === 'node_modules') continue;
    const p = path.join(dir, n), r = path.join(rel, n), o = path.join(out, r);
    if (fs.statSync(p).isDirectory()) { fs.mkdirSync(o, { recursive: true }); walk(p, r); continue; }
    fs.mkdirSync(path.dirname(o), { recursive: true });
    if (!text.test(n) || /vendor/.test(r)) { fs.copyFileSync(p, o); continue; }
    const s = fs.readFileSync(p, 'utf8').replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => { if (k in T) return T[k]; left.push(r + ': ' + m); return m; });
    fs.writeFileSync(o, s);
  }
})(srcDir, '');
if (left.length) { console.error('Unknown placeholders:\n' + [...new Set(left)].join('\n')); process.exit(1); }
fs.mkdirSync(path.join(out, 'public', 'starter'), { recursive: true });
for (const n of ['base.json', 'design-base.json', 'demo.json']) { const p = path.join(here, 'starter', n); if (fs.existsSync(p)) fs.copyFileSync(p, path.join(out, 'public', 'starter', n)); }
/* The deploy itself switches on the database service and creates the database when the project has none. It needs to know where. */
{ const fj = path.join(out, 'firebase.json'), j = JSON.parse(fs.readFileSync(fj, 'utf8')); j.firestore = Object.assign({ database: '(default)', location: c.dbLocation || 'eur3' }, j.firestore); fs.writeFileSync(fj, JSON.stringify(j, null, 2) + '\n'); }
fs.writeFileSync(path.join(out, '.firebaserc'), JSON.stringify({ projects: { default: T.PROJECT_ID } }, null, 1));
/* Your own favicon.png next to this file wins; otherwise the plain lantern that comes with the kit is used. */
{ const own = path.join(here, 'favicon.png'), std = path.join(here, 'assets', 'favicon.png'); if (fs.existsSync(own) || fs.existsSync(std)) fs.copyFileSync(fs.existsSync(own) ? own : std, path.join(out, 'public', 'favicon.png')); }
console.log('Built ' + path.relative(here, out) + ' for ' + c.studio + ' / ' + c.game + ' (Firebase project ' + T.PROJECT_ID + ').');

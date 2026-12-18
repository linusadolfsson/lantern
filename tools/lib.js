/* Small helpers shared by the setup tools. No dependencies. */
const { spawnSync } = require('child_process'), readline = require('readline'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), cfgPath = path.join(root, 'studio.config.json');
const c = { ok: s => '\x1b[32m' + s + '\x1b[0m', bad: s => '\x1b[31m' + s + '\x1b[0m', dim: s => '\x1b[2m' + s + '\x1b[0m', b: s => '\x1b[1m' + s + '\x1b[0m' };
const say = (...a) => console.log(...a);
const step = t => say('\n' + c.b(t));
const win = process.platform === 'win32';
/* Runs a command and returns { code, out }. With show, the command talks to the terminal itself. */
function run(cmd, args, show, cwd) {
  /* On Windows the tools are .cmd files and need the shell, which splits on spaces and treats ( ) & | < > ^ specially. */
  if (win) args = args.map(x => /[\s()&|<>^"]/.test(String(x)) ? '"' + String(x).replace(/"/g, '\\"') + '"' : x);
  /* One command line on Windows, where the shell is needed. Passing a list together with the shell makes Node print a warning. */
  const opt = { cwd: cwd || root, encoding: 'utf8', stdio: show ? 'inherit' : ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 };
  const r = win ? spawnSync([cmd].concat(args).join(' '), Object.assign({ shell: true }, opt)) : spawnSync(cmd, args, opt);
  return { code: r.status == null ? 1 : r.status, out: String(r.stdout || '') + String(r.stderr || '') , stdout: String(r.stdout || '') };
}
/* A firebase command with --json. Returns the result, or null when it fails. */
function fb(args) {
  const r = run('firebase', args.concat(['--json']));
  /* The answer is one JSON object with a "status". Anything the tool printed before it is skipped. */
  const out = r.stdout; let i = out.lastIndexOf('"status"');
  while (i >= 0) { i = out.lastIndexOf('{', i); if (i < 0) break; try { const j = JSON.parse(out.slice(i)); if (j && j.status) return j.status === 'success' ? (j.result === undefined ? true : j.result) : null; } catch (e) {} i--; }
  return null;
}
const hasFirebase = () => run('firebase', ['--version']).code === 0;
function ask(q, def) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(res => rl.question(q + (def ? c.dim(' [' + def + ']') : '') + ': ', a => { rl.close(); res(String(a).trim() || def || ''); }));
}
async function yes(q, def) { const a = (await ask(q + ' (y/n)', def === false ? 'n' : 'y')).toLowerCase(); return a[0] === 'y' || a[0] === 'j'; }
const readCfg = () => { try { return JSON.parse(fs.readFileSync(cfgPath, 'utf8')); } catch (e) { return null; } };
const writeCfg = o => fs.writeFileSync(cfgPath, JSON.stringify(o, null, 2) + '\n');
const consoleUrl = (pid, page) => 'https://console.firebase.google.com/project/' + pid + '/' + page;
/* Opens an address in the person's browser. Quietly does nothing where there is no browser. */
function openUrl(u) { try { const cmd = win ? 'cmd' : process.platform === 'darwin' ? 'open' : 'xdg-open', args = win ? ['/c', 'start', '', u] : [u]; const p = require('child_process').spawn(cmd, args, { stdio: 'ignore', detached: true }); p.on('error', () => {}); p.unref(); } catch (e) {} }
module.exports = { openUrl,  root, cfgPath, c, say, step, run, fb, hasFirebase, ask, yes, readCfg, writeCfg, consoleUrl, win };

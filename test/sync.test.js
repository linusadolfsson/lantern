/* Runs every step of the sync helper against stand-ins for Apps Script, Firestore, Drive and Slack.
   Run: npm run test:sync */
const fs = require('fs'), code = fs.readFileSync(require('path').join(__dirname, '..', 'sync', 'Code.gs'), 'utf8');
const DOCS = {}, props = { FIREBASE_PROJECT: 'p', SLACK_WEBHOOK: 'https://hooks.example/abc', STUDIO_DOMAIN: 'studio.com' }, slack = [], files = [], calls = [];
const toV = v => v == null ? { nullValue: null } : Array.isArray(v) ? { arrayValue: { values: v.map(toV) } } : typeof v === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toV(x)])) } } : typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) };
const put = (path, o) => { DOCS[path] = Object.fromEntries(Object.entries(o).map(([k, v]) => [k, toV(v)])); };
put('outbox/a', { text: 'hello', part: 'design', at: '1' }); put('outbox/b', { text: 'second', part: 'narrative', at: '2' });
put('content/level.x.title', { value: 'T' }); put('meta/structure', { order: ['x'] });
put('hubvideo/v1', { drive: 'DRIVEFILE1', state: 'uploading', title: '' }); put('hubvideo/v2', { state: 'ready', srcUrl: 'https://src/v2', size: 10, mime: 'video/mp4', name: 'clip.mp4', when: '1' });
put('ptimport/i1', { state: 'queued', folder: 'FOLDER1', ms: 'Alpha', by: 'A@Studio.com', levels: [] }); put('playtests/old', { drive: ['VID0'] });
const resp = (code, body, headers) => ({ getResponseCode: () => code, getContentText: () => typeof body === 'string' ? body : JSON.stringify(body), getHeaders: () => headers || {}, getContent: () => new Array(10).fill(1) });
const base = 'https://firestore.googleapis.com/v1/projects/p/databases/(default)/documents';
const UrlFetchApp = { fetch(url, o) { o = o || {}; const m = (o.method || 'get').toLowerCase(); calls.push(m + ' ' + url.slice(0, 90));
  if (url.startsWith('https://hooks.example')) { slack.push(JSON.parse(o.payload).text); return resp(200, 'ok'); }
  if (url.startsWith('https://firestore.googleapis.com/v1/projects/p/databases/(default)/documents')) { const [p, q] = url.slice(base.length + 1).split('?'), path = decodeURIComponent(p);
    if (m === 'get') { const docs = Object.keys(DOCS).filter(k => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')).map(k => ({ name: 'projects/p/databases/(default)/documents/' + k.split('/')[0] + '/' + encodeURIComponent(k.split('/')[1]), fields: DOCS[k] })); return resp(200, { documents: docs }); }
    if (m === 'delete') { delete DOCS[path]; return resp(200, {}); }
    if (m === 'post') { const id = 'new' + Object.keys(DOCS).length; DOCS[path + '/' + id] = JSON.parse(o.payload).fields; return resp(200, { name: id }); }
    if (m === 'patch') { if (/currentDocument.exists=true/.test(q || '') && !DOCS[path]) return resp(404, 'missing'); const mask = [...(q || '').matchAll(/updateMask.fieldPaths=([^&]+)/g)].map(x => x[1]); const f = JSON.parse(o.payload).fields; DOCS[path] = mask.length ? Object.assign({}, DOCS[path], Object.fromEntries(mask.map(k => [k, f[k]]))) : f; return resp(200, {}); } }
  if (url.startsWith('https://firestore.googleapis.com/v1/projects/p/databases/(default)/documents'.replace('/documents', '')) ) return resp(200, {});
  if (/^https:\/\/firestore\.googleapis\.com\/v1\/projects\/p/.test(url) && m === 'delete') { const path = decodeURIComponent(url.split('/documents/')[1]); delete DOCS[path]; return resp(200, {}); }
  if (/upload\/drive\/v3\/files\?uploadType=resumable/.test(url)) return resp(200, '', { Location: 'https://upload.example/session' });
  if (url === 'https://src/v2') return resp(200, '');
  if (url === 'https://upload.example/session') return resp(200, { id: 'DRIVEID9' });
  if (/upload\/storage\/v1/.test(url)) return resp(200, '', { Location: 'https://gcs.example/session' });
  if (/drive\/v3\/files\/.*alt=media/.test(url)) return resp(200, '');
  if (url === 'https://gcs.example/session') return resp(200, {});
  return resp(500, 'unexpected ' + url); } };
const mkFile = (id, name, mime, size) => ({ getId: () => id, getName: () => name, getMimeType: () => mime, getSize: () => size, getDateCreated: () => new Date('2026-12-01'), makeCopy: (n, fo) => { files.push('copy:' + n); return mkFile('COPY_' + id, n, mime, size); }, setTrashed() {}, getUrl: () => 'u' });
const iter = L => { let i = 0; return { hasNext: () => i < L.length, next: () => L[i++] }; };
const mkFolder = name => ({ getId: () => 'F_' + name, getName: () => name, getUrl: () => 'u', getFoldersByName: n => iter([]), createFolder: n => mkFolder(n), createFile: (n, c) => { files.push('file:' + n + ':' + c.length); return mkFile('B', n, 'application/json', c.length); }, getFiles: () => iter(name === 'Shared tests' ? [mkFile('VID0', 'Ben_run.mp4', 'video/mp4', 5), mkFile('VID1', 'carla_forest.mp4', 'video/mp4', 5), mkFile('DOC', 'notes.txt', 'text/plain', 1)] : []), getFolders: () => iter([]) });
const DriveApp = { getFoldersByName: n => iter([]), createFolder: n => mkFolder(n), getFileById: id => mkFile(id, 'poseable.mp4', 'video/mp4', 10), getFolderById: id => mkFolder('Shared tests') };
const PropertiesService = { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } }) };
const ScriptApp = { getOAuthToken: () => 'tok', getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ everyMinutes: () => ({ create() {} }) }) }), deleteTrigger() {} };
const st = new Function('UrlFetchApp', 'DriveApp', 'PropertiesService', 'ScriptApp', code + '\n; install(); return syncJob();')(UrlFetchApp, DriveApp, PropertiesService, ScriptApp);
const val = v => v.stringValue ?? v.integerValue ?? v.booleanValue ?? (v.arrayValue ? (v.arrayValue.values || []).map(val) : v.mapValue ? '{…}' : null);
const show = p => DOCS[p] ? Object.fromEntries(Object.entries(DOCS[p]).map(([k, v]) => [k, val(v)])) : null;
console.log('status:', JSON.stringify(st));
console.log('slack posts:', slack, '| outbox left:', Object.keys(DOCS).filter(k => k.startsWith('outbox/')).length);
console.log('drive files:', files);
console.log('v1 (add from Drive):', JSON.stringify(show('hubvideo/v1')));
console.log('v2 (original to Drive):', JSON.stringify(show('hubvideo/v2')));
console.log('import:', JSON.stringify(show('ptimport/i1')), '| playtests:', Object.keys(DOCS).filter(k => k.startsWith('playtests/')).map(k => JSON.stringify(show(k))).join(' '));
console.log('snapshot:', JSON.stringify(show('snap/content')), '| sync doc:', JSON.stringify(show('hubmeta/_sync')));

const okAll = !st.error && slack.length === 2 && show('hubvideo/v1').stagedPath && show('hubvideo/v2').fileId && show('ptimport/i1').state === 'done';
console.log(okAll ? 'SYNC TEST OK' : 'SYNC TEST FAILED'); process.exit(okAll ? 0 : 1);

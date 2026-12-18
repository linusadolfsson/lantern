/**
 * Lantern sync. An optional helper for the workspace, run by Google Apps Script every ten minutes.
 * The workspace works without it. With it you also get:
 *   - comments and questions posted to Slack            (only if a Slack webhook is set)
 *   - "Add from Drive" in the Media hub
 *   - originals moved from Firebase storage to Google Drive, which keeps the storage bill low
 *   - a whole Drive folder of playtest recordings added at once
 *   - a backup of the whole workspace to Drive every third day, and a daily snapshot that makes pages load faster
 *   - everyone in a Google group let in as editor        (only if a group is set)
 *
 * Settings live in Project Settings > Script properties. Only FIREBASE_PROJECT is required.
 *   FIREBASE_PROJECT          the Firebase project id, for example my-studio-workspace
 *   STORAGE_BUCKET            default: <FIREBASE_PROJECT>.firebasestorage.app
 *   STUDIO_DOMAIN             your sign-in domain, for example mystudio.com (used by the group sync)
 *   DRIVE_FOLDER              name of the Drive folder for originals and backups. Default: Lantern workspace
 *   SLACK_WEBHOOK             Slack incoming webhook. Leave empty to keep Slack off.
 *   SLACK_WEBHOOK_DESIGN      optional own channel for comments made in Design
 *   SLACK_WEBHOOK_MARKETING   optional own channel for comments made in Marketing and Media
 *   PARTNER_GROUP             optional Google group address whose members are let in as editors
 *   KEEP_ORIGINALS_IN_STORAGE set to yes to leave originals in Firebase storage and not move them to Drive
 *
 * Run install() once from the editor. It asks for permission and starts the ten-minute timer.
 */
const COLLS = ['meta', 'content', 'stages', 'records', 'decisions', 'docs', 'shots', 'comments', 'anchors', 'videos', 'media', 'members', 'revisions', 'dtopics', 'ddecisions', 'dsources', 'dsrc_text', 'drules', 'uploads', 'design', 'risks', 'issues', 'names', 'hubvideo', 'hubflags', 'hubRequests', 'playtests', 'ptnotes', 'ptquestions'];

function prop_(k, d) { const v = PropertiesService.getScriptProperties().getProperty(k); return v == null || v === '' ? (d === undefined ? '' : d) : String(v).trim(); }
function project_() { const p = prop_('FIREBASE_PROJECT'); if (!p) throw new Error('Set the script property FIREBASE_PROJECT first.'); return p; }
function docs_() { return 'https://firestore.googleapis.com/v1/projects/' + project_() + '/databases/(default)/documents'; }
function bucket_() { return prop_('STORAGE_BUCKET', project_() + '.firebasestorage.app'); }
function now_() { return new Date().toISOString(); }
function today_() { return new Date().toISOString().slice(0, 10); }
function parse_(s, d) { try { return JSON.parse(s); } catch (e) { return d; } }
function str_(s, max) { return String(s == null ? '' : s).slice(0, max || 200); }
function kind_(mime, name) { const m = String(mime || ''); if (/^image[/]/.test(m) || /[.](png|jpe?g|gif|webp)$/i.test(name || '')) return 'image'; if (/^video[/]/.test(m) || /[.](mp4|mov|mkv|webm|avi|m4v)$/i.test(name || '')) return 'video'; return 'other'; }

/* ---------- Firestore over REST, as the person who installed the script ---------- */
function req_(url, method, payload) {
  const o = { method: method || 'get', headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Goog-User-Project': project_() }, muteHttpExceptions: true };
  if (payload) { o.contentType = 'application/json'; o.payload = JSON.stringify(payload); }
  const r = UrlFetchApp.fetch(url, o), code = r.getResponseCode(), body = r.getContentText();
  if (code >= 300) throw new Error('HTTP ' + code + ': ' + String(body).slice(0, 220));
  return body ? JSON.parse(body) : {};
}
function val_(v) {
  if (!v) return null; if ('stringValue' in v) return v.stringValue; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue; if ('timestampValue' in v) return v.timestampValue; if ('nullValue' in v) return null;
  if ('mapValue' in v) { const o = {}; Object.keys(v.mapValue.fields || {}).forEach(k => o[k] = val_(v.mapValue.fields[k])); return o; }
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(val_); return null;
}
function valIn_(v) { return v == null ? { nullValue: null } : Array.isArray(v) ? { arrayValue: { values: v.map(valIn_) } } : typeof v === 'object' ? { mapValue: { fields: fields_(v) } } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) }; }
function fields_(o) { const f = {}; Object.keys(o).forEach(k => { f[k] = valIn_(o[k]); }); return f; }
function list_(coll) {
  const out = []; let tok = '';
  do { const r = req_(docs_() + '/' + coll + '?pageSize=300' + (tok ? '&pageToken=' + encodeURIComponent(tok) : ''));
    (r.documents || []).forEach(d => { const o = { _name: d.name, _id: decodeURIComponent(d.name.split('/').pop()) }; Object.keys(d.fields || {}).forEach(k => o[k] = val_(d.fields[k])); out.push(o); }); tok = r.nextPageToken || ''; } while (tok);
  return out;
}
function patch_(coll, id, o) { return req_(docs_() + '/' + coll + '/' + encodeURIComponent(id) + '?currentDocument.exists=true&' + Object.keys(o).map(k => 'updateMask.fieldPaths=' + k).join('&'), 'patch', { fields: fields_(o) }); }
function folder_(sub) {
  const name = prop_('DRIVE_FOLDER', 'Lantern workspace'); let it = DriveApp.getFoldersByName(name); const root = it.hasNext() ? it.next() : DriveApp.createFolder(name);
  if (!sub) return root; it = root.getFoldersByName(sub); return it.hasNext() ? it.next() : root.createFolder(sub);
}

/* ---------- The job ---------- */
function install() {
  project_(); list_('meta');
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'syncJob').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncJob').timeBased().everyMinutes(10).create();
  return 'Installed. The job runs every ten minutes. status() shows how the last run went.';
}
function status() { const s = parse_(prop_('syncStatus'), {}); console.log(JSON.stringify(s, null, 1)); return s; }

function syncJob() {
  const pr = PropertiesService.getScriptProperties(), st = parse_(pr.getProperty('syncStatus'), {}) || {}, errs = [];
  const step = (name, f) => { try { return f(); } catch (e) { errs.push(name + ': ' + String(e.message || e).slice(0, 200)); } };
  step('Slack', () => { st.posted = (st.posted || 0) + slack_(); });
  if (prop_('PARTNER_GROUP') && (!st.groupAt || Date.now() - new Date(st.groupAt).getTime() > 55 * 60000)) step('Group', () => { st.members = groupSync_(); st.groupAt = now_(); });
  const t = today_();
  if (!st.backupDay || (new Date(t) - new Date(st.backupDay)) / 86400000 >= 3) step('Backup', () => { st.backup = backup_(); st.backupDay = t; });
  if (st.snapDay !== t) step('Snapshot', () => { st.snap = snapshot_(); st.snapDay = t; });
  step('Add from Drive', () => { st.drive = driveAdd_(); });
  step('Drive to storage', () => { const t1 = Date.now(); let k = 0; while (k < 8 && Date.now() - t1 < 150000 && toStorage_()) k++; st.toStorage = k; });
  if (!/^y/i.test(prop_('KEEP_ORIGINALS_IN_STORAGE'))) step('Originals to Drive', () => { st.archived = toDrive_(); });
  step('Playtests', () => { st.playtests = playtestFolders_(); });
  st.runAt = now_(); st.error = errs.join(' · '); pr.setProperty('syncStatus', JSON.stringify(st));
  try { req_(docs_() + '/hubmeta/_sync', 'patch', { fields: fields_({ at: st.runAt, error: st.error }) }); } catch (e) { /* the page shows the last run when it can */ }
  return st;
}

/* 1. Comments and questions wait in /outbox. With no webhook set, Slack is off and the queue is simply emptied. */
function slack_() {
  const hook = prop_('SLACK_WEBHOOK'), hookD = prop_('SLACK_WEBHOOK_DESIGN') || hook, hookM = prop_('SLACK_WEBHOOK_MARKETING') || hook; let n = 0;
  list_('outbox').sort((a, b) => String(a.at || '').localeCompare(String(b.at || ''))).forEach(m => {
    const h = m.part === 'design' ? hookD : (m.part === 'marketing' || m.part === 'media') ? hookM : hook;
    if (h && m.text) { const r = UrlFetchApp.fetch(h, { method: 'post', contentType: 'application/json', payload: JSON.stringify({ text: String(m.text).slice(0, 3000) }), muteHttpExceptions: true }); if (r.getResponseCode() >= 300) throw new Error('Slack answered ' + r.getResponseCode()); n++; }
    req_('https://firestore.googleapis.com/v1/' + m._name, 'delete');
  });
  return n;
}

/* 2. Everyone in the partner group can open and edit. People who leave the group lose access. */
function groupSync_() {
  const group = prop_('PARTNER_GROUP'), own = prop_('STUDIO_DOMAIN').toLowerCase(), emails = []; let tok = '';
  do { const r = req_('https://admin.googleapis.com/admin/directory/v1/groups/' + encodeURIComponent(group) + '/members?maxResults=200' + (tok ? '&pageToken=' + encodeURIComponent(tok) : ''));
    (r.members || []).forEach(m => { if (m.email && m.type !== 'GROUP' && m.status !== 'SUSPENDED') emails.push(String(m.email).toLowerCase()); }); tok = r.nextPageToken || ''; } while (tok);
  const ext = emails.filter(e => !own || e.slice(-own.length - 1) !== '@' + own), cur = list_('members'), have = {}; cur.forEach(m => have[m._id] = m);
  ext.forEach(e => { if (!have[e]) req_(docs_() + '/members/' + encodeURIComponent(e), 'patch', { fields: fields_({ role: 'editor', name: '', source: 'group', addedBy: 'sync', addedAt: now_() }) }); });
  cur.filter(m => m.source === 'group' && ext.indexOf(m._id) < 0).forEach(m => req_('https://firestore.googleapis.com/v1/' + m._name, 'delete'));
  return ext.length;
}

/* 3. A full backup to Drive. The 20 latest are kept. */
function backup_() {
  const data = { schema: 'workspace-firestore-1', exportedAt: now_() };
  COLLS.forEach(c => { data[c] = {}; list_(c).forEach(d => { const id = d._id; delete d._name; delete d._id; data[c][id] = d; }); });
  const fo = folder_('Backups'), name = 'workspace-' + today_() + '.json', f = fo.createFile(name, JSON.stringify(data), 'application/json');
  const files = []; const fi = fo.getFiles(); while (fi.hasNext()) files.push(fi.next());
  files.sort((a, b) => b.getDateCreated() - a.getDateCreated()).slice(20).forEach(x => x.setTrashed(true));
  return { name: name, url: f.getUrl() };
}

/* 4. All texts in a few documents, once a day. The app reads these and then only what changed since, which keeps the number of reads down. */
function snapshot_() {
  const at = new Date(Date.now() - 180000).toISOString(), map = {};
  list_('content').forEach(d => { const id = d._id; delete d._name; delete d._id; map[id] = d; });
  const json = JSON.stringify(map), size = 400000, parts = Math.max(1, Math.ceil(json.length / size));
  for (let i = 0; i < parts; i++) req_(docs_() + '/snap/content-' + i, 'patch', { fields: { json: { stringValue: json.slice(i * size, (i + 1) * size) } } });
  req_(docs_() + '/snap/content', 'patch', { fields: { parts: { integerValue: String(parts) }, count: { integerValue: String(Object.keys(map).length) }, at: { timestampValue: at } } });
  return { count: Object.keys(map).length, parts: parts };
}

/* 5. "Add from Drive" in the Media hub. A copy is filed in the workspace's Drive folder; the linked file is left where it is. */
function driveAdd_() {
  const todo = list_('hubvideo').filter(v => v.drive && !v.fileId && v.state === 'uploading').slice(0, 5);
  todo.forEach(v => {
    try {
      let f; try { f = DriveApp.getFileById(String(v.drive)); } catch (e) { throw new Error('The file could not be opened. Share it with the account that runs the sync, or check the link.'); }
      const name = f.getName(), mime = String(f.getMimeType() || ''), size = Number(f.getSize()) || 0, kind = kind_(mime, name);
      if (kind !== 'video' && kind !== 'image') throw new Error('Only pictures and video can be added. This is ' + (mime || 'another kind of file') + '.');
      if (size > 2147483648) throw new Error('The file is over 2 GB.');
      const copy = f.makeCopy(name, folder_('Media')), o = { fileId: copy.getId(), name: name, size: size, mime: mime, kind: kind, archivedAt: now_() };
      if (!str_(v.title, 140)) o.title = name.replace(/[.][^.]+$/, '');
      patch_('hubvideo', v._id, o);
    } catch (e) { try { patch_('hubvideo', v._id, { state: 'failed', err: String(e.message || e).slice(0, 200) }); } catch (e2) { console.warn('driveAdd ' + e2); } }
  });
  return todo.length;
}

/* 6. A file added from Drive goes to Firebase storage once, so the converter can make the light copy that plays in the workspace.
   One file per call, in 16 MB parts, picked up again on the next run if time runs out. Returns true while there is more to do. */
function toStorage_() {
  const pr = PropertiesService.getScriptProperties(), CH = 16 * 1024 * 1024, t0 = Date.now();
  const all = list_('hubvideo');
  /* The storage copy of a Drive file has done its job once the light copy exists. */
  all.filter(v => v.drive && v.fileId && v.state === 'ready' && v.kind === 'video' && v.stagedPath && !v.stagedGone).slice(0, 5).forEach(v => {
    UrlFetchApp.fetch('https://storage.googleapis.com/storage/v1/b/' + bucket_() + '/o/' + encodeURIComponent(v.stagedPath), { method: 'delete', headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    patch_('hubvideo', v._id, { stagedGone: true, srcUrl: '' });
  });
  const v = all.filter(x => x.drive && x.fileId && x.state === 'uploading' && !x.stagedPath)[0]; if (!v) return false;
  const id = v._id, size = Number(v.size) || 0, mime = String(v.mime || 'application/octet-stream'), key = 'toStorage:' + id, path = 'hubup/sync/' + id + '/' + String(v.name || 'file').replace(/[^\w. -]+/g, '_');
  let s = parse_(pr.getProperty(key), null) || {};
  try {
    if (!size) throw new Error('The file is empty.');
    if (!s.uri) {
      const r = UrlFetchApp.fetch('https://storage.googleapis.com/upload/storage/v1/b/' + bucket_() + '/o?uploadType=resumable&name=' + encodeURIComponent(path), { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': mime, 'X-Upload-Content-Length': String(size) }, payload: JSON.stringify({ contentType: mime }) });
      const hd = r.getHeaders(), loc = hd['Location'] || hd['location'];
      if (r.getResponseCode() >= 300 || !loc) throw new Error('Storage did not open the upload: HTTP ' + r.getResponseCode());
      s = { uri: loc, off: 0, tries: s.tries || 0 }; pr.setProperty(key, JSON.stringify(s));
    }
    let done = false;
    while (!done && Date.now() - t0 < 200000) {
      const end = Math.min(s.off + CH, size) - 1;
      const g = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(v.fileId) + '?alt=media&supportsAllDrives=true', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), Range: 'bytes=' + s.off + '-' + end }, muteHttpExceptions: true }), gc = g.getResponseCode();
      if (gc !== 206 && !(gc === 200 && s.off === 0 && size <= CH)) throw new Error('Drive could not be read: HTTP ' + gc);
      const bytes = g.getContent(); if (bytes.length !== end - s.off + 1) throw new Error('Drive sent an incomplete part');
      const u = UrlFetchApp.fetch(s.uri, { method: 'put', contentType: mime, payload: bytes, followRedirects: false, muteHttpExceptions: true, headers: { 'Content-Range': 'bytes ' + s.off + '-' + end + '/' + size } }), c = u.getResponseCode();
      if (c === 200 || c === 201) done = true;
      else if (c === 308) { const uh = u.getHeaders(), rg = String(uh['Range'] || uh['range'] || '').match(/-(\d+)$/); s.off = rg ? Number(rg[1]) + 1 : end + 1; pr.setProperty(key, JSON.stringify(s)); }
      else throw new Error('Storage refused a part: HTTP ' + c);
    }
    if (!done) return true;
    pr.deleteProperty(key); patch_('hubvideo', id, { stagedPath: path });
    return true;
  } catch (e) {
    const tries = (s.tries || 0) + 1;
    if (tries >= 4) { pr.deleteProperty(key); try { patch_('hubvideo', id, { state: 'failed', err: String(e.message || e).slice(0, 200) }); } catch (e2) { console.warn('toStorage ' + e2); } }
    else pr.setProperty(key, JSON.stringify({ tries: tries }));
    throw e;
  }
}

/* 7. A video uploaded from someone's computer (pictures are small and stay where they are): once the light copy exists, the original moves to Drive and the converter removes it from storage. One clip per run. */
function toDrive_() {
  const t0 = Date.now(), CH = 16 * 1024 * 1024, pr = PropertiesService.getScriptProperties();
  const v = list_('hubvideo').filter(x => x.state === 'ready' && x.srcUrl && !x.fileId && !x.drive && !x.archErr && Number(x.size) > 0 && x.kind !== 'image' && !/^image[/]/.test(String(x.mime || ''))).sort((a, b) => String(a.when || '').localeCompare(String(b.when || '')))[0];
  if (!v) return 0;
  const id = v._id, size = Number(v.size), key = 'toDrive:' + id, mime = String(v.mime || 'video/mp4'), name = str_(v.name, 140) || 'clip.mp4';
  let s = parse_(pr.getProperty(key), null) || {};
  try {
    if (!s.uri) {
      const r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': mime, 'X-Upload-Content-Length': String(size) }, payload: JSON.stringify({ name: name, mimeType: mime, parents: [folder_('Media').getId()] }) });
      const hd = r.getHeaders(), loc = hd['Location'] || hd['location'];
      if (r.getResponseCode() >= 300 || !loc) throw new Error('Drive did not open the upload: HTTP ' + r.getResponseCode());
      s = { uri: loc, off: 0, tries: s.tries || 0 }; pr.setProperty(key, JSON.stringify(s));
    }
    let fileId = '';
    while (!fileId && Date.now() - t0 < 200000) {
      const end = Math.min(s.off + CH, size) - 1;
      const g = UrlFetchApp.fetch(v.srcUrl, { headers: { Range: 'bytes=' + s.off + '-' + end }, muteHttpExceptions: true }), gc = g.getResponseCode();
      if (gc !== 206 && !(gc === 200 && s.off === 0 && size <= CH)) throw new Error('The original could not be read: HTTP ' + gc);
      const bytes = g.getContent(); if (bytes.length !== end - s.off + 1) throw new Error('The original came back incomplete');
      const u = UrlFetchApp.fetch(s.uri, { method: 'put', contentType: mime, payload: bytes, followRedirects: false, muteHttpExceptions: true, headers: { 'Content-Range': 'bytes ' + s.off + '-' + end + '/' + size } }), c = u.getResponseCode();
      if (c === 200 || c === 201) { fileId = (parse_(u.getContentText(), {}) || {}).id || ''; if (!fileId) throw new Error('Drive gave no file id'); }
      else if (c === 308) { const uh = u.getHeaders(), rg = String(uh['Range'] || uh['range'] || '').match(/-(\d+)$/); s.off = rg ? Number(rg[1]) + 1 : end + 1; pr.setProperty(key, JSON.stringify(s)); }
      else throw new Error('Drive refused a part: HTTP ' + c);
    }
    if (!fileId) return 1;
    patch_('hubvideo', id, { fileId: fileId, archivedAt: now_() }); pr.deleteProperty(key);
    return 1;
  } catch (e) {
    const tries = (s.tries || 0) + 1;
    if (tries >= 4) { pr.deleteProperty(key); try { patch_('hubvideo', id, { archErr: String(e.message || e).slice(0, 200) }); } catch (e2) { console.warn('toDrive ' + e2); } }
    else pr.setProperty(key, JSON.stringify({ tries: tries }));
    throw e;
  }
}

/* 8. Playtests: a linked Drive folder becomes one recording per video in it. Nothing is copied. */
function playtestFolders_() {
  const todo = list_('ptimport').filter(q => q.state === 'queued' && q.folder).slice(0, 3); if (!todo.length) return 0;
  const have = {}; list_('playtests').forEach(p => (Array.isArray(p.drive) ? p.drive : []).forEach(id => { have[id] = 1; }));
  let made = 0;
  todo.forEach(q => {
    try {
      let root; try { root = DriveApp.getFolderById(String(q.folder)); } catch (e) { throw new Error('The folder could not be opened. Share it with the account that runs the sync, or check the link.'); }
      const files = [];
      const walk = (fo, depth) => { const it = fo.getFiles(); while (it.hasNext() && files.length < 150) { const f = it.next(); if (kind_(f.getMimeType(), f.getName()) === 'video') files.push(f); } if (depth < 4) { const sub = fo.getFolders(); while (sub.hasNext() && files.length < 150) walk(sub.next(), depth + 1); } };
      walk(root, 0);
      const fixed = Array.isArray(q.levels) ? q.levels.map(String) : [], by = String(q.by || '').toLowerCase();
      let n = 0, skipped = 0;
      files.forEach(f => {
        const id = f.getId(); if (have[id]) { skipped++; return; }
        const name = f.getName().replace(/[.][^.]+$/, ''), tm = /^[^A-Za-z]*([A-Za-z]{2,})/.exec(name), tester = String(q.tester || '') || (tm ? tm[1].charAt(0).toUpperCase() + tm[1].slice(1).toLowerCase() : '');
        req_(docs_() + '/playtests', 'post', { fields: fields_({ by: by, uid: String(q.uid || ''), when: f.getDateCreated().toISOString(), ms: String(q.ms || 'Playtests'), levels: fixed, level: fixed[0] || '', tester: tester, title: f.getName(), drive: [id], imported: true, answers: { done: '', fun: 0, best: '', worst: '', more: '', extra: {} }, updatedBy: by, updatedAt: now_() }) });
        have[id] = 1; n++; made++;
      });
      patch_('ptimport', q._id, { state: 'done', n: n, skipped: skipped, name: root.getName() });
    } catch (e) { try { patch_('ptimport', q._id, { state: 'failed', err: String(e.message || e).slice(0, 200) }); } catch (e2) { console.warn('playtests ' + e2); } }
  });
  return made;
}

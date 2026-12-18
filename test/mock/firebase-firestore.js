/* An in-memory stand-in for Firestore, enough for the workspace to run in a test browser. */
const DB = window.__MOCK_DB = window.__MOCK_DB || new Map(), LIS = new Set(), TS = Symbol('ts'); let seq = 0, dirty = false;
window.__MOCK_WRITES = window.__MOCK_WRITES || [];
/* The demo starts from a file of documents instead of an empty database. */
if (window.__MOCK_SEED_URL && !DB.size) { try { const j = await (await fetch(window.__MOCK_SEED_URL)).json(); for (const [k, v] of Object.entries(j)) DB.set(k, v); } catch (e) { console.error('The demo content could not be loaded: ' + e); } }
class Stamp { constructor(ms) { this.ms = ms; this.seconds = Math.floor(ms / 1000); this.nanoseconds = 0; } toDate() { return new Date(this.ms); } toMillis() { return this.ms; } toJSON() { return new Date(this.ms).toISOString(); } }
const clone = v => v instanceof Stamp ? v : v === TS ? new Stamp(Date.now()) : Array.isArray(v) ? v.map(clone) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, clone(x)])) : v;
const merge = (a, b) => { const o = Object.assign({}, a); for (const [k, v] of Object.entries(b)) o[k] = v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Stamp) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) && !(o[k] instanceof Stamp) ? merge(o[k], v) : v; return o; };
const mkDoc = (coll, id) => ({ type: 'doc', id, path: coll + '/' + id, parent: { type: 'coll', id: coll, path: coll } });
const newId = () => 'auto' + (++seq).toString(36) + Math.random().toString(36).slice(2, 8);
export function initializeFirestore() { return { type: 'db' }; }
export function getFirestore() { return { type: 'db' }; }
export function persistentLocalCache() { return {}; }
export function persistentMultipleTabManager() { return {}; }
export function collection(db, ...p) { const path = p.join('/'); return { type: 'coll', id: p[p.length - 1], path }; }
export function doc(a, ...p) { if (a && a.type === 'coll') return mkDoc(a.path, p[0] || newId()); const parts = p.join('/').split('/'); const id = parts.pop(); return mkDoc(parts.join('/'), id); }
export function query(c, ...cons) { return { type: 'query', coll: c.type === 'query' ? c.coll : c, cons: (c.cons || []).concat(cons) }; }
export const where = (f, op, v) => ({ k: 'where', f, op, v }), orderBy = (f, dir) => ({ k: 'order', f, dir: dir || 'asc' }), limit = n => ({ k: 'limit', n });
export const serverTimestamp = () => TS;
const snapOf = ref => { const d = DB.get(ref.path); return { id: ref.id, ref, exists: () => d !== undefined, data: () => d === undefined ? undefined : clone(d), get: f => (d || {})[f] }; };
const get = (o, f) => f.split('.').reduce((x, k) => x == null ? undefined : x[k], o);
const cmp = (a, b) => { a = a instanceof Stamp ? a.ms : a; b = b instanceof Stamp ? b.ms : b; return a === b ? 0 : a == null ? -1 : b == null ? 1 : a < b ? -1 : 1; };
function run(q) {
  const coll = q.type === 'query' ? q.coll : q, cons = q.cons || [], pre = coll.path + '/'; let L = [];
  for (const [path, d] of DB) if (path.startsWith(pre) && !path.slice(pre.length).includes('/')) L.push([path.slice(pre.length), d]);
  for (const c of cons) if (c.k === 'where') L = L.filter(([, d]) => { const x = get(d, c.f); return c.op === '==' ? x === c.v : c.op === '!=' ? x !== c.v : c.op === '>' ? cmp(x, c.v) > 0 : c.op === '>=' ? cmp(x, c.v) >= 0 : c.op === '<' ? cmp(x, c.v) < 0 : c.op === '<=' ? cmp(x, c.v) <= 0 : c.op === 'in' ? c.v.includes(x) : c.op === 'array-contains' ? (x || []).includes(c.v) : true; });
  const ord = cons.filter(c => c.k === 'order'); if (ord.length) L.sort((a, b) => { for (const o of ord) { const r = cmp(get(a[1], o.f), get(b[1], o.f)); if (r) return o.dir === 'desc' ? -r : r; } return 0; }); else L.sort((a, b) => a[0] < b[0] ? -1 : 1);
  const lim = cons.find(c => c.k === 'limit'); if (lim) L = L.slice(0, lim.n);
  return L.map(([id, d]) => ({ id, json: JSON.stringify(d), snap: snapOf(mkDoc(coll.path, id)) }));
}
const qSnap = (rows, changes) => ({ docs: rows.map(r => r.snap), size: rows.length, empty: !rows.length, forEach: f => rows.forEach(r => f(r.snap)), docChanges: () => changes, metadata: { fromCache: false, hasPendingWrites: false } });
function fire(l, first) {
  try {
    if (l.ref.type === 'doc') { const j = JSON.stringify(DB.get(l.ref.path)); if (!first && j === l.last) return; l.last = j; l.next(snapOf(l.ref)); return; }
    const rows = run(l.ref), prev = l.last || new Map(), now = new Map(rows.map(r => [r.id, r.json])), ch = [];
    rows.forEach(r => { if (!prev.has(r.id)) ch.push({ type: 'added', doc: r.snap }); else if (prev.get(r.id) !== r.json) ch.push({ type: 'modified', doc: r.snap }); });
    prev.forEach((j, id) => { if (!now.has(id)) ch.push({ type: 'removed', doc: Object.assign(snapOf(mkDoc((l.ref.coll || l.ref).path, id)), { data: () => JSON.parse(j) }) }); });
    l.last = now; if (first || ch.length) l.next(qSnap(rows, ch));
  } catch (e) { console.error('MOCK listener error: ' + (e && e.stack || e)); }
}
function touch() { if (dirty) return; dirty = true; setTimeout(() => { dirty = false; [...LIS].forEach(l => fire(l, false)); }, 5); }
const denied = () => { let u = 0; try { u = Number(sessionStorage.getItem('mock-deny-until') || 0); } catch (e) {} return Date.now() < u; }, deny = () => { const e = new Error('Missing or insufficient permissions.'); e.code = 'permission-denied'; return e; };
export function onSnapshot(ref, a, b, c) { const next = typeof a === 'function' ? a : b, err = typeof a === 'function' ? b : c; if (denied()) { setTimeout(() => { if (typeof err === 'function') err(deny()); }, 5); return () => {}; } const l = { ref, next }; LIS.add(l); setTimeout(() => fire(l, true), 5); return () => LIS.delete(l); }
export async function getDoc(ref) { if (denied()) throw deny(); return snapOf(ref); }
export async function getDocs(q) { return qSnap(run(q), []); }
const put = (ref, data, opt) => { window.__MOCK_WRITES.push(ref.path); const cur = DB.get(ref.path); DB.set(ref.path, opt && opt.merge && cur ? merge(cur, clone(data)) : clone(data)); touch(); };
const upd = (ref, data) => { const cur = DB.get(ref.path); if (cur === undefined) { const e = new Error('No document to update: ' + ref.path); e.code = 'not-found'; throw e; } const o = clone(cur); for (const [k, v] of Object.entries(data)) { const p = k.split('.'); let t = o; while (p.length > 1) { const s = p.shift(); t = t[s] = t[s] && typeof t[s] === 'object' ? t[s] : {}; } t[p[0]] = clone(v); } window.__MOCK_WRITES.push(ref.path); DB.set(ref.path, o); touch(); };
export async function setDoc(ref, data, opt) { put(ref, data, opt); }
export async function addDoc(c, data) { const r = mkDoc(c.path, newId()); put(r, data); return r; }
export async function updateDoc(ref, data) { upd(ref, data); }
export async function deleteDoc(ref) { window.__MOCK_WRITES.push('-' + ref.path); DB.delete(ref.path); touch(); }
export function writeBatch() { const ops = []; const b = { set(r, d, o) { ops.push(() => put(r, d, o)); return b; }, update(r, d) { ops.push(() => upd(r, d)); return b; }, delete(r) { ops.push(() => { window.__MOCK_WRITES.push('-' + r.path); DB.delete(r.path); touch(); }); return b; }, async commit() { ops.forEach(f => f()); } }; return b; }

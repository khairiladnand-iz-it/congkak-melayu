/* Realtime Database tiruan: pokok JSON dalam localStorage, dikongsi antara tab melalui BroadcastChannel. */
/* Setiap tab memegang salinan sendiri (Map laluan -> nilai). Tulisan disiarkan sebagai delta
   melalui BroadcastChannel; tab baharu meminta salinan penuh daripada tab lain. localStorage
   tidak digunakan: antara proses, ia boleh ketinggalan di belakang mesej siaran. */
const ch = new BroadcastChannel('__mockrtdb'), store = new Map(), me = Math.random().toString(36).slice(2);
const parts = p => String(p || '').split('/').filter(Boolean);
const stamp = v => { if (v && typeof v === 'object') { if (v['.sv'] === 'timestamp') return Date.now(); const o = {}; for (const k in v) o[k] = stamp(v[k]); return o } return v };
const getAt = p => {
  p = parts(p).join('/');
  if (store.has(p)) return JSON.parse(JSON.stringify(store.get(p)));
  let root = null;
  for (const [kp, v] of store) {
    if (p && !kp.startsWith(p + '/')) continue;
    const rest = parts(p ? kp.slice(p.length + 1) : kp);
    root = root || {}; let o = root;
    for (let j = 0; j < rest.length - 1; j++) o = o[rest[j]] = o[rest[j]] || {};
    o[rest[rest.length - 1]] = JSON.parse(JSON.stringify(v));
  }
  return root;
};
const L = new Set();
const notify = () => { for (const l of [...L]) l() };
const apply = (p, v) => {
  for (const k of [...store.keys()]) if (k === p || k.startsWith(p + '/')) store.delete(k);
  if (v != null) store.set(p, v);
};
ch.onmessage = e => {
  const m = e.data || {};
  if (m.k === 'w') { apply(m.p, m.v); notify() }
  else if (m.k === 'hai' && m.from !== me) ch.postMessage({ k: 'dump', to: m.from, d: [...store] });
  else if (m.k === 'dump' && m.to === me) { for (const [p, v] of m.d) if (!store.has(p)) store.set(p, v); notify() }
};
ch.postMessage({ k: 'hai', from: me });
/* peraturan database.rules.json bagi bilik (dipermudah): tulisan ditolak seperti pelayan sebenar */
const DENY = () => Object.assign(new Error('PERMISSION_DENIED: Permission denied'), { code: 'PERMISSION_DENIED' });
const boleh = (p, v) => {
  const ks = parts(p), uid = window.__mockUid, now = Date.now();
  if (!uid) return false;
  if (ks[0] === 'users') return ks[1] === uid;
  if (ks[0] !== 'rooms' || ks.length !== 4) return ks[0] === 'rooms' ? false : true;
  const old = getAt(p);
  if (ks[2] === 'p') return v != null ? (v.u === uid && (!old || old.u === uid)) : !!old && (old.u === uid || old.t < now - 3600000);
  if (ks[2] === 'm') return v != null ? (!old && v.u === uid) : !!old && (old.u === uid || old.ts < now - 600000);
  return false;
};
const write = (p, v) => {
  p = parts(p).join('/'); v = v == null ? null : stamp(v);
  if (!boleh(p, v)) throw DENY();
  apply(p, v); ch.postMessage({ k: 'w', p, v }); notify();
};
let n = 0;
const pushId = () => (Date.now().toString(36) + (n++).toString(36).padStart(4, '0') + Math.random().toString(36).slice(2, 6));
class Snap {
  constructor(key, v) { this.key = key; this._v = v }
  val() { return this._v == null ? null : JSON.parse(JSON.stringify(this._v)) }
  exists() { return this._v != null }
  forEach(f) { const v = this._v || {}; for (const k of Object.keys(v)) f(new Snap(k, v[k])) }
}
export function getDatabase() { return {} }
export function ref(db, path) { return { path: parts(path).join('/'), key: parts(path).pop() || null } }
export function serverTimestamp() { return { '.sv': 'timestamp' } }
export function orderByChild(c) { return { k: 'ob', c } }
export function startAt(v) { return { k: 'sa', v } }
export function endAt(v) { return { k: 'ea', v } }
export function query(r, ...q) { return Object.assign({}, r, { q }) }
const filt = (r, v) => {
  if (!r.q || !v || typeof v !== 'object') return v;
  const ob = (r.q.find(x => x.k === 'ob') || {}).c, sa = r.q.find(x => x.k === 'sa'), ea = r.q.find(x => x.k === 'ea');
  const o = {};
  for (const k of Object.keys(v)) { const x = ob ? (v[k] || {})[ob] : k; if (sa && !(x >= sa.v)) continue; if (ea && !(x <= ea.v)) continue; o[k] = v[k] }
  return o;
};
const special = p => p === '.info/connected' ? true : p === '.info/serverTimeOffset' ? 0 : undefined;
const read = r => { const s = special(r.path); return s !== undefined ? s : filt(r, getAt(r.path)) };
export async function get(r) { return new Snap(r.key, read(r)) }
export async function set(r, v) { write(r.path, v) }
export async function remove(r) { write(r.path, null) }
export async function update(r, o) { for (const k in o) { try { write(r.path + '/' + k, o[k]) } catch (e) {} } }
export function push(r) { const k = pushId(); return { path: r.path + '/' + k, key: k } }
export function onValue(r, f, opt) {
  let last;
  const l = () => { const v = read(r), j = JSON.stringify(v); if (j === last) return; last = j; f(new Snap(r.key, v)); if (opt && opt.onlyOnce) L.delete(l) };
  /* SDK sebenar memanggil balik serta-merta bagi data dalam cache (.info/*): tiru supaya ralat susunan kod kelihatan */
  L.add(l); if (special(r.path) !== undefined) l(); else setTimeout(l, 0);
  return () => L.delete(l);
}
export function onChildAdded(r, f) {
  const seen = new Set();
  const l = () => { const v = read(r) || {}; for (const k of Object.keys(v).sort()) if (!seen.has(k)) { seen.add(k); f(new Snap(k, v[k])) } };
  L.add(l); setTimeout(l, 0);
  return () => L.delete(l);
}
/* onDisconnect: dijalankan bila tab ditutup (pagehide), atau bila ujian memanggil __mockPutus() */
const od = new Map();
export function onDisconnect(r) {
  /* pelayan menyemak peraturan pemadaman ketika onDisconnect didaftarkan */
  return { remove: async () => { if (!boleh(r.path, null)) throw DENY(); od.set(r.path, null) }, cancel: async () => { od.delete(r.path) } };
}
window.__mockPutus = () => { for (const [p] of od) { try { write(p, null) } catch (e) {} } od.clear() };
addEventListener('pagehide', () => window.__mockPutus());

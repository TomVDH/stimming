// World snapshots: the calm world before a disaster, which Reset restores in place.
// A restore copies into the existing objects and arrays, so every view's references stay valid.
// Static parts never change after the build, so a snapshot skips them.

const SKIP = new Set(['systems', 'layout', 'skeleton', 'nav', 'options', 'calm']);

const isRng = (v) => typeof v.save === 'function' && typeof v.load === 'function';

function snap(v, seen) {
  if (v === null || typeof v !== 'object') return v;
  if (seen.has(v)) return seen.get(v);
  if (ArrayBuffer.isView(v)) return v.slice();
  if (isRng(v)) return { rngState: v.save() };
  if (Array.isArray(v)) {
    const out = [];
    seen.set(v, out);
    for (const x of v) out.push(snap(x, seen));
    return out;
  }
  const out = {};
  seen.set(v, out);
  for (const k of Object.keys(v)) if (typeof v[k] !== 'function') out[k] = snap(v[k], seen);
  return out;
}

export function snapshotWorld(w) {
  const seen = new Map(), s = {};
  for (const k of Object.keys(w)) if (!SKIP.has(k) && typeof w[k] !== 'function') s[k] = snap(w[k], seen);
  return s;
}

// Copies a snapshot value into the current one where it can, and returns what to store.
function put(cur, s, done) {
  if (s === null || typeof s !== 'object') return s;
  if (done.has(s)) return done.get(s);
  if (ArrayBuffer.isView(s)) {
    if (ArrayBuffer.isView(cur) && cur.constructor === s.constructor && cur.length === s.length) { cur.set(s); return cur; }
    return s.slice();
  }
  if (s.rngState && cur && typeof cur === 'object' && isRng(cur)) { cur.load(s.rngState); return cur; }
  if (Array.isArray(s)) {
    const arr = Array.isArray(cur) ? cur : [];
    done.set(s, arr);
    arr.length = s.length;
    for (let i = 0; i < s.length; i++) arr[i] = put(arr[i], s[i], done);
    return arr;
  }
  const obj = cur && typeof cur === 'object' && !Array.isArray(cur) && !ArrayBuffer.isView(cur) ? cur : {};
  done.set(s, obj);
  for (const k of Object.keys(s)) obj[k] = put(obj[k], s[k], done);
  // Data added since the snapshot goes; methods stay.
  for (const k of Object.keys(obj)) if (!(k in s) && typeof obj[k] !== 'function') delete obj[k];
  return obj;
}

export function restoreWorld(w, s) {
  const done = new Map();
  for (const k of Object.keys(s)) w[k] = put(w[k], s[k], done);
}

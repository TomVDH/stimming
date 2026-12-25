// World snapshots: the calm world before a disaster, which Reset restores in place.
// A restore copies into the existing objects and arrays, so every view's references stay valid.
// Static parts never change after the build, so a snapshot skips them.
import type { Rng } from './rng.ts';
import type { World } from './world.ts';

// A copy of the world's data by key, with each random stream as its saved state.
export type Snapshot = Record<string, unknown>;
type Bag = Record<string, unknown>;
type Typed = Uint8Array | Uint16Array | Uint32Array | Int32Array | Float32Array | Float64Array;
// Copies made so far, so shared references stay shared.
type Seen = Map<object, unknown>;

const SKIP = new Set(['systems', 'layout', 'skeleton', 'nav', 'options', 'calm']);

// The walk reads any object by key, whatever its type.
const bag = (v: object) => v as Bag;
// The world holds no DataView, so every view is a typed array.
const isTyped = (v: unknown): v is Typed => ArrayBuffer.isView(v);
const isRng = (v: object): v is Rng => typeof bag(v).save === 'function' && typeof bag(v).load === 'function';
const isRngState = (v: object): v is { rngState: Uint32Array } => Boolean(bag(v).rngState);

function snap(v: unknown, seen: Seen): unknown {
  if (v === null || typeof v !== 'object') return v;
  if (seen.has(v)) return seen.get(v);
  if (isTyped(v)) return v.slice();
  if (isRng(v)) return { rngState: v.save() };
  if (Array.isArray(v)) {
    const out: unknown[] = [];
    seen.set(v, out);
    for (const x of v) out.push(snap(x, seen));
    return out;
  }
  const out: Bag = {}, from = bag(v);
  seen.set(v, out);
  for (const k of Object.keys(from)) if (typeof from[k] !== 'function') out[k] = snap(from[k], seen);
  return out;
}

export function snapshotWorld(w: World): Snapshot {
  const seen: Seen = new Map(), s: Snapshot = {}, from = bag(w);
  for (const k of Object.keys(from)) if (!SKIP.has(k) && typeof from[k] !== 'function') s[k] = snap(from[k], seen);
  return s;
}

// Copies a snapshot value into the current one where it can, and returns what to store.
function put(cur: unknown, s: unknown, done: Seen): unknown {
  if (s === null || typeof s !== 'object') return s;
  if (done.has(s)) return done.get(s);
  if (isTyped(s)) {
    if (isTyped(cur) && cur.constructor === s.constructor && cur.length === s.length) { cur.set(s); return cur; }
    return s.slice();
  }
  if (isRngState(s) && cur && typeof cur === 'object' && isRng(cur)) { cur.load(s.rngState); return cur; }
  if (Array.isArray(s)) {
    const arr: unknown[] = Array.isArray(cur) ? cur : [];
    done.set(s, arr);
    arr.length = s.length;
    for (let i = 0; i < s.length; i++) arr[i] = put(arr[i], s[i], done);
    return arr;
  }
  const obj: Bag = cur && typeof cur === 'object' && !Array.isArray(cur) && !ArrayBuffer.isView(cur) ? bag(cur) : {}, from = bag(s);
  done.set(s, obj);
  for (const k of Object.keys(from)) obj[k] = put(obj[k], from[k], done);
  // Data added since the snapshot goes; methods stay.
  for (const k of Object.keys(obj)) if (!(k in s) && typeof obj[k] !== 'function') delete obj[k];
  return obj;
}

export function restoreWorld(w: World, s: Snapshot) {
  const done: Seen = new Map(), into = bag(w);
  for (const k of Object.keys(s)) into[k] = put(into[k], s[k], done);
}

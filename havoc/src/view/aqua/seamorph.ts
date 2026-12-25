// Sea state morphs, as pure functions over a plain state.
// A blend maps state names to weights that sum to 1.
// A morph runs from the blend `from` to the state `to` over MORPH_S seconds.
// A change mid-morph starts from the blend on screen, so nothing jumps.

// Weights by state name; they sum to 1.
export type Blend = Record<string, number>;
export interface Morph {
  from: Blend;
  to: string | null;
  // The start, in ms.
  at: number;
  // The newest pick's ticket.
  pick: number;
  // The length in seconds; a missing one is MORPH_S.
  s?: number;
}

// A sea state change morphs over this many seconds of real time.
export const MORPH_S = 8;
// A spectrum slider change morphs over this many seconds.
export const TWEAK_S = 2;
// A morph's length in seconds; s overrides MORPH_S.
const lengthOf = (M: Morph) => M.s ?? MORPH_S;

// A settled sea of one state.
export const morphOf = (name: string): Morph => ({ from: { [name]: 1 }, to: null, at: 0, pick: 0 });

// The target's weight at time now, in ms; smoothstep eases both ends.
export function morphWeight(M: Morph, now: number): number {
  if (!M.to) return 0;
  const k = Math.min(1, Math.max(0, (now - M.at) / (lengthOf(M) * 1000)));
  return k * k * (3 - 2 * k);
}

// The blend on screen at time now.
// Weights under 1e-4 drop out; the rest sum to 1.
export function blendAt(M: Morph, now: number): Blend {
  const w = morphWeight(M, now), out: Blend = {};
  for (const [n, v] of Object.entries(M.from)) out[n] = v * (1 - w);
  if (M.to) out[M.to] = (out[M.to] ?? 0) + w;
  let sum = 0;
  for (const n of Object.keys(out)) if (out[n] < 1e-4) delete out[n]; else sum += out[n];
  for (const n of Object.keys(out)) out[n] /= sum;
  return out;
}

// The state that leads the blend on screen.
export function leading(M: Morph, now: number): string {
  const b = blendAt(M, now);
  return Object.keys(b).reduce((a, n) => (b[n] > b[a] ? n : a));
}

// Starts a new pick; a load that finishes under an older ticket is stale.
export function nextPick(M: Morph): Morph { return { ...M, pick: M.pick + 1 }; }
export const isStale = (M: Morph, ticket: number) => ticket !== M.pick;

// Morphs to name from the blend on screen at now.
// A sea already all name settles there at once.
export function retarget(M: Morph, name: string, now: number): Morph {
  const from = blendAt(M, now);
  if ((from[name] ?? 0) > 0.999) return { ...M, from: { [name]: 1 }, to: null, at: now, s: MORPH_S };
  return { ...M, from, to: name, at: now, s: MORPH_S };
}

// A finished morph settles on its target.
export function settle(M: Morph, now: number): Morph {
  if (!M.to || now - M.at < lengthOf(M) * 1000) return M;
  return { ...M, from: { [M.to]: 1 }, to: null, at: now, s: MORPH_S };
}

// Morphs from the blend on screen to name over s seconds.
// It runs even when name already leads.
// A spectrum change uses it: the same sea state, new waves.
export function remorph(M: Morph, name: string, now: number, s = TWEAK_S): Morph {
  return { ...M, from: blendAt(M, now), to: name, at: now, s };
}

// The numeric fields of T, arrays included.
type NumbersOf<T> = { [K in keyof T as T[K] extends number | number[] ? K : never]: T[K] };
// The weighted mean of each numeric field of the named shapes.
// Arrays mix element by element.
export function blendShape<T extends object>(shapes: Record<string, T>, blend: Blend): NumbersOf<T> {
  const out: Record<string, number | number[]> = {};
  for (const [n, w] of Object.entries(blend)) {
    for (const [k, v] of Object.entries(shapes[n])) {
      const sum = out[k];
      if (Array.isArray(v)) out[k] = v.map((x: number, i) => (Array.isArray(sum) ? sum[i] : 0) + x * w);
      else if (typeof v === 'number') out[k] = (typeof sum === 'number' ? sum : 0) + v * w;
    }
  }
  // The loop keeps every numeric field and drops the rest.
  return out as NumbersOf<T>;
}

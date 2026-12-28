// The Toy's Aqua rows: bench schema rows bound to sea uniforms.
// Pure data and functions; no three, so node tests read it.
import { SECTIONS, kindOf } from './panel-schema.js';

// The Toy's water modes, in Settings order.
export const WATER_MODES = ['classic', 'lite', 'new'];
export const MODE_LABELS = { classic: 'Classic', lite: 'New Lite', new: 'New' };

// The mode at boot: URL, then saved choice, then page default.
export function resolveWaterMode({ query = null, saved = null, page = null } = {}) {
  for (const m of [query, saved, page]) if (WATER_MODES.includes(m)) return m;
  return 'classic';
}

// New Lite needs the bake files; without them it runs as New.
// Returns the mode to build and the note for the Settings row.
export function liteFallback(mode, bakesFound) {
  if (mode !== 'lite' || bakesFound) return { mode, note: '' };
  return { mode: 'new', note: 'No bake files here, so New Lite runs as New.' };
}

// Toy sea state names to bake file names.
export const BAKE_OF = { calm: 'calm', regular: 'groups', choppy: 'choppy', stormy: 'rough', soup: 'soup' };

// Each bound schema id and its target.
// u names a sea uniform; fx names a waterFx uniform.
// shape names a wave shape field that the sea state also sets.
// A shape row at its Regular value changes no sea state.
// add shifts the field; the other shape rows scale it.
// micro splits into uMicro and uSmooth, as on the bench.
export const BIND = {
  amp0: { shape: 'amp', i: 0 }, amp1: { shape: 'amp', i: 1 }, amp2: { shape: 'amp', i: 2 },
  elev: { shape: 'elev' }, sharp: { shape: 'sharp', add: true }, waveShade: { u: 'uWaveShade' },
  lambda: { shape: 'lambda' }, soft: { shape: 'soft' }, sets: { shape: 'sets' }, micro: { micro: true }, relief: { shape: 'relief' },
  foam: { shape: 'foam' }, crestFoam: { u: 'uCrestFoam' }, breakup: { u: 'uBreakup' }, capH: { u: 'uCapH' }, hollow: { u: 'uHollow' },
  clarity: { u: 'uClarity' }, tint: { u: 'uTint' }, fogK: { fx: 'fogK' }, glassGlow: { u: 'uGlassGlow' }, disp: { u: 'uDisp' },
  skyRefl: { u: 'uSkyRefl' }, glint: { u: 'uGlint' }, glow: { u: 'uGlow' }, sss: { u: 'uSSS' },
  volfade: { u: 'uVolFade' },
  cMaster: { fx: 'cMaster' }, cdepth: { u: 'uCDepth' }, caustics: { u: 'uCaustics' }, cscale: { u: 'uCScale' }, csharp: { u: 'uCSharp' }, cspeed: { u: 'uCSpeed' },
  cpatch: { u: 'uCPatch' }, shaftTop: { u: 'uShaftTop' }, pscale: { u: 'uPScale' }, pcover: { u: 'uPCover' }, psoft: { u: 'uPSoft' },
};

// The live spectrum rows, New only.
// The schema has all of them but depth.
export const SPECTRUM = { gpuWind: 'wind', gpuFetch: 'fetch', gpuSpread: 'spread', gpuGamma: 'gamma', gpuDamp: 'damp', gpuDepth: 'depth' };
// Depth is a Toy row: the bench spectrum has none.
const DEPTH_ROW = { id: 'gpuDepth', label: 'Depth m', hint: 'Water depth for the wave spectrum: shallow water damps the long waves. 0 is deep water.', min: 0, max: 200, step: 1 };

// Schema section or subsection titles to Toy panel sections.
const PLACE = {
  'Waves': ['aquaWaves', 'Waves'],
  'Foam and spray': ['aquaFoam', 'Foam'],
  'Volume and fog (surface and glass)': ['aquaVolume', 'Volume and fog'],
  'Surface (from above)': ['aquaSurface', 'Surface'],
  'Glass walls only': ['aquaGlass', 'Glass walls'],
  'Caustics': ['aquaCaustics', 'Caustics'],
  'Seabed web': ['aquaCaustics', 'Caustics'],
  'Light shafts': ['aquaCaustics', 'Caustics'],
  'Live GPU sea': ['aquaSpectrum', 'Live spectrum'],
};

// Toy labels where the bench's run past one line beside a slider.
const SHORT = {
  amp0: 'Long waves', amp1: 'Mid waves', amp2: 'Short waves', sharp: 'Sharp crests', waveShade: 'Self-shadow', capH: 'Cap height',
  glassGlow: 'Volume glow', cMaster: 'All caustics', shaftTop: 'Shafts above', gpuGamma: 'Peak sharpness',
};

// The Toy's Aqua values from before these rows existed.
// Shape rows hold the Regular sea state's shape.
export const AQUA_DEFAULTS = {
  amp0: 1.3, amp1: 0.7, amp2: 1, elev: 1.6, sharp: 0.4, waveShade: 0.5, lambda: 1.3, soft: 6, sets: 0.5, micro: 1, relief: 0.73,
  foam: 1.6, crestFoam: 0.6, breakup: 1, capH: 0, hollow: 1,
  clarity: 1.78, tint: 1, fogK: 1, glassGlow: 1, disp: 0.6,
  skyRefl: 1, glint: 2.5, glow: 2, sss: 1,
  volfade: 0,
  cMaster: 1, cdepth: 1, caustics: 1, cscale: 1, csharp: 1, cspeed: 1, cpatch: 0.5, shaftTop: 0.25, pscale: 1, pcover: 0.45, psoft: 0.45,
  gpuWind: 0, gpuFetch: 120, gpuSpread: 1, gpuGamma: 1, gpuDamp: 0, gpuDepth: 0,
};

// The schema rows the Toy shows, in panel order.
// Rows that need the bench slice, boat, sub or sky stay out.
export function aquaRows(sections = SECTIONS) {
  const out = [];
  const walk = (title, items) => {
    const place = PLACE[title];
    if (!place) return;
    for (const it of items) {
      if (kindOf(it) !== 'range' || it.only === 'slice') continue;
      const spectrum = it.id in SPECTRUM;
      if (!(it.id in BIND) && !spectrum) continue;
      out.push({ ...pick(it), section: place[0], sectionName: place[1], spectrum });
    }
    if (title === 'Live GPU sea') out.push({ ...DEPTH_ROW, section: place[0], sectionName: place[1], spectrum: true });
  };
  for (const s of sections) {
    walk(s.title, s.items ?? []);
    for (const sub of s.subs ?? []) walk(PLACE[sub.title] ? sub.title : s.title, sub.items ?? []);
  }
  return out;
}
const pick = ({ id, label, hint, min, max, step }) => ({ id, label: SHORT[id] ?? label, hint, min, max, step });

// A sea state's shape with the shape rows applied.
// ref is the Regular shape.
// A row at its ref value changes nothing.
export function tuneShape(shape, look, ref) {
  const out = { ...shape, amp: [...shape.amp] };
  for (const [id, b] of Object.entries(BIND)) {
    if (!b.shape || !(id in look)) continue;
    const r = b.i === undefined ? ref[b.shape] : ref[b.shape][b.i];
    const v = look[id];
    if (b.i !== undefined) out.amp[b.i] = r ? out.amp[b.i] * (v / r) : v;
    else if (b.add) out[b.shape] += v - r;
    else out[b.shape] = r ? out[b.shape] * (v / r) : v;
  }
  return out;
}

// Writes the non-shape rows into U and waterFx.
export function applyLook(U, waterFx, look) {
  for (const [id, b] of Object.entries(BIND)) {
    if (!(id in look) || b.shape) continue;
    const v = look[id];
    if (b.u) U[b.u].value = v;
    else if (b.fx) waterFx[b.fx].value = v;
    else if (b.micro) { U.uMicro.value = Math.max(0, v); U.uSmooth.value = Math.max(0, -v); }
  }
}

// The live spectrum tweak from the rows.
export function spectrumTweak(look) {
  const out = {};
  for (const [id, k] of Object.entries(SPECTRUM)) if (id in look) out[k] = look[id];
  return out;
}

// The bench Copy JSON names these Aqua rows under water.*.
export const BENCH_WATER = {
  clarity: 'clarity', tint: 'tint', swell: 'amp0', swellScatter: 'sets', ripples: 'micro', foam: 'foam', foamBreakup: 'breakup',
  glow: 'glow', glint: 'glint', glassGlow: 'glassGlow', caustics: 'caustics', causticPatch: 'cpatch', causticDepth: 'cdepth', volumeFade: 'volfade',
};

// Aqua row ids to their bench water.* names.
const BENCH_NAME = Object.fromEntries(Object.entries(BENCH_WATER).map(([k, id]) => [id, k]));

// Flat Toy keys to bench keys.
// Overlapping Aqua rows go under water.*.
// Only an Aqua mode's Copy uses it; Classic rows are absent there.
export function toBench(flat) {
  const out = {};
  for (const [k, v] of Object.entries(flat)) {
    const name = k.startsWith('aqua.') ? BENCH_NAME[k.slice(5)] : null;
    out[name ? `water.${name}` : k] = v;
  }
  return out;
}

// Flat bench keys to Toy keys.
// Aqua-mode Toy copies use the same names.
// Their water.* rows name Aqua rows.
// A bench aqua.weather is the sea state.
export function fromBench(flat) {
  const out = {};
  for (const [k, v] of Object.entries(flat)) {
    const [head, rest] = [k.slice(0, k.indexOf('.')), k.slice(k.indexOf('.') + 1)];
    if (head === 'water' && rest in BENCH_WATER) out[`aqua.${BENCH_WATER[rest]}`] = v;
    else if (k === 'aqua.weather') out['water.seaState'] = v;
    else out[k] = v;
  }
  return out;
}
// A bench file has an aqua block and no water.mode.
export const isBenchJSON = (j) => !!j && typeof j.aqua === 'object' && !(j.water && 'mode' in j.water);
// True when water.* rows in a file name Aqua rows.
export const aquaWater = (j) => isBenchJSON(j) || j?.water?.mode === 'lite' || j?.water?.mode === 'new';

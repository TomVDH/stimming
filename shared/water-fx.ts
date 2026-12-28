// Water's fronts: the lake of water.js, and the sea of waterscape.ts. No renderer.
// It imports nothing: a toy with no three.js reads it too.
// WATERS_FX is both, for the card. seaChop is the sea's chop: the lake has a chop of its own.
import type { FxSpec } from './fx-spec.js';

const D = { swell: 0.012, chop: 0.16, sets: 0.5, rain: 0, ringSize: 0.6 };
/** The lake: wtWaves() and wtRings(). */
export const WATER_FX = {
  id: 'water', group: 'Water', defaults: D,
  role: 'effect',
  backends: { webgpu: 'water-tsl.js', webgl2: 'water.js' },
  takes: { seaTime: 'wtWaves(p, t, ...)', lakeSwell: 'swell', lakeChop: 'chop', lakeSets: 'sets', rings: 'rain' },
  partners: ['weather'],
  neutral: { swell: 0, chop: 0 },
  units: { ringSize: [1, '×', 2] },
  rows: [
    ['swell', 'Swell slope', 0, 0.04, 0.001, D.swell, 'The long waves\u2019 slope.'],
    ['chop', 'Chop slope', 0, 0.4, 0.01, D.chop, 'The fine waves\u2019 slope.'],
    ['sets', 'Wave grouping', 0, 1, 0.01, D.sets, '0 is even waves; 1 is groups with calm between.'],
    ['rain', 'Rain ripples', 0, 1, 0.01, D.rain, 'How hard the rain falls on the water.'],
    ['ringSize', 'Ripple size', 0.1, 3, 0.01, D.ringSize, '1 makes rings up to 1.4 m wide.'],
  ],
  sections: [['Waves', ['swell', 'chop', 'sets']], ['Rain', ['rain', 'ringSize']]],
  parts: { rain: ['ringSize'] },
} as const satisfies FxSpec;

const S = { engine: 0, rogue: 1, weather: 0.85, waves: 1, seaChop: 1, lean: 0, lulls: 1, foam: 0.8, foamCrest: 1, foamLull: 1, foamLod: 1, clear: 0, deep: 1, palette: 0, mesh: 0, curve: 0, sim: 0, simSize: 1, simCells: 1, simLife: 4, spray: 1, fp_rollerCaps: 0, fp_foldWash: 1, fp_oldFoam: 1, fp_fieldFoam: 1, fp_spume: 0, fp_headCaps: 1, fp_headFroth: 1, fp_headOld: 0, fp_laceHoles: 0, fp_veil: 1, domain: 3, grid: 3, jacobi: 16, eps: 2, life: 10, drift: 1 };
const ON = ['Off', 'On'];
const WIND = { windWaves: 0, windGain: 1, windTurn: 0, gusts: 1 };
const WIND_KEYS = ['windGain', 'windTurn', 'gusts'];
// The foam's own settings, under the amount that scales them.
const CREST = ['fp_headCaps', 'fp_headFroth', 'fp_headOld', 'fp_rollerCaps'], LULL = ['fp_foldWash', 'fp_oldFoam', 'fp_fieldFoam', 'fp_spume'];
// The foam simulation's settings, by the part that reads them.
const FIELD = ['simSize', 'simCells', 'simLife'], FLUID = ['domain', 'grid', 'jacobi', 'eps', 'life'];
/** The open sea: waterscape.ts, its foam models and its spray. */
export const SEA_FX = {
  id: 'sea', group: 'Sea', defaults: { ...S, ...WIND },
  role: 'bundle',
  takes: { storm: 'set({ weather })', seaState: 'set({ weather })' },
  partners: ['weather', 'daytime', 'clouddeck'],
  units: { windGain: [1, '×', 2], windTurn: [1, '°', 0], gusts: [100, ' %', 0], waves: [1, '×', 2], seaChop: [1, '×', 2], foamLod: [1, '×', 2], drift: [1, '×', 2], deep: [1, '×', 2], clear: [100, ' %', 0], simLife: [1, ' s', 1], life: [1, ' s', 0] },
  rows: [
    ['engine', 'Sea model', 0, 1, 1, S.engine, 'Which sea draws.'],
    ['windWaves', 'Wind waves', 0, 1, 1, WIND.windWaves, 'Choose how waves shorter than 7 m form.'],
    ['windGain', 'Local wind', 0, 2, 0.05, WIND.windGain, 'Scales the wind over the short waves. The swell keeps its height.'],
    ['windTurn', 'Wind angle', -180, 180, 5, WIND.windTurn, 'Turns the short waves relative to the rollers.'],
    ['gusts', 'Gusts', 0, 1, 0.05, WIND.gusts, 'How strongly passing gusts ruffle the water and raise whitecaps.'],
    ['rogue', 'Rogue waves', 0, 1, 1, S.rogue, 'A train of rogue fronts, each over 100 m tall, every 5 to 8 km.'],
    ['weather', 'Weather', 0, 1, 0.01, S.weather, 'Dry to storm. It sets the wind, the swell, the breaking and the cloud.'],
    ['waves', 'Roller height', 0.2, 2, 0.05, S.waves, 'Scales the big rollers, as a multiple of the weather\u2019s own height.'],
    ['seaChop', 'Choppiness', 0.2, 2, 0.05, S.seaChop, 'Scales the sideways push of the short waves. More push lays more foam.'],
    ['lean', 'Crest lean', 0, 1, 1, S.lean, 'Crests lean ahead by their height, more on a steep sea.'],
    ['lulls', 'Roller lulls', 0, 1, 1, S.lulls, 'The big rollers dip and rise along their crests.'],
    ['foam', 'Foam', 0, 2, 0.05, S.foam, 'How much white water the breaking and the folds lay.'],
    ['foamCrest', 'Crest foam', 0, 2, 0.05, S.foamCrest, 'Foam where water breaks: the big rollers\u2019 caps, the small whitecaps and the crest heads.'],
    ['fp_headCaps', 'Head caps', 0, 2, 0.05, S.fp_headCaps, 'The crisp white tops where the small waves crowd.'],
    ['fp_headFroth', 'Head froth', 0, 2, 0.05, S.fp_headFroth, 'The lacy froth on the crest tops.'],
    ['fp_headOld', 'Head old foam', 0, 2, 0.05, S.fp_headOld, 'Old foam that drains into a net round the heads.'],
    ['fp_rollerCaps', 'Roller caps', 0, 2, 0.05, S.fp_rollerCaps, 'The big rollers\u2019 breaking caps, where the sea\u2019s own peaks ride their crests.'],
    ['foamLull', 'Lull foam', 0, 2, 0.05, S.foamLull, 'Foam that stays behind the crests: trails, old foam and spume. 0 clears the water between crests.'],
    ['fp_foldWash', 'Fold wash', 0, 2, 0.05, S.fp_foldWash, 'The soft, milky wash where the small waves fold.'],
    ['fp_oldFoam', 'Old foam', 0, 2, 0.05, S.fp_oldFoam, 'The soft foam the folds leave behind, from the foam memory (2.6 m pixels).'],
    ['fp_fieldFoam', 'Field foam', 0, 2, 0.05, S.fp_fieldFoam, 'The foam the simulation lays where crests break. It needs Foam simulation on Field or Fluid.'],
    ['fp_spume', 'Spume', 0, 2, 0.05, S.fp_spume, 'Long streaks the wind tears off. It needs Weather above 0.75.'],
    ['fp_laceHoles', 'Lace holes', 0, 1, 0.05, S.fp_laceHoles, 'Dark water holes that break the near foam into a net. Not a source: it takes foam away.'],
    ['fp_veil', 'Milky veil', 0, 2, 0.05, S.fp_veil, 'The pale tint under the surface round any foam. Not foam itself.'],
    ['foamLod', 'Foam detail', 0.25, 3, 0.05, S.foamLod, 'How far the foam keeps its detail. 2 reaches twice as far; 0.5 is half as far and cheaper.'],
    ['spray', 'Spindrift', 0, 1, 1, S.spray, 'Breaking crests near the eye throw spray, and a gale tears spindrift off them.'],
    ['sim', 'Foam model', 0, 2, 1, S.sim, 'How the roller foam is made.'],
    ['drift', 'Surface drift', 0, 3, 0.05, S.drift, 'How fast the surface carries the foam down the wind, as a multiple of the weather\u2019s own.'],
    ['simSize', 'Field size', 0, 3, 1, S.simSize, 'The side of the finest square round the eye. Two wider squares, four times each, reach further out.'],
    ['simCells', 'Field grid', 0, 3, 1, S.simCells, 'Cells along one side of every square. More cells make finer foam and cost more.'],
    ['simLife', 'Field foam life', 1, 20, 0.5, S.simLife, 'How long the foam takes to fade: the length of a trail.'],
    ['domain', 'Fluid domain', 0, 4, 1, S.domain, 'The square of sea the fluid covers, round the rig. Smaller is finer water.'],
    ['grid', 'Fluid grid', 0, 4, 1, S.grid, 'Cells along one side of the fluid. Each doubling costs four times as much.'],
    ['jacobi', 'Pressure steps', 4, 40, 2, S.jacobi, 'Pressure solver steps each frame. More keeps the flow clean round the legs, and costs more.'],
    ['eps', 'Vorticity', 0, 6, 0.1, S.eps, 'Vorticity confinement: how hard the eddies are kept spinning. 0 is smooth flow, high is churned.'],
    ['life', 'Fluid foam life', 2, 40, 1, S.life, 'How long the foam takes to fade.'],
    ['palette', 'Palette', 0, 6, 1, S.palette, 'The sea\u2019s colours: deep water and the light through the waves.'],
    ['deep', 'Water brightness', 0.3, 3, 0.05, S.deep, 'How bright the water is under the surface: low is ink, high is a lagoon.'],
    ['clear', 'Clear sky', 0, 1, 0.01, S.clear, 'Clears the cloud: 1 is a blue sky, 0 is the weather\u2019s own cover.'],
    ['mesh', 'Sea mesh', 0, 1, 1, S.mesh, 'The shape of the sea\u2019s mesh.'],
    ['curve', 'Earth curvature', 0, 1, 1, S.curve, 'Drops the far water by the earth\u2019s curve, so the horizon sits below the eye.'],
  ],
  sections: [
    ['Sea state', ['windWaves', 'engine', 'rogue', 'weather', ...WIND_KEYS, 'waves', 'seaChop', 'lean', 'lulls']],
    ['Foam', ['foam', 'foamCrest', ...CREST, 'foamLull', ...LULL, 'fp_laceHoles', 'fp_veil', 'foamLod', 'spray']],
    ['Foam simulation', ['sim', 'drift', ...FIELD, ...FLUID]],
    ['Colour', ['palette', 'deep', 'clear']],
    ['Geometry', ['mesh', 'curve']],
  ],
  parts: { foamCrest: CREST, foamLull: LULL },
  names: {
    windWaves: ['v34', 'v35b'],
    engine: ['Ours', 'Storm Passage'], mesh: ['Disc', 'Square'], rogue: ON, lean: ON, lulls: ON, curve: ON, spray: ON,
    palette: ['Lab', 'Channel', 'North Sea', 'Atlantic', 'Mediterranean', 'Arctic', 'Tropical'], sim: ['Analytic', 'Field', 'Fluid'],
  },
  nameTips: {
    windWaves: ['Original chop and noise ripples.', 'Directional chop and ripples with moving gusts, after Swash.'],
    engine: ['The sea built here: rollers, a wave spectrum and foam.', 'A ported storm sea: three wave bands, rogue waves, its own sky and spray.'],
    rogue: ['No rogue waves.', 'A train of rogue fronts crosses the sea.'],
    lean: ['Crests stand upright.', 'Crests lean ahead.'],
    lulls: ['Every roller stands full height along its crest.', 'Rollers dip and rise along their crests.'],
    spray: ['No spray.', 'Spray and spindrift.'],
    sim: ['A fixed pattern on the rollers.', 'Foam lies where a crest breaks; it stays, drifts and fades.', 'Field, with a flow round the rig: the foam swirls and streams downwind.'],
    mesh: ['Rings round the centre.', 'Nested squares that follow the eye, each twice as coarse.'],
    curve: ['A flat sea.', 'The far water drops by the earth\u2019s curve.'],
  },
} satisfies FxSpec;

/** True when the lake does not read the setting now. */
export const lakeIdle = (k: string, v: Record<string, number>): boolean => k === 'ringSize' && !(v.rain > 0);
/** The settings each foam model reads: 0 is Analytic, 1 Field, 2 Fluid. */
export const seaSim = (sim: number): readonly string[] => (sim >= 2 ? ['drift', ...FIELD, ...FLUID] : sim >= 1 ? ['drift', ...FIELD] : []);
/** The weather above which the wind tears spume off the crests, as codeRed() in weather.js. */
export const SPUME_FROM = 0.75;
/** True when the sea does not read the setting now. */
export function seaIdle(k: string, v: Record<string, number>): boolean {
  // Storm Passage has a recipe of its own.
  if (v.engine) return !['engine', 'rogue', 'spray'].includes(k);
  if (WIND_KEYS.includes(k)) return !v.windWaves;
  if (k === 'rogue') return true;
  if (k === 'foamCrest') return !(v.foam > 0);
  if (CREST.includes(k)) return !(v.foam > 0 && v.foamCrest > 0);
  // Spume does not scale by Foam, so Lull foam stays in view.
  if (k === 'fp_spume') return !(v.foamLull > 0 && v.weather > SPUME_FROM);
  if (k === 'fp_fieldFoam') return !(v.foamLull > 0 && v.sim >= 1);
  if (LULL.includes(k)) return !(v.foam > 0 && v.foamLull > 0);
  if (k === 'drift' || FIELD.includes(k) || FLUID.includes(k)) return !seaSim(v.sim).includes(k);
  return false;
}

export const WATERS_FX = {
  id: 'waters', role: 'bundle', of: ['sea', 'water'], group: 'Water', defaults: { ...D, ...SEA_FX.defaults },
  neutral: WATER_FX.neutral,
  // The lake's two files. The sea has one.
  backends: WATER_FX.backends,
  units: { ...WATER_FX.units, ...SEA_FX.units },
  rows: [...WATER_FX.rows, ...SEA_FX.rows],
  sections: [...WATER_FX.sections, ...SEA_FX.sections],
  parts: { ...WATER_FX.parts, ...SEA_FX.parts },
  names: SEA_FX.names, nameTips: SEA_FX.nameTips,
} satisfies FxSpec;

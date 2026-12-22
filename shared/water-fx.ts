// Water's fronts: the lake of water.js, and the sea of waterscape.ts. No renderer.
// It imports nothing: a toy with no three.js reads it too.
// WATERS_FX is both, for the card. seaChop is the sea's chop: the lake has a chop of its own.
import type { FxSpec } from './fx-spec.js';

const D = { swell: 0.012, chop: 0.16, sets: 0.5, rain: 0, ringSize: 0.6 };
/** The lake: wtWaves() and wtRings(). */
export const WATER_FX = {
  id: 'water', group: 'Water', defaults: D,
  neutral: { swell: 0, chop: 0 },
  rows: [
    ['swell', 'Swell slope', 0, 0.04, 0.001, D.swell, 'The long waves\u2019 slope.'],
    ['chop', 'Chop slope', 0, 0.4, 0.01, D.chop, 'The fine waves\u2019 slope.'],
    ['sets', 'Wave grouping', 0, 1, 0.01, D.sets, '0 is even waves; 1 is groups with calm between.'],
    ['rain', 'Rain ripples', 0, 1, 0.01, D.rain, 'How hard the rain falls on the water.'],
    ['ringSize', 'Ripple size', 0.1, 3, 0.01, D.ringSize, '1 makes rings up to 1.4 m wide.'],
  ],
  sections: [['Waves', ['swell', 'chop', 'sets']], ['Rain', ['rain', 'ringSize']]],
} as const satisfies FxSpec;

const S = { engine: 0, rogue: 1, weather: 0.85, waves: 1, seaChop: 1, lean: 0, lulls: 1, foam: 0.8, foamCrest: 1, foamLull: 1, foamLod: 1, clear: 0, deep: 1, palette: 0, mesh: 0, curve: 0, sim: 0, simSize: 1, simCells: 1, simLife: 4, spray: 1, fp_rollerCaps: 0, fp_foldWash: 1, fp_oldFoam: 1, fp_fieldFoam: 1, fp_spume: 0, fp_headCaps: 1, fp_headFroth: 1, fp_headOld: 0, fp_laceHoles: 0, fp_veil: 1, domain: 3, grid: 3, jacobi: 16, eps: 2, life: 10, drift: 1 };
const ON = ['Off', 'On'];
/** The open sea: waterscape.ts, its foam models and its spray. */
export const SEA_FX = {
  id: 'sea', group: 'Sea', defaults: S,
  rows: [
    ['engine', 'Engine', 0, 1, 1, S.engine, 'Ours: the sea built here (rollers, FFT, foam models). Storm Passage: Heldeneye\u2019s sea, ported as it is (shared/stormsea.ts): three wave bands, a rogue wave train, its own sky and spray.'],
    ['rogue', 'Rogue waves', 0, 1, 1, S.rogue, 'Storm Passage only. A train of rogue fronts, each over 100 m tall, every 5 to 8 km.'],
    ['weather', 'Weather', 0, 1, 0.01, S.weather, 'Dry to storm: it sets the wind, the swell, the breaking and the cloud. The top quarter turns the sea brutal.'],
    ['waves', 'Wave height', 0.2, 2, 0.05, S.waves, 'Scales the big rollers, as a multiple of the weather\u2019s own height.'],
    ['seaChop', 'Chop', 0.2, 2, 0.05, S.seaChop, 'Scales the short, steep waves on top.'],
    ['lean', 'Crest lean', 0, 1, 1, S.lean, 'Crests lean ahead by their height, more on a steep sea. After Buoy Business.'],
    ['lulls', 'Roller lulls', 0, 1, 1, S.lulls, 'The big rollers dip and rise along their crests. Off: every roller stands full height along its whole crest.'],
    ['foam', 'Foam', 0, 2, 0.05, S.foam, 'How much white water the breaking and the folds lay.'],
    ['foamCrest', 'Crest foam', 0, 2, 0.05, S.foamCrest, 'Foam where water breaks: the big rollers\u2019 caps, the small whitecaps and the crest heads.'],
    ['foamLull', 'Lull foam', 0, 2, 0.05, S.foamLull, 'Foam that stays behind: the rollers\u2019 trails, the Field\u2019s laid foam, old whitecap foam and spume. 0 clears the water between the crests.'],
    ['foamLod', 'Foam detail', 0.25, 3, 0.05, S.foamLod, 'How far the foam keeps its detail: lace, fine bubbles, crest heads and breaking rollers. 2 reaches twice as far; 0.5 half as far and cheaper.'],
    ['clear', 'Clear sky', 0, 1, 0.01, S.clear, 'Clears the cloud: 1 is a blue sky, 0 is the weather\u2019s own cover.'],
    ['deep', 'Water depth', 0.3, 3, 0.05, S.deep, 'How bright the water is under the surface: low is ink, high is a lagoon.'],
    ['palette', 'Palette', 0, 6, 1, S.palette, 'The sea\u2019s colours, after Buoy Business: deep water and the light through the waves. Lab is the card\u2019s own.'],
    ['mesh', 'Sea mesh', 0, 1, 1, S.mesh, 'Disc: rings round the centre of the card. Square: nested squares that follow the eye, each twice as coarse.'],
    ['curve', 'Horizon curve', 0, 1, 1, S.curve, 'Drops the far water by the earth\u2019s curve, so the horizon sits below the eye.'],
    ['sim', 'Foam model', 0, 2, 1, S.sim, 'Analytic draws the roller foam as a fixed pattern. Field lays it where a crest breaks, in squares round the eye, and lets it stay, drift and fade (shared/foamfield.ts). Fluid adds a flow: in its square round the rig the foam swirls, gathers and streams downwind (shared/foamfluid.ts), and the field carries on beyond it.'],
    ['simSize', 'Sim reach', 0, 3, 1, S.simSize, 'The finest square round the eye, in metres. Two wider squares, four times each, reach further out.'],
    ['simCells', 'Sim detail', 0, 3, 1, S.simCells, 'Cells along one side of every square. More cells make finer foam and cost more.'],
    ['simLife', 'Sim life', 1, 20, 0.5, S.simLife, 'Seconds the foam takes to fade: the length of a trail. A crest runs about 15 m a second, so 4 s leaves 60 m.'],
    ['spray', 'Spindrift', 0, 1, 1, S.spray, 'Breaking crests near the eye throw spray, and in a gale the wind tears spindrift off them (shared/seasplash.ts). It runs while Play runs. Rig legs throw their own impact spray, with Spindrift on or off.'],
    ['fp_rollerCaps', 'Roller caps', 0, 2, 0.05, S.fp_rollerCaps, 'The big rollers\u2019 breaking caps, where the sea\u2019s own peaks ride their crests. Crest foam.'],
    ['fp_foldWash', 'Fold wash', 0, 2, 0.05, S.fp_foldWash, 'The soft, milky wash where the small waves fold. Lull foam.'],
    ['fp_oldFoam', 'Old foam', 0, 2, 0.05, S.fp_oldFoam, 'The soft foam the folds leave behind, from the foam memory (2.6 m pixels). Lull foam.'],
    ['fp_fieldFoam', 'Field foam', 0, 2, 0.05, S.fp_fieldFoam, 'The foam the Field model lays where crests break. Field only. Lull foam.'],
    ['fp_spume', 'Spume', 0, 2, 0.05, S.fp_spume, 'Long streaks the wind tears off, top quarter of Weather only. Lull foam.'],
    ['fp_headCaps', 'Head caps', 0, 2, 0.05, S.fp_headCaps, 'The crisp white tops where the small waves crowd. Crest foam.'],
    ['fp_headFroth', 'Head froth', 0, 2, 0.05, S.fp_headFroth, 'The lacy froth on the crest tops. Crest foam.'],
    ['fp_headOld', 'Head old foam', 0, 2, 0.05, S.fp_headOld, 'Old foam that drains into a net round the heads. Crest foam.'],
    ['fp_laceHoles', 'Lace holes', 0, 1, 0.05, S.fp_laceHoles, 'Dark water holes that break the near foam into a net. Not a source: it takes foam away.'],
    ['fp_veil', 'Milky veil', 0, 2, 0.05, S.fp_veil, 'The pale tint under the surface round any foam. Not foam itself.'],
    ['domain', 'Domain', 0, 4, 1, S.domain, 'The square of sea the fluid covers, round the rig. Smaller is finer water: a cell is the domain divided by the grid.'],
    ['grid', 'Grid', 0, 4, 1, S.grid, 'Cells along one side of the fluid. More cells cost more, four times for each doubling; 1024 is heavy.'],
    ['jacobi', 'Solver steps', 4, 40, 2, S.jacobi, 'Pressure solver steps each frame. Fewer is faster and lets the flow squeeze; more keeps it clean round the legs. Always even.'],
    ['eps', 'Eddies', 0, 6, 0.1, S.eps, 'How hard the eddies are kept spinning: 0 is smooth flow, high is churned.'],
    ['life', 'Foam life', 2, 40, 1, S.life, 'Seconds of sea time the foam takes to fade.'],
    ['drift', 'Drift', 0, 3, 0.05, S.drift, 'How fast the surface carries the foam down the wind, as a multiple of the weather\u2019s own.'],
  ],
  sections: [
    ['Sea', ['engine', 'rogue', 'weather', 'waves', 'seaChop', 'lean', 'lulls', 'mesh', 'curve']],
    ['Colour', ['palette', 'deep', 'clear']],
    ['Foam', ['foam', 'foamCrest', 'foamLull', 'foamLod', 'spray']],
    ['Foam parts', ['fp_rollerCaps', 'fp_foldWash', 'fp_oldFoam', 'fp_fieldFoam', 'fp_spume', 'fp_headCaps', 'fp_headFroth', 'fp_headOld', 'fp_laceHoles', 'fp_veil']],
    ['Foam model', ['sim', 'simSize', 'simCells', 'simLife']],
    ['Foam fluid', ['domain', 'grid', 'jacobi', 'eps', 'life', 'drift']],
  ],
  names: {
    engine: ['Ours', 'Storm Passage'], mesh: ['Disc', 'Square'], rogue: ON, lean: ON, lulls: ON, curve: ON, spray: ON,
    palette: ['Lab', 'Channel', 'North Sea', 'Atlantic', 'Mediterranean', 'Arctic', 'Tropical'], sim: ['Analytic', 'Field', 'Fluid'],
  },
} satisfies FxSpec;

export const WATERS_FX = {
  id: 'waters', group: 'Water', defaults: { ...D, ...S },
  neutral: WATER_FX.neutral,
  rows: [...WATER_FX.rows, ...SEA_FX.rows],
  sections: [...WATER_FX.sections, ...SEA_FX.sections],
  names: SEA_FX.names,
} satisfies FxSpec;

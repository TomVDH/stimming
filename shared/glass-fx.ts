// Pane drops' fronts: the drops of glassrain.js, and the simulated pane of wetglass-sim.ts. No renderer.
// It imports nothing: a toy with no three.js reads it too.
// GLASSES_FX is both, for the card.
import type { FxSpec } from './fx-spec.js';

const D = { wet: 1, strip: 1, dens: 1, tl0: 1, stick: 0, flow: 0, mx: 0, my: -1, fog: 0, grow: 0, scale: 0.45 };
/** The analytic pane: grBeads(), grRuns() and the fog. */
export const GLASS_FX = {
  id: 'glass', group: 'Pane drops', defaults: D,
  role: 'part',
  takes: { paneRain: 'wet', paneWet: 'wet', paneMist: 'fog', dt: 'wetGlassMotion().step(dt, speed)', wind: 'wetGlassMotion().step(dt, speed)', paneSpeed: 'wetGlassMotion().step(dt, speed)' },
  partners: ['weather'],
  neutral: { wet: 0, strip: 0, dens: 0 },
  units: { fog: [100, ' %', 0], grow: [100, ' %', 0] },
  rows: [
    ['wet', 'Drop amount', 0, 1.4, 0.01, D.wet, 'How many beads and runs the pane holds.'],
    ['strip', 'Large-drop cull', 0, 1, 0.01, D.strip, 'Thins out the big beads.'],
    ['dens', 'Drop density', 0, 2, 0.01, D.dens, 'Thins out all beads.'],
    ['tl0', 'Trail length', 0, 4, 0.01, D.tl0, 'How long the wet trail behind a run is.'],
    ['stick', 'Stick-slip', 0, 1, 0.01, D.stick, 'How much a run clings before it slips; 0 slides freely.'],
    ['flow', 'Flow distance', 0, 200, 0.01, D.flow, 'How far the runs have moved; it grows as time runs.'],
    ['mx', 'Flow direction x', -1, 1, 0.01, D.mx, 'Slants the runs sideways.'],
    ['my', 'Flow direction y', -1, 0, 0.01, D.my, 'Pulls the runs down; -1 is straight down.'],
    ['fog', 'Condensation', 0, 1, 0.01, D.fog, 'Mist over the glass, from clear to fogged up.'],
    ['grow', 'Condensation edge', 0, 1, 0.01, D.grow, 'Mist that grows in from the edge of the pane.'],
    ['scale', 'Drop scale', 0.1, 2, 0.001, D.scale, 'Lower makes bigger drops.'],
  ],
  sections: [
    ['Drops', ['wet', 'strip', 'dens', 'scale']],
    ['Runs', ['tl0', 'stick', 'flow', 'mx', 'my']],
    ['Condensation', ['fog', 'grow']],
  ],
} as const satisfies FxSpec;

const S = { simRain: 1, simMist: 1, simWind: 0, simDir: 0, simRes: 1, simTrail: 1, simFork: 1 };
/** The simulated pane: drops that land, merge and run. */
export const WETGLASS_FX = {
  id: 'wetglass', group: 'Simulated pane', defaults: S,
  role: 'part',
  backends: { webgpu: 'wetglass-tsl.js', webgl2: 'wetglass-sim.js' },
  takes: { paneWet: 'advance(dt, { rain, mist })', paneMist: 'advance(dt, { fog })', paneSpeed: 'advance(dt, { wind })', dt: 'advance(dt, drive)' },
  partners: ['weather'],
  neutral: { simRain: 0, simMist: 0 },
  units: { simDir: [1, '°', 0], simRain: [1, '×', 2], simMist: [1, '×', 2] },
  rows: [
    ['simRain', 'Rain', 0, 2, 0.01, S.simRain, 'How fast drops land; 1 is steady rain.'],
    ['simMist', 'Condensation', 0, 2, 0.01, S.simMist, 'How much fine spray lands; 1 is steady rain.'],
    ['simWind', 'Wind', 0, 1, 0.01, S.simWind, 'Wind across the pane: 0 is still air, 1 is a side window at speed.'],
    ['simDir', 'Wind direction', -180, 180, 1, S.simDir, 'Where the air blows: 0 is toward the right, 90 is down, -90 is up.'],
    ['simRes', 'Resistance', 0, 2, 0.01, S.simRes, 'How much the glass grips: clean lanes, greasy smears and dirty specks.'],
    ['simTrail', 'Trails', 0, 2, 0.01, S.simTrail, 'How much a run lowers the grip, and how much later drops follow it.'],
    ['simFork', 'Trail forking', 0, 2, 0.01, S.simFork, 'How often a drop splits on grippy glass; more wind, wider splits.'],
  ],
  sections: [
    ['Rainfall', ['simRain', 'simMist']],
    ['Wind', ['simWind', 'simDir']],
    ['Grip', ['simRes', 'simTrail', 'simFork']],
  ],
} as const satisfies FxSpec;

/** Both panes on one card. */
export const GLASSES_FX = {
  id: 'glasses', role: 'part', of: ['glass', 'wetglass'], group: 'Pane drops', defaults: { ...D, ...S },
  // The simulated pane's two files. The analytic pane has one.
  backends: WETGLASS_FX.backends,
  neutral: { ...GLASS_FX.neutral, ...WETGLASS_FX.neutral },
  units: { ...GLASS_FX.units, ...WETGLASS_FX.units },
  rows: [...GLASS_FX.rows, ...WETGLASS_FX.rows],
  sections: [...GLASS_FX.sections, ...WETGLASS_FX.sections],
} as const satisfies FxSpec;

/** What the simulated pane's advance() and seed() take. 1 is Rain on glass's Rain weather, in drops a second. */
export const wetRates = (v: Record<string, number>) => ({
  rain: 30 * v.simRain, mist: 260 * v.simMist, wind: v.simWind, windDir: v.simDir * Math.PI / 180, resist: v.simRes, trail: v.simTrail, fork: v.simFork,
});
/** A run's place on the pane after flow: free, or held and then let go. */
export function runPlace(flow: number, stick: number): number {
  const f = flow - Math.floor(flow), t = Math.min(1, Math.max(0, (f - 0.55) / 0.45));
  return flow + (Math.floor(flow) + t * t * (3 - 2 * t) - flow) * stick;
}

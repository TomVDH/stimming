// The synth lab's kit (lab.html): the toy's own sound chain, the worlds' voices, and the engine's word lists.
import { WORLDS, type WorldId } from './world/bodies.ts';
import { WORLD, NORM, REF, P, hzOf, noteNames } from './voices.ts';
import { mixOf, STOPS } from './sound.ts';
// The engine runs from Star Chart's build.
export { choir, seeded, structural, chordLabel, degrees, scaleOf, FX, SUN, WAVES, HARMONIES, VOICINGS, MELODIES, ECHOES, MOVES, KINDS } from '../../starchart/dist/choir.js';

export { WORLD, NORM, REF, P, hzOf, noteNames, mixOf, STOPS };
// The worlds with a voice, in the tray's order: each world, then its moons.
const voiced = Object.values(WORLDS).filter(w => WORLD[w.id]);
const order = voiced.filter(w => !w.parent).flatMap(w => [w, ...voiced.filter(m => m.parent === w.id)]);
export const LIST = order.map(w => ({ id: w.id as WorldId, name: w.name, group: w.group, moon: !!w.parent, colour: w.colour }));

/* ---------- breads ---------- */
// Each bread type picks the finish its cut ends with (Tom, 2026-11-29).
// gates: where a hard loaf jams the blades; each pull goes one gate further.
// bite: the part of the travel where the loaf is in the blades.
// cutsAt: the travel where the shot changes to macro, push and side.
// drop: how far the close shots aim down, for a low loaf.
// move: how restless the camera is in the cut shots; 0 holds each shot after its drift.
import { DEV, S } from './util.ts';
import { type BreadSpec, type SpecialSpec, type TraitFn } from './types.ts';
import { vars } from './state.ts';
import { animPick, forcedSpecial } from './main.ts';
import { type LoafKind } from './loaf.ts';
export const BREADS: Record<LoafKind, BreadSpec> = {
  // flyIn: the loaf flies to the cradle through the void, in three takes.
  // The tin loaf's own cut is the plain one: the slices slide out and fan.
  // finishes: a bread with more than one cut of its own; each loaf draws one (Tom, 2026-11-30).
  tin: { finish: 'plain', finishes: ['plain', 'toast', 'stack'], bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68] },
  rye: { finish: 'slabs', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], gates: [0.34, 0.58] },
  // hot: the loaf burns; it throws embers and heats the blades.
  lava: { finish: 'erupt', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], hot: true },
  // alive: the loaf squirms in the blades, and has eyes inside.
  eye: { finish: 'stare', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], alive: true },
  // party: confetti flies in place of crumbs.
  party: { finish: 'party', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], party: true },
  // icy: hard as rye, so the blades skate and jam once; it sheds white chips, and cracks into blocks.
  ice: { finish: 'crack', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], gates: [0.42], icy: true },
  // jelly: it wobbles when it is moved or cut; the blades leave red drops, and it closes up behind them.
  jelly: { finish: 'wobble', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], jelly: true },
  // balloon: it sheds scraps of latex; its own cut pops it.
  balloon: { finish: 'pop', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], balloon: true },
  // ghost: it floats a little above whatever it rests on, and the blades take nothing from it.
  ghost: { finish: 'haunt', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], ghost: true },
  // heavy: it lands with a hard jolt. sparky: the blades throw sparks from it, not crumbs. It jams the blades twice.
  gold: { finish: 'mint', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], gates: [0.36, 0.62], heavy: true, sparky: true },
  // clock: it sheds brass filings; its key turns in ticks while anything moves.
  clock: { finish: 'unwind', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], clock: true },
  // moss: the blades shake spores out of it: green, small, and many.
  moss: { finish: 'sprout', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], moss: true },
  // spongy: the first pull only squashes it; it springs back, and the second pull cuts it.
  sponge: { finish: 'wring', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], gates: [0.55], spongy: true },
  // magnet: it sheds iron filings; its own cut pulls loose metal to it.
  magnet: { finish: 'snap', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], magnet: true },
  // Baeksulgi (Tom, 2026-11-30): a bread look only; it takes the plain cut. Cuts are not tied to breads for now.
  baek: { finish: 'plain', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], rice: true },
  // A thin loaf meets the blades late in the travel.
  baguette: { finish: 'katana', bite: [0.58, 0.83], cutsAt: [0.5, 0.66, 0.79], drop: 0.075 },
};
// Specials (Tom, 2026-11-29): extra dramatic cuts that any loaf can get, now and then.
// A special overrides the loaf's own cut traits for one loaf. weight: its share among the specials.
// flyIn: the loaf flies to the cradle through the void. cards: the freeze-frame cards.
// stare: the stare-down before the blades bite. move: how restless the camera is.
export const SPECIALS: Record<string, SpecialSpec> = {
  // The full treatment (Tom, 2026-11-30): its own scene for the whole loop, and its own cutting, bag and clip stages.
  anime: { weight: 1, finish: 'slash', flyIn: true, stare: true, cards: true, move: 1, scene: 'anime', cutting: 'manga', toBag: 'dash', inBag: 'finalBlow', wrap: 'impact' },
  // orbit: slow and grand. The loaf docks with the machine among the stars; the slices float.
  // The full treatment (Tom, 2026-11-30: "Yes, Orbit"): space for the whole loop.
  orbit: { weight: 1, finish: 'drift', orbitIn: true, move: 0.5, scene: 'orbit', cutting: 'zeroG', toBag: 'bagDock', inBag: 'seal', wrap: 'clampDrift' },
  // ring: a fight-night entrance. Spotlights, pyro, a dive from the top bar.
  ring: { weight: 1, finish: 'pin', ringIn: true, move: 0.6, arena: true },
  // magic: a top hat, a wand, a puff. The slicer is the saw.
  magic: { weight: 1, finish: 'sawn', magicIn: true, move: 0.2, limelight: true },
  // risen: a moonlit grave on the counter. The loaf rises, as dough does.
  risen: { weight: 1, finish: 'climb', risenIn: true, move: 0.2, night: true },
  // claw: an arcade claw carries the loaf in, badly; later it tries for a slice.
  claw: { weight: 1, finish: 'grab', clawIn: true, move: 0.2 },
  // bit: an old video game. Fat pixels, blocks and coins; the loaf hops in.
  // The full treatment (Tom, 2026-11-30: "just do 8 bit for now"): a brick level under a flat sky for the whole loop.
  bit: { weight: 1, finish: 'coins', bitIn: true, move: 0, pixel: true, scene: 'bit', cutting: 'sideScroll', toBag: 'jump', inBag: 'itemGet', wrap: 'bagGet' },
  // pigeons: a flock carries the loaf in on strings, badly; later it comes back for the crumbs.
  pigeons: { weight: 1, finish: 'peck', pigeonsIn: true, move: 0.2 },
  // ufo: a flying saucer brings the loaf down a tractor beam, and comes back for a look at the slices.
  // The full treatment (Tom, 2026-11-30: "Saucer"): night for the whole loop, the saucer overhead throughout.
  ufo: { weight: 1, finish: 'abduct', ufoIn: true, move: 0.3, scene: 'saucer', cutting: 'scanner', toBag: 'beamCarry', inBag: 'bagLift', wrap: 'beamUp' },
  // western: a standoff across the counter, in sepia. The loaf and the machine stare; then the draw.
  western: { weight: 1, finish: 'draw', westernIn: true, stare: true, move: 0, sepia: true },
};
// One loaf in five gets a special, when the Special cuts row is on Sometimes.
export const SPECIAL_RATE = 0.2;
// The loaves come in this order, round and round.
export const ORDER: LoafKind[] = ['tin', 'rye', 'baguette', 'lava', 'eye', 'party', 'ice', 'jelly', 'balloon', 'ghost', 'gold', 'clock', 'moss', 'sponge', 'magnet', 'baek'];
// The cutting cuts. Low and Face open a cut; the others fill its three later parts.
export const LEVER_SHOTS = ['low', 'face', 'macro', 'push', 'side', 'blade', 'grip', 'crumbs', 'barcode', 'dutch', 'crane', 'nose', 'rail', 'wire', 'circle'];
// Their names in the Dev rows and the reel.
export const LEVER_NAMES: Record<string, string> = { low: 'Low', face: 'Face', macro: 'Macro', push: 'Push', side: 'Side', blade: 'Blade line', grip: 'Grip', crumbs: 'Crumb rain', barcode: 'Barcode', dutch: 'Dutch', crane: 'Crane', nose: 'Nose ride', rail: 'Rail', wire: 'Wire macro', circle: 'Circle', manga: 'Manga panels (Anime)', scanner: 'Scanner (Saucer)', zeroG: 'Zero-g cut (Orbit)', sideScroll: 'Side scroll (8-bit)' };
// The cuts a special owns. Dev and the reels list them; Auto draws them only for their special.
export const OWN_LEVER = ['manga', 'scanner', 'zeroG', 'sideScroll'], OWN_TO_BAG = ['dash', 'beamCarry', 'bagDock', 'jump'], OWN_IN_BAG = ['finalBlow', 'bagLift', 'seal', 'itemGet'];
// The bag cuts: one to-bag shot and one in-bag shot per loaf, never the same twice in a row.
export const TO_BAG = ['slide', 'slideTop', 'slideBack', 'slideMouth', 'slideRail', 'bagEye', 'floorSkid', 'train', 'whip', 'highTrack', 'longLens', 'roll', 'overBag', 'held', 'vertigo'];
// The regular ways onto the cradle (Tom, 2026-11-30: "lets have 15 min for each"). The specials' arrivals are the rest.
export const PUT_NAMES: Record<string, string> = { plain: 'Plain hop', toss: 'Toss', shove: 'Shove', hook: 'Hook', blink: 'Blink' };
// Their names in the Dev rows and the reel.
export const BAG_NAMES: Record<string, string> = { slide: 'Beside', slideTop: 'Top', slideBack: 'Chase', slideMouth: 'Mouth', slideRail: 'Rail', bagEye: "Bag's eye", floorSkid: 'Floor skid', train: 'Train', whip: 'Whip pan', highTrack: 'High track', longLens: 'Long lens', roll: 'Roll', overBag: 'Over the bag', held: 'Held frame', vertigo: 'Vertigo', inbag: 'Inside', mouth: 'Over the mouth', bulge: 'Side bulge', seamTop: 'Top', lastLight: 'Last light', crumbsFirst: 'Crumbs first', heelGoes: 'Heel goes', endSwell: 'End swell', xray: 'X-ray', pullOut: 'Pull out', sideTrack: 'Side track', creaseMacro: 'Crease macro', breath: 'Breath', backlit: 'Backlit', mouthSpin: 'Mouth spin', dash: 'Dash (Anime)', finalBlow: 'Final blow (Anime)', beamCarry: 'Beam carry (Saucer)', bagLift: 'Bag lift (Saucer)', bagDock: 'Bag docking (Orbit)', seal: 'Seal (Orbit)', jump: 'Jump (8-bit)', itemGet: 'Item get (8-bit)' };
export const IN_BAG = ['inbag', 'mouth', 'bulge', 'seamTop', 'lastLight', 'crumbsFirst', 'heelGoes', 'endSwell', 'xray', 'pullOut', 'sideTrack', 'creaseMacro', 'breath', 'backlit', 'mouthSpin'];
// The wraps. The plain one is the fold and the clip; each other belongs to one special.
export const WRAP_NAMES: Record<string, string> = { plain: 'Fold and clip', impact: 'Impact frame (Anime)', clampDrift: 'Docking clamp (Orbit)', bagGet: 'Bag get (8-bit)', beamUp: 'Beam up (Saucer)' };

// A cut trait for the loaf in play: the special's, or else the bread's own.
export const trait: TraitFn = (k: string) => (S.special && k in SPECIALS[S.special] ? SPECIALS[S.special][k] : k === 'finish' && DEV.after ? DEV.after : k === 'finish' && animPick.startsWith('cut:') ? animPick.slice(4) : k === 'finish' && S.finish ? S.finish : vars.BREAD[k]) as never;
// Draws one special by weight.
export function drawSpecial() {
  if (forcedSpecial) return forcedSpecial;
  const ids = Object.keys(SPECIALS);
  let r = Math.random() * ids.reduce((sum, id) => sum + SPECIALS[id].weight, 0);
  for (const id of ids) { r -= SPECIALS[id].weight; if (r <= 0) return id; }
  return ids[0];
}
export function drawLevers() {
  const pool = LEVER_SHOTS.slice(2), out: string[] = [];
  while (out.length < 3) { const v = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; out.push(v); }
  vars.leverSet = out;
}

// The special that owns a cut, else ''.
import { setVoid } from './ways/void.ts';
import { clearWorks } from './ways/clockwork.ts';
import { arr } from './ways/arrivals.ts';
import { DEV, dropTweens, S, tween } from './util.ts';
import { type StepFn } from './types.ts';
import { vars } from './state.ts';
import { shapeBag } from './scene/three.ts';
import { hideCard } from './scene/cards.ts';
import { cutTo } from './scene/camera.ts';
import { type ReviewGroup, type ReviewItem } from './review.ts';
import { bagCut, cuts, frozen, SPECIAL_NAME, started, ui } from './main.ts';
import { step } from './machine/steps.ts';
import { autoPull, devLoop, devTag, pickBread, REELS } from './machine/power.ts';
import { place } from './machine/pose.ts';
import { wake } from './loop.ts';
import { REST } from './layout.ts';
import { endGrab, hover } from './input.ts';
import { bagIt, layIn } from './fx/screen.ts';
import { clearCrumbs } from './fx/crumbs.ts';
import { ORDER, SPECIALS, WRAP_NAMES } from './breads.ts';
import { ARRIVALS } from './arrivals.ts';
export function ownerOf(cut: string) {
  return Object.keys(SPECIALS).find(id => ['cutting', 'toBag', 'inBag', 'wrap', 'finish'].some(k => SPECIALS[id][k] === cut)) || '';
}
// The cuts fixed since Tom marked them, with the ISO time of the fix.
// The drawer shows them blue.
export const REVIEW_FIXED = {};

/* ---------- review (?review) ---------- */
// Steps the loop with no draw.
export function skipAhead(sec: number) { for (let i = 0; i < sec * 20; i++) step(0.05); place(); }
// Every cut, by stage. id: the stored key. pick: the Dev value. special: the special it needs.
export function reviewGroups(): ReviewGroup[] {
  const item = (id: string, raw: string, pick: string, special: string): ReviewItem => {
    const label = raw.replace(/ \(.+\)$/, ''), name = SPECIAL_NAME[special] || '';
    return { id, label, pick, special, note: name && !label.includes(name) ? name : '' };
  };
  const list = (kind: string, pairs: [string, string][]) => pairs.map(([v, raw]) => item(v, raw, v, kind === 'put' ? (SPECIALS[v] ? v : '') : ownerOf(v)));
  const wraps = ['plain', ...(Object.keys(SPECIALS).map(id => SPECIALS[id].wrap).filter(Boolean) as string[])];
  return [
    { kind: 'spawn', name: 'Spawn', items: ARRIVALS.map(([n], i) => item(n, n, String(i), '')) },
    ...['put', 'lever', 'after', 'tobag', 'inbag'].map(kind => ({ kind, name: REELS[kind].name.replace(/ cut$/, ''), items: list(kind, REELS[kind].list()) })),
    { kind: 'wrap', name: 'Wrap and clip', items: wraps.map(w => item(w, WRAP_NAMES[w] || w, '', w === 'plain' ? '' : ownerOf(w))) },
  ];
}
// Where each stage starts and ends, read from the loop state.
// Each kind: the dev loop's stop, the review's stop, its start test and its end test.
// A start test holds once true, as the dev loop moves on at once.
// The loop stops at the end of the stage, so the hold shows no other cut.
export const STAGE_AT: Record<string, [string, string, () => boolean, () => boolean]> = {
  spawn: ['rest', '', () => true, () => S.mode === 'rest'],
  put: ['loaded', '', () => DEV.at === 'put', () => S.mode === 'loaded'],
  lever: ['cut', 'after', () => DEV.at === 'lever', () => DEV.at === 'after'],
  after: ['fanned', '', () => S.mode === 'cut', () => S.mode === 'fanned' && S.hold === 0],
  tobag: ['bagged', 'in', () => DEV.at === 'tobag', () => bagCut.step === 'in'],
  inbag: ['bagged', 'wrap', () => bagCut.step === 'in', () => bagCut.step === 'wrap'],
  wrap: ['bagged', 'done', () => bagCut.step === 'wrap', () => bagCut.step === 'done'],
};
export const canReview = () => cuts && !frozen;
// Plays one cut three times: a run with no draw to its stage, then the stage in real time.
// Returns 'done', 'stopped' (a new pick, a reset, cuts off) or 'stuck'.
export async function reviewPlay(kind: string, id: string, laps = 3) {
  const group = reviewGroups().find(g => g.kind === kind), it = group?.items.find(i => i.id === id);
  if (!it || !canReview()) return 'stopped';
  const me = ++vars.reviewToken;
  const [stop, stopAt, startAt, endAt] = STAGE_AT[kind];
  vars.reviewBread ||= ORDER[vars.breadAt];
  // Every Dev pick goes to Auto, then the one pick. 'plain' keeps chance specials out.
  Object.assign(DEV, { spawn: '', putOn: it.special || 'plain', lever: '', after: '', stopAt });
  bagCut.forceTo = bagCut.forceIn = '';
  if (kind !== 'wrap') REELS[kind].set(it.pick);
  const tag = `${group!.name} · ${it.label}${it.note ? ` (${it.note})` : ''}`;
  let lap = 0;
  const live = () => DEV.run === lap && canReview();
  // The end of a play: the dev loop stops and the picks go back to Auto.
  const end = (result: string) => {
    if (DEV.run === lap) DEV.run++;
    if (me !== vars.reviewToken) return result;
    Object.assign(DEV, { spawn: '', putOn: '', lever: '', after: '', stopAt: '' });
    bagCut.forceTo = bagCut.forceIn = '';
    if (result === 'stuck') devTag(`${tag} · stuck`);
    return result;
  };
  for (let n = 0; n < laps; n++) {
    vars.breadAt = ORDER.indexOf(vars.reviewBread);
    ui.choice?.set(vars.reviewBread);
    lap = ++DEV.run;
    devTag(tag);
    devLoop(stop, lap);
    for (let i = 0; live() && !startAt(); i++) {
      if (i >= 2000) return end('stuck');
      skipAhead(0.1);
      await null; await null; await null;
    }
    if (!live()) return end('stopped');
    wake();
    for (let t = 0; live() && !endAt(); t += 0.1) {
      if (t > 30) return end('stuck');
      await tween(0.1, () => {});
    }
    if (!live()) return end('stopped');
    await tween(0.8, () => {});
    if (!live()) return end('stopped');
  }
  end('done');
  // A fresh loaf comes to rest out of sight, so the toy is ready for play by hand.
  devTag('');
  DEV.mine = true; pickBread(vars.reviewBread); DEV.mine = false;
  for (let i = 0; i < 2000 && S.mode !== 'rest' && me === vars.reviewToken; i++) { skipAhead(0.1); await null; await null; await null; }
  wake();
  return 'done';
}
// Space: the next step of the loop.
export function next() {
  if (!started) return;
  if (S.mode === 'rest') layIn();
  // The next step also clears a stop.
  else if (S.mode === 'loaded') { S.stop = false; autoPull(); }
  else if (S.mode === 'fanned') bagIt();
  wake();
}
export function reset() {
  vars.epoch++; vars.trayEpoch++;
  // A reset by hand ends a dev run; the dev run's own resets do not.
  if (!DEV.mine) { DEV.run++; devTag(''); }
  arr.sx = arr.sy = arr.sz = 1; arr.slice = null;
  dropTweens();
  endGrab();
  Object.assign(S, { mode: 'rest', coin: 0, planet: 0, white: 0, hookOn: 0, flip: 0, sprout: 0, cuckoo: 0, drift: 0, wob: 0, blocks: 0, glide: 0, spin: 0, stop: false, finish: '', toast: 0, stack: 0, teeter: 0, slump: 0, flock: 0, flockK: 0, peck: 0, scatter: 0, strings: 0, a: 0, p: 0, fan: 0, pinch: 0, lead: Infinity, clip: 0, bagX: 0, bagY: 0, buzz: 0, auto: false, loafOn: 1, hold: 0, fx: '', lines: 0, dark: 0, slash: 0, seam: 0, glow: 0, slip: 0, gate: 0, kick: false, jolt: 0, hard: false, landed: 0, bloom: false, split: 0, one: false, slashW: 1, heat: 0, surge: 0, blast: 0, eyes: 0, lid: 0, look: 0, wave: 0, take: '', mono: 0, freeze: false, stareT: 0, up: 0, rev: 0, tw: 0, trail: 0, tray: 0, trayOpen: false, special: '', armed: false, dock: 0, float: 0, weed: 0, beam: 0, ufoOn: false, ride: -1, hop: -1, pop: 0, clawOn: false, held: false, grip: 0, swing: 0, sag: 0, pick: 0, graveOn: false, rise: 0, climb: 0, hatOn: false, wand: 0, wandOn: false, grow: 1, apart: 0, arena: false, flashes: 0, bounce: 0 });
  vars.tray.clear();
  bagCut.step = '';
  clearWorks();
  vars.bagKit.see(0); vars.bagKit.glow(0); vars.bagKit.ink(0); vars.bag.scale.set(1, 1, 1); vars.bag.visible = true; vars.bag.rotation.set(0, 0, 0);
  hideCard();
  setVoid(false);
  // The wide shot comes back at once, not on the next frame.
  cutTo('wide');
  vars.loaf.group.rotation.set(0, 0, 0);
  (step as StepFn).a = 0;
  clearCrumbs();
  shapeBag();
  vars.loaf.group.position.copy(REST);
  hover();
  wake();
}

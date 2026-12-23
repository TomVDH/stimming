// Bread Machine: lay a loaf in, pull the lever, bag the slices.
// three.js 0.170: lit enamel and steel, a loaf built as slices, crumbs.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { initPage, whenVisible, pageReady, stage as mark, pixelRatio, onQuality, linFit, reduced, onReducedChange } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TRAIL_A, TRAIL_B } from './ways/trail.ts';
import { PANELS } from './ways/anime.ts';
import { ANIMS, col, DEV, ID, S, tweens } from './util.ts';
import { vars } from './state.ts';
import { cam, SHOTS } from './shots.ts';
import { TOP } from './values.ts';
import { build } from './scene/three.ts';
import { showCard } from './scene/cards.ts';
import { aim, cutTo, resize } from './scene/camera.ts';
import { canReview, next, reset, REVIEW_FIXED, reviewGroups, reviewPlay, skipAhead } from './qa.ts';
import { devPlay, devReel, pickBread, power, pressGreen, pressRed, setPower, toggleTray } from './machine/power.ts';
import { place } from './machine/pose.ts';
import { frame, halt, render, run, wake } from './loop.ts';
import { CAM, REST } from './layout.ts';
import { cast, grab, hover, pick, release, SLOP, trayPoint } from './input.ts';
import { type LoafKind } from './loaf.ts';
import { ptr } from './fx/eyes.ts';
import { V } from './fx/crumbs.ts';
import { BAG_NAMES, BREADS, IN_BAG, LEVER_NAMES, LEVER_SHOTS, ORDER, OWN_IN_BAG, OWN_LEVER, OWN_TO_BAG, PUT_NAMES, SPECIALS, TO_BAG } from './breads.ts';
import { ARRIVALS, clamp01 } from './arrivals.ts';
mark('libs');

declare global {
  var __slicer: unknown;
}

export const stage = document.getElementById('stage')!;
const fail = stage.querySelector('.fail')!;
export const qs = new URLSearchParams(location.search);

export let frozen = reduced();
export let arrivePick = 'random';
try { const v = localStorage.getItem(`stimming.${ID}.arrive`); if (v === 'random' || ARRIVALS[+v!]) arrivePick = v ?? 'random'; } catch {}
export let animPick = 'auto';
try { const v = localStorage.getItem(`stimming.${ID}.anim`); if (ANIMS.some(([id]) => id === v)) animPick = v!; } catch {}
// Special cuts: chance, always or never. The stored row wins.
export let specialMode = 'chance';
try { const v = localStorage.getItem(`stimming.${ID}.special`); if (v === 'always' || v === 'never' || v === 'chance') specialMode = v; } catch {}
// Motion blur in the cut shots is on unless the stored row says off.
export let blur = true;
try { blur = localStorage.getItem(`stimming.${ID}.blur`) !== '0'; } catch {}
// Camera cuts are on unless the stored row says off.
export let cuts = true;
try { cuts = localStorage.getItem(`stimming.${ID}.cuts`) !== '0'; } catch {}

// ?special=<id> gives every loaf that special, for a look at it.
export const forcedSpecial = SPECIALS[qs.get('special') as string] ? qs.get('special')! : '';
vars.breadAt = Math.max(0, ORDER.indexOf(qs.get('bread') as LoafKind));
vars.BREAD = BREADS[ORDER[vars.breadAt]];

export const PUT_WAYS = Object.keys(PUT_NAMES);
// step: the part of the bagging on screen ('to', 'in', 'wrap', 'done'). The review reads it.
export const bagCut = { to: '', into: '', step: '', forceTo: qs.get('tobag') || '', forceIn: qs.get('inbag') || '' };
// Names for the dev rows: each special, and every finish with the bread or special it belongs to.
export const SPECIAL_NAME: Record<string, string> = Object.fromEntries(ANIMS.filter(([v]) => v.startsWith('special:')).map(([v, label]) => [v.slice(8), label.replace('Special · ', '')]));
export const FINISH_LIST: [string, string][] = [
  ...ANIMS.filter(([v]) => v.startsWith('cut:')).map(([v, label]): [string, string] => [v.slice(4), label.replace('Cut · ', '')]),
  ...Object.keys(SPECIALS).map((id): [string, string] => [SPECIALS[id].finish, `${SPECIAL_NAME[id] || id} finish`]),
];

// ?shot=name holds one shot, for a still.
export let lockShot = qs.get('shot');

/* ---------- bar ---------- */
export const ui = initPage({ id: ID, silent: true, bar: {
  // The bread picks the cut: each loaf has its own.
  choice: {
    label: 'Bread', value: ORDER[vars.breadAt],
    options: [
      { value: 'tin', label: 'Tin loaf', key: '1' }, { value: 'rye', label: 'Stone rye', key: '2' }, { value: 'baguette', label: 'Baguette', key: '3' },
      { value: 'lava', label: 'Lava loaf', key: '4' }, { value: 'eye', label: 'Quiet loaf', key: '5' }, { value: 'party', label: 'Party loaf', key: '6' },
      { value: 'ice', label: 'Ice loaf', key: '7' }, { value: 'jelly', label: 'Jelly loaf', key: '8' }, { value: 'balloon', label: 'Balloon loaf', key: '9' },
      { value: 'ghost', label: 'Ghost loaf', key: '0' }, { value: 'gold', label: 'Gold bar loaf' }, { value: 'clock', label: 'Clockwork loaf' },
      { value: 'moss', label: 'Moss loaf' }, { value: 'sponge', label: 'Sponge loaf' }, { value: 'magnet', label: 'Magnet loaf' }, { value: 'baek', label: 'Baeksulgi' },
    ],
    onPick: v => { vars.reviewBread = v as LoafKind; pickBread(v as LoafKind); },
  },
  actions: [{ verb: 'next', label: 'Next', key: 'Space', onPress: () => next() }, { verb: 'tray', label: 'Tray', key: 't', onPress: () => toggleTray() }],
  settings: [{ id: 'arrive', label: 'Loaf arrival', type: 'choice', display: 'stepper', value: arrivePick, persist: true, hint: 'How a new loaf comes to its mark on the counter', options: [{ value: 'random', label: 'Random' }, ...ARRIVALS.map(([name], i) => ({ value: String(i), label: `${i + 1} · ${name}` }))], onPick: v => { arrivePick = v; } }, { id: 'anim', label: 'Animation', type: 'choice', display: 'stepper', value: animPick, persist: true, hint: 'The animation every loaf gets. Auto: the loaf’s own cut, and a special now and then.', options: ANIMS.map(([value, label]) => ({ value, label })), onPick: v => { animPick = v; } }, { id: 'special', label: 'Special cuts', type: 'choice', value: specialMode, persist: true, hint: 'How often a loaf gets a special cut', options: [{ value: 'chance', label: 'Sometimes' }, { value: 'always', label: 'Always' }, { value: 'never', label: 'Never' }], onPick: v => { specialMode = v; } }, { id: 'cuts', label: 'Camera cuts', type: 'toggle', value: true, persist: true, hint: 'The camera cuts to close shots while the lever moves', onToggle: on => { cuts = on; wake(); } },
    { id: 'blur', label: 'Motion blur', type: 'toggle', value: true, persist: true, hint: 'Fast moves smear in the close shots, as on film', onToggle: on => { blur = on; wake(); } }],
  quality: true,
  reset: () => reset(),
  dev: [
    { id: 'd-spawn', label: 'Spawn cut', type: 'choice', display: 'stepper', value: '', group: 'Cuts', hint: 'How the loaf comes to its mark on the board', options: [{ value: '', label: 'Auto' }, ...ARRIVALS.map(([name], i) => ({ value: String(i), label: `${i + 1} · ${name}` }))], onPick: v => { DEV.spawn = v; } },
    { id: 'd-put', label: 'Put on bread cut', type: 'choice', display: 'stepper', value: '', hint: 'How the loaf gets from the board to the cradle', options: [{ value: '', label: 'Auto' }, ...PUT_WAYS.map(v => ({ value: v, label: PUT_NAMES[v] })), ...Object.keys(SPECIALS).map(id => ({ value: id, label: SPECIAL_NAME[id] || id }))], onPick: v => { DEV.putOn = v; } },
    { id: 'd-lever', label: 'Cutting cut', type: 'choice', display: 'stepper', value: '', hint: 'The shot while the lever moves', options: [{ value: '', label: 'Auto' }, ...[...LEVER_SHOTS, ...OWN_LEVER].map(v => ({ value: v, label: LEVER_NAMES[v] }))], onPick: v => { DEV.lever = v; } },
    { id: 'd-after', label: 'After cut cut', type: 'choice', display: 'stepper', value: '', hint: 'What the slices do once they are through the blades', options: [{ value: '', label: 'Auto' }, ...FINISH_LIST.map(([value, label]) => ({ value, label }))], onPick: v => { DEV.after = v; } },
    { id: 'd-tobag', label: 'Before bag cut', type: 'choice', display: 'stepper', value: '', hint: 'The shot as the loaf slides to the bag', options: [{ value: '', label: 'Auto' }, ...[...TO_BAG, ...OWN_TO_BAG].map(v => ({ value: v, label: BAG_NAMES[v] || v }))], onPick: v => { bagCut.forceTo = v; } },
    { id: 'd-inbag', label: 'Put in bag cut', type: 'choice', display: 'stepper', value: '', hint: 'The shot as the loaf fills the bag', options: [{ value: '', label: 'Auto' }, ...[...IN_BAG, ...OWN_IN_BAG].map(v => ({ value: v, label: BAG_NAMES[v] || v }))], onPick: v => { bagCut.forceIn = v; } },
    { id: 'd-play', label: 'Play the loop', type: 'button', text: 'Play', hint: 'A new loaf, then every stage by itself, with the picks above', onClick: () => devPlay() },
    { id: 'd-reel', label: 'Reel of', type: 'choice', display: 'stepper', value: 'after', hint: 'Every cut of one type, one after the other', options: [['spawn', 'Spawn cuts'], ['put', 'Put on bread cuts'], ['lever', 'Cutting cuts'], ['after', 'After cut cuts'], ['tobag', 'Before bag cuts'], ['inbag', 'Put in bag cuts']].map(([value, label]) => ({ value, label })), onPick: v => { DEV.reel = v; } },
    { id: 'd-reel-go', label: 'Play the reel', type: 'button', text: 'Play all', hint: 'Plays each cut of the type above in turn; Reset stops it', onClick: () => devReel() },
    { id: 'az', label: 'Camera turn', type: 'slider', min: -80, max: 80, step: 1, value: CAM.az, group: 'Camera', onInput: v => { CAM.az = v; aim(); } },
    { id: 'el', label: 'Camera height', type: 'slider', min: 2, max: 70, step: 1, value: CAM.el, onInput: v => { CAM.el = v; aim(); } },
    { id: 'dist', label: 'Camera distance', type: 'slider', min: 1.5, max: 8, step: 0.05, value: CAM.dist, onInput: v => { CAM.dist = v; aim(); } },
    { id: 'fov', label: 'Lens', type: 'slider', min: 15, max: 60, step: 1, value: CAM.fov, onInput: v => { CAM.fov = v; aim(); } },
  ],
  keys: [['drag', 'loaf in'], ['pull', 'slice'], ['tap', 'bag'], ['space', 'next']],
  help: [
    ['drag', 'Drag the loaf into the cradle behind the blades'],
    ['click', 'Tap the switch on the lever side to turn the machine on'],
    ['drag', 'Drag the lever down; the cut follows your hand'],
    ['click', 'Green cuts the loaf by itself; red stops the blades'],
    ['click', 'Tap the slices to push them into the bag'],
    ['space', 'Do the next step'],
    ['T', 'Open and close the crumb tray'],
    ['1-0', 'Pick a loaf'],
  ],
} });
const introDone = playIntro({ ready: pageReady() });

export let spots: THREE.Mesh[] = [], prongs: THREE.Group[] = [], bitCoins: THREE.Mesh[] = [];

export const TRAIL_DIR = TRAIL_B.clone().sub(TRAIL_A).normalize(), AXIS_X = new THREE.Vector3(1, 0, 0);
// The docking run: a slow, straight line to the cradle from behind and above.
export const DOCK_A = new THREE.Vector3(-0.25, TOP + 1.0, -2.6), DOCK_DIR = new THREE.Vector3(0.09, -0.36, 0.93).normalize();

export const SOIL = col(0.4, 0.05, 60);

/* ---------- the magic trick ---------- */
export const SMOKE = col(0.94, 0.01, 90), CARD_WHITE = col(0.97, 0.01, 90), CARD_RED = col(0.52, 0.2, 27);

export const panelCams = PANELS.map(() => new THREE.PerspectiveCamera());

/* ---------- crumbs ---------- */
export const CRUMB_PALE = col(0.9, 0.05, 86), CRUMB_BROWN = col(0.55, 0.12, 60), TINT = new THREE.Color();

if (qs.has('review')) import('./review.js').then(({ makeReview }) => makeReview({ id: ID, groups: reviewGroups(), play: reviewPlay, canPlay: canReview, fixed: REVIEW_FIXED }));

/* ---------- pointer ---------- */
export const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(), hit = new THREE.Vector3();
// Where the pointer meets the top of the grains, in the tray's own space. The answer is in hit.
export const bedPlane = new THREE.Plane();
export let lastMove: PointerEvent | null = null;
stage.addEventListener('pointerdown', e => {
  if (!started || grab.kind || e.button > 0) return;
  if (e.target !== vars.renderer.domElement) return;
  const k = pick(e);
  if (!k) return;
  grab.kind = k; grab.id = e.pointerId; grab.x = e.clientX; grab.y = e.clientY; grab.moved = false;
  vars.renderer.domElement.setPointerCapture(e.pointerId);
  if (k === 'lever') {
    // A pull by hand clears a stop.
    if (power.on) S.stop = false;
    grab.lever = true;
    grab.a0 = S.a;
    stage.classList.add('drag');
  } else if (k === 'loaf') {
    // The loaf moves on a plane that faces the camera.
    const at = ray.intersectObject(vars.loaf.group, true)[0].point;
    plane.setFromNormalAndCoplanarPoint(vars.camera.getWorldDirection(V).clone(), at);
    grab.off.copy(vars.loaf.group.position).sub(at);
  } else if (k === 'swirl') {
    grab.stir = trayPoint(e) ? hit.clone() : null;
  }
  wake();
});
stage.addEventListener('pointermove', e => {
  lastMove = e;
  // The eyes follow the pointer; one frame shows the new gaze.
  { const r = stage.getBoundingClientRect(); ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.y = -(((e.clientY - r.top) / r.height) * 2 - 1); if (S.eyes > 0) wake(); }
  if (!grab.kind) { if (started && e.pointerType === 'mouse') hover(e); return; }
  if (e.pointerId !== grab.id) return;
  if (!grab.moved && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < SLOP && grab.kind !== 'lever') return;
  grab.moved = true;
  if (grab.kind === 'lever') {
    // A pull down the screen drives the lever; a camera cut cannot break it.
    // With the power off the lever gives a little and no more.
    if (!S.auto && !S.kick) S.a = Math.min(power.on ? 1 : 0.08, clamp01(grab.a0 + (e.clientY - grab.y) / (vars.H * 0.3)));
  } else if (grab.kind === 'loaf') {
    stage.classList.add('drag');
    cast(e);
    if (ray.ray.intersectPlane(plane, hit)) {
      vars.loaf.group.position.copy(hit).add(grab.off);
      vars.loaf.group.position.y = Math.max(0, vars.loaf.group.position.y);
    }
  } else if (grab.kind === 'swirl') {
    // The finger moves over the grains; each move ploughs them.
    stage.classList.add('drag');
    if (trayPoint(e)) {
      if (grab.stir) vars.tray.stir(hit.x, hit.z, hit.x - grab.stir.x, hit.z - grab.stir.z);
      else grab.stir = new THREE.Vector3();
      grab.stir.copy(hit);
    }
  }
  wake();
});
stage.addEventListener('pointerup', e => release(e, false));
stage.addEventListener('pointercancel', e => release(e, true));
stage.addEventListener('lostpointercapture', e => release(e, true));

/* ---------- frame loop ---------- */
export let visible = true, started = false;

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) wake();
  else { release(null, true); halt(); }
});
onReducedChange(on => { frozen = on; wake(); });
onQuality(() => resize());
new ResizeObserver(() => resize()).observe(stage);
if (qs.has('qa')) globalThis.__slicer = { S, next, reset, run, anim: (v: string) => { animPick = v; }, frame: (now: number) => frame(now), dev: DEV, devPlay: () => devPlay(), devReel: () => devReel(), power: (on: boolean) => setPower(on), green: () => pressGreen(), red: () => pressRed(), pw: power, bagcut: (to: string, into: string) => { bagCut.forceTo = to || ''; bagCut.forceIn = into || ''; }, bread: (id: LoafKind) => pickBread(id), skip: skipAhead, review: { groups: reviewGroups, play: reviewPlay }, arrive: (n: string | number) => { arrivePick = String(n); pickBread(ORDER[vars.breadAt]); }, card: (words: [string, string], style?: string) => showCard(words, style), shot: cam, lock: (n: string) => { lockShot = n; if (SHOTS[n]) cutTo(n); }, get started() { return started; }, get raf() { return vars.raf; }, get tweens() { return tweens.length; }, cam: () => vars.camera, loaf: () => vars.loaf, lever: () => vars.lever };

mark('build');
try {
  build();
  vars.loaf.group.position.copy(REST);
  resize();
  place();
  render();
  await vars.renderer.compileAsync(vars.scene, vars.camera);
  render();
  vars.renderer.domElement.classList.add('on');
  mark('first-frame');
  await introDone;
  started = true;
  wake();
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}

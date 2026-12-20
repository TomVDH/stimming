// Soupe Nocturne, the three.js build: the entry point.
import { reduced, pageReady, stage as mark } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { createBar, HEAT0 } from './ui/bar.ts';
import { createBodies, type World } from './sim/bodies.ts';
import { createThingViews } from './scene/things.ts';
import { createPaddle } from './scene/paddle.ts';
import { createSound } from './ui/sound.ts';
import { createActs } from './sim/acts.ts';
import { createPours, LIQ } from './sim/pour.ts';
import { makeBody, type Body } from './sim/bodies.ts';
import { KIND } from './things/kinds.ts';
import { lab as labOf } from './sim/tint.ts';
import { Color, Group, LinearSRGBColorSpace, Vector3 } from 'three/webgpu';
import { createFx } from './scene/fx.ts';
import { createSpatter } from './scene/spatter.ts';
import { createShadows } from './scene/shadows.ts';
import { bakeEnv } from './scene/env.ts';
import { createNight, recipeFor, dayKey } from './sim/night.ts';
import { createNightCard } from './ui/night-card.ts';
import { createSteam } from './scene/steam.ts';
import { createBoil, burst } from './sim/boil.ts';
import { createBubbles } from './scene/bubbles.ts';
import { soupR, tipFrame, POT } from './scene/stage.ts';
import { createView } from './view.ts';
import { createPot } from './scene/pot.ts';
import { createRoom } from './scene/room.ts';
import { createSoup } from './scene/soup.ts';
import { createFire } from './scene/fire.ts';
import { createDye } from './scene/dye.ts';
import { createRipples, type Imp } from './scene/ripples.ts';
import { createFluid } from './sim/fluid.ts';
import { createConvection } from './sim/convection.ts';
import { spikes } from './spikes.ts';
import { createBoilover } from './sim/boilover.ts';
import { createOverflow } from './scene/overflow.ts';
import { createResidue } from './scene/residue.ts';
import { createGarnish } from './scene/garnish.ts';
import { createVortex } from './sim/vortex.ts';
import { createTint, BROTH } from './sim/tint.ts';
import { createDrain } from './sim/drain.ts';
import { createTip, TIP } from './sim/tip.ts';
import { createStream } from './scene/stream.ts';
import { createInput } from './input.ts';
import { labLin } from './color.ts';

import { runGallery } from './gallery.ts';

// The intro plays on the full page; it holds until the first frame.
if (document.querySelector('.intro')) playIntro({ ready: pageReady(9000) });
mark('build');

if (new URLSearchParams(location.search).has('things')) await runGallery(document.getElementById('view') as HTMLCanvasElement);
else await runToy();

async function runToy() {
// The bar's handlers bind once the scene stands.
const H = { down() {}, up() {}, clear() {}, reset() {}, onHeat(_v: number) {}, pick: 'mix', heat: HEAT0 };
const ui = createBar({ clear: () => H.clear(), reset: () => H.reset(), pick: v => { H.pick = v; }, heat: v => { H.heat = v; H.onHeat(v); } });

try {
  const view = await createView(document.getElementById('view') as HTMLCanvasElement);
  const pot = createPot();
  const room = createRoom(view.scene);
  // The tip turns the pot about its front feet; the soup and its things move with the belly's centre.
  const potPivot = new Group(), soupFrame = new Group();
  potPivot.position.set(0, POT.GROUND + 0.04 - POT.LEG_R, 0.97 * Math.sin(0.5236));
  pot.group.position.copy(potPivot.position).negate();
  potPivot.add(pot.group);
  view.scene.add(room, potPivot, soupFrame);
  // PBR surfaces mirror today's room.
  await bakeEnv(view.renderer, view.scene);
  const fire = createFire(view.renderer);
  pot.setFire(fire.solver.dye(), fire.light().r, H.heat);
  view.scene.add(fire.mesh);
  const fireLight = view.scene.getObjectByName('fireLight') as import('three/webgpu').PointLight;
  const fluid = createFluid(), tint = createTint(), drain = createDrain(), tip = createTip(), stream = createStream();
  const roll = spikes.roll ? createConvection(H.heat) : null;
  const boilover = spikes.boil ? createBoilover() : null;
  const vortex = spikes.vortex ? createVortex() : null;
  let whirl = 0;
  const overflow = spikes.boil ? createOverflow() : null;
  if (overflow) view.scene.add(overflow.mesh);
  const residue = spikes.residue ? createResidue() : null;
  if (residue) pot.group.add(residue.mesh);
  view.scene.add(stream.mesh);
  let tipMin = 0, douse = 0;
  // The pot is busy throwing out: drained or tipped.
  const out = () => drain.active || tip.active;
  const dye = createDye(view.renderer), ripples = createRipples(view.renderer);
  await fire.compile();
  await dye.compile();
  await ripples.compile();
  dye.fill();
  ripples.clear();
  const soup = createSoup(dye, ripples);
  soupFrame.add(soup.mesh);

  // The soup each frame: the hand stirs, the flow moves, the colour and the waves follow.
  const imps: Imp[] = [];
  let level = 0, time = 0, spin = 0, relaxT = 0, splashAt = -9;
  const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
  // Pot-wide state the odd things change: the moons' tilt, the hole's dip, the clock's pace, the frost.
  const odd = { tide: [0, 0] as [number, number], hole: [0, 0, 0, 1] as [number, number, number, number], pace: 1, frost: null as unknown };
  const fx = createFx(view.scene);
  // Drops that land on the rim leave spots that dry to a crust.
  const spatter = createSpatter();
  fx.onRim = (x, y, z, r, col) => spatter.add(x, y, z, r, col);
  const pours = createPours();
  let sound: ReturnType<typeof createSound> | null = null;
  let input: ReturnType<typeof createInput> | null = null;
  const wake = () => { splashAt = time; };
  const dropCol = (lch: [number, number, number] | null | undefined) => (lch ? new Color().setRGB(...labLin(labOf(lch)), LinearSRGBColorSpace) : null);
  const acts = createActs({
    sound: (name, ...args) => (sound as unknown as Record<string, (...a: unknown[]) => void> | null)?.[name]?.(...args),
    flash: (x, y, z, w, col, dur, reach) => { fx.flash(x, y, z, w, col, dur, reach); wake(); },
    bolt: (x, z) => { const rs = soupR(level); fx.flash(x * rs, level + 0.3, z * rs, 2, [0.6, 0.8, 1.4], 0.25, 1.2); imps.push([x, z, 0.1, -0.01]); wake(); },
    drop: (x, y, z, vx, vy, vz, r, col) => fx.drop(x, y, z, vx, vy, vz, r, col ? new Color().setRGB(col[0], col[1], col[2], LinearSRGBColorSpace) : null),
    puff: () => {},
    wake,
    setFire: v => { H.heat = v; ui?.slider?.set?.(v); },
    getFire: () => H.heat,
    timeScale: k => { odd.pace = k; },
    tide: (x, z) => { odd.tide = [x, z]; },
    frost: f => { odd.frost = f; },
    holeDip: (x, z, d, r) => { odd.hole = [x, z, d, r]; },
    spoon: () => input?.spoon ?? { on: false, x: 0, z: 0, vx: 0, vz: 0, lift: 1 },
    hand: () => null,
    camPos: () => [view.camera.position.x, view.camera.position.y, view.camera.position.z],
    grid: () => ({ u: fluid.fu, v: fluid.fv, mask: fluid.mask }),
  });
  const bodies = createBodies(acts), views = createThingViews(soupFrame);
  const seeds = spikes.cook ? createGarnish() : null;
  const threads = spikes.cook ? createGarnish(true) : null;
  if (threads) soupFrame.add(threads.mesh);
  if (seeds) soupFrame.add(seeds.mesh);
  // The surface under a world point, as surfY in index.html: the level, the stir's dip and funnel,
  // the moons' tilt and the hole's dip. The soup's mesh uses the same terms.
  const surfAt = (x: number, z: number) => {
    const rs = soupR(level), r = Math.min(Math.hypot(x, z) / rs, 1), w2 = fluid.omega * fluid.omega;
    const dip = Math.min(w2 / 44, 0.2), funnel = Math.min(w2 * 0.006, 0.1) + whirl * 0.53;
    const [hx, hz, hd, hr] = odd.hole, dx = x - hx, dz = z - hz;
    return level + dip * (r * r - 0.5) - funnel * (1 / (1 + r * r * 14) - 0.19) + odd.tide[0] * x + odd.tide[1] * z
      - (hd > 0 ? hd * Math.exp(-(dx * dx + dz * dz) / (hr * hr)) : 0);
  };
  // The world the bodies read each step.
  const world: World = {
    cookFX: spikes.cook,
    rs: soupR(0), level: 0, surfY: surfAt, flow: (x, z) => fluid.sample(x, z), spinAt: (x, z) => fluid.spinAt(x, z),
    omega: 0, heat: H.heat, draining: false, reduced: reduced(), emit: e => tint.emit(e), imps,
    drop: (x, y, z, vx, vy, vz, r) => fx.drop(x, y, z, vx, vy, vz, r),
  };
  const pourWorld = () => ({
    cookFX: spikes.cook, sprinkle: threads?.sprinkle,
    rs: world.rs, level, reduced: reduced(), flow: world.flow, emit: world.emit, imps,
    drop: (x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number, col: [number, number, number]) => fx.drop(x, y, z, vx, vy, vz, r, dropCol(col)),
    sound: (kind: string, x: number) => sound?.pourSound(kind, x),
  });
  // Any throws the old round in turn; the rest throw the one picked; a liquid pours.
  const ORDER = ['fish', 'potato', 'beet', 'leek', 'duck', 'pea', 'garlic', 'boot', 'chilli', 'star', 'tomato', 'noodles', 'mushroom', 'bay', 'carrot', 'onion'];
  let next = 0;
  // A toss starts below the screen's bottom edge and lobs up high.
  const ray = new Vector3();
  const tossFrom = () => {
    const c = view.camera.position;
    ray.set(rand(-0.3, 0.3), -1.15, 0.5).unproject(view.camera).sub(c).normalize();
    return [c.x + ray.x * 4.6, c.y + ray.y * 4.6, c.z + ray.z * 4.6];
  };
  const TOSS = { dur: 0.95, arc: 1.7 };
  const throwAt = (x: number, z: number, toss = false) => {
    if (out()) return;
    if (LIQ[H.pick]) { pours.start(H.pick, x, z, null, pourWorld()); wake(); return; }
    const kind = H.pick === 'mix' ? ORDER[next] : H.pick;
    if (H.pick === 'mix') next = (next + 1) % ORDER.length;
    const o = toss ? { ...TOSS, start: tossFrom() } : {};
    // A handful: seven peas land in a small scatter.
    if (kind === 'pea') for (let i = 0; i < 7; i++) bodies.throwIn('pea', x + rand(-0.12, 0.12), z + rand(-0.12, 0.12), world, i * 0.035, o);
    else bodies.throwIn(kind, x, z, world, 0, o);
    sound?.throwSound(toss ? TOSS.dur : 0.3);
    wake();
  };
  // The thing under a soup point: the nearest one whose outline holds it.
  const thingAt = (x: number, z: number) => {
    const rs = soupR(level);
    let best: Body | null = null, bd = 1e9;
    for (const b of bodies.list) {
      if (b.fly || b.gone || b.hop) continue;
      const d = Math.hypot(b.x - x, b.z - z) * rs;
      if (d < Math.max(b.rad, 0.07) * 1.2 && d < bd) { bd = d; best = b; }
    }
    return best;
  };
  // A tap on a thing: its own act first (a candle goes out, a frog kicks, a toadstool bursts),
  // then it is pushed under, rocks, and splashes, as dunk in index.html.
  const tap = (b: Body) => {
    if (acts.tap(b, world, bodies)) return;
    b.vy -= 0.9 + 0.8 * Math.min(1, Math.max(0, b.K.sq + 0.1));
    b.pitchV += rand(-6, 6); b.rollV += rand(-6, 6);
    const rs = soupR(level);
    imps.push([b.x, b.z, 0.06 + b.rad / rs * 0.5, -0.02]);
    for (let i = 0; i < 5 && !reduced(); i++) {
      const a = rand(0, Math.PI * 2);
      fx.drop(b.x * rs + Math.cos(a) * 0.05, b.y, b.z * rs + Math.sin(a) * 0.05, Math.cos(a) * 0.5, rand(1.2, 2), Math.sin(a) * 0.5, rand(0.01, 0.018));
    }
    wake();
    sound?.plopSound(b);
  };
  input = createInput(view.renderer.domElement, view.camera, {
    fluid, tint, imps, level: () => level, draining: () => out(), reduced, thingAt, tap, throwAt,
    pour: (x, z, held) => (LIQ[H.pick] ? pours.start(H.pick, x, z, held, pourWorld()) : null),
    drop: (x, y, z, vx, vy, vz, r) => fx.drop(x, y, z, vx, vy, vz, r),
    clink: (f, x) => sound?.clinkSound(f, x),
    wake,
    ladle: (cx, cy) => {
      const r = view.renderer.domElement.getBoundingClientRect();
      return paddle.hit(cx, cy, v => { const q = ray.copy(v).project(view.camera); return [r.left + (q.x * 0.5 + 0.5) * r.width, r.top + (0.5 - q.y * 0.5) * r.height]; });
    },
  });
  // The opening pot: a carrot and an onion that have sat a while, with a first wash of their colour.
  const starter = () => {
    bodies.list.length = 0;
    const pick = spikes.ingredient;
    if (Object.hasOwn(LIQ, pick)) {
      H.pick = pick;
      ui?.choice?.set?.(pick);
      pours.start(pick, 0, 0.06, null, pourWorld());
      return;
    }
    if (Object.hasOwn(KIND, pick) && KIND[pick].label) {
      const b = makeBody(pick, 0, 0.06);
      b.yaw = pick === 'frog' ? -1.15 : 0.24;
      bodies.list.push(b);
      H.pick = pick;
      ui?.choice?.set?.(pick);
      return;
    }
    const c = makeBody('carrot', -0.3, 0.12, { cook: 0.22 }), o = makeBody('onion', 0.32, -0.22, { cook: 0.18 });
    c.yaw = 0.5; o.yaw = 2.4;
    bodies.list.push(c, o);
    tint.emit({ x: -0.3, z: 0.12, r: 0.3, mass: 0.12, tint: KIND.carrot.tint, type: 0 });
    tint.emit({ x: 0.32, z: -0.22, r: 0.3, mass: 0.08, tint: KIND.onion.tint, type: 0 });
  };
  // Throw out tips the pot; reduced motion keeps the quiet drain.
  const throwOut = () => {
    if (out()) return;
    input?.lift();
    if (residue && !reduced()) {
      const m = tint.mean();
      residue.start(labLin([m[0] / m[3], m[1] / m[3], m[2] / m[3]]), tint.thick());
    }
    if (reduced()) { drain.start(); fluid.spinUp(2.2); sound?.drainSound(); return; }
    tipMin = 0; tip.start(); input?.away(true); sound?.tipSound();
  };
  // Ingredients: a press tosses one; held, one more every quarter second.
  const toss = () => { const [x, z] = bodies.freeSpot(); throwAt(x, z, true); };
  let tossTimer = 0;
  H.down = () => { toss(); clearInterval(tossTimer); if (!LIQ[H.pick]) tossTimer = setInterval(toss, 250) as unknown as number; };
  H.up = () => { clearInterval(tossTimer); tossTimer = 0; };
  // T throws the pick in; held, one more every quarter second.
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 't' || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if ((e.target as Element | null)?.closest?.('input, textarea, select, [contenteditable]')) return;
    H.down();
  });
  addEventListener('keyup', e => { if (e.key.toLowerCase() === 't') H.up(); });
  addEventListener('blur', () => H.up());
  H.clear = throwOut;
  // Reset: the opening pot, fresh broth, the heat at its start, Any picked, the odd things undone.
  H.reset = () => {
    drain.cancel(); tip.cancel(); tipMin = 0; douse = 0;
    level = 0;
    fluid.clear(); dye.fill(); ripples.clear(); tint.reset(); pours.clear(); fx.clear(); spatter.clear(); boil.clear();
    acts.reset();
    odd.tide = [0, 0]; odd.hole = [0, 0, 0, 1]; odd.pace = 1; odd.frost = null;
    next = 0; H.pick = 'mix'; ui?.choice?.set?.('mix');
    H.heat = HEAT0; ui?.slider?.set?.(HEAT0);
    roll?.reset(HEAT0);
    boilover?.reset();
    seeds?.clear();
    threads?.clear();
    if (residue) residue.mesh.visible = false;
    vortex?.reset();
    whirl = 0;
    starter();
    wake();
  };
  views.warm(ORDER);
  sound = createSound({ fire: () => H.heat, omega: () => fluid.omega, spoonX: () => input!.spoon.x, simmer: () => ui?.setting?.('simmer')?.value ?? true, thick: () => tint.thick() });
  bodies.onSplash = b => { sound?.plopSound(b); wake(); };
  bodies.onSeeds = b => seeds?.release(b);
  bodies.onBreak = b => {
    if (seeds && b.kind === 'tomato' && !reduced() && !out()) {
      seeds.release(b);
      steam.puff(b.x, b.z, 0.26);
    }
    sound?.breakSound(b);
    wake();
  };
  H.onHeat = v => { sound?.fireSound(v); wake(); };
  // The boil: plumes that wander, bubbles that rise and burst; and the steam over it all.
  const boil = createBoil(), bubbles = createBubbles(), steam = createSteam();
  const shadows = createShadows();
  view.scene.add(steam.mesh);
  soupFrame.add(bubbles.mesh, shadows.mesh);
  if (!roll) world.plumes = boil.plumes;
  // Soup of the Night: tonight's recipe, its card, and whether it is made already.
  const today = dayKey(new Date()), NIGHT_KEY = 'cauldron.night';
  let servedOn = '';
  try { servedOn = localStorage.getItem(NIGHT_KEY) ?? ''; } catch { /* Storage may be off. */ }
  const night = createNight(recipeFor(new Date()), servedOn === today);
  const card = createNightCard(document.getElementById('stage')!, night.recipe, night.served);
  // The reveal: the broth turns the recipe's colour, a light runs round the rim, the steam spirals.
  let reveal = -1;
  const paddle = createPaddle();
  view.scene.add(paddle.group);
  starter();
  // A hidden page rests its sound.
  view.onShow(on => { if (!on) sound?.kit?.rest?.(() => true); });
  // Busy: a hand at work, a drain, a recent splash, a pour, a thing in the air, a hole, a flash, a spin.
  const busy = () => !!input?.busy || out() || time - splashAt < 1.5 || pours.list.length > 0 || fx.busy
    || bodies.list.some(b => b.fly || b.hop || b.lev || b.K.air || b.kind === 'hole') || !!odd.frost || Math.abs(fluid.omega) > 0.08 || fluid.energy > 0.004;
  view.setGate(busy);

  view.onFrame(dt0 => {
    // A slow clock slows the whole pot.
    const dt = dt0 * odd.pace;
    time += dt;
    // Soup on the coals damps the flames for a moment.
    fire.setHeat(H.heat * (1 - 0.65 * douse));
    fire.step(dt);
    fireLight.color.copy(fire.light());
    view.post?.setFlick(fire.light().r);
    pot.setFire(fire.solver.dye(), fire.light().r, H.heat);
    room.setFire(fire.solver.dye(), fire.light().r);
    // The drain runs the level down, refills fresh broth, and runs it back up.
    const ts = tip.step(dt), dr = drain.step(dt), tf = tipFrame(ts.angle);
    potPivot.rotation.x = ts.angle;
    soupFrame.position.set(...tf.shift);
    soup.setTip(tf.shift, tf.rimC, tf.up);
    let d = dr;
    if (ts.active) {
      // Tipped, the soup stands no higher than the front lip; the rest pours out.
      if (ts.angle === 0 && ts.down === 0) level = ts.level;
      else { tipMin = Math.min(tipMin, ts.level, tf.lip[1] - 0.03 - tf.shift[1]); level = tipMin; }
      d = { level, refill: ts.refill, active: true, down: 0 };
      // Things slide to the front and go over the lip with the soup.
      const lean = ts.angle / TIP.angle;
      for (const b of bodies.list) {
        if (b.fly || b.hop || b.lev) continue;
        b.vz += dt * 3 * lean;
        if (lean > 0.6 && b.z > 0.7 && ts.pour > 0.2) bodies.spill(b, [(b.wx ?? 0) * 0.6, POT.GROUND + 0.15 - tf.shift[1], tf.lip[2] + 0.8 + rand(0, 0.4) - tf.shift[2]]);
      }
      if (ts.clank) { sound?.clankSound(); imps.push([0, 0.6, 0.3, -0.01]); }
    } else level = dr.level;
    douse = Math.max(douse - dt * 0.5, ts.pour);
    // The ladle comes back to the rim once the pot stands again.
    if (!ts.active && input!.spoon.away) input!.away(false);
    if (d.refill) { dye.fill(); ripples.clear(); fluid.clear(); tint.reset(); pours.clear(); boil.clear(); bodies.list.length = 0; sound?.fillSound(); }
    // Things sink and fade while the soup runs out.
    if (d.down > 0) for (const b of bodies.list) if (!b.fly) { b.sink += dt * 0.12 * d.down; b.gone = Math.max(b.gone, Math.min(1, Math.max(0, (d.down - 0.5) * 2)) * 0.99 + 1e-3); }
    if (d.active && !d.refill && d.down === 0 && Math.random() < dt * 30) imps.push([rand(-0.3, 0.3), rand(-0.3, 0.3), 0.06, -0.006]);
    input!.frame(dt);
    const T = tint.thick();
    if (vortex) {
      if (d.active || reduced()) vortex.reset();
      const s = input!.spoon;
      const torque = input!.stirring && !d.active && !reduced() ? s.z * s.vx - s.x * s.vz : 0;
      whirl = vortex.step(dt, torque, T);
      world.whirl = whirl;
      if (whirl > 0.005) fluid.wind(dt, whirl, torque);
    }
    if (d.refill) roll?.reset(0);
    const heat = roll?.step(dt, H.heat, T, !reduced() && !d.active, fluid, boil.plumes, imps) ?? H.heat;
    const conv = reduced() || d.active ? 0 : heat;
    const froth = boilover?.step(dt, heat, T, !reduced() && !d.active);
    if (froth) level += froth.rise;
    // The flow steps while anything moves it; at rest it holds still.
    if ((roll && conv >= 0.04) || busy() || fluid.energy > 1e-5) fluid.step(dt, T, roll && !d.active ? roll.drag : 0);
    else { fluid.omega = 0; fluid.energy = 0; }
    spin += fluid.omega * dt;
    // Only a drain evens the pot out; otherwise the streaks keep.
    let relax = 0;
    relaxT += dt;
    if (relaxT > 0.25) { relax = d.active ? 0.25 : 0; relaxT = 0; }
    if (d.down > 0) relax = Math.max(relax, dt * 2.5);
    const stir = Math.min(1, Math.abs(fluid.omega) * 0.35 + (input!.stirring ? 0.4 : 0));
    const mean = d.active ? [BROTH[0], BROTH[1], BROTH[2], 1] : tint.mean();
    world.rs = soupR(level); world.level = level; world.omega = fluid.omega; world.heat = heat; world.draining = d.active; world.reduced = reduced();
    acts.before(dt, world, bodies);
    bodies.step(dt, world);
    seeds?.step(dt, world);
    threads?.step(dt, world);
    pours.step(dt, pourWorld());
    if (night.step(dt, bodies.list, H.heat)) {
      reveal = 0;
      card.stamp();
      try { localStorage.setItem(NIGHT_KEY, today); } catch { /* Storage may be off. */ }
    }
    if (reveal >= 0) {
      const t0 = reveal;
      reveal += dt;
      const rc = night.recipe.color;
      // Over four seconds the colour blooms out from the middle in a slow spiral.
      if (reveal < 4) {
        const a = reveal * 2.4, r = 0.15 + 0.6 * reveal / 4;
        tint.emit({ x: Math.cos(a) * r, z: Math.sin(a) * r, r: 0.28, mass: 0.6 * dt * 6, tint: rc, type: 0 });
      }
      if (!reduced()) {
        // One ring of light round the rim in two seconds.
        if (reveal < 2 && Math.floor(t0 * 10) !== Math.floor(reveal * 10)) {
          const a = reveal / 2 * Math.PI * 2, c = labLin(labOf(rc));
          fx.flash(Math.cos(a) * 1.01, 0.22, Math.sin(a) * 1.01, 1.5, [c[0] * 3, c[1] * 3, c[2] * 3], 0.6, 0.8);
        }
        // The steam rises in one tall spiral.
        if (reveal < 3 && Math.floor(t0 * 8) !== Math.floor(reveal * 8)) {
          const a = reveal * 4, r = 0.5 - 0.15 * reveal;
          steam.puff(Math.cos(a) * r, Math.sin(a) * r, 0.35);
        }
      }
      if (reveal > 4) reveal = -1;
      wake();
    }
    boil.step(dt, { time, heat, rolling: !!roll, thick: T, rs: world.rs, draining: d.active, reduced: reduced(),
      frost: odd.frost as never, flow: world.flow, emit: world.emit, imps,
      pop: b => {
        burst(b, { rs: world.rs, reduced: reduced(), surfY: surfAt, drop: (x, y, z, vx, vy, vz, r) => fx.drop(x, y, z, vx, vy, vz, r), bodies: bodies.list });
        sound?.popSound(b);
        if (!reduced() && Math.random() < 0.3) steam.puff(b.x, b.z, 0.2);
      } });
    const m = tint.mean(), soupLin = labLin([m[0] / m[3], m[1] / m[3], m[2] / m[3]]);
    views.update(bodies, world.rs, level, soupLin, dt, world, input!.spoon);
    paddle.update(input!.spoon, world.rs, surfAt);
    sound?.sync();
    sound?.bedSound(dt);
    if (input!.stirring) sound?.stirSound(Math.hypot(input!.spoon.vx, input!.spoon.vz), Math.hypot(input!.spoon.x, input!.spoon.z));
    fx.step(dt, level, (x, z) => [x / world.rs, z / world.rs], imps, new Color().setRGB(soupLin[0], soupLin[1], soupLin[2], LinearSRGBColorSpace));
    dye.step(dt, time, { conv, stir, relax, mean, lumps: tint.take(16), fluid, plumes: boil.plumes, heat: roll ? 0 : heat });
    ripples.step(dt, time, conv, imps, dye.dye(), boil.plumes);
    shadows.update(bodies.list.filter(b => b.fly && !b.K.air).map(b => ({ x: b.fly!.end[0], y: world.surfY(b.fly!.end[0], b.fly!.end[2]), z: b.fly!.end[2], r: b.rad * 0.9, t: b.fly!.t })));
    bubbles.update(boil.bubbles, world.rs, surfAt, new Color().setRGB(soupLin[0], soupLin[1], soupLin[2], LinearSRGBColorSpace), fire.light().r);
    // Wind rises with the fire past 0.55: slow swings and short gusts lean the steam.
    const gk = reduced() ? 0 : Math.min(1, Math.max(0, (heat - 0.55) / 0.45)) ** 2 * 2.4;
    const ga = Math.sin(time * 0.31) * 1.3 + Math.sin(time * 0.77 + 2) * 0.6, gg = Math.max(0, Math.sin(time * 1.9) * Math.sin(time * 0.53 + 1)) * 1.4;
    const gl = 0.25 + 0.35 * heat;
    steam.step(dt);
    steam.update({ time, level, heat, swirl: spin * 0.5, lean: [gk * Math.cos(ga) * (0.6 + gg) * 0.08, gk * Math.sin(ga) * (0.6 + gg) * 0.6 * 0.08],
      hand: null, glow: [soupLin[0] * gl, soupLin[1] * gl, soupLin[2] * gl], flick: fire.light().r, reduced: reduced() });
    // The soup's details: rings round floating things, the frost patch, the moonstone's light.
    const rs = world.rs, sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const things = bodies.list.filter(b => !b.fly).map(b => { const p = bodies.pose(b, rs); return [p.x, p.z, b.K.W * p.scale] as const; });
    const fr = odd.frost as { x: number; z: number; r: number; a: number } | null;
    const st = bodies.list.find(b => b.kind === 'stone' && !b.fly);
    soup.update(level, fluid.omega, fire.light().r, spin, time, odd.tide, odd.hole, heat, {
      foam: froth?.foam,
      whirl,
      things,
      frost: fr ? [fr.x * rs, fr.z * rs, fr.r, fr.a] : null,
      stone: st ? [st.x * rs, st.y, st.z * rs, sm(0, 1.5, st.age) * (st.gone ? 1 - sm(0, 1, st.gone) : 1)] : null,
    });
    spatter.step(dt);
    pot.setSpats(spatter.list);
    if (residue && reduced()) residue.mesh.visible = false;
    else residue?.update(dt);
    pot.setSoup(level + tf.shift[1], soupLin);
    if (froth) overflow?.update(froth.spill, soupLin, (x, z) => {
      douse = Math.max(douse, 0.25);
      steam.puff(x, z, 0.55);
      sound?.hissSound(x);
      fx.drop(x, POT.GROUND + 0.05, z, 0, 1.1, 0.3, 0.018);
    });
    stream.update(tf.lip, ts.pour, time, soupLin);
    // The pour hits the coals: splashes and steam.
    if (ts.pour > 0.2 && !reduced()) {
      const e = stream.end;
      if (Math.random() < dt * 40) fx.drop(e[0] + rand(-0.1, 0.1), e[1] + 0.05, e[2] + rand(-0.1, 0.1), rand(-0.7, 0.7), rand(0.8, 2), rand(-0.2, 0.8), rand(0.012, 0.022));
      if (Math.random() < dt * 10) steam.puff(rand(-0.4, 0.4), rand(0.55, 0.9), 0.45);
    }
  });
  // The QA hook: the console reads the view, the fire and the soup from here.
  (window as unknown as { __cauldron: unknown }).__cauldron = { ...view, fire, soup: { fluid, tint, dye, ripples, drain, tip, throwOut }, bodies, views, throwAt, reset: () => H.reset(),
    // QA: tonight's recipe, and the reveal played without saving.
    night, playReveal: () => { reveal = 0; card.stamp(); } };
  let shown = false;
  view.onFrame(() => { if (!shown) { shown = true; mark('first-frame'); } });
  await view.start();
} catch (err) {
  // No WebGPU, no WebGL2 or no float targets: the stage says so.
  console.error(err);
  document.querySelector<HTMLElement>('.stage--cauldron .fail')?.removeAttribute('hidden');
  mark('first-frame');
}
}

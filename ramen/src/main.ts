// Intergalactic Ramen: one bowl of broth with ramen and space toppings.
import { reduced, pageReady, stage as mark } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { createBar, HEAT0, ORDER } from './ui/bar.ts';
import { createView } from './view.ts';
import { createBowl, createRoom } from './scene/bowl.ts';
import { createSoup } from './scene/soup.ts';
import { createThingViews } from './scene/things.ts';
import { soupR } from './scene/stage.ts';
import { createInput } from './input.ts';
import { createBodies, makeBody, type Body, type World } from './sim/bodies.ts';
import { createDye } from './scene/dye.ts';
import { createRipples, type Imp } from './scene/ripples.ts';
import { createFluid } from './sim/fluid.ts';
import { createTint } from './sim/tint.ts';
import { KIND } from './things/kinds.ts';
import { labLin } from './color.ts';

// The intro plays on the full page; it holds until the first frame.
if (document.querySelector('.intro')) playIntro({ ready: pageReady(9000) });
mark('build');

// The bar's handlers bind once the scene stands.
const H = { clear() {}, reset() {}, pick: 'mix', heat: HEAT0 };
const ui = createBar({ clear: () => H.clear(), reset: () => H.reset(), pick: v => { H.pick = v; }, heat: v => { H.heat = v; } });

try {
  const [view, room] = await Promise.all([
    createView(document.getElementById('view') as HTMLCanvasElement), createRoom(),
  ]);
  view.scene.add(room, createBowl().group);
  const fluid = createFluid(), tint = createTint();
  const dye = createDye(view.renderer), ripples = createRipples(view.renderer);
  await dye.compile();
  await ripples.compile();
  dye.fill();
  ripples.clear();
  const soup = createSoup(dye, ripples);
  view.scene.add(soup.mesh);

  const imps: Imp[] = [];
  let time = 0, spin = 0, splashAt = -9, next = 0;
  const level = 0;
  const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
  const wake = () => { splashAt = time; };
  // The surface under a world point: the level and the stir's dip and funnel.
  const surfAt = (x: number, z: number) => {
    const rs = soupR(level), r = Math.min(Math.hypot(x, z) / rs, 1), w2 = fluid.omega * fluid.omega;
    const dip = Math.min(w2 / 44, 0.2), funnel = Math.min(w2 * 0.006, 0.1);
    return level + dip * (r * r - 0.5) - funnel * (1 / (1 + r * r * 14) - 0.19);
  };
  const world: World = {
    rs: soupR(0), level: 0, surfY: surfAt, flow: (x, z) => fluid.sample(x, z), spinAt: (x, z) => fluid.spinAt(x, z),
    omega: 0, heat: H.heat, draining: false, reduced: reduced(), emit: e => tint.emit(e), imps,
  };
  const bodies = createBodies({}), views = createThingViews(view.scene);
  views.warm(ORDER);
  bodies.onSplash = () => wake();
  bodies.onBreak = () => wake();

  const throwAt = (x: number, z: number) => {
    const kind = H.pick === 'mix' ? ORDER[next] : H.pick;
    if (H.pick === 'mix') next = (next + 1) % ORDER.length;
    bodies.throwIn(kind, x, z, world);
    wake();
  };
  // The thing under a broth point: the nearest one whose outline holds it.
  const thingAt = (x: number, z: number) => {
    const rs = soupR(level);
    let best: Body | null = null, bd = 1e9;
    for (const b of bodies.list) {
      if (b.fly || b.gone) continue;
      const d = Math.hypot(b.x - x, b.z - z) * rs;
      if (d < Math.max(b.rad, 0.07) * 1.2 && d < bd) { bd = d; best = b; }
    }
    return best;
  };
  // A tap pushes a thing under; it rocks and rings the broth.
  const tap = (b: Body) => {
    b.vy -= 0.9 + 0.8 * Math.min(1, Math.max(0, b.K.sq + 0.1));
    b.pitchV += rand(-6, 6); b.rollV += rand(-6, 6);
    imps.push([b.x, b.z, 0.06 + b.rad / soupR(level) * 0.5, -0.02]);
    wake();
  };
  const input = createInput(view.renderer.domElement, view.camera, {
    fluid, tint, imps, level: () => level, draining: () => false, reduced, thingAt, tap, throwAt,
    pour: () => null, drop: () => {}, clink: () => {}, wake,
  });
  // Leave a patch of open broth for the first stir.
  const starter = () => {
    bodies.list.length = 0;
    const spots: [string, number, number, number, number][] = [
      ['nori', -0.49, -0.48, 0, 0.55], ['mushroom', -0.04, -0.53, 0.1, -0.4],
      ['gyoza', 0.43, -0.43, 0.2, -0.65], ['moon', 0.69, -0.09, 0, 0],
      ['chashu', -0.57, -0.04, 0.1, 0.32], ['scallions', -0.2, -0.18, 0, 0],
      ['planet', 0.19, -0.03, 0, 0.45], ['comet', 0.54, 0.29, 0, 0.9],
      ['noodles', -0.42, 0.38, 0.2, 0], ['naruto', -0.065, 0.28, 0, -0.34],
      ['egg', 0.19, 0.55, 0.1, 0.22],
    ];
    for (const [k, x, z, cook, yaw] of spots) {
      const b = makeBody(k, x, z, { cook });
      b.yaw = yaw + rand(-0.14, 0.14);
      bodies.list.push(b);
      if (KIND[k].tint) tint.emit({ x, z, r: 0.24, mass: 0.025, tint: KIND[k].tint, type: 0 });
    }
  };
  // Clear empties the bowl and pours fresh broth.
  H.clear = () => {
    input.lift();
    bodies.list.length = 0;
    fluid.clear(); dye.fill(); ripples.clear(); tint.reset();
    wake();
  };
  H.reset = () => {
    H.clear();
    next = 0; H.pick = 'mix'; ui?.choice?.set?.('mix');
    H.heat = HEAT0; ui?.slider?.set?.(HEAT0);
    starter();
  };
  // T adds the pick at a free spot.
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 't' || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if ((e.target as Element | null)?.closest?.('input, textarea, select, [contenteditable]')) return;
    const [x, z] = bodies.freeSpot();
    throwAt(x, z);
  });
  starter();

  // Busy: a hand at work, a recent splash, a thing in the air, a spin.
  const busy = () => input.busy || time - splashAt < 1.5 || bodies.list.some(b => b.fly) || Math.abs(fluid.omega) > 0.08 || fluid.energy > 0.004;
  view.setGate(busy);
  view.onFrame(dt => {
    time += dt;
    input.frame(dt);
    const T = tint.thick();
    if (busy() || fluid.energy > 1e-5) fluid.step(dt, T);
    else { fluid.omega = 0; fluid.energy = 0; }
    spin += fluid.omega * dt;
    // The streaks keep; only a drain evens the broth, and the bowl has none.
    const relax = 0;
    const stir = Math.min(1, Math.abs(fluid.omega) * 0.35 + (input.stirring ? 0.4 : 0));
    const heat = H.heat, conv = reduced() ? 0 : heat;
    world.rs = soupR(level); world.level = level; world.omega = fluid.omega; world.heat = heat; world.reduced = reduced();
    bodies.step(dt, world);
    const m = tint.mean(), soupLin = labLin([m[0] / m[3], m[1] / m[3], m[2] / m[3]]);
    views.update(bodies, world.rs, level, soupLin);
    dye.step(dt, time, { conv, stir, relax, mean: m, lumps: tint.take(16), fluid, plumes: [], heat });
    ripples.step(dt, time, conv, imps, dye.dye(), []);
    const things = bodies.list.filter(b => !b.fly).map(b => { const p = bodies.pose(b, world.rs); return [p.x, p.z, b.K.W * p.scale] as const; });
    soup.update(level, fluid.omega, 0.6, spin, time, [0, 0], [0, 0, 0, 1], heat, { things });
  });
  // The QA hook: the console reads the scene from here.
  (window as unknown as { __ramen: unknown }).__ramen = { view, bodies, views, fluid, tint, throwAt, reset: () => H.reset() };
  let shown = false;
  view.onFrame(() => { if (!shown) { shown = true; mark('first-frame'); } });
  await view.start();
} catch (err) {
  // No WebGPU, no WebGL2 or no float targets: the stage says so.
  console.error(err);
  document.querySelector<HTMLElement>('.stage--ramen .fail')?.removeAttribute('hidden');
  mark('first-frame');
}

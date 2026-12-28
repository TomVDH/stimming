// Source cues for Explosion's manual mode. Both backends use the same clock.
import { shockAt } from '../shared/explosion-drive.js';
import { EXPLOSION_FX, EXPLOSION_KINDS } from '../shared/explosion-fx.js';
import { SHOTS as LAND } from './spikes/explosion-shot.js';
import { LAUNCH, OIL } from './spikes/explosion-directed.js';

// Each cue places a source in metres, for a 70 m reference cell.
const ball = (x, y, radius, extra = {}) => ({ x, y, radius, ...extra });
const ring = (radius, wall, speed, flow, top, crown = 0, flare = 0) => ({ radius, wall, speed, flow, top, crown, flare });
const jet = (speed, radius, tilt = 0, heat = 12, smoke = 7) => ({ speed, radius, tilt, heat, smoke });
const arc = (a, r) => [r * Math.cos(a), r * Math.sin(a)];
const spread = (t, speed = 4) => 1 - Math.exp(-speed * t);
const shot = (label, tip, peak, settings, source, ground = 'land') => ({
  label, tip, peak, source, ground, scale: 1,
  values: { ...EXPLOSION_FX.defaults, depth: 1, fine: 0.52, micro: 0.26, fade: 0.55, life: 11,
    flame: 2, flameAt: 1.25, tongue: 0.8, shock: 0.5, swell: 0.06, light: 0, yaw: 0, pitch: 2, zoom: 1.25, ...settings },
});

/** A cue lasts until the next one replaces it. Empty cues leave the gas to drift. */
export const BURSTS = {
  forks: shot('Split vent', 'Two jets break out at opposite angles.', 3.8,
    { light: 0, zoom: 1.6, turbulence: 32, buoyancy: 13, cooling: 0.16, albedo: 0.38, flameAt: 0.65 },
    t => t < 0.5 ? ball(0, 220, 450) : t < 4.4 ? { jet: jet(780, 250, Math.sin(55 * t) < 0 ? -0.74 : 0.74, 20, 5) } : {}),
  fuse: shot('Running fire', 'A fast front leaves a line of burning gas.', 2.7,
    { light: 2, yaw: -28, power: 0.9, wind: 0.9, buoyancy: 16, cooling: 0.22, turbulence: 125, flame: 3.2 },
    t => t < 3.2 ? ball(-1460 + 915 * t, 140, 380 + 80 * Math.sin(t * 12), { lift: 210, dust: 1.4, ragged: 0.9 }) : {}),
  bloom: shot('Fire wheel', 'A moving flame draws an expanding ring.', 2.1,
    { pitch: 48, zoom: 1.15, light: 1, buoyancy: 4, lobe: 10, shock: 1.3, cooling: 0.23 },
    t => {
      const [x, z] = arc(4.2 * t, 910 + 145 * t);
      return t < 3 ? ball(x, 770, 280, { z, out: 85, ragged: 0.65 }) : {};
    }),
  ladder: shot('Burst ladder', 'Four charges fire in sequence up a vertical line.', 4,
    { light: 2, zoom: 1, buoyancy: 3, cooling: 0.19, swell: 0.02, turbulence: 21, lobe: 14 },
    t => t < 4 && t % 1 < 0.38 ? ball(0, 380 + 1130 * Math.floor(t), 490 + 85 * Math.floor(t), { flat: 1.55, age: t % 1 }) : {}),
  cross: shot('Crossfire', 'Opposing trails collide above the ground.', 2.3,
    { light: 1, cooling: 0.25, weight: 3, albedo: 0.26, shock: 1.2, zoom: 1.45 },
    t => t < 2 ? ball((Math.floor(t * 15) % 2 ? 1 : -1) * (1550 - 775 * t), 260 + 800 * t, 220, { out: 70, heat: 4 })
      : t < 2.7 ? ball(0, 1860, 940 * spread(t - 2, 7) + 180, { age: t - 2, out: 420 }) : {}),
  cluster: shot('Air cluster', 'A high burst scatters into smaller fireballs.', 2.9,
    { light: 0, pitch: 0, zoom: 1.1, cooling: 0.18, turbulence: 55, weight: 6, wind: 0.8 },
    t => {
      if (t < 0.4) return ball(0, 2680, 570, { out: 450 });
      const i = Math.floor((t - 0.4) * 4), [x, y] = arc(i * 2.4, 980 + 160 * (i % 4));
      return i < 10 ? ball(x, 2680 + y, 310 + i * 12, { z: Math.sin(i * 7) * 750, heat: 6, ragged: 0.84 }) : {};
    }),
  spiral: shot('Spiral flare', 'The ignition point corkscrews up through the plume.', 5,
    { light: 2, yaw: 28, zoom: 1.1, cooling: 0.24, buoyancy: 1, turbulence: 16, swell: 0.01, flame: 3.2 },
    t => {
      const [x, z] = arc(t * 3, 310 + 142 * t);
      return t < 5.5 ? ball(x, 160 + 700 * t, 330, { z, out: 85, lift: 40 }) : {};
    }),
  curtain: shot('Water curtain', 'A wide falling wall of spray opens outwards.', 4,
    { pitch: 13, light: 0, flame: 0, albedo: 1.18, weight: 11, turbulence: 118, moist: 0.55, lobe: 11, zoom: 1.15 },
    t => t < 3.8 ? { ring: ring(430 + 150 * t, 210, 760, 11, 30, 0.35, 0.19) } : {}, 'sea'),
  geyser: shot('Steam cannon', 'A narrow steam jet punches through a low mist ring.', 6.8,
    { pitch: 1, light: 0, flame: 0, zoom: 1, albedo: 1.15, boil: 0.8, buoyancy: 24, moist: 0.8, turbulence: 22 },
    t => t < 5 ? { jet: jet(1240 * (1 - t / 9), 315), ring: ring(540 + 130 * t, 280, 105, 4, 5) } : {}, 'sea'),
  skips: shot('Skipping impact', 'Three impacts throw spray along a receding path.', 3.8,
    { pitch: 6, yaw: -10, light: 0, albedo: 1.08, cooling: 0.45, weight: 9, turbulence: 80, zoom: 1.15 },
    t => {
      const i = Math.floor(t / 1.4), age = t % 1.4;
      return i < 3 && age < 1.1 ? ball((i - 1) * 1080, 120, 390, { age, z: 920 - i * 920, heat: 3, lift: 410, ring: ring(200, 175, 930 - i * 175, 10, 22, 0.35) }) : {};
    }, 'sea'),
  canopy: shot('Canopy burst', 'A flattened airburst spreads under a low ceiling.', 4.8,
    { ceiling: 28, lid: 1, moist: 0.7, buoyancy: 23, albedo: 0.9, turbulence: 65, lobe: 26, pitch: 0, shock: 1.6 },
    t => t < 1.5 ? ball(0, 1550, 280 + 1210 * spread(t), { flat: 3.5, out: 520, lift: 0, ragged: 0.15 }) : {}),
  downburst: shot('Downburst', 'A descending core hits the plain and blows dust out.', 3.6,
    { light: 1, buoyancy: 0.2, weight: 12, dust: 1.4, cooling: 0.28, flameAt: 3, pitch: 9, zoom: 1.1 },
    t => t < 2.4 ? ball(0, 3700 - t * 1450, 460, { lift: -780, flat: 0.55, heat: 5 })
      : t < 4.4 ? ball(0, 160, 1050, { age: t - 2.4, flat: 2, heat: 1, out: 650, dust: 4, push: 330 }) : {}),
  fissure: shot('Fissure', 'Separate vents erupt along a fault line.', 4.3,
    { pitch: 5, yaw: 14, light: 0, turbulence: 90, albedo: 0.25, cooling: 0.24, vorticity: 2.8, lobe: 13, flameAt: 0.55, zoom: 1.55 },
    t => {
      const i = Math.floor(t * 15) % 5;
      return t < 6 ? { x: (i - 2) * 640, jet: jet(420 + 490 * Math.sin(i * 2 + t) ** 2, 240, (i - 2) * 0.11, 22, 14) } : {};
    }),
  halo: shot('Dust halo', 'A hollow dust front races over the plain.', 3.1,
    { pitch: 60, yaw: 18, light: 0, flame: 0, dust: 1.35, weight: 6, lobe: 9, buoyancy: 0, shock: 1.8, wind: 1, zoom: 1.1 },
    t => t < 4 ? { ring: ring(1120 + 70 * t, 210, 375, 8, 10), push: 120 } : {}),
  blowout: shot('Well blowout', 'A jet bends sideways after the initial fireball.', 6,
    { light: 0, zoom: 1.3, wind: 1, albedo: 0.13, tongue: 1, turbulence: 110, buoyancy: 22, cooling: 0.21, flame: 3, flameAt: 0.45 },
    t => t < 0.65 ? ball(0, 410, 790, { ragged: 1, dust: 1 }) : t < 14 ? { jet: jet(720, 320, 1.18 * spread(t - 0.65, 0.8), 18, 11) } : {}),
};

// The studies have their own WebGPU stage and clock. Keep their ids distinct
// from the original scenes so the Kind picker can address both versions.
export const STUDIES = {
  astraDesert: { label: 'Desert · Astra', kind: 'desert', scene: LAND.desert, seconds: 30 },
  astraEruption: { label: 'Eruption · Astra', kind: 'eruption', scene: LAND.eruption, seconds: 24 },
  astraOil: { label: 'Oil tank · Astra', kind: 'oil', scene: OIL, seconds: 14 },
  astraLaunch: { label: 'Launch pad · Astra', kind: 'rocket', scene: LAUNCH, seconds: 14 },
};
export const SHOTS = { ...EXPLOSION_KINDS, ...BURSTS, ...STUDIES };

/** Set the current source before ex.step(). Time is in seconds. */
export function feedBurst(ex, v, t) {
  const { G, shock } = ex, cue = BURSTS[v.kind].source(t);
  const { x = 0, y = 0, z = 0, age = t, jet: j, ring: r } = cue;
  const k = 0.5 + 0.72 * v.power, radius = (cue.radius || 1) * k;
  G.uBall.value.set(x, y, z, radius);
  G.uBallK.value.set((cue.out ?? 260) * k, cue.heat ?? 8, 4, cue.radius ? 1 : 0);
  G.uShape.value.set(cue.flat ?? 1, cue.ragged ?? 0.46, cue.lift ?? 90);
  G.uGround.value.set(Math.max(radius * 1.6, r?.radius || 1), 180, cue.dust ?? 0, cue.push ?? 0);
  G.uTube.value.set(r?.radius ?? 1, r?.wall ?? 1, (r?.speed ?? 0) * k, r?.flow ?? 0);
  G.uTubeTop.value = r?.top ?? 5;
  G.uCrown.value = r?.crown ?? 0;
  G.uFlare.value = r?.flare ?? 0;
  const a = j?.tilt ?? 0;
  ex.jet(0, [x, y, z], [Math.sin(a), Math.cos(a), 0], {
    radius: j?.radius ?? 1, length: j ? 470 : 0, speed: (j?.speed ?? 0) * k, heat: j?.heat ?? 0, smoke: j?.smoke ?? 0,
  });
  const hot = (cue.radius ? 1 : j ? 0.6 : 0) * Math.min(v.flame, 1);
  ex.glow([x, y + radius * 0.4, z], hot * k, v.flash * Math.exp(-age * 4) * k);
  const f = shockAt(age, v.power);
  shock.uExFront.value.set(x, y, z, f.radius);
  shock.uExFrontK.value.set(f.shell * v.shock, f.dust * v.shock * (y < 250 ? 0.5 : 0));
}

/** Give manual sources the same step, seek and replay controls as ex.fire(). */
export function shotClock(ex) {
  let manual, age = 0, bank = 0;
  function step(dt) {
    if (manual) { feedBurst(ex, manual, age); age += dt; }
    ex.step(dt);
  }
  return {
    get age() { return manual ? age : ex.age; },
    set(v) { manual = BURSTS[v.kind] ? v : null; ex.set(v); },
    fire(v, y = 0) {
      ex.clear();
      age = bank = 0;
      if (manual) ex.set(v);
      else ex.fire(v.kind, { power: v.power, version: v.version, at: [0, y, 0] });
    },
    step,
    tick(dt) {
      if (!manual) return ex.tick(dt);
      bank = Math.min(bank + dt, 2 / 30);
      while (bank >= 1 / 30) { step(1 / 30); bank -= 1 / 30; }
    },
  };
}

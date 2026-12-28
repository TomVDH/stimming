// One clock drives the sources, ground flows, rocks and view.
import { BILLOWS } from '../../shared/billows-fx.js';
import { kindValues } from '../../shared/explosion-fx.js';
import { shockAt } from '../../shared/explosion-drive.js';

export const STEP = 1 / 20;
export const RIM = 1420;
// At this distance the finer lobes break into speckles.
const detail = { fine: BILLOWS.fine, micro: BILLOWS.micro };
export const SHOTS = {
  desert: {
    end: 38, still: 11, wind: 12,
    marks: { Fireball: 1.5, Rise: 7, Cap: 13, Crown: 26 },
    gas: {
      ...kindValues('desert'), ...detail, lobe: 15, life: 12, depth: 1.12,
      buoyancy: 22, turbulence: 33, vorticity: 1.5, swell: 0.041, cooling: 0.043,
      ceiling: 32, lid: 0.48, boil: 0.82, moist: 0.13, flameAt: 1.45, flame: 1.65,
      tongue: 0.45, albedo: 0.64, extinction: 1.6, nitro: 0.72,
    },
    crown: { wind: 20, turbulence: 12, vorticity: 0.55, boil: 0.32, life: 24 },
    flow: { speed: 125, release: 740, friction: 0.2, height: 115, lobe: 82,
      rise: 4, growth: 0.65, life: 32, colour: 2, density: 0.013, ragged: 90 },
    sun: [-0.83, 0.26, -0.46], direct: [2.65, 1.35, 0.65], fill: [0.16, 0.22, 0.33],
    zenith: [0.012, 0.041, 0.11], middle: [0.085, 0.21, 0.35],
    band: [1.85, 0.69, 0.22], opposite: [0.21, 0.18, 0.22],
  },
  eruption: {
    end: 48, still: 18, wind: 74,
    marks: { Burst: 3, Column: 11, Surge: 21, Drift: 36 },
    gas: {
      ...kindValues('eruption'), ...detail, lobe: 14, depth: 1.18, life: 14,
      buoyancy: 15, turbulence: 72, vorticity: 2.2, swell: 0.045, cooling: 0.085,
      ceiling: 51, lid: 0.55, boil: 0.32, moist: 0, flameAt: 0.9, flame: 2.1,
      albedo: 0.26, extinction: 2.25, weight: 1.6,
    },
    flow: { speed: 113, release: 310, friction: 0.33, height: 300, lobe: 155,
      depth: 1.1, rise: 6, growth: 1.24, life: 70, colour: 0, ragged: 255 },
    sun: [-0.91, 0.39, -0.14], direct: [1.32, 1.23, 1.14], fill: [0.16, 0.23, 0.36],
    zenith: [0.009, 0.023, 0.068], middle: [0.1, 0.2, 0.32],
    band: [0.52, 0.4, 0.39], opposite: [0.16, 0.23, 0.36],
  },
};

export function ease(a, b, t) {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
}

// The wind carries longer-lived folds as the cap settles.
export function desertAt(t, crown = SHOTS.desert.crown) {
  const { gas, wind, marks } = SHOTS.desert;
  const k = ease(marks.Cap, marks.Crown, t);
  const blend = (a, b) => a * (1 - k) + b * k;
  return {
    wind: blend(wind, crown.wind),
    gas: {
      turbulence: blend(gas.turbulence, crown.turbulence),
      vorticity: blend(gas.vorticity, crown.vorticity),
      boil: blend(gas.boil, crown.boil),
      life: blend(gas.life, crown.life),
    },
  };
}

export const desertFlame = flash => SHOTS.desert.gas.flame * (1 + 4 * flash);

// The second pulse breaks out through ash from the first.
export const BURSTS = [0, 4.3, 9.5, 16, 23.4, 31];
export function pulse(t) {
  let k = 0;
  for (const at of BURSTS) {
    if (t >= at) k += Math.exp((at - t) / 1.65) * (at === 0 ? 1.3 : 1);
  }
  return k;
}

// Use the bundle's manual source inputs. No canned shot owns this clock.
export function emit(ex, kind, t, calm) {
  const { G, shock } = ex;
  if (kind === 'desert') {
    const open = 1 - ease(0.38, 0.9, t), spread = 1 - Math.exp(-t * 4.6);
    const stem = ease(0.65, 3, t) * (1 - ease(8, 21, t));
    G.uBall.value.set(0, 240 + 245 * spread, 0, 120 + 540 * spread);
    G.uBallK.value.set(245 - 164 * spread, 8, 4.3, open);
    G.uShape.value.set(1.15, 0.13 * spread, 46);
    G.uGround.value.set(590 + 920 * ease(0, 2, t) - 710 * ease(2, 8, t),
      185, 1.25 * (1 - ease(1.5, 8, t)) + 0.6 * stem, 140 * Math.exp(-t / 1.25) - 46 * stem);
    ex.jet(0, [0, 35, 0], [0.06 * Math.sin(t), 1, 0], {
      length: 410 * stem, radius: 295, speed: 128 * stem, smoke: 1.5 * stem, heat: 2.3 * stem,
    });
    const front = shockAt(t, 0.86);
    shock.uExFront.value.set(0, 0, 0, front.radius);
    shock.uExFrontK.value.set(front.shell * 0.58, front.dust * 1.4);
    const flash = (calm ? 0 : 1) * Math.exp(-t / 0.56);
    const core = 405 + 2410 * (1 - Math.exp(-t / 11));
    ex.glow([0, core, 0], 4.6 * Math.exp(-t / 7.5), flash, [1, 0.85, 0.57]);
    if (t < SHOTS.desert.marks.Cap) ex.set({ flame: desertFlame(flash) });
  } else {
    const k = pulse(t), feed = 1 - ease(29, 40, t);
    const x = 0.34 * Math.sin(t * 0.81) + 0.095, z = 0.14 * Math.cos(t * 1.12);
    ex.jet(0, [x * 370, RIM - 55, z * 320], [x, Math.sqrt(1 - x * x - z * z), z], {
      length: (580 + 460 * k) * feed, radius: 242 + 98 * k, speed: (178 + 212 * k) * feed,
      smoke: (5 + 7.4 * k) * feed, heat: (7 + 13 * k) * feed,
    });
    ex.glow([0, RIM + 130 + 225 * k, 0], (1.6 + 2.9 * k) * feed, 0);
  }
}

// Keep the horizon in the shot as the top climbs.
export function framing(kind, t, aspect, fixed) {
  const desert = kind === 'desert';
  const pull = fixed ? 1 : ease(0, 19, t);
  const span = desert ? 2970 + 2960 * pull : 3890 + 3350 * pull;
  return {
    span: span * Math.max(1, (desert ? 0.89 : 0.77) / aspect),
    target: desert ? span * 0.36 : span * 0.37 + 120,
    distance: desert ? 10700 : 11700,
    height: desert ? 440 : 1260,
  };
}

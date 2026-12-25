// Lens flare: an anamorphic streak and ghosts from the impact point.
// The impact's own light colours it, kept warm; scene depth hides it.
// Streak and ghosts are 0 by default, so the frame is unchanged at rest.
import { Fn, If, float, vec2, vec3, exp, dot, min, mix, select, screenUV } from 'three/tsl';
import { fxLook as L } from './fxlook.ts';
import type { F, V2, V3 } from './tsl.ts';
import type { ImpactWash } from './impactwash.ts';

// Depth samples: the source pixel and a ring round it, for soft cover.
// The ring radius is a share of the screen height.
const RING = 0.012;
const SAMPLES = [[0, 0], ...Array.from({ length: 8 }, (_, k) => [Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4)])];
// Ghosts sit on the line from the impact through the screen centre.
// Each: place along the line, radius as a share of the height, brightness.
const GHOSTS = [[0.7, 0.05, 0.9], [1.4, 0.09, 0.6], [2.2, 0.15, 0.4]];
// Gains that lift the flare over a frame the wash already brightens.
const STREAK_GAIN = 4, GHOST_GAIN = 1.5;
// Warmth pulls the colour toward these: deep orange up, cream down.
const ORANGE = vec3(1, 0.42, 0.1), CREAM = vec3(1, 0.93, 0.8);

// Blue never exceeds green; green never exceeds red.
const warm = (c: V3) => {
  const g = min(c.y, c.x);
  return vec3(c.x, g, min(c.z, g));
};

// `wash` holds the impact point, its glow, depth and colour.
// `depthAt(uv)` returns the scene's view z at a screen point.
export function lensFlare(wash: ImpactWash['u'] & { spread?: F }, depthAt: (uv: V2) => F) {
  return Fn(() => {
    const acc = vec3(0, 0, 0).toVar();
    // A uniform branch skips the depth taps while the flare is off.
    const streakOn = L.flare.greaterThan(0).and(wash.streak.greaterThan(0));
    const ghostOn = L.ghosts.greaterThan(0).and(wash.ghost.greaterThan(0));
    If(streakOn.or(ghostOn), () => {
      // A sample nearer than the impact covers it; the share left shows.
      const seen = float(0).toVar();
      const margin = wash.srcZ.abs().mul(0.01).add(2);
      for (const [x, y] of SAMPLES) {
        const uv = wash.pos.add(vec2(x * RING, y * RING).div(vec2(wash.aspect, 1))).clamp(0, 1);
        seen.addAssign(select(depthAt(uv).greaterThan(wash.srcZ.add(margin)), float(0), float(1)));
      }
      // Cover times each part's own envelope strength.
      const cover = seen.div(SAMPLES.length);
      const kStreak = cover.mul(wash.streak), kGhost = cover.mul(wash.ghost);
      const tint = mix(wash.colour, select(L.flareWarmth.greaterThan(0), ORANGE, CREAM), L.flareWarmth.abs().clamp(0, 1));
      const col = warm(tint.max(0));
      const d = screenUV.sub(wash.pos);
      const ax = d.x.mul(wash.aspect), ay = d.y;
      // A thin bright line and a softer sheath round it.
      const line = exp(ay.abs().mul(L.flareThin.negate())).add(exp(ay.abs().mul(L.flareThin.mul(-0.08))).mul(0.3));
      acc.addAssign(col.mul(line).mul(exp(ax.abs().div(L.flareLength).negate())).mul(L.flare.mul(STREAK_GAIN)).mul(kStreak));
      // An optional spread pushes the ghosts further down the line.
      const toCentre = vec2(0.5, 0.5).sub(wash.pos).mul(wash.spread ?? 1);
      for (const [at, size, gain] of GHOSTS) {
        const g = screenUV.sub(wash.pos.add(toCentre.mul(at))).mul(vec2(wash.aspect, 1));
        acc.addAssign(col.mul(exp(dot(g, g).div(-size * size))).mul(L.ghosts.mul(gain * GHOST_GAIN)).mul(kGhost));
      }
    });
    return acc;
  })();
}

// The rushing fog: blown snow that streams through the street, lit by the lamps and the shop.
// shared/fogvolume-tsl.ts draws it; this file gives it the street's light and its walls.
import * as GPU from 'three/webgpu';
import * as TSL from 'three/tsl';
import { makeRushFog, rushPhase, type RushFog } from '../../shared/fogvolume-tsl.js';
import { BODY, RUSH } from '../../shared/fogvolume.js';
import { fxPreset } from '../../shared/fx-presets.js';
import { FRONT, LAMPS } from './measures.ts';
import { BEAMS, LEVEL, SODIUM, TUBES, outside, rgb, round } from './light.ts';
import { ok } from './color.ts';
import type { Sky } from './sky.ts';
import type { View } from './view.ts';
import type { passingLights } from './scene/traffic.ts';

type N = any;
const { If, atan, cos, dot, exp, float, inverseSqrt, max, min, mix, select, sin, smoothstep, sqrt, vec3 } = TSL as unknown as Record<string, N>;

export type Fog = RushFog;
/** The shared module's values for this toy; the storm scales its layers. */
export const RUSHV: Record<string, number> = { ...RUSH, ...BODY, ...fxPreset('depanneur', 'rushfog'), ...fxPreset('depanneur', 'rushbody') };

// A street lamp's cone and reach, as in scene/things.ts.
const CONE = [Math.cos(1.05), Math.cos(1.05 * 0.3)], REACH = 22;
/** How far blown snow throws light forward: a lamp, and a beam from the shop. */
const LOBE = { lamp: 0.55, beam: 0.35 };
/** The fog takes this share of the light on its way, per metre. */
const DIM = { lamp: 0.06, beam: 0.12 };
/** The fog thins to nothing over this distance from a wall, in metres. */
const CLEAR = 1.1;
/**
 * The snow throws light back up. up is the share of a light's candela that the lit patch returns.
 * wide is the patch's radius in metres. The shop's patch lies in front of the door.
 */
const GLOW = { lamp: { up: 0.44, wide: 5 }, shop: { up: 0.38, wide: 5, at: [1.8, 1.8] } } as const;
/** Light that air sends the same way to every side, per steradian. */
const EVERY = 1 / (4 * Math.PI);
/** This far from the corner, the bent air keeps the size of its lumps, in metres. */
const EVEN = 8;

/**
 * The air's path: down the front street, round the shop, up the side street.
 * This is the flow past an outside corner, z to the power 2/3.
 */
const path = (p: N): N => {
  const a = atan(p.z, p.x.negate()).toVar(), turn = select(a.lessThan(0), a.add(Math.PI * 2), a).mul(2 / 3).toVar();
  const far = max(p.x.mul(p.x).add(p.z.mul(p.z)), 0.1).pow(1 / 3).mul(1.5 * EVEN ** (1 / 3)).toVar();
  return vec3(cos(turn).mul(far).negate(), p.y, sin(turn).mul(far));
};

export function createFog(view: View, sky: Sky, car?: ReturnType<typeof passingLights>): Fog {
  const white = ok(0.97, 0.02, 160);
  const light = (p: N, d: N, _t: N, g: N, fine: number) => {
    // A gust holds more of the city's light.
    let sum = sky.murk.mul(min(g, 1.2).mul(0.55).add(1));
    const from = (way: N, k: N, lobe: number) => k.mul(rushPhase(TSL, dot(way, d).negate(), lobe) as N);
    // A lit patch of snow at x, z: its light goes up, strongest straight up.
    const glow = (x: number, z: number, k: N, { up, wide }: { up: number; wide: number }) => {
      const v = p.sub(vec3(x, 0, z)).toVar(), d2 = dot(v, v).add(wide * wide).toVar();
      return k.mul(up * EVERY).mul(LEVEL.snow).mul(max(v.y, 0)).mul(inverseSqrt(d2)).div(d2);
    };
    for (const l of LAMPS) {
      const v = p.sub(vec3(l.x, l.y, l.z)).toVar(), d2 = dot(v, v).toVar(), way = v.mul(inverseSqrt(max(d2, 1e-3)));
      const ends = float(1).sub(d2.mul(d2).div(REACH ** 4)).max(0);
      // The block on the corner stands in the way of the lamp and of its patch.
      const k = rgb(SODIUM, l.k).mul(LEVEL.street).mul(round(p, l)).toVar();
      sum = sum.add(glow(l.x, l.z, k, GLOW.lamp)).add(k.mul(from(way, smoothstep(CONE[0], CONE[1], way.y.negate()).mul(ends.mul(ends)).mul(exp(sqrt(d2).mul(-DIM.lamp))).div(d2.add(0.15)), LOBE.lamp)));
    }
    const shop = rgb(white).mul(LEVEL.shop).mul(TUBES).mul(LEVEL.airGlow).toVar();
    sum = sum.add(glow(GLOW.shop.at[0], GLOW.shop.at[1], shop.mul(BEAMS.reduce((a, b) => a + b.pane.k, 0)), GLOW.shop));
    // The shop's beams light only the near span.
    if (!fine) return sum;
    for (const b of BEAMS) {
      const v = p.sub(vec3(b.from.x, b.from.y, b.from.z)).toVar(), far = sqrt(max(dot(v, v), 1e-3)).toVar(), way = v.div(far);
      // The glass is this far along the ray: the fog starts there.
      const past = max(far.sub(b.pane.from[2]), 0);
      sum = sum.add(shop.mul(b.pane.k).mul(b.air(p)).mul(from(way, exp(past.mul(-DIM.beam)).div(far.mul(far)), LOBE.beam)));
    }
    if (!car) return sum;
    const lit = sum.toVar();
    for (const beam of car.beams) {
      If(beam.power.greaterThan(0), () => {
        const v = p.sub(beam.at).toVar(), d2 = max(dot(v, v), .01).toVar();
        const way = v.mul(inverseSqrt(d2)).toVar();
        const cone = smoothstep(Math.cos(beam.angle), .99, dot(way, beam.way));
        // Keep the unseen lamps out of the picture.
        const k = cone.mul(beam.power).mul(smoothstep(1, 12, d2)).div(d2.add(6));
        lit.addAssign(rgb(beam.color).mul(from(way, k.mul(.32), LOBE.beam)));
      });
    }
    return lit;
  };
  // The density returns to street level beyond the shop's two ends.
  const open = (p: N) => {
    const wall = outside(p).toVar(), past = min(p.x, p.z).negate().sub(FRONT);
    const street = smoothstep(1.6, 6, max(wall, past));
    return smoothstep(0, CLEAR, wall).mul(mix(LEVEL.density, 1, street));
  };
  return makeRushFog(TSL, GPU, view.renderer, view.scene, view.steady, { light, open, path, bake: 32 });
}

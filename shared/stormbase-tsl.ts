// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// The underside of a storm, in km. Pass the result as stormBase to makeCloudDeckTSL.
// One field serves the view, the light probes, the mirror and the shadow.
import { STORMBASE_FX } from './clouds-fx.js';

export function makeStormBase(T, { centre = [0, -4], radius = 1.8 } = {}) {
  const { abs, clamp, cos, dot, exp, length, max, min, mix, sin, smoothstep, uniform, vec2, vec3 } = T;
  const look = { ...STORMBASE_FX.defaults };
  const u = Object.fromEntries(Object.entries(look).map(([k, x]) => [k, uniform(x)]));

  // The updraft holds the centre still. The shoulder turns faster on its inside.
  const wall = (q, turn) => {
    const r = length(q).toVar(), a = turn.sub(r.mul(2.6));
    const skew = dot(q, vec2(cos(a), sin(a))).toVar();
    const edge = r.add(skew.mul(0.16)).add(skew.mul(skew).mul(0.09));
    return smoothstep(0.48, 1.26, edge).oneMinus();
  };
  // A warped horizontal slice, as in Gas giant dive. The width never scales the drop.
  const fold = (xz, offset, t, noise) => {
    const p = xz.div(u.span).toVar(), seed = t.mul(0.0015);
    const w = noise(vec3(p.div(12), seed.add(0.31))).sub(vec2(0.5, 0.45));
    const q = p.add(w.mul(vec2(1.2, 0.75))).toVar();
    const roll = noise(vec3(q.div(vec2(32, 12)), seed.add(0.76))).toVar();
    const lip = noise(vec3(q.div(vec2(5, 2.6)), seed.add(0.12))).toVar();
    const r = length(offset.mul(vec2(0.74, 1))).div(u.span);
    const arc = cos(r.mul(3.6).add(roll.x.mul(4)).add(w.y.mul(1.2)).add(lip.x.mul(0.85)).sub(t.mul(0.053)));
    const crest = smoothstep(-0.8, 1, arc);
    return clamp(crest.sub(0.5).mul(0.92).add(roll.y.sub(0.45).mul(0.9)).add(lip.y.sub(0.45).mul(0.48)), -0.8, 1);
  };
  // Only the thin sunward flank catches light at grazing angles.
  const updraftRim = (q, xr, ray, sun, od, phase) => {
    const radial = q.div(max(length(q), 1e-5)).toVar();
    const view = ray.xz.div(max(length(ray.xz), 1e-5));
    const graze = abs(dot(radial, view)).oneMinus().max(0).toVar();
    const side = smoothstep(-0.1, 0.55, dot(radial, sun.xz));
    const band = smoothstep(0.4, 0.9, xr).mul(smoothstep(1, 1.46, xr).mul(0.68).oneMinus());
    return u.updraftRim.mul(side).mul(graze).mul(graze.mul(0.28).add(0.72)).mul(band)
      .mul(exp(od.mul(-0.42))).mul(min(phase, 2).add(0.65));
  };
  return {
    updraftRim,
    set(next) {
      let changed = false;
      for (const key of Object.keys(look)) if (next[key] !== undefined && look[key] !== next[key]) {
        u[key].value = look[key] = next[key];
        changed = true;
      }
      return changed;
    },
    // Never let a low setting put the ceiling under the camera.
    floor: base => max(0.12, base.sub(max(u.folds, u.wall))),
    height(p, w, t, base, read) {
      const noise = q => read(q).rb;
      const offset = p.xz.sub(vec2(...centre)).toVar();
      const pit = wall(offset.div(radius), t.mul(0.08)).toVar();
      const rolls = fold(w, offset, t, noise).mul(u.folds);
      const drop = rolls.mul(pit.mul(smoothstep(0, 0.06, u.wall)).oneMinus()).add(pit.mul(u.wall));
      return max(0.12, base.sub(drop));
    },
    // A thick low deck hides the bright sky. Keep the edge that faces the sun.
    light(colour, key, sky, slope, sunY, nearBase, open, density, sample) {
      const face = smoothstep(-0.45, 0.75, slope), low = smoothstep(0.05, 0.65, abs(sunY)).oneMinus();
      const rim = key.mul(vec3(1, 0.88, 0.72)).mul(low.mul(0.042).mul(face));
      const edge = rim.add(sky.mul(vec3(0.67, 0.88, 1)).mul(0.22)).mul(face.mul(nearBase).mul(open).mul(u.grazing));
      const depth = smoothstep(0, 0.3, max(u.folds, u.wall)).mul(nearBase).mul(smoothstep(0, 8, density));
      const lit = mix(colour, colour.mul(vec3(0.05, 0.085, 0.16)), min(1, depth)).add(edge);
      if (!sample) return lit;
      const { p, base, ray, sun, od, phase } = sample;
      const q = p.xz.sub(vec2(...centre)), xr = length(q).div(radius);
      // The deck has no funnel. Light only its lowered wall.
      const mask = smoothstep(0, 0.06, u.wall).mul(smoothstep(0, 0.12, base.sub(p.y))).mul(smoothstep(1, 1.6, xr).oneMinus());
      return lit.add(key.mul(0.3).mul(mask).mul(updraftRim(q, xr, ray, sun, od, phase)));
    },
  };
}

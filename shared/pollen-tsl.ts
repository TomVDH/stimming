// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Pollen film on WebGPU: yellow dust that floats on water and that the flow carries. pollen.ts is its WebGL2 half.
// The host owns the water, the flow, the light and a field of three numbers for each place.
// The field holds how far the film moved, in x and y, and how much thicker it is. Rest is 0.
//
//   const P = makePollen(TSL);
//   P.set(values);                                           // the keys of POLLEN_FX
//   const was = texture(field, P.from(uv, flow, size, dt)).xyz;   // the pass that moves the field
//   next = P.carry(was, flow, gather, torn, dt);             // gather: the flow's divergence, torn: splashes, 1/s
//   const f = P.film(at, field, px);                         // the view: x the cover, y the speck's own light
//   water = mix(water, P.color(f.y).mul(light), f.x);
// size is the field's full size, flow its speed, both in units of the scene.
import { POLLEN_COLOURS as C, POLLEN_FX } from './pollen-fx.js';

/** The film's parts as TSL. T is the three/tsl namespace. */
export function makePollen(T, values = {}) {
  const { Fn, abs, clamp, dot, exp, float, floor, fract, length, max, mix, smoothstep, step, uniform, vec2, vec3 } = T;
  const u = Object.fromEntries(Object.entries({ ...POLLEN_FX.defaults, ...values }).map(([k, v]) => [k, uniform(v)]));
  const hash = p => { const q = fract(vec3(p.x, p.y, p.x).mul(0.1031)).toVar(); q.addAssign(dot(q, q.yzx.add(33.33))); return fract(q.x.add(q.y).mul(q.z)); };
  const noise = Fn(([p]) => {
    const i = floor(p).toVar(), t = fract(p).toVar(), k = t.mul(t).mul(t.mul(-2).add(3)).toVar();
    return mix(mix(hash(i), hash(i.add(vec2(1, 0))), k.x), mix(hash(i.add(vec2(0, 1))), hash(i.add(vec2(1, 1))), k.x), k.y);
  }).setLayout({ name: 'plNoise', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });

  // Round specks, one to a cell; more cells hold one where the film is thick. x is the speck, y its tone.
  const specks = (p, thick) => {
    const i = floor(p).toVar(), o = fract(p).sub(0.5).sub(vec2(hash(i.add(3.1)), hash(i.add(7.7))).sub(0.5).mul(0.45)), r = hash(i.add(11.3)).mul(0.2).add(0.28).toVar();
    return vec2(smoothstep(r.mul(0.65), r, length(o)).oneMinus().mul(step(hash(i), thick.mul(1.05).sub(0.02))), hash(i.add(19.9)));
  };

  return {
    u,
    set(v) { for (const k of Object.keys(u)) if (typeof v[k] === 'number') u[k].value = v[k]; },
    /** The place in the field that the film here came from. */
    from: (uv, flow, size, dt) => uv.sub(flow.mul(u.carry).mul(dt).div(size)),
    /** One step of the field at a place. */
    carry(was, flow, gather, torn, dt) {
      const thick = was.z.add(1).mul(exp(clamp(gather.negate().mul(u.carry), -4, 4).mul(dt).sub(torn.mul(dt)))).sub(1);
      return vec3(clamp(was.xy.add(flow.mul(u.carry).mul(dt)), -1, 1), clamp(thick, -1, 1.2)).mul(exp(u.heal.negate().mul(dt)));
    },
    /** The film at a place: x is its cover, y the speck's own light. px is the size of a pixel. */
    film(at, field, px) {
      const x = at.sub(field.xy).toVar(), p = x.div(u.patch).add(31.7).toVar();
      // Slow swirls draw the dust into threads.
      p.addAssign(vec2(noise(p.mul(0.8).add(4.1)), noise(p.mul(0.8).add(17.3))).sub(0.5).mul(1.9));
      p.addAssign(vec2(noise(p.mul(1.9).add(8.6)), noise(p.mul(1.9).add(23.9))).sub(0.5).mul(0.8));
      const thread = abs(noise(p.mul(vec2(1.3, 3.1)).add(2.7)).mul(2).sub(1)).oneMinus(), n = noise(p).mul(0.42).add(noise(p.mul(2.3).add(9.2)).mul(0.16)).add(thread.mul(0.42)), lo = u.cover.oneMinus();
      const thick = clamp(smoothstep(lo.sub(0.12), lo.add(0.62), n).mul(field.z.add(1)), 0, 1).mul(smoothstep(0, 0.08, u.cover)).toVar();
      // Specks smaller than a pixel blend to their mean.
      // The two layers lie at an angle, so their cells draw no grid.
      const turn = (c, s) => vec2(x.x.mul(c).sub(x.y.mul(s)), x.x.mul(s).add(x.y.mul(c)));
      const a = specks(turn(0.878, 0.479).div(u.grain), thick).toVar(), b = specks(turn(0.362, 0.932).div(u.grain.mul(0.62)).add(57.3), thick).toVar(), s = mix(b, a, step(b.x, a.x)).toVar(), bare = smoothstep(0.35, 0.9, px.div(u.grain)).toVar();
      return vec2(mix(max(s.x.mul(s.y.mul(0.4).add(0.6)), thick.mul(0.3)), thick.mul(0.62), bare).mul(u.opacity), mix(float(0.5), s.y, s.x.mul(bare.oneMinus())));
    },
    color: speck => mix(vec3(...C.dark), vec3(...C.light), smoothstep(0.15, 0.75, speck)),
  };
}

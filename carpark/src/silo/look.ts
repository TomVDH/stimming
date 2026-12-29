// The silo's light for the kit: behind the glass, on the street and in the haze.
import { type N, T } from '../gpu.ts';
import { setLook } from '../site.ts';
import { GLASS, PIT, TOP } from './dims.ts';
import { bayAt, floorOf, inside, lampAt, lampLevel, lift, ring, rowAt, toLift, TUBE, wayOf } from './lampmap.ts';

const { clamp, dot, If, length, max, mix, smoothstep, vec3 } = T;
setLook({
  inside: (p: N) => inside(p),
  level: (p: N) => lampLevel(p),
  // The glass keeps the street lamps out.
  outside: (p: N) => smoothstep(GLASS + 0.08, GLASS + 0.16, length(p.xz)),
  air: {
    light: (p, d, { lamp, street }) => {
      const out = vec3(0).toVar(), far = length(p.xz).toVar();
      If(far.greaterThan(GLASS + 0.1), () => { out.assign(street(p, d)); }).Else(() => {
        const down = (q: N, away: N) => mix(0.25, 1, clamp(q.y.div(away).mul(2).add(0.4), 0, 1));
        // The tube of this cell.
        const r = rowAt(p.y).toVar(), { k } = bayAt(p), way = wayOf(k).toVar(), t = clamp(dot(p.xz, way), TUBE.from, TUBE.to).toVar();
        const q = vec3(way.x.mul(t).sub(p.x), floorOf(r).add(TUBE.high).sub(p.y), way.y.mul(t).sub(p.z)).toVar(), away = length(q).toVar();
        const cell = lampAt(r, k).mul(ring(p)).mul(down(q, away)).div(max(away, 0.3));
        // The tube on the lift.
        const l = toLift(p).toVar(), gap = length(l).toVar();
        const own = lift.on.mul(down(l, gap)).div(max(gap, 0.3)).mul(smoothstep(6, 11, gap).oneMinus());
        out.assign(lamp.mul(cell.add(own)).mul(0.079577));
      });
      return out;
    },
    street: { lo: [-GLASS - 11, 0.14, -9], hi: [-GLASS + 0.6, 7, 9] },
    rooms: [{ lo: [-GLASS, PIT, -GLASS], hi: [GLASS, TOP, GLASS], round: true }],
  },
});

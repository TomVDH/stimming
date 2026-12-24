// The Carousel's light for the kit: in the pit, on the streets and in the haze.
import { type N, T } from '../gpu.ts';
import { setLook } from '../site.ts';
import { FACE, HOLE, PIT } from './dims.ts';
import { arcsBy, inside, lampLevel, lift, toLift } from './lampmap.ts';

const { clamp, If, length, max, mix, smoothstep, vec3 } = T;
setLook({
  inside: (p: N) => inside(p),
  level: (p: N) => lampLevel(p),
  // The bridge and the plaza keep the street lamps out of the pit.
  outside: (p: N) => smoothstep(-0.12, 0.02, p.y),
  air: {
    light: (p, d, { lamp, street }) => {
      const out = vec3(0).toVar();
      If(p.y.greaterThan(-0.2), () => { out.assign(street(p, d)); }).Else(() => {
        const down = (q: N, away: N) => mix(0.25, 1, clamp(q.y.div(away).mul(2).add(0.4), 0, 1)), sum = T.float(0).toVar();
        for (const { at, on } of arcsBy(p)) { const q = at.sub(p).toVar(), away = length(q).toVar(); sum.addAssign(on.mul(down(q, away)).div(max(away, 0.4))); }
        // The tube on the lift.
        const l = toLift(p).toVar(), gap = length(l).toVar();
        sum.addAssign(lift.on.mul(down(l, gap)).div(max(gap, 0.4)).mul(smoothstep(3, 7, gap).oneMinus()));
        out.assign(lamp.mul(sum).mul(smoothstep(HOLE - 1, HOLE, length(p.xz)).oneMinus()).mul(0.079577));
      });
      return out;
    },
    street: { lo: [-FACE - 13, 0.14, -9], hi: [-FACE - 0.32, 7, 9] },
    rooms: [{ lo: [-HOLE, PIT, -HOLE], hi: [HOLE, -0.3, HOLE], round: true, open: true }],
  },
});

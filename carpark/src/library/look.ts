// The light under the library for the kit: in the hall, on the streets and in the haze.
import { type N, T } from '../gpu.ts';
import { setLook } from '../site.ts';
import { BACK, EDGE, FACE, floorY, LEVELS, SIDE } from './dims.ts';
import { inHall, inside, lampLevel, tubesBy } from './lampmap.ts';

const { clamp, If, length, max, mix, smoothstep, vec3 } = T;
setLook({
  inside: (p: N) => inside(p),
  level: (p: N) => lampLevel(p),
  // The plaza keeps the street lamps out of the hall.
  outside: (p: N) => smoothstep(-0.12, 0.02, p.y),
  air: {
    light: (p, d, { lamp, street }) => {
      const out = vec3(0).toVar();
      If(p.y.greaterThan(-0.2), () => { out.assign(street(p, d)); }).Else(() => {
        const sum = T.float(0).toVar();
        for (const { at, on } of tubesBy(p)) {
          const q = at.sub(p).toVar(), away = length(q).toVar();
          sum.addAssign(on.mul(mix(0.25, 1, clamp(q.y.div(away).mul(2).add(0.4), 0, 1))).div(max(away, 0.4)));
        }
        out.assign(lamp.mul(sum).mul(inHall(p)).mul(0.079577));
      });
      return out;
    },
    street: { lo: [-FACE - 13, 0.14, -9], hi: [-FACE - 0.32, 7, 9] },
    rooms: [{ lo: [-SIDE, floorY(LEVELS - 1), BACK], hi: [SIDE, -0.3, EDGE[LEVELS - 1]], open: true }],
  },
});

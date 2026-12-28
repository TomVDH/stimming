// The Paternoster's light for the kit: in the cabins, on the streets and in the haze.
import { type N, T } from '../gpu.ts';
import { setLook } from '../site.ts';
import { FACE, loopX, SIDE, TALL } from './dims.ts';
import { cabinsBy, inside, lampLevel, toTube } from './lampmap.ts';

const { abs, clamp, If, length, max, mix, smoothstep, vec3 } = T;
setLook({
  inside,
  level: lampLevel,
  // The doors keep the street lamps out of the garage.
  outside: (p: N) => smoothstep(FACE + 0.24, FACE + 0.29, abs(p.z)),
  air: {
    light: (p, d, { lamp, street }) => {
      const out = vec3(0).toVar(), deep = abs(p.z).toVar();
      If(deep.greaterThan(FACE + 0.3), () => { out.assign(street(p, d)); }).Else(() => {
        const sum = T.float(0).toVar();
        for (const c of cabinsBy(p)) {
          const l = toTube(p, c).toVar(), away = length(l).toVar(), down = mix(0.25, 1, clamp(l.y.div(away).mul(2).add(0.4), 0, 1));
          sum.addAssign(c.z.mul(down).mul(smoothstep(1.2, 2.8, away).oneMinus()).div(max(away, 0.3)));
        }
        out.assign(lamp.mul(sum).mul(smoothstep(FACE - 0.7, FACE, deep).oneMinus()).mul(0.079577));
      });
      return out;
    },
    street: { lo: [loopX(0) - 9, 0.14, FACE + 0.32], hi: [loopX(0) + 9, 7, FACE + 12] },
    rooms: [{ lo: [-SIDE, 0, -FACE], hi: [SIDE, TALL, FACE], open: true }],
  },
});

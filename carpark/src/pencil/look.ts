// The Pencil towers' light for the kit: in the towers, on the streets and in the haze.
import { type N, T } from '../gpu.ts';
import { setLook } from '../site.ts';
import { FACE, FLOORS, roofY, towerX, WIDE } from './dims.ts';
import { inside, lampLevel, lampsBy } from './lampmap.ts';

const { abs, clamp, If, length, max, mix, smoothstep, vec3 } = T;
setLook({
  inside,
  level: lampLevel,
  // The doors keep the street lamps out of the towers.
  outside: (p: N) => smoothstep(FACE + 0.24, FACE + 0.29, abs(p.z)),
  air: {
    light: (p, d, { lamp, street }) => {
      const out = vec3(0).toVar(), deep = abs(p.z).toVar();
      If(deep.greaterThan(FACE + 0.3), () => { out.assign(street(p, d)); }).Else(() => {
        const sum = T.float(0).toVar();
        for (const { to, on } of lampsBy(p)) {
          const away = length(to).toVar();
          sum.addAssign(on.mul(mix(0.25, 1, clamp(to.y.div(away).mul(2).add(0.4), 0, 1))).mul(smoothstep(1.4, 3, away).oneMinus()).div(max(away, 0.3)));
        }
        out.assign(lamp.mul(sum).mul(smoothstep(FACE - 0.5, FACE, deep).oneMinus()).mul(0.079577));
      });
      return out;
    },
    street: { lo: [towerX(0) - 8, 0.14, FACE + 0.32], hi: [towerX(0) + 8, 7, FACE + 12] },
    rooms: FLOORS.map((_, t) => ({ lo: [towerX(t) - WIDE, 0, -FACE] as [number, number, number], hi: [towerX(t) + WIDE, roofY(t), FACE] as [number, number, number], open: true })),
  },
});

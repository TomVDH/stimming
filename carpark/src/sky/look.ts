// The Sky garage's light for the kit: in the rooms, on the streets and in the haze.
import { type N, T } from '../gpu.ts';
import { setLook } from '../site.ts';
import { BASE, FACE, LIFT, ROOF, WALL } from './dims.ts';
import { inside, lampLevel, lampsBy } from './lampmap.ts';

const { abs, clamp, If, length, max, mix, smoothstep, vec3 } = T, SHAFT = [WALL.room, WALL.side];
setLook({
  inside,
  level: lampLevel,
  // The doors keep the street lamps out of the tower.
  outside: (p: N) => smoothstep(FACE + 0.24, FACE + 0.29, abs(p.z)),
  air: {
    light: (p, d, { lamp, street }) => {
      const out = vec3(0).toVar(), deep = abs(p.z).toVar();
      If(deep.greaterThan(FACE + 0.3), () => { out.assign(street(p, d)); }).Else(() => {
        const { to, on } = lampsBy(p)[2], away = length(to).toVar();
        out.assign(lamp.mul(on).mul(mix(0.25, 1, clamp(to.y.div(away).mul(2).add(0.4), 0, 1))).mul(smoothstep(2, 4, away).oneMinus()).div(max(away, 0.4)).mul(0.079577));
      });
      return out;
    },
    street: { lo: [-LIFT - 8, 0.14, FACE + 0.32], hi: [-LIFT + 8, 7, FACE + 12] },
    // Only the shafts hold haze. The rooms stay clear.
    rooms: [-1, 1].map(s => ({ lo: [Math.min(s * SHAFT[0], s * SHAFT[1]), 0, -FACE] as [number, number, number], hi: [Math.max(s * SHAFT[0], s * SHAFT[1]), Math.max(ROOF, BASE), FACE] as [number, number, number], open: true })),
  },
});

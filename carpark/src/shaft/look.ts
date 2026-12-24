// The shafts' light for the kit: underground, on the street and in the haze.
import { type N, T } from '../gpu.ts';
import { setLook } from '../site.ts';
import { CUT, DEEP, INNER, MID } from './dims.ts';
import { floorOf, inside, lampLevel, midAt, rowAt, TUBE } from './lampmap.ts';

const { clamp, If, length, max, mix, smoothstep, step, vec3 } = T;
setLook({
  inside: (p: N) => inside(p),
  level: (p: N) => lampLevel(p),
  // The pavement keeps the street lamps out of the ground.
  outside: (p: N) => smoothstep(-0.12, 0.02, p.y),
  air: {
    light: (p, d, { lamp, street }) => {
      const out = vec3(0).toVar();
      If(p.y.greaterThan(-0.2), () => { out.assign(street(p, d)); }).Else(() => {
        const x = p.x.sub(midAt(p)).toVar(), side = step(0, x).mul(2).sub(1);
        const q = vec3(side.mul(TUBE.out).sub(x), floorOf(rowAt(p.y)).add(TUBE.high).sub(p.y), clamp(p.z, -TUBE.half, TUBE.half).sub(p.z)).toVar(), away = length(q).toVar();
        const down = mix(0.25, 1, clamp(q.y.div(away).mul(2).add(0.4), 0, 1));
        // The light dies out in front of the cut.
        const front = smoothstep(CUT - 1.2, CUT, p.z).oneMinus();
        out.assign(lamp.mul(lampLevel(p)).mul(down).mul(front).div(max(away, 0.3)).mul(0.079577));
      });
      return out;
    },
    street: { lo: [-19, 0.14, -16], hi: [19, 7, -3.2] },
    rooms: MID.map(x => ({ lo: [x - INNER, DEEP, -INNER], hi: [x + INNER, -0.3, CUT] })),
  },
});

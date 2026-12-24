// The barge's light for the kit: in the hull, on the quays and in the haze.
import { type N, T } from '../gpu.ts';
import { setLook } from '../site.ts';
import { BACK, CUT, FLOOR, HALF, QUAY, ROOF } from './dims.ts';
import { lean, toHull } from './hull.ts';
import { inside, lampAt, lampLevel, lampsBy, toTube } from './lampmap.ts';

const { abs, clamp, If, max, mix, smoothstep, step, vec3 } = T;
setLook({
  inside: (p: N) => inside(p),
  level: (p: N) => lampLevel(p),
  // The street lamps stay on the quays, on their water side and on the hull's ends.
  outside: (p: N) => smoothstep(-0.12, 0.02, p.y).mul(step(HALF - 0.03, abs(p.x))),
  lean,
  air: {
    light: (p, d, { lamp, street }) => {
      const out = vec3(0).toVar();
      If(abs(p.x).greaterThan(QUAY), () => { out.assign(street(p, d)); }).Else(() => {
        const q = toHull(p).toVar(), front = smoothstep(CUT - 1.2, CUT, q.z).oneMinus();
        for (const { b, l, k } of lampsBy(q).slice(0, 2)) {
          const to = toTube(q, b, l).toVar(), away = to.length().toVar();
          const down = mix(0.25, 1, clamp(to.y.div(away).mul(2).add(0.4), 0, 1));
          out.addAssign(lamp.mul(lampAt(b, l)).mul(k).mul(down).mul(front).div(max(away, 0.3)).mul(0.079577));
        }
      });
      return out;
    },
    street: { lo: [-QUAY - 11, 0.14, -9], hi: [-QUAY - 0.02, 7, 9] },
    rooms: [{ lo: [-HALF + 0.3, FLOOR, BACK], hi: [HALF - 0.3, ROOF, CUT], open: true }],
  },
});

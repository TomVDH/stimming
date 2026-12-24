// The tower's light for the kit: indoors, on the street and in the haze.
import { type N, T } from '../gpu.ts';
import { setLook } from '../site.ts';
import { B, BAY, F, rowZ, STREET, tall, X0, zf } from './dims.ts';
import { inside, lampLevel, STRIP, stripZ } from './lampmap.ts';

const { abs, clamp, floor, If, length, max, mix, smoothstep, step, vec3 } = T;
setLook({
  inside,
  level: lampLevel,
  // The left wall keeps street light out of the tower.
  outside: (p: N) => smoothstep(X0 - 0.19, X0 - 0.14, p.x).oneMinus(),
  air: {
    light: (p, d, { lamp, street }) => {
      const out = vec3(0).toVar();
      If(p.x.lessThan(X0 - 0.19), () => { out.assign(street(p, d)); }).Else(() => {
        // Inside: the strip of this bay, floor and row.
        const f = clamp(floor(p.y.div(BAY.H)), 0, F - 1), bay = clamp(floor(p.x.sub(X0).div(BAY.L)), 0, B - 1), c = bay.add(0.5).mul(BAY.L).add(X0).toVar();
        const q = vec3(clamp(p.x, c.sub(STRIP.half), c.add(STRIP.half)), f.mul(BAY.H).add(STRIP.high), stripZ(p.z)).sub(p).toVar(), away = length(q).toVar();
        const down = mix(0.25, 1, clamp(q.y.div(away).mul(2).add(0.4), 0, 1));
        // The light dies out in front of each open face.
        const z = abs(p.z).toVar(), front = smoothstep(zf, zf + 1.5, z).oneMinus();
        const side = mix(smoothstep(-X0 - 0.6, -X0 + 0.1, abs(p.x)).oneMinus(), 1, step(z, zf));
        out.assign(lamp.mul(lampLevel(p)).mul(down).mul(front).mul(side).div(max(away, 0.3)).mul(0.079577));
      });
      return out;
    },
    street: { lo: [X0 - 11, STREET, rowZ(0) - 10.5], hi: [X0 - 0.2, 7, rowZ(0) + 9.5] },
    rooms: [{ lo: [X0 - 0.19, 0, -zf - 1.5], hi: [-X0 + 0.1, tall, zf + 1.5] }],
  },
});

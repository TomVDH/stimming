// Load order: station/hall runs first.
import './hall.ts';
import * as THREE from 'three';
import { ROUTE } from '../route/load.ts';
import { platform, solid } from './platform.ts';

// A train shed over a station that ride.json names (sheds): an iron and glass barrel vault.
// After the shed of Antwerpen-Centraal: 185 m long, 66 m across, 44 m high.
// The platform group stands at z = -5.95; every z below is a world z, less that.
export const shed = new THREE.Group();
shed.visible = false;
if ((ROUTE.ride.sheds ?? []).length) {
  platform.add(shed);
  // The vault springs from platform level, as Van Bogaert's section shows; its crest stands 42 m up.
  const PZ = -5.95, ZC = -10, HW = 33, Y0 = -2.2, YS = Y0, HH = 44.2, LEN = 185, BAY = 9.25, SEG = 64;
  const arch = (j: number, inset = 0): [number, number] => {
    const th = Math.PI * j / SEG;
    return [ZC - (HW - inset) * Math.cos(th) - PZ, YS + (HH - inset) * Math.sin(th)];
  };
  // The shell: one arched surface, normals toward the inside.
  {
    const p: number[] = [], n: number[] = [], idx: number[] = [];
    for (let j = 0; j <= SEG; j++) {
      const [z, y] = arch(j), th = Math.PI * j / SEG;
      const nz = Math.cos(th) / HW, ny = -Math.sin(th) / HH, m = Math.hypot(nz, ny);
      for (const x of [-LEN / 2, LEN / 2]) { p.push(x, y, z); n.push(0, ny / m, nz / m); }
      if (j < SEG) { const a = j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(idx);
    const m = solid(/* glsl */`
    // Glass in a red iron grid: purlins round the arch, mullions along it, a rib each bay.
    float th = acos(clamp((${ZC.toFixed(1)} - vP.z) / ${HW.toFixed(1)}, -1.0, 1.0));
    float purl = step(fract(th * 18.0), 0.06);
    float mull = step(fract(x / 1.156), 0.05);
    float rib = step(abs(fract(x / ${BAY} + 0.5) - 0.5) * ${BAY}, 0.3);
    float iron = max(max(purl, rib), mull * 0.8);
    // Restored glass: clear, with a little grime toward the springing.
    float clean = 0.85 + 0.15 * vnoise(vec2(x * 0.08, th * 9.0)) - 0.15 * smoothstep(0.6, 0.1, sin(th));
    alb = mix(vec3(0.05, 0.06, 0.065), IRON, iron);
    glow = skyA(1.0) * 1.05 * clean * (1.0 - iron) * uDay;
    shade = 0.35;
    `, `const vec3 IRON = vec3(0.3, 0.06, 0.05);`);
    m.side = THREE.DoubleSide;
    shed.add(new THREE.Mesh(g, m));
  }
  // The ribs: an open lattice truss at each bay, two curved chords and a zigzag web between them.
  {
    const p: number[] = [], n: number[] = [], idx: number[] = [];
    const quad = (a: number[], b: number[], c: number[], d: number[], nx: number) => {
      const k = p.length / 3;
      p.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) n.push(nx, 0, 0);
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    const DEPTH = 1.8, CH = 0.32, W = 0.35, WEB = 2 * SEG;
    for (let k = 0; k <= LEN / BAY; k++) {
      const x0 = -LEN / 2 + k * BAY;
      for (const sx of [-W, W]) {
        // The chords: the outer one on the glass, the inner one DEPTH metres in.
        for (const ins of [0, DEPTH - CH]) for (let j = 0; j < SEG; j++) {
          const [z0, y0] = arch(j, ins), [z1, y1] = arch(j + 1, ins), [z2, y2] = arch(j + 1, ins + CH), [z3, y3] = arch(j, ins + CH);
          quad([x0 + sx, y0, z0], [x0 + sx, y1, z1], [x0 + sx, y2, z2], [x0 + sx, y3, z3], Math.sign(sx));
        }
        // The web: bars from chord to chord, leaning one way, then the other.
        for (let j = 0; j < WEB; j++) {
          const ja = j * SEG / WEB, jb = (j + 1) * SEG / WEB, up = j % 2 === 0;
          const [za, ya] = arch(ja, up ? CH : DEPTH - CH), [zb, yb] = arch(jb, up ? DEPTH - CH : CH);
          const [zc, yc] = arch(ja + 0.12, up ? CH : DEPTH - CH), [zd, yd] = arch(jb + 0.12, up ? DEPTH - CH : CH);
          quad([x0 + sx, ya, za], [x0 + sx, yb, zb], [x0 + sx, yd, zd], [x0 + sx, yc, zc], Math.sign(sx));
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(idx);
    const m = solid(/* glsl */`
    // Riveted iron in its restored oxblood red, a sheen on the paint.
    alb = vec3(0.3, 0.06, 0.05) * (0.9 + 0.2 * vnoise(vP.yz * 0.7));
    glow = sunC() * uDay * 0.08 * pow(max(dot(reflect(V, N), uSun), 0.0), 12.0);
    shade = 0.55;
    `);
    m.side = THREE.DoubleSide;
    shed.add(new THREE.Mesh(g, m));
  }
  // The gables: a glazed arch at each end, in a square iron grid.
  {
    const p: number[] = [], n: number[] = [], idx: number[] = [];
    for (const x of [-LEN / 2, LEN / 2]) {
      const c = p.length / 3;
      p.push(x, YS, ZC - PZ); n.push(-Math.sign(x), 0, 0);
      for (let j = 0; j <= SEG; j++) { const [z, y] = arch(j); p.push(x, y, z); n.push(-Math.sign(x), 0, 0); if (j < SEG) idx.push(c, c + 1 + j, c + 2 + j); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(idx);
    const m = solid(/* glsl */`
    float grid = max(step(fract(vP.z / 2.2), 0.08), step(fract(vP.y / 2.2), 0.08));
    alb = mix(vec3(0.06, 0.07, 0.07), vec3(0.3, 0.06, 0.05), grid);
    glow = skyA(0.3) * 0.9 * (1.0 - grid) * uDay;
    shade = 0.3;
    `);
    m.side = THREE.DoubleSide;
    shed.add(new THREE.Mesh(g, m));
  }
  // Two more platforms under the vault.
  {
    const hp = solid(/* glsl */`
    alb = vec3(0.3, 0.29, 0.27) * (0.92 + 0.16 * vnoise(vec2(x * 0.5, vP.z)));
    alb = mix(alb, vec3(0.8), smoothstep(0.08, 0.05, abs(abs(fract((vP.z + 3.0) / 14.0) * 14.0 - 4.0) - 3.4)) * step(0.5, N.y));
    shade = 0.4;
    `);
    for (const z of [-19, -33]) shed.add(new THREE.Mesh(new THREE.BoxGeometry(LEN - 12, 0.6, 8).translate(0, -2.2, z - PZ), hp));
  }
  shed.children.forEach(m => { m.frustumCulled = false; });
}

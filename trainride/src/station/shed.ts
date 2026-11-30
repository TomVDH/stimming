// Load order: station/hall runs first.
import './hall.ts';
import * as THREE from 'three';
import { ROUTE } from '../route/load.ts';
import { NL } from '../world/base.ts';
import { OUTU } from '../world/land.ts';
import { HAZE, PBRL } from '../sky/haze.ts';
import { TRAIN } from '../line/train.ts';
import { platform, solid } from './platform.ts';
import { TSIDE } from '../trains/sides.ts';

// A train shed over a station that ride.json names (sheds): an iron and glass barrel vault.
// After the shed of Antwerpen-Centraal: 185 m long, 66 m across, 44 m high.
// The platform group stands at z = -5.95; every z below is a world z, less that.
export const shed = new THREE.Group();
shed.visible = false;
if ((ROUTE.ride.sheds ?? []).length) {
  platform.add(shed);
  const PZ = -5.95, ZC = -10, HW = 33, HH = 44.2, Y0 = -2.2, LEN = 185, BAY = 9.25, SEG = 64;
  const arch = (j: number, inset = 0): [number, number] => {
    const th = Math.PI * j / SEG;
    return [ZC - (HW - inset) * Math.cos(th) - PZ, Y0 + (HH - inset) * Math.sin(th)];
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
    // Glass in an iron grid: purlins round the arch, mullions along it, a rib each bay.
    float th = acos(clamp((${ZC.toFixed(1)} - vP.z) / ${HW.toFixed(1)}, -1.0, 1.0));
    float purl = step(fract(th * 18.0), 0.07);
    float mull = step(fract(x / 1.156), 0.06);
    float rib = step(abs(fract(x / ${BAY} + 0.5) - 0.5) * ${BAY}, 0.35);
    float iron = max(max(purl, rib), mull * 0.8);
    // A century of soot: the glass darkens in patches and toward the springing.
    float soot = 0.55 + 0.45 * vnoise(vec2(x * 0.08, th * 9.0)) - 0.25 * smoothstep(0.9, 0.2, sin(th));
    alb = mix(vec3(0.05, 0.06, 0.06), vec3(0.1, 0.12, 0.11), iron);
    glow = skyA(1.0) * 0.6 * soot * (1.0 - iron) * uDay;
    shade = 0.25;
    `);
    m.side = THREE.DoubleSide;
    shed.add(new THREE.Mesh(g, m));
  }
  // The ribs: a deep iron arch at each bay, seen edge-on as the train passes.
  {
    const p: number[] = [], n: number[] = [], idx: number[] = [];
    for (let k = 0; k <= LEN / BAY; k++) {
      const x0 = -LEN / 2 + k * BAY;
      for (const sx of [-0.3, 0.3]) {
        const b = p.length / 3;
        for (let j = 0; j <= SEG; j++) {
          for (const inset of [0, 1.4]) { const [z, y] = arch(j, inset); p.push(x0 + sx, y, z); n.push(Math.sign(sx), 0, 0); }
          if (j < SEG) { const a = b + j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(idx);
    const m = solid(/* glsl */`
    // Riveted iron, painted a dark green long ago.
    alb = vec3(0.09, 0.115, 0.1) * (0.85 + 0.3 * vnoise(vP.yz * 0.7));
    shade = 0.5;
    `);
    m.side = THREE.DoubleSide;
    shed.add(new THREE.Mesh(g, m));
  }
  // The gables: a glazed arch at each end, in a square iron grid.
  {
    const p: number[] = [], n: number[] = [], idx: number[] = [];
    for (const x of [-LEN / 2, LEN / 2]) {
      const c = p.length / 3;
      p.push(x, Y0, ZC - PZ); n.push(-Math.sign(x), 0, 0);
      for (let j = 0; j <= SEG; j++) { const [z, y] = arch(j); p.push(x, y, z); n.push(-Math.sign(x), 0, 0); if (j < SEG) idx.push(c, c + 1 + j, c + 2 + j); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(idx);
    const m = solid(/* glsl */`
    float grid = max(step(fract(vP.z / 2.2), 0.08), step(fract(vP.y / 2.2), 0.08));
    alb = mix(vec3(0.06, 0.07, 0.07), vec3(0.1, 0.12, 0.11), grid);
    glow = skyA(0.3) * 0.75 * (1.0 - grid) * uDay;
    shade = 0.3;
    `);
    m.side = THREE.DoubleSide;
    shed.add(new THREE.Mesh(g, m));
  }
  // The east wall: warm stone in a row of round-headed arches, one a bay, under the springing.
  {
    const m = solid(/* glsl */`
    float bx = abs(fract(x / ${BAY} + 0.5) - 0.5) * ${BAY}, by = vP.y - ${(Y0 + 1).toFixed(1)};
    float r = 2.6, open = step(bx, r) * step(0.0, by) * step(length(vec2(bx, max(by - 4.0, 0.0))), r);
    alb = mix(vec3(0.42, 0.36, 0.3) * (0.9 + 0.2 * vnoise(vP.xy * 0.5)), vec3(0.03), open);
    glow = HALLC * 0.35 * open * (1.0 - uDay);
    shade = 0.6;
    `);
    shed.add(new THREE.Mesh(new THREE.BoxGeometry(LEN, 9.5, 1.4).translate(0, Y0 + 4.75, ZC - HW - 0.7 - PZ), m));
  }
  // Two more platforms under the vault, and a train waiting between them.
  {
    const hp = solid(/* glsl */`
    alb = vec3(0.3, 0.29, 0.27) * (0.92 + 0.16 * vnoise(vec2(x * 0.5, vP.z)));
    alb = mix(alb, vec3(0.8), smoothstep(0.08, 0.05, abs(abs(fract((vP.z + 3.0) / 14.0) * 14.0 - 4.0) - 3.4)) * step(0.5, N.y));
    shade = 0.4;
    `);
    for (const z of [-19, -33]) shed.add(new THREE.Mesh(new THREE.BoxGeometry(LEN - 12, 0.6, 8).translate(0, -2.2, z - PZ), hp));
    const len = 150, x0 = -80, zt = -26;
    shed.add(new THREE.Mesh(new THREE.PlaneGeometry(len, 6.2).translate(x0 + len / 2, 0.6, zt + 1.45 - PZ), new THREE.ShaderMaterial({
      uniforms: OUTU,
      vertexShader: /* glsl */`
      varying vec3 vW;
      varying float vU;
      void main() {
        vU = uv.x * ${len}.0;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
      fragmentShader: /* glsl */`
      uniform vec4 uLP[${NL}];
      varying vec3 vW;
      varying float vU;
      ${TRAIN}
      ${HAZE}
      ${PBRL}
      ${TSIDE}
      void main() {
        vec4 r = trainSide(vW, vU, ${len}.0, 0.0, 0.7, 0.0);
        if (r.a < 0.5) discard;
        gl_FragColor = vec4(r.rgb, 1.0);
      }`,
    })));
  }
  shed.children.forEach(m => { m.frustumCulled = false; });
}

// Load order: station/hall runs first.
import './hall.ts';
import * as THREE from 'three';
import { ROUTE } from '../route/load.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NL } from '../world/base.ts';
import { OUTU } from '../world/land.ts';
import { HAZE, PBRL } from '../sky/haze.ts';
import { TRAIN } from '../line/train.ts';
import { TSIDE } from '../trains/sides.ts';
import { platform, solid } from './platform.ts';

// A train shed over a station that ride.json names (sheds): an iron and glass barrel vault.
// After the shed of Antwerpen-Centraal: 185 m long, 66 m across, 44 m high.
// The platform group stands at z = -5.95; every z below is a world z, less that.
export const shed = new THREE.Group();
shed.visible = false;
if ((ROUTE.ride.sheds ?? []).length) {
  // The people are Frietkot's flat figures: one source for both toys; a line without a shed never loads them.
  const { FIG_GLSL } = await import('../../../frietkot/figures.js') as { FIG_GLSL: string };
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
  // A busy platform: people waiting, benches, departure boards, a train on the far track.
  // All in the platform group's frame: local z = world z + 5.95; the slab tops out at y = -1.9.
  {
    let seed = 7;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const TOP = -1.9;
    const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const bag = box(0.38, 0.52, 0.22, 0.42, 0.3, 0.05);
    // Small groups along the platforms; fewer close to the window.
    const people: THREE.Matrix4[] = [], bags: THREE.Matrix4[] = [];
    // Half the groups stand near where trains stop, in the window's view; the rest spread down the platform.
    for (let g = 0; g < 44; g++) {
      const far = r() < 0.72;
      const x = g % 2 ? (r() - 0.5) * 170 : (r() - 0.5) * 50, z = far ? -11 - r() * 5 : -6 - r() * 3;
      if (!far && Math.abs(x) < 5) continue;
      const n = 1 + Math.floor(r() * r() * 4);
      for (let k = 0; k < n; k++) {
        const s = 0.92 + r() * 0.14, yaw = (r() - 0.5) * 2.4 + (k ? Math.PI * (r() < 0.5 ? 1 : 0) : 0);
        const m = new THREE.Matrix4().makeRotationY(yaw).scale(new THREE.Vector3(s, s, s)).setPosition(x + (r() - 0.5) * 2.2, TOP, z + (r() - 0.5) * 1.6);
        people.push(m);
        if (r() < 0.3) bags.push(m);
      }
    }
    const inst = (geo: THREE.BufferGeometry, list: THREE.Matrix4[], body: string) => {
      const im = new THREE.InstancedMesh(geo, solid(body), list.length);
      list.forEach((m, i) => im.setMatrixAt(i, m));
      shed.add(im);
    };
    // People: Frietkot's figures on upright cards that turn to the eye, drawn in its ink style.
    // A dark shape with a thin rim of the hall's light: daylight through the glass, lamps at night.
    {
      const n = people.length, pos = new Float32Array(n * 4), vars = new Float32Array(n * 4);
      // Builds and poses for people waiting: average, tall, broad, a child, old with a stick, coat and hat, hood, cap, long hair;
      // free, hands in pockets, arms crossed, a phone at the ear, a coffee.
      const BUILDS = [0, 0, 1, 2, 3, 4, 5, 6, 7, 8], POSES = [0, 1, 1, 2, 3, 3, 4];
      people.forEach((m, i) => {
        const e = m.elements;
        pos.set([e[12], e[13], e[14], Math.hypot(e[0], e[1], e[2])], i * 4);
        vars.set([BUILDS[Math.floor(r() * BUILDS.length)], POSES[Math.floor(r() * POSES.length)], r() * 10, e[0] >= 0 ? 1 : -1], i * 4);
      });
      const geo = new THREE.InstancedBufferGeometry();
      geo.copy(new THREE.PlaneGeometry(1.4, 2.0).translate(0, 1.0, 0) as unknown as THREE.InstancedBufferGeometry);
      geo.instanceCount = n;
      geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(pos, 4));
      geo.setAttribute('aVar', new THREE.InstancedBufferAttribute(vars, 4));
      const mat = new THREE.ShaderMaterial({
        uniforms: OUTU,
        alphaToCoverage: true,
        vertexShader: /* glsl */`
        attribute vec4 aPos, aVar;
        varying vec2 vQ;
        varying vec3 vP;
        varying vec4 vVar;
        void main() {
          vVar = aVar;
          vQ = vec2(position.x * aVar.w, position.y) / aPos.w;
          // Upright cards: they turn to the lens round the vertical only.
          vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
          vec4 w = modelMatrix * vec4(aPos.xyz, 1.0);
          vP = w.xyz + right * position.x + vec3(0.0, position.y, 0.0);
          gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
        }`,
        fragmentShader: /* glsl */`
        uniform float uTime;
        varying vec2 vQ;
        varying vec3 vP;
        varying vec4 vVar;
        ${HAZE}
        ${FIG_GLSL}
        void main() {
          vec2 hand;
          float d = walker(vQ, 0.0, 0.0, 0.0, -1.0, vVar.x, vVar.y, uTime, vVar.z, hand);
          float aa = max(fwidth(d), 0.004);
          float a = smoothstep(aa + 0.008, -aa - 0.008, d);
          if (a < 0.02) discard;
          // The rim catches the hall's light; the body stays dark, a little lighter low down.
          float rim = smoothstep(-0.05, 0.0, d);
          vec3 light = skyA(0.8) * 1.4 * uDay + vec3(1.0, 0.9, 0.76) * 0.35 * (1.0 - uDay);
          // Daylight wants a faint rim; the sky also fills the body a little.
          float rk = mix(0.5, 0.1, uDay);
          vec3 c = vec3(0.012) + light * (0.035 + rk * rim) + skyA(0.5) * 0.05 * uDay + light * 0.03 * (1.0 - smoothstep(0.2, 1.2, vQ.y));
          vec3 V = normalize(vP - cameraPosition);
          gl_FragColor = vec4(mix(c, hazeCol(V, vP), hazeAmt(vP)), a);
        }`,
      });
      const figs = new THREE.Mesh(geo, mat);
      shed.add(figs);
    }
    if (bags.length) inst(bag, bags, `alb = vec3(0.09, 0.1, 0.12); shade = 0.8;`);
    // Benches: a dark seat and back on two legs, every 24 m down each platform.
    const bench: THREE.Matrix4[] = [];
    for (const z of [-7.6, -13.6]) for (let x = -78; x <= 78; x += 24) bench.push(new THREE.Matrix4().setPosition(x + (z < -10 ? 12 : 0), TOP, z));
    inst(mergeGeometries([box(1.8, 0.07, 0.42, 0, 0.45, 0), box(1.8, 0.42, 0.05, 0, 0.75, -0.22), box(0.06, 0.45, 0.4, -0.75, 0.22, 0), box(0.06, 0.45, 0.4, 0.75, 0.22, 0)]), bench,
      `alb = vec3(0.13, 0.15, 0.14); shade = 0.6;`);
    // Departure boards: a dark screen on a post, amber lines of departures, lit day and night.
    const boards: THREE.Matrix4[] = [];
    for (const [x, z] of [[14, -8.6], [-46, -8.6], [-10, -13.2], [52, -13.2]]) boards.push(new THREE.Matrix4().setPosition(x, TOP, z));
    inst(mergeGeometries([box(0.14, 2.6, 0.14, 0, 1.3, -0.1), box(2.6, 1.0, 0.12, 0, 2.95, 0)]), boards, `
      alb = vec3(0.04, 0.045, 0.05);
      // Lines of text: short bars in rows on the screen's face toward the track.
      float row = fract((vP.y - ${(-1.9 + 2.95 - 0.5).toFixed(2)}) * 7.0), col = fract(vP.x * 2.6 + floor(vP.y * 7.0) * 0.37);
      float face = step(0.5, N.z) * step(${(-1.9 + 2.5).toFixed(2)}, vP.y) * step(vP.y, ${(-1.9 + 3.4).toFixed(2)});
      glow = vec3(1.0, 0.62, 0.15) * face * step(0.35, row) * step(row, 0.7) * step(col, 0.62) * 1.4;
      shade = 0.6;`);
    // A train waits on the far track, its saloons lit.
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

// Load order: life/life runs first.
import '../life/life.ts';
import * as THREE from 'three';
import { TOY, qs } from '../setup.ts';
import { ROUTE } from '../route/load.ts';
import { NOISE, TILE, f8, liveryAt, out, sstep, townAt } from './base.ts';
import { LAND, OUTU } from './land.ts';
import { HAZE } from '../sky/haze.ts';
import { BEAMU, MOTORWAY, NB, ROADS } from './roads.ts';
import { HIDE, PROPL, joinParts, kind, placer, placers, propMesh } from '../props/kit.ts';
import type { Part } from '../props/kit.ts';

// Street lamps: a mast, an arm and a head at the kerb of the mapped roads, where a town is.
// Each throws a pool on the road; far off, its head reads as one of the far lights.
if (ROUTE.rd) {
  const rd = ROUTE.rd, rw = ROUTE.rw, rh = rd.length / rw, G = 34, L: number[] = [], grid = new Map<number, number[][]>();
  let ls = 977;
  const rr = () => (ls = (ls * 16807) % 2147483647) / 2147483647;
  const h2 = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  // Metres to the nearest kerb at a texel of the road map.
  const dAt = (c: number, r: number) => rd[Math.min(Math.max(r, 0), rh - 1) * rw + ((c % rw) + rw) % rw] / 10 - 4;
  const free = (x: number, t: number) => {
    const cx = Math.floor(x / G), ct = Math.floor(t / G);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [lx, lt] of grid.get((cx + a) * 4096 + ct + b) || []) if ((lx - x) ** 2 + (lt - t) ** 2 < G * G) return false;
    return true;
  };
  // Kind 0 is warm white, 1 sodium, 2 cool white: the far lights' three colours.
  // Kind 3 is a Dutch motorway lamp: a tall mast, a rising arm, a flat head, cool white LEDs.
  const add = (x: number, t: number, yaw: number, kind: number) => {
    const key = Math.floor(x / G) * 4096 + Math.floor(t / G);
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key)!.push([x, t]);
    L.push(x, -t, yaw, kind + 0.05 + 0.9 * rr());
  };
  // The motorway's lit stretches (ride.json): lamps every 36 m, right of each carriageway. Elsewhere it is dark.
  // Sodium lamps, or the Dutch kind where the NS runs.
  const mw = new Set<number>(), LIT = [ROUTE.ride.motorway, ...ROUTE.ride.motorwayLit ?? []];
  for (const run of MOTORWAY) run.pts.forEach(([x, z], i) => {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) mw.add((Math.floor(x / 40) + a) * 4096 + Math.floor(-z / 40) + b);
    if (i % 3 !== 1 || i + 1 >= run.pts.length || !LIT.some(([a, b]) => x >= a && x <= b) || -z < 14) return;
    const [nx, nz] = run.pts[i + 1], l = Math.hypot(nx - x, nz - z) || 1, rx = -(nz - z) / l, rz = (nx - x) / l;
    // The arm points back at the carriageway.
    add(x + rx * 7, -(z + rz * 7), Math.atan2(rz, -rx), liveryAt(x) === 'ns' ? 3 : 1);
  });
  // Every other road: a lamp 1 m outside the kerb, none within 34 m of the last.
  for (let c = 0; c < rw; c++) for (let r = 1; r < rh - 1; r++) {
    const d = dAt(c, r);
    if (d < 0.6 || d > 4.4) continue;
    const x = (c + 0.5) * TILE / rw, t = 4 * r + 2;
    // The distance map's slope points away from the road.
    const gx = (dAt(c + 1, r) - dAt(c - 1, r)) / (2 * TILE / rw), gt = (dAt(c, r + 1) - dAt(c, r - 1)) / 8, gl = Math.hypot(gx, gt);
    if (gl < 0.3) continue;
    const lx = x - gx / gl * (d - 1), lt = t - gt / gl * (d - 1);
    if (lt < 14 || mw.has(Math.floor(lx / 40) * 4096 + Math.floor(lt / 40)) || !free(lx, lt)) continue;
    // A street is lit where the town is dense enough; each 150 m stretch has its own bar.
    if (townAt(lx, lt) < 0.1 + 0.22 * h2(Math.floor(lx / 150), Math.floor(lt / 150))) continue;
    // Colours follow the far lights' sectors: Zurich cool, the lake warm, the plain sodium.
    const hk = h2(Math.floor(lx / 300), 7), kind = lx < 5000 ? (hk < 0.6 ? 2 : 0) : lx < 34000 ? (hk < 0.7 ? 0 : hk < 0.85 ? 2 : 1) : lx < 57000 ? (hk < 0.6 ? 1 : 0) : 0;
    add(lx, lt, Math.atan2(-gt, -gx), kind);
  }
  const lamps = placer(new Float32Array(L), /* glsl */`
  vec4 place(vec4 a) {
    float x = uCamX + mod(a.x - uCamX + ${f8(TILE / 2)}, ${f8(TILE)}) - ${f8(TILE / 2)};
    vec2 xz = vec2(x, a.y);
    // None in the water, on a platform or in the yard.
    if (a.w <= 0.0 || abs(x - uCamX) > 3000.0 || shore(xz) < 2.0 || atStation(xz, 4.0) || inYard(xz, 4.0)) return vec4(0.0);
    // w packs the lamp's kind and its heading.
    return vec4(x, land(xz), a.y, 1.0 + floor(a.w) * 8.0 + a.z + 3.14159265);
  }`, 30);
  // The head's place: the mast is 6 to 8 m tall and the arm reaches 1.6 m toward the road.
  // A Dutch mast is 10 to 14 m tall; its head sits 2.3 m out.
  const LAMP = /* glsl */`
  flat varying float vKind;
  vec3 lampHead(vec4 q, out vec2 arm, out float hs) {
    float kind = floor((q.w - 1.0) / 8.0), yaw = q.w - 1.0 - kind * 8.0 - 3.14159265;
    vKind = kind;
    arm = vec2(cos(yaw), -sin(yaw));
    hs = 0.86 + 0.28 * hash1(floor(q.xz));
    vec2 o = kind > 2.5 ? vec2(2.3, 12.2) : vec2(1.6, 6.9);
    return q.xyz + vec3(arm.x * o.x, o.y * hs, arm.y * o.x);
  }`;
  const LAMPC = /* glsl */`
  flat varying float vKind;
  vec3 lampCol() { return vKind < 0.5 ? vec3(1.0, 0.75, 0.45) : vKind < 1.5 ? vec3(1.0, 0.55, 0.2) : vec3(0.85, 0.92, 1.0); }`;
  const box = (w: number, h: number, d: number, x: number, y: number) =>new THREE.BoxGeometry(w, h, d).translate(x, y, 0);
  // The Dutch kind: 2 a tapered mast and an arm that rises 13 degrees; 3 a flat head on the arm's line.
  const rise = Math.atan2(0.45, 2.0);
  const dutch: Part[] = [
    [new THREE.CylinderGeometry(0.07, 0.12, 12.1, 8).translate(0, 6.05, 0), 2],
    [new THREE.CylinderGeometry(0.045, 0.045, Math.hypot(2.0, 0.45), 6).rotateZ(rise - Math.PI / 2).translate(1.0, 12.0, 0), 2],
    [new THREE.BoxGeometry(0.85, 0.1, 0.32).rotateZ(rise).translate(2.0 + 0.38 * Math.cos(rise), 12.22 + 0.38 * Math.sin(rise), 0), 3],
  ];
  kind('lamp');
  propMesh(joinParts([[box(0.14, 7, 0.14, 0, 3.5), 0], [box(1.7, 0.08, 0.08, 0.8, 7), 0], [box(0.7, 0.1, 0.26, 1.6, 6.95), 1], ...dutch]), lamps, /* glsl */`
  ${LAMP}
  void main() {
    vec4 q = inst();
    // A mast is too thin to draw far off.
    if (q.w <= 0.0 || length(q.xyz - cameraPosition) > 450.0) { ${HIDE} }
    vec2 arm; float hs;
    lampHead(q, arm, hs);
    // Each kind keeps its own parts.
    if ((vKind > 2.5) != (part > 1.5)) { ${HIDE} }
    vec3 l = position * vec3(1.0, hs, 1.0);
    vP = q.xyz + vec3(arm.x * l.x - arm.y * l.z, l.y, arm.y * l.x + arm.x * l.z);
    vN = vec3(arm.x * normal.x - arm.y * normal.z, normal.y, arm.y * normal.x + arm.x * normal.z);
    vPart = part;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`, /* glsl */`
  ${LAMPC}
  void main() {
    vec3 N = normalize(vN);
    // A Dutch mast is pale galvanised steel.
    vec3 c = propLit(vP, N, vPart > 1.5 && vPart < 2.5 ? vec3(0.56, 0.57, 0.58) : vec3(0.3, 0.32, 0.33), 1.0, 0.0);
    // The lens under the head burns at night.
    if (mod(vPart, 2.0) > 0.5 && N.y < -0.5) c += lampCol() * 3.0 * (1.0 - uDay);
    gl_FragColor = vec4(mix(c, hazeCol(normalize(vP - cameraPosition), vP), hazeAmt(vP)), 1.0);
  }`);
  // Part 0 is the glow at the head; part 1 is the pool on the ground.
  kind('lamp');
  const glow = propMesh(joinParts([[new THREE.PlaneGeometry(2, 2), 0], [new THREE.PlaneGeometry(2, 2, 2, 2).rotateX(-Math.PI / 2), 1]]), lamps, /* glsl */`
  uniform float uScale, uDay;
  varying vec3 vU;
  ${LAMP}
  void main() {
    vec4 q = inst();
    if (q.w <= 0.0 || uDay > 0.995) { ${HIDE} }
    vec2 arm; float hs;
    vec3 head = lampHead(q, arm, hs);
    if (part < 0.5) {
      // Far off the glow keeps a few pixels, as a far light does.
      float sz = max(1.0, length(head - cameraPosition) * 3.75 / (400.0 * uScale));
      vec3 cr = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), cu = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vP = head - vec3(0.0, 0.12, 0.0) + (cr * position.x + cu * position.y) * sz;
      vU = vec3(position.xy, 0.0);
    } else {
      vec2 g = head.xz + position.xz * 13.0;
      vP = vec3(g.x, land(g) + 0.12, g.y);
      // z holds the head's height over this point.
      vU = vec3(position.xz, head.y - vP.y);
    }
    vN = vec3(0.0, 1.0, 0.0);
    vPart = part;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`, /* glsl */`
  varying vec3 vU;
  ${LAMPC}
  void main() {
    float r2 = dot(vU.xy, vU.xy), k;
    // The glow: a hot core and a soft halo; rain widens the halo.
    if (vPart < 0.5) k = min(2.6 * exp(-r2 * 26.0), 4.0) + exp(-r2 * 3.0) * (0.1 + 0.12 * uRain);
    // The pool: the light of a point source on flat ground, cut soft at the rim.
    else { float h = max(vU.z, 3.0); k = 0.15 * pow(h * h / (h * h + r2 * 169.0), 1.5) * smoothstep(1.0, 0.5, sqrt(r2)); }
    gl_FragColor = vec4(lampCol() * k * (1.0 - uDay) * (1.0 - 0.6 * hazeAmt(vP)), 1.0);
  }`, { transparent: true, order: 3, side: THREE.DoubleSide });
  glow.material.blending = THREE.AdditiveBlending;
}

// Cars on the bigger mapped roads (tools/carpaths.py): plain bodies by day, lights by night.
// Each car rides one run in its lane; a lane's cars share one pace, so none drives through another.
if (ROADS.length) {
  const pts: number[] = [], A: number[] = [], B: number[] = [];
  const runs: {lo: number; hi: number; first: number; end: number}[] = [];
  let cs = 4711;
  const rr = () => (cs = (cs * 16807) % 2147483647) / 2147483647;
  // By class: metres between cars in one direction, and their speed in m/s.
  const GAP = [90, 130, 170, 230, 380], VEL = [28, 16, 14, 13, 11];
  for (const { k, pts: q } of ROADS) {
    const start = pts.length / 4, n = q.length, len = (n - 1) * 12;
    const first = A.length / 4;
    let lo = Infinity, hi = -Infinity;
    for (const [x, z, lw] of q) {
      pts.push(x, z, lw, 0);
      lo = Math.min(lo,x); hi = Math.max(hi,x);
    }
    // A motorway carriageway runs one way in two lanes; the left lane is the faster.
    // lane is the side: 1 right of the middle line, -1 left.
    for (const [dir, lane] of k === 0 ? [[1, 1], [1, -1]] : [[1, 1], [-1, 1]]) {
      const m = Math.max(rr() < len / GAP[k] ? 1 : 0, Math.round(len / GAP[k] * (0.7 + 0.6 * rr())));
      const v = dir * VEL[k] * (0.88 + 0.24 * rr()) * (lane < 0 ? 1.15 : 1) / 12;
      // Each car gets its own slot along the run, so the spacing holds.
      for (let c = 0; c < m; c++) { A.push(start, n, v, (c + 0.15 + 0.7 * rr()) / m); B.push(lane, rr()); }
    }
    if (first < A.length / 4) runs.push({lo, hi, first, end: A.length / 4});
  }
  const TW = 1024, pd = new Float32Array(TW * Math.ceil(pts.length / 4 / TW) * 4);
  pd.set(pts);
  const tPath = new THREE.DataTexture(pd, TW, pd.length / 4 / TW, THREE.RGBAFormat, THREE.FloatType);
  tPath.needsUpdate = true;
  const U = Object.assign({}, OUTU, { tPath: { value: tPath } });
  const CAR = /* glsl */`
  attribute float part;
  attribute vec4 aCar;
  attribute vec2 aCar2;
  uniform sampler2D tPath;
  uniform float uTime, uCamX, uDay;
  ${NOISE}
  ${LAND}
  // xy is the road's middle; z is the lane's offset from it.
  vec3 pathP(float i) { int k = int(i + 0.5); return texelFetch(tPath, ivec2(k % ${TW}, k / ${TW}), 0).rgb; }
  vec2 pathAt(float i) { return pathP(i).xy; }
  // The car's point on the road, its heading, its right side, and its fade at the run's ends.
  // False when the car is farther along the line than reach.
  bool carAt(float reach, out vec3 c, out vec3 dir, out vec3 rt, out float ends) {
    // u counts points along the run; the car wraps from one end to the other.
    float n = aCar.y - 1.0, u = mod(aCar.w * n + uTime * aCar.z, n), i0 = floor(u), f = u - i0;
    vec3 q1 = pathP(aCar.x + i0);
    vec2 p1 = q1.xy;
    float x = uCamX + mod(p1.x - uCamX + ${f8(TILE / 2)}, ${f8(TILE)}) - ${f8(TILE / 2)};
    if (abs(x - uCamX) > reach) return false;
    // A smooth curve through four points: the heading turns, and never jumps.
    vec3 q2 = pathP(aCar.x + i0 + 1.0);
    vec2 p0 = pathAt(aCar.x + max(i0 - 1.0, 0.0)), p2 = q2.xy, p3 = pathAt(aCar.x + min(i0 + 2.0, n));
    vec2 m1 = (p2 - p0) * 0.5, m2 = (p3 - p1) * 0.5;
    float f2 = f * f, f3 = f2 * f;
    vec2 p = (2.0 * f3 - 3.0 * f2 + 1.0) * p1 + (f3 - 2.0 * f2 + f) * m1 + (3.0 * f2 - 2.0 * f3) * p2 + (f3 - f2) * m2;
    vec2 tg = (6.0 * f2 - 6.0 * f) * (p1 - p2) + (3.0 * f2 - 4.0 * f + 1.0) * m1 + (3.0 * f2 - 2.0 * f) * m2;
    vec2 d2 = normalize(tg) * sign(aCar.z), r2 = vec2(-d2.y, d2.x);
    // The lane lies to the right of the road's middle line.
    p += r2 * aCar2.x * mix(q1.z, q2.z, f) + vec2(x - p1.x, 0.0);
    c = vec3(p.x, land(p), p.y);
    dir = vec3(d2.x, 0.0, d2.y);
    rt = vec3(r2.x, 0.0, r2.y);
    ends = smoothstep(0.0, 2.5, u) * smoothstep(n, n - 2.5, u);
    return true;
  }
  // One car in eight is a van: longer and taller.
  vec2 carSize() { return aCar2.y > 0.875 ? vec2(1.2, 1.45) : vec2(1.0); }`;
  const inst = (g: THREE.InstancedBufferGeometry) => {
    g.setAttribute('aCar', new THREE.InstancedBufferAttribute(new Float32Array(A), 4));
    g.setAttribute('aCar2', new THREE.InstancedBufferAttribute(new Float32Array(B), 2));
    g.instanceCount = A.length / 4;
    return g;
  };
  // The body: five side profiles, each pushed out to its width with soft edges.
  // x runs forward, y up, in metres; parts 0 to 4 are hatchback, saloon, estate, SUV, van.
  const PROF: [number, number[][]][] = [
    [1.62, [[-2.0, 0.3], [2.0, 0.3], [2.05, 0.6], [1.95, 0.78], [0.8, 0.92], [0.05, 1.38], [-1.35, 1.4], [-1.95, 1.02], [-2.05, 0.62]]],
    [1.68, [[-2.25, 0.3], [2.25, 0.3], [2.3, 0.6], [2.2, 0.77], [0.95, 0.92], [0.2, 1.38], [-0.95, 1.4], [-1.6, 0.98], [-2.25, 0.95], [-2.3, 0.6]]],
    [1.68, [[-2.3, 0.3], [2.3, 0.3], [2.35, 0.6], [2.25, 0.78], [1.0, 0.93], [0.25, 1.42], [-2.15, 1.42], [-2.3, 1.0], [-2.35, 0.62]]],
    [1.76, [[-2.25, 0.38], [2.25, 0.38], [2.3, 0.75], [2.2, 0.98], [1.05, 1.08], [0.35, 1.68], [-2.05, 1.7], [-2.25, 1.2], [-2.3, 0.75]]],
    [1.82, [[-2.55, 0.35], [2.55, 0.35], [2.6, 0.7], [2.45, 1.0], [1.85, 1.2], [1.35, 2.05], [-2.5, 2.1], [-2.6, 0.7]]],
  ];
  const shell = ([w, pts]: [number, number[][]]) =>new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))),
    { depth: w, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 1 }).translate(0, 0, -w / 2);
  // Part 5: four wheels, 0.64 m across, their axles along z.
  const wheels: Part[] = [-1.35, 1.35].flatMap(x => [-0.8, 0.8].map((z): Part => [new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14).rotateX(Math.PI / 2).translate(x, 0.32, z), 5]));
  const body = new THREE.Mesh(inst(joinParts([...PROF.map((q, k): Part => [shell(q), k]), ...wheels])), new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: /* glsl */`
    ${CAR}
    varying vec3 vP, vN, vL, vNl;
    varying float vPart;
    flat varying float vSd, vK;
    void main() {
      vec3 c, dir, rt;
      float ends;
      if (!carAt(700.0, c, dir, rt, ends)) { ${HIDE} }
      // The seed picks the form: a van one in eight, as carSize has it.
      float sd = aCar2.y, k = sd > 0.875 ? 4.0 : sd < 0.35 ? 0.0 : sd < 0.6 ? 1.0 : sd < 0.75 ? 2.0 : 3.0;
      if (part < 4.5 && abs(part - k) > 0.5) { ${HIDE} }
      vec3 p = position;
      // A van's wheels sit farther apart, under its longer body.
      if (part > 4.5 && k > 3.5) p.x *= 1.3;
      // At a run's end the body shrinks to nothing, as its lights fade.
      vec3 l = p * smoothstep(0.0, 0.4, ends);
      vP = c + dir * l.x + vec3(0.0, l.y, 0.0) + rt * l.z;
      vN = dir * normal.x + vec3(0.0, normal.y, 0.0) + rt * normal.z;
      vL = p; vNl = normal;
      vPart = part; vSd = sd; vK = k;
      gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
    }`,
    fragmentShader: /* glsl */`
    varying vec3 vP, vN, vL, vNl;
    varying float vPart;
    flat varying float vSd, vK;
    ${NOISE}
    ${HAZE}
    ${PROPL}
    void main() {
      vec3 N = normalize(vN), V = normalize(cameraPosition - vP), Nl = normalize(vNl);
      float pc = fract(vSd * 7.3);
      vec3 paint = pc < 0.24 ? vec3(0.55, 0.56, 0.58) : pc < 0.44 ? vec3(0.8, 0.8, 0.78) : pc < 0.62 ? vec3(0.05, 0.05, 0.06) : pc < 0.76 ? vec3(0.25, 0.26, 0.28) : pc < 0.88 ? vec3(0.08, 0.14, 0.32) : vec3(0.5, 0.07, 0.05);
      vec3 alb = paint;
      // 0 paint, 1 glass, 2 rubber and trim.
      int m = 0;
      if (vPart > 4.5) {
        // A wheel: a dark tyre round a grey rim.
        float r = length(vL.xy - vec2(sign(vL.x) * (vK > 3.5 ? 1.755 : 1.35), 0.32));
        alb = r < 0.2 && abs(Nl.z) > 0.5 ? vec3(0.4, 0.41, 0.42) : vec3(0.03);
        m = 2;
      } else {
        // Glass above the belt line, but not the roof; a van has glass only in its cab.
        float belt = vK < 0.5 ? 0.95 : vK < 1.5 ? 1.0 : vK < 2.5 ? 0.96 : vK < 3.5 ? 1.12 : 1.25;
        bool side = abs(Nl.z) > 0.6;
        if (vL.y > belt && Nl.y < 0.85 && (vK < 3.5 || vL.x > 0.9)) m = 1;
        // The middle pillar splits the side glass.
        if (m == 1 && side && abs(vL.x + 0.2) < 0.05 && vK < 3.5) m = 0;
        // Dark bumpers and sills, and a dark arch round each wheel.
        float wx = vK > 3.5 ? 1.755 : 1.35;
        if (vL.y < 0.42 || (side && length(vec2(abs(vL.x) - wx, vL.y - 0.32)) < 0.42)) m = 2;
        // Lamps: pale glass at the nose, red at the tail.
        if (Nl.x > 0.5 && abs(vL.y - 0.68) < 0.07 && abs(vL.z) > 0.45) alb = vec3(0.75, 0.76, 0.78);
        if (Nl.x < -0.5 && abs(vL.y - 0.8) < 0.08 && abs(vL.z) > 0.45) alb = vec3(0.45, 0.03, 0.02);
        if (m == 1) alb = vec3(0.04, 0.05, 0.06);
        if (m == 2) alb = vec3(0.035);
      }
      vec3 c = propLit(vP, N, alb, smoothstep(0.15, 0.6, vL.y), 0.0);
      // Glass and clear coat throw back the sky, most at a glancing view.
      float fr = pow(1.0 - max(dot(N, V), 0.0), 3.0);
      vec3 R = reflect(-V, N);
      if (m == 1) c += skyCol(R) * (0.08 + 0.4 * fr);
      if (m == 0) c += skyCol(R) * (0.03 + 0.2 * fr) + sunC() * uDay * 0.4 * pow(max(dot(R, uSun), 0.0), 60.0);
      gl_FragColor = vec4(mix(c, hazeCol(-V, vP), hazeAmt(vP)), 1.0);
    }`,
  }));
  body.frustumCulled = false;
  body.name = 'car';
  out.add(body);
  // The lights. Part 0: the headlights. Part 1: the tail lights. Part 2: the beam on the road, in four strips.
  const P = [], T = [];
  for (let k = 0; k < 2; k++) { P.push(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0); for (let i = 0; i < 6; i++) T.push(k); }
  for (let k = 0; k < 4; k++) { const a = k / 4, b = (k + 1) / 4; P.push(a, -1, 0, b, -1, 0, b, 1, 0, a, -1, 0, b, 1, 0, a, 1, 0); for (let i = 0; i < 6; i++) T.push(2); }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('part', new THREE.Float32BufferAttribute(T, 1));
  const m = new THREE.Mesh(inst(g), new THREE.ShaderMaterial({
    uniforms: U,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
    ${CAR}
    varying vec2 vU;
    varying vec3 vP;
    varying float vPart, vK;
    flat varying float vSd;
    void main() {
      vec3 c, dir, rt;
      float ends;
      if (uDay > 0.6 || !carAt(2400.0, c, dir, rt, ends)) { ${HIDE} }
      c.y += 0.62;
      vec3 toEye = cameraPosition - c;
      float dist = length(toEye), facing = dot(dir, toEye / dist), nose = 2.2 * carSize().x;
      vec3 cr = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), cu = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      // Far lights keep a few pixels of size.
      float sz = max(1.0, dist * 0.0035);
      vec3 w;
      if (part < 0.5) { w = c + dir * nose + (cr * position.x * 1.5 + cu * position.y) * sz; vK = smoothstep(-0.3, 0.3, facing); }
      else if (part < 1.5) { w = c - dir * nose + (cr * position.x * 1.5 + cu * position.y) * sz * 0.6; vK = smoothstep(0.3, -0.3, facing); }
      else {
        // The beam: 42 m of road ahead, widening from the two lamps to both lanes.
        if (dist > 700.0) { ${HIDE} }
        w = c + dir * (nose + 0.3 + position.x * 42.0) + rt * (position.y * mix(1.4, 5.5, position.x) + 0.8 * position.x);
        w.y = land(w.xz) + 0.1;
        vK = 1.0;
      }
      // A car fades in and out at its run's ends, so none pops.
      vK *= ends * (1.0 - uDay / 0.6);
      vU = position.xy; vPart = part; vP = w; vSd = aCar2.y;
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`,
    fragmentShader: /* glsl */`
    varying vec2 vU;
    varying vec3 vP;
    varying float vPart, vK;
    flat varying float vSd;
    ${NOISE}
    ${HAZE}
    void main() {
      vec3 c;
      // One car in four has cool white lamps.
      vec3 lampC = fract(vSd * 3.7) < 0.25 ? vec3(0.86, 0.93, 1.0) : vec3(1.0, 0.93, 0.8);
      if (vPart < 1.5) {
        // Two lamps side by side: a hot core each and one soft halo; rain widens the halo.
        vec2 q = vec2(vU.x * 1.5, vU.y);
        float l = exp(-dot(q - vec2(0.42, 0.0), q - vec2(0.42, 0.0)) * 26.0) + exp(-dot(q + vec2(0.42, 0.0), q + vec2(0.42, 0.0)) * 26.0);
        float halo = exp(-dot(q, q) * (3.0 - 1.5 * uRain)) * (0.12 + 0.2 * uRain);
        c = (vPart < 0.5 ? lampC * 2.6 : vec3(1.0, 0.07, 0.04) * 1.3) * (l + halo);
      } else {
        // The beam: two spots at the nose that merge, brightest some 8 m out, gone by 42 m.
        float a = vU.x, yl = vU.y - 0.46, yr = vU.y + 0.46, sp = exp(-yl * yl * 9.0) + exp(-yr * yr * 9.0);
        float across = mix(sp, 1.4 * exp(-vU.y * vU.y * 2.6), smoothstep(0.0, 0.3, a));
        c = lampC * 0.13 * across * smoothstep(0.0, 0.07, a) * (1.0 - a) * (1.0 - a) * (1.0 + 1.5 * uRain);
      }
      gl_FragColor = vec4(c * vK * (1.0 - 0.7 * hazeAmt(vP)), 1.0);
    }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 3;
  m.name = 'car';
  out.add(m);
  // Batch by road, not by moving car. Each run contains all positions its
  // cars can take. Keep a full cell of overlap beyond the shader's reach.
  if (TOY === 'trainride' && !qs.has('sheet')) {
    const compact = (geo: THREE.InstancedBufferGeometry, reach: number) => {
      const cars = geo.getAttribute('aCar') as THREE.InstancedBufferAttribute;
      const seeds = geo.getAttribute('aCar2') as THREE.InstancedBufferAttribute;
      cars.setUsage(THREE.DynamicDrawUsage);
      seeds.setUsage(THREE.DynamicDrawUsage);
      return (x: number) => {
        let count = 0;
        for (const {lo,hi,first,end} of runs) {
          const eye = x + TILE * Math.round(((lo+hi)/2-x)/TILE);
          if (eye < lo-reach-100 || eye > hi+reach+100) continue;
          for (let i=first;i<end;i++,count++) {
            cars.setXYZW(count,A[4*i],A[4*i+1],A[4*i+2],A[4*i+3]);
            seeds.setXY(count,B[2*i],B[2*i+1]);
          }
        }
        geo.instanceCount = count;
        cars.needsUpdate = seeds.needsUpdate = true;
      };
    };
    const bodies = compact(body.geometry,700), lights = compact(m.geometry,2400);
    let previous = Infinity;
    placers.push({ run() {
      const x = OUTU.uCamX.value;
      if (Math.abs(x-previous) < 90) return;
      previous = x;
      bodies(x); lights(x);
    } });
  }
  // Each frame: the six cars nearest the eye lend their beams to the house walls.
  const best: number[][] = [];
  placers.push({
    run() {
      const K = BEAMU.uCarK.value, night = 1 - OUTU.uDay.value / 0.6;
      K.fill(0);
      if (night <= 0) return;
      const t = OUTU.uTime.value, cx = OUTU.uCamX.value;
      best.length = 0;
      for (let i = 0; i < A.length; i += 4) {
        const n = A[i + 1] - 1, u = (((A[i + 3] * n + t * A[i + 2]) % n) + n) % n, i0 = Math.min(Math.floor(u), n - 1), o = (A[i] + i0) * 4;
        const dx = ((((pd[o] - cx + TILE / 2) % TILE) + TILE) % TILE) - TILE / 2, z = pd[o + 1];
        if (Math.abs(dx) > 260 || z < -260) continue;
        best.push([dx * dx + z * z, i, u, i0, o, dx - pd[o] + cx]);
      }
      best.sort((p, q) => p[0] - q[0]);
      for (let b = 0; b < Math.min(NB, best.length); b++) {
        const [d2, i, u, i0, o, wrap] = best[b], n = A[i + 1] - 1, f = u - i0, sg = Math.sign(A[i + 2]);
        let hx = (pd[o + 4] - pd[o]) * sg, hz = (pd[o + 5] - pd[o + 1]) * sg;
        const hl = Math.hypot(hx, hz) || 1, lane = B[i / 2] * (pd[o + 2] + (pd[o + 6] - pd[o + 2]) * f);
        hx /= hl; hz /= hl;
        // The lamps sit at the car's nose, in its lane.
        BEAMU.uCarP.value[b].set(pd[o] + (pd[o + 4] - pd[o]) * f + wrap - hz * lane + hx * 2.2, pd[o + 1] + (pd[o + 5] - pd[o + 1]) * f + hx * lane + hz * 2.2, hx, hz);
        K[b] = night * sstep(0, 2.5, u) * sstep(n, n - 2.5, u) * sstep(260, 140, Math.sqrt(d2));
      }
    },
  });
}

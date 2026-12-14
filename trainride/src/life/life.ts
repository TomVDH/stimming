// Load order: line/train runs first.
import '../line/train.ts';
import * as THREE from 'three';
import { ROUTE } from '../route/load.ts';
import { NOISE, NT, S0, TB, TILE, f8, jOf, out, rnd } from '../world/base.ts';
import { LAND, OUTU } from '../world/land.ts';
import { HAZE } from '../sky/haze.ts';
import { HIDE, PW, joinParts, kind, placer, propMesh } from '../props/kit.ts';
import type { Part } from '../props/kit.ts';

/* Life outside: boats on the lakes, birds in the air, a plane far off. */
// Boats: a few lake steamers with a wake, sails by day, and one car ferry (ride.json).
// Each boat's texel holds its home point, its kind (0 steamer, 1 sail, 2 ferry) and a seed.
const BOATMOVE = /* glsl */`
// Where a boat is at time t: offset along the line, offset out from it, and its heading.
vec3 boatAt(vec4 a, float t) {
  float sd = a.w;
  // A steamer runs 1.5 km each way along the lake.
  if (a.z < 0.5) { float ph = t * 0.0035 + sd * 40.0; return vec3(1500.0 * sin(ph), 0.0, cos(ph) > 0.0 ? 0.0 : 3.14159); }
  // A sail tacks about in a small patch.
  if (a.z < 1.5) { float ph = t * 0.02 + sd * 40.0, p2 = t * 0.013 + sd * 70.0; return vec3(120.0 * sin(ph), 60.0 * sin(p2), atan(-0.78 * cos(p2), 2.4 * cos(ph))); }
  // The ferry crosses the lake and comes back; its seed holds the half width of the crossing.
  float ph = t * 0.0045;
  return vec3(0.0, sd * 4000.0 * sin(ph), cos(ph) > 0.0 ? -1.5708 : 1.5708);
}`;
{
  const W = ROUTE.w, isLake = (i: number, j: number) => ROUTE.f[(j * W + i) * 2] === 255, tOf = (j: number) => -400 + 8 * j + TB * j * j;
  // A column's lake beside the line: from its near shore out to its far shore, in metres.
  const span = (x: number) => {
    const i = Math.floor((((x % TILE) + TILE) % TILE) / TILE * W) % W;
    let a = -1, b = -1;
    for (let j = Math.ceil(jOf(30)); j < NT; j++) { if (isLake(i, j)) { if (a < 0) a = j; b = j; } else if (a >= 0) break; }
    return a < 0 ? null : [tOf(a), tOf(b)];
  };
  const list: number[][] = [];
  // Dev reads the list to find a boat.
  out.userData.boats = list;
  // Boats keep to the train's side of the lake, where the window sees them well: most within a kilometre of the near shore.
  const add = (kind: number, n: number, room: number, reach: number) => {
    for (let k = 0, tries = 0; k < n && tries < n * 40; tries++) {
      const x = rnd() * (TILE - 4000), sp = span(x);
      if (!sp || sp[1] - sp[0] < 2 * room + 200) continue;
      const t = sp[0] + room + rnd() ** 1.6 * Math.min(reach, sp[1] - sp[0] - 2 * room);
      // A steamer needs water along its whole run.
      if (kind === 0 && [-1500, -750, 750, 1500].some(d => { const q = span(x + d); return !q || t < q[0] + 120 || t > q[1] - 120; })) continue;
      list.push([x, -t, kind, rnd()]);
      k++;
    }
  };
  add(0, 14, 260, 900);
  add(1, 320, 90, 1300);
  // The car ferry (ride.json): its home is the middle of the lake there.
  const FY = ROUTE.ride.ferry;
  if (FY) { const x = S0(FY.station) + FY.offset, sp = span(x); if (sp) list.push([x, -(sp[0] + sp[1]) / 2, 2, Math.max(0, (sp[1] - sp[0]) / 2 - 90) / 4000]); }
  const d = new Float32Array(list.flat()), bo = new Float32Array(PW * Math.ceil(list.length / PW) * 4);
  bo.set(d);
  const tBo = new THREE.DataTexture(bo, PW, bo.length / 4 / PW, THREE.RGBAFormat, THREE.FloatType);
  tBo.needsUpdate = true;
  const fleet = placer(d, /* glsl */`
  uniform float uTime, uDay;
  ${BOATMOVE}
  vec4 place(vec4 a) {
    // Sails come out by day only.
    if (a.w <= 0.0 || (a.z > 0.5 && a.z < 1.5 && uDay < 0.35)) return vec4(0.0);
    vec3 mv = boatAt(a, uTime);
    float x = uCamX + mod(a.x + mv.x - uCamX + ${f8(TILE / 2)}, ${f8(TILE)}) - ${f8(TILE / 2)};
    vec2 xz = vec2(x, a.y - mv.y);
    if (abs(x - uCamX) > 9000.0 || shore(xz) > -5.0) return vec4(0.0);
    return vec4(x, land(xz), xz.y, 1.0 + a.z * 10.0 + 0.9 * a.w);
  }`, 60);
  const box = (w: number, h: number, dd: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, dd).translate(x, y, z);
  const tri = (pts: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.computeVertexNormals(); return g; };
  // A hull: stations from stern to bow, each a section from deck edge to chine to flat bottom.
  // L long, B wide, D the deck's height, F the bottom's depth.
  // bow and stern are the tapered shares of the length; bw and sw the end widths, as shares of B.
  const hull = (L: number, B: number, D: number, F: number, bow: number, stern: number, bw: number, sw: number, sheer: number) => {
    const N = 22, P: number[] = [], st: number[][][] = [];
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), x = -L / 2 + u * L;
      let h = B / 2;
      if (u > 1 - bow) { const t = (u - 1 + bow) / bow; h *= Math.max(Math.sqrt(Math.max(1 - t * t, 0)), bw); }
      if (u < stern) { const t = (stern - u) / stern; h *= sw + (1 - sw) * Math.sqrt(1 - t * t); }
      // A sharp bow keeps 3 cm, so no face is a line with no normal.
      h = Math.max(h, 0.03);
      const y = D + sheer * u * u * u;
      st.push([[x, y, h], [x, 0.25, h * 0.97], [x, -F, h * 0.55], [x, -F, -h * 0.55], [x, 0.25, -h * 0.97], [x, y, -h]]);
    }
    const q = (a: number[], b: number[], c: number[], d: number[]) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i + 1 < N; i++) for (let k = 0; k < 6; k++) q(st[i][k], st[i][(k + 1) % 6], st[i + 1][(k + 1) % 6], st[i + 1][k]);
    // The transom and the bow close the ends.
    for (const [e, flip] of [[st[0], 1], [st[N - 1], 0]] as [number[][], number][]) for (let k = 1; k < 5; k++) P.push(...e[0], ...(flip ? e[k + 1] : e[k]), ...(flip ? e[k] : e[k + 1]));
    return tri(P);
  };
  // Parts: 0 hull, 1 cabins with windows, 2 funnel, 3 sail, 4 dark trim, 5 cars, 6 plain white.
  // The steamer: a pointed bow, a round stern, two decks and a paddle box each side.
  const paddle = (z: number) =>new THREE.CylinderGeometry(2.3, 2.3, 1.3, 16, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(-1, 1.7, z);
  const steamer = joinParts([[hull(42, 7, 1.7, 0.7, 0.28, 0.12, 0, 0.7, 0.5), 0], [box(30, 2.25, 6, -1, 2.83, 0), 1], [box(19, 2.25, 5, -2, 5.08, 0), 1], [paddle(4.15), 6], [paddle(-4.15), 6], [new THREE.CylinderGeometry(0.85, 1.0, 3.4, 8).translate(-3, 7.9, 0), 2], [box(0.12, 4.5, 0.12, 15, 6.0, 0), 4]]);
  // A sail boat: a fine bow, a transom, a low cabin top.
  const sail = joinParts([[hull(10, 3, 1.05, 0.25, 0.42, 0.12, 0, 0.75, 0.2), 0], [box(3.2, 0.35, 1.7, 0.4, 1.2, 0), 6], [box(0.16, 13.4, 0.16, 0.6, 7.6, 0), 4], [tri([0.45, 1.8, 0, 0.45, 14.2, 0, -5.0, 2.1, 0]), 3], [tri([0.9, 1.8, 0, 0.9, 11.8, 0, 4.8, 1.6, 0]), 3]]);
  const cars: Part[] = [];
  for (let i = 0; i < 7; i++) for (const z of [-3.4, 0, 3.4]) if ((i * 3 + z) % 4 !== 1) cars.push([box(4.1, 1.35, 1.8, -15 + i * 5, 2.2, z), 5]);
  // The car ferry runs both ways: both its ends are blunt.
  const ferry = joinParts([[hull(50, 13, 1.5, 0.7, 0.18, 0.18, 0.6, 0.6, 0), 0], [box(9, 2.6, 13.4, 0, 6.6, 0), 1], [box(0.5, 4.0, 0.5, -3.5, 3.5, 6.2), 4], [box(0.5, 4.0, 0.5, 3.5, 3.5, 6.2), 4], [box(0.5, 4.0, 0.5, -3.5, 3.5, -6.2), 4], [box(0.5, 4.0, 0.5, 3.5, 3.5, -6.2), 4], ...cars]);
  const BVS = /* glsl */`
  uniform sampler2D tBo;
  uniform float uTime;
  varying vec3 vL;
  flat varying float vK, vV;
  ${BOATMOVE}
  void main() {
    vec4 q = inst();
    if (q.w <= 0.0) { ${HIDE} }
    vec4 a = texelFetch(tBo, ivec2(GID % ${PW}, GID / ${PW}), 0);
    float hd = boatAt(a, uTime).z, sail = step(0.5, a.z) * step(a.z, 1.5);
    // A sail heels to the wind; every boat rolls a little and rides the swell.
    float roll = 0.16 * sail + 0.03 * sin(uTime * 0.8 + a.w * 31.0), cr = cos(roll), sr = sin(roll);
    vec3 l = vec3(position.x, cr * position.y - sr * position.z, sr * position.y + cr * position.z);
    vec3 n = vec3(normal.x, cr * normal.y - sr * normal.z, sr * normal.y + cr * normal.z);
    float c = cos(hd), s = sin(hd);
    vP = q.xyz + vec3(c * l.x + s * l.z, l.y + 0.1 * sin(uTime * 0.9 + a.w * 50.0), -s * l.x + c * l.z);
    vN = vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z);
    vL = position; vK = a.z; vV = a.w; vPart = part;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`;
  const BFS = /* glsl */`
  varying vec3 vL;
  flat varying float vK, vV;
  void main() {
    vec3 N = normalize(vN);
    if (!gl_FrontFacing) N = -N;
    vec3 alb = vec3(0.86, 0.86, 0.84), glow = vec3(0.0);
    if (vPart < 0.5) {
      // Hulls: white over a dark waterline; the ferry is blue.
      alb = vL.y < 0.35 ? vec3(0.05, 0.06, 0.08) : vK > 1.5 ? vec3(0.1, 0.19, 0.34) : vec3(0.86, 0.86, 0.84);
      // A dark rubbing strake runs under the steamer's and the ferry's deck edge.
      float dk = vK < 0.5 ? 1.7 : 1.5;
      if ((vK < 0.5 || vK > 1.5) && abs(N.y) < 0.5 && abs(vL.y - dk + 0.25) < 0.07) alb = vec3(0.08, 0.08, 0.09);
      // Decks: scrubbed timber on the steamer, white on the sail, grey steel on the ferry.
      if (N.y > 0.7 && vL.y > 0.5) alb = vK > 1.5 ? vec3(0.3, 0.31, 0.32) : vK > 0.5 ? vec3(0.78, 0.77, 0.74) : vec3(0.5, 0.4, 0.28);
    } else if (vPart > 5.5) {
      // Paddle boxes and cabin tops: plain white.
    } else if (vPart < 1.5) {
      // Cabins: one band of windows a deck, dark by day and lit at night.
      float y = vK > 1.5 ? vL.y - 5.3 : mod(vL.y - 1.7, 2.25);
      float win = step(0.75, y) * step(y, 1.65) * step(0.3, fract(vL.x / 1.7 + 0.15)) * step(abs(N.y), 0.5);
      alb = mix(alb, vec3(0.07, 0.09, 0.12), win);
      glow = vec3(1.0, 0.78, 0.5) * 0.8 * win * (1.0 - uDay);
    } else if (vPart < 2.5) alb = vL.y > 8.9 ? vec3(0.05) : vec3(0.8, 0.7, 0.45);
    else if (vPart < 3.5) alb = fract(vV * 7.0) < 0.15 ? vec3(0.75, 0.2, 0.12) : vec3(0.9, 0.89, 0.85);
    else if (vPart < 4.5) alb = vec3(0.1, 0.1, 0.11);
    else {
      // Cars on the ferry's deck, one colour each.
      float h = hash1(floor(vec2(vL.x / 5.0 + 3.5, vL.z / 3.4 + 1.5)));
      alb = h < 0.3 ? vec3(0.6, 0.6, 0.62) : h < 0.5 ? vec3(0.1, 0.1, 0.12) : h < 0.7 ? vec3(0.5, 0.08, 0.06) : h < 0.85 ? vec3(0.08, 0.16, 0.4) : vec3(0.8, 0.8, 0.78);
    }
    vec3 c = propLit(vP, N, alb, 1.0, 0.0) + glow;
    gl_FragColor = vec4(mix(c, hazeCol(normalize(vP - cameraPosition), vP), hazeAmt(vP)), 1.0);
  }`;
  const bu = { side: THREE.DoubleSide, uniforms: { tBo: { value: tBo } } };
  kind('boat');
  propMesh(steamer, fleet, BVS, BFS, { ...bu, keep: w => w < 10 });
  kind('boat');
  propMesh(sail, fleet, BVS, BFS, { ...bu, keep: w => w >= 10 && w < 20 });
  kind('boat');
  propMesh(ferry, fleet, BVS, BFS, { ...bu, keep: w => w >= 20 });
  // A wake trails each steamer and the ferry: a pale wedge on the water that fades astern.
  const wake = joinParts([[new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 0]]);
  kind('boat');
  propMesh(wake, fleet, /* glsl */`
  uniform sampler2D tBo;
  uniform float uTime;
  varying vec2 vU;
  ${BOATMOVE}
  void main() {
    vec4 q = inst();
    if (q.w <= 0.0) { ${HIDE} }
    vec4 a = texelFetch(tBo, ivec2(GID % ${PW}, GID / ${PW}), 0);
    float hd = boatAt(a, uTime).z, c = cos(hd), s = sin(hd);
    // u runs from the stern back 110 m; the wedge widens as it goes.
    vU = vec2(0.5 - position.x, position.z * 2.0);
    vec3 l = vec3(-20.0 - vU.x * 110.0, 0.06, position.z * (9.0 + 26.0 * vU.x));
    vP = q.xyz + vec3(c * l.x + s * l.z, l.y, -s * l.x + c * l.z);
    vN = vec3(0.0, 1.0, 0.0);
    vPart = part;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`, /* glsl */`
  varying vec2 vU;
  void main() {
    // Foam at the two edges of the wedge, broken by noise, thinning astern.
    float edge = smoothstep(0.45, 0.95, abs(vU.y)) * smoothstep(1.0, 0.92, abs(vU.y));
    float foam = (edge * 0.8 + 0.25 * (1.0 - abs(vU.y))) * (1.0 - vU.x) * (0.6 + 0.4 * vnoise(vec2(vP.x, vP.z) * 0.5 + uTime * 0.3));
    vec3 c = propLit(vP, vec3(0.0, 1.0, 0.0), vec3(0.8, 0.84, 0.86), 1.0, 0.0);
    gl_FragColor = vec4(mix(c, hazeCol(normalize(vP - cameraPosition), vP), hazeAmt(vP)), clamp(foam, 0.0, 1.0) * 0.7);
  }`, { transparent: true, side: THREE.DoubleSide, uniforms: { tBo: { value: tBo } }, keep: w => w < 10 || w >= 20, order: 1 });
}
// Birds: gulls in loose flocks over the water, a buzzard that circles over the land, and crows that lift off a field as the train comes.
// One bird is two wings; the vertex shader flies it. All of them roost at night.
{
  const W = ROUTE.w, lakeAt = (x: number, t: number) =>ROUTE.f[(Math.round(jOf(t)) * W + Math.floor((((x % TILE) + TILE) % TILE) / TILE * W) % W) * 2] === 255;
  const A = [], K = [];
  // Gull flocks: over the lake, 60 to 450 m out.
  for (let f = 0, tries = 0; f < 340 && tries < 20000; tries++) {
    const x = rnd() * TILE, t = 35 + rnd() * 260;
    if (!lakeAt(x, t) || !lakeAt(x, t + 60)) continue;
    const h = 6 + rnd() * 26, nb = 4 + Math.floor(rnd() * 6);
    for (let b = 0; b < nb; b++) { A.push(x, h, -t, rnd()); K.push(0); }
    f++;
  }
  // Buzzards: alone, high over dry ground.
  for (let b = 0, tries = 0; b < 16 && tries < 2000; tries++) {
    const x = rnd() * TILE, t = 150 + rnd() * 700;
    if (lakeAt(x, t) || lakeAt(x, t + 150) || lakeAt(x, Math.max(40, t - 150))) continue;
    A.push(x, 60 + rnd() * 70, -t, rnd()); K.push(1);
    b++;
  }
  // Crows: four flocks of nine wait for their cue; kind 2 to 5 names the flock.
  for (let e = 0; e < 4; e++) for (let b = 0; b < 9; b++) { A.push(0, 0, 0, rnd()); K.push(2 + e); }
  const g = new THREE.InstancedBufferGeometry();
  // Two wings: body line along x, tips out along z.
  g.setAttribute('position', new THREE.Float32BufferAttribute([0.36, 0, 0, -0.34, 0, 0, -0.1, 0, -0.86, 0.36, 0, 0, -0.1, 0, 0.86, -0.34, 0, 0], 3));
  g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(A), 4));
  g.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(K), 1));
  g.instanceCount = K.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: OUTU, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
    attribute vec4 aB;
    attribute float aK;
    uniform float uCamX, uTime, uDay;
    uniform vec4 uCrow[4];
    varying vec3 vP, vC;
    ${NOISE}
    ${LAND}
    void main() {
      if (uDay < 0.3) { ${HIDE} }
      float sd = aB.w, s2 = fract(sd * 7.31), s3 = fract(sd * 13.7);
      vec3 c, fw;
      float flap, span = 1.0, bank = 0.0;
      if (aK < 0.5) {
        // A gull rides a wide ring round its flock's point; it flaps a while, then glides.
        float x0 = uCamX + mod(aB.x - uCamX + ${f8(TILE / 2)}, ${f8(TILE)}) - ${f8(TILE / 2)};
        float R = 14.0 + 30.0 * s2, an = uTime * (0.22 + 0.16 * s3) * (s2 > 0.5 ? 1.0 : -1.0) + sd * 40.0;
        c = vec3(x0 + R * cos(an), land(vec2(x0, aB.z)) + aB.y + 3.0 * sin(uTime * 0.4 + sd * 20.0), aB.z + R * 0.7 * sin(an));
        fw = normalize(vec3(-sin(an), 0.0, 0.7 * cos(an))) * (s2 > 0.5 ? 1.0 : -1.0);
        flap = sin(uTime * 7.0 + sd * 60.0) * smoothstep(-0.2, 0.5, sin(uTime * 0.5 + sd * 30.0)) * 0.55 + 0.12;
        vC = vec3(0.8, 0.82, 0.84);
      } else if (aK < 1.5) {
        // A buzzard soars: a slow, wide circle on set wings, banked into the turn.
        float x0 = uCamX + mod(aB.x - uCamX + ${f8(TILE / 2)}, ${f8(TILE)}) - ${f8(TILE / 2)};
        float R = 45.0 + 40.0 * s2, an = uTime * (0.1 + 0.05 * s3) + sd * 40.0;
        c = vec3(x0 + R * cos(an), land(vec2(x0, aB.z)) + aB.y, aB.z + R * sin(an));
        fw = vec3(-sin(an), 0.0, cos(an));
        flap = 0.18; span = 1.9; bank = 0.35;
        vC = vec3(0.2, 0.14, 0.09);
      } else {
        // Crows sit in a field; on their cue they rise and fly off from the line.
        vec4 e = uCrow[int(aK - 1.5)];
        float age = uTime - e.z - s3 * 1.2;
        if (e.z <= 0.0 || age < -30.0 || age > 16.0) { ${HIDE} }
        vec2 g0 = e.xy + vec2((sd - 0.5) * 16.0, (s2 - 0.5) * 12.0);
        float up = max(age, 0.0), side = e.w > 0.5 ? 1.0 : -1.0;
        vec3 dir = normalize(vec3(side * (0.5 + 0.5 * s2), 0.0, -1.0));
        c = vec3(g0.x, land(g0) + 0.12 + 1.5 * up * (1.0 - exp(-up * 0.8)), g0.y) + dir * 8.5 * up * (1.0 - exp(-up));
        fw = age > 0.0 ? dir : normalize(vec3(sd - 0.5, 0.0, s2 - 0.5));
        // On the ground the wings fold; in the air they beat fast.
        flap = age > 0.0 ? sin(uTime * 11.0 + sd * 60.0) * 0.7 : 0.0;
        span = age > 0.0 ? 1.05 : 0.3;
        vC = vec3(0.02, 0.02, 0.025);
      }
      // The wing tips rise and fall; a banked bird drops one wing.
      vec3 l = position * span;
      l.y += abs(l.z) * flap + l.z * bank;
      vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0)));
      vP = c + fw * l.x + vec3(0.0, l.y, 0.0) + rt * l.z;
      gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
    }`,
    fragmentShader: /* glsl */`
    varying vec3 vP, vC;
    ${NOISE}
    ${HAZE}
    void main() {
      vec3 c = vC * (sunC() * 0.5 + skyA(0.5) * 1.2) * uDay;
      gl_FragColor = vec4(mix(c, hazeCol(normalize(vP - cameraPosition), vP), hazeAmt(vP)), 1.0);
    }`,
  }));
  m.frustumCulled = false;
  out.add(m);
}
// A plane: most come by near and low, on their way down to the airport: a small shape by day, three lights at night.
// Now and then by day a high one draws a contrail far off. All fly low enough in the sky for the window to hold them.
{
  const g = new THREE.BufferGeometry();
  // Part 0: the contrail, a strip from the plane back along its path. Part 1: the plane. Part 2 to 4: its lights.
  const P: number[] = [], T: number[] = [];
  const quad = (part: number, x0: number, x1: number) => { P.push(x0, -1, 0, x1, -1, 0, x1, 1, 0, x0, -1, 0, x1, 1, 0, x0, 1, 0); for (let k = 0; k < 6; k++) T.push(part); };
  for (let i = 0; i < 24; i++) quad(0, i / 24, (i + 1) / 24);
  for (let k = 1; k <= 4; k++) quad(k, -1, 1);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('part', new THREE.Float32BufferAttribute(T, 1));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: OUTU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
    attribute float part;
    uniform float uTime, uDay, uPlaneK;
    uniform vec4 uPlane, uPlaneV;
    varying vec3 vP;
    varying vec2 vU;
    varying float vPart;
    void main() {
      float age = uTime - uPlane.w;
      if (uPlane.w <= 0.0 || age < 0.0 || age > uPlaneV.w) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec3 at = uPlane.xyz + uPlaneV.xyz * age, fw = normalize(uPlaneV.xyz);
      vec3 toEye = normalize(cameraPosition - at), up = normalize(cross(fw, toEye));
      vU = position.xy; vPart = part;
      vec3 w;
      if (part < 0.5) {
        // The trail grows to 3.2 km, then keeps that length; it spreads as it ages.
        float len = min(age * length(uPlaneV.xyz), 3200.0);
        w = at - fw * (40.0 + position.x * len) + up * position.y * (14.0 + 40.0 * position.x);
        if (uDay < 0.5 || uPlaneK < 0.5) w = vec3(0.0, -1e5, 0.0);
      } else {
        // The plane's shape is drawn a little over life size, so it reads; a light's glow is far wider than its lamp.
        float sz = part < 1.5 ? 17.0 : 34.0;
        w = at + fw * position.x * sz * (part < 1.5 ? 1.6 : 1.0) + up * position.y * sz;
      }
      vP = w;
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`,
    fragmentShader: /* glsl */`
    uniform float uTime;
    varying vec3 vP;
    varying vec2 vU;
    varying float vPart;
    ${NOISE}
    ${HAZE}
    void main() {
      vec3 c;
      float a;
      if (vPart < 0.5) {
        // The contrail: white, soft at its edges, thin where it is old.
        a = (1.0 - vU.y * vU.y) * smoothstep(0.0, 0.03, vU.x) * (1.0 - vU.x) * 0.8 * uDay * (1.0 - 0.8 * uRain);
        c = vec3(1.0, 0.99, 0.97) * (sunC() * 0.5 + skyA(1.0));
      } else if (vPart < 1.5) {
        // The plane by day, from the side: a fuselage, a wing root and a tail fin, grey against the bright sky.
        float shape = max(step(abs(vU.y), 0.2), max(step(abs(vU.x + 0.84), 0.14) * step(0.0, vU.y) * step(vU.y, 0.62), step(abs(vU.x - 0.05), 0.22) * step(abs(vU.y + 0.12), 0.26)));
        a = shape * uDay * (1.0 - 0.8 * uRain);
        c = vec3(0.3, 0.32, 0.36) * (sunC() * 0.6 + skyA(1.0)) + sunC() * 0.5 * step(0.08, vU.y) * step(vU.y, 0.2);
      } else {
        // At night: a steady white light, a red beacon that pulses, a white strobe that flashes twice.
        float r2 = dot(vU, vU), spot = exp(-r2 * 30.0) + 0.25 * exp(-r2 * 5.0);
        float ph = fract(uTime / 1.3);
        float on = vPart < 2.5 ? 0.5 : vPart < 3.5 ? smoothstep(0.5, 0.2, abs(fract(uTime / 1.1) - 0.5) * 2.0) : step(ph, 0.06) + step(0.16, ph) * step(ph, 0.22);
        c = (vPart < 2.5 ? vec3(1.0, 0.95, 0.85) : vPart < 3.5 ? vec3(1.0, 0.12, 0.08) : vec3(1.0)) * 2.5;
        a = spot * on * (1.0 - uDay) * (1.0 - 0.8 * uRain);
        // The red beacon and the strobe sit a little apart from the steady light.
        if (vPart > 2.5 && vPart < 3.5) a *= step(0.0, vU.x); else if (vPart > 3.5) a *= step(vU.x, 0.0);
      }
      gl_FragColor = vec4(c, a * (1.0 - 0.6 * hazeAmt(vP)));
    }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 1;
  out.add(m);
}

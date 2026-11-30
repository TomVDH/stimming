// Load order: line/tunnels runs first.
import './tunnels.ts';
import * as THREE from 'three';
import { state } from '../state.ts';
import { ROUTE } from '../route/load.ts';
import { NOISE, TILE, out } from '../world/base.ts';
import { LAND, OUTU } from '../world/land.ts';
import { BRL, HAZE } from '../sky/haze.ts';
import { TRAIN } from './train.ts';
import { solid } from '../station/platform.ts';

/* Bridges (tools/line.py): where the line crosses a road, a river or a dip, and where a road crosses over it. */
export const LINE = ROUTE.line;
// A rail bridge: world x0 and x1, kind, distance from x.
export type BrSpan = [x0: number, x1: number, kind: number, dist: number];
// A road deck: world centre x, width, skew, class, distance from x.
export type OvSpan = [xc: number, w: number, skew: number, cls: number, dist: number];
// Each rail bridge as world x from and to, at its place nearest x, with its kind and its distance from x.
export const brSpans = (x: number) => LINE.rail.map(([a, b, k]): BrSpan => { const x0 = x + ((((a - x + TILE / 2) % TILE) + TILE) % TILE) - TILE / 2; return [x0, x0 + b - a, k, Math.max(x0 - x, x - x0 - (b - a), 0)]; }).sort((p, q) => p[3] - q[3]);
// Each road over the line as world centre x and width along the line, nearest x first.
export const ovSpans = (x: number) => LINE.over.map(([c, w, sk, cl]): OvSpan => { const xc = x + ((((c - x + TILE / 2) % TILE) + TILE) % TILE) - TILE / 2; return [xc, w, sk, cl, Math.max(Math.abs(xc - x) - w / 2, 0)]; }).sort((p, q) => p[4] - q[4]);
// The most piers one span draws.
export const PIERS = 12;
// Two boxes as one geometry, positions and normals only.
const mergeBoxes = (gs: THREE.BufferGeometry[]) => {
  const g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal']) {
    const a = gs.map(x => x.attributes[k].array as Float32Array), out = new Float32Array(a.reduce((n, x) => n + x.length, 0));
    let o = 0;
    for (const x of a) { out.set(x, o); o += x.length; }
    g.setAttribute(k, new THREE.BufferAttribute(out, 3));
  }
  return g;
};
// Pier places along a span of length L, from its start: none under 45 m, then about every 28 m.
export const pierXs = (L: number) => { const n = L < 45 ? 0 : Math.min(PIERS + 1, Math.round(L / 28)); return Array.from({ length: Math.max(n - 1, 0) }, (_, i) => L * (i + 1) / n); };
// One bridge is drawn at each of the two nearest spans: a floor and two abutments below, the deck edge and a railing.
// The floor and walls read the land, so they show only where the dig cuts below it.
export const bridges = [0, 1].map(() => {
  const g = new THREE.Group();
  // uSpan: the span's start x, its length, and what it crosses (0 road, 1 water, 2 dip).
  const U = { ...OUTU, uSpan: { value: new THREE.Vector3(0, 1, 0) } };
  const floorM = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: /* glsl */`
    ${BRL}
    varying vec3 vP;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      w.y = brFloor(w.z);
      vP = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
    fragmentShader: /* glsl */`
    varying vec3 vP;
    uniform float uSmear, uTime;
    uniform vec3 uSpan;
    ${NOISE}
    ${LAND}
    ${TRAIN}
    ${HAZE}
    void main() {
      // Where the land lies lower than the dig, the land shows itself.
      if (land(vP.xz) < vP.y - 0.05) discard;
      float L = uSpan.y, k = uSpan.z, c = abs(vP.x - uSpan.x - L * 0.5), d = L * 0.5 - c;
      vec3 V = normalize(vP - cameraPosition);
      float keep = 1.0 - smoothstep(0.2, 0.8, (fwidth(vP.x) + uSmear) * 1.5);
      // Grass with dark clumps on the banks and the climb out.
      vec3 alb = mix(vec3(0.07, 0.12, 0.04), vec3(0.1, 0.14, 0.05), vnoise(vP.xz * 0.5) * keep + 0.5 * (1.0 - keep));
      float wet = 0.0;
      if (k < 0.5) {
        // A road: asphalt as wide as the gap allows, a white edge line, a dashed middle.
        float hw = min(3.5, L * 0.5 - 1.5);
        float road = smoothstep(hw + 0.1, hw - 0.1, c);
        vec3 asph = vec3(0.09, 0.09, 0.095) * (0.9 + 0.2 * vnoise(vP.xz * 3.0) * keep);
        asph = mix(asph, vec3(0.7), smoothstep(0.12, 0.05, abs(c - hw + 0.3)) * keep);
        asph = mix(asph, vec3(0.7), smoothstep(0.07, 0.03, c) * step(0.5, fract(vP.z / 6.0)) * keep);
        alb = mix(alb, asph, road);
      } else if (k < 1.5) {
        // A river: it fills the gap but for a bank at each end.
        wet = smoothstep(2.4, 3.2, d);
      } else {
        // A dip: rough grass and a gravel track down the middle.
        alb = mix(alb, vec3(0.16, 0.15, 0.13), smoothstep(1.4, 1.0, c) * 0.8);
      }
      vec3 day = sunC() * clamp((uSun.y + 0.3) / 1.3, 0.0, 1.0) * 0.8 + skyA(1.0) * 1.1;
      vec3 night = vec3(0.006, 0.007, 0.01) + vec3(1.0, 0.66, 0.36) * trainLight(vP) * 0.04;
      // The deck shades the ground right under it.
      vec3 col = alb * mix(night, day, uDay) * mix(1.0, 0.4, smoothstep(-13.0, -9.0, vP.z));
      if (wet > 0.0) {
        // The water runs out from under the bridge; ripples move with it and blur with the smear.
        vec2 q = vec2(vP.x * 0.6, vP.z * 0.25 + uTime * 0.6);
        vec3 Nw = normalize(vec3((vnoise(q * 3.0) - 0.5) * 0.12 * keep, 1.0, (vnoise(q * 3.0 + 7.0) - 0.5) * 0.12));
        vec3 R = reflect(V, Nw);
        float F = 0.03 + 0.97 * pow(1.0 - max(-V.y, 0.0), 5.0);
        vec3 body = mix(vec3(0.0, 0.004, 0.006), vec3(0.02, 0.05, 0.045), uDay);
        vec3 wc = (body * (1.0 - F) + skyCol(R) * F) * mix(1.0, 0.35, smoothstep(-13.0, -9.0, vP.z));
        col = mix(col, wc, wet);
      }
      gl_FragColor = vec4(mix(col, hazeCol(V, vP), hazeAmt(vP)), 1.0);
    }`,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 34, 1, 30).rotateX(-Math.PI / 2).translate(0.5, 0, -25.2), floorM);
  // The abutments: concrete faces from the floor up to the land, one at each end, facing into the gap.
  const wallM = solid(/* glsl */`
    if (land(vP.xz) < vP.y - 0.05 || vP.y < brFloor(vP.z) - 0.1) discard;
    // Board-marked concrete near the deck; further out the wing walls weather and moss over.
    alb = vec3(0.3, 0.29, 0.27) * (0.85 + 0.2 * vnoise(vec2(vP.z * 0.3, vP.y * 2.0)));
    alb *= 1.0 - 0.15 * step(0.85, fract(vP.y / 0.6));
    alb = mix(alb, vec3(0.08, 0.11, 0.05), smoothstep(-16.0, -30.0, vP.z) * 0.6);
    alb *= 1.0 - 0.2 * uRain;`, LAND);
  wallM.side = THREE.DoubleSide;
  const wall = (x: number) => new THREE.Mesh(new THREE.PlaneGeometry(34, 10.5).rotateY(Math.PI / 2).translate(x, -4.25, -25.2), wallM);
  // The deck edge past the second track: its concrete face, then a low upstand.
  const edge = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.55).translate(0.5, -2.9, -8.3), solid(/* glsl */`
    alb = vec3(0.32, 0.31, 0.29) * (0.88 + 0.15 * vnoise(vec2(vP.x * 0.4, vP.y * 6.0)));
    // A drip line under the deck edge.
    alb *= 1.0 - 0.35 * smoothstep(-3.3, -3.6, vP.y);
    alb *= 1.0 - 0.2 * uRain;`));
  // The railing: posts every 2 m and two rails, drawn as one quad that the smear blurs.
  const rail = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.2).translate(0.5, -1.55, -8.35), new THREE.ShaderMaterial({
    uniforms: OUTU, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
    varying vec3 vP;
    uniform float uSmear, uCamX;
    ${HAZE}
    float boxc(float d, float hw, float b) { return clamp((hw - abs(d)) / max(b, 0.01) + 0.5, 0.0, 1.0); }
    void main() {
      float bl = uSmear + fwidth(vP.x);
      // A post's cover falls as the smear spreads it.
      float post = boxc(mod(vP.x, 2.0) - 1.0, 0.04, bl) * min(1.0, 0.08 / (0.08 + bl));
      // A handrail on top and two lighter rails below; at 8 m a thinner one would vanish.
      float rl = max(boxc(vP.y + 1.0, 0.06, 0.01), max(boxc(vP.y + 1.42, 0.035, 0.01), boxc(vP.y + 1.8, 0.035, 0.01)));
      float a = max(post, rl);
      if (a < 0.01) discard;
      vec3 day = vec3(0.28, 0.29, 0.3) * (sunC() * max(uSun.y, 0.0) * 0.5 + skyA(0.5) * 1.2);
      vec3 night = vec3(0.01) + vec3(1.0, 0.66, 0.36) * 0.006;
      gl_FragColor = vec4(mix(night, day, uDay), a);
    }`,
  }));
  rail.renderOrder = 3;
  // The deck and its railing ride with the track; the floor and walls stand in the land.
  const deck = new THREE.Group();
  deck.add(edge, rail);
  g.add(floor, wall(0), wall(1), deck);
  g.traverse(m => { m.frustumCulled = false; });
  g.visible = false;
  out.add(g);
  // Piers under a long span (ride.json piers): concrete walls under both tracks, a cap under the deck.
  // Each stands tall; below the land or the dug floor it is cut away, so it meets the ground wherever it lies.
  let piers: THREE.InstancedMesh | null = null;
  if (ROUTE.ride.piers) {
    const pierM = solid(/* glsl */`
      if (vP.y < min(land(vP.xz), brFloor(vP.z)) - 0.05) discard;
      // Board-marked concrete; rain darkens it and runs down from the cap.
      alb = vec3(0.34, 0.33, 0.31) * (0.86 + 0.18 * vnoise(vec2(vP.z * 0.35, vP.y * 1.5)));
      alb *= 1.0 - 0.12 * step(0.86, fract(vP.y / 0.8));
      alb *= 1.0 - 0.25 * uRain * smoothstep(-4.6, -8.0, vP.y);`, LAND);
    const box = (w: number, h: number, d: number, y: number) => new THREE.BoxGeometry(w, h, d).translate(0, y, -3.0).toNonIndexed();
    const geo = mergeBoxes([box(1.4, 36, 10.4, -3.9 - 18), box(2.0, 0.8, 11.2, -4.1)]);
    piers = new THREE.InstancedMesh(geo, pierM, PIERS);
    piers.count = 0;
    piers.frustumCulled = false;
    out.add(piers);
  }
  return { g, deck, U, piers };
});
// Roads over the line: a deck across both tracks on a far abutment, with wing walls that fall to the ground.
// Each deck is built for its width when it comes near.
const ovMat = solid(/* glsl */`
  // Board-marked concrete; the deck's underside sits in its own shade.
  alb = vec3(0.3, 0.295, 0.28) * (0.88 + 0.18 * vnoise(vec2(vP.x * 0.3 + vP.z * 0.3, vP.y * 1.5)));
  alb *= 1.0 - 0.12 * step(0.88, fract(vP.y / 0.7));
  if (N.y < -0.5) { alb *= 0.55; shade = 0.0; }
  // Rain streaks run down from the deck's lip.
  alb *= 1.0 - 0.25 * smoothstep(0.55, 0.85, vnoise(vec2(vP.x * 1.5 + vP.z, 1.0))) * smoothstep(3.6, 1.0, vP.y) * step(0.5, abs(N.z));
  alb *= 1.0 - 0.2 * uRain;`);
ovMat.side = THREE.DoubleSide;
export const overs = [0, 1].map(() => {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), ovMat);
  m.frustumCulled = false; m.visible = false; m.userData.w = -1;
  out.add(m);
  return m;
});
// The deck spans z = 7 to z = -12, 6 m over the rails; the far abutment's face stands at z = -10.
// A skew bridge shears: its deck runs at the road's angle, its abutment and wings stay along the line.
export function ovGeo(w: number, sk: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => parts.push(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed());
  const h = w / 2;
  box(-h, h, 3.55, 4.65, -12, 7);
  // The parapets along the road's two edges.
  box(-h, -h + 0.35, 4.65, 5.7, -12, 7);
  box(h - 0.35, h, 4.65, 5.7, -12, 7);
  // The far abutment, and wing walls whose tops fall to the ground over 12 m.
  box(-h, h, -3.2, 3.55, -16, -10);
  const wing = new THREE.BufferGeometry(), P = [];
  for (const sx of [-1, 1]) {
    const a = sx * h, b = sx * (h + 12);
    P.push(a, -3.2, -10, b, -3.2, -10, a, 4.65, -10, b, -3.2, -10, b, -2.6, -10, a, 4.65, -10);
  }
  // Both wings face the train; winding alone would turn one of them away.
  wing.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: P.length / 3 }, () => [0, 0, 1]).flat(), 3));
  // The shear moves each point along the line by its distance across it; z never changes.
  const t = Math.tan(sk), shear = (a: THREE.TypedArray | number[]) => { for (let i = 0; i < a.length; i += 3) a[i] += a[i + 2] * t; };
  let n = 0;
  for (const g of parts) { shear(g.attributes.position.array); g.computeVertexNormals(); n += g.attributes.position.count; }
  shear(P);
  wing.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  parts.push(wing);
  n += wing.attributes.position.count;
  const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
  let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nrm.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  return geo;
}
// The line's curvature at x, in 1 / m: positive turns toward the window.
export const curveAt = (x: number) => {
  const K = LINE.curve.k, n = K.length;
  if (!n) return 0;
  const f = (((x % TILE) + TILE) % TILE) / LINE.curve.ds, i = Math.floor(f) % n;
  return (K[i] + (K[(i + 1) % n] - K[i]) * (f - Math.floor(f))) * 1e-4;
};
// brK is 1 on a rail bridge and ovK 1 under a road deck; the sound and the cabin light read them.
// cant is the carriage's roll on a curve; sway is the head's lean from the curve's pull.
// swingV is the view's swing on a curve, eased like the roll.
state.brK = 0;
state.ovK = 0;
state.cant = 0;
state.sway = 0;
state.swingV = 0;

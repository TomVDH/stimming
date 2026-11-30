// Load order: props/walls runs first.
import './walls.ts';
import * as THREE from 'three';
import { ROUTE } from '../route/load.ts';
import { TILE, f8 } from '../world/base.ts';
import { HIDE, joinParts, placer, propMesh } from './kit.ts';

// Sign gantries over the roads (gantries.json): two lattice posts, a truss, two blue signs.
// An item is the centre x, z, the span's heading, and the span packed over the heading: heading + 20 * metres.
if (ROUTE.gantries.length) {
  // Style by where the gantry stands (ride.json liveries): 1 Dutch; else the square lattice.
  const LIV = (ROUTE.ride.liveries ?? []).map(([at, n]): [number, number] => [at, n === 'ns' ? 1 : 0]);
  const styleAt = (x: number) => { let v = 0; for (const [at, k] of LIV) if (x >= at) v = k; return v; };
  // The packed size: heading + 20 * span metres + 2000 * style.
  // Style 1 carries matrix signs; style 2, every third Dutch gantry, carries blue signs.
  const G = ROUTE.gantries, it = new Float32Array(G.length);
  for (let i = 0; i < G.length; i += 4) {
    const st = styleAt(G[i]) && ((i / 4) % 3 === 0 ? 2 : 1);
    it.set([G[i], G[i + 1], G[i + 2], G[i + 2] + 20 * Math.round(G[i + 3]) + 2000 * st], i);
  }
  const gantries = placer(it, /* glsl */`
  vec4 place(vec4 a) {
    float x = uCamX + mod(a.x - uCamX + ${f8(TILE / 2)}, ${f8(TILE)}) - ${f8(TILE / 2)};
    if (abs(x - uCamX) > 3000.0) return vec4(0.0);
    vec2 xz = vec2(x, a.y);
    return vec4(xz.x, land(xz), xz.y, a.w);
  }`, 60);
  // Local z runs along the span, from -0.5 to 0.5 for the truss and signs; x points along the road.
  // The square style: 0 the posts, 1 the truss, 2 the signs.
  // The Dutch style, at each end: 3 an A of two legs, 4 a V plate on top; seen side-on, an X.
  // Over the span: 5 four tube chords, 7 two zigzag webs, 6 matrix signs one lane apart.
  type P = [THREE.BufferGeometry, number];
  const tube = (r: number, l: number) => new THREE.CylinderGeometry(r, r, l, 8).rotateX(Math.PI / 2);
  const tilt = Math.atan2(0.95, 5.9), legL = Math.hypot(0.95, 5.9) + 0.4;
  const leg = (sx: number, sz: number) => new THREE.BoxGeometry(0.22, legL, 0.22).rotateZ(sx * tilt).translate(sx * 0.625, 2.75, sz);
  const vee = (sz: number) => {
    const g = new THREE.BoxGeometry(1.7, 1.85, 0.16).toNonIndexed(), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setX(i, p.getX(i) * 0.18);
    g.computeVertexNormals();
    return g.translate(0, 6.825, sz);
  };
  const LANE = 3.6;
  const geo = joinParts([
    [new THREE.BoxGeometry(0.7, 7.4, 0.7).translate(0, 3.7, 0.5), 0],
    [new THREE.BoxGeometry(0.7, 7.4, 0.7).translate(0, 3.7, -0.5), 0],
    [new THREE.BoxGeometry(1.1, 1.3, 1.0).translate(0, 6.75, 0), 1],
    [new THREE.BoxGeometry(0.12, 2.6, 0.3).translate(-0.62, 5.6, -0.2), 2],
    [new THREE.BoxGeometry(0.12, 2.6, 0.3).translate(-0.62, 5.6, 0.2), 2],
    ...[-1, 1].flatMap(sx => [-0.5, 0.5].map((sz): P => [leg(sx, sz), 3])),
    ...[-0.5, 0.5].map((sz): P => [vee(sz), 4]),
    ...[-0.7, 0.7].flatMap(x => [6.45, 7.65].map((y): P => [tube(0.07, 1).translate(x, y, 0), 5])),
    ...[-0.7, 0.7].map((x): P => [new THREE.BoxGeometry(0.04, 1.2, 1).translate(x, 7.05, 0), 7]),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((k): P => [new THREE.BoxGeometry(0.35, 1.0, 1.0).translate(-0.1, 5.86, (k - 3.5) * LANE), 6]),
  ]);
  propMesh(geo, gantries, /* glsl */`
  varying vec3 vLo;
  varying float vSpan, vStyle;
  void main() {
    vec4 q = inst();
    if (q.w <= 0.0) { ${HIDE} }
    float style = floor((q.w + 10.0) / 2000.0), rest = q.w - 2000.0 * style;
    float span = floor((rest + 10.0) / 20.0);
    float a = rest - 20.0 * span - 1.5707963, c = cos(a), s = sin(a);
    // Each style keeps its own parts; the blue signs serve the square style and Dutch style 2.
    bool dutch = style > 0.5;
    if ((dutch && part < 1.5) || (!dutch && part > 2.5)) { ${HIDE} }
    if ((style > 1.5 && part > 5.5 && part < 6.5) || (style > 0.5 && style < 1.5 && part > 1.5 && part < 2.5)) { ${HIDE} }
    // Posts, legs and plates keep their size at the span's ends.
    // Matrix signs keep their size and spacing; the truss, webs and blue signs stretch.
    bool end = part < 0.5 || (part > 2.5 && part < 4.5), lane = part > 5.5 && part < 6.5;
    float z = end ? sign(position.z) * span * 0.5 + (position.z - sign(position.z) * 0.5) : lane ? position.z : position.z * span;
    // A matrix sign outside the carriageway is dropped.
    if (lane && abs((floor(position.z / ${f8(LANE)}) + 0.5) * ${f8(LANE)}) > span * 0.5 - 1.2) { ${HIDE} }
    // Dutch blue signs sit in front of the truss.
    vec3 p = position + (dutch && part > 1.5 && part < 2.5 ? vec3(-0.22, 1.0, 0.0) : vec3(0.0));
    vec2 xz = q.xz + vec2(c * p.x - s * z, s * p.x + c * z);
    vP = vec3(xz.x, q.y + p.y - 0.2, xz.y);
    vN = vec3(c * normal.x - s * normal.z, normal.y, s * normal.x + c * normal.z);
    vLo = vec3(position.x, position.y, z);
    vSpan = span;
    vStyle = style;
    vPart = part;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`, /* glsl */`
  varying vec3 vLo;
  varying float vSpan, vStyle;
  void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
    // Galvanised steel lattice: grey with dark diagonal gaps.
    vec3 alb = vec3(0.5, 0.51, 0.52);
    float sheen = 0.2;
    if (vPart > 6.5) {
      // A Warren web: 45-degree diagonals between the chords; the gaps are open.
      float u = vLo.z / 2.4, v = (vLo.y - 6.45) / 1.2;
      float d = abs(v - abs(fract(u) * 2.0 - 1.0)) * 0.85;
      // Far webs keep at least a pixel of steel.
      if (d > 0.045 + fwidth(d) * 0.6) discard;
      alb = vec3(0.6, 0.61, 0.62);
      sheen = 0.35;
    } else if (vPart > 2.5 && vPart < 5.5) {
      // Galvanised steel, pale and a little glossy.
      alb = vec3(0.6, 0.61, 0.62);
      sheen = 0.35;
    } else if (vPart > 5.5) {
      // A matrix sign: a black box; the face to the traffic shows 100 in a red ring.
      alb = vec3(0.012);
      sheen = 0.05;
      if (vLo.x < -0.27) {
        float zc = (floor(vLo.z / ${f8(LANE)}) + 0.5) * ${f8(LANE)};
        vec2 f = vec2(vLo.z - zc, vLo.y - 5.86) / 0.65;
        float ring = smoothstep(0.05, 0.02, abs(length(f) - 0.55) - 0.035);
        // 100: a one and two zeros, in white LEDs.
        float one = step(abs(f.x + 0.24), 0.025) * step(abs(f.y), 0.18);
        float z1 = smoothstep(0.03, 0.0, abs(length((f - vec2(0.0, 0.0)) / vec2(0.09, 0.18)) - 1.0) * 0.09);
        float z2 = smoothstep(0.03, 0.0, abs(length((f - vec2(0.22, 0.0)) / vec2(0.09, 0.18)) - 1.0) * 0.09);
        alb += vec3(1.6, 0.08, 0.05) * ring + vec3(1.4) * max(one, max(z1, z2));
      }
    } else if (vPart > 1.5 && vStyle > 0.5 && vLo.x > -0.6) {
      // The back and edges of a Dutch blue sign: ribbed aluminium.
      alb = vec3(0.62, 0.63, 0.64) * (0.85 + 0.15 * step(0.5, fract(vLo.y * 6.0)));
      sheen = 0.25;
    } else if (vPart < 1.5) {
      float u = vPart < 0.5 ? vLo.y : vLo.z, v = vPart < 0.5 ? vLo.x + vLo.z : vLo.y;
      float lat = step(0.82, fract((u + v) * 1.4)) + step(0.82, fract((u - v) * 1.4));
      alb *= 1.0 - 0.55 * min(lat, 1.0);
    } else {
      // Motorway blue, a white border and a few white text bars.
      alb = vec3(0.02, 0.13, 0.42);
      float bx = abs(fract(vLo.z / 6.0 + 0.5) - 0.5) * 6.0, by = abs(vLo.y - 5.6);
      if (by > 1.12 || (vLo.x < -0.6 && fract(vLo.z * 0.5) < 0.04)) alb = vec3(0.85);
      if (vLo.x < -0.6 && abs(by - 0.45) < 0.12 && fract(vLo.z * 0.31 + 0.2) < 0.55) alb = vec3(0.85);
      if (vLo.x < -0.6 && abs(by + 0.25) < 0.1 && fract(vLo.z * 0.43) < 0.4) alb = vec3(0.85);
      sheen = 0.05;
    }
    vec3 col = propLit(vP, N, alb, 1.0, 0.0);
    col += sunC() * uDay * sheen * pow(max(dot(reflect(-uSun, N), V), 0.0), 16.0);
    gl_FragColor = vec4(mix(col, hazeCol(-V, vP), hazeAmt(vP)), 1.0);
  }`);
}

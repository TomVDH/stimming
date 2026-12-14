// Load order: props/houses runs first.
import './houses.ts';
import * as THREE from 'three';
import { TILE, f8, rnd } from '../world/base.ts';
import { ROADS } from '../world/roads.ts';
import { HIDE, PW, joinParts, kind, placer, propMesh } from './kit.ts';

{
  // Fences: runs of 4 m timber segments, most along the line, some leading away.
  const FP = 1600, n = PW * 32, d = new Float32Array(n * 4);
  for (let i = 0; i < n;) {
    const x0 = rnd() * FP, z0 = -(13 + 420 * rnd() ** 1.6), along = rnd() < 0.7;
    const a = along ? (rnd() - 0.5) * 0.12 : -Math.PI / 2 + (rnd() - 0.5) * 0.3, len = 5 + Math.floor(rnd() * 22), id = rnd() * 1000;
    for (let k = 0; k < len && i < n; k++, i++) d.set([x0 + k * 4 * Math.cos(a), z0 + k * 4 * Math.sin(a), a, id], i * 4);
  }
  const fences = placer(d, /* glsl */`
  vec4 place(vec4 a) {
    vec2 wk = wrapP(a.x, ${FP}.0), xz = vec2(wk.x, a.y);
    if (xz.y > -12.0 || atStation(xz, 40.0) || shore(xz) < 2.0 || onRoad(xz, 3.0) || inYard(xz, 6.0)) return vec4(0.0);
    if (town(xz) > 0.2 || hash1(vec2(a.w * 0.0173, wk.y + 0.5)) > 0.55 * (1.0 - town(xz))) return vec4(0.0);
    float s = slopeAt(xz, 4.0);
    if (s > 0.35 || forestAt(xz, s) > 0.45) return vec4(0.0);
    return vec4(xz.x, 0.0, xz.y, a.z + 10.0);
  }`);
  const geo = joinParts([
    [new THREE.BoxGeometry(0.12, 1.2, 0.12).translate(0, 0.5, 0), 0],
    [new THREE.BoxGeometry(4.0, 0.08, 0.05).translate(2, 0.45, 0), 1],
    [new THREE.BoxGeometry(4.0, 0.08, 0.05).translate(2, 0.92, 0), 1],
  ]);
  kind('fence');
  propMesh(geo, fences, /* glsl */`
  void main() {
    vec4 q = inst();
    if (q.w <= 0.0) { ${HIDE} }
    float a = q.w - 10.0, c = cos(a), s = sin(a);
    vec2 xz = q.xz + vec2(c * position.x - s * position.z, s * position.x + c * position.z);
    // Each vertex sits on the ground below it, so the fence follows the land.
    vP = vec3(xz.x, land(xz) + position.y - 0.05, xz.y);
    vN = vec3(c * normal.x - s * normal.z, normal.y, s * normal.x + c * normal.z);
    vPart = part;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`, /* glsl */`
  void main() {
    vec3 c = propLit(vP, normalize(vN), vec3(0.3, 0.26, 0.21), 1.0, 0.0);
    gl_FragColor = vec4(mix(c, hazeCol(normalize(vP - cameraPosition), vP), hazeAmt(vP)), 1.0);
  }`);
}
{
  // Roadside: marker posts by the country roads, crash barriers by the motorway.
  // An item is a road point and a side: x, z, the road's heading, kind times side.
  // Kind 1 is a post every 48 m; kind 2 a barrier section every 4 m.
  const it = [];
  for (const { k, pts: q } of ROADS) {
    const bar = k === 0 && q.length > 34;
    if (k > 3 || (k === 0 && !bar)) continue;
    for (let j = 0; j + 1 < q.length; j++) {
      const [x0, z0] = q[j], [x1, z1] = q[j + 1], h = Math.atan2(z1 - z0, x1 - x0);
      if (bar) for (let f = 0.5; f < 3; f++) it.push(x0 + (x1 - x0) * f / 3, z0 + (z1 - z0) * f / 3, h, 2, x0 + (x1 - x0) * f / 3, z0 + (z1 - z0) * f / 3, h, -2);
      else if (j % 4 === 0) it.push(x0, z0, h, 1, x0, z0, h, -1);
    }
  }
  if (it.length) {
    const side = placer(new Float32Array(it), /* glsl */`
    vec4 place(vec4 a) {
      float x = uCamX + mod(a.x - uCamX + ${f8(TILE / 2)}, ${f8(TILE)}) - ${f8(TILE / 2)};
      if (abs(x - uCamX) > 1500.0) return vec4(0.0);
      // n points away from the road on this item's side.
      vec2 c = vec2(x, a.y), n = vec2(-sin(a.z), cos(a.z)) * sign(a.w);
      // Two steps along n find the painted edge, where roadD reads 0.5.
      float s = 0.5 - roadD(c);
      s += 0.5 - roadD(c + n * s);
      bool bar = abs(a.w) > 1.5;
      if (s < 0.6 || s > 14.0) return vec4(0.0);
      vec2 xz = c + n * (s + (bar ? 0.6 : 0.9));
      // Nothing stands on another road, at a station, in a yard or in water.
      if (roadD(xz) < 0.4 || atStation(xz, 30.0) || inYard(xz, 6.0) || shore(xz) < 1.0) return vec4(0.0);
      if (!bar && town(xz) > 0.25) return vec4(0.0);
      return vec4(xz.x, land(xz), xz.y, atan(n.y, n.x) + (bar ? 30.0 : 10.0));
    }`);
    // Local x points away from the road, z runs along it.
    // Part 0 is the marker post; 1 the rail, 2 its post, 3 the spacer.
    const geo = joinParts([
      [new THREE.BoxGeometry(0.1, 1.05, 0.12).translate(0, 0.475, 0), 0],
      [new THREE.BoxGeometry(0.06, 0.32, 4.1).translate(-0.18, 0.6, 0), 1],
      [new THREE.BoxGeometry(0.12, 0.85, 0.1).translate(0, 0.37, 0), 2],
      [new THREE.BoxGeometry(0.12, 0.25, 0.1).translate(-0.09, 0.6, 0), 3],
    ]);
    kind('roadside');
    propMesh(geo, side, /* glsl */`
    varying vec3 vLo;
    void main() {
      vec4 q = inst();
      if (q.w <= 0.0) { ${HIDE} }
      bool bar = q.w > 20.0;
      if (bar == (part < 0.5)) { ${HIDE} }
      float a = q.w - (bar ? 30.0 : 10.0), c = cos(a), s = sin(a);
      vec2 xz = q.xz + vec2(c * position.x - s * position.z, s * position.x + c * position.z);
      // A rail's every vertex sits on the ground below it, so it follows the land.
      vP = vec3(xz.x, (bar ? land(xz) : q.y) + position.y - 0.05, xz.y);
      vN = vec3(c * normal.x - s * normal.z, normal.y, s * normal.x + c * normal.z);
      vLo = position;
      vPart = part;
      gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
    }`, /* glsl */`
    varying vec3 vLo;
    void main() {
      vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
      vec3 alb;
      float sheen = 0.0;
      if (vPart < 0.5) {
        // A white post with a black band; its road side carries an amber reflector.
        alb = vec3(0.78, 0.78, 0.75);
        if (vLo.y > 0.7 && vLo.y < 0.88) alb = vLo.x < -0.045 && abs(vLo.z) < 0.035 && abs(vLo.y - 0.79) < 0.06 ? vec3(0.7, 0.35, 0.05) : vec3(0.03);
      } else {
        // Galvanised steel: dull grey with a soft sheen.
        alb = vec3(0.42, 0.43, 0.44);
        sheen = 0.25;
        // The rail's W profile: two dark grooves along its length.
        if (vPart < 1.5) alb *= 1.0 - 0.35 * smoothstep(0.03, 0.0, abs(abs(vLo.y - 0.6) - 0.08));
      }
      vec3 col = propLit(vP, N, alb, 1.0, 0.0);
      col += sunC() * uDay * sheen * pow(max(dot(reflect(-uSun, N), V), 0.0), 16.0);
      gl_FragColor = vec4(mix(col, hazeCol(-V, vP), hazeAmt(vP)), 1.0);
    }`);
  }
}
{
  // Round bales in white wrap, in loose groups on the flat meadow.
  const BP = 2000, n = PW * 16, d = new Float32Array(n * 4);
  for (let i = 0; i < n;) {
    const cx = rnd() * BP, cz = -(18 + 520 * rnd() ** 1.4), m = 3 + Math.floor(rnd() * 7), id = rnd() * 1000, row = rnd() < 0.5;
    for (let k = 0; k < m && i < n; k++, i++) d.set(row ? [cx + k * 2.1, cz + (rnd() - 0.5) * 0.4, id, rnd() * 0.3] : [cx + (rnd() - 0.5) * 18, cz + (rnd() - 0.5) * 12, id, rnd() * 3.14], i * 4);
  }
  const bales = placer(d, /* glsl */`
  vec4 place(vec4 a) {
    vec2 wk = wrapP(a.x, ${BP}.0), xz = vec2(wk.x, a.y);
    if (atStation(xz, 40.0) || shore(xz) < 8.0 || onRoad(xz, 4.0) || town(xz) > 0.2 || inYard(xz, 6.0)) return vec4(0.0);
    if (hash1(vec2(a.z * 0.0123, wk.y + 0.5)) > 0.3) return vec4(0.0);
    float s = slopeAt(xz, 5.0);
    if (s > 0.07 || forestAt(xz, s) > 0.15) return vec4(0.0);
    return vec4(xz.x, land(xz), xz.y, a.w + 10.0);
  }`);
  const geo = joinParts([[new THREE.CylinderGeometry(0.66, 0.66, 1.25, 16).rotateZ(Math.PI / 2).translate(0, 0.6, 0), 0]]);
  kind('bale');
  propMesh(geo, bales, /* glsl */`
  void main() {
    vec4 q = inst();
    if (q.w <= 0.0) { ${HIDE} }
    float a = q.w - 10.0, c = cos(a), s = sin(a);
    vP = q.xyz + vec3(c * position.x - s * position.z, position.y - 0.08, s * position.x + c * position.z);
    vN = vec3(c * normal.x - s * normal.z, normal.y, s * normal.x + c * normal.z);
    vPart = hash1(q.xz);
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`, /* glsl */`
  void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
    vec3 alb = vPart < 0.8 ? vec3(0.8, 0.82, 0.8) : vec3(0.45, 0.6, 0.42);
    vec3 c = propLit(vP, N, alb, 1.0, 0.0);
    // The plastic wrap has a soft sheen.
    c += sunC() * uDay * 0.08 * pow(max(dot(reflect(-uSun, N), V), 0.0), 20.0);
    gl_FragColor = vec4(mix(c, hazeCol(-V, vP), hazeAmt(vP)), 1.0);
  }`);
}
{
  // Timber power poles along the road, every 42 m, with three sagging wires.
  const GAP = 42, NP = 64, d = new Float32Array(NP * 4);
  for (let i = 0; i < NP; i++) d.set([i * GAP, 0, i, 0], i * 4);
  const poles = placer(d, /* glsl */`
  vec4 place(vec4 a) {
    vec2 wk = wrapP(a.x, ${GAP * NP}.0);
    float x = wk.x, z = roadZ(x) + 4.5;
    vec2 xz = vec2(x, z);
    if (roadW(x) <= 0.0 || atStation(xz, 30.0) || shore(xz) < 3.0 || inYard(xz, 10.0)) return vec4(0.0);
    // w carries the road's heading for the cross arm.
    return vec4(x, land(xz), z, atan(roadZ(x + 1.0) - roadZ(x)) + 10.0);
  }`, 45);
  const geo = joinParts([
    [new THREE.CylinderGeometry(0.11, 0.15, 9.6, 6).translate(0, 4.6, 0), 0],
    [new THREE.BoxGeometry(0.14, 0.12, 1.9).translate(0, 8.7, 0), 0],
  ]);
  kind('pole');
  propMesh(geo, poles, /* glsl */`
  void main() {
    vec4 q = inst();
    if (q.w <= 0.0) { ${HIDE} }
    float a = q.w - 10.0, c = cos(a), s = sin(a);
    vP = q.xyz + vec3(c * position.x - s * position.z, position.y, s * position.x + c * position.z);
    vN = vec3(c * normal.x - s * normal.z, normal.y, s * normal.x + c * normal.z);
    vPart = part;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`, /* glsl */`
  void main() {
    vec3 c = propLit(vP, normalize(vN), vec3(0.2, 0.15, 0.11), 1.0, 0.0);
    gl_FragColor = vec4(mix(c, hazeCol(normalize(vP - cameraPosition), vP), hazeAmt(vP)), 1.0);
  }`);
  // Wires: ribbons that face the eye and never thin below a pixel; coverage sets alpha.
  const SEGS = 16, P = [], N = [], T = [];
  for (let wi = 0; wi < 3; wi++) for (let k = 0; k < SEGS; k++) {
    const t0 = k / SEGS, t1 = (k + 1) / SEGS;
    for (const [t, sd] of [[t0, -1], [t1, -1], [t1, 1], [t0, -1], [t1, 1], [t0, 1]]) { P.push(t, sd, wi); N.push(0, 1, 0); T.push(0); }
  }
  const wg = new THREE.InstancedBufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  wg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  wg.setAttribute('part', new THREE.Float32BufferAttribute(T, 1));
  kind('pole');
  propMesh(wg, poles, /* glsl */`
  varying float vA;
  void main() {
    vec4 q0 = inst();
    int j = (GID + 1) % ${NP};
    vec4 q1 = texelFetch(tPl, ivec2(j % ${PW}, j / ${PW}), 0);
    if (q0.w <= 0.0 || q1.w <= 0.0 || abs(q1.x - q0.x - ${GAP}.0) > 1.0) { ${HIDE} }
    vec3 d = normalize(q1.xyz - q0.xyz);
    vec3 across = normalize(vec3(-d.z, 0.0, d.x));
    float wi = position.z, t = position.x;
    vec3 off = across * (wi - 1.0) * 0.8 + vec3(0.0, wi == 1.0 ? 9.35 : 8.78, 0.0);
    vec3 p = mix(q0.xyz, q1.xyz, t) + off - vec3(0.0, 0.9 * 4.0 * t * (1.0 - t), 0.0);
    float dist = length(p - cameraPosition);
    float wd = max(0.022, dist * 0.0011);
    vec3 side = normalize(cross(d, p - cameraPosition));
    vP = p + side * position.y * wd * 0.5;
    vN = vec3(0.0, 1.0, 0.0);
    vPart = 0.0;
    vA = 0.022 / wd;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`, /* glsl */`
  varying float vA;
  void main() {
    vec3 c = propLit(vP, vec3(0.0, 1.0, 0.0), vec3(0.04), 1.0, 0.0);
    gl_FragColor = vec4(mix(c, hazeCol(normalize(vP - cameraPosition), vP), hazeAmt(vP)), clamp(vA, 0.0, 1.0) * 0.9);
  }`, { transparent: true, order: 1 });
}

// Load order: props/fences runs first.
import './fences.ts';
import * as THREE from 'three';
import { ROUTE } from '../route/load.ts';
import { TILE, f8 } from '../world/base.ts';
import { HIDE, joinParts, kind, placer, propMesh } from './kit.ts';

// Noise walls (walls.json): 4 m sections along the motorways and the line.
// Each vertex sits on the ground below it, so a wall follows the land.
if (ROUTE.walls.length) {
  // An item is x, z, the heading, and the height packed over the heading: heading + 20 * half metres.
  const W = ROUTE.walls, it = new Float32Array(W.length);
  for (let i = 0; i < W.length; i += 4) it.set([W[i], W[i + 1], W[i + 2], W[i + 2] + 20 * Math.round(W[i + 3] * 2)], i);
  const walls = placer(it, /* glsl */`
  vec4 place(vec4 a) {
    float x = uCamX + mod(a.x - uCamX + ${f8(TILE / 2)}, ${f8(TILE)}) - ${f8(TILE / 2)};
    if (abs(x - uCamX) > 2500.0) return vec4(0.0);
    vec2 xz = vec2(x, a.y);
    return vec4(xz.x, land(xz), xz.y, a.w);
  }`);
  // Local z runs along the wall, x across it. Part 0 is the panel, 1 the post at its end, 2 the coping.
  const geo = joinParts([
    [new THREE.BoxGeometry(0.2, 1, 4.04).translate(0, 0.5, 0), 0],
    [new THREE.BoxGeometry(0.26, 1, 0.24).translate(0, 0.5, 2.0), 1],
    [new THREE.BoxGeometry(0.3, 0.06, 4.04).translate(0, 1, 0), 2],
  ]);
  kind('wall');
  propMesh(geo, walls, /* glsl */`
  varying vec3 vLo;
  varying float vH;
  void main() {
    vec4 q = inst();
    if (q.w <= 0.0) { ${HIDE} }
    float h2 = floor((q.w + 10.0) / 20.0), H = h2 * 0.5;
    float a = q.w - 20.0 * h2 - 1.5707963, c = cos(a), s = sin(a);
    vec2 xz = q.xz + vec2(c * position.x - s * position.z, s * position.x + c * position.z);
    // The foot sinks a little, so a wall on a slope shows no gap.
    vP = vec3(xz.x, land(xz) - 0.3 + position.y * (H + 0.3), xz.y);
    vN = vec3(c * normal.x - s * normal.z, normal.y, s * normal.x + c * normal.z);
    vLo = position;
    vH = H;
    vPart = part;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`, /* glsl */`
  varying vec3 vLo;
  varying float vH;
  void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
    // Grey-green concrete panels in 0.5 m courses; dark steel posts; a pale coping.
    vec3 alb = vec3(0.44, 0.46, 0.42);
    float y = vLo.y * vH;
    alb *= 1.0 - 0.18 * smoothstep(0.03, 0.0, abs(fract(y / 0.5) - 0.5) - 0.47);
    alb *= 0.92 + 0.08 * hash1(vec2(floor(vP.x / 4.0), floor(vP.z / 4.0)));
    if (vPart > 0.5 && vPart < 1.5) alb = vec3(0.2, 0.21, 0.22);
    if (vPart > 1.5) alb = vec3(0.6, 0.6, 0.57);
    vec3 col = propLit(vP, N, alb, 0.9, 0.0);
    gl_FragColor = vec4(mix(col, hazeCol(-V, vP), hazeAmt(vP)), 1.0);
  }`);
}

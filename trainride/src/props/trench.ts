// Load order: props/walls runs first.
import './walls.ts';
import * as THREE from 'three';
import { ROUTE } from '../route/load.ts';
import { TILE, f8 } from '../world/base.ts';
import { HIDE, joinParts, kind, placer, propMesh } from './kit.ts';

// Trench walls (trench.json): where the track runs in a cutting, a concrete wall on the window side.
// An item is the route metre and the wall's height over the track top; a section is 4 m long.
if (ROUTE.trench.length) {
  // The wall's face stands just past the bed's edge.
  const T = ROUTE.trench, n = T.length / 2, it = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) it.set([T[i * 2], -10.45, 0, Math.max(T[i * 2 + 1], 0.5)], i * 4);
  const trench = placer(it, /* glsl */`
  vec4 place(vec4 a) {
    float x = uCamX + mod(a.x - uCamX + ${f8(TILE / 2)}, ${f8(TILE)}) - ${f8(TILE / 2)};
    if (abs(x - uCamX) > 1500.0) return vec4(0.0);
    return vec4(x, 0.0, a.y, a.w);
  }`);
  // Local x runs across the wall, z along it. Part 0 is the wall, 1 the coping on its top.
  const geo = joinParts([
    [new THREE.BoxGeometry(0.5, 1, 4.02).translate(0, 0.5, 0), 0],
    [new THREE.BoxGeometry(0.75, 0.3, 4.02).translate(0.12, -0.15, 0), 1],
  ]);
  kind('trench');
  propMesh(geo, trench, /* glsl */`
  varying vec3 vLo;
  varying float vH;
  void main() {
    vec4 q = inst();
    if (q.w <= 0.0) { ${HIDE} }
    // The wall stands from the trench floor under the bed to its height over the track top.
    float base = -3.6, top = -2.45 + q.w;
    float y = part < 0.5 ? mix(base, top, position.y) : top + position.y;
    vP = vec3(q.x + position.z, y, q.z + position.x);
    vN = vec3(normal.z, normal.y, normal.x);
    vLo = vec3(position.x, y, q.x + position.z);
    vH = q.w;
    vPart = part;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`, /* glsl */`
  varying vec3 vLo;
  varying float vH;
  void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
    // Board-formed concrete: 4 m panels, 1.2 m pours, faint board grain, rain streaks under the coping.
    vec3 alb = vec3(0.3, 0.295, 0.28) * (0.9 + 0.12 * hash1(vec2(floor(vLo.z / 4.0), 3.0)));
    float joint = smoothstep(0.04, 0.0, abs(fract(vLo.z / 4.0 + 0.5) - 0.5) * 4.0 - 0.01);
    float pour = smoothstep(0.03, 0.0, abs(fract(vLo.y / 1.2) - 0.5) * 1.2 - 0.57);
    alb *= 1.0 - 0.15 * joint - 0.15 * pour;
    alb *= 0.95 + 0.05 * sin(vLo.y * 40.0 + hash1(vec2(floor(vLo.z * 5.0), 1.0)) * 6.0);
    float streak = smoothstep(0.6, 1.0, hash1(vec2(floor(vLo.z * 2.0), 7.0))) * smoothstep(-2.45 + vH - 2.5, -2.45 + vH, vLo.y);
    alb *= 1.0 - 0.25 * streak * (0.5 + 0.5 * uRain);
    if (vPart > 0.5) alb = vec3(0.4, 0.39, 0.37);
    vec3 col = propLit(vP, N, alb, 0.85, 0.0);
    gl_FragColor = vec4(mix(col, hazeCol(-V, vP), hazeAmt(vP)), 1.0);
  }`);
}

// Load order: props/walls runs first.
import './walls.ts';
import * as THREE from 'three';
import { ROUTE } from '../route/load.ts';
import { TILE, f8 } from '../world/base.ts';
import { HIDE, joinParts, placer, propMesh } from './kit.ts';

// Sign gantries over the roads (gantries.json): two lattice posts, a truss, two blue signs.
// An item is the centre x, z, the span's heading, and the span packed over the heading: heading + 20 * metres.
if (ROUTE.gantries.length) {
  const G = ROUTE.gantries, it = new Float32Array(G.length);
  for (let i = 0; i < G.length; i += 4) it.set([G[i], G[i + 1], G[i + 2], G[i + 2] + 20 * Math.round(G[i + 3])], i);
  const gantries = placer(it, /* glsl */`
  vec4 place(vec4 a) {
    float x = uCamX + mod(a.x - uCamX + ${f8(TILE / 2)}, ${f8(TILE)}) - ${f8(TILE / 2)};
    if (abs(x - uCamX) > 3000.0) return vec4(0.0);
    vec2 xz = vec2(x, a.y);
    return vec4(xz.x, land(xz), xz.y, a.w);
  }`, 60);
  // Local z runs along the span, from -0.5 to 0.5 for the truss and signs; x points along the road.
  // Part 0: the posts, at the span's ends at their own width. 1: the truss. 2: the signs.
  const geo = joinParts([
    [new THREE.BoxGeometry(0.7, 7.4, 0.7).translate(0, 3.7, 0.5), 0],
    [new THREE.BoxGeometry(0.7, 7.4, 0.7).translate(0, 3.7, -0.5), 0],
    [new THREE.BoxGeometry(1.1, 1.3, 1.0).translate(0, 6.75, 0), 1],
    [new THREE.BoxGeometry(0.12, 2.6, 0.3).translate(-0.62, 5.6, -0.2), 2],
    [new THREE.BoxGeometry(0.12, 2.6, 0.3).translate(-0.62, 5.6, 0.2), 2],
  ]);
  propMesh(geo, gantries, /* glsl */`
  varying vec3 vLo;
  void main() {
    vec4 q = inst();
    if (q.w <= 0.0) { ${HIDE} }
    float span = floor((q.w + 10.0) / 20.0);
    float a = q.w - 20.0 * span - 1.5707963, c = cos(a), s = sin(a);
    // Posts keep their width at the span's ends; the truss and signs stretch with the span.
    float z = part < 0.5 ? sign(position.z) * span * 0.5 + (position.z - sign(position.z) * 0.5) : position.z * span;
    vec2 xz = q.xz + vec2(c * position.x - s * z, s * position.x + c * z);
    vP = vec3(xz.x, q.y + position.y - 0.2, xz.y);
    vN = vec3(c * normal.x - s * normal.z, normal.y, s * normal.x + c * normal.z);
    vLo = vec3(position.x, position.y, z);
    vPart = part;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`, /* glsl */`
  varying vec3 vLo;
  void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
    // Galvanised steel lattice: grey with dark diagonal gaps.
    vec3 alb = vec3(0.5, 0.51, 0.52);
    float sheen = 0.2;
    if (vPart < 1.5) {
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

import { linFit } from '../../../shared/stim.js';
import * as THREE from 'three';
import { VS } from './light.ts';
import { type Vec2 } from '../values.ts';
import { LIGHT, shack, U } from '../main.ts';
export const lin = (L: number, C: number, h: number) => linFit(L, C, h);
// The seating room's glass: warm light through condensation, people as soft shapes.
// Who sits in the seating room: x, standing (0 sat, 1 up), presence, lean.
export const SIT_N = 5;

/* ---------- surfaces ---------- */
// One material maker for every lit box.
// ribs: corrugation on painted panels; tiles: a grid on the back wall.
export function surface({ alb, inside = 0, gloss = 0, ribs = 0, tiles = 0, rim = 0 }: { alb: number[]; inside?: number; gloss?: number; ribs?: number; tiles?: number; rim?: number }) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uAlb: { value: new THREE.Vector3(...alb) }, uIn: { value: inside }, uGloss: { value: gloss }, uRibs: { value: ribs }, uTiles: { value: tiles }, uRim: { value: rim } },
    vertexShader: VS,
    fragmentShader: /* glsl */`
    ${LIGHT}
    uniform vec3 uAlb;
    uniform float uIn, uGloss, uRibs, uTiles, uRim;
    varying vec3 vP, vN;
    void main() {
      vec3 n = normalize(vN);
      vec3 alb = uAlb;
      if (uRibs > 0.0) {
        // Vertical ribs run across walls that face front, back or sideways.
        float u = abs(n.z) > 0.5 ? vP.x : vP.z;
        float s = sin(u * 6.2832 / 0.14);
        if (abs(n.y) < 0.5) n = normalize(n + (abs(n.z) > 0.5 ? vec3(1, 0, 0) : vec3(0, 0, 1)) * s * 0.25 * uRibs);
        alb *= 0.92 + 0.08 * s;
      }
      if (uTiles > 0.0) {
        // Grout lines, filtered so they do not shimmer.
        vec2 g = vec2(vP.x + vP.z, vP.y) / 0.06;
        vec2 t = abs(fract(g) - 0.5), fw = fwidth(g) + 1e-4;
        vec2 line = 1.0 - smoothstep(0.47 - fw, 0.47 + fw, t);
        alb *= mix(0.72, 1.0, line.x * line.y);
      }
      // Contact shade: outside walls darken where they meet the ground.
      if (uIn < 0.5) alb *= mix(0.45, 1.0, smoothstep(0.0, 0.9, vP.y));
      vec3 v = normalize(cameraPosition - vP);
      vec3 c = shade(vP, n, v, alb, uGloss, uIn);
      // A soft rim: the town's glow catches the frituur's edges, lifting it off the square.
      if (uRim > 0.0) c += uRim * vec3(0.16, 0.11, 0.1) * pow(1.0 - max(dot(n, v), 0.0), 2.5) * smoothstep(0.2, 1.6, vP.y);
      gl_FragColor = vec4(haze(c, vP), 1.0);
    }`,
    // r187 types drop derivatives (WebGL2 always has them); the value stays as it was.
    extensions: { derivatives: true } as unknown as THREE.ShaderMaterialParameters['extensions'],
  });
}
// A box from its corner bounds.
export function box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: THREE.Material, parent: THREE.Object3D = shack) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  parent.add(m);
  return m;
}
// A flat wall from an outline in x and y, between z0 and z1.
export function slab(pts: Vec2[], z0: number, z1: number, mat: THREE.Material, parent: THREE.Object3D = shack) {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false });
  g.translate(0, 0, z0);
  const m = new THREE.Mesh(g, mat);
  parent.add(m);
  return m;
}

// Load order: station/shed runs first.
import './shed.ts';
import * as THREE from 'three';
import { ROUTE } from '../route/load.ts';
import { UGX } from '../world/land.ts';
import { PCOVER, PL, platform, pstrip, solid } from './platform.ts';

// ride.json names the underground stations.
// Each gets a low concrete hall round its platform.
// The platform group stands at z = -5.95; every z below is a world z.
export const under = new THREE.Group();
under.visible = false;
if ((ROUTE.ride.underground ?? []).length) {
  platform.add(under);
  // X is half the hall's length, Y0 the floor, YC the ceiling.
  // ZN is our side, ZT the tube's far wall, ZF the back wall.
  const PZ = -5.95, X = UGX, Y0 = -2.5, YC = 3.4, ZN = 4, ZT = -10.5, ZF = -18.5;
  // Cover of a box of half width hw, blurred over b metres.
  const BOXC = /* glsl */`float boxc(float d, float hw, float b) { return clamp((hw - abs(d)) / max(b, 0.02) + 0.5, 0.0, 1.0); }`;
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    under.add(o);
    return o;
  };
  // A slab along the hall, from world z0 to z1, y0 to y1.
  const slab = (z0: number, z1: number, y0: number, y1: number, x = 2 * X) =>
    new THREE.BoxGeometry(x, y1 - y0, Math.abs(z1 - z0)).translate(0, (y0 + y1) / 2, (z0 + z1) / 2 - PZ);
  const concrete = solid(/* glsl */`
    alb = vec3(0.3, 0.29, 0.27) * (0.88 + 0.24 * vnoise(vec2(x * 0.2, vP.y * 0.6)));
    shade = 0.0;
  `);
  // The ceiling: bare concrete with a cross beam every 7.5 m.
  // Two rows of tube fittings run over the platform.
  add(slab(ZN, ZF, YC, YC + 0.4), solid(/* glsl */`
    float lz = vP.z - uPz, bl = uSmear + fwidth(x);
    if (N.y < -0.5) {
      alb = vec3(0.32, 0.31, 0.29) * (0.9 + 0.2 * vnoise(vec2(x * 0.3, lz * 0.5)));
      float beam = boxc(mod(x + 3.75, 7.5) - 3.75, 0.25, bl);
      alb *= 1.0 - 0.35 * beam * min(1.0, 0.3 / (0.3 + uSmear));
      // Each fitting is 1.5 m long, with a 0.3 m gap.
      // At speed the row blurs to its mean.
      float on = mix(boxc(mod(x, 1.8) - 0.9, 0.75, bl), 0.83, smoothstep(0.05, 0.3, uSmear));
      float s = (smoothstep(0.08, 0.06, abs(lz + 3.6)) + smoothstep(0.08, 0.06, abs(lz + 8.4))) * on;
      glow = UGC * s * 2.2;
    } else alb = vec3(0.25);
    shade = 0.0;
  `, BOXC));
  // The back wall: cream glazed tiles over a dark dado.
  // Lit posters hang along it.
  add(new THREE.PlaneGeometry(2 * X, YC - Y0).translate(0, (Y0 + YC) / 2, ZF - PZ), solid(/* glsl */`
    float bl = uSmear + fwidth(x), y = vP.y;
    float fine = min(1.0, 0.02 / (0.02 + bl));
    float jx = (0.5 - abs(fract(x / 0.3) - 0.5)) * 0.3, jy = (0.5 - abs(fract(y / 0.15) - 0.5)) * 0.15;
    float grout = max((1.0 - smoothstep(0.0, 0.006 + bl * 0.5, jx)) * fine, 1.0 - smoothstep(0.0, 0.006 + fwidth(y), jy));
    vec3 tile = vec3(0.62, 0.58, 0.48) * (1.0 + 0.12 * fine * (vnoise(vec2(floor(x / 0.3), floor(y / 0.15)) * 0.7) - 0.5));
    // The dado, 0.8 m high over the platform, is a darker glaze.
    // A slim blue band runs above the posters.
    tile = mix(tile, vec3(0.2, 0.19, 0.15), step(y, -1.1));
    tile = mix(tile, vec3(0.16, 0.18, 0.22), boxc(y - 2.0, 0.09, 0.02));
    alb = mix(tile, tile * 0.55, grout * 0.6);
    // A poster every 18 m, lit from behind, in a dark frame.
    float px = mod(x + 9.0, 18.0) - 9.0, pid = floor((x + 9.0) / 18.0);
    float pc = boxc(px, 1.5, bl) * boxc(y - 0.55, 0.95, 0.02);
    float pf = boxc(px, 1.62, bl) * boxc(y - 0.55, 1.07, 0.02) - pc;
    vec3 ad = (0.5 + 0.3 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + fract(pid * 0.37)))) * (0.6 + 0.4 * vnoise(vec2(px * 0.7 + pid * 7.0, y * 0.9)));
    ad = mix(ad, vec3(0.85), smoothstep(0.75, 0.8, vnoise(vec2(px * 2.0 + pid, y * 3.0))) * fine);
    alb = mix(mix(alb, vec3(0.06), pf), ad * 0.3, pc);
    glow = ad * pc * 0.5;
    shade = 0.0;
  `, BOXC));
  // The floor runs from the track bed's edge to the back wall.
  add(new THREE.PlaneGeometry(2 * X, ZT + 0.5 - ZF).rotateX(-Math.PI / 2).translate(0, Y0, (ZT + 0.5 + ZF) / 2 - PZ), solid(/* glsl */`
    alb = vec3(0.1, 0.095, 0.09) * (0.8 + 0.4 * vnoise(vec2(x * 0.5, vP.z * 0.5)));
  `));
  // Each end closes round the tube's mouth.
  // A wall stands past its far side, a header over the tracks.
  for (const s of [-1, 1]) {
    add(slab(ZT, ZF, Y0 - 0.1, YC, 0.5).translate(s * (X + 0.25), 0, 0), concrete);
    add(slab(ZN, ZT, YC, 6.6, 0.5).translate(s * (X + 0.25), 0, 0), concrete);
  }
  // Square columns stand every 9 m down the platform's middle.
  // They keep clear of the signs and the benches.
  const COLX = Array.from({ length: 34 }, (_, i) => -148.5 + 9 * i).filter(x => Math.abs(x) < PL / 2 - 10);
  under.add(pstrip(new THREE.PlaneGeometry(1, YC + 1.9).translate(0, (YC - 1.9) / 2, -5.85), 0.7, COLX, 3, false, /* glsl */`
void main() {
  float cov = ${PCOVER('0.7')};
  // Pale paint over a dark plinth.
  // The edges turn away from the light.
  vec3 c = litBy(vW, vec3(0.0, 0.0, 1.0), vec3(0.5, 0.48, 0.44));
  c *= 1.0 - 0.45 * smoothstep(-0.9, -1.0, vW.y);
  c *= 1.0 - 0.3 * smoothstep(0.26, 0.35, abs(vL.x) - uSmear * 0.5);
  gl_FragColor = vec4(c, cov);
}`));
}

// Load order: station/shed runs first.
import './shed.ts';
import * as THREE from 'three';
import { ROUTE } from '../route/load.ts';
import { OUTU, UGL, UGX } from '../world/land.ts';
import { PCOVER, PL, platform, pstrip, ramps, solid } from './platform.ts';
import { standing } from './hall.ts';

// ride.json names the underground stations.
// Each gets a low concrete hall round its platform, as at Brussel-Centraal.
// Past our platform: two tracks, an island, two tracks, the wall.
// The platform group stands at z = -5.95; every z below is a world z.
export const under = new THREE.Group();
under.visible = false;
// Trains that may stand at the second island's two tracks.
const stands: THREE.Mesh[] = [];
// On each visit a train stands at one of them, or at none.
export function rollStand() {
  const r = Math.random();
  stands.forEach((m, i) => { m.visible = r < 0.6 && i === (r < 0.3 ? 0 : 1); m.position.x = -50 * Math.random(); });
}
if ((ROUTE.ride.underground ?? []).length) {
  platform.add(under);
  // X is half the hall's length, Y0 the floor, YC the ceiling.
  // ZN is our side, ZT the tube's far wall, ZF the back wall.
  const PZ = -5.95, X = UGX, Y0 = -2.5, YC = 3.4, ZN = 4, ZT = -10.5, ZF = -43.3;
  // The tracks past our platform, by their middle lines.
  const TZ = [-18.7, -23.2, -36.3, -40.8];
  // The second island's edges stand 1.65 m past its tracks' middles.
  const IN = TZ[1] - 1.65, IF = TZ[2] + 1.65;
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
  // Rows of tube fittings run over the platforms and the far tracks.
  add(slab(ZN, ZF, YC, YC + 0.4), solid(/* glsl */`
    float lz = vP.z - uPz, bl = uSmear + fwidth(x);
    if (N.y < -0.5) {
      alb = vec3(0.32, 0.31, 0.29) * (0.9 + 0.2 * vnoise(vec2(x * 0.3, lz * 0.5)));
      float beam = boxc(mod(x + 3.75, 7.5) - 3.75, 0.25, bl);
      alb *= 1.0 - 0.35 * beam * min(1.0, 0.3 / (0.3 + uSmear));
      // Each fitting is 1.5 m long, with a 0.3 m gap.
      // At speed the row blurs to its mean.
      float on = mix(boxc(mod(x, 1.8) - 0.9, 0.75, bl), 0.83, smoothstep(0.05, 0.3, uSmear));
      float s = 0.0;
      ${UGL.map(z => `s += smoothstep(0.08, 0.06, abs(lz - (${z.toFixed(2)})));`).join('\n      ')}
      glow = UGC * s * on * 2.2;
    } else alb = vec3(0.25);
    shade = 0.0;
  `, BOXC));
  // The back wall: cream glazed tiles over a dark dado.
  // Lit posters hang along it; the name panel stands between them.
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
    // A 4 m name panel stands every 36 m.
    // Six taps blur it along the wall.
    float nx = mod(x + 9.0, 36.0) - 18.0;
    if (abs(nx) < 2.0 + bl && abs(y - 0.6) < 0.35) {
      vec3 c = vec3(0.0);
      float a = 0.0;
      for (int i = 0; i < 6; i++) {
        float u = nx + ((float(i) + 0.5) / 6.0 - 0.5) * uSmear;
        if (abs(u) < 2.0) { c += texture2D(tSign, vec2(u / 4.0 + 0.5, (y - 0.25) / 0.7)).rgb; a += 1.0; }
      }
      alb = mix(alb, c / max(a, 1.0), a / 6.0);
    }
    shade = 0.0;
  `, BOXC + 'uniform sampler2D tSign;'));
  // The floor: dark ballast, and the four far tracks on their sleepers.
  add(new THREE.PlaneGeometry(2 * X, ZT + 0.5 - ZF).rotateX(-Math.PI / 2).translate(0, Y0, (ZT + 0.5 + ZF) / 2 - PZ), solid(/* glsl */`
    float bl = uSmear + fwidth(x), bz = 0.01 + fwidth(vP.z);
    alb = vec3(0.1, 0.095, 0.09) * (0.8 + 0.4 * vnoise(vec2(x * 0.5, vP.z * 0.5)));
    for (int i = 0; i < 4; i++) {
      float tz = vP.z - (i == 0 ? ${TZ[0]} : i == 1 ? ${TZ[1]} : i == 2 ? ${TZ[2]} : ${TZ[3]});
      // Concrete sleepers every 0.6 m; at speed they blur to their mean.
      float sl = mix(boxc(mod(x, 0.6) - 0.3, 0.13, bl), 0.43, smoothstep(0.05, 0.3, uSmear)) * boxc(tz, 1.3, bz);
      alb = mix(alb, vec3(0.26, 0.25, 0.23), sl);
      // Two steel rails, 1.435 m apart, catch the tube light.
      alb = mix(alb, vec3(0.55, 0.55, 0.56), boxc(abs(tz) - 0.7175, 0.04, bz));
    }
  `, BOXC));
  // The second island: asphalt, with coping and a white line each side.
  const isl = solid(/* glsl */`
    float lz = vP.z - uPz, dz = min(${(IN - PZ).toFixed(2)} - lz, lz - ${(IF - PZ).toFixed(2)});
    if (N.y > 0.5) {
      alb = vec3(0.3, 0.29, 0.27) * (0.96 + 0.08 * vnoise(vec2(x * 0.5, lz * 0.9)));
      alb = mix(alb, vec3(0.46, 0.45, 0.42), 1.0 - smoothstep(0.34, 0.36, dz));
      alb = mix(alb, vec3(0.85, 0.85, 0.83), smoothstep(1.18, 1.2, dz) * smoothstep(1.32, 1.3, dz));
    } else {
      alb = vec3(0.24, 0.235, 0.225) * (0.6 + 0.4 * smoothstep(-2.5, -1.95, vP.y));
    }
  `);
  isl.side = THREE.DoubleSide;
  add(slab(IN, IF, -2.5, -1.9, PL), isl);
  ramps(under, PL / 2, IN - PZ, IF - PZ, isl);
  // Square columns stand every 9 m down each platform's middle.
  // They keep clear of the signs and the benches.
  const COLX = Array.from({ length: 34 }, (_, i) => -148.5 + 9 * i).filter(x => Math.abs(x) < PL / 2 - 10);
  for (const z of [-5.85, (IN + IF) / 2 + 0.35 - PZ]) under.add(pstrip(new THREE.PlaneGeometry(1, YC + 1.9).translate(0, (YC - 1.9) / 2, z), 0.7, COLX, 3, false, /* glsl */`
void main() {
  float cov = ${PCOVER('0.7')};
  // Pale paint over a dark plinth.
  // The edges turn away from the light.
  vec3 c = litBy(vW, vec3(0.0, 0.0, 1.0), vec3(0.5, 0.48, 0.44));
  c *= 1.0 - 0.45 * smoothstep(-0.9, -1.0, vW.y);
  c *= 1.0 - 0.3 * smoothstep(0.26, 0.35, abs(vL.x) - uSmear * 0.5);
  gl_FragColor = vec4(c, cov);
}`));
  // Benches on the second island, between its columns.
  {
    const xs = [-112, -76, -40, -4, 32, 68, 104];
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), solid(/* glsl */`alb = vec3(0.13, 0.14, 0.15);`), xs.length * 2);
    const m = new THREE.Matrix4(), z = IN - 2.2 - PZ;
    xs.forEach((x, i) => {
      im.setMatrixAt(2 * i, m.makeScale(1.8, 0.07, 0.42).setPosition(x, -1.45, z));
      im.setMatrixAt(2 * i + 1, m.makeScale(1.8, 0.42, 0.05).setPosition(x, -1.15, z - 0.22));
    });
    im.frustumCulled = false;
    under.add(im);
  }
  // A train may stand at either of the second island's tracks.
  // The hall's tubes light it the same at any hour.
  // So it takes a fixed dry day, with no sun.
  const HALLU = Object.assign({}, OUTU, { uDay: { value: 1 }, uRain: { value: 0 }, uDusk: { value: 0 } });
  for (const zt of [TZ[1], TZ[2]]) {
    const m = standing(-90, 180, zt - PZ, HALLU);
    m.frustumCulled = false;
    m.visible = false;
    under.add(m);
    stands.push(m);
  }
}

// Load order: line/bed runs first.
import './bed.ts';
import * as THREE from 'three';
import { state } from '../state.ts';
import { ROUTE } from '../route/load.ts';
import { NOISE, TILE, out } from '../world/base.ts';
import { OUTU, UGX } from '../world/land.ts';
import { HAZE } from '../sky/haze.ts';
import { TRAIN, TUNL } from './train.ts';
import { solid, worldVS } from '../station/platform.ts';

/* Tunnels: a lined tube round both tracks, and a portal face at each mouth. */
// The tube's section, across the line (z) and up (y): our side wall, the vault, the far wall.
const TUBE = [[4, -2.6], [4, 3.5], [1.5, 6.2], [-8, 6.2], [-10.5, 3.5], [-10.5, -2.6]];
export const tube = (() => {
  const pos = [], nrm = [];
  // Both walls reach 1.4 m below the bed, so no gap shows at the far wall's foot.
  const SEC = TUBE.map(([z, y], i) => [z, i === 0 || i === TUBE.length - 1 ? -4 : y]);
  for (let i = 0; i < SEC.length - 1; i++) {
    const [z0, y0] = SEC[i], [z1, y1] = SEC[i + 1];
    // The normal faces the tube's middle.
    let nz = -(y1 - y0), ny = z1 - z0;
    const l = Math.hypot(nz, ny), mz = (z0 + z1) / 2, my = (y0 + y1) / 2;
    nz /= l; ny /= l;
    if (nz * (-3 - mz) + ny * (1.5 - my) < 0) { nz = -nz; ny = -ny; }
    for (const [x, y, z] of [[-1500, y0, z0], [1500, y0, z0], [1500, y1, z1], [-1500, y0, z0], [1500, y1, z1], [-1500, y1, z1]]) { pos.push(x, y, z); nrm.push(0, ny, nz); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: OUTU,
    side: THREE.DoubleSide,
    vertexShader: worldVS,
    fragmentShader: /* glsl */`
    varying vec3 vP;
    varying vec3 vN;
    uniform float uSmear;
    ${NOISE}
    ${TRAIN}
    ${HAZE}
    ${TUNL}
    uniform vec2 uStn;
    uniform float uUnder;
    // Cover of a box of half width hw at distance d, blurred over b metres.
    float boxc(float d, float hw, float b) { return clamp((hw - abs(d)) / max(b, 0.02) + 0.5, 0.0, 1.0); }
    void main() {
      if (tunIn(vP.x) < 0.5) discard;
      // An underground station's hall takes the tube's place.
      if (uUnder > 0.5 && abs(vP.x - uStn.x) < ${UGX}.0) discard;
      vec3 N = normalize(vN);
      float x = vP.x, y = vP.y;
      // The motion smear and the pixel's own size blur every pattern along the tube.
      float bl = uSmear + fwidth(x);
      float far = smoothstep(0.5, 0.8, N.z);
      // Grey concrete lining, sooty low down, with wet streaks.
      vec3 alb = vec3(0.2, 0.195, 0.185) * (0.85 + 0.3 * vnoise(vec2(x * 0.05, y * 0.3)));
      alb *= mix(0.5, 1.0, smoothstep(-2.6, 0.8, y));
      alb *= 1.0 - 0.3 * smoothstep(0.55, 0.8, vnoise(vec2(x * 0.6, y * 0.04 + 3.0))) * min(1.0, 0.6 / (0.6 + bl));
      // Ring joints every 10 m.
      float jd = mod(x, 10.0) - 5.0;
      alb *= 1.0 - 0.5 * (1.0 - boxc(jd, 4.96, bl)) * min(1.0, 0.08 / (0.08 + bl));
      // Refuge niches every 50 m in the far wall.
      alb *= 1.0 - 0.6 * boxc(mod(x + 12.5, 50.0) - 25.0, 1.0, bl) * boxc(y + 1.4, 1.2, 0.05) * far;
      // A cable tray runs along the far wall.
      float tray = boxc(y - 1.6, 0.1, 0.02) * far;
      alb = mix(alb, vec3(0.06), tray);
      // Light: the wall lamps, the carriage's lit panes, daylight at the mouths.
      vec3 light = vec3(0.004, 0.0045, 0.005) + tunLamps(vP, N);
      float lx = mod(x + 12.5, 25.0) - 12.5, ly = y - 2.3;
      light += TLAMPC * 0.6 / (lx * lx * 0.8 + ly * ly * 1.5 + 0.6) * far;
      float f = abs(fract((x - uCamX) / 2.4 + 0.5) - 0.5) * 2.4;
      light += vec3(1.0, 0.72, 0.45) * mix(smoothstep(0.95, 0.55, f), 0.6, 0.5) * smoothstep(1.7, 0.8, abs(y)) * 0.22 * far;
      light += (skyA(N.y) * 0.8 + sunC() * 0.15) * uDay * tunDay(x);
      vec3 c = alb * light;
      // The lamp fittings glow; a fast pass draws them out into streaks.
      c += TLAMPC * 5.0 * boxc(lx, 0.3, bl) * boxc(ly, 0.07, 0.02) * far * min(1.0, 0.6 / (0.6 + bl));
      gl_FragColor = vec4(c, 1.0);
    }`,
  }));
  m.frustumCulled = false;
  out.add(m);
  return m;
})();
// Each portal face fills the hillside round the tube's mouth.
export const portals = (() => {
  // A headwall: 11 m beyond the far wall and 3.5 m over the vault; the hillside meets it.
  const sh = new THREE.Shape([[6, -3], [6, 9.7], [-22, 9.7], [-22, -3]].map(([a, b]) => new THREE.Vector2(a, b)));
  sh.holes.push(new THREE.Path(TUBE.map(([a, b]) => new THREE.Vector2(a, b))));
  const g = new THREE.ShapeGeometry(sh);
  // Shape (a, b) maps to world (0, b, a): the face stands across the line.
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
  const mat = solid(/* glsl */`
  // Rough concrete, darker toward the ground, with rain streaks.
  alb = vec3(0.3, 0.29, 0.27) * (0.8 + 0.3 * vnoise(vP.zy * 0.4)) * mix(0.6, 1.0, smoothstep(-3.0, 2.0, vP.y));
  alb *= 1.0 - 0.2 * smoothstep(0.5, 0.8, vnoise(vec2(vP.z * 1.5, vP.y * 0.1)));
  alb *= 1.0 - 0.25 * uRain;`);
  mat.side = THREE.DoubleSide;
  return [0, 1].map(() => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; out.add(m); return m; });
})();
// The two hillside meshes.
// fit sizes both to a tunnel's length.
export type Mounds = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] & { fit: (l: number) => void };
// A hillside at each mouth: it closes over the vault, falls away from the line and sinks into the ground.
// u runs out from the mouth (negative is over the tunnel); the cutting wall stands at the tube's far wall.
export const mounds = (() => {
  const Z = [6, -10.5, -10.5, -14, -20, -28, -40, -55, -72, -90];
  // Full height over the tunnel; outside the mouth it falls away over 45 m.
  const top = (u: number) => 19 * (1 - THREE.MathUtils.smoothstep(u, 0, 45));
  // MathUtils.smoothstep needs its low edge first, so the profile runs on -z.
  const prof = (z: number) => z > -10.5 ? 1 : 1 - THREE.MathUtils.smoothstep(-z, 25, 90);
  // Over the tunnel each mound reaches half way, so the two meet in the middle.
  const geo = (len: number) => {
    const um = -Math.min(200, len / 2), U = [um, um / 2, -10, 0, 0.05, 8, 18, 30, 45], pos = [], idx = [];
    for (let i = 0; i < U.length; i++) for (let j = 0; j < Z.length; j++) {
      // Out from the mouth nothing spans the line: the first row folds onto the cutting wall's foot.
      if (U[i] > 0 && j === 0) { pos.push(U[i], -3, -10.5); continue; }
      // The second -10.5 row is that foot, down at the bed.
      // The far rim sinks to 30 m down, under the land and the lakes, so no shelf shows.
      pos.push(U[i], j === 2 && U[i] > 0 ? -3 : -30 + (22 + top(U[i])) * prof(Z[j]), Z[j]);
    }
    for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) {
      const a = i * Z.length + j, b = a + Z.length;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const mat = solid(/* glsl */`
  // The smear blurs detail along the line.
  float keep = 1.0 - smoothstep(0.2, 0.8, (fwidth(vP.x) + uSmear) * 1.5);
  // Rock on the cut: limestone in tilted beds, each its own tone, dark seams with moss.
  // Beds differ in thickness: the warp stretches some and squeezes others.
  float strat = vP.y * 0.7 + vP.x * 0.03 + gnoise(vec2(vP.x * 0.04, vP.z * 0.05)) * 2.0 + gnoise(vec2(vP.y * 0.35, 5.0)) * 1.4;
  float layer = fract(strat), tone = hash1(vec2(floor(strat), 3.0));
  float grain = gnoise(vec2(vP.x * 1.3, vP.y * 2.6 + vP.z)) * keep;
  float seam = smoothstep(0.12, 0.0, layer);
  vec3 rock = vec3(0.17, 0.16, 0.14) * (0.55 + 0.7 * tone) * (0.85 + 0.35 * grain) * (1.0 - 0.7 * seam);
  rock *= 0.85 + 0.3 * smoothstep(0.75, 1.0, layer);
  rock = mix(rock, vec3(0.05, 0.085, 0.03), seam * smoothstep(0.35, 0.65, vnoise(vec2(vP.x * 0.25, floor(strat)))) * 0.8);
  // Shrubs cling to the ledges.
  rock = mix(rock, vec3(0.05, 0.09, 0.03) * (0.8 + 0.4 * grain), smoothstep(0.55, 0.75, vnoise(vec2(vP.x * 0.15, vP.y * 0.5))) * smoothstep(0.8, 1.0, layer) * 0.9);
  // Grass on the gentle ground: meadow tones in patches, darker scrub clumps.
  float gp = vnoise(vP.xz * 0.12) * 0.6 + vnoise(vP.xz * 0.6) * 0.4 * keep;
  vec3 grass = mix(vec3(0.07, 0.12, 0.04), vec3(0.11, 0.15, 0.05), gp);
  grass = mix(grass, vec3(0.035, 0.06, 0.025), smoothstep(0.62, 0.72, vnoise(vP.xz * 0.35 + 7.0)) * 0.8);
  // Steepness comes from the face itself; smoothed normals let grass creep down the cut.
  // The edge between grass and rock is ragged, not a straight line.
  float steep = 1.0 - abs(normalize(cross(dFdx(vP), dFdy(vP))).y) + (vnoise(vP.xy * 0.4 + vP.zz * 0.3) - 0.5) * 0.3;
  alb = mix(grass, rock, smoothstep(0.45, 0.6, steep));
  alb *= 1.0 - 0.2 * uRain;`);
  mat.side = THREE.DoubleSide;
  const ms = [0, 1].map(() => { const m = new THREE.Mesh(geo(400), mat); m.frustumCulled = false; m.visible = false; out.add(m); return m; }) as Mounds;
  let len = 400;
  // Fits both mounds to the tunnel's length.
  ms.fit = l => { if (Math.abs(l - len) < 1) return; len = l; for (const m of ms) { m.geometry.dispose(); m.geometry = geo(l); } };
  return ms;
})();
// The tunnels in route metres; each ride lap repeats them.
export const TUNS = ROUTE.tun || [];
// The tunnel round x, or the nearest within 2.5 km; null when none.
export function tunNear(x: number): [number, number] | null {
  const lap = Math.floor(x / TILE) * TILE;
  let best: [number, number] | null = null, bd = 2500;
  for (const [a, b] of TUNS) for (const o of [lap - TILE, lap, lap + TILE]) {
    const d = Math.max(a + o - x, x - b - o, 0);
    if (d < bd) { bd = d; best = [a + o, b + o]; }
  }
  return best;
}
// How far the window is inside a tunnel: 0 outside, 1 past the first 20 m.
state.tunT = 0;

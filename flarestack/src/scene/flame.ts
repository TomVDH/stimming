// The flare flame: a small gas sim at the burner, drawn by a ray march.
/* ---------- K3: volume fluid (ported from cloudbottle/fluid.js) ---------- */
// The method follows Fire: advect, buoyancy, turbulence, vorticity confinement,
// a Jacobi pressure solve, dye transport.
// The grid packs its y slices as tiles in one 2D atlas.
// The box is open on all sides: gas and soot leave it freely.
import {
  BoxGeometry, Color, HalfFloatType, LinearFilter, Mesh, NormalBlending, OrthographicCamera, PlaneGeometry,
  PointLight, RGBAFormat, Scene, ShaderMaterial, Vector3, WebGLRenderTarget,
} from 'three';
import type { Object3D, Texture, WebGLRenderer } from 'three';
import { reduced } from '../../../shared/stim.js';
import { disposeSheets, sheetFlame, sheetWind } from './flamesheet.ts';
import { windAt } from './wind.ts';
import { seaWeather } from '../sea/sea.ts';
import { FOGT, skyU } from './sky.ts';

// Grid size in cells, and tiles per atlas row.
const NX = 48, NY = 64, NZ = 48, TC = 8;
const AW = NX * TC, AH = NZ * Math.ceil(NY / TC);
// Cells are 0.55 m cubes. The burner is the origin; the box reaches downwind.
const CELL = 0.55;
// The weather's wind blows towards +x and +z, so the box sits that way.
const BMIN = [-8, -3.3, -NZ * CELL / 2 + 4], SIZE = [NX * CELL, NY * CELL, NZ * CELL];
// An even count leaves the pressure in slot 0.
const JACOBI = 16;
// Every live setting of the flame; each one has a Dev row.
// gas: the fluid sim. sheet: the noise quad.
export const FLAME = {
  mode: 'gas' as 'gas' | 'sheet',
  // Lift per unit of heat, and pull per unit of soot.
  buoyancy: 16, weight: 0.6,
  turbulence: 58, turbFrequency: 0.42, vorticity: 7, velDamping: 0.08,
  // The weather's wind, as a gain; an added wind in m/s; how hard wind drags the gas.
  weatherWind: 1, windX: 0, windZ: 0, windDrag: 0.55,
  // The burner: gas speed in m/s, and heat per second of burn.
  jet: 22, emit: 1.9,
  // Heat loss per second, soot per unit of lost heat, soot loss per second.
  cooling: 0.75, sootYield: 0.4, dissipation: 0.3,
  // The draw: flame brightness and soot density.
  intensity: 7, density: 0.3,
};
export type FlameKey = Exclude<keyof typeof FLAME, 'mode'>;
const WIND = new Vector3(FLAME.windX, 0, FLAME.windZ);
export const FLAME_COLOR = new Color(1, 0.42, 0.1);

// One entry for each flame: its world place and its strength now.
// level runs about 0.6 to 1.5; the sky and the sea can read it.
export interface FlameState { pos: Vector3; level: number; color: Color }
export const flames: FlameState[] = [];

const f = (n: number) => n.toFixed(5);
const ATLAS = /* glsl */`
const int NX = ${NX}, NY = ${NY}, NZ = ${NZ}, TC = ${TC};
const vec3 NF = vec3(${f(NX)}, ${f(NY)}, ${f(NZ)});
const vec2 ATLAS = vec2(${f(AW)}, ${f(AH)});
const float CELL = ${f(CELL)};
const vec3 BMIN = vec3(${BMIN.map(f).join(', ')});
// The cell this atlas pixel holds.
ivec3 cellOf(vec2 fc) {
  ivec2 p = ivec2(fc);
  int tx = p.x / NX, ty = p.y / NZ;
  return ivec3(p.x - tx * NX, ty * TC + tx, p.y - ty * NZ);
}
bool inside(ivec3 c) { return all(greaterThanEqual(c, ivec3(0))) && c.x < NX && c.y < NY && c.z < NZ; }
vec4 F(sampler2D t, ivec3 c) {
  c = clamp(c, ivec3(0), ivec3(NX - 1, NY - 1, NZ - 1));
  return texelFetch(t, ivec2((c.y % TC) * NX + c.x, (c.y / TC) * NZ + c.z), 0);
}
vec2 tuv(float y, vec2 xz) { return (vec2(mod(y, float(TC)) * NF.x, floor(y / float(TC)) * NF.z) + xz) / ATLAS; }
// Trilinear: bilinear in the tile, a mix between two slices.
vec4 S(sampler2D t, vec3 c) {
  vec2 xz = clamp(c.xz, vec2(0.5), NF.xz - 0.5);
  float y = clamp(c.y - 0.5, 0.0, NF.y - 1.0), y0 = floor(y);
  return mix(texture(t, tuv(y0, xz)), texture(t, tuv(min(y0 + 1.0, NF.y - 1.0), xz)), y - y0);
}
float h31(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vn3(vec3 p) {
  vec3 i = floor(p), u = fract(p);
  u = u * u * (3.0 - 2.0 * u);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), u.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), u.x), u.y),
             mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), u.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), u.x), u.y), u.z);
}
// 1 at the burner mouth, 0 a few cells away.
float mouth(vec3 P) { return smoothstep(2.6, 0.9, length(P.xz)) * smoothstep(2.2, 0.3, abs(P.y - 0.4)); }
`;
const HEAD = `precision highp sampler2D;\n${ATLAS}`;
const PASS_VS = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';

const CURL = `${HEAD}
uniform sampler2D tVel;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  vec3 vR = F(tVel, c + ivec3(1, 0, 0)).xyz, vL = F(tVel, c - ivec3(1, 0, 0)).xyz;
  vec3 vU = F(tVel, c + ivec3(0, 1, 0)).xyz, vD = F(tVel, c - ivec3(0, 1, 0)).xyz;
  vec3 vF = F(tVel, c + ivec3(0, 0, 1)).xyz, vB = F(tVel, c - ivec3(0, 0, 1)).xyz;
  vec3 w = vec3(vU.z - vD.z - (vF.y - vB.y), vF.x - vB.x - (vR.z - vL.z), vR.y - vL.y - (vU.x - vD.x)) / (2.0 * CELL);
  gl_FragColor = vec4(w, length(w));
}`;

// Velocity in metres per second.
const ADVECT_VEL = `${HEAD}
uniform sampler2D tVel, tDye, tCurl;
uniform float uDt, uTime, uJet, uBuoy, uWeight, uTurb, uTurbF, uVort, uDrag, uDamp;
uniform vec3 uWind;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  vec3 pc = vec3(c) + 0.5, P = BMIN + pc * CELL;
  vec3 v = S(tVel, pc - F(tVel, c).xyz * uDt / CELL).xyz;
  vec4 dye = F(tDye, c);
  float soot = dye.r, heat = dye.g;
  // Hot gas rises hard; soot weighs it down a little.
  v.y += (heat * uBuoy - soot * uWeight) * uDt;
  // A drifting noise field tears the flame.
  vec3 q = P * uTurbF + vec3(uTime * 0.2, -uTime * 0.9, uTime * 0.13);
  vec3 n = vec3(vn3(q), vn3(q + 17.1), vn3(q + 41.7)) - 0.5;
  v += n * uTurb * (0.15 + heat) * uDt;
  // Vorticity confinement spins small curls back up into rolls.
  vec4 wC = F(tCurl, c);
  vec3 eta = vec3(F(tCurl, c + ivec3(1, 0, 0)).w - F(tCurl, c - ivec3(1, 0, 0)).w,
                  F(tCurl, c + ivec3(0, 1, 0)).w - F(tCurl, c - ivec3(0, 1, 0)).w,
                  F(tCurl, c + ivec3(0, 0, 1)).w - F(tCurl, c - ivec3(0, 0, 1)).w);
  v += cross(eta / (length(eta) + 1e-5), wC.xyz) * uVort * CELL * uDt;
  // The wind drags the gas along; the drag grows as the gas slows.
  v.xz += (uWind.xz - v.xz) * uDrag * uDt;
  v *= max(1.0 - uDamp * uDt, 0.0);
  // The burner blows gas straight up.
  v = mix(v, vec3(0.0, uJet, 0.0), mouth(P) * 0.9);
  gl_FragColor = vec4(v, 0.0);
}`;

// An open edge passes the gas on at its own speed.
const DIVERGE = `${HEAD}
uniform sampler2D tVel;
float side(ivec3 n, int k, float vc) { return inside(n) ? F(tVel, n)[k] : vc; }
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  vec3 v = F(tVel, c).xyz;
  float d = side(c + ivec3(1, 0, 0), 0, v.x) - side(c - ivec3(1, 0, 0), 0, v.x)
          + side(c + ivec3(0, 1, 0), 1, v.y) - side(c - ivec3(0, 1, 0), 1, v.y)
          + side(c + ivec3(0, 0, 1), 2, v.z) - side(c - ivec3(0, 0, 1), 2, v.z);
  gl_FragColor = vec4(0.5 * d, 0.0, 0.0, 0.0);
}`;

// Pressure is zero outside the box.
const PRESSURE = `
float Pr(sampler2D t, ivec3 c) { return inside(c) ? F(t, c).x : 0.0; }`;
const JACOBI_FS = `${HEAD}${PRESSURE}
uniform sampler2D tP, tDiv;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  float s = Pr(tP, c + ivec3(1, 0, 0)) + Pr(tP, c - ivec3(1, 0, 0)) + Pr(tP, c + ivec3(0, 1, 0))
          + Pr(tP, c - ivec3(0, 1, 0)) + Pr(tP, c + ivec3(0, 0, 1)) + Pr(tP, c - ivec3(0, 0, 1));
  gl_FragColor = vec4((s - F(tDiv, c).x) / 6.0, 0.0, 0.0, 0.0);
}`;
const PROJECT = `${HEAD}${PRESSURE}
uniform sampler2D tP, tVel;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  vec3 g = vec3(Pr(tP, c + ivec3(1, 0, 0)) - Pr(tP, c - ivec3(1, 0, 0)),
                Pr(tP, c + ivec3(0, 1, 0)) - Pr(tP, c - ivec3(0, 1, 0)),
                Pr(tP, c + ivec3(0, 0, 1)) - Pr(tP, c - ivec3(0, 0, 1)));
  vec3 v = F(tVel, c).xyz - 0.5 * g;
  // A light blur with the neighbours damps the grid's checkerboard mode.
  vec3 sum = F(tVel, c + ivec3(1, 0, 0)).xyz + F(tVel, c - ivec3(1, 0, 0)).xyz + F(tVel, c + ivec3(0, 1, 0)).xyz
           + F(tVel, c - ivec3(0, 1, 0)).xyz + F(tVel, c + ivec3(0, 0, 1)).xyz + F(tVel, c - ivec3(0, 0, 1)).xyz;
  gl_FragColor = vec4(mix(v, sum / 6.0, 0.15), 0.0);
}`;

// Dye: r the soot, g the heat.
const ADVECT_DYE = `${HEAD}
uniform sampler2D tVel, tDye;
uniform float uDt, uEmit, uCool, uSoot, uFade;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  vec3 pc = vec3(c) + 0.5, P = BMIN + pc * CELL;
  vec3 back = pc - F(tVel, c).xyz * uDt / CELL;
  vec4 d = S(tDye, back);
  // Gas from outside the box is clean, cold air.
  if (any(lessThan(back, vec3(0.0))) || any(greaterThan(back, NF))) d = vec4(0.0);
  float soot = d.r, heat = d.g;
  // The gas burns out in about a second; the burnt gas leaves soot.
  float lost = heat * min(uCool * uDt, 1.0);
  heat -= lost;
  soot = soot * max(1.0 - uFade * uDt, 0.0) + lost * uSoot;
  heat = max(heat, mouth(P) * uEmit);
  gl_FragColor = vec4(soot, heat, 0.0, 0.0);
}`;

/* ---------- the draw ---------- */
const DRAW_VS = /* glsl */`
out vec3 vP;
out vec3 vCam;
out vec3 vW;
void main() {
  vP = position;
  vW = (modelMatrix * vec4(position, 1.0)).xyz;
  // The eye in the box's own axes, so a turned rig marches right.
  vCam = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const DRAW_FS = `${HEAD}
${FOGT}
in vec3 vW;
uniform sampler2D tDye;
uniform float uTime, uLevel, uGain, uDens;
in vec3 vP;
in vec3 vCam;
const vec3 BMAX = BMIN + NF * CELL;
void main() {
  vec3 rd = normalize(vP - vCam), inv = 1.0 / rd;
  vec3 a = (BMIN - vCam) * inv, b = (BMAX - vCam) * inv;
  vec3 lo = min(a, b), hi = max(a, b);
  float t0 = max(max(lo.x, lo.y), max(lo.z, 0.0)), t1 = min(hi.x, min(hi.y, hi.z));
  if (t1 <= t0) discard;
  const int STEPS = 80;
  float ds = (t1 - t0) / float(STEPS);
  // A jitter per pixel hides the march's layers.
  // It holds still in time, so the flame's edge does not shimmer.
  float t = t0 + ds * h31(vec3(gl_FragCoord.xy, 7.0));
  vec3 C = vec3(0.0);
  float T = 1.0;
  for (int i = 0; i < STEPS; i++) {
    vec3 p = vCam + rd * t;
    t += ds;
    vec3 pc = (p - BMIN) / CELL;
    vec4 d = S(tDye, pc);
    float soot = d.r, heat = d.g;
    if (soot + heat < 0.02) continue;
    // Two sizes of noise climb with the gas and bite into the flame's edge.
    float grain = vn3(p * 1.3 - vec3(0.0, uTime * 13.0, 0.0)) * 0.65 + vn3(p * 3.4 - vec3(uTime * 2.0, uTime * 19.0, 0.0)) * 0.35;
    heat -= (1.0 - grain) * 0.22;
    // Gas under the burn point gives no light: no faint veil round the flame.
    heat = heat * smoothstep(0.1, 0.24, heat);
    soot *= smoothstep(0.05, 0.25, soot);
    vec3 col = mix(vec3(1.0, 0.13, 0.015), vec3(1.0, 0.44, 0.08), smoothstep(0.1, 0.4, heat));
    col = mix(col, vec3(1.0, 0.88, 0.6), smoothstep(0.5, 0.95, heat));
    vec3 emis = col * pow(heat, 1.4) * uGain * uLevel;
    // The flame below lights the soot; the rest of the soot is near black.
    float under = S(tDye, pc - vec3(0.0, 4.0, 0.0)).g;
    vec3 sootCol = vec3(0.014, 0.012, 0.011) + vec3(1.0, 0.42, 0.1) * under * 0.12 * uLevel;
    float sigma = soot * (0.55 + 0.5 * grain) * uDens + heat * 0.22;
    float A = 1.0 - exp(-sigma * ds);
    C += T * (emis * ds * 0.3 + sootCol * A);
    T *= 1.0 - A;
    if (T < 0.02) break;
  }
  // Fog between the eye and the flame takes its light and its soot.
  gl_FragColor = vec4(C, 1.0 - T) * fogT(vW);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/* ---------- one shared sim ---------- */
// Each burner holds both flames; the mode shows one of them.
const pairs: { gas: Mesh; sheet: Mesh }[] = [];
export function setFlameMode(mode: 'gas' | 'sheet') {
  FLAME.mode = mode;
  for (const p of pairs) { p.gas.visible = mode === 'gas'; p.sheet.visible = mode === 'sheet'; }
}
type Pair = [WebGLRenderTarget, WebGLRenderTarget];
interface Fluid { step(renderer: WebGLRenderer, dt: number, t: number, level: number): void; dye(): Texture; free(): void }
let fluid: Fluid | null = null;
let draw: ShaderMaterial | null = null;
const box = new BoxGeometry(SIZE[0], SIZE[1], SIZE[2]).translate(BMIN[0] + SIZE[0] / 2, BMIN[1] + SIZE[1] / 2, BMIN[2] + SIZE[2] / 2);
export function disposeFlames() { disposeSheets(); pairs.length = 0; box.dispose(); fluid?.free(); fluid = null; draw?.dispose(); draw = null; flames.length = 0; }

function makeFluid(): Fluid {
  const grid = () => new WebGLRenderTarget(AW, AH, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, stencilBuffer: false });
  const vel: Pair = [grid(), grid()], dye: Pair = [grid(), grid()], pr: Pair = [grid(), grid()], div = grid(), curl = grid();
  const U = {
    tVel: { value: null as Texture | null }, tDye: { value: null as Texture | null }, tCurl: { value: null as Texture | null },
    tP: { value: null as Texture | null }, tDiv: { value: null as Texture | null },
    uDt: { value: 0 }, uTime: { value: 0 }, uJet: { value: 15 }, uEmit: { value: 1 }, uWind: { value: WIND },
    uBuoy: { value: 0 }, uWeight: { value: 0 }, uTurb: { value: 0 }, uTurbF: { value: 0 }, uVort: { value: 0 }, uDrag: { value: 0 }, uDamp: { value: 0 },
    uCool: { value: 0 }, uSoot: { value: 0 }, uFade: { value: 0 },
  };
  const pass = (fs: string) => new ShaderMaterial({ uniforms: U, vertexShader: PASS_VS, fragmentShader: fs, depthTest: false, depthWrite: false });
  const M = { curl: pass(CURL), vel: pass(ADVECT_VEL), div: pass(DIVERGE), jac: pass(JACOBI_FS), proj: pass(PROJECT), dye: pass(ADVECT_DYE) };
  const tri = new PlaneGeometry(2, 2), quad = new Mesh(tri, M.curl), scene = new Scene(), cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.frustumCulled = false;
  scene.add(quad);
  const swap = (a: Pair) => { const t = a[0]; a[0] = a[1]; a[1] = t; };
  function step(renderer: WebGLRenderer, dt: number, t: number, level: number) {
    // The scene's own frame is in flight; its target comes back after.
    const keep = renderer.getRenderTarget(), xr = renderer.xr.enabled;
    renderer.xr.enabled = false;
    const run = (m: ShaderMaterial, to: WebGLRenderTarget) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
    U.uDt.value = dt; U.uTime.value = t; U.uEmit.value = FLAME.emit * level; U.uJet.value = FLAME.jet * (0.55 + 0.5 * level);
    // A storm tears the flame harder.
    U.uBuoy.value = FLAME.buoyancy; U.uWeight.value = FLAME.weight; U.uTurb.value = FLAME.turbulence * (1 + 1.2 * seaWeather()); U.uTurbF.value = FLAME.turbFrequency;
    U.uVort.value = FLAME.vorticity; U.uDrag.value = FLAME.windDrag; U.uDamp.value = FLAME.velDamping;
    U.uCool.value = FLAME.cooling; U.uSoot.value = FLAME.sootYield; U.uFade.value = FLAME.dissipation;
    // The same wind moves the rain.
    windAt(t, WIND, FLAME.weatherWind);
    WIND.x += FLAME.windX; WIND.z += FLAME.windZ;
    U.tVel.value = vel[0].texture; U.tDye.value = dye[0].texture;
    run(M.curl, curl);
    U.tCurl.value = curl.texture;
    run(M.vel, vel[1]);
    swap(vel);
    U.tVel.value = vel[0].texture;
    run(M.div, div);
    U.tDiv.value = div.texture;
    for (let i = 0; i < JACOBI; i++) { U.tP.value = pr[0].texture; run(M.jac, pr[1]); swap(pr); }
    U.tP.value = pr[0].texture;
    run(M.proj, vel[1]);
    swap(vel);
    U.tVel.value = vel[0].texture;
    run(M.dye, dye[1]);
    swap(dye);
    renderer.xr.enabled = xr;
    renderer.setRenderTarget(keep);
  }
  return {
    step,
    dye: () => dye[0].texture,
    free() { [div, curl, ...vel, ...dye, ...pr].forEach(t => t.dispose()); Object.values(M).forEach(m => m.dispose()); tri.dispose(); },
  };
}

// The flame's strength from the time alone: a slow swell and a fast flutter.
// Now and then the burner surges, then drops back.
const strength = (t: number, seed: number) => {
  const surge = Math.pow(Math.max(0, Math.sin(t * 0.61 + seed) * Math.sin(t * 0.23 + seed * 1.7)), 3);
  return 0.82 + 0.16 * Math.sin(t * 0.9 + seed) * Math.sin(t * 0.37 + seed * 2.1) + 0.09 * Math.sin(t * 7.3 + seed) * Math.sin(t * 11.9 + seed * 0.7) + 0.45 * surge;
};

// Puts a flame on the burner point.
// live: this flame steps the gas and lights the rig's steel.
// Both rigs show one gas, so the far flame costs no second sim.
export function addFlame(tip: Object3D, live: boolean) {
  if (!draw) {
    draw = new ShaderMaterial({
      uniforms: { tDye: { value: null }, uTime: { value: 0 }, uLevel: { value: 1 }, uGain: { value: FLAME.intensity }, uDens: { value: FLAME.density },
        uSFogD: skyU.uSFogD, uSFogH: skyU.uSFogH },
      vertexShader: DRAW_VS, fragmentShader: DRAW_FS,
      // Premultiplied: the flame adds light, the soot covers the sky.
      transparent: true, depthWrite: false, blending: NormalBlending, premultipliedAlpha: true,
    });
  }
  const mat = draw, mesh = new Mesh(box, mat);
  mesh.name = 'flame';
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  tip.add(mesh);
  const state: FlameState = { pos: new Vector3(), level: 1, color: FLAME_COLOR };
  flames.push(state);
  // The glow on the steel comes from the flame's middle, not the burner.
  const glow = live ? new PointLight(FLAME_COLOR, 0, 0, 2) : null;
  if (glow) { glow.position.set(2, 9, 0); tip.add(glow); }
  let last = 0, time = 0, primed = false;
  // The gas moves only in a frame that draws it, so an idle page rests.
  mesh.onBeforeRender = renderer => {
    const now = performance.now(), dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    tip.getWorldPosition(state.pos);
    state.pos.y += 9;
    if (!live) { state.level = flames[0].level; return; }
    if (!fluid) fluid = makeFluid();
    if (!primed) {
      // The flame stands at full height in the first frame.
      for (let i = 0; i < 90; i++) { time += 1 / 30; fluid.step(renderer, 1 / 30, time, strength(time, 0)); }
      primed = true;
    } else if (!reduced() && dt > 0) {
      time += dt;
      // The pilot keeps the flare lit in any weather (Tom, 2026-12-06).
      state.level = strength(time, 0);
      fluid.step(renderer, dt, time, state.level);
    }
    mat.uniforms.tDye.value = fluid.dye();
    mat.uniforms.uTime.value = time;
    mat.uniforms.uLevel.value = state.level;
    mat.uniforms.uGain.value = FLAME.intensity;
    mat.uniforms.uDens.value = FLAME.density;
    if (glow) glow.intensity = 16000 * state.level;
  };
  // The sheet flame keeps its own clock and its own strength.
  const seed = pairs.length * 2.7, sheet = sheetFlame(seed);
  let lastS = 0;
  sheet.mesh.onBeforeRender = () => {
    const now = performance.now(), dt = Math.min(0.05, (now - lastS) / 1000);
    lastS = now;
    if (!reduced()) sheet.U.uTime.value += dt;
    state.level = strength(sheet.U.uTime.value, seed);
    windAt(sheet.U.uTime.value, sheetWind, FLAME.weatherWind / 8);
    sheet.U.uLevel.value = state.level;
    tip.getWorldPosition(state.pos);
    state.pos.y += 9;
    if (glow) glow.intensity = 16000 * state.level;
  };
  tip.add(sheet.mesh);
  pairs.push({ gas: mesh, sheet: sheet.mesh });
  setFlameMode(FLAME.mode);
  return mesh;
}

/* ---------- Dev rows ---------- */
// The rows for the bar's Dev sheet; wake starts the frame loop again.
export function flameDev(wake: () => void) {
  // Every row names its group, or the sheet leaves it loose.
  const row = (id: FlameKey, label: string, min: number, max: number, step: number) => ({
    id: `flame.${id}`, label, type: 'slider' as const, min, max, step, value: FLAME[id], group: 'Flame',
    onInput: (v: number) => { FLAME[id] = v; wake(); },
  });
  return [
    {
      id: 'flame.mode', label: 'Flame', type: 'choice' as const, value: FLAME.mode as string, persist: true, group: 'Flame',
      options: [{ value: 'gas', label: 'Gas sim' }, { value: 'sheet', label: 'Noise sheet' }],
      onPick: (v: string) => { setFlameMode(v === 'sheet' ? 'sheet' : 'gas'); wake(); },
    },
    row('buoyancy', 'Buoyancy', 0, 40, 0.5),
    row('weight', 'Soot weight', 0, 4, 0.05),
    row('turbulence', 'Turbulence', 0, 90, 1),
    row('turbFrequency', 'Turbulence size', 0.05, 1.5, 0.01),
    row('vorticity', 'Vorticity', 0, 12, 0.1),
    row('velDamping', 'Velocity damping', 0, 1, 0.01),
    row('weatherWind', 'Weather wind', 0, 2, 0.05),
    row('windX', 'Added wind along', -20, 20, 0.5),
    row('windZ', 'Added wind across', -20, 20, 0.5),
    row('windDrag', 'Wind drag', 0, 3, 0.05),
    row('jet', 'Jet speed', 2, 45, 0.5),
    row('emit', 'Emit heat', 0, 3, 0.05),
    row('cooling', 'Cooling', 0.1, 4, 0.05),
    row('sootYield', 'Soot yield', 0, 2, 0.05),
    row('dissipation', 'Soot loss', 0, 2, 0.01),
    row('intensity', 'Intensity', 0, 20, 0.1),
    row('density', 'Soot density', 0, 1.5, 0.01),
  ];
}

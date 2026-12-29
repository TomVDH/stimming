// Fluid3d: a small 3D gas on the GPU for three.js on WebGL2, the volume twin of fluid2d.ts (stimming-y6mo).
// The grid packs its y slices as tiles in one 2D float texture.
// The module owns the solve: curl, velocity, divergence, Jacobi pressure, projection and the fixed clock.
// The toy owns what the gas is: its emitters, its dye pass and its drawing.
// The floor is solid; the walls and the roof let gas out.
// Lifted from Steelworks' fume, which took it from Jet hover's first sim. The method follows fire.js.
// It takes three's namespace, so it imports no renderer.
import type * as Three from 'three';
import { FLUID3D_FX } from './fluid3d-fx.js';

type Uniforms = Record<string, { value: unknown }>;

export type Fluid3DOptions = {
  /** Cells in x, y and z. */
  cells: readonly [number, number, number];
  /** Y slices in one row of the atlas. */
  tiles: number;
  /** A cell's side, in world units. */
  cell: number;
  /** The box's low corner, in world units. */
  boxMin: readonly [number, number, number];
  /** The toy's uniforms. Both of its chunks read them. */
  uniforms?: Uniforms;
  /**
   * GLSL for the velocity pass. It declares its own uniforms and defines
   * `float fl3Stuff(vec4 dye)`, the share of a cell that turbulence and vorticity stir, 0 to 1,
   * and `void fl3Emit(inout vec3 v, vec3 P)`, the winds, jets and draughts at the world point P.
   */
  emit: string;
  /** GLSL for the dye pass: its uniforms and `void main`, writing `out vec4 o`. */
  dye: string;
  /**
   * GLSL for gas that expands: its uniforms and `float fl3Swell(vec4 dye, ivec3 c)`,
   * the share of its volume that cell c gains each second. Absent, the gas keeps its volume.
   */
  swell?: string;
  /** How fast the turbulence's noise changes. Default 1. */
  drift?: number;
  /** Values over FLUID3D_FX's defaults. */
  values?: Readonly<Record<string, number>>;
};

const VS = /* glsl */`
in vec3 position;
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// Pressure: zero past the open walls, mirrored at the floor.
const PRESSURE = /* glsl */`
float Pr(sampler2D t, ivec3 c, float pc) {
  if (c.y < 0) return pc;
  if (c.x < 0 || c.z < 0 || c.x >= NX || c.z >= NZ || c.y >= NY) return 0.0;
  return F(t, c).x;
}`;

export function createFluid3D(THREE: typeof Three, renderer: Three.WebGLRenderer, o: Fluid3DOptions) {
  const [NX, NY, NZ] = o.cells, TC = o.tiles;
  const AW = NX * TC, AH = NZ * Math.ceil(NY / TC);
  const f = (n: number) => n.toFixed(6);
  /** The atlas lookups and the noise, for every pass and for the toy's own march. */
  const head = /* glsl */`
precision highp float;
precision highp sampler2D;
const int NX = ${NX}, NY = ${NY}, NZ = ${NZ}, TC = ${TC};
const vec3 NF = vec3(${f(NX)}, ${f(NY)}, ${f(NZ)});
const vec2 ATLAS = vec2(${f(AW)}, ${f(AH)});
const float CELL = ${f(o.cell)};
const vec3 BMIN = vec3(${o.boxMin.map(f).join(', ')});
// The cell this atlas pixel holds.
ivec3 cellOf(vec2 fc) {
  ivec2 p = ivec2(fc);
  int tx = p.x / NX, ty = p.y / NZ;
  return ivec3(p.x - tx * NX, ty * TC + tx, p.y - ty * NZ);
}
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
`;

  const CURL = /* glsl */`${head}
uniform sampler2D tVel;
out vec4 o;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  vec3 vR = F(tVel, c + ivec3(1, 0, 0)).xyz, vL = F(tVel, c - ivec3(1, 0, 0)).xyz;
  vec3 vU = F(tVel, c + ivec3(0, 1, 0)).xyz, vD = F(tVel, c - ivec3(0, 1, 0)).xyz;
  vec3 vF = F(tVel, c + ivec3(0, 0, 1)).xyz, vB = F(tVel, c - ivec3(0, 0, 1)).xyz;
  vec3 w = vec3(vU.z - vD.z - (vF.y - vB.y), vF.x - vB.x - (vR.z - vL.z), vR.y - vL.y - (vU.x - vD.x)) / (2.0 * CELL);
  o = vec4(w, length(w));
}`;

  const ADVECT_VEL = /* glsl */`${head}${o.emit}
uniform sampler2D tVel, tDye, tCurl;
uniform float uDt, uTime, uBuoy, uWeight, uTurb, uTurbFreq, uVort, uDamp;
out vec4 o;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  vec3 pc = vec3(c) + 0.5, P = BMIN + pc * CELL;
  vec3 v0 = F(tVel, c).xyz;
  vec3 v = S(tVel, pc - v0 * uDt / CELL).xyz;
  vec4 dye = F(tDye, c);
  float stuff = fl3Stuff(dye);
  // Heat (g) lifts; the dye (r) weighs, or lifts by a negative weight.
  v.y += (dye.g * uBuoy - dye.r * uWeight) * uDt;
  // Turbulence: a drifting noise field; the projection makes it swirl.
  vec3 q = P * uTurbFreq + vec3(0.0, -uTime * ${f(0.7 * (o.drift ?? 1))}, uTime * ${f(0.23 * (o.drift ?? 1))});
  vec3 n = vec3(vn3(q), vn3(q + 17.1), vn3(q + 41.7)) - 0.5;
  v += n * uTurb * stuff * uDt;
  // Vorticity confinement spins small curls back up into rolls.
  vec4 wC = F(tCurl, c);
  vec3 eta = vec3(F(tCurl, c + ivec3(1, 0, 0)).w - F(tCurl, c - ivec3(1, 0, 0)).w,
                  F(tCurl, c + ivec3(0, 1, 0)).w - F(tCurl, c - ivec3(0, 1, 0)).w,
                  F(tCurl, c + ivec3(0, 0, 1)).w - F(tCurl, c - ivec3(0, 0, 1)).w);
  v += cross(eta / (length(eta) + 1e-5), wC.xyz) * uVort * CELL * stuff * uDt;
  v *= max(1.0 - uDamp * uDt, 0.0);
  fl3Emit(v, P);
  // The floor is solid; the far walls and the roof let gas out.
  if (c.y == 0) v.y = max(v.y, 0.0);
  o = vec4(v, 0.0);
}`;

  const DIVERGE = /* glsl */`${head}${o.swell ? `uniform sampler2D tDye;${o.swell}` : ''}
uniform sampler2D tVel;
out vec4 o;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  vec3 vC = F(tVel, c).xyz;
  float vD = c.y == 0 ? -vC.y : F(tVel, c - ivec3(0, 1, 0)).y;
  float d = F(tVel, c + ivec3(1, 0, 0)).x - F(tVel, c - ivec3(1, 0, 0)).x
          + F(tVel, c + ivec3(0, 1, 0)).y - vD
          + F(tVel, c + ivec3(0, 0, 1)).z - F(tVel, c - ivec3(0, 0, 1)).z;
  o = vec4(0.5 * d${o.swell ? ' - fl3Swell(F(tDye, c), c) * CELL' : ''}, 0.0, 0.0, 0.0);
}`;

  const JACOBI_FS = /* glsl */`${head}${PRESSURE}
uniform sampler2D tP, tDiv;
out vec4 o;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  float pc = F(tP, c).x;
  float s = Pr(tP, c + ivec3(1, 0, 0), pc) + Pr(tP, c - ivec3(1, 0, 0), pc) + Pr(tP, c + ivec3(0, 1, 0), pc)
          + Pr(tP, c - ivec3(0, 1, 0), pc) + Pr(tP, c + ivec3(0, 0, 1), pc) + Pr(tP, c - ivec3(0, 0, 1), pc);
  o = vec4((s - F(tDiv, c).x) / 6.0, 0.0, 0.0, 0.0);
}`;

  const PROJECT = /* glsl */`${head}${PRESSURE}
uniform sampler2D tP, tVel;
out vec4 o;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  float pc = F(tP, c).x;
  vec3 g = vec3(Pr(tP, c + ivec3(1, 0, 0), pc) - Pr(tP, c - ivec3(1, 0, 0), pc),
                Pr(tP, c + ivec3(0, 1, 0), pc) - Pr(tP, c - ivec3(0, 1, 0), pc),
                Pr(tP, c + ivec3(0, 0, 1), pc) - Pr(tP, c - ivec3(0, 0, 1), pc));
  vec3 v = F(tVel, c).xyz - 0.5 * g;
  if (c.y == 0) v.y = max(v.y, 0.0);
  o = vec4(v, 0.0);
}`;

  const dyeFS = `${head}
uniform sampler2D tVel, tDye;
uniform float uDt, uTime;
${o.dye}`;

  const raw = (fs: string, uniforms: Uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
  const grid = () => {
    const t = new THREE.WebGLRenderTarget(AW, AH, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    t.texture.generateMipmaps = false;
    return t;
  };
  type Pair = [Three.WebGLRenderTarget, Three.WebGLRenderTarget];
  const vel: Pair = [grid(), grid()], dye: Pair = [grid(), grid()], pr: Pair = [grid(), grid()], div = grid(), curl = grid();
  const quad = new THREE.Mesh<Three.BufferGeometry, Three.Material>(new THREE.BufferGeometry());
  quad.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  quad.frustumCulled = false;
  const qScene = new THREE.Scene(), qCam = new THREE.Camera();
  qScene.add(quad);
  /** One full-screen pass into rt, or to the canvas for null. The toy draws its own passes with it too. */
  const pass = (m: Three.Material, rt: Three.WebGLRenderTarget | null) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(qScene, qCam); };

  const v: Record<string, number> = { ...FLUID3D_FX.defaults, ...o.values };
  const U = {
    uDt: { value: 1 / 60 }, uTime: { value: 0 },
    uBuoy: { value: 0 }, uWeight: { value: 0 }, uTurb: { value: 0 }, uTurbFreq: { value: 0 }, uVort: { value: 0 }, uDamp: { value: 0 },
  };
  let jacobi = 0;
  /** New knob values; the next step reads them. */
  function set(next: Readonly<Record<string, number>>) {
    Object.assign(v, next);
    U.uBuoy.value = v.buoyancy!; U.uWeight.value = v.weight!; U.uTurb.value = v.turbulence!; U.uTurbFreq.value = v.turbFreq!;
    U.uVort.value = v.vorticity!; U.uDamp.value = v.damping!;
    // An even count leaves the pressure in the slot the next step starts from.
    jacobi = Math.max(2, 2 * Math.round(v.pressure! / 2));
  }
  set({});

  const own = o.uniforms ?? {};
  const mCurl = raw(CURL, { tVel: { value: null } });
  const mAdvV = raw(ADVECT_VEL, { ...own, ...U, tVel: { value: null }, tDye: { value: null }, tCurl: { value: curl.texture } });
  const mDiv = raw(DIVERGE, { ...own, tVel: { value: null }, tDye: { value: null } });
  const mJac = raw(JACOBI_FS, { tP: { value: null }, tDiv: { value: div.texture } });
  const mProj = raw(PROJECT, { tP: { value: null }, tVel: { value: null } });
  const mAdvD = raw(dyeFS, { ...own, uDt: U.uDt, uTime: U.uTime, tVel: { value: null }, tDye: { value: null } });

  /** One step of dt seconds. */
  function step(dt: number) {
    U.uDt.value = dt;
    U.uTime.value += dt;
    mCurl.uniforms.tVel!.value = vel[0].texture;
    pass(mCurl, curl);
    mAdvV.uniforms.tVel!.value = vel[0].texture;
    mAdvV.uniforms.tDye!.value = dye[0].texture;
    pass(mAdvV, vel[1]);
    mDiv.uniforms.tVel!.value = vel[1].texture;
    mDiv.uniforms.tDye!.value = dye[0].texture;
    pass(mDiv, div);
    for (let i = 0; i < jacobi; i++) {
      mJac.uniforms.tP!.value = pr[i & 1]!.texture;
      pass(mJac, pr[(i + 1) & 1]!);
    }
    mProj.uniforms.tP!.value = pr[0].texture;
    mProj.uniforms.tVel!.value = vel[1].texture;
    pass(mProj, vel[0]);
    mAdvD.uniforms.tVel!.value = vel[0].texture;
    mAdvD.uniforms.tDye!.value = dye[0].texture;
    pass(mAdvD, dye[1]);
    dye.reverse();
  }

  let acc = 0;
  /** Banks dt seconds and takes fixed steps of `fixed` seconds, `most` at once at most. */
  function tick(dt: number, fixed = 1 / 60, most = 2) {
    acc = Math.min(acc + dt, fixed * most);
    while (acc >= fixed) { step(fixed); acc -= fixed; }
  }

  /** Empties the grid: no gas, no motion. */
  function clear() {
    const c = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    for (const t of [...vel, ...dye, ...pr, div, curl]) { renderer.setRenderTarget(t); renderer.clear(); }
    renderer.setClearColor(c, a);
  }
  clear();

  function dispose() {
    for (const t of [...vel, ...dye, ...pr, div, curl]) t.dispose();
    for (const m of [mCurl, mAdvV, mDiv, mJac, mProj, mAdvD]) m.dispose();
    quad.geometry.dispose();
  }

  return {
    head, U, set, step, tick, clear, dispose, pass,
    /** The vertex shader of a full-screen pass, for the toy's own materials. */
    vertex: VS,
    /** The newest velocity and dye atlases. */
    get vel() { return vel[0].texture; },
    get dye() { return dye[0].texture; },
    // Debug: per-channel max and mean of a grid, and per-slice sums of one channel.
    stats(which: 'vel' | 'dye' = 'dye', ch = 0) {
      const rt = which === 'vel' ? vel[0] : dye[0];
      const buf = new Uint16Array(AW * AH * 4);
      renderer.readRenderTargetPixels(rt, 0, 0, AW, AH, buf);
      const h = THREE.DataUtils.fromHalfFloat;
      const mx = [0, 0, 0, 0], sum = [0, 0, 0, 0], ys = new Array<number>(NY).fill(0);
      for (let i = 0; i < AW * AH; i++) for (let k = 0; k < 4; k++) {
        const x = h(buf[i * 4 + k]!); mx[k] = Math.max(mx[k]!, Math.abs(x)); sum[k]! += Math.abs(x);
        if (k === ch) { const px = i % AW, py = (i / AW) | 0, y = ((py / NZ) | 0) * TC + ((px / NX) | 0); if (y < NY) ys[y]! += Math.abs(x); }
      }
      return { max: mx.map(x => +x.toFixed(3)), mean: sum.map(x => +(x / (AW * AH)).toFixed(4)), slices: ys.map(x => +x.toFixed(1)) };
    },
    /** The solve's materials, for an early compile. */
    mats: [mCurl, mAdvV, mDiv, mJac, mProj, mAdvD],
  };
}
export type Fluid3D = ReturnType<typeof createFluid3D>;

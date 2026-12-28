// The waterscape bundle: a sea you can drop into a scene and step.
// It composes the parts: the FFT (ocean.ts), the surface and its roller maths (ocean-surface.ts),
// the recipe (ocean-recipe.ts), the sky it reflects (ocean-sky.ts), and these optional layers:
//   fluid   the foam fluid (foamfluid.ts) carries the roller foam in its square round the origin
//   legs    up to four legs stand in the fluid, and it breaks white round them; legs need the fluid
//   sim     the foam field (foamfield.ts): crests lay foam that stays, drifts and fades, round the camera
//   spray   splashes (seasplash.ts): breaking crests throw spray, and a gale tears spindrift off them
// Legs in the fluid throw impact spray whether spray is on or not.
// With the fluid and the field both on, the fluid owns its square and the field the sea beyond.
// Each part stays usable on its own; Flare stack and the FX lab Water card both run on the bundle.
// Left to the host: the look (palette and light), the rogue wave (option rogue), and any rig geometry.
// A host may bring its own sky (option sky) and read the shared time and rogue (common).
//
//   const sea = createWaterscape(renderer, { look, legs: { xz: [[-24, -17], ...], r: 3.6 } });
//   scene.add(sea.group);
//   sea.set({ weather: 0.7 });  sea.layers({ fluid: true, legs: true, sim: true });
//   each frame: sea.step(dt, camera);   then render.
import * as THREE from 'three';
import type { Group, PerspectiveCamera, Vector4, WebGLRenderer } from 'three';
import { createOcean, OCEAN_M } from './ocean.js';
import { makeWindFFT, seaWind, windSpectrum, WIND_BANDS } from './ocean-wind.js';
import { SEA_FX } from './water-fx.js';
import { forceGL } from './backend.js';
import { createSeaSurface, SPILL, legSway, crestCap, squareMesh, SQUARE_SNAP } from './ocean-surface.js';
import { Spray as StormSpray, worldUniforms as stormWorld, N as STORM_N } from './stormspray.js';
import type { Sea as StormSea } from './stormspray.js';
import { sprayMask } from './spraymask.js';
import type { SeaHost } from './ocean-surface.js';
import { createFoamFluid, FOAM_DEFAULTS } from './foamfluid.js';
import type { FoamConfig } from './foamfluid.js';
import { createFoamField, FOAMFIELD_DEFAULTS } from './foamfield.js';
import type { FoamFieldConfig } from './foamfield.js';
import { createSeaSplash } from './seasplash.js';
import { SEA_CASCADES, STORM_FFT, seaState } from './ocean-recipe.js';
import { makeSeaSkyUniforms, SKYFN } from './ocean-sky.js';
import type { SeaSkyUniforms } from './ocean-sky.js';
import { WATER } from './water.js';
import { offshoreWind, SEA_WIND, windAt } from './weather.js';

type Surface = ReturnType<typeof createSeaSurface>;
type Fluid = ReturnType<typeof createFoamFluid>;
type Field = ReturnType<typeof createFoamField>;
type Spray = ReturnType<typeof createSeaSplash>;
// The sea's internal version; the log is docs/sea-versions.md.
export const SEA_VERSION = '35b';
/** The sea's foam parts, each on (1) or off (0), in the shader's order. */
export const FOAM_PARTS = ['rollerCaps', 'foldWash', 'oldFoam', 'fieldFoam', 'spume', 'headCaps', 'headFroth', 'headOld', 'laceHoles', 'veil'] as const;
export type FoamPart = typeof FOAM_PARTS[number];
/** Off unless a host turns them on: the drawn patterns, and head old foam (the milk). */
export const FOAM_OFF: ReadonlySet<FoamPart> = new Set(['rollerCaps', 'spume', 'laceHoles', 'headOld']);
export type SeaState = ReturnType<typeof seaState>;
export type SeaUniforms = Surface['uniforms'];

/** The host's look: it sets the sky and the sea's palette and light. It runs on every state change and every step. */
export type SeaLook = (sea: SeaUniforms, sky: SeaSkyUniforms, state: SeaState, time: number) => void;

export interface SeascapeOptions {
  look?: SeaLook;
  /** Where the legs stand, in world metres, and their radius. At most four. */
  legs?: { xz: [number, number][]; r: number };
  /** The foam fluid's first settings; see FoamConfig. */
  foam?: Partial<FoamConfig>;
  /** The foam field's first settings; see FoamFieldConfig. */
  sim?: Partial<FoamFieldConfig>;
  /** The key light is divided by this before it tints the spray. */
  keyGain?: number;
  /** The distance, in metres, at which the spray fades into the fog. */
  fogL?: number;
  /** False: the host tints the spray itself, through sprayUniforms. */
  tintSpray?: boolean;
  /** The fine-detail shading (createSeaSurface option fine), and a storm that keeps more FFT chop. */
  fine?: boolean;
  /** True: the short waves pull the water to their crests. Off, they push it away. */
  pinch?: boolean;
  /** Redraw a paused view when the ripple backend changes. */
  windReady?: () => void;
  /** A toy's own mirror, shore cut, fog and display output; the host sets group.position.y for the level. */
  host?: SeaHost;
  /** The host's sky uniforms and its sky shader function; the default is the shared sea sky. */
  sky?: { uniforms: SeaSkyUniforms; fn: string };
  /** The host owns the rogue wave: its height at a point; sv takes the sideways shift and speed. The host writes common.uRogue. */
  rogue?: (x: number, z: number, sv: Vector4) => number;
}

/** What a foam change needs: a new fluid, or only new numbers. */
export const foamNeedsRebuild = (a: FoamConfig, b: Partial<FoamConfig>) =>
  (b.size !== undefined && b.size !== a.size) || (b.cells !== undefined && b.cells !== a.cells);
/** What a field change needs: new squares, or only new numbers. */
export const simNeedsRebuild = (a: FoamFieldConfig, b: Partial<FoamFieldConfig>) =>
  (b.levels !== undefined && b.levels !== a.levels) || (b.size !== undefined && b.size !== a.size)
  || (b.ratio !== undefined && b.ratio !== a.ratio) || (b.cells !== undefined && b.cells !== a.cells);

export function createWaterscape(renderer: WebGLRenderer, opts: SeascapeOptions = {}) {
  const sky = opts.sky?.uniforms ?? makeSeaSkyUniforms();
  const skyFn = opts.sky?.fn ?? SKYFN;
  const rogue = opts.rogue;
  const sizes: [number, number, number] = [SEA_CASCADES[0].size, SEA_CASCADES[1].size, SEA_CASCADES[2].size];
  const ocean = createOcean(THREE, renderer, { cascades: SEA_CASCADES });
  let windWaves = false, { windGain, windTurn, gusts } = SEA_FX.defaults;
  let wind = seaWind(0, windGain, windTurn), travel = 0, variance = 0;
  let seed: THREE.DataTexture | undefined, packed: THREE.CanvasTexture | undefined;
  let gpu: Awaited<ReturnType<typeof makeWindFFT>> = null;
  let requested = false, disposed = false;
  let lastSpectrum = -1, lastShort = '', lastRipple = -1;
  const windU = {
    uRipple: { value: null as THREE.Texture | null },
    uWind: { value: new THREE.Vector4() },
    uGust: { value: new THREE.Vector4() },
  };
  function useGL() {
    if (disposed) return;
    packed?.dispose();
    packed = undefined;
    gpu = null;
    lastRipple = -1;
    if (windWaves) opts.windReady?.();
  }
  async function startWind() {
    requested = true;
    if (typeof document === 'undefined' || forceGL(location.search, navigator.userAgent)) return;
    const fft = await makeWindFFT(useGL).catch(error => {
      console.warn('Sea: using WebGL2 for ripples', error);
      return null;
    });
    if (!fft) return;
    if (disposed) { fft.dispose(); return; }
    gpu = fft;
    packed = new THREE.CanvasTexture(fft.canvas);
    packed.flipY = false;
    packed.wrapS = packed.wrapT = THREE.RepeatWrapping;
    fft.fill(ripples!);
    lastRipple = -1;
    if (windWaves) opts.windReady?.();
  }
  let ripples: Float32Array<ArrayBuffer> | undefined;
  function fillWind() {
    wind = seaWind(weather, windGain, windTurn, calm);
    const band = ocean.cascades[2];
    windSpectrum(band.data, 0, wind);
    band.h0.needsUpdate = true;
    ripples ??= new Float32Array(OCEAN_M * OCEAN_M * 4);
    variance = windSpectrum(ripples, 1, wind);
    if (!seed) seed = new THREE.DataTexture(ripples, OCEAN_M, OCEAN_M, THREE.RGBAFormat, THREE.FloatType);
    seed.needsUpdate = true;
    if (!requested && wind.speed > 0) void startWind();
    gpu?.fill(ripples);
    lastRipple = -1;
  }
  function stepWind(dt: number) {
    const air = windAt(1, { t, direction: wind });
    travel += 0.6 * wind.speed * dt;
    windU.uWind.value.set(wind.x, wind.z, wind.speed, travel);
    windU.uGust.value.set(wind.speed ? gusts : 0, Math.hypot(air.x, air.z), variance, packed ? 1 : 0);
    if (!wind.speed) { windU.uRipple.value = empty; windU.uGust.value.w = 0; return; }
    if (lastRipple === t) return;
    lastRipple = t;
    if (gpu && packed) {
      gpu.run(t);
      packed.needsUpdate = true;
      windU.uRipple.value = packed;
    } else {
      windU.uRipple.value = ocean.ripple(t, WIND_BANDS[1].size, seed!);
    }
  }
  const group: Group = new THREE.Group();
  const empty = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat);
  empty.needsUpdate = true;

  const foamOn: number[] = FOAM_PARTS.map(k => (FOAM_OFF.has(k) ? 0 : 1));
  let camX = 0, camZ = 0;
  // The mesh: the disc round the origin, or the square that follows the eye.
  let square = false, curve = false, squareGeo: THREE.BufferGeometry | null = null;
  // Each surface keeps its own disc; the square is built once and shared.
  const discs = new WeakMap<Surface, THREE.BufferGeometry>();
  function meshFor(v: Surface) {
    if (!discs.has(v)) discs.set(v, v.mesh.geometry);
    if (square) squareGeo ??= squareMesh();
    v.mesh.geometry = square ? squareGeo! : discs.get(v)!;
    v.mesh.position.set(square ? Math.round(camX / SQUARE_SNAP) * SQUARE_SNAP : 0, 0, square ? Math.round(camZ / SQUARE_SNAP) * SQUARE_SNAP : 0);
    // The earth's radius, so the far sea drops below the eye.
    v.uniforms.uCurve.value = curve ? 1 / (2 * 6371000) : 0;
  }
  let weather = 0.35, foam = 1, foamCrest = 1, foamLull = 1, foamLod = 1, waves = 1, chop = 1, clear = 0, calm = 1, swellRatio = 1, chopRatio = 1, t = 0;
  // The crest lean gain: 0 keeps the waves even, 1 is the sea state's own lean.
  let leanK = 0;
  const lean = () => cur.lean * leanK;
  // The transform's shift runs off the crests; a negative gain turns it.
  const push = opts.pinch ? -1 : 1;
  const recipe = () => seaState(weather, { foam, waves, clear, calm, swellRatio, chopRatio, stormFft: opts.fine ? STORM_FFT.fine : STORM_FFT.plain });
  let cur: SeaState = recipe();
  let fluidOn = false, legsOn = false, simOn = false, sprayOn = false, driftK = 1;
  let legs = opts.legs ?? { xz: [], r: 3.6 };
  let cfg: FoamConfig = { ...FOAM_DEFAULTS, ...opts.foam };
  let simCfg: FoamFieldConfig = { ...FOAMFIELD_DEFAULTS, ...opts.sim };
  let fluid: Fluid | null = null, field: Field | null = null, spray: Spray | null = null;
  const field_ = () => ({ t, red: cur.red, hero: cur.hero, brk: cur.break });

  // Time, code red and the rogue are one set of numbers for every surface, the fluid and the field.
  const common = { uNoLulls: { value: 0 }, uTime: { value: 0 }, uRed: { value: 0 }, uRogue: { value: new THREE.Vector4(0, 0, 1, 0) } };
  const spillSrc = `uniform float uTime, uRed;\nuniform vec4 uRogue;\n${WATER}\n${SPILL}`;

  // A surface is compiled for its layers: the fluid's square and the field's squares are in the shader.
  const variants = new Map<string, Surface>();
  const keyOf = (l: boolean, s: boolean) => `${l ? cfg.size : 0}:${s ? field!.sides.join(',') : 0}:${windWaves}`;
  function surfaceFor(l: boolean, s: boolean): Surface {
    const key = keyOf(l, s);
    let v = variants.get(key);
    if (!v) {
      // Lace: the fluid's foam takes the same pattern as the roller foam, so the two meet without a seam.
      v = createSeaSurface(sky, skyFn, sizes, l ? cfg.size : 1, s ? { sizes: field!.sides } : undefined, { lace: true, fine: opts.fine, windWaves, host: opts.host });
      Object.assign(v.uniforms, common);
      if (windWaves) Object.assign(v.uniforms, windU);
      v.uniforms.uFluid.value = empty;
      variants.set(key, v);
      meshFor(v);
    }
    return v;
  }
  function dropVariants(keep: Surface) {
    for (const [k, v] of variants) {
      if (v === keep) continue;
      (discs.get(v) ?? v.mesh.geometry).dispose();
      (v.mesh.material as THREE.Material).dispose();
      variants.delete(k);
    }
  }
  let surface = surfaceFor(false, false);
  group.add(surface.mesh);
  const u = () => surface.uniforms;

  function apply() {
    const s = cur = recipe(), v = u();
    if (weather !== lastSpectrum) {
      ocean.fill(0, s.systems);
      ocean.fill(1, s.systems);
      lastSpectrum = weather;
    }
    const key = windWaves ? `${weather}:${windGain}:${windTurn}:${calm}` : String(weather);
    if (key !== lastShort) {
      ocean.cascades[2].downwind = windWaves;
      if (windWaves) fillWind();
      else ocean.fill(2, s.systems);
      lastShort = key;
    }
    v.uC0.value = ocean.out(0);
    v.uC1.value = ocean.out(1);
    v.uC2.value = ocean.out(2);
    v.uChopK.value = s.chopK * chop * push;
    v.uHero.value = s.hero;
    v.uLean.value = lean();
    v.uFft.value = s.fft;
    v.uHs.value = s.hs;
    v.uBreak.value = s.break;
    v.uFoam.value = s.foam;
    v.uFoamCrest.value = foamCrest;
    v.uFoamLull.value = foamLull;
    v.uFoamLod.value = foamLod;
    v.uFoamOnA.value.set(foamOn[0], foamOn[1], foamOn[2], foamOn[3]);
    v.uFoamOnB.value.set(foamOn[4], foamOn[5], foamOn[6], foamOn[7]);
    v.uFoamOnC.value.set(foamOn[8], foamOn[9]);
    common.uRed.value = s.red;
    // Without a host rogue callback, the sea has no rogue wave.
    if (!rogue) common.uRogue.value.set(0, 0, 1, 0);
    common.uTime.value = t;
    opts.look?.(v, sky, s, t);
    sky.uSCover.value = s.cover;
    // One still transform gives a still frame a shaped surface.
    ocean.run(t, windWaves ? 0 : 1 / 60, s.chopK * chop * push, s.foamLife);
    v.uFoamMap.value = ocean.foam();
    if (windWaves) stepWind(0);
    v.uChop.value = s.chop;
    if (fluidOn && fluid) v.uFluid.value = fluid.texture();
    if (spray) dyeSpray();
    bindField();
  }

  function dyeSpray() {
    if (opts.tintSpray === false) return;
    const U = spray!.U, v = u();
    U.uSun.value.copy(v.uKeyDir.value);
    U.uSunCol.value.setRGB(v.uKey.value.x, v.uKey.value.y, v.uKey.value.z).multiplyScalar(1 / (opts.keyGain ?? 4.5));
    U.uSky.value.setRGB(v.uFoamCol.value.x, v.uFoamCol.value.y, v.uFoamCol.value.z);
    U.uFog.value.setRGB(v.uBand.value.x, v.uBand.value.y, v.uBand.value.z);
    U.uFogL.value = opts.fogL ?? 9000;
  }
  // The surface reads the field's textures and centres; the textures swap each step.
  function bindField() {
    if (!simOn || !field) return;
    const v = u();
    field.sides.forEach((_, i) => { v[`uFoamF${i}`].value = field!.texture(i); v[`uFoamC${i}`].value.copy(field!.centre(i)); });
  }

  // The fluid and the surface that reads it share the domain: the shader holds the square's size.
  function buildFluid() {
    const f = createFoamFluid(renderer, spillSrc, common, cfg);
    f.setLegR(legs.r);
    fluid = f;
  }
  // A leg that is not in use stands far outside the square, so the water is open there.
  const PARK = 1e4;
  function buildField() {
    field = createFoamField(renderer, spillSrc, common, simCfg);
  }
  // The splash builds on first use: for the crest spray, or for legs standing in the fluid.
  const sway = { set(x: number, y: number, z: number, w: number) { this.vx = -z; this.vz = -w; return this; }, vx: 0, vz: 0 };
  // The crest cells: the FFT sea round the eye, read back for the spray, as Storm Passage keeps its swell on the CPU.
  // Each cell holds the height, the sideways shift and the foam memory.
  const probe = (() => {
    const N = 128, SPAN = 320, step = SPAN / N;
    const rt = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false, type: THREE.FloatType });
    const px = new Float32Array(N * N * 4);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uC0: { value: null }, uC1: { value: null }, uC2: { value: null }, uFoamMap: { value: null }, uSizes: { value: new THREE.Vector3(...sizes) }, uChopK: { value: 1 }, uO: { value: new THREE.Vector2() } },
      depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vU; void main() { vU = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D uC0, uC1, uC2, uFoamMap; uniform vec3 uSizes; uniform float uChopK; uniform vec2 uO; varying vec2 vU;
vec3 D(vec2 p) { return texture2D(uC0, p / uSizes.x).rgb + texture2D(uC1, p / uSizes.y).rgb + texture2D(uC2, p / uSizes.z).rgb; }
void main() {
  vec2 p = uO + vU * ${SPAN.toFixed(1)};
  vec3 d = D(p);
  // Squeeze, as Storm Passage measures it.
  // The transform's own divergence is positive on crests, so the gain's sign stays out.
  vec2 e = vec2(${step.toFixed(4)}, 0.0);
  float c = ((D(p + e.xy).r - D(p - e.xy).r) + (D(p + e.yx).g - D(p - e.yx).g)) * abs(uChopK) / (2.0 * e.x);
  gl_FragColor = vec4(d.b, d.r * uChopK, d.g * uChopK, c);
}`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), cam = new THREE.Camera();
    let ox = 0, oz = 0, ready = false;
    // Storm Passage's whitecap per world cell: squeeze past 0.324 turns it white; it fades over 1.75 s.
    const white = new Float32Array(N * N);
    const cell = (ix: number, iz: number) => ((Math.min(N - 1, Math.max(0, iz)) * N) + Math.min(N - 1, Math.max(0, ix))) * 4;
    return {
      N, step,
      /** Reads the cells round the eye; once a frame while the spray runs. */
      read(cx: number, cz: number, dt: number) {
        // Without float targets there are no cells, so the crests throw no spray.
        if (!renderer.extensions.has('EXT_color_buffer_float')) return;
        ox = Math.round(cx / step) * step - SPAN / 2;
        oz = Math.round(cz / step) * step - SPAN / 2;
        const U = mat.uniforms;
        U.uC0.value = ocean.out(0); U.uC1.value = ocean.out(1); U.uC2.value = ocean.out(2);
        U.uFoamMap.value = ocean.foam();
        U.uChopK.value = cur.chopK * chop * push;
        U.uO.value.set(ox, oz);
        const was = renderer.getRenderTarget();
        renderer.setRenderTarget(rt);
        renderer.render(quad, cam);
        renderer.readRenderTargetPixels(rt, 0, 0, N, N, px);
        renderer.setRenderTarget(was);
        const decay = Math.exp(-dt / 1.75), bx = Math.round(ox / step), bz = Math.round(oz / step);
        for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
          const k = (iz * N + ix) * 4 + 3, w = (((bz + iz) & (N - 1)) * N) + ((bx + ix) & (N - 1));
          white[w] = Math.max(white[w] * decay, Math.min(1, Math.max(0, (px[k] - 0.324) * 3.6)));
          px[k] = white[w];
        }
        ready = true;
      },
      /** The cell at a world point: its index into data, or -1 outside the window. */
      index(x: number, z: number) {
        if (!ready) return -1;
        const ix = Math.floor((x - ox) / step), iz = Math.floor((z - oz) / step);
        return ix < 0 || iz < 0 || ix >= N || iz >= N ? -1 : cell(ix, iz);
      },
      /** The cell centre's world x and z for a cell index. */
      centre(id: number, out: { x: number; z: number }) {
        const c = id / 4;
        out.x = ox + (c % N + 0.5) * step;
        out.z = oz + (Math.floor(c / N) + 0.5) * step;
      },
      /** One FFT channel at a rest point, bilinear: 0 height, 1 and 2 the push in x and z. 0 outside the window. */
      at(x: number, z: number, c: number) {
        if (!ready) return 0;
        const u = (x - ox) / step - 0.5, v = (z - oz) / step - 0.5;
        const ix = Math.floor(u), iz = Math.floor(v), fx = u - ix, fz = v - iz;
        if (ix < 0 || iz < 0 || ix >= N - 1 || iz >= N - 1) return 0;
        return (px[cell(ix, iz) + c] * (1 - fx) + px[cell(ix + 1, iz) + c] * fx) * (1 - fz) + (px[cell(ix, iz + 1) + c] * (1 - fx) + px[cell(ix + 1, iz + 1) + c] * fx) * fz;
      },
      /** The FFT height at a rest point. */
      height(x: number, z: number) { return this.at(x, z, 0); },
      data: px,
      dispose() { rt.dispose(); mat.dispose(); quad.geometry.dispose(); },
    };
  })();
  // The water's height where it shows at a world point.
  // The waves push the water sideways, so this finds the rest point that lands here.
  const rest = { x: 0, y: 0, z: 0, w: 0, set(a: number, b: number, c: number, d: number) { this.x = a; this.y = b; this.z = c; this.w = d; return this; } };
  function surfaceAt(x: number, z: number) {
    const f = cur.fft;
    let px = x, pz = z;
    for (let i = 0; i < 4; i++) {
      legSway(px, pz, t, cur.hero, cur.red, rest, rogue as never, lean());
      // legSway gives the rest point less the rollers' push.
      const lh = lean() * f * probe.at(px, pz, 0);
      const sx = px - rest.x + f * probe.at(px, pz, 1) + 0.939 * lh, sz = pz - rest.y + f * probe.at(px, pz, 2) + 0.343 * lh;
      px = x - sx;
      pz = z - sz;
    }
    return legSway(px, pz, t, cur.hero, cur.red, rest, rogue as never, lean()) + f * probe.at(px, pz, 0);
  }
  // Storm Passage's crest spray, verbatim (stormspray.ts), on our sea.
  // Its frame turns so that its breeze blows down our wind.
  const STORM_TURN = Math.atan2(6.8, -6.4) - Math.atan2(SEA_WIND.z, SEA_WIND.x);
  const tc = Math.cos(STORM_TURN), ts = Math.sin(STORM_TURN);
  // Its frame to the world, and back.
  const toW = (x: number, z: number, o: { x: number; z: number }) => { o.x = x * tc + z * ts; o.z = -x * ts + z * tc; return o; };
  const toS = (x: number, z: number, o: { x: number; z: number }) => { o.x = x * tc - z * ts; o.z = x * ts + z * tc; return o; };
  let storm: { s: StormSpray; U: ReturnType<typeof stormWorld>; sea: StormSea; eye: THREE.Vector3 } | null = null;
  const sw = { x: 0, z: 0 }, sv = { x: 0, z: 0 };
  function makeStorm() {
    const data = new Float32Array(STORM_N * STORM_N * 4);
    const U = stormWorld(sprayMask().spray.tex);
    const sea: StormSea = {
      // The cells round the eye, laid out as Storm Passage's swell band: height, push x and z, whitecap.
      swell: { band: { span: probe.N * probe.step }, data },
      height: (x, z) => { toW(x, z, sw); return surfaceAt(sw.x, sw.z); },
      rogue: { amplitude: 0, x: 0, z: 0, nx: 1, nz: 0, distance: 0, bend: () => 0 },
    };
    const s = new StormSpray(U, false);
    group.add(s.group);
    s.group.rotation.y = STORM_TURN;
    storm = { s, U, sea, eye: new THREE.Vector3() };
  }
  // Fills the cells Storm Passage's breakers() can reach: 114 m round the eye.
  function fillStorm(ex: number, ez: number) {
    const st = probe.step, d = storm!.sea.swell.data, f = cur.fft, M = STORM_N - 1, R = 47;
    const cx = Math.round(ex / st), cz = Math.round(ez / st), F = field_();
    toW(ex, ez, sv);
    const wx0 = sv.x, wz0 = sv.z;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const ix = cx + i, iz = cz + j;
      toW(ix * st, iz * st, sw);
      const x = sw.x, z = sw.z;
      // Height and push at this rest point: the rollers' and the FFT's.
      const h = legSway(x, z, t, cur.hero, cur.red, rest, rogue as never, lean()) + f * probe.at(x, z, 0);
      const px = x - rest.x + f * probe.at(x, z, 1), pz = z - rest.y + f * probe.at(x, z, 2);
      // Whitecaps: the FFT's fold memory, and our rollers' breaking crests.
      const white = Math.max(probe.at(x, z, 3), crestCap(x, z, Math.hypot(x - wx0, z - wz0), F));
      toS(px, pz, sv);
      const k = (((iz & M) * STORM_N) + (ix & M)) * 4;
      d[k] = h; d[k + 1] = sv.x; d[k + 2] = sv.z; d[k + 3] = white;
    }
  }
  function stepStorm(camera: PerspectiveCamera) {
    const S = storm!;
    toS(camera.position.x, camera.position.z, sv);
    S.eye.set(sv.x, camera.position.y, sv.z);
    S.U.uTime.value = t;
    S.U.uSize.value.set(renderer.domElement.width, renderer.domElement.height);
    // Storm Passage's foam is 0.69 of our foam colour's shape; the spray keeps its ratio to the foam.
    const fc = u().uFoamCol.value;
    S.U.uLightK.value.set(fc.x / 0.69, fc.y / 0.69, fc.z / 0.69);
    fillStorm(sv.x, sv.z);
    S.s.update(S.sea, S.eye, t, stormDt);
  }
  let stormLast = -1, stormDt = 0;
  function placeSplash() {
    const posts = fluidOn && legsOn;
    if (sprayOn && !storm) makeStorm();
    if (storm) storm.s.group.visible = sprayOn;
    if (!spray && posts) {
      spray = createSeaSplash({
        time: () => t,
        wind: () => offshoreWind(weather),
        breaking: () => cur.break,
        cap: (x, z, r) => crestCap(x, z, r, field_()),
        // The height is the rollers' and, round the eye, the FFT's, where the water shows.
        height: surfaceAt,
        cells: probe,
        hs: () => cur.hs,
        // The rollers carry the water to and fro; the surface drift adds to it.
        flow: (x, z, out) => {
          legSway(x, z, t, cur.hero, cur.red, sway, rogue as never, lean());
          const d = (0.15 + 0.5 * weather + 0.8 * cur.red) * driftK;
          out.x = sway.vx + SEA_WIND.x * d;
          out.z = sway.vz + SEA_WIND.z * d;
        },
      });
      group.add(spray.group);
      dyeSpray();
    }
    if (!spray) return;
    // Storm Passage's spray throws the crest plumes; this one throws only at the legs.
    spray.crests = false;
    spray.setPosts(posts ? legs.xz.slice(0, 4).map(([x, z]) => ({ x, z, r: legs.r })) : []);
  }
  // Picks the surface for the layers that are on, and re-applies the sea to it.
  function choose() {
    const next = surfaceFor(fluidOn && !!fluid, simOn && !!field);
    if (next === surface) return;
    group.remove(surface.mesh);
    surface = next;
    group.add(surface.mesh);
    dropVariants(surface);
    apply();
  }
  function stepFluid(dt: number, at: number) {
    const f = fluid!;
    const xz = legsOn ? legs.xz.slice(0, 4) : [];
    for (let i = 0; i < 4; i++) {
      if (i >= xz.length) { f.legs[i].set(PARK, PARK, 0, 0); f.climb.setComponent(i, 0); continue; }
      const h = legSway(xz[i][0], xz[i][1], at, cur.hero, cur.red, f.legs[i], rogue as never, lean()) / Math.max(0.4, cur.hero);
      f.climb.setComponent(i, Math.min(1, Math.max(0, (h - 0.35) / 0.5)));
    }
    f.drift.set(SEA_WIND.x, SEA_WIND.z).multiplyScalar((0.15 + 0.5 * weather + 0.8 * cur.red) * driftK);
    f.step(dt, u().uBreak.value);
    u().uFluid.value = f.texture();
  }
  const driftVec = new THREE.Vector2();
  function stepField(dt: number, camX: number, camZ: number) {
    driftVec.set(SEA_WIND.x, SEA_WIND.z).multiplyScalar((0.15 + 0.5 * weather + 0.8 * cur.red) * driftK);
    field!.step(dt, camX, camZ, u().uBreak.value, driftVec);
    bindField();
  }
  // Warms the fluid up, so a still frame shows foam round the legs.
  function warmFluid(seconds = 3) {
    const t0 = t, n = Math.round(seconds / 0.05);
    for (let i = 1; i <= n; i++) { common.uTime.value = t0 + i * 0.05; stepFluid(0.05, t0 + i * 0.05); }
    common.uTime.value = t0;
  }
  // Warms the field up over its own life, so a still frame shows trails: the crests lay foam as the sea runs.
  function warmField() {
    const life = simCfg.life, t0 = t, dt = 0.25, n = Math.round(Math.min(life * 1.2, 24) / dt);
    for (let i = n; i >= 1; i--) {
      common.uTime.value = t0 - i * dt;
      stepField(dt, camX, camZ);
    }
    common.uTime.value = t0;
  }

  apply();

  return {
    /** Add this to the scene: the sea, and the spindrift when it is on. */
    group,
    sky,
    /** The shared uTime, uRed and uRogue uniforms: the host writes uRogue and reads uTime. */
    common,
    uniforms: u,
    get time() { return t; },
    get rippleBackend() { return !windWaves || !wind.speed ? 'Off' : packed ? 'WebGPU' : 'WebGL2'; },
    get state() { return cur; },
    get foamConfig(): Readonly<FoamConfig> { return cfg; },
    get simConfig(): Readonly<FoamFieldConfig> { return simCfg; },
    /** The spray's uniforms, once the spray exists: key, sky, fog. */
    get sprayUniforms() { return spray?.U ?? null; },
    get layersOn() { return { fluid: fluidOn, legs: legsOn, sim: simOn, spray: sprayOn }; },

    /** Weather (0 to 1), the foam gain, its crest and lull parts and its detail distance, the waves' height and the chop as multiples of the weather's, how clear the sky is (0 to 1), the host's calm, swell and chop ratios (1 is none), and the crest lean gain (0 is none). */
    set(v: { windWaves?: number; windGain?: number; windTurn?: number; gusts?: number; weather?: number; foam?: number; foamCrest?: number; foamLull?: number; foamLod?: number; foamOn?: Partial<Record<FoamPart, number>>; square?: boolean; curve?: boolean; lulls?: boolean; waves?: number; chop?: number; clear?: number; calm?: number; swellRatio?: number; chopRatio?: number; lean?: number }) {
      if (v.weather !== undefined) weather = v.weather;
      if (v.lean !== undefined) leanK = v.lean;
      if (v.foam !== undefined) foam = v.foam;
      if (v.foamCrest !== undefined) foamCrest = v.foamCrest;
      if (v.foamLull !== undefined) foamLull = v.foamLull;
      if (v.foamLod !== undefined) foamLod = v.foamLod;
      if (v.foamOn) FOAM_PARTS.forEach((k, i) => { const x = v.foamOn![k]; if (x !== undefined) foamOn[i] = x; });
      if (v.square !== undefined) square = v.square;
      if (v.curve !== undefined) curve = v.curve;
      if (v.lulls !== undefined) common.uNoLulls.value = v.lulls ? 0 : 1;
      meshFor(surface);
      if (v.waves !== undefined) waves = v.waves;
      if (v.chop !== undefined) chop = v.chop;
      if (v.clear !== undefined) clear = v.clear;
      if (v.calm !== undefined) calm = v.calm;
      if (v.swellRatio !== undefined) swellRatio = v.swellRatio;
      if (v.chopRatio !== undefined) chopRatio = v.chopRatio;
      windGain = v.windGain ?? windGain;
      windTurn = v.windTurn ?? windTurn;
      gusts = v.gusts ?? gusts;
      if (v.windWaves !== undefined && !!v.windWaves !== windWaves) {
        windWaves = !!v.windWaves;
        ocean.resetFoam();
        choose();
        return;
      }
      apply();
    },

    /** Turns the optional layers on or off; each builds on first use. Legs stand in the fluid, so they show only with it. */
    layers(v: { fluid?: boolean; legs?: boolean; sim?: boolean; spray?: boolean }) {
      if (v.spray !== undefined) sprayOn = v.spray;
      let warmF = false, warmS = false;
      if (v.fluid !== undefined && v.fluid !== fluidOn) {
        fluidOn = v.fluid;
        if (fluidOn && !fluid) buildFluid();
        warmF = fluidOn;
      }
      if (v.legs !== undefined && v.legs !== legsOn) {
        // New legs start clean: the wake grows while the sea runs.
        legsOn = v.legs;
      }
      if (v.sim !== undefined && v.sim !== simOn) {
        simOn = v.sim;
        if (simOn && !field) buildField();
        warmS = simOn;
      }
      choose();
      placeSplash();
      if (warmS) warmField();
      if (warmF) warmFluid();
    },

    /**
     * The foam fluid's settings. A new size or cell count builds the fluid again; the rest apply at once.
     * drift scales the surface drift (the fluid's and the field's); legR is the leg radius in metres.
     */
    foamSettings(c: Partial<FoamConfig> & { drift?: number; legR?: number }) {
      if (c.drift !== undefined) {
        driftK = c.drift;
        // A still frame has no time to carry the foam: run it a little, so the change shows.
        if (simOn && field) warmField();
        if (fluidOn && fluid) warmFluid();
      }
      if (c.legR !== undefined) { legs = { ...legs, r: c.legR }; fluid?.setLegR(c.legR); placeSplash(); }
      const { drift: _d, legR: _l, ...rest } = c;
      if (foamNeedsRebuild(cfg, rest)) {
        cfg = { ...cfg, ...rest };
        fluid?.dispose();
        fluid = null;
        if (fluidOn) {
          buildFluid();
          choose();
          warmFluid();
        } else dropVariants(surface);
      } else {
        cfg = { ...cfg, ...rest };
        fluid?.tune(rest);
        if (fluidOn && (rest.jacobi !== undefined || rest.eps !== undefined || rest.life !== undefined)) warmFluid();
      }
    },

    /** The foam field's settings. New squares or cells build the field again; the life applies at once. */
    simSettings(c: Partial<FoamFieldConfig>) {
      if (simNeedsRebuild(simCfg, c)) {
        simCfg = { ...simCfg, ...c };
        field?.dispose();
        field = null;
        if (simOn) {
          buildField();
          choose();
          warmField();
        } else dropVariants(surface);
      } else {
        simCfg = { ...simCfg, ...c };
        field?.tune(c);
        if (simOn && c.life !== undefined) warmField();
      }
    },

    /** Moves the legs. At most four; the fluid reads them each step. */
    setLegs(xz: [number, number][], r = legs.r) {
      legs = { xz, r };
      fluid?.setLegR(r);
      placeSplash();
    },

    /** Runs the sea for dt seconds: the FFT, the fluid, the field and the spindrift. Call it before the render. */
    step(dt: number, camera?: PerspectiveCamera) {
      t += dt;
      const s = cur, v = u();
      common.uTime.value = t;
      ocean.run(t, dt, s.chopK * chop * push, s.foamLife);
      if (windWaves) stepWind(dt);
      v.uFoamMap.value = ocean.foam();
      v.uChopK.value = s.chopK * chop * push;
      v.uChop.value = s.chop;
      if (camera) {
        camX = camera.position.x; camZ = camera.position.z;
        if (windWaves) v.uFocal.value = renderer.domElement.height * 0.5 * camera.projectionMatrix.elements[5];
      }
      if (square) meshFor(surface);
      if (simOn && field) stepField(dt, camX, camZ);
      if (fluidOn && fluid) stepFluid(dt, t);
      if ((spray || (storm && sprayOn)) && camera) probe.read(camX, camZ, dt);
      if (spray && camera) spray.step(renderer, camera);
      if (storm && sprayOn && camera) {
        // A jump in time leaves no spray in flight, as in Storm Passage.
        stormDt = stormLast < 0 ? 0 : t - stormLast;
        stormLast = t;
        if (stormDt < 0 || stormDt > 0.5) { storm.s.resetSurface(); stormDt = 0; }
        stepStorm(camera);
      }
      opts.look?.(v, sky, s, t);
      sky.uSCover.value = s.cover;
      // The look sets the sea's colours each frame; the spray takes them after it.
      if (spray) dyeSpray();
    },

    /** Tells the field where the eye is, for a still frame. */
    eye(x: number, z: number) { camX = x; camZ = z; if (square) meshFor(surface); },

    /** Frees the layers; the host removes the group. */
    dispose() {
      disposed = true;
      gpu?.dispose();
      packed?.dispose();
      seed?.dispose();
      empty.dispose();
      fluid?.dispose();
      field?.dispose();
      spray?.dispose();
      storm?.s.dispose();
      probe.dispose();
      for (const v of variants.values()) { (discs.get(v) ?? v.mesh.geometry).dispose(); (v.mesh.material as THREE.Material).dispose(); }
      squareGeo?.dispose();
      variants.clear();
      ocean.dispose?.();
    },
  };
}

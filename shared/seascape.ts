// The seascape bundle: a sea you can drop into a scene and step.
// It composes the parts: the FFT (ocean.ts), the surface and its roller maths (ocean-surface.ts),
// the recipe (ocean-recipe.ts), the sky it reflects (ocean-sky.ts), and these optional layers:
//   fluid   the foam fluid (foamfluid.ts) carries the roller foam in its square round the origin
//   legs    up to four legs stand in the fluid, and it breaks white round them; legs need the fluid
//   sim     the foam field (foamfield.ts): crests lay foam that stays, drifts and fades, round the camera
//   spray   splashes (seasplash.ts): breaking crests throw spray, and a gale tears spindrift off them
// Legs in the fluid throw impact spray whether spray is on or not.
// With the fluid and the field both on, the fluid owns its square and the field the sea beyond.
// Each part stays usable on its own; Flare stack still wires the parts by hand (stimming-orvy).
// Left to the host: the look (palette and light), the rogue wave, and any rig geometry.
//
//   const sea = createSeascape(renderer, { look, legs: { xz: [[-24, -17], ...], r: 3.6 } });
//   scene.add(sea.group);
//   sea.set({ weather: 0.7 });  sea.layers({ fluid: true, legs: true, sim: true });
//   each frame: sea.step(dt, camera);   then render.
import * as THREE from 'three';
import type { Group, PerspectiveCamera, WebGLRenderer } from 'three';
import { createOcean } from './ocean.js';
import { createSeaSurface, SPILL, legSway, crestCap, rollerHeightAt } from './ocean-surface.js';
import { createFoamFluid, FOAM_DEFAULTS } from './foamfluid.js';
import type { FoamConfig } from './foamfluid.js';
import { createFoamField, FOAMFIELD_DEFAULTS } from './foamfield.js';
import type { FoamFieldConfig } from './foamfield.js';
import { createSeaSplash } from './seasplash.js';
import { SEA_CASCADES, seaState } from './ocean-recipe.js';
import { makeSeaSkyUniforms, SKYFN } from './ocean-sky.js';
import type { SeaSkyUniforms } from './ocean-sky.js';
import { WATER } from './water.js';

type Surface = ReturnType<typeof createSeaSurface>;
type Fluid = ReturnType<typeof createFoamFluid>;
type Field = ReturnType<typeof createFoamField>;
type Spray = ReturnType<typeof createSeaSplash>;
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
  /** The fine-detail shading (createSeaSurface option fine), and a storm that keeps more FFT chop. */
  fine?: boolean;
}

/** What a foam change needs: a new fluid, or only new numbers. */
export const foamNeedsRebuild = (a: FoamConfig, b: Partial<FoamConfig>) =>
  (b.size !== undefined && b.size !== a.size) || (b.cells !== undefined && b.cells !== a.cells);
/** What a field change needs: new squares, or only new numbers. */
export const simNeedsRebuild = (a: FoamFieldConfig, b: Partial<FoamFieldConfig>) =>
  (b.levels !== undefined && b.levels !== a.levels) || (b.size !== undefined && b.size !== a.size)
  || (b.ratio !== undefined && b.ratio !== a.ratio) || (b.cells !== undefined && b.cells !== a.cells);

export function createSeascape(renderer: WebGLRenderer, opts: SeascapeOptions = {}) {
  const sky = makeSeaSkyUniforms();
  const sizes: [number, number, number] = [SEA_CASCADES[0].size, SEA_CASCADES[1].size, SEA_CASCADES[2].size];
  const ocean = createOcean(THREE, renderer, { cascades: SEA_CASCADES });
  const group: Group = new THREE.Group();
  const empty = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat);
  empty.needsUpdate = true;

  let weather = 0.35, foam = 1, waves = 1, chop = 1, clear = 0, t = 0;
  const recipe = () => seaState(weather, { foam, waves, clear, stormFft: opts.fine ? 0.1 : 0.5 });
  let cur: SeaState = recipe();
  let fluidOn = false, legsOn = false, simOn = false, sprayOn = false, driftK = 1;
  let legs = opts.legs ?? { xz: [], r: 3.6 };
  let cfg: FoamConfig = { ...FOAM_DEFAULTS, ...opts.foam };
  let simCfg: FoamFieldConfig = { ...FOAMFIELD_DEFAULTS, ...opts.sim };
  let fluid: Fluid | null = null, field: Field | null = null, spray: Spray | null = null;
  const field_ = () => ({ t, red: cur.red, hero: cur.hero, brk: cur.break });

  // Time, code red and the rogue are one set of numbers for every surface, the fluid and the field.
  const common = { uTime: { value: 0 }, uRed: { value: 0 }, uRogue: { value: new THREE.Vector4(0, 0, 1, 0) } };
  const spillSrc = `uniform float uTime, uRed;\nuniform vec4 uRogue;\n${WATER}\n${SPILL}`;

  // A surface is compiled for its layers: the fluid's square and the field's squares are in the shader.
  const variants = new Map<string, Surface>();
  const keyOf = (l: boolean, s: boolean) => `${l ? cfg.size : 0}:${s ? field!.sides.join(',') : 0}`;
  function surfaceFor(l: boolean, s: boolean): Surface {
    const key = keyOf(l, s);
    let v = variants.get(key);
    if (!v) {
      // Lace: the fluid's foam takes the same pattern as the roller foam, so the two meet without a seam.
      v = createSeaSurface(sky, SKYFN, sizes, l ? cfg.size : 1, s ? { sizes: field!.sides } : undefined, { lace: true, fine: opts.fine });
      Object.assign(v.uniforms, common);
      v.uniforms.uFluid.value = empty;
      variants.set(key, v);
    }
    return v;
  }
  function dropVariants(keep: Surface) {
    for (const [k, v] of variants) {
      if (v === keep) continue;
      v.mesh.geometry.dispose();
      (v.mesh.material as THREE.Material).dispose();
      variants.delete(k);
    }
  }
  let surface = surfaceFor(false, false);
  group.add(surface.mesh);
  const u = () => surface.uniforms;

  function apply() {
    const s = cur = recipe(), v = u();
    for (let i = 0; i < SEA_CASCADES.length; i++) ocean.fill(i, s.systems);
    v.uC0.value = ocean.out(0);
    v.uC1.value = ocean.out(1);
    v.uC2.value = ocean.out(2);
    v.uFoamMap.value = ocean.foam();
    v.uChopK.value = s.chopK * chop;
    v.uHero.value = s.hero;
    v.uFft.value = s.fft;
    v.uHs.value = s.hs;
    v.uBreak.value = s.break;
    v.uFoam.value = s.foam;
    common.uRed.value = s.red;
    // No rogue wave here: the host owns that.
    common.uRogue.value.set(0, 0, 1, 0);
    common.uTime.value = t;
    opts.look?.(v, sky, s, t);
    sky.uSCover.value = s.cover;
    // One still transform gives a still frame a shaped surface.
    ocean.run(t, 1 / 60, s.chopK * chop, s.foamLife);
    v.uChop.value = s.chop;
    if (fluidOn && fluid) v.uFluid.value = fluid.texture();
    if (spray) dyeSpray();
    bindField();
  }

  function dyeSpray() {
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
  // The crest probe: a small copy of the FFT's new foam, read back for the spray.
  const probe = (() => {
    const N = 64, rt = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false });
    const px = new Uint8Array(N * N * 4);
    // Each cell keeps the strongest of 16 taps, so thin crests survive.
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: null } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vU; void main() { vU = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D uMap; varying vec2 vU;
void main() {
  float m = 0.0;
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) m = max(m, texture2D(uMap, vU + (vec2(x, y) - 1.5) / ${(N * 4).toFixed(1)}).g);
  gl_FragColor = vec4(smoothstep(0.35, 0.9, m), 0.0, 0.0, 1.0);
}`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), cam = new THREE.Camera();
    const tile = SEA_CASCADES[0].size;
    let last = -1;
    return {
      /** Reads the new foam back, at most eight times a second. */
      read() {
        if (Math.abs(t - last) < 0.12) return;
        last = t;
        mat.uniforms.uMap.value = ocean.foam();
        const was = renderer.getRenderTarget();
        renderer.setRenderTarget(rt);
        renderer.render(quad, cam);
        renderer.readRenderTargetPixels(rt, 0, 0, N, N, px);
        renderer.setRenderTarget(was);
      },
      /** How hard the FFT crest breaks at a point, 0 to 1. */
      at(x: number, z: number) {
        const u = x / tile - Math.floor(x / tile), v = z / tile - Math.floor(z / tile);
        return px[((Math.floor(v * N) % N) * N + (Math.floor(u * N) % N)) * 4] / 255;
      },
      dispose() { rt.dispose(); mat.dispose(); quad.geometry.dispose(); },
    };
  })();
  function placeSplash() {
    const posts = fluidOn && legsOn;
    if (!spray && (sprayOn || posts)) {
      spray = createSeaSplash({
        time: () => t,
        wind: () => 4 + 16 * weather + 18 * cur.red,
        breaking: () => cur.break,
        // A crest is white where a roller breaks, or where the FFT folds now.
        cap: (x, z, r) => Math.max(crestCap(x, z, r, field_()), probe.at(x, z)),
        height: (x, z) => rollerHeightAt(x, z, field_()),
        // The rollers carry the water to and fro; the surface drift adds to it.
        flow: (x, z, out) => {
          legSway(x, z, t, cur.hero, cur.red, sway);
          const d = (0.15 + 0.5 * weather + 0.8 * cur.red) * driftK;
          out.x = sway.vx + 0.939 * d;
          out.z = sway.vz + 0.343 * d;
        },
      });
      group.add(spray.group);
      dyeSpray();
    }
    if (!spray) return;
    spray.crests = sprayOn;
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
      const h = legSway(xz[i][0], xz[i][1], at, cur.hero, cur.red, f.legs[i]) / Math.max(0.4, cur.hero);
      f.climb.setComponent(i, Math.min(1, Math.max(0, (h - 0.35) / 0.5)));
    }
    f.drift.set(0.939, 0.343).multiplyScalar((0.15 + 0.5 * weather + 0.8 * cur.red) * driftK);
    f.step(dt, u().uBreak.value);
    u().uFluid.value = f.texture();
  }
  const driftVec = new THREE.Vector2();
  function stepField(dt: number, camX: number, camZ: number) {
    driftVec.set(0.939, 0.343).multiplyScalar((0.15 + 0.5 * weather + 0.8 * cur.red) * driftK);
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
  let camX = 0, camZ = 0;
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
    uniforms: u,
    get time() { return t; },
    get state() { return cur; },
    get foamConfig(): Readonly<FoamConfig> { return cfg; },
    get simConfig(): Readonly<FoamFieldConfig> { return simCfg; },
    get layersOn() { return { fluid: fluidOn, legs: legsOn, sim: simOn, spray: sprayOn }; },

    /** Weather (0 to 1), the foam gain, the waves' height and the chop as multiples of the weather's, and how clear the sky is (0 to 1). */
    set(v: { weather?: number; foam?: number; waves?: number; chop?: number; clear?: number }) {
      if (v.weather !== undefined) weather = v.weather;
      if (v.foam !== undefined) foam = v.foam;
      if (v.waves !== undefined) waves = v.waves;
      if (v.chop !== undefined) chop = v.chop;
      if (v.clear !== undefined) clear = v.clear;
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
      const s = cur = recipe(), v = u();
      common.uTime.value = t;
      ocean.run(t, dt, s.chopK * chop, s.foamLife);
      v.uFoamMap.value = ocean.foam();
      v.uChopK.value = s.chopK * chop;
      v.uChop.value = s.chop;
      if (camera) { camX = camera.position.x; camZ = camera.position.z; }
      if (simOn && field) stepField(dt, camX, camZ);
      if (fluidOn && fluid) stepFluid(dt, t);
      if (spray && camera) { if (sprayOn) probe.read(); spray.step(renderer, camera); }
      opts.look?.(v, sky, s, t);
      sky.uSCover.value = s.cover;
    },

    /** Tells the field where the eye is, for a still frame. */
    eye(x: number, z: number) { camX = x; camZ = z; },

    /** Frees the layers; the host removes the group. */
    dispose() {
      fluid?.dispose();
      field?.dispose();
      spray?.dispose();
      probe.dispose();
      for (const v of variants.values()) { v.mesh.geometry.dispose(); (v.mesh.material as THREE.Material).dispose(); }
      variants.clear();
      ocean.dispose?.();
    },
  };
}

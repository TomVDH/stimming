// The seascape bundle: a sea you can drop into a scene and step.
// It composes the parts: the FFT (ocean.ts), the surface and its roller maths (ocean-surface.ts),
// the recipe (ocean-recipe.ts), the sky it reflects (ocean-sky.ts), and two optional layers:
//   legs    the foam fluid (foamfluid.ts) breaks white round up to four legs
//   spray   spindrift (crestspray.ts) tears off the crests in a gale
// Each part stays usable on its own; Flare stack still wires them by hand (stimming-r3wj).
// Left to the host: the look (palette and light), the rogue wave, and any rig geometry.
//
//   const sea = createSeascape(renderer, { look, legs: { xz: [[-24, -17], ...], r: 3.6 } });
//   scene.add(sea.group);
//   sea.set({ weather: 0.7 });  sea.layers({ legs: true });
//   each frame: sea.step(dt, camera);   then render.
import * as THREE from 'three';
import type { Group, PerspectiveCamera, WebGLRenderer } from 'three';
import { createOcean } from './ocean.js';
import { createSeaSurface, SPILL, legSway, crestCap, rollerHeightAt } from './ocean-surface.js';
import { createFoamFluid, FOAM_DEFAULTS } from './foamfluid.js';
import type { FoamConfig } from './foamfluid.js';
import { createCrestSpray } from './crestspray.js';
import { SEA_CASCADES, seaState } from './ocean-recipe.js';
import { makeSeaSkyUniforms, SKYFN } from './ocean-sky.js';
import type { SeaSkyUniforms } from './ocean-sky.js';
import { WATER } from './water.js';

type Surface = ReturnType<typeof createSeaSurface>;
type Fluid = ReturnType<typeof createFoamFluid>;
type Spray = ReturnType<typeof createCrestSpray>;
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
  /** The key light is divided by this before it tints the spray. */
  keyGain?: number;
  /** The distance, in metres, at which the spray fades into the fog. */
  fogL?: number;
}

/** What a foam change needs: a new fluid, or only new numbers. */
export const foamNeedsRebuild = (a: FoamConfig, b: Partial<FoamConfig>) =>
  (b.size !== undefined && b.size !== a.size) || (b.cells !== undefined && b.cells !== a.cells);

export function createSeascape(renderer: WebGLRenderer, opts: SeascapeOptions = {}) {
  const sky = makeSeaSkyUniforms();
  const sizes: [number, number, number] = [SEA_CASCADES[0].size, SEA_CASCADES[1].size, SEA_CASCADES[2].size];
  const ocean = createOcean(THREE, renderer, { cascades: SEA_CASCADES });
  const group: Group = new THREE.Group();
  const empty = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat);
  empty.needsUpdate = true;

  // The plain sea: with no foam fluid, a fluid size of 1 keeps the procedural trail everywhere.
  const flat = createSeaSurface(sky, SKYFN, sizes, 1);
  flat.uniforms.uFluid.value = empty;
  let surface = flat;
  group.add(surface.mesh);

  let weather = 0.35, foam = 1, t = 0;
  let cur: SeaState = seaState(weather, { foam });
  let legsOn = false, sprayOn = false, driftK = 1;
  let legs = opts.legs ?? { xz: [], r: 3.6 };
  let cfg: FoamConfig = { ...FOAM_DEFAULTS, ...opts.foam };
  let fluid: Fluid | null = null, fluidSurface: Surface | null = null, spray: Spray | null = null;
  const field = () => ({ t, red: cur.red, hero: cur.hero, brk: cur.break });
  const u = () => surface.uniforms;

  function apply() {
    const s = cur = seaState(weather, { foam }), v = u();
    for (let i = 0; i < SEA_CASCADES.length; i++) ocean.fill(i, s.systems);
    v.uC0.value = ocean.out(0);
    v.uC1.value = ocean.out(1);
    v.uC2.value = ocean.out(2);
    v.uFoamMap.value = ocean.foam();
    v.uChopK.value = s.chopK;
    v.uHero.value = s.hero;
    v.uFft.value = s.fft;
    v.uHs.value = s.hs;
    v.uBreak.value = s.break;
    v.uFoam.value = s.foam;
    v.uRed.value = s.red;
    // No rogue wave here: the host owns that.
    v.uRogue.value.set(0, 0, 1, 0);
    v.uTime.value = t;
    opts.look?.(v, sky, s, t);
    sky.uSCover.value = s.cover;
    // One still transform gives a still frame a shaped surface.
    ocean.run(t, 1 / 60, s.chop, s.foamLife);
    v.uChop.value = s.chop;
    if (spray) dyeSpray();
  }

  function dyeSpray() {
    const U = spray!.U, v = u();
    U.uSun.value.copy(v.uKeyDir.value);
    U.uSunCol.value.setRGB(v.uKey.value.x, v.uKey.value.y, v.uKey.value.z).multiplyScalar(1 / (opts.keyGain ?? 4.5));
    U.uSky.value.setRGB(v.uFoamCol.value.x, v.uFoamCol.value.y, v.uFoamCol.value.z);
    U.uFog.value.setRGB(v.uBand.value.x, v.uBand.value.y, v.uBand.value.z);
    U.uFogL.value = opts.fogL ?? 9000;
    U.uLampCol.value.setRGB(0, 0, 0);
  }

  // The fluid and the surface that reads it share the domain: the shader holds the square's size.
  function buildFluid() {
    const rs = createSeaSurface(sky, SKYFN, sizes, cfg.size);
    const f = createFoamFluid(renderer, `uniform float uTime, uRed;\nuniform vec4 uRogue;\n${WATER}\n${SPILL}`,
      { uTime: rs.uniforms.uTime, uRed: rs.uniforms.uRed, uRogue: rs.uniforms.uRogue }, cfg);
    f.setLegR(legs.r);
    fluid = f; fluidSurface = rs;
  }
  function freeFluid() {
    fluid?.dispose();
    if (fluidSurface) { fluidSurface.mesh.geometry.dispose(); (fluidSurface.mesh.material as THREE.Material).dispose(); }
    fluid = null; fluidSurface = null;
  }
  function swap(next: Surface) {
    if (next === surface) return;
    group.remove(surface.mesh);
    surface = next;
    group.add(surface.mesh);
    apply();
  }
  function stepFluid(dt: number, at: number) {
    const f = fluid!;
    legs.xz.slice(0, 4).forEach(([x, z], i) => {
      const h = legSway(x, z, at, cur.hero, cur.red, f.legs[i]) / Math.max(0.4, cur.hero);
      f.climb.setComponent(i, Math.min(1, Math.max(0, (h - 0.35) / 0.5)));
    });
    f.drift.set(0.939, 0.343).multiplyScalar((0.15 + 0.5 * weather + 0.8 * cur.red) * driftK);
    f.step(dt, u().uBreak.value);
    u().uFluid.value = f.texture();
  }
  // Warms the fluid up, so a still frame shows foam round the legs.
  function warm(seconds = 3) {
    const t0 = t, n = Math.round(seconds / 0.05);
    for (let i = 1; i <= n; i++) { u().uTime.value = t0 + i * 0.05; stepFluid(0.05, t0 + i * 0.05); }
    u().uTime.value = t0;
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
    get layersOn() { return { legs: legsOn, spray: sprayOn }; },

    /** Weather (0 to 1) and the foam gain. */
    set(v: { weather?: number; foam?: number }) {
      if (v.weather !== undefined) weather = v.weather;
      if (v.foam !== undefined) foam = v.foam;
      apply();
    },

    /** Turns the optional layers on or off; each builds on first use. */
    layers(v: { legs?: boolean; spray?: boolean }) {
      if (v.spray !== undefined && v.spray !== sprayOn) {
        sprayOn = v.spray;
        if (sprayOn && !spray) {
          spray = createCrestSpray({
            time: () => t,
            wind: () => 4 + 16 * weather + 18 * cur.red,
            cap: (x, z, r) => crestCap(x, z, r, field()),
            height: (x, z) => rollerHeightAt(x, z, field()),
          });
          group.add(spray.mesh);
          dyeSpray();
        }
        if (spray) spray.mesh.visible = sprayOn;
      }
      if (v.legs !== undefined && v.legs !== legsOn) {
        legsOn = v.legs;
        if (legsOn) {
          if (!fluid) buildFluid();
          swap(fluidSurface!);
          warm();
        } else swap(flat);
      }
    },

    /**
     * The foam fluid's settings. A new size or cell count builds the fluid again; the rest apply at once.
     * drift scales the surface drift; legR is the leg radius in metres.
     */
    foamSettings(c: Partial<FoamConfig> & { drift?: number; legR?: number }) {
      if (c.drift !== undefined) driftK = c.drift;
      if (c.legR !== undefined) { legs = { ...legs, r: c.legR }; fluid?.setLegR(c.legR); }
      const { drift: _d, legR: _l, ...rest } = c;
      if (foamNeedsRebuild(cfg, rest)) {
        cfg = { ...cfg, ...rest };
        if (legsOn) {
          freeFluid();
          buildFluid();
          swap(fluidSurface!);
          warm();
        } else freeFluid();
      } else {
        cfg = { ...cfg, ...rest };
        fluid?.tune(rest);
        if (legsOn && (rest.jacobi !== undefined || rest.eps !== undefined || rest.life !== undefined)) warm();
      }
    },

    /** Moves the legs. At most four; the fluid reads them each step. */
    setLegs(xz: [number, number][], r = legs.r) {
      legs = { xz, r };
      fluid?.setLegR(r);
    },

    /** Runs the sea for dt seconds: the FFT, the fluid and the spindrift. Call it before the render. */
    step(dt: number, camera?: PerspectiveCamera) {
      t += dt;
      const s = cur = seaState(weather, { foam }), v = u();
      v.uTime.value = t;
      ocean.run(t, dt, s.chop, s.foamLife);
      v.uFoamMap.value = ocean.foam();
      v.uChop.value = s.chop;
      if (legsOn && fluid) stepFluid(dt, t);
      if (sprayOn && spray && camera) spray.step(renderer, camera);
      opts.look?.(v, sky, s, t);
      sky.uSCover.value = s.cover;
    },

    /** Frees the layers; the host removes the group. */
    dispose() {
      freeFluid();
      flat.mesh.geometry.dispose();
      (flat.mesh.material as THREE.Material).dispose();
      ocean.dispose?.();
    },
  };
}

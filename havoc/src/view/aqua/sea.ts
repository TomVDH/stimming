// The Aqua bench water in TSL, for WebGPU: a port of the shaders in lab/ocean/ocean.js.
// Surface (open sea and slice), cut walls and soil, all reading one set of uniform nodes (hvc-hqym).
// seaDefaults() returns the plain { uX: { value } } table; toNodes() turns it into nodes.
// createSeaMaterial(U, { base, waveK, opacity, slice, boxFog, fx, farDetail }) builds the surface.
// createSeaFx() makes one sea's sonar, lamp and master inputs; seaFx is the default.
import * as THREE from 'three/webgpu';
import {
  Fn, If, Loop, Break, Discard, uniform, texture, cubeTexture, attribute, varying, vec2, vec3, vec4, float, int, positionLocal, positionWorld, cameraPosition,
  screenUV, screenCoordinate, mix, smoothstep, sin, floor, fract, dot, normalize, cross, max, min, pow, exp, clamp, abs, tanh, reflect, refract,
  select, mod, distance, sign, cos, length, step, sqrt, atan, asin,
} from 'three/tsl';
import { boxFogFactor } from './boxfog.ts';
import { interleavedGradientNoise } from 'three/tsl';
import type { C, F, Num, Tex, UF, V2, V3, V4 } from '../tsl.ts';

// One plain entry; its node keeps .value.
interface Plain<T> { value: T }
// A colour uniform reads as a vec3: WGSL has one type for both.
type NodeFor<T> = T extends THREE.CubeTexture ? THREE.CubeTextureNode
  : T extends THREE.Texture ? Tex
    : T extends number ? UF
      : T extends THREE.Color ? THREE.UniformNode<'vec3', THREE.Color>
        : T extends THREE.Vector2 ? THREE.UniformNode<'vec2', THREE.Vector2>
          : T extends THREE.Vector3 ? THREE.UniformNode<'vec3', THREE.Vector3>
            : T extends THREE.Vector4 ? THREE.UniformNode<'vec4', THREE.Vector4>
              : T extends THREE.Matrix4 ? THREE.UniformNode<'mat4', THREE.Matrix4> : never;
type NodesOf<T> = { [K in keyof T]: T[K] extends Plain<infer V> ? NodeFor<V> : never };

// Every uniform the bench drives, as a node; textures as texture nodes. Each keeps .value.
export function toNodes<T extends object>(plain: T): NodesOf<T> {
  const U: Record<string, unknown> = {};
  for (const [k, { value }] of Object.entries(plain)) U[k] = value?.isCubeTexture ? cubeTexture(value) : value?.isTexture ? texture(value) : uniform(value ?? 0);
  // The loop makes each key's node from its value, as NodesOf states.
  return U as NodesOf<T>;
}

// The sky cube stand-in: no host renders it, so every table shares one.
let fallbackEnv: THREE.CubeTexture | null = null;
const envFallback = () => (fallbackEnv ??= new THREE.CubeRenderTarget(4).texture);

// The 1 x 1 stand-in textures: every table shares them, so a rebuild leaks none.
let blankTex: THREE.DataTexture | null = null, flatTex: THREE.DataArrayTexture | null = null;
export function blankTexture(): THREE.Texture {
  if (!blankTex) {
    blankTex = new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType);
    blankTex.needsUpdate = true;
  }
  return blankTex;
}
// A flat 1 x 1 wave layer stands in until a wave source binds its tiles.
// Every flat tile shares it, so nothing disposes it.
export function flatLayer(): THREE.DataArrayTexture {
  if (!flatTex) {
    flatTex = new THREE.DataArrayTexture(new Uint16Array(4), 1, 1, 1);
    flatTex.type = THREE.HalfFloatType;
    // It samples as a wave tile does, so a swap keeps the sampler.
    flatTex.wrapS = flatTex.wrapT = THREE.RepeatWrapping;
    flatTex.minFilter = flatTex.magFilter = THREE.LinearFilter;
    flatTex.needsUpdate = true;
  }
  return flatTex;
}

// The full plain uniform table, before toNodes; every value is a fresh object.
// The shared stand-in textures are the exception: every table shares them.
// Hosts override what they drive: wave tiles, sun, colours, slab size.
export function seaDefaults() {
  const v = <T>(value: T): Plain<T> => ({ value });
  const blank = blankTexture(), flat: THREE.Texture = flatLayer();
  return {
    uT0: v(flat), uT1: v(flat), uT2: v(flat), uTB0: v(flat), uTB1: v(flat), uTB2: v(flat),
    uSize: v(new THREE.Vector3(100, 100, 100)), uSizeB: v(new THREE.Vector3(100, 100, 100)),
    uF: v(new THREE.Vector3(1, 1, 1)), uFB: v(new THREE.Vector3(1, 1, 1)),
    uPhase: v(new THREE.Vector3()), uPhaseB: v(new THREE.Vector3()), uW: v(new THREE.Vector2(1, 0)),
    uAmp: v(new THREE.Vector3(1, 1, 1)),
    uLambda: v(1.1), uFoam: v(0.8), uSets: v(0.3), uTime: v(0), uGlow: v(1),
    uSun: v(new THREE.Vector3(0, 1, 0)), uSunCol: v(new THREE.Color()),
    // The visible sun: true direction, disc radius in radians, colour times strength.
    uSunDir: v(new THREE.Vector3(0, 1, 0)), uSunR: v(0.014), uSunDisc: v(new THREE.Color(0, 0, 0)),
    uSkyTop: v(new THREE.Color()), uSkyHor: v(new THREE.Color()),
    uDeep: v(new THREE.Color()), uShallow: v(new THREE.Color()), uScatter: v(new THREE.Color()),
    // The backdrop: a flat colour (uBgFlat 1) or the sky cube (0).
    uBgCol: v(new THREE.Color()), uBgFlat: v(0),
    uFog: v(0), uFogCol: v(new THREE.Color()), uDistFade: v(0.5), uFadeCol: v(new THREE.Color()),
    uHaze: v(1), uSunK: v(1), uMicro: v(1), uSmooth: v(0),
    uElev: v(1), uRelief: v(0.6), uSharp: v(0),
    // Crest lean: crests shift downwind by lean times height; 0 keeps waves symmetric.
    uLean: v(0), uLeanDir: v(new THREE.Vector2(1, 0)),
    uEnv: v(envFallback()), uSoft: v(3.5), uSkyMode: v(1),
    uRipple: v(blank), uRipWin: v(new THREE.Vector4(0, 0, 1200, 0)),
    uSlice: v(0), uHalf: v(500),
    // Box fog in the slice: edge width and top in metres, raymarch steps.
    uUwTint: v(0), uLampC: v(new THREE.Vector4()), uLampCC: v(new THREE.Color(0, 0, 0)), uCamFwd: v(new THREE.Vector3(0, -1, 0)), uInset: v(1), uWakeBreak: v(1),
    uLampA: v(new THREE.Vector4()), uLampAC: v(new THREE.Color(0, 0, 0)), uLampB: v(new THREE.Vector4()), uLampBC: v(new THREE.Color(0, 0, 0)),
    uIsland: v(1), uCrestFoam: v(0.6), uWaveShade: v(0.5), uPDrift: v(new THREE.Vector2()), uFogEdge: v(80), uFogSteps: v(12), uFogTop: v(160), uDepth: v(80),
    uClarity: v(1), uSeeThru: v(1), uRefract: v(1),
    // The boat's searchlight pool: centre x, z and half sizes; strength and heading.
    uSpot: v(new THREE.Vector4(0, 0, 1, 1)), uSpotK: v(new THREE.Vector2(0, 0)), uSpotCol: v(new THREE.Color('#f9da91')),
    // The boat's shadow on the sea: centre x, z and half sizes; strength and heading.
    uShade: v(new THREE.Vector4(0, 0, 1, 1)), uShadeK: v(new THREE.Vector2(0, 0)),
    // The boat's silhouette from the sun: the mask, its world-to-mask matrix, and a y flip for WebGPU targets.
    uShadowTex: v(blank), uShadowMat: v(new THREE.Matrix4()), uShadowFlip: v(0),
    // The patch blend: eased mix, on or off, patch size in metres, edge softness.
    uMix: v(0), uDither: v(1), uPatch: v(260), uPatchEdge: v(0.12),
    uSkyRefl: v(1), uSSS: v(1), uRef: v(2), uCapH: v(0), uHollow: v(1),
    uTint: v(1), uGlint: v(1), uGlassGlow: v(1), uCaustics: v(1), uCPatch: v(0.5),
    uCDepth: v(1), uVolFade: v(0), uBreakup: v(1), uGlowAmt: v(1),
    // Caustic shape: cell scale, line sharpness, speed; shaft patches: size, coverage, softness.
    uDisp: v(0.6), uShaftTop: v(0.25), uShaftQ: v(1), uStepsTop: v(6), uStepsWall: v(32), uCScale: v(1), uCSharp: v(1), uCSpeed: v(1), uPScale: v(1), uPCover: v(0.45), uPSoft: v(0.45),
    // Fish drawn into their own target: colour, and distance from the camera in alpha.
    uFishTex: v(blank), uRes: v(new THREE.Vector2(1, 1)),
    uBed: v(new THREE.Color('#c9b88f')), uAbsorb: v(new THREE.Vector3(0.3, 0.07, 0.045)), uNight: v(0),
  };
}

// Inputs that only some hosts add; a missing one drops its feature.
interface HostNodes {
  uRogue: V4;
  uRogueK: V2;
  uRogueP: V4;
  uShadowTex2: Tex;
  uShadowMat2: THREE.UniformNode<'mat4', THREE.Matrix4>;
  uShadeK2: F;
  uMoon: V3;
  uSlick: V4;
  uDrizzle: F;
  uStarSea: F;
  uFire: V4;
  uFireC: V3;
}
type SeaNodes = NodesOf<ReturnType<typeof seaDefaults>>;
// Hosts swap these for their own live nodes.
type Swapped = 'uTime' | 'uSun' | 'uSunCol' | 'uSkyTop' | 'uSkyHor' | 'uDeep' | 'uShallow' | 'uScatter' | 'uBed' | 'uAbsorb' | 'uGlowAmt' | 'uNight';
type Loose<T> = T extends UF ? F : T extends THREE.UniformNode<'vec3', infer _> ? V3 : T;
export type SeaUniforms = Omit<SeaNodes, Swapped> & { [K in Swapped]: Loose<SeaNodes[K]> } & Partial<HostNodes>;
// The names of the plain number uniforms.
export type SeaNumber = { [K in keyof SeaUniforms]-?: SeaUniforms[K] extends UF ? K : never }[keyof SeaUniforms];
export type SeaFx = ReturnType<typeof createSeaFx>;
export type WaterFx = SeaFx['waterFx'];
// A field over the slab, by world x, z in metres.
type FieldOf<T> = (p: V2) => T;
export interface SeaOpts {
  base?: FieldOf<F> | null;
  waveK?: FieldOf<F> | null;
  opacity?: FieldOf<F> | null;
  slice?: boolean;
  boxFog?: boolean;
  held?: boolean;
  shallow?: { depth: FieldOf<F>; bed: FieldOf<V3>; clear?: number } | null;
  fx?: SeaFx;
  farDetail?: boolean;
}
export interface WallOpts {
  fx?: SeaFx;
  base?: FieldOf<F> | null;
  waveK?: FieldOf<F> | null;
  bed?: FieldOf<F> | null;
  bottom?: F | null;
  inset?: Num;
  keep?: Num | null;
}
interface KitOpts {
  bed?: FieldOf<F> | null;
  held?: boolean;
  fish?: boolean;
  glows?: boolean;
}

// One sea's own effect inputs, outside the uniform table.
// Each sea material reads the fx object passed in its opts.
export function createSeaFx() {
  return {
    // Strength of the meniscus where the cut meets the surface; 0 hides it.
    waterline: uniform(0.35),
    // How far the slice surface overhangs the glass, in metres; 0 is a straight cut.
    seaLip: uniform(0),
    // Lip: how far inside the glass the dissolve band begins, in metres.
    seaLipIn: uniform(0),
    // The sonar backlight: centre xyz and strength w, radius in metres, colour.
    sonarAt: uniform(new THREE.Vector4(0, -1e4, 0, 0)),
    sonarR: uniform(22),
    // Seconds since the last ping.
    sonarAge: uniform(1e3),
    sonarCol: uniform(new THREE.Color('#8fd8ff')),
    // Two-tone glow: sonarGrad 1 grades a hot core in sonarCol out to sonarEdge; 0 is the plain ping.
    sonarEdge: uniform(new THREE.Color('#8fd8ff')),
    sonarGrad: uniform(0),
    // Water and caustics masters, set by the bench; the toy keeps these defaults.
    // cMaster scales every caustic effect; fogK the underwater haze and veil; cHull the light on hulls and fish.
    waterFx: { cMaster: uniform(1), fogK: uniform(1), cHull: uniform(0.6) },
    // The sub's lamps: up to fourteen points, xyz and strength in w; strength 0 is off.
    // Red light dies within metres of water, so the glow is drawn, not physical.
    lamps: Array.from({ length: 14 }, () => uniform(new THREE.Vector4(0, -1e4, 0, 0))),
    lampRowCol: uniform(new THREE.Color('#ff2a1a')),
    // Flare amount and length (in glow radii) for the lamp glows; z is the glow radius in metres.
    lampRowFx: uniform(new THREE.Vector3(0, 7, 1.6)),
  };
}
// The default sea fx; the old named exports point into it.
export const seaFx = createSeaFx();
export const { waterline, seaLip, seaLipIn, sonarAt, sonarR, sonarAge, sonarCol, sonarEdge, sonarGrad, waterFx, lampRowCol, lampRowFx } = seaFx;
export const LAMPS = seaFx.lamps;

// A star field by direction: about one cell in 40 holds a star, each with its own place, size, tint and twinkle.
// Cells are 0.6 degrees; stars fade at the horizon. t is the clock in seconds.
export function starField(d: V3, t: F) {
  const el = asin(clamp(d.y, -1, 1));
  const g = vec2(atan(d.z, d.x), el).mul(180 / Math.PI / 0.6);
  const cell = floor(g), f = fract(g);
  const h = (k: number) => fract(sin(dot(cell, vec2(127.1 + k * 31.7, 311.7 + k * 17.3))).mul(43758.5453));
  const on = step(0.975, h(0));
  // Across a cell, azimuth narrows toward the zenith.
  const dx = f.x.sub(h(1).mul(0.7).add(0.15)).mul(cos(el)), dy = f.y.sub(h(2).mul(0.7).add(0.15));
  const core = smoothstep(0.1, 0, length(vec2(dx, dy)));
  const mag = pow(h(3), 3).mul(0.85).add(0.15);
  const twinkle = sin(t.mul(h(4).mul(5).add(2)).add(h(4).mul(40))).mul(0.25).add(0.75);
  const tint = mix(vec3(0.75, 0.82, 1), vec3(1, 0.9, 0.75), h(5));
  return tint.mul(on.mul(core).mul(mag).mul(twinkle).mul(1.6)).mul(smoothstep(0.02, 0.15, d.y));
}

// Build options for a host world; the defaults are the bench sea.
// bed(xz) replaces the open-sea bed; held pins the sideways push at the walls.
// fish false drops the fish target; glows false drops the sonar and lamps.
export function seaKit(U: SeaUniforms, fx: SeaFx = seaFx, { bed = null, held = false, fish: fishOn = true, glows = true }: KitOpts = {}) {
  const { waterFx, sonarAt, sonarR, sonarCol, sonarEdge, sonarGrad, lampRowFx, lampRowCol, lamps: LAMPS } = fx;
  // ---- noise
  const hash = Fn(([p]: [V2]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)));
  const vnoise = Fn(([p]: [V2]) => {
    const i = floor(p), f = fract(p), u = f.mul(f).mul(f.mul(-2).add(3));
    return mix(mix(hash(i), hash(i.add(vec2(1, 0))), u.x), mix(hash(i.add(vec2(0, 1))), hash(i.add(vec2(1, 1))), u.x), u.y);
  });
  // 2D simplex noise (Ashima Arts, MIT): a triangular lattice, so no square blocks show.
  const permute = (x: V3) => mod(x.mul(34).add(1).mul(x), 289);
  const snoise = Fn(([v]: [V2]) => {
    const C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    const i = floor(v.add(dot(v, C.yy))).toVar();
    // Freeze the offsets; TSL nodes re-read i at each use.
    const x0 = v.sub(i).add(dot(i, C.xx)).toVar();
    const i1 = select(x0.x.greaterThan(x0.y), vec2(1, 0), vec2(0, 1));
    const x12a = x0.xyxy.add(C.xxzz);
    const x12 = vec4(x12a.xy.sub(i1), x12a.zw).toVar();
    const im = mod(i, 289).toVar();
    const p = permute(permute(im.y.add(vec3(0, i1.y, 1))).add(im.x).add(vec3(0, i1.x, 1)));
    const m = max(float(0.5).sub(vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw))), 0).toVar();
    m.assign(m.mul(m));
    m.assign(m.mul(m));
    const x = fract(p.mul(C.www)).mul(2).sub(1);
    const h = abs(x).sub(0.5);
    const a0 = x.sub(floor(x.add(0.5)));
    m.mulAssign(float(1.79284291400159).sub(a0.mul(a0).add(h.mul(h)).mul(0.85373472095314)));
    const g = vec3(a0.x.mul(x0.x).add(h.x.mul(x0.y)), a0.yz.mul(x12.xz).add(h.yz.mul(x12.yw)));
    return dot(m, g).mul(130);
  });
  // A caustic web: two ridged simplex layers at unrelated angles, so no direction repeats.
  const causticWeb = Fn(([q, t]: [V2, F]) => {
    const r1 = vec2(q.x.mul(0.8).sub(q.y.mul(0.6)), q.x.mul(0.6).add(q.y.mul(0.8)));
    const r2 = vec2(q.x.mul(0.28).add(q.y.mul(0.96)), q.x.mul(-0.96).add(q.y.mul(0.28)));
    const a = float(1).sub(abs(snoise(r1.add(vec2(t.mul(0.11), t.mul(0.07))))));
    const b = float(1).sub(abs(snoise(r2.mul(1.7).sub(vec2(t.mul(0.09), t.mul(-0.12))))));
    return pow(a, U.uCSharp.mul(6)).mul(0.65).add(pow(b, U.uCSharp.mul(8)).mul(0.5));
  });

  // ---- the sea
  // In slice mode the sideways motion fades at the walls, so the cut stays straight.
  const edgeFade: FieldOf<F> = held ? (p) => smoothstep(0, 40, U.uHalf.sub(max(abs(p.x), abs(p.y))))
    : (p) => select(U.uSlice.greaterThan(0.5), smoothstep(0, 40, U.uHalf.sub(max(abs(p.x), abs(p.y)))), float(1));
  // Open sea, not a shore: a deep, level bed with gentle swells.
  const bedAt: FieldOf<F> = bed ?? Fn(([p]: [V2]) => U.uDepth.negate().add(6).add(vnoise(p.mul(0.012)).sub(0.5).mul(8)).add(vnoise(p.mul(0.05)).sub(0.5).mul(1.5)));
  // The impact ripple field: R height, B foam, A calm; zero outside its window.
  // A host with uRogue adds a rogue crest to the ripple height and foam.
  // Through rip() it reaches the surface, its normals, the glass wall and the crest foam.
  // uRogue: crest centre x, z, travel angle, height; uRogueK: crest half-width, crest length.
  const rg = U.uRogue && U.uRogueK && U.uRogueP ? { at: U.uRogue, k: U.uRogueK, phase: U.uRogueP } : null;
  const rogueParts = (p: V2, { at, k, phase }: NonNullable<typeof rg>) => {
    const d = p.sub(at.xy), dir = vec2(cos(at.z), sin(at.z));
    const q = dot(d, vec2(dir.y.negate(), dir.x)), w = k.x;
    // Warbles: the crest line bends back and forth along its length (uRogueP holds the drifting phases).
    // Sine bends, so heightAt in the bench draws the very same line.
    const bend = sin(q.div(90).add(phase.x)).mul(0.35).add(sin(q.div(37).add(phase.y)).mul(0.18)).add(sin(q.div(13).add(phase.z)).mul(0.07)).mul(w);
    const sx = dot(d, dir).sub(bend);
    // sech squared is 1 minus tanh squared; the front is steep, the back long.
    const sech2 = (x: F) => float(1).sub(tanh(x).mul(tanh(x)));
    const crest = sech2(sx.div(select(sx.greaterThan(0), w.mul(0.45), w.mul(1.4))));
    // The hole in the sea before it, and a shallow trough behind.
    const hole = sech2(sx.sub(w.mul(1.5)).div(w.mul(0.85))).mul(0.4).add(sech2(sx.add(w.mul(2.2)).div(w.mul(1.5))).mul(0.15));
    const lump = sin(q.div(140).add(phase.w)).mul(0.2).add(sin(q.div(55).add(phase.x.mul(1.7))).mul(0.1)).add(0.85);
    const env = exp(q.div(k.y).mul(q.div(k.y)).negate()).mul(lump);
    return { dir, sx, w, crest, hole, env };
  };
  const rogue = (p: V2, R: NonNullable<typeof rg>) => {
    const { sx, w, crest, hole, env } = rogueParts(p, R);
    const h = crest.sub(hole).mul(env).mul(R.at.w);
    // White water rides the crest top and its front face once it stands tall.
    // White water is a lip along the crest top, spilling a little down the front.
    const foam = smoothstep(0.8, 0.97, crest).mul(smoothstep(-0.15, 0.3, sx.div(w))).mul(env).mul(smoothstep(4, 10, R.at.w));
    return vec4(h, 0, foam, 0);
  };
  // The swoop: the top of the crest leans forward along its travel, over its own front face.
  const rogueD = (p: V2): V3 => {
    if (!rg) return vec3(0);
    const { dir, w, crest, env } = rogueParts(p, rg);
    const lean = pow(crest.mul(env), 2.5).mul(w).mul(0.38).mul(smoothstep(6, 18, rg.at.w));
    return vec3(dir.x.mul(lean), 0, dir.y.mul(lean));
  };
  const rip = (p: V2): V4 => {
    const uv = p.sub(U.uRipWin.xy).div(U.uRipWin.z).add(0.5);
    const inside = U.uRipWin.w.greaterThan(0.5).and(uv.x.greaterThanEqual(0)).and(uv.y.greaterThanEqual(0)).and(uv.x.lessThanEqual(1)).and(uv.y.lessThanEqual(1));
    const r = select(inside, U.uRipple.sample(uv).level(float(0)), vec4(0));
    return rg ? r.add(rogue(p, rg)) : r;
  };
  const calmOf = (r: V4) => float(1).sub(clamp(r.a, 0, 1).mul(0.85));
  const tap = (tex: Tex, uv: V2, phase: F, F: F) => {
    const f = phase.mul(F), a = floor(f), w = f.sub(a);
    return mix(tex.sample(uv).depth(mod(a, F)).level(float(0)), tex.sample(uv).depth(mod(a.add(1), F)).level(float(0)), w);
  };
  const sets = (p: V2) => {
    const e = float(0.5).add(sin(dot(p, vec2(0.0041, 0.0017)).sub(U.uTime.mul(0.05))).mul(0.25))
      .add(sin(dot(p, vec2(-0.0013, 0.0037)).add(1.7).sub(U.uTime.mul(0.031))).mul(0.25));
    return mix(float(1), e.mul(1.2).add(0.25), U.uSets);
  };
  const rot = (p: V2, c: number, s: number, size: F) => vec2(p.x.mul(c).sub(p.y.mul(s)), p.x.mul(s).add(p.y.mul(c))).div(size);
  // The two seas' weights at a point. Crossfade: one weight everywhere.
  // Patches: each patch of sea switches at its own moment, by a slow noise, with a soft edge.
  // The new sea spreads in like a weather front, and no point shows both seas at full height.
  const weightsAt = (p: V2) => {
    const q = p.div(U.uPatch).add(vec2(17.3, -4.1));
    // Two octaves bunch near 0.5; stretching spreads them over 0 to 1,
    // so patches turn over at a steady rate through the whole blend.
    const n = clamp(vnoise(q).mul(0.7).add(vnoise(q.mul(2.7).add(9.2)).mul(0.3)).sub(0.5).mul(2.6).add(0.5), 0, 1);
    const e = U.uPatchEdge;
    const b = smoothstep(n.sub(e), n.add(e), U.uMix.mul(e.mul(2).add(1)).sub(e));
    const patch = vec2(cos(b.mul(Math.PI / 2)), sin(b.mul(Math.PI / 2)));
    return mix(U.uW, patch, U.uDither);
  };
  const c0 = (p: V2): V4 => { const w = weightsAt(p); return tap(U.uT0, p.div(U.uSize.x), U.uPhase.x, U.uF.x).mul(w.x)
    .add(tap(U.uTB0, p.div(U.uSizeB.x), U.uPhaseB.x, U.uFB.x).mul(w.y)).mul(U.uAmp.x).mul(sets(p)); };
  const c1 = (p: V2): V4 => { const w = weightsAt(p); return tap(U.uT1, rot(p, 0.8253, 0.5646, U.uSize.y), U.uPhase.y, U.uF.y).mul(w.x)
    .add(tap(U.uTB1, rot(p, 0.8253, 0.5646, U.uSizeB.y), U.uPhaseB.y, U.uFB.y).mul(w.y)).mul(U.uAmp.y); };
  const c2 = (p: V2): V4 => { const w = weightsAt(p); return tap(U.uT2, rot(p, 0.3624, 0.9320, U.uSize.z), U.uPhase.z, U.uF.z).mul(w.x)
    .add(tap(U.uTB2, rot(p, 0.3624, 0.9320, U.uSizeB.z), U.uPhaseB.z, U.uFB.z).mul(w.y)).mul(U.uAmp.z); };
  const shape = (s: V4) => {
    const y0 = s.y.mul(U.uElev), k = U.uSoft.mul(U.uElev);
    const ref = max(U.uRef.mul(U.uElev).mul(0.5), 0.1);
    const hn = clamp(y0.div(ref), -1.5, 1.5);
    const y1 = y0.add(U.uSharp.mul(ref).mul(select(hn.greaterThan(0), hn.mul(hn).mul(0.35), hn.mul(hn).mul(0.12))));
    // Below 0 the crests round off and the troughs pinch; the squeeze never folds over.
    const pinch = max(float(1).add(U.uSharp.mul(1.1).mul(smoothstep(-0.2, 1.0, hn))), 0.2);
    // The lean steepens the front face and tapers the back into the surface.
    const lean = y0.mul(U.uLean);
    return vec3(s.x.mul(U.uLambda).mul(pinch).add(lean.mul(U.uLeanDir.x)), select(k.greaterThan(0), tanh(y1.div(k)).mul(k), y1), s.z.mul(U.uLambda).mul(pinch).add(lean.mul(U.uLeanDir.y)));
  };
  const shapeAt = (p: V2, s: V4) => { const d = shape(s), f = edgeFade(p); return vec3(d.x.mul(f), d.y, d.z.mul(f)); };
  // Water absorbs red within metres and blue over tens of metres; Clarity and Tint scale it.
  const absorbK = () => {
    const m = U.uAbsorb.x.add(U.uAbsorb.y).add(U.uAbsorb.z).div(3);
    return max(mix(vec3(m), U.uAbsorb, U.uTint), vec3(0.002)).div(max(U.uClarity, 0.05));
  };

  // ---- underwater optics, shared by the surface and the cut walls
  const lightAt = (d: F) => U.uSunCol.mul(max(U.uSun.y, 0.05)).mul(2.4).add(U.uSkyTop.mul(0.7)).mul(exp(absorbK().mul(max(d, 0)).mul(-0.7)));
  // Where the refracted sun ray entered the surface above a point at depth d.
  const entry = (p: V2, d: F) => {
    const sr = refract(U.uSun.negate(), vec3(0, 1, 0), 0.752);
    return p.sub(sr.xz.div(max(sr.y.negate(), 0.2)).mul(d));
  };
// The boat's silhouette as the sun sees it: 1 under the boat, 0 in the open.
  // The mask is a small render of the boat from the sun; four taps soften its edge.
  // y is the surface height: the shadow rides the waves, not a flat plane.
  const maskAt = (xz: V2, y: F = float(0)): F => {
    const s = U.uShadowMat.mul(vec4(xz.x, y, xz.y, 1));
    const uv = vec2(s.x, mix(s.y, float(1).sub(s.y), U.uShadowFlip));
    const inside = step(0, uv.x).mul(step(uv.x, 1)).mul(step(0, uv.y)).mul(step(uv.y, 1));
    const o = 1.5 / 512;
    const m = U.uShadowTex.sample(uv.add(vec2(o, o))).r.add(U.uShadowTex.sample(uv.add(vec2(-o, o))).r)
      .add(U.uShadowTex.sample(uv.add(vec2(o, -o))).r).add(U.uShadowTex.sample(uv.add(vec2(-o, -o))).r).mul(0.25);
    return m.mul(inside).mul(select(U.uShadeK.x.greaterThan(0), float(1), float(0)));
  };
  // A second mask for a host with a big ship (uShadowTex2, uShadowMat2, uShadeK2): her silhouette from the sun.
  const maskAt2 = (xz: V2, y: F = float(0)): F => {
    const { uShadowTex2: tex, uShadowMat2: mat, uShadeK2: k } = U;
    if (!tex || !mat || !k) return float(0);
    const s = mat.mul(vec4(xz.x, y, xz.y, 1));
    const uv = vec2(s.x, mix(s.y, float(1).sub(s.y), U.uShadowFlip));
    const inside = step(0, uv.x).mul(step(uv.x, 1)).mul(step(0, uv.y)).mul(step(uv.y, 1));
    const o = 1.5 / 1024;
    const m = tex.sample(uv.add(vec2(o, o))).r.add(tex.sample(uv.add(vec2(-o, o))).r)
      .add(tex.sample(uv.add(vec2(o, -o))).r).add(tex.sample(uv.add(vec2(-o, -o))).r).mul(0.25);
    return m.mul(inside).mul(k);
  };
  // Light left at a surface point: Shadow dark sets how much the boat takes away; the big ship takes her share.
  const shadeAt = (xz: V2, y: F = float(0)) => clamp(float(1).sub(maskAt(xz, y).mul(U.uShadeK.x)).sub(maskAt2(xz, y)), 0, 1);
  // Light bundles: broad drifting patches where the surface focuses more light.
  const bundlesAt = Fn(([q]: [V2]) => {
    const lo = mix(0.75, -0.9, U.uPCover);
    // uPDrift slides the whole mask downwind; the noise tiles it without end.
    const pq = q.sub(U.uPDrift).mul(0.006).div(U.uPScale).add(U.uTime.mul(vec2(0.004, -0.003)));
    const warp = vec2(snoise(pq.mul(0.7).add(3.1)), snoise(pq.mul(0.7).sub(1.7))).mul(0.6);
    const blob = snoise(pq.add(warp)).mul(0.7).add(snoise(pq.mul(2.1).add(warp.mul(1.5))).mul(0.3));
    return smoothstep(lo, lo.add(max(U.uPSoft, 0.02)), blob);
  });
  const seabedCol = Fn(([p, d]: [V2, F]) => {
    const rock = smoothstep(0.55, 0.75, vnoise(p.mul(0.03)).mul(0.7).add(vnoise(p.mul(0.11)).mul(0.3)));
    const c = mix(U.uBed.mul(0.85), U.uBed.mul(0.45), rock);
    // The fade follows the share of the sea's depth, so a deeper slab keeps its caustics.
    const fade = exp(d.div(max(U.uDepth, 1)).negate().div(U.uCDepth.mul(0.6)));
    // The web covers the whole bed evenly: the patches read as cloud shadow, so they stay off it.
    const patch = shadeAt(entry(p, d));
    const caustic = causticWeb(p.mul(0.22).div(U.uCScale), U.uTime.mul(2.5).mul(U.uCSpeed)).mul(fade).mul(patch).mul(2).mul(U.uCaustics).mul(waterFx.cMaster);
    return c.mul(lightAt(d)).mul(caustic.add(0.6));
  });
  // Traces a ray through the water: x is the distance, y what it met (0 seabed, 1 wall, 2 surface).
  const traceWater = Fn(([ro, rd]: [V3, V3]) => {
    const H = U.uHalf;
    const tx = select(rd.x.greaterThan(1e-4), H.sub(ro.x).div(rd.x), select(rd.x.lessThan(-1e-4), H.negate().sub(ro.x).div(rd.x), float(1e6)));
    const tz = select(rd.z.greaterThan(1e-4), H.sub(ro.z).div(rd.z), select(rd.z.lessThan(-1e-4), H.negate().sub(ro.z).div(rd.z), float(1e6)));
    const tBox = max(min(tx, tz), 0);
    const tSurf = select(rd.y.greaterThan(1e-4), ro.y.negate().div(rd.y), float(1e6));
    const tEnd = min(min(tBox, tSurf), 2500);
    const res = vec2(tEnd, select(tSurf.lessThanEqual(tBox), float(2), float(1))).toVar();
    const t0 = float(0).toVar(), g0 = ro.y.sub(bedAt(ro.xz)).toVar();
    Loop<'int'>({ start: 1, end: 25 }, ({ i }) => {
      const t = tEnd.mul(float(i)).div(24);
      const p = ro.add(rd.mul(t));
      const g = p.y.sub(bedAt(p.xz));
      If(g.lessThan(0), () => { res.assign(vec2(mix(t0, t, g0.div(max(g0.sub(g), 1e-4))), 0)); Break(); });
      t0.assign(t);
      g0.assign(g);
    });
    return res;
  });
  // Caustic light at a point: trace back up the refracted sun ray to where it entered.
  const causticLight = Fn(([p]: [V3]) => {
    const d = max(p.y.negate(), 0);
    const q = entry(p.xz, d);
    const c = causticWeb(q.mul(0.05).div(U.uCScale), U.uTime.mul(U.uCSpeed));
    const bundles = bundlesAt(q).mul(shadeAt(q));
    return mix(c.mul(bundles), bundles.mul(0.08), smoothstep(0, U.uCDepth.mul(30), d));
  });
  // Colour along a ray through water: what it meets, dimmed and hazed by the water between.
  // Fish, the sub and the boat's hull wait in the fish target: colour, and distance in alpha.
  const throughWater = Fn(([ro, rd, surfaceUnder, steps, shaftK, hulls]: [V3, V3, V3, F, F, F]) => {
    const tr = traceWater(ro, rd).toVar();
    // A host without fish skips the fish target: the ray meets only bed, wall or surface.
    let back, tHitOf = (): F => float(1e4), hit: V3 = ro.add(rd.mul(tr.x));
    if (fishOn) {
      const fish = U.uFishTex.sample(screenUV);
      // Hulls store a negative distance: the walls see them all.
      // The surface sees only deep hulls, the sub: the boat's hull never sinks 12 m.
      const toRo = distance(cameraPosition, ro);
      const deep = select(ro.y.add(rd.y.mul(fish.a.negate().sub(toRo))).lessThan(-12), float(1), float(0));
      const fishD = select(fish.a.lessThan(0), fish.a.negate().mul(max(hulls, deep)), fish.a);
      const fishT = fishD.sub(toRo);
      // A hull reads through less water than it truly has, so the boat stays legible.
      const isHull = fish.a.lessThan(0);
      If(fishD.greaterThan(0).and(fishT.greaterThan(0)).and(fishT.lessThan(tr.x)), () => { tr.assign(vec2(fishT.mul(select(isHull, 0.15, 1)), 3)); });
      hit = ro.add(rd.mul(tr.x));
      // Colour up to 1 is paint, lit by the water; anything above 1 is glow.
      // A hull sits 30 m or more inside the glass: it fades over 70 m, fish over 18 m.
      // Literal-only maths fails on Firefox: tie the choice to the sampled alpha.
      const fadeL = select(fish.a.lessThan(0).and(max(hulls, deep).greaterThan(0.5)), float(70), float(18));
      // A hull is lit as at 15 % of its depth, so the sub's red belly survives.
      const paintD = max(hit.y.negate(), 0).mul(select(isHull, 0.15, 1));
      // The caustic web plays over hulls and fish too; it runs only where the ray meets one.
      const play = float(0).toVar();
      // A deep hull still catches the web, softer: its own fade runs over 80 m per Reach depth.
      If(tr.y.greaterThan(2.5), () => {
        const dh = max(hit.y.negate(), 0), q = entry(hit.xz, dh);
        // The bed's own cell size and shimmer, so hull and seabed share one web.
        const web = causticWeb(q.mul(0.22).div(U.uCScale), U.uTime.mul(2.5).mul(U.uCSpeed));
        play.assign(web.mul(mix(1, 0.25, smoothstep(0, U.uCDepth.mul(80), dh))).mul(waterFx.cHull).mul(waterFx.cMaster).mul(1.5));
      });
      // The web adds light of its own, so it shows even on a black hull.
      const fishPaint = min(fish.rgb, vec3(1)).mul(select(isHull, 1.5, 1)).add(play.mul(0.06)).mul(lightAt(paintD)).mul(play.mul(0.5).add(1)).mul(mix(1, 0.02, smoothstep(0, fadeL, tr.x)));
      const fishGlow = max(fish.rgb.sub(1), vec3(0)).mul(mix(1, 0.12, smoothstep(0, 70, tr.x))).mul(hulls);
      const fishCol = fishPaint.add(fishGlow);
      const bedC = seabedCol(hit.xz, hit.y.negate());
      back = select(tr.y.greaterThan(2.5), fishCol, select(tr.y.lessThan(0.5), bedC, select(tr.y.greaterThan(1.5), surfaceUnder, U.uDeep.mul(0.5)))).toVar();
      // A hull's trace distance is shortened to 15 %; glows need the true one.
      tHitOf = () => select(tr.y.greaterThan(2.5), select(isHull, tr.x.div(0.15), tr.x), float(1e4));
    } else {
      back = select(tr.y.lessThan(0.5), seabedCol(hit.xz, hit.y.negate()), select(tr.y.greaterThan(1.5), surfaceUnder, U.uDeep.mul(0.5))).toVar();
    }
    // Dispersion on the seabed: red and blue land a little apart, more with distance.
    If(U.uDisp.greaterThan(0).and(tr.y.lessThan(0.5)), () => {
      const side = normalize(vec2(rd.z.negate(), rd.x).add(1e-4)).mul(U.uDisp.mul(min(tr.x, 60)).mul(0.02));
      back.assign(vec3(seabedCol(hit.xz.add(side), hit.y.negate()).x, back.y, seabedCol(hit.xz.sub(side), hit.y.negate()).z));
    });
    // The veil: a grey extinction on top of the colour filter; Underwater fog scales it.
    const k = absorbK().add(vec3(0.035).mul(waterFx.fogK).div(max(U.uClarity, 0.05)));
    // The haze takes the palette's glow colour, so each sea keeps its own hue.
    // The haze: light scattered back to the eye; Underwater fog scales it.
    const scat = U.uScatter.mul(0.85).mul(waterFx.fogK);
    const L = min(tr.x, 45);
    const dt = L.div(max(steps, 1));
    const jitter = hash(screenCoordinate.xy);
    const T = vec3(1).toVar(), acc = vec3(0).toVar();
    const glow = U.uGlassGlow.mul(U.uNight.mul(4).add(1));
    Loop<'int'>({ start: 0, end: 48 }, ({ i }) => {
      If(float(i).greaterThanEqual(steps), () => { Break(); });
      const p = ro.add(rd.mul(dt.mul(float(i).add(jitter))));
      // Shafts always show; Glass glow scales them up from 1 and adds the ambient glow.
      const shaft = causticLight(p).mul(6).mul(U.uCPatch).mul(waterFx.cMaster).mul(shaftK).mul(max(glow, 1)).add(glow.mul(0.25));
      const stepT = exp(k.negate().mul(dt));
      acc.addAssign(T.mul(scat).mul(lightAt(max(p.y.negate(), 0))).mul(shaft).mul(vec3(1).sub(stepT)).mul(0.9));
      T.mulAssign(stepT);
    });
    const Tfar = exp(k.negate().mul(max(tr.x.sub(L), 0)));
    const dFar = max(ro.y.add(hit.y).mul(-0.5), 0);
    acc.addAssign(T.mul(vec3(1).sub(Tfar)).mul(scat).mul(lightAt(dFar)).mul(0.45).mul(glow));
    const seen = back.mul(T).mul(Tfar).add(acc).add(scat.mul(0.06).mul(vec3(1).sub(T.mul(Tfar))));
    if (!glows) return seen;
    const tHit = tHitOf();
    return seen.add(sonarGlow(ro, rd, tHit, float(1))).add(lampGlows(ro, rd, tHit));
  });
  // The sub's lamps: a round glow each, a point light in the water; the flare is a thin flat streak.
  function lampGlows(ro: V3, rd: V3, tHit: F) {
    const r = lampRowFx.z;
    let sum: V3 = vec3(0);
    for (const L of LAMPS) {
      const t = clamp(dot(L.xyz.sub(ro), rd), 0, tHit);
      const off = ro.add(rd.mul(t)).sub(L.xyz), dist = length(off), q = dist.div(r.mul(2.5));
      const fy = off.y.div(r.mul(0.22)), fh = length(off.xz).div(r.mul(lampRowFx.y));
      const glow = exp(dist.mul(dist).div(r.mul(r)).negate()).mul(1.4).add(float(0.28).div(q.mul(q).add(1)))
        .add(exp(fy.mul(fy).add(fh.mul(fh)).negate()).mul(lampRowFx.x));
      sum = sum.add(lampRowCol.mul(L.w).mul(glow).mul(exp(t.mul(-0.01))));
    }
    return sum;
  }
  // Sonar backlight: a soft glow behind the sub; a hull before it (at tHit) hides it.
  // Only hulls and fish hide it; the surface, seabed and walls never cut it square.
  // Wide spreads the glow, as light scattered up through the water looks from above.
  // It carries far: the water dims it gently, and a far ping spreads wider.
  function sonarGlow(ro: V3, rd: V3, tHit: F, wide: F) {
    const sv = sonarAt.xyz.sub(ro), tc = max(dot(sv, rd), 0);
    const R = max(sonarR, 1).mul(wide).mul(tc.div(250).add(1));
    const miss = length(sv.sub(rd.mul(tc))).div(R);
    const reach = smoothstep(tc.sub(R.mul(0.4)), tc.add(R.mul(0.2)), tHit);
    // The veil: a grey extinction on top of the colour filter; Underwater fog scales it.
    const k = absorbK().add(vec3(0.035).mul(waterFx.fogK).div(max(U.uClarity, 0.05)));
    const m2 = miss.mul(miss);
    // The core holds sonarCol and blooms hot; the falloff turns to sonarEdge.
    const tone = mix(sonarCol, mix(sonarEdge, sonarCol, exp(m2.mul(-6))), sonarGrad);
    const spike = float(1).add(sonarGrad.mul(2).mul(exp(m2.mul(-14))));
    return tone.mul(sonarAt.w).mul(exp(m2.negate())).mul(spike).mul(reach).mul(exp(k.y.negate().mul(tc).mul(0.12)));
  }

  // ---- sky, as the surface reflects it
  // A host with its own moon (uMoon) places it; else it sits where uSun points at night.
  const moonDir = U.uMoon ?? U.uSun;
  const nightSky = (d: V3) => {
    const md = max(dot(d, moonDir), 0);
    return mix(vec3(0.010, 0.016, 0.034), vec3(0.020, 0.035, 0.075), pow(clamp(d.y, 0, 1), 0.5)).add(vec3(0.55, 0.6, 0.7).mul(pow(md, 600).mul(3).add(pow(md, 12).mul(0.04))));
  };
  const plainSky = (d: V3) => mix(U.uSkyHor, U.uSkyTop, pow(clamp(d.y, 0, 1), 0.35));
  const sky = (d: V3) => mix(select(U.uSkyMode.greaterThan(0.5), U.uEnv.sample(d).level(float(0)).rgb, plainSky(d)), nightSky(d), U.uNight);
  const skyRefl = (d: V3) => {
    // Only the sun disc leaves the mirror, so the glint does not double it.
    // A wide cut here drew a dark lane round the glint at a low sun.
    const c = sky(d).mul(float(1).sub(smoothstep(0.9993, 0.99995, dot(d, U.uSun)).mul(0.6)));
    return c.mul(min(0.85, float(0.9).div(max(dot(c, vec3(0.3, 0.59, 0.11)), 1e-3))));
  };

  // How much of the sideways push stays, from the push at p and one step along x and z.
  // Where it would fold the surface, it holds back until J is 0.25; crests never fold into mushrooms.
  const foldOf = (d: V3, dx: V3, dz: V3, e: Num) => {
    const J = float(1).add(dx.x.sub(d.x).div(e)).mul(float(1).add(dz.z.sub(d.z).div(e))).sub(dz.x.sub(d.x).div(e).mul(dx.z.sub(d.z).div(e)));
    return clamp(float(0.75).div(max(float(1).sub(J), 0.001)), 0, 1);
  };
  return { rogueD, hash, vnoise, snoise, edgeFade, bedAt, rip, calmOf, c0, c1, c2, shape, shapeAt, foldOf, absorbK, lightAt, seabedCol, traceWater, causticLight, throughWater, sonarGlow, sky, skyRefl, shadeAt, maskAt };
}

// ---- the surface: open sea or the slice square
// Options let a host world lay the sea on its own water:
// base(xz) is the rest height, waveK(xz) scales the waves, opacity(xz) fades the edge.
// slice is fixed at build time: false leaves every slice-only branch out of the shader.
// Open sea then skips the through-water trace loops, which dominate the compile.
// boxFog false leaves the fog raymarch out; a host without box fog saves it.
// fx holds this sea's own effect inputs; mat.userData.seaFx keeps it.
// held pins the sideways push at the slab walls, so a cut wall meets the edge.
// shallow lets the host's own seabed show through thin water:
// depth(xz) is the water depth, bed(xz) the bed colour as the host draws it, clear scales the light loss.
// farDetail keeps the short waves and micro ripples out to the diorama view.
// Without them, far water reads as thick syrup.
export function createSeaMaterial(U: SeaUniforms, { base = null, waveK = null, opacity = null, slice = true, boxFog = true, held = false, shallow = null, fx = seaFx, farDetail = false }: SeaOpts = {}) {
  const K = seaKit(U, fx, { held });
  const { seaLip, seaLipIn, waterFx, sonarAge, sonarGrad } = fx;
  // The sea applies its own fog; the scene fog would add a second layer.
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: !!(opacity || shallow), fog: false });
  mat.userData.seaFx = fx;
  const kAt: FieldOf<F> = waveK ?? (() => float(1));
  mat.positionNode = Fn(() => {
    const p = positionLocal.xz;
    const d0 = positionLocal.sub(cameraPosition).length();
    const far = smoothstep(3000, 1800, d0);
    const R = K.rip(p), calm = K.calmOf(R);
    const rest = base ? vec3(0, base(p), 0) : vec3(0);
    // The push holds back where it would fold, as heightAt does; one metre steps.
    const disp = (q: V2) => K.shapeAt(q, K.c0(q).add(K.c1(q).mul(far)).mul(calm).mul(kAt(q)));
    const d = disp(p), fold = K.foldOf(d, disp(p.add(vec2(1, 0))), disp(p.add(vec2(0, 1))), 1);
    return positionLocal.add(rest).add(vec3(d.x.mul(fold), d.y, d.z.mul(fold))).add(vec3(0, R.x, 0)).add(K.rogueD(p));
  })();
  if (opacity) mat.opacityNode = opacity(attribute('position', 'vec3').xz);
  mat.colorNode = Fn(() => {
    const vP = attribute('position', 'vec3').xz;
    const vDist = positionWorld.sub(cameraPosition).length();
    // Edge style (uIsland): 0 a straight cut, 1 a soft haze into the backdrop, 2 a dither that thins out pixel by pixel.
    // The sea is solid up to the inset glass; it fades only in the band outside it.
    // A fade inside the glass would show the wall through the holes.
    const edgeK = smoothstep(0, max(U.uFogEdge, 0.5), U.uHalf.sub(max(abs(vP.x), abs(vP.y))));
    if (slice) {
      // The lip: the surface runs past the glass by seaLip metres, then dithers out.
      const edgeM = max(abs(vP.x), abs(vP.y));
      If(U.uSlice.greaterThan(0.5).and(edgeM.greaterThan(U.uHalf.add(seaLip))), () => { Discard(); });
      // The lip band runs from seaLipIn inside the glass to seaLip outside it; the share kept falls straight across it.
      // The nested lip walls keep the same shares on the same dither, so surface and water dissolve together.
      const lipK = clamp(U.uHalf.add(seaLip).sub(edgeM).div(max(seaLip.add(seaLipIn), 0.01)), 0, 1);
      If(U.uSlice.greaterThan(0.5).and(edgeM.greaterThan(U.uHalf.sub(seaLipIn))).and(lipK.lessThan(interleavedGradientNoise(screenCoordinate.xy))), () => { Discard(); });
      If(U.uSlice.greaterThan(0.5).and(U.uIsland.greaterThan(1.5)).and(edgeK.lessThan(interleavedGradientNoise(screenCoordinate.xy))), () => { Discard(); });
    }
    const far1 = smoothstep(3500, 1500, vDist).mul(float(1).sub(U.uSmooth.mul(0.6)));
    // farDetail: the short cascade fades from 2.6 km, with a finer normal step.
    const far2 = (farDetail ? smoothstep(2600, 1200, vDist) : smoothstep(900, 300, vDist)).mul(float(1).sub(U.uSmooth));
    const e = (farDetail ? vDist.mul(0.0003).add(0.15) : vDist.mul(0.0009).add(0.3)).mul(U.uSmooth.mul(6).add(1));
    const R0 = K.rip(vP), calm0 = K.calmOf(R0);
    const k0 = kAt(vP);
    const a0 = K.c0(vP).mul(calm0).mul(k0), a1 = K.c1(vP).mul(far1).mul(calm0).mul(k0), a2 = K.c2(vP).mul(far2).mul(calm0).mul(k0);
    const c = K.shapeAt(vP, a0.add(a1).add(a2)).add(vec3(0, R0.x, 0)).add(K.rogueD(vP));
    const ex = vP.add(vec2(e, 0)), ez = vP.add(vec2(0, e));
    const Rx = K.rip(ex), Rz = K.rip(ez);
    const px = vec3(e, 0, 0).add(K.shapeAt(ex, K.c0(ex).add(K.c1(ex).mul(far1)).add(K.c2(ex).mul(far2)).mul(K.calmOf(Rx)).mul(kAt(ex)))).add(vec3(0, Rx.x, 0)).add(K.rogueD(ex)).sub(c);
    const pz = vec3(0, 0, e).add(K.shapeAt(ez, K.c0(ez).add(K.c1(ez).mul(far1)).add(K.c2(ez).mul(far2)).mul(K.calmOf(Rz)).mul(kAt(ez)))).add(vec3(0, Rz.x, 0)).add(K.rogueD(ez)).sub(c);
    // The same fold limit as the vertex, so the shading follows the held-back shape.
    const jf = px.x.div(e).mul(pz.z.div(e)).sub(pz.x.div(e).mul(px.z.div(e)));
    const fk = clamp(float(0.75).div(max(float(1).sub(jf), 0.001)), 0, 1);
    const pxF = vec3(mix(e, px.x, fk), px.y, px.z.mul(fk)), pzF = vec3(pz.x.mul(fk), pz.y, mix(e, pz.z, fk));
    const n = normalize(cross(pzF, pxF)).toVar();
    // Wind slicks, for a host with uSlick (wind x, z, strength, drift): long glassy streaks along the wind.
    // Inside one the capillary ripples die, so it mirrors the sky smoothly; the streaks drift downwind.
    let slick: F = float(0);
    if (U.uSlick) {
      const wd = U.uSlick.xy, along = dot(vP, wd).sub(U.uSlick.w), across = dot(vP, vec2(wd.y.negate(), wd.x));
      const sn = K.vnoise(vec2(across.div(28).add(K.vnoise(vec2(along.div(160), 3.1)).mul(1.6)), along.div(320)));
      slick = smoothstep(0.58, 0.72, sn).mul(U.uSlick.z);
    }
    // Micro ripples: two scrolling noise slopes, almost free.
    // They reach 400 m, or 1.5 km with farDetail.
    const mk = smoothstep(farDetail ? 1500 : 400, 80, vDist).mul(0.12).mul(U.uMicro).mul(float(1).sub(slick.mul(0.95)));
    const q = vP.mul(0.9).add(U.uTime.mul(vec2(0.6, 0.25))), q2 = vP.mul(1.7).sub(U.uTime.mul(vec2(0.3, 0.7)));
    const dn = (qq: V2) => vec2(K.vnoise(qq.add(vec2(0.1, 0))).sub(K.vnoise(qq.sub(vec2(0.1, 0)))), K.vnoise(qq.add(vec2(0, 0.1))).sub(K.vnoise(qq.sub(vec2(0, 0.1)))));
    const g = dn(q).add(dn(q2).mul(0.6));
    n.assign(normalize(n.add(vec3(g.x.negate(), 0, g.y.negate()).mul(mk.mul(5)))));
    n.assign(normalize(mix(n, vec3(0, 1, 0), smoothstep(600, 4000, vDist).mul(0.45))));
    // A slick lies near mirror-flat over the swell.
    n.assign(normalize(mix(n, vec3(0, 1, 0), slick.mul(0.4))));
    // Rain rings, for a host with uDrizzle: each drop lays a small ring that spreads and fades.
    // Diorama scale: rings reach 1.4 m, so they read from afar.
    // Two offset layers of 3 m cells; a share of cells, set by uDrizzle, drops once a cycle.
    const drizzle = U.uDrizzle;
    if (drizzle) {
      const ringN = (o: V2, rate: number) => {
        const q = vP.add(o).div(3), cell = floor(q);
        const h1 = fract(sin(dot(cell, vec2(12.9898, 78.233))).mul(43758.5453));
        const h2 = fract(sin(dot(cell, vec2(39.346, 11.135))).mul(24634.6345));
        const h3 = fract(sin(dot(cell, vec2(71.7, 19.1))).mul(31337.1));
        const f = fract(q).sub(vec2(h1, h2).mul(0.5).add(0.25));
        const age = fract(U.uTime.mul(rate).add(h1.mul(7.3)));
        // A lead ring and a fainter one behind it, as a real drop makes.
        const r = length(f).mul(3), x = r.sub(age.mul(1.4)), x2 = r.sub(age.mul(0.8));
        const w = sin(x.mul(16)).mul(exp(x.mul(x).mul(-70))).add(sin(x2.mul(16)).mul(exp(x2.mul(x2).mul(-70))).mul(0.5)).mul(pow(float(1).sub(age), 1.5)).mul(step(h3, drizzle));
        return f.div(max(length(f), 1e-3)).mul(w);
      };
      const g = ringN(vec2(0, 0), 0.55).add(ringN(vec2(1.4, 0.9), 0.45));
      // They fade out past about 400 m, where they would only shimmer.
      n.assign(normalize(n.add(vec3(g.x, 0, g.y).mul(smoothstep(400, 60, vDist).mul(0.5)))));
    }
    const v = normalize(cameraPosition.sub(vec3(vP.x, c.y, vP.y)));
    const nv = max(dot(n, v), 0);
    const rr = reflect(v.negate(), n);
    const r = vec3(rr.x, abs(rr.y), rr.z);
    const fres = pow(float(1).sub(nv), 5).mul(0.98).add(0.02);
    const h = normalize(U.uSun.add(v));
    const nh = max(dot(n, h), 0);
    const lit = clamp(U.uSun.y.mul(2.5), 0, 1).mul(mix(1, 0.3, U.uNight));
    const sharpE = mix(1600, 90, smoothstep(150, 3000, vDist));
    // Rare sparkles, only on the sun path; they never speckle the open sea.
    const spark = select(K.hash(floor(vP.mul(1.5)).add(floor(U.uTime.mul(6)))).greaterThan(0.993), float(1), float(0)).mul(smoothstep(0.985, 0.999, nh));
    const glint = pow(nh, sharpE).mul(sharpE.add(2)).div(25).add(pow(nh, 24).mul(0.12).mul(float(1).sub(slick.mul(0.7)))).add(spark.mul(1.5).mul(float(1).sub(slick)));
    const spec = min(U.uSunCol.mul(glint).mul(lit).mul(U.uSunK).mul(U.uGlint), vec3(12));
    // The moon glade, only for a host with its own moon.
    // Facets that mirror the moon catch it, so the path breaks up along the swell.
    let glade: V3 | null = null;
    if (U.uMoon) {
      const hm = normalize(U.uMoon.add(v)), nm = max(dot(n, hm), 0);
      // Fresnel on the facet: a low view gets a bright glade, a high view a faint one.
      const fm = pow(float(1).sub(max(dot(v, hm), 0)), 5).mul(0.98).add(0.02);
      // The lobe widens with distance and keeps its energy, as the sun glint does.
      const moonE = mix(900, 160, smoothstep(150, 3000, vDist));
      const sparkM = select(K.hash(floor(vP.mul(2)).add(floor(U.uTime.mul(5)))).greaterThan(0.99), float(1), float(0)).mul(smoothstep(0.985, 0.998, nm));
      glade = vec3(0.62, 0.7, 0.85).mul(pow(nm, moonE).mul(moonE.add(2)).div(25).mul(0.5).add(sparkM)).mul(fm).mul(U.uNight).mul(U.uGlint);
    }
    const sunFlat = normalize(vec3(U.uSun.x, 0, U.uSun.z));
    const back = pow(max(dot(v.negate(), sunFlat).mul(0.5).add(0.5), 0), 3);
    const face = pow(float(1).sub(nv), 2);
    const crest = smoothstep(0.2, 1.6, c.y);
    const amb = mix(1, 0.22, U.uNight);
    const body = mix(U.uDeep, U.uShallow, pow(nv, 0.35)).mul(lit.mul(0.65).add(0.35)).mul(amb).toVar();
    // Thin water: light that crosses the water to the bed and back.
    // tView is the share left along the view path, tBed adds the sun's way down.
    let tView: V3 | null = null, tBed: V3 | null = null;
    if (shallow) {
      const d = max(shallow.depth(vP), 0);
      // The view ray bends steeper as it enters the water.
      const sinIn = sqrt(max(float(1).sub(v.y.mul(v.y)), 0)).div(1.33);
      const path = d.div(sqrt(float(1).sub(sinIn.mul(sinIn))));
      const k = K.absorbK().add(vec3(0.035).div(max(U.uClarity, 0.05))).mul(shallow.clear ?? 1);
      tView = exp(k.mul(path).negate());
      tBed = tView.mul(exp(k.mul(d).negate()));
      // The water body glows only where the bed is out of sight.
      body.mulAssign(vec3(1).sub(tView));
    }
    // Slice mode: the refracted view ray looks into the water, down to the seabed.
    if (slice) If(U.uSlice.greaterThan(0.5), () => {
      // Refraction scales the wave tilt that bends the view ray.
      const nb = normalize(mix(vec3(0, 1, 0), n, U.uRefract));
      const rdw = refract(v.negate(), nb, 0.752);
      If(dot(rdw, rdw).greaterThan(0), () => {
        const seen = K.throughWater(vec3(vP.x, min(c.y, 0).sub(0.05), vP.y), normalize(rdw), U.uSkyHor.mul(0.3), U.uStepsTop, U.uShaftTop.mul(U.uShaftQ).mul(waterFx.cMaster), float(0));
        // See-through blends the view below over the surface's own colour.
        body.assign(mix(body, seen, min(U.uSeeThru, 1)));
        // The sonar flash lights the water from below, whatever See-through is.
        // It rises from the depths: tight and deep blue, then wide as it scatters up.
        const rise = clamp(sonarAge.div(2), 0, 1);
        // A two-tone glow keeps its own colours.
        const deepCol = mix(mix(vec3(0.35, 0.6, 1), vec3(1), rise), vec3(1), sonarGrad);
        body.addAssign(K.sonarGlow(vec3(vP.x, min(c.y, 0).sub(0.05), vP.y), normalize(rdw), float(1e4), rise.mul(1.8).add(1)).mul(deepCol));
      });
    });
    body.addAssign(U.uScatter.mul(back).mul(face).mul(crest).mul(0.9).mul(lit).mul(U.uGlow).mul(U.uGlowAmt));
    const sssDir = normalize(U.uSun.add(n.mul(0.6)));
    const sssDot = pow(max(dot(v, sssDir.negate()), 0), 3);
    const crestK = smoothstep(-0.3, 1.0, c.y.div(max(U.uElev.mul(U.uRef).mul(0.5), 0.1)));
    body.addAssign(U.uScatter.mul(sssDot.mul(1.6).add(0.3)).mul(crestK).mul(U.uSSS).mul(lit).mul(fres.mul(0.6).add(1)));
    const span = U.uElev.mul(1.5).mul(max(U.uAmp.x, 0.3));
    const hk = smoothstep(span.negate(), span, c.y);
    const sunSide = max(dot(n, normalize(vec3(U.uSun.x, max(U.uSun.y, 0.25), U.uSun.z))), 0);
    body.mulAssign(mix(float(1), hk.mul(0.85).add(0.45).mul(sunSide.mul(0.6).add(0.7)), clamp(U.uRelief, 0, 2).mul(0.5)));
    // See-through above 1 thins the reflection, down to half.
    const sliceK = select(U.uSlice.greaterThan(0.5), mix(1, 0.7, clamp(U.uSun.y.mul(1.5), 0, 1)).mul(clamp(float(2).sub(U.uSeeThru), 0.5, 1)), float(1));
    // The boat's shadow: a soft ellipse cast along the sun; it dims the water and the glint.
    const wP = vP.add(c.xz);
    // Low-fi wave self-shadow: slopes turned from the sun darken.
    const ndl = dot(n, U.uSun);
    const selfSh = mix(float(1), smoothstep(-0.15, 0.35, ndl).mul(0.6).add(0.4), clamp(U.uWaveShade, 0, 1).mul(lit));
    // The boat's shadow covers every slope it falls on.
    const shade = K.shadeAt(wP, c.y);
    // No sun reaches the water in the boat's shadow: no glint there at all.
    const sunLeft = float(1).sub(K.maskAt(wP, c.y));
    // Sky reflection scales the mirror; above 1 the sky wins more of the Fresnel.
    // The shadow also dims the mirrored sky, so it reads on bright water.
    const col = mix(body.mul(shade).mul(selfSh), K.skyRefl(r).mul(mix(float(1), shade, clamp(U.uShadeK.x.mul(0.7), 0, 1))), min(fres.mul(sliceK).mul(U.uSkyRefl), 1)).add(spec.mul(sunLeft)).toVar();
    if (glade) col.addAssign(glade);
    // A slick mirrors more of the sky, so it reads from afar as a paler, glassy streak.
    if (U.uSlick) col.assign(mix(col, K.skyRefl(r), slick.mul(0.35)));
    // Mirrored stars, for a host with uStarSea; it raises it on a calm, dry night.
    // They skip the sky mirror's cap, so they read even where Fresnel is low.
    if (U.uStarSea) col.addAssign(starField(r, U.uTime).mul(U.uStarSea).mul(fres.mul(4).add(0.25)));
    // Lamp reflections on the water: the searchlight and the buoy lamp, each a tight glint.
    // Each glint stays close under its lamp, fading out within about 60 m, so it reads as a column below the light.
    const lampRefl = (P: V4, C: V3) => {
      const toL = normalize(P.xyz.sub(vec3(vP.x, c.y, vP.y)));
      const near = exp(length(vP.sub(P.xz)).div(-60));
      return C.mul(pow(max(dot(rr, toL), 0), 180).mul(P.w).mul(3).mul(near));
    };
    // The buoy glint reflects along the camera's facing, not from its position,
    // so its path hangs straight down below the lamp on screen; it is a third as bright.
    const toB = normalize(U.uLampB.xyz.sub(vec3(vP.x, c.y, vP.y)));
    const buoyRefl = U.uLampBC.mul(pow(max(dot(reflect(U.uCamFwd, n), toB), 0), 180).mul(U.uLampB.w).mul(exp(length(vP.sub(U.uLampB.xz)).div(-60))));
    col.addAssign(lampRefl(U.uLampA, U.uLampAC).add(buoyRefl).add(lampRefl(U.uLampC, U.uLampCC)));
    // The meteor (host-optional): a warm wash on slopes that face it, and its glint.
    // The wash falls off past 220 m; the glint reaches far, a broad path toward it.
    if (U.uFire && U.uFireC) {
    const toF = U.uFire.xyz.sub(vec3(vP.x, c.y, vP.y)), dF = max(length(toF), 1), lF = toF.div(dF);
    const wash = U.uFireC.mul(U.uFire.w).mul(max(dot(n, lF), 0)).div(dF.mul(dF).div(48400).add(1)).mul(0.6);
    const rF = max(dot(reflect(normalize(vec3(vP.x, c.y, vP.y).sub(cameraPosition)), n), lF), 0);
    col.addAssign(wash.add(U.uFireC.mul(U.uFire.w).mul(pow(rF, 60).mul(2.5).add(pow(rF, 8).mul(0.12)))));
    }
    // The searchlight pool: a soft warm ellipse laid on the waves, seen in the dark.
    const sd = vP.sub(U.uSpot.xy), ca = cos(U.uSpotK.y), sa = sin(U.uSpotK.y);
    const sl = vec2(sd.x.mul(ca).sub(sd.y.mul(sa)), sd.x.mul(sa).add(sd.y.mul(ca))).div(max(U.uSpot.zw, vec2(0.1)));
    col.addAssign(vec3(U.uSpotCol).mul(pow(max(float(1).sub(length(sl)), 0), 1.8)).mul(U.uSpotK.x).mul(0.9));
    // Slice mode under a high sun: an S-curve brings back contrast and depth.
    if (slice) If(U.uSlice.greaterThan(0.5), () => {
      // The curve shapes 0 to 1 only; glints above 1 pass through unsquared.
      const c01 = clamp(col, 0, 1);
      col.assign(mix(col, c01.mul(c01).mul(float(3).sub(c01.mul(2))).add(max(col.sub(1), vec3(0))), clamp(U.uSun.y.mul(1.5), 0, 1).mul(0.45)));
    });
    // Whitecaps: fresh caps on the upper wave, old foam in the hollows, impact lace round craters.
    const J = px.x.div(e).mul(pz.z.div(e)).sub(px.z.div(e).mul(pz.x.div(e)));
    const hRel = c.y.div(max(U.uElev.mul(U.uRef).mul(0.6), 0.1));
    const upper = smoothstep(U.uCapH, U.uCapH.add(0.6), hRel), hollow = smoothstep(0.4, -0.6, hRel);
    // The rogue's face is green water: its squeeze and steepness are not breaking caps; its own lip foam comes through rip().
    const onRogue = U.uRogue ? smoothstep(2, 6, R0.x) : float(0);
    const fresh = clamp(float(0.72).sub(J).mul(3), 0, 1).mul(upper).mul(float(1).sub(onRogue));
    const old = a0.w.mul(0.9).add(a1.w.mul(0.5)).add(a2.w.mul(0.15)).mul(mix(0.35, 1, upper).mul(0.6).add(hollow.mul(0.65).mul(U.uHollow)));
    // Crest foam: banks on the high, steep ridges of any bake; they fade as the crest moves on.
    const steep = smoothstep(0.1, 0.32, float(1).sub(n.y));
    const banks = smoothstep(0.3, 0.7, K.vnoise(vP.mul(0.025).add(U.uTime.mul(0.04))));
    const crestFoam = smoothstep(0.55, 1.0, hRel).mul(steep).mul(banks).mul(U.uCrestFoam).mul(float(1).sub(onRogue));
    const mask = clamp(fresh.add(old).add(crestFoam), 0, 1).mul(U.uFoam);
    const wq = vec2(vP.x.mul(0.9394).add(vP.y.mul(0.3429)), vP.x.mul(-0.3429).add(vP.y.mul(0.9394)));
    const streak = K.vnoise(wq.mul(vec2(0.06, 0.4)).add(vec2(U.uTime.mul(0.12), 0))).mul(0.65).add(K.vnoise(wq.mul(vec2(0.18, 1.2)).add(vec2(U.uTime.mul(0.3), 0))).mul(0.35));
    const n1 = K.vnoise(vP.mul(0.5).add(U.uTime.mul(0.08))).mul(2).sub(1), n2 = K.vnoise(vP.mul(1.1).add(5.3).sub(U.uTime.mul(0.11))).mul(2).sub(1);
    // Breakup reads out to the diorama view; only beyond 2.6 km does it settle to an even grey.
    const farB = smoothstep(2600, 900, vDist);
    const cells = mix(0.55, mix(0.55, smoothstep(0.02, 0.2, abs(n1.mul(n2))), clamp(U.uMicro, 0, 1).mul(U.uBreakup)), farB);
    const total = mask.mul(streak.add(0.35)).mul(cells).add(smoothstep(0.6, 0.85, streak).mul(clamp(a0.w.mul(1.5).add(a1.w), 0, 1)).mul(0.35).mul(cells).mul(U.uFoam));
    const lace2 = smoothstep(0.02, 0.18, abs(n1.mul(n2)));
    // Wake breakup: 0 solid foam, 1 full lace of washed streaks with dark water between.
    const wakeLace = smoothstep(0.03, 0.14, abs(K.vnoise(vP.mul(0.9).add(U.uTime.mul(0.05))).mul(2).sub(1).mul(K.vnoise(vP.mul(2.1).sub(U.uTime.mul(0.07))).mul(2).sub(1))));
    const foam = max(smoothstep(0.05, 0.6, total).mul(0.85), smoothstep(0.15, 0.7, R0.z.mul(mix(float(1), wakeLace.mul(1.3), clamp(U.uWakeBreak, 0, 1)))).mul(0.9));
    // Day foam: white, lit by the sun, with a share of sky.
    const dayFoam = vec3(0.86, 0.9, 0.93).mul(max(dot(n, U.uSun), 0).mul(lit).mul(0.75).add(0.35)).add(K.sky(vec3(0, 1, 0)).mul(0.15));
    // Night foam: cool silver; faces toward the moon catch its light.
    const nightFoam = vec3(0.34, 0.4, 0.5).mul(max(dot(n, U.uSun), 0).mul(0.8).add(0.35));
    const foamCol = mix(dayFoam.mul(amb), nightFoam, U.uNight);
    col.assign(mix(col, foamCol, foam));
    col.assign(mix(col, K.skyRefl(normalize(vec3(v.x.negate(), 0.03, v.z.negate()))), float(1).sub(exp(vDist.mul(U.uHaze).div(-22000))).mul(min(0.95, U.uHaze.mul(0.55)))));
    // Fog lives only in the soft box over the diorama, in both modes.
    if (boxFog) col.assign(mix(col, U.uFogCol, boxFogFactor(U)));
    // Haze edge: the surface melts into the backdrop colour toward the rim.
    if (slice) If(U.uSlice.greaterThan(0.5).and(U.uIsland.greaterThan(0.5)).and(U.uIsland.lessThan(1.5)), () => {
      col.assign(mix(U.uFadeCol, col, edgeK));
    });
    // Open sea: the far water fades into the backdrop.
    const farFade = () => { col.assign(mix(col, U.uFadeCol, float(1).sub(exp(max(vDist.sub(2500), 0).mul(U.uDistFade).mul(-0.0005))).mul(0.9))); };
    if (slice) If(U.uSlice.lessThan(0.5), farFade);
    else farFade();
    if (!shallow || !tBed) return vec4(col, 1);
    // Glass blend: alpha keeps the channel the water dims most.
    // The bed colour estimate adds what the other channels keep.
    const keep = tBed.mul(float(1).sub(min(fres.mul(sliceK).mul(U.uSkyRefl), 1))).mul(float(1).sub(foam));
    const kMin = min(min(keep.x, keep.y), keep.z);
    const a = max(float(1).sub(kMin), 0.02);
    return vec4(col.add(shallow.bed(vP).mul(keep.sub(kMin))).div(a), a);
  })();
  return mat;
}

// ---- the cut walls: water from the live surface down to the seabed, seen through
// Thickness of the soil band under the seabed, in metres.
export const SOIL = 12;

// A host world passes its own sea, as createSeaMaterial takes it.
// base(xz) is the rest height and waveK(xz) the wave scale; base switches the host form on.
// bed(xz) is the seabed the view ray meets; bottom is the strip's lower edge.
// The host form pins the sideways push at the walls and drops fish, sonar and lamps.
// A lip wall passes inset, its scale against the slab half.
// keep is the share of pixels it keeps on the edge dither.
export function createWallMaterial(U: SeaUniforms, { fx = seaFx, base = null, waveK = null, bed = null, bottom = null, inset = U.uInset, keep = null }: WallOpts = {}) {
  const host = !!base;
  const K = seaKit(U, fx, host ? { bed, held: true, fish: false, glows: false } : {});
  const { waterline } = fx;
  const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false });
  // With a soft edge the glass stands inset (uInset below 1), inside the fading rim.
  const p0 = positionLocal.xz.mul(inset);
  if (keep) mat.maskNode = interleavedGradientNoise(screenCoordinate.xy).lessThanEqual(keep);
  let surfV: F, low: F;
  if (host) {
    // The top row takes the surface's own vertex height, so no seam shows.
    // The far fade of c1 matches the surface vertex at the same point.
    const d0 = vec3(p0.x, 0, p0.y).sub(cameraPosition).length();
    const R = K.rip(p0), k = waveK ? waveK(p0) : float(1);
    const s = K.c0(p0).add(K.c1(p0).mul(smoothstep(3000, 1800, d0)));
    low = bottom ?? K.bedAt(p0);
    // On land the strip folds flat onto the ground.
    surfV = max(base(p0).add(K.shapeAt(p0, s.mul(K.calmOf(R)).mul(k)).y).add(R.x), low);
  } else {
    surfV = K.shapeAt(p0, K.c0(p0).add(K.c1(p0)).mul(K.calmOf(K.rip(p0)))).y.add(K.rip(p0).x);
    low = K.bedAt(p0);
  }
  const vSurf = varying(surfV);
  mat.positionNode = Fn(() => vec3(p0.x, mix(low, surfV, attribute('aTop', 'float')), p0.y))();
  mat.colorNode = Fn(() => {
    const vW = positionWorld;
    const below = max(vSurf.sub(vW.y), 0);
    const lit = clamp(U.uSun.y.mul(2.5), 0, 1);
    const rd = normalize(vW.sub(cameraPosition));
    const outward = select(abs(vW.x).greaterThan(abs(vW.z)), vec3(sign(vW.x), 0, 0), vec3(0, 0, sign(vW.z)));
    // The surface seen from below: mostly water colour, a little sky through it.
    const under = mix(U.uDeep, mix(U.uShallow, U.uSkyHor, 0.25), 0.45).mul(K.lightAt(float(0))).mul(0.6);
    const col = K.throughWater(vW.sub(outward.mul(0.05)), rd, under, U.uStepsWall, U.uShaftQ, float(1)).toVar();
    col.mulAssign(mix(1, 0.38, smoothstep(0, U.uDepth, vW.y.negate())));
    // Volume fade takes the palette's own water, lit for its depth, so each sea keeps its hue.
    const volCol = mix(U.uShallow, U.uDeep, smoothstep(0, U.uDepth, below)).mul(0.55).add(U.uScatter.mul(0.3)).mul(K.lightAt(below)).mul(mix(1, 0.25, U.uNight));
    col.assign(mix(col, volCol, U.uVolFade));
    // Underwater tint: the palette's water colour laid over the view through the glass.
    col.assign(mix(col, col.mul(U.uShallow.mul(2.4).add(0.1)), clamp(U.uUwTint, 0, 2).mul(0.5)));
    // See-through also sets the top band: an opaque sea carries its surface colour down the glass.
    const opaque = clamp(float(1.2).sub(U.uSeeThru.mul(0.6)), 0, 1);
    const band = mix(1.5, 12, opaque);
    const topCol = mix(U.uDeep, U.uShallow, 0.6).mul(lit.mul(0.65).add(0.35)).mul(mix(1, 0.22, U.uNight));
    col.assign(mix(col, topCol, smoothstep(band, 0, below).mul(opaque).mul(0.85)));
    // The meniscus takes the water's colour and the light; it never reads as a white outline.
    const rim = mix(U.uScatter, U.uShallow, 0.55).mul(K.lightAt(float(0))).mul(0.35).mul(mix(1, 0.25, U.uNight));
    col.assign(mix(col, rim, smoothstep(0.35, 0, below).mul(waterline)));
    return vec4(edgeOut(U, vW.xz, col), 1);
  })();
  return mat;
}

// ---- the slice edge, for every part of the slab (call inside an Fn)
// uIsland: 0 a straight cut, 1 a haze into the backdrop, 2 a dither.
// With a soft edge the walls, floor band and underside stand inset by the edge width, so they stay whole.
export function edgeOut(U: SeaUniforms, xz: V2, col: V3): V3 {
  return col;
}

// ---- the earth under the seabed, as on the diorama slab
export function createSoilMaterial(U: SeaUniforms, { inset = U.uInset, keep = null }: Pick<WallOpts, 'inset' | 'keep'> = {}) {
  const K = seaKit(U);
  const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  const p0 = positionLocal.xz.mul(inset);
  if (keep) mat.maskNode = interleavedGradientNoise(screenCoordinate.xy).lessThanEqual(keep);
  mat.positionNode = Fn(() => vec3(p0.x, mix(U.uDepth.negate().sub(SOIL), K.bedAt(p0), attribute('aTop', 'float')), p0.y))();
  mat.colorNode = Fn(() => {
    const vW = positionWorld;
    const band = K.vnoise(vec2(vW.x.add(vW.z).mul(0.02), vW.y.mul(0.35)));
    const c = mix(vec3(0.34, 0.27, 0.19), vec3(0.22, 0.18, 0.14), band).toVar();
    c.assign(mix(c, vec3(0.55, 0.48, 0.36), smoothstep(-1.5, 0, vW.y.sub(K.bedAt(vW.xz))).mul(0.6)));
    // The floor sits under tens of metres of water: light reaches it filtered and dim,
    // and the water's own haze colour tints it, so it reads as part of the same sea.
    const d = max(vW.y.negate(), 0);
    const reach = K.lightAt(d.mul(0.6));
    const haze = U.uScatter.mul(0.85);
    // Dark earth: little light soaks in, and it fades to near black from the bed down.
    const fall = smoothstep(U.uDepth.negate().sub(SOIL), K.bedAt(vW.xz), vW.y);
    // The top glow takes the water colour and follows Glass glow, as the walls do.
    const topGlow = haze.mul(reach).mul(0.06).mul(U.uGlassGlow.mul(U.uNight.mul(4).add(1)).mul(0.6)).mul(smoothstep(0.6, 1, fall));
    return vec4(edgeOut(U, vW.xz, c.mul(reach).mul(0.45).add(c.mul(0.015)).mul(mix(0.12, 1, fall)).add(topGlow)), 1);
  })();
  return mat;
}

// ---- the slab's underside: a solid panel closing the box, stamped OZLR
export function createSlabBottom(U: SeaUniforms, half: number) {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const x = c.getContext('2d');
  if (!x) throw new Error('no 2D canvas');
  x.fillStyle = '#2b2119';
  x.fillRect(0, 0, 1024, 1024);
  // Grain: faint tool marks across the board.
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(0,0,0,${0.04 + Math.random() * 0.06})`; x.fillRect(0, Math.random() * 1024, 1024, 1 + Math.random() * 2); }
  // The mark, stamped in the middle; it reads true from below.
  x.save();
  x.translate(512, 512);
  x.strokeStyle = 'rgba(214, 190, 150, 0.55)';
  x.lineWidth = 6;
  x.strokeRect(-230, -110, 460, 220);
  x.fillStyle = 'rgba(214, 190, 150, 0.6)';
  x.font = 'bold 150px Georgia, serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('OZLR', 0, 8);
  x.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshBasicNodeMaterial({ map: tex, side: THREE.DoubleSide });
  // Lit dimly by the sky, like the soil walls above it.
  // The underside shrinks with the inset glass, so it always closes the box.
  mat.colorNode = Fn(() => {
    return texture(tex).rgb.mul(U.uSunCol.mul(clamp(U.uSun.y.mul(2.5), 0, 1).mul(0.4).add(0.35)));
  })();
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2 * half, 2 * half).rotateX(Math.PI / 2), mat);
  mesh.onBeforeRender = () => { mesh.position.y = -U.uDepth.value - SOIL; mesh.scale.set(U.uInset.value, 1, U.uInset.value); };
  mesh.position.y = -U.uDepth.value - SOIL;
  mesh.frustumCulled = false;
  return mesh;
}

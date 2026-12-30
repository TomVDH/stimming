// Sky, sun, haze and image light for the time of day (spec 8.3).
import * as THREE from 'three/webgpu';
import { Fn, uniform, vec3, float, mix, smoothstep, max, dot, length, normalWorldGeometry, positionWorld, cameraPosition, positionView, min, exp, fog, rangeFogFactor } from 'three/tsl';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { SunLightShadow } from 'three/addons/lights/SunLightShadow.js';
import { sunDirection } from './sunmath.ts';
import { createShadowHold } from './shadowhold.ts';
import { PALETTE } from './palette.ts';
import { BOTTOM } from './slab.ts';
import { HALF } from '../sim/grid.ts';
import { qualityFor } from '../engine/quality.ts';
import type { V3 } from './tsl.ts';
import type { TierName } from '../engine/quality.ts';

const DEFAULT_HOUR = 17.2;

// Receivers sit between the slab bottom and the volcano top, plus headroom.
const SLAB_TOP = 220;
const EDGES = [-HALF, HALF];
const LEVELS = [BOTTOM, SLAB_TOP];
const SUN_NOON = 3.2;
const HEMI_DAY = 0.6;
const HEMI_NIGHT = 0.12;
const ENV_REFRESH_HOURS = 0.03;
const ENV_REFRESH_MS = 250;

const col = (hex: string) => new THREE.Color(hex);

// Sky colour keys by sun elevation in degrees.
const SKY_KEYS = [
  { elev: -10, top: col(PALETTE.skyNight), horizon: col(PALETTE.horizonNight) },
  { elev: -1, top: col(PALETTE.skyTwilight), horizon: col(PALETTE.horizonTwilight) },
  { elev: 8, top: col(PALETTE.skyTop), horizon: col(PALETTE.horizonGolden) },
  { elev: 30, top: col(PALETTE.skyTop), horizon: col(PALETTE.horizonDay) },
];

// A tint mixes the sky towards its colour and dims the lights.
const TINTS: Record<string, { color: THREE.Color; dim: number }> = {
  none: { color: new THREE.Color(0, 0, 0), dim: 0 },
  nuke: { color: col(PALETTE.tintNuke), dim: 0 },
  moon: { color: col(PALETTE.tintMoon), dim: 0.5 },
  night: { color: col(PALETTE.tintNight), dim: 0.92 },
};

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function skyKeysAt(elev: number, top: THREE.Color, horizon: THREE.Color) {
  const k = SKY_KEYS;
  let i = 1;
  while (i < k.length - 1 && elev > k[i].elev) i++;
  // Elevations outside the keys clamp to the first or last key.
  const t = smooth(k[i - 1].elev, k[i].elev, elev);
  top.lerpColors(k[i - 1].top, k[i].top, t);
  horizon.lerpColors(k[i - 1].horizon, k[i].horizon, t);
}

// Cascades cover only the view depths of the slab, not empty air.
class SlabSunShadow extends SunLightShadow {
  range: [number, number] = [10, 9000];
  fit = new THREE.PerspectiveCamera();

  updateMatrices(light: SunLight, viewCamera: THREE.Camera) {
    if (!(viewCamera instanceof THREE.PerspectiveCamera)) return super.updateMatrices(light, viewCamera);
    const fit = this.fit;
    fit.copy(viewCamera, false);
    // Camera.copy does not copy the depth mode that the corners need.
    Object.assign(fit, { _reversedDepth: viewCamera.reversedDepth });
    [fit.near, fit.far] = this.range;
    fit.updateProjectionMatrix();
    super.updateMatrices(light, fit);
  }
}

// Returns the nearest and farthest view depth of the slab box.
function slabDepthRange(camera: THREE.PerspectiveCamera): [number, number] {
  const e = camera.matrixWorld.elements;
  const px = e[12], py = e[13], pz = e[14];
  // Camera forward is -Z in its local frame.
  const fx = -e[8], fy = -e[9], fz = -e[10];
  let lo = Infinity, hi = -Infinity;
  for (const x of EDGES) {
    for (const y of LEVELS) {
      for (const z of EDGES) {
        const d = (x - px) * fx + (y - py) * fy + (z - pz) * fz;
        lo = Math.min(lo, d);
        hi = Math.max(hi, d);
      }
    }
  }
  const near = Math.min(Math.max(lo, camera.near), camera.far - 1);
  return [near, Math.min(Math.max(hi, near + 1), camera.far)];
}

// Sun direction for any view; the sky sets it each hour change.
export const uSunDir = uniform(new THREE.Vector3(0, 1, 0));
// Light on flat ground, sun plus sky fill, as a colour; noon is about 1.
// Unlit estimates, such as the seabed under glass water, scale by it.
export const uDaylight = uniform(new THREE.Color(1, 1, 1));
const DAYLIGHT_NORM = 3.2;

const _fill = new THREE.Color();

export function createSky(scene: THREE.Scene, renderer: THREE.WebGPURenderer, pipeline: { readonly tier: TierName }) {
  const u = {
    top: uniform(new THREE.Color()),
    horizon: uniform(new THREE.Color()),
    glow: uniform(new THREE.Color()),
    sunDir: uSunDir,
    tintColor: uniform(new THREE.Color()),
    tint: uniform(0),
  };
  const uNight = uniform(0);

  const skyColor = Fn(([dir]: [V3]) => {
    const y = dir.y;
    const c = mix(u.horizon, u.top, smoothstep(0, 0.5, y)).toVar();
    // Under the horizon the backdrop fades to a deeper haze.
    c.assign(mix(c, u.horizon.mul(0.55), smoothstep(0, 0.9, y.negate())));
    const s = max(dot(dir, u.sunDir), 0);
    c.addAssign(u.glow.mul(s.pow(6).mul(0.4).add(s.pow(80).mul(1.2))));
    return mix(c, u.tintColor, u.tint);
  });

  scene.background = null;
  scene.backgroundNode = skyColor(normalWorldGeometry);

  // Haze takes the horizon colour in the direction of each fragment.
  const toFrag = positionWorld.sub(cameraPosition);
  const flat = vec3(toFrag.x, 0, toFrag.z);
  const hazeCol = skyColor(flat.div(max(length(flat), 1e-3)));
  // A long lens stands far back; the shift and scale keep haze at the apparent distance.
  const uHazeShift = uniform(0), uHazeScale = uniform(1);
  const rangeHaze = rangeFogFactor(uHazeShift.add(1400), uHazeShift.add(6000)).mul(0.18);
  // A haze layer 3 m deep covers low ground and the sea.
  // The depth below the layer stops at 9 m.
  // The deep sea section and slab sides then stay clear.
  const below = min(float(3).sub(positionWorld.y).max(0), 9);
  const m = below.mul(positionView.z.negate());
  const d = uHazeScale.mul(2e-5);
  const heightHaze = float(1).sub(exp(d.mul(d).mul(m).mul(m).negate()));
  scene.fogNode = fog(hazeCol, max(rangeHaze, heightHaze));

  const sun = new SunLight(PALETTE.sunGolden, SUN_NOON);
  const shadow = new SlabSunShadow();
  sun.shadow = shadow;
  sun.castShadow = true;
  // The hold decides each frame whether the shadow map draws.
  sun.shadow.autoUpdate = false;
  const hold = createShadowHold();
  // Grazing golden-hour light needs 1.5 m to stop terrain stripes.
  sun.shadow.normalBias = 1.5;
  // The slab fit sets the far depth, so this cap stays out of the way.
  sun.shadow.camera.far = 1e5;
  const hemi = new THREE.HemisphereLight(PALETTE.skyTop, PALETTE.plough, HEMI_DAY);
  scene.add(sun, hemi);

  const envScene = new THREE.Scene();
  envScene.backgroundNode = skyColor(normalWorldGeometry);
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envTarget: THREE.CubeRenderTarget | null = null;
  scene.environmentIntensity = 0.35;

  const sunGolden = col(PALETTE.sunGolden), sunNoon = col(PALETTE.sunNoon), hemiSky = col(PALETTE.skyTop);
  const sunCol = new THREE.Color();
  let hour = DEFAULT_HOUR;
  const knob = { sun: 1, fill: 1 };
  let elevDeg = 0;
  let tintName = 'none';
  let tintAmount = 0;
  let envHour: number | null = null;
  let envAt = -Infinity;
  let envDirty = true;
  let shadowTier: TierName | null = null;

  function apply() {
    const d = sunDirection(hour);
    elevDeg = d.elevDeg;
    const e = elevDeg;
    u.sunDir.value.set(d.x, d.y, d.z);
    skyKeysAt(e, u.top.value, u.horizon.value);

    // The light is golden near the horizon and white high up.
    sunCol.lerpColors(sunGolden, sunNoon, smooth(7.6, 35, e));
    // The glow is strongest near the horizon and gone at night.
    const glow = (0.15 + 0.6 * (1 - smooth(5, 30, e))) * smooth(-6, 0, e);
    u.glow.value.copy(sunCol).multiplyScalar(glow);

    const tint = TINTS[tintName];
    u.tintColor.value.copy(tint.color);
    u.tint.value = tintAmount;
    const dim = 1 - tint.dim * tintAmount;
    sun.color.copy(sunCol).lerp(tint.color, 0.5 * tintAmount);
    hemi.color.copy(hemiSky).lerp(tint.color, 0.5 * tintAmount);

    // The sun fades to zero at the horizon, so it never lights from below.
    // A low sun burns warmer and stronger, the golden-hour look.
    sun.intensity = knob.sun * SUN_NOON * Math.sqrt(smooth(0, 10, e)) * (1 + 0.35 * (1 - smooth(5, 25, e))) * dim;
    // Less fill at golden hour keeps shadows deep.
    hemi.intensity = knob.fill * (HEMI_NIGHT + (HEMI_DAY - HEMI_NIGHT) * smooth(-8, 10, e)) * (0.75 + 0.25 * smooth(5, 25, e)) * dim;
    sun.position.set(d.x, d.y, d.z);
    uNight.value = smooth(0, -4, e);
    uDaylight.value.copy(sun.color).multiplyScalar(sun.intensity * Math.max(d.y, 0)).add(_fill.copy(hemi.color).multiplyScalar(hemi.intensity)).multiplyScalar(1 / DAYLIGHT_NORM);
  }

  function refreshEnv() {
    envTarget = pmrem.fromScene(envScene, 0, 0.1, 100, { size: 128, renderTarget: envTarget });
    scene.environment = envTarget.texture;
    envHour = hour;
    envAt = performance.now();
    envDirty = false;
  }

  function hourGap(a: number, b: number | null) {
    if (b === null) return Infinity;
    const g = Math.abs(a - b) % 24;
    return Math.min(g, 24 - g);
  }

  apply();
  refreshEnv();

  return {
    sun,
    hemi,
    uNight,
    // The backdrop's zenith and horizon colours, for water that mirrors the sky.
    colors: { top: u.top, horizon: u.horizon },
    // Extra camera distance a long lens adds; haze ignores it.
    setLensShift(extra: number, apparent: number) { uHazeShift.value = extra; uHazeScale.value = apparent / (apparent + extra); },
    // Sun and sky-fill multipliers for the lab.
    knob(name: 'sun' | 'fill', v: number) { knob[name] = v; apply(); },
    get sunScale() { return knob.sun; },
    get fillScale() { return knob.fill; },
    get hour() { return hour; },
    // The image-light texture; refreshes reuse one target, so it stays the same object.
    get envMap() { return envTarget?.texture ?? null; },
    get elevDeg() { return elevDeg; },
    setHour(h: number) {
      hour = h - 24 * Math.floor(h / 24);
      apply();
    },
    tint(name: string, amount = 1) {
      if (!(name in TINTS)) throw new Error(`unknown sky tint "${name}"`);
      tintName = name;
      tintAmount = name === 'none' ? 0 : Math.min(1, Math.max(0, amount));
      apply();
      envDirty = true;
    },
    refreshEnv,
    // Draws the shadow map on the next frame.
    dirtyShadow: () => hold.dirty(),
    // Busy: havoc or fast time; the shadow map then draws every frame.
    update(camera: THREE.PerspectiveCamera, busy = false) {
      const tier = pipeline.tier;
      if (tier !== shadowTier) {
        const q = qualityFor('toy', tier);
        sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
        sun.shadow.radius = q.shadowSoft;
        shadowTier = tier;
        // A new map size starts empty.
        hold.dirty();
      }
      shadow.range = slabDepthRange(camera);
      camera.updateMatrixWorld();
      const p = sun.position;
      sun.shadow.needsUpdate = hold.due({ view: camera.matrixWorld.elements, proj: camera.projectionMatrix.elements, sun: [p.x, p.y, p.z], busy });
      const due = envDirty || hourGap(hour, envHour) >= ENV_REFRESH_HOURS;
      // A refresh renders six cube faces and a blur, so it is limited.
      if (due && performance.now() - envAt >= ENV_REFRESH_MS) refreshEnv();
    },
  };
}

export type Sky = ReturnType<typeof createSky>;

// The scene: the two rigs, the sea, the sky, the key light and the clock.
import { Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene, Vector3 } from 'three';
import { dayClock, HOURS, photocell } from '../../../shared/daytime.js';
import { qs, renderer, saved } from '../setup.ts';
import { buildRig, lampLevel, LEG } from './rig.ts';
import { FOG, sea, seaLegs, seaU, seaWeather, windSpeed } from '../sea/sea.ts';
import { makeEnv } from './env.ts';
import { wearU } from './wear.ts';
import { impactMesh, impactU } from '../sea/impact.ts';
import { crestMesh, crestU } from '../sea/crestspray.ts';
import { sky, skyU } from './sky.ts';
import { flames } from './flame.ts';
import { grain } from '../post/grain.ts';
import { flareU, lensFlare, pilotFlare, pilotU } from '../post/flare.ts';
import { flareEdge } from '../../../shared/flare.js';
import { reduced } from '../../../shared/stim.js';
import { TUNE } from '../tune.ts';
import { boltMesh, boltU, strike } from './lightning.ts';
import { BLAST_END, blast, blastLight, blastMesh, blastU, fireHeight, poolFire, sink, wreckFire } from './blast.ts';

export const scene = new Scene();
export const camera = new PerspectiveCamera(38, 1, 1, 30000);

export const rig = buildRig();
scene.add(rig.group);
// The near rig's legs break the foam; the rig stands square to the world.
seaLegs([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => [rig.group.position.x + sx * LEG.x, rig.group.position.z + sz * LEG.z]), LEG.r);
// The far rig is always distant: 4.5 km at least (Tom, 2026-11-30).
export const farRig = buildRig({ far: true });
// Three distances in km, on one bearing; the Settings sheet picks one.
export const FAR_KM = { near: 4.5, mid: 7, far: 10 };
export type FarKey = keyof typeof FAR_KM;
const isFar = (v: string | null): v is FarKey => v != null && v in FAR_KM;
const keptFar = saved('far');
export const far0: FarKey = isFar(keptFar) ? keptFar : 'mid';
export function setFar(v: FarKey) {
  const m = FAR_KM[v] * 1000;
  farRig.group.position.set(-0.6471 * m, 0, -0.7626 * m);
}
setFar(far0);
farRig.group.rotation.y = 0.7;
scene.add(farRig.group);

scene.add(sea, sky, blastMesh, boltMesh, impactMesh, crestMesh, lensFlare, pilotFlare, grain);

// How bright the sun or the moon stands in the sea's mirror.
const KEY_GAIN = 6;
// How bright a flare stands on the cloud base right above it.
const FLAME_GLOW = 0.22;
// The blast's light on the cloud base, per unit of blast light.
// A lit cloud base takes about a tenth of the fire's own brightness.
const BLAST_CLOUD = 0.006;
// The wreck fire's light, in units of blast light.
const WRECK_LIGHT = 10;
// The blast's glow in the haze, per unit of blast light.
const HAZE_GLOW = 0.026;
// The lens flare's colour gain at the fire's steady light.
const FLARE_GAIN = 0.35;
// The pilot flare's colour gain; the dark brings it up.
const PILOT_GAIN = 0.12;
const aim = new Vector3();
const smooth = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const key = new DirectionalLight(0xffffff, 1);
const fill = new HemisphereLight(0xffffff, 0x0a0d10, 1);
scene.add(key, key.target, fill);
const back = new Color();
const GREY = new Vector3();
const WARM = new Color(1, 0.5, 0.18);
const COLD = new Color(0.74, 0.82, 1);
const GREY_C = new Color();
scene.background = back;
// The fog carries the horizon colour, so the far rig sits in the air.
// The fog ends past the farthest rig, so that rig never vanishes.
const fog = new Fog(0x000000, 300, 15000);
scene.fog = fog;
// The sky as the rig's environment: baked again when the light changes.
const env = makeEnv(renderer);
const LOOK = { zen: new Color(), mid: new Color(), band: new Color(), cloud: new Color(), sea: new Color(), sun: new Vector3(), sunCol: new Color(), cover: 0 };
let envSig = -1, envAt = -1e9;

/* ---------- hour ---------- */
// 'now' follows the device clock; every other value is a preset in HOURS.
export type HourKey = 'now' | keyof typeof HOURS;
const isHour = (v: string | null): v is HourKey => v === 'now' || (v != null && v in HOURS);
const asked = qs.get('hour'), kept = saved('hour');
export const hour0: HourKey = isHour(asked) ? asked : isHour(kept) ? kept : 'now';
export const clock = dayClock({ hour: hour0 === 'now' ? HOURS.day : HOURS[hour0], tau: 0.6 });
export function setHour(v: HourKey, snap = false) {
  clock.follow(v === 'now');
  if (v !== 'now') clock.to(v);
  if (snap) { clock.step(0); clock.snap(); }
}
setHour(hour0, true);

// Sets the sky colour and the lights from the clock's hour.
export function applyDay() {
  const d = clock.at(), s = d.sky;
  back.setRGB(s.mid[0], s.mid[1], s.mid[2]);
  // The horizon: the palette's band, greyed by the cloud cover. Fog, sky and sea share it.
  const cover = skyU.uSCover.value, grey = (0.2126 * s.band[0] + 0.7152 * s.band[1] + 0.0722 * s.band[2]) * 0.6;
  const hor = skyU.uSHor.value.fromArray(s.band).lerp(GREY.setScalar(grey), cover * 0.7);
  // Fog greys the horizon further.
  if (FOG.k > 0) hor.lerp(GREY.setScalar(0.2126 * hor.x + 0.7152 * hor.y + 0.0722 * hor.z), 0.6 * FOG.k);
  fog.color.setRGB(hor.x, hor.y, hor.z);
  // The Dev haze row pulls the fog's end in or out.
  const clear = seaU.uFogFar.value = 15000 / Math.max(0.2, TUNE.haze);
  // The weather's fog pulls it in to the visibility.
  fog.near = FOG.vis < clear ? 0.02 * FOG.vis : 300;
  fog.far = Math.min(clear, FOG.vis);
  skyU.uSFogD.value = FOG.d;
  skyU.uSFogH.value = FOG.h;
  skyU.uSLight.value = TUNE.cloudLight;
  // Cloud takes most of the direct light.
  const veil = 1 - 0.65 * cover;
  // The sun is the key by day; the moon takes over at night.
  const from = d.sunUp >= d.moonUp ? d.sun : d.moon;
  key.position.set(from[0], Math.max(0.05, from[1]), from[2]).multiplyScalar(1000);
  key.color.setRGB(d.light[0], d.light[1], d.light[2]);
  key.intensity = 3 * d.level * veil * FOG.sunK;
  fill.color.setRGB(d.ambient[0], d.ambient[1], d.ambient[2]);
  // The sky's environment map gives most of the ambient light now.
  fill.intensity = 0.5;
  // The sea mirrors the same palette and the same key light.
  seaU.uZen.value.fromArray(s.zen);
  seaU.uMid.value.fromArray(s.mid);
  seaU.uBand.value.copy(hor);
  seaU.uKeyDir.value.set(from[0], from[1], from[2]).normalize();
  seaU.uKey.value.fromArray(d.light).multiplyScalar(KEY_GAIN * d.level * veil * FOG.sunK);
  // Foam is matt white: it takes the sky's light and the key light.
  seaU.uFoamCol.value.fromArray(d.ambient).multiplyScalar(0.9).addScaledVector(seaU.uKey.value, 1.6 / KEY_GAIN);
  // The water body: near black, with a cold green cast.
  seaU.uDeep.value.set(0.005, 0.012, 0.014).multiplyScalar(0.25 + d.level).addScaledVector(seaU.uZen.value, 0.015);
  // The sky dome: the same palette, and clouds lit from the key's side.
  skyU.uSSun.value.copy(seaU.uKeyDir.value);
  skyU.uSZen.value.fromArray(s.zen);
  skyU.uSMid.value.fromArray(s.mid);
  skyU.uSBand.value.fromArray(s.band);
  skyU.uSAnti.value.fromArray(s.anti);
  skyU.uSLit.value.fromArray(s.cloudLit);
  skyU.uSShade.value.fromArray(s.cloudShade);
  skyU.uSStars.value = s.stars;
  // The environment follows the sky; it bakes at most four times a second.
  const sig = s.zen[0] + 2 * s.mid[1] + 3 * hor.z + 4 * s.cloudLit[0] + 5 * cover + 6 * seaU.uKey.value.y / KEY_GAIN;
  const now = performance.now();
  if (Math.abs(sig - envSig) > 0.002 && now - envAt > 250) {
    LOOK.zen.fromArray(s.zen); LOOK.mid.fromArray(s.mid); LOOK.band.setRGB(hor.x, hor.y, hor.z);
    LOOK.cloud.fromArray(s.cloudShade).lerp(GREY_C.fromArray(s.cloudLit), 0.5);
    LOOK.sea.setRGB(seaU.uDeep.value.x, seaU.uDeep.value.y, seaU.uDeep.value.z);
    LOOK.sun.copy(seaU.uKeyDir.value);
    LOOK.sunCol.setRGB(seaU.uKey.value.x, seaU.uKey.value.y, seaU.uKey.value.z).multiplyScalar(1 / KEY_GAIN);
    LOOK.cover = cover;
    scene.environment = env.update(LOOK);
    envSig = sig; envAt = now;
  }
  // Steel goes wet and glossy in heavy weather.
  wearU.uWet.value = smooth(0.4, 0.85, seaWeather());
  // Each flare lights the cloud base and the air round it.
  flames.forEach((f, i) => {
    if (i > 1) return;
    skyU.uSFlamePos.value[i].copy(f.pos);
    skyU.uSFlameCol.value[i].set(f.color.r, f.color.g, f.color.b).multiplyScalar(FLAME_GLOW * f.level);
  });
  // Both sprays take the key, the sky light, the haze and the pilot flame.
  for (const U of [impactU, crestU]) {
    U.uSun.value.copy(seaU.uKeyDir.value);
    U.uSunCol.value.setRGB(seaU.uKey.value.x, seaU.uKey.value.y, seaU.uKey.value.z).multiplyScalar(1 / KEY_GAIN);
    U.uSky.value.setRGB(seaU.uFoamCol.value.x, seaU.uFoamCol.value.y, seaU.uFoamCol.value.z);
    U.uFog.value.setRGB(hor.x, hor.y, hor.z);
    U.uFogL.value = 0.62 * fog.far;
    if (flames[0]) {
      U.uLampPos.value.copy(flames[0].pos);
      U.uLampCol.value.copy(flames[0].color).multiplyScalar(1.5 * flames[0].level * (1 - 0.8 * Math.min(1, d.level)));
    }
  }
  // The near rig's pilot flame puts a small flare on the lens.
  const p = flames[0];
  pilotFlare.visible = false;
  if (p) {
    aim.copy(p.pos).project(camera);
    const u = aim.x * 0.5 + 0.5, v = aim.y * 0.5 + 0.5;
    pilotU.uFSrc.value.set(u, v);
    pilotU.uFAsp.value = camera.aspect;
    pilotU.uFEdge.value = flareEdge(u, v);
    pilotU.uFCol.value.set(p.color.r, p.color.g, p.color.b).multiplyScalar(PILOT_GAIN * p.level * (1 - 0.6 * Math.min(1, d.level)));
    pilotU.uFSize.value = 0.25;
    pilotU.uFK.value.set(1.5, 0.25, 0.6);
    pilotFlare.visible = aim.z < 1;
  }
  // The blast: the far rig lists and sinks, and the fireball takes its light slot.
  const bt = blast.t, gone = sink(bt), far = farRig.group;
  far.position.y = -130 * gone;
  far.rotation.z = 0.35 * gone;
  far.rotation.x = 0.12 * gone;
  blastMesh.visible = bt >= 0 && bt < BLAST_END;
  skyU.uSHazeCol.value.set(0, 0, 0);
  lensFlare.visible = false;
  // The far rig's own flare dies in the flash.
  farRig.parts.flareTip.visible = bt < 0.3;
  if (bt >= 0) {
    blastU.uBT.value = bt;
    blastU.uBAt.value.set(far.position.x, 0, far.position.z);
    blastU.uBHaze.value.copy(hor);
    blastU.uBFog.value = Math.min(1, far.position.length() / fog.far);
    blastU.uBCover.value = cover;
    blastU.uBKey.value.copy(seaU.uKey.value).multiplyScalar(1 / KEY_GAIN);
    blastU.uBKeyDir.value.copy(seaU.uKeyDir.value);
    // The smoke follows the weather's wind, along the waves.
    const wind = windSpeed();
    blastU.uBWind.value.set(0.939 * wind, 0.343 * wind);
    // The light sits at the fire ball's own height: low at the rig, then it climbs with the fire.
    // Later only the burning water is left, so the light comes down to the sea.
    const fireY = Math.min(700, fireHeight(bt));
    skyU.uSFlamePos.value[1].set(far.position.x, bt < 60 ? fireY : Math.max(20, fireY * (1 - (bt - 60) / 40)), far.position.z);
    skyU.uSFlameCol.value[1].set(1, 0.35, 0.08).multiplyScalar(FLAME_GLOW * BLAST_CLOUD * (blastLight(bt) + WRECK_LIGHT * wreckFire(bt)));
    // The blast lights the haze round it, and its flare washes the lens.
    const light = blastLight(bt) + WRECK_LIGHT * wreckFire(bt);
    skyU.uSHazeCol.value.set(1, 0.4, 0.12).multiplyScalar(HAZE_GLOW * light);
    aim.copy(skyU.uSFlamePos.value[1]).project(camera);
    const u = aim.x * 0.5 + 0.5, v = aim.y * 0.5 + 0.5;
    // The flare is the flash only; the fire under the smoke flares no more.
    // Reduced motion has no flash, so no flare.
    const k = reduced() ? 0 : Math.min(4, light / 16) * (1 - smooth(1, 5, bt));
    flareU.uFSrc.value.set(u, v);
    flareU.uFAsp.value = camera.aspect;
    flareU.uFEdge.value = flareEdge(u, v);
    flareU.uFCol.value.set(1, 0.55, 0.22).multiplyScalar(FLARE_GAIN * k);
    flareU.uFSize.value = 0.5 + 0.25 * k;
    flareU.uFK.value.set(4, 1.6, 2.5);
    lensFlare.visible = aim.z < 1 && k > 0.01;
    // The fire warms the fill light on both rigs.
    fill.color.lerp(WARM, Math.min(0.6, blastLight(bt) * 0.05));
    fill.intensity = 1.2 + Math.min(1.5, blastLight(bt) * 0.08);
  }
  // Lightning: the flash lights the cloud, and a little of it reaches the rigs.
  skyU.uSBoltPos.value.copy(strike.at);
  skyU.uSBoltCol.value.set(0.74, 0.82, 1).multiplyScalar(2.2 * strike.level);
  boltMesh.visible = strike.bolt && strike.level > 0;
  boltU.uLLevel.value = strike.level;
  if (strike.level > 0) {
    fill.color.lerp(COLD, Math.min(0.5, strike.level * 0.5));
    fill.intensity += strike.level * 0.7;
  }
  // The rig lamps stay off by day and come on through dusk.
  lampLevel(photocell(d.lamps, 0.35, 0.3));
}

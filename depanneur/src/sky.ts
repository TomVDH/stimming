// The sky and the air, from the shared weather: cloud, haze, fog and the city's light.
// shared/sky-tsl.ts draws each part; this file gives it the street's colours.
import { Color, HemisphereLight, Vector3, type Node, type Scene } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { makeSkyTSL } from '../../shared/sky-tsl.js';
import { skyAt } from '../../shared/sky.js';
import { fxPreset } from '../../shared/fx-presets.js';
import { ok } from './color.ts';
import { LEVEL } from './light.ts';
import { SHEET, STREETS, skylineTexture, streetTexture } from './scene/skyline.ts';

type N = any;
const { Fn, atan, asin, cameraPosition, fog, mix, positionWorld, positionWorldDirection, smoothstep, step, texture, uniform, vec2, vec3, vec4 } = TSL as unknown as Record<string, N>;

/** The shared sky's free values for this toy: the hour of its palette, and its stars. */
export const SKYV: Record<string, number> = { skHour: 23, stars: 1, ...fxPreset('depanneur', 'sky') };

/** The skyline: how far off the air treats it, in metres; its lamps; its turn in degrees; its height; the street glow before it, and how fast that drifts. */
export const CITY: Record<string, number> = { reach: 8, lamps: 1.6, turn: 0, high: 1, glow: 1, drift: 1 };

/** What the weather gives the sky: shares from 0 to 1, density per metre, heights in metres. */
export interface Air { skCover: number; hazeD: number; hazeH: number; fogD: number; fogH: number }
export interface Sky {
  /** The light of the air between the lamps, as a node. */
  readonly murk: N;
  /** How much of the light from a point the air hides, 0 to 1, as a node. */
  haze(p: N): N;
  set(dt: number, air: Air): void;
}

export function createSky(scene: Scene): Sky {
  const S: N = makeSkyTSL(TSL);
  const U: Record<string, N> = Object.fromEntries(['skCover', 'hazeD', 'hazeH', 'fogD', 'fogH', 'stars', 't'].map(k => [k, uniform(0)]));
  const C: Record<string, N> = Object.fromEntries(['zen', 'mid', 'band', 'anti', 'sun'].map(k => [k, uniform(new Vector3())]));
  const city = skylineTexture(), streets = streetTexture(), drift = uniform(0), T: Record<string, N> = Object.fromEntries(Object.keys(CITY).map(k => [k, uniform(CITY[k])]));
  // The city lights the cloud and the falling snow from below: warm and dim.
  const murk = ok(0.25, 0.02, 25), lit = uniform(ok(0.3, 0.03, 32)), shade = uniform(ok(0.2, 0.02, 20)), glow = uniform(murk).mul(LEVEL.sky);
  const haze = (p: N) => S.hazeMist(cameraPosition, p, U.hazeD, U.hazeH, U.fogD, U.fogH);
  const light = new HemisphereLight(ok(0.64, 0.03, 30), ok(0.58, 0.03, 265), 0.85);
  scene.add(light);
  scene.background = null;
  scene.fogNode = fog(glow, haze(positionWorld)) as Node;
  scene.backgroundNode = Fn(() => {
    const dir = positionWorldDirection;
    const deck = S.clouds(dir, C.sun, U.t, U.skCover, lit, shade).toVar();
    const c = mix(S.sky(dir, C.sun, C.zen, C.mid, C.band, C.anti, U.stars, U.t), deck.rgb, deck.a);
    // The air goes on past the last house.
    const far = mix(c.mul(LEVEL.sky), glow, haze(cameraPosition.add(dir.mul(2000)))).toVar();
    // Flat paper in the city's own glow. Its foot stands in the mist.
    const across = atan(dir.x, dir.z.negate()).mul(180 / Math.PI).sub(T.turn), up = asin(dir.y).mul(180 / Math.PI).div(T.high);
    const at = vec2(across.sub(SHEET.left).div(SHEET.right - SHEET.left), up.sub(SHEET.foot).div(SHEET.top - SHEET.foot));
    const sides = smoothstep(0, .05, at.x).mul(smoothstep(.95, 1, at.x).oneMinus()), air = haze(cameraPosition.add(dir.mul(T.reach))).oneMinus().toVar();
    const cut = texture(city, vec2(at.x, at.y.clamp(.01, .99))).level(0).toVar(), lamps = vec3(1, .74, .42).mul(cut.g).mul(T.lamps).mul(.55);
    const paper = far.mul(cut.b.div(.8).min(1).oneMinus()).add(glow.mul(cut.r)).add(lamps).toVar();
    // The near roofs stand in front of the street light. They run on down, under the horizon.
    const near = smoothstep(.82, .98, cut.b).toVar();
    const back = mix(far, paper, air.mul(sides).mul(step(at.y, 1)).mul(smoothstep(0, 2.2, up)).mul(near.oneMinus()));
    // Light comes up from the streets behind those roofs. Slow banks of mist thin it and thicken it.
    const over = vec2(across.mul(.12).add(drift), up.mul(.3).sub(drift.mul(.3))), bank = smoothstep(.25, .75, S.fbm(over, 3)).toVar();
    const spot = vec2(across.add(bank.mul(1.6)).sub(STREETS.left).div(STREETS.right - STREETS.left), up.sub(STREETS.foot).div(STREETS.top - STREETS.foot));
    const hang = texture(streets, vec2(spot.x, spot.y.clamp(.01, .99))).level(0).r.mul(bank.mul(.8).add(.2)).mul(near.oneMinus());
    const behind = back.add(vec3(1, .48, .19).mul(hang).mul(T.glow).mul(.24));
    return vec4(mix(behind, paper, near.mul(air)), 1);
  })() as Node;
  let hour = NaN, stars = 0;
  return {
    murk: glow,
    haze,
    set(dt, air) {
      U.t.value += dt;
      drift.value += dt * .006 * CITY.drift;
      for (const k in CITY) T[k].value = CITY[k];
      for (const k of ['skCover', 'hazeD', 'hazeH', 'fogD', 'fogH'] as const) U[k].value = air[k];
      // The cloud sends the city's light back down.
      light.intensity = LEVEL.sky.value * 0.85 * (0.45 + 0.55 * air.skCover);
      if (hour !== SKYV.skHour) {
        hour = SKYV.skHour;
        const p = skyAt(hour) as unknown as Record<string, [number, number, number]>;
        for (const k in C) C[k].value.set(...p[k]);
        stars = Number(p.stars);
      }
      U.stars.value = SKYV.stars * stars;
    },
  };
}

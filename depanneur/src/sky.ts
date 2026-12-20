// The sky and the air, from the shared weather: cloud, haze, fog and the city's light.
// shared/sky-tsl.ts draws each part; this file gives it the street's colours.
import { Color, HemisphereLight, Vector3, type Node, type Scene } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { makeSkyTSL } from '../../shared/sky-tsl.js';
import { skyAt } from '../../shared/sky.js';
import { fxPreset } from '../../shared/fx-presets.js';
import { ok } from './color.ts';
import { LEVEL } from './light.ts';

type N = any;
const { Fn, cameraPosition, fog, mix, positionWorld, positionWorldDirection, uniform, vec4 } = TSL as unknown as Record<string, N>;

/** The shared sky's free values for this toy: the hour of its palette, and its stars. */
export const SKYV: Record<string, number> = { skHour: 23, stars: 1, ...fxPreset('depanneur', 'sky') };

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
    return vec4(mix(c.mul(LEVEL.sky), glow, haze(cameraPosition.add(dir.mul(2000)))), 1);
  })() as Node;
  let hour = NaN, stars = 0;
  return {
    murk: glow,
    haze,
    set(dt, air) {
      U.t.value += dt;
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

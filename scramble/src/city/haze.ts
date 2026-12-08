// Haze: a low layer of murky air over the streets.
// Rooftops stand clear of it; the street floor sits deepest in it.
// three's fog chunks are swapped for a height fog, so every lit material takes it.
// fogNear holds the layer's top in metres.
// fogFar holds the run of haze, along the view ray, that dims a colour to 1/e.
import { Fog, ShaderChunk } from 'three';
import type { Camera, Scene } from 'three';

ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG
varying float vFogY;
#endif`;
// World height from the view position; viewMatrix is a built-in uniform.
ShaderChunk.fog_vertex = `#ifdef USE_FOG
vFogY = (inverse(viewMatrix) * mvPosition).y;
#endif`;
ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor;
uniform float fogNear;
uniform float fogFar;
varying float vFogY;
#endif`;
ShaderChunk.fog_fragment = `#ifdef USE_FOG
float fogFactor = 1.0 - exp(-max(0.0, fogNear - vFogY) / fogFar);
gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
#endif`;

// The layer's top, and the run along a straight-down ray, in metres, by day and at night.
const TOP = 30, RUN_DAY = 140, RUN_NIGHT = 80;
// The night murk takes the street lamps' colour, linear.
const NIGHT = [0.07, 0.05, 0.035];
const GREY = 0.5;

export class Haze {
  readonly fog = new Fog(0x000000, TOP, RUN_DAY);
  private run = RUN_DAY;

  // slant: the sine of the eye's height angle for a camera, 1 for straight down.
  constructor(scene: Scene, slant: (c: Camera) => number) {
    scene.fog = this.fog;
    // A slanted ray runs longer through the layer, so the run shortens by the slant.
    scene.onBeforeRender = (_r, _s, c) => { this.fog.far = this.run * slant(c); };
  }

  // sky: the horizon colour, linear; lamps: 0 by day, 1 at night.
  set(sky: number[], lamps: number) {
    // Day haze is the horizon greyed by half: city air is never sky blue.
    const g = (sky[0] + sky[1] + sky[2]) / 3, day = sky.map(v => v + (g - v) * GREY), k = lamps;
    this.fog.color.setRGB(day[0] + (NIGHT[0] - day[0]) * k, day[1] + (NIGHT[1] - day[1]) * k, day[2] + (NIGHT[2] - day[2]) * k);
    this.run = RUN_DAY + (RUN_NIGHT - RUN_DAY) * k;
  }
}

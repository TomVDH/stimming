// Gas giant dive, passes 4 and 5: the composite and the final grade.
// Composite: the sky behind the half-size clouds. Final: bloom, exposure, shake, grade, the film curve.
import { COMMON } from './world.js';
import { SKY } from './sky.js';
import { GLOBE } from './orbit.js';
import { PROBE } from './probe.js';
import { GRADE } from '../../shared/grade.js';
import { OUTPUT } from '../../shared/output.js';
import { BOKEH } from '../../shared/bokeh.js';

export const HIST_FS = /* glsl */`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uCur, uPrev;
uniform float uK;
uniform vec2 uJit;
uniform vec4 uTrack;
uniform vec3 uFwd, uRight, uUp, uOldFwd, uOldRight, uOldUp;
void main() {
  // Find this ray in the last view. The axes include the field of view.
  vec2 xy = vUv * 2.0 - 1.0;
  vec3 ray = uFwd + xy.x * uRight + xy.y * uUp;
  vec4 cur = texture(uCur, vUv - uJit);
  if (uTrack.w > 0.0) {
    // The cyclone march resolves the background and stores range in alpha.
    ray = normalize(ray) * max(0.5,cur.a) + uTrack.xyz * uTrack.w;
    cur.a = 1.0;
  }
  float z = dot(ray, uOldFwd);
  vec2 old = 0.5 + 0.5 / max(z, 0.001) * vec2(dot(ray, uOldRight) / dot(uOldRight, uOldRight),
                                            dot(ray, uOldUp) / dot(uOldUp, uOldUp));
  float k = z <= 0.0 || any(greaterThan(abs(old - 0.5), vec2(0.5))) ? 1.0 : uK;
  o = mix(texture(uPrev, old), cur, k);
}`;

export const COMPOSITE_FS = /* glsl */`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uClouds;
uniform vec3 uCam, uFwd, uRight, uUp;
uniform vec4 uGasTail;
${COMMON}
${GLOBE}
${SKY}
${PROBE}
void main() {
  vec2 c = vUv * 2.0 - 1.0;
  vec3 rd = normalize(uFwd + c.x * uRight + c.y * uUp);
  // A ray that exhausts its steps below the deck still sees gas.
  // Resolve it after the near and far marches have been combined.
  vec3 sky = uGasTail.rgb;
  float globe = uGlobe;
  if (uGasTail.a < 1.0) {
    vec4 background = skyAt(uCam, rd, altOf(uCam));
    sky = mix(background.rgb, sky, uGasTail.a);
    globe = background.a;
  }
  if (uGlobe < 1.0) {
    vec4 cl = texture(uClouds, vUv);
    sky = mix(sky * (1.0 - cl.a) + cl.rgb, sky, globe);
  }
  if (uProbe.z > 0.0) sky = probeAt(sky, c);
  o = vec4(sky, 1.0);
}`;

// The final pass: exposure, the grade and the film curve. The cabin pass comes before it.
export const FINAL_FS = /* glsl */`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uScene;
uniform float uExp, uSeed, uAsp, uLight, uWhite, uBurn;
${GRADE}
${OUTPUT}
void main() {
  vec3 c = texture(uScene, vUv).rgb;
  // A mild lift of colour, so the palette holds through the film curve.
  float lu = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(mix(vec3(lu), c, 1.3), 0.0);
  // The bright folds burn through before the cooler return flow.
  float cover = uWhite;
  if (uBurn>0.0) {
    float flood = uBurn*(0.34+0.66*(1.0-vUv.y));
    c *= 1.0+7.0*flood;
    c += vec3(1.0,0.46,0.09)*flood*flood*(0.28+lu);
    cover = smoothstep(0.0,1.0,uBurn*uBurn+0.78*uBurn*(1.0-uBurn)*clamp(lu,0.0,1.0));
  }
  c = gdGrade(c * uExp, vUv, uAsp, gl_FragCoord.xy + vec2(uSeed * 37.0, uSeed * 91.0), vec3(0.0005, 0.0004, 0.0006), 0.42, 0.45, 0.035);
  vec3 frame = ouFilmAces(c, 1.0, gl_FragCoord.xy) * uLight;
  o = vec4(mix(frame, vec3(1.0), cover), 1.0);
}`;

// The scene in round discs at half size: the view through fog on the pane.
export const BOKEH_FS = /* glsl */`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uScene;
uniform vec2 uRad;
${BOKEH}
void main() { o = vec4(bokeh(uScene, vUv, uRad, 0.0, 1.5, 2.0, 0.2), 1.0); }`;

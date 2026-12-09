// Flare Stack's sky function and uniform shape, shared for the sea reflections.
// The cloud volume renderer stays in flarestack/src/scene/sky.ts.
import { Vector3 } from 'three';
import { SKY } from './sky.js';

const v3 = () => ({ value: new Vector3() });

// uSFlamePos and uSFlameCol: the two flare flames, for their light on the clouds.
export function makeFlareSkyUniforms() {
  return {
    uSSun: v3(), uSZen: v3(), uSMid: v3(), uSBand: v3(), uSAnti: v3(), uSLit: v3(), uSShade: v3(), uSHor: v3(),
    uSStars: { value: 0 }, uSCover: { value: 0.7 }, uST: { value: 0 }, uSLight: { value: 1 },
    uSFlamePos: { value: [new Vector3(), new Vector3()] }, uSFlameCol: { value: [new Vector3(), new Vector3()] },
    // uSBoltPos and uSBoltCol: the lightning flash, for its light inside the cloud.
    uSBoltPos: v3(), uSBoltCol: v3(),
    // uSHazeCol: the blast's light in the haze, round flame slot 1.
    uSHazeCol: v3(),
    // uSFogD and uSFogH: the fog layer's density per metre and its height, from weather().
    uSFogD: { value: 0 }, uSFogH: { value: 200 },
  };
}

export type FlareSkyUniforms = ReturnType<typeof makeFlareSkyUniforms>;

// The cloud layer's base and top, in metres.
export const SKY_BASE = 900;
export const SKY_TOP = 2600;
const f = (n: number) => n.toFixed(1);
// skyColor(dir, octaves) is the sky along a ray from the camera, with a flat cloud sheet.
export const SKYFN = /* glsl */`
uniform vec3 uSSun, uSZen, uSMid, uSBand, uSAnti, uSLit, uSShade, uSHor;
uniform float uSStars, uSCover, uST, uSLight;
uniform vec3 uSFlamePos[2], uSFlameCol[2];
uniform vec3 uSBoltPos, uSBoltCol, uSHazeCol;
uniform float uSFogD, uSFogH;
${SKY}
// The fog layer's share along a view ray, out to 20 km.
float skyFog(vec3 d) { return skHaze(cameraPosition, cameraPosition + d * 20000.0, uSFogD, uSFogH); }
// The sky behind the clouds.
vec3 skyBase(vec3 d) {
  vec3 c = skSky(d, uSSun, uSZen, uSMid, uSBand, uSAnti, uSStars * (1.0 - uSCover), uST);
  // An overcast sky loses its colour.
  return mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))) * 0.6, uSCover * 0.7);
}
// Wet air round each flame scatters its light: a tight core and a wide halo.
vec3 skyAir(vec3 d) {
  vec3 air = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    vec3 to = uSFlamePos[i] - cameraPosition;
    float near = max(dot(d, normalize(to)), 0.0);
    air += uSFlameCol[i] * (pow(near, 400.0) * 1.2 + pow(near, 60.0) * 0.12) * min(1.0, 900.0 / length(to));
  }
  // The blast lights the haze: a wide glow round it that fills the sky, thickest low down.
  float nb = max(dot(d, normalize(uSFlamePos[1] - cameraPosition)), 0.0);
  air += uSHazeCol * (pow(nb, 24.0) * 0.6 + pow(nb, 4.0) * 0.3 + 0.08) * (0.35 + 0.65 * exp(-max(d.y, 0.0) * 8.0));
  return air * (0.4 + 0.6 * uSCover);
}
vec3 skyColor(vec3 dir, int octaves) {
  vec3 d = normalize(vec3(dir.x, max(dir.y, 0.0), dir.z));
  vec3 c = skyBase(d);
  vec4 cl = skCloudsN(d, uSSun, uST, uSCover, uSLit, uSShade, octaves);
  // A thick deck is dark underneath.
  cl.rgb *= mix(1.0, 0.5, uSCover) * uSLight;
  // A flame lights the cloud base above it; the light stays in a patch over the flare.
  vec3 P = cameraPosition + d * (${f(SKY_BASE)} - cameraPosition.y) / max(d.y, 0.03);
  for (int i = 0; i < 2; i++) {
    vec3 q = P - uSFlamePos[i];
    float fall = pow(${f(SKY_BASE)} - uSFlamePos[i].y, 2.0) / dot(q, q);
    cl.rgb += uSFlameCol[i] * fall * fall;
  }
  // A lightning flash lights a wide patch of the deck.
  vec3 lq = P - uSBoltPos;
  cl.rgb += uSBoltCol * 2250000.0 / (dot(lq, lq) + 2250000.0);
  c = mix(c, cl.rgb, cl.a);
  // The sky meets the fog colour at the horizon, so no seam shows.
  c = mix(c, uSHor, exp(-d.y * 16.0));
  return mix(c, uSHor, skyFog(d)) + skyAir(d);
}`;

// fogT(P): the light that gets through the fog layer from P to the eye, 0 to 1.
// It averages the layer's density at the two ends.
export const FOGT = /* glsl */`
uniform float uSFogD, uSFogH;
float fogT(vec3 P) {
  float h0 = max(cameraPosition.y, 0.0), h1 = max(P.y, 0.0);
  return exp(-length(P - cameraPosition) * uSFogD * 0.5 * (exp(-h0 / uSFogH) + exp(-h1 / uSFogH)));
}`;

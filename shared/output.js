// Shared GLSL: the last step of a frame. Tone curve, sRGB and dither.
// For raw WebGL2 toys; a three.js toy has its renderer's ACES and an OutputPass.
// Paste OUTPUT into a fragment shader. It declares no uniforms.
// It compiles in raw WebGL2 and in a three.js ShaderMaterial.
//
// One call, for a scene with bright lights:
//   outC = vec4(ouFilm(col, exposure, gl_FragCoord.xy), 1.0);
// The parts, for a toy with its own order:
//   ouAces(c)        the film curve: bright light rolls off, never clips
//   ouAcesFit(c)     the fitted ACES curve with its colour matrices: hues hold in bright light
//   ouAgx(c)         AgX, as three.js fits it: softer, less saturated highlights than ACES
//   ouKnee(c)        a soft shoulder above 0.8, for a scene that is not HDR
//   ouSrgb(c)        linear light to the screen's sRGB
//   ouDither(c, px)  half a step of noise, so dark gradients do not band
// Dither comes last, after ouSrgb. Add an offset to px to move the noise.
// ouFilmAces(c, exposure, px) is ouFilm with the fitted ACES curve.
// ouFilmAgx(c, exposure, px) is ouFilm with AgX.
// AgX is Wires' copy word for word; Fake Cash and Star Chart carry their own (stimming-agx1).

export const OUTPUT = /* glsl */`
float ouHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 ouAces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
// Stephen Hill's ACES fit: sRGB to AP1 with the RRT's saturation, the curve, then back.
const mat3 ouAcesIn = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
const mat3 ouAcesOut = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
vec3 ouRrtOdt(vec3 v) { return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); }
vec3 ouAcesFit(vec3 c) { return clamp(ouAcesOut * ouRrtOdt(ouAcesIn * c), 0.0, 1.0); }
// AgX, as three.js fits it: Rec.2020 in, a log encode, a sigmoid, then out to linear sRGB.
vec3 ouAgxCurve(vec3 x) {
  vec3 x2 = x * x, x4 = x2 * x2;
  return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
}
vec3 ouAgx(vec3 c) {
  const mat3 toRec = mat3(0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956);
  const mat3 toSrgb = mat3(1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187);
  const mat3 inset = mat3(0.856627153315983, 0.0951212405381588, 0.0482516061458583, 0.137318972929847, 0.761241990602591, 0.101439036467562, 0.11189821299995, 0.0767994186031903, 0.811302368396859);
  const mat3 outset = mat3(1.1271005818144368, -0.11060664309660323, -0.016493938717834573, -0.1413297634984383, 1.157823702216272, -0.016493938717834257, -0.14132976349843826, -0.11060664309660294, 1.2519364065950405);
  c = inset * (toRec * c);
  c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.500999, 0.0, 1.0);
  c = outset * ouAgxCurve(c);
  c = pow(max(c, 0.0), vec3(2.2));
  return clamp(toSrgb * c, 0.0, 1.0);
}
vec3 ouKnee(vec3 c) { return mix(c, 0.8 + 0.2 * (1.0 - exp(-(c - 0.8) * 5.0)), step(0.8, c)); }
vec3 ouSrgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 ouDither(vec3 c, vec2 px) { return c + (ouHash(px) - 0.5) / 255.0; }
// Exposure, the film curve, sRGB, then dither.
vec3 ouFilm(vec3 c, float exposure, vec2 px) { return ouDither(ouSrgb(ouAces(c * exposure)), px); }
// The fit sits dark in the mids; 1 / 0.6 lifts them, as three.js does.
vec3 ouFilmAces(vec3 c, float exposure, vec2 px) { return ouDither(ouSrgb(ouAcesFit(c * exposure / 0.6)), px); }
vec3 ouFilmAgx(vec3 c, float exposure, vec2 px) { return ouDither(ouSrgb(ouAgx(c * exposure)), px); }
`;

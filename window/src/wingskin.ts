// The wing's painted skin, from chord fraction, span and chord.
// wing3.ts sets the joints as defines.
import * as THREE from 'three';

// The stencils: white words on black, one per half of the sheet.
export function stencilSheet(renderer: THREE.WebGLRenderer) {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 256;
  const cx = cv.getContext('2d')!;
  cx.fillStyle = '#000'; cx.fillRect(0, 0, 1024, 256);
  cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  ([['NO STEP', 96, 64], ['DO NOT WALK OUTSIDE THIS AREA', 56, 192]] as const).forEach(([s, px, y]) => {
    cx.font = `700 ${px}px "Helvetica Neue", Arial, sans-serif`;
    cx.fillText(s, 512, y, 980);
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export const SKIN_FN = `
uniform sampler2D uStencil; uniform float uFlip;
float skHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// A painted line, w metres to each side.
// Thinner than a pixel, it fades.
float skLine(float d, float w, float px) { return clamp((w - d) / px + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / px); }
// Rivet heads 12 mm wide, 5 cm apart, beside a line.
float skRivets(float along, float across, float px) {
  float d = length(vec2((fract(along / 0.05) - 0.5) * 0.05, across));
  return clamp((0.006 - d) / px + 0.5, 0.0, 1.0) * smoothstep(0.03, 0.012, px);
}
// One stencil: q is metres from its centre.
// gx and gy are the screen slopes of q.
// The right-hand seat mirrors the picture, so uFlip mirrors the words back.
float skStamp(vec2 q, vec2 gx, vec2 gy, float hgt, float row) {
  vec2 size = vec2(8.0, 1.0) * hgt, k = vec2(uFlip, 1.0) / size, u = q * k + 0.5;
  if (min(u.x, u.y) < 0.0 || max(u.x, u.y) > 1.0) return 0.0;
  k.y *= 0.5;
  return textureGrad(uStencil, vec2(u.x, 0.5 - 0.5 * row + 0.5 * u.y), gx * k, gy * k).r;
}`;

export const SKIN_GLSL = `
  vec2 skinG = vec2(0.0);
  float skinLip = 0.0, skinOcc = 1.0, skinHide = 1.0, skinBare = 0.0;
  if (vSurf.z > 0.0) {
    float cs = vSurf.x, sp = vSurf.y, ch = vSurf.z, dm = cs * ch;
    vec2 q = vec2(-dm, sp), gx = dFdx(q), gy = dFdy(q);
    float blot = texture(uFogN, vec3(sp * 0.07, cs * 0.9, 0.21)).r - 0.5;
    float streak = texture(uFogN, vec3(sp * 0.55, cs * 0.16, 0.63)).r;
    float pz = max(fwidth(sp), 1e-5), pc = max(fwidth(dm), 1e-5), px = max(pz, pc);
    bool wing = sp < Z_AIL;
    float slat = wing && sp > Z_SLAT ? 1.0 - step(SLAT, cs) : 0.0;

    // The bare middle: grey metallic paint between the spars.
    vec2 hb = vec2(0.5 * (BARE1 - BARE0) * ch, 0.5 * (BARE_Z - 1.0)) - 0.25;
    vec2 bq = abs(vec2((cs - 0.5 * (BARE0 + BARE1)) * ch, sp - 0.5 * (BARE_Z + 1.0))) - hb;
    float bd = length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0) - 0.25;
    skinBare = clamp(0.5 - bd / px, 0.0, 1.0);

    // Ribs cross every 1.15 m; two seams run along the span.
    float ribD = abs(fract(sp / 1.15) - 0.5) * 1.15, bay = floor(sp / 1.15 + 0.5);
    float seam = skLine(ribD, 0.006, pz) * (1.0 - slat);
    float jd = min(abs(cs - 0.36), abs(cs - SPOIL + 0.0015)) * ch;
    // The step behind each slat keeps a line of its own.
    if (wing && sp > Z_SLAT) jd = min(jd, abs(cs - SLAT - 0.0015) * ch * 0.6);
    seam = max(seam, skLine(jd, 0.007, pc));
    // Some bays have a rounded access panel in a ring of rivets.
    vec2 pq = vec2((cs - (skHash(vec2(bay, 3.0)) > 0.5 ? 0.27 : 0.47)) * ch, (fract(sp / 1.15 + 0.5) - 0.5) * 1.15);
    vec2 pb = abs(pq) - vec2(0.2, 0.12);
    float hatch = length(max(pb, 0.0)) + min(max(pb.x, pb.y), 0.0) - 0.06;
    float has = wing && skHash(vec2(bay, 7.0)) > 0.45 ? skinBare : 0.0;
    seam = max(seam, skLine(abs(hatch), 0.005, px) * has);
    // Each bay's sheet takes the light a little differently.
    float sheet = skHash(vec2(bay, cs < 0.36 ? 1.0 : 2.0)) - 0.5;

    // Rivets: double rows along the seams, single rows along the stringers.
    float riv = 0.0;
    if (px < 0.03 && slat < 0.5) {
      riv = skRivets(dm, ribD - 0.035, px);
      riv = max(riv, skRivets(sp, jd - 0.035, px));
      riv = max(riv, skRivets(sp, (fract(cs / 0.045) - 0.5) * 0.045 * ch, px) * skinBare);
      riv = max(riv, skRivets(atan(pq.y, pq.x) * 0.25, hatch - 0.03, px) * has);
    }

    // The slats and the spoilers are pale, the flaps a step darker.
    float moving = wing && cs > SPOIL ? 1.0 : 0.0, flapK = wing ? smoothstep(LIP - 0.001, LIP + 0.001, cs) : 0.0;
    vec3 coat = vec3(0.4, 0.41, 0.43);
    coat = mix(coat, vec3(0.47, 0.48, 0.5), max(slat, moving));
    coat = mix(coat, vec3(0.37, 0.38, 0.4), flapK);
    vec3 bare = vec3(0.25, 0.256, 0.268) * (1.0 + 0.16 * sheet);
    diffuseColor.rgb = mix(coat, bare, skinBare);
    roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.86 + 0.08 * sheet, skinBare);
    metalnessFactor = mix(metalnessFactor, 0.45, skinBare);

    // The walkway: a dark line round the area that carries a person.
    vec2 wq = abs(vec2((cs - 0.375) * ch, sp - 5.6)) - vec2(0.165 * ch, 5.6);
    float walk = skLine(abs(length(max(wq, 0.0)) + min(max(wq.x, wq.y), 0.0)), 0.02, px);
    // Each spoiler carries a stencil; the flap has one every 4.4 m.
    float ink = walk;
    if (wing && sp > 2.0) {
      if (sp < 17.4) ink = max(ink, skStamp(vec2(-(cs - 0.7) * ch, mod(sp - 2.0, 2.2) - 1.1), gx, gy, 0.12, 0.0) * step(SPOIL, cs) * step(cs, LIP));
      if (sp < 17.4) ink = max(ink, skStamp(vec2(-(cs - 0.86) * ch, mod(sp - 2.0, 4.4) - 2.9), gx, gy, 0.12, 0.0) * step(LIP, cs));
      ink = max(ink, skStamp(vec2(4.6 - sp, (0.562 - cs) * ch), vec2(-gx.y, gx.x), vec2(-gy.y, gy.x), 0.2, 1.0));
    }

    // Fine dirt streaks run aft; fluid runs from the hinges.
    float grime = smoothstep(0.52, 0.8, streak) * smoothstep(0.25, 0.7, cs);
    float cell = floor(sp / 0.55), sx = (fract(sp / 0.55) - 0.2 - 0.6 * skHash(vec2(cell, 11.0))) * 0.55;
    float from = skHash(vec2(cell, 17.0)) > 0.5 ? 0.36 : LIP, run = (cs - from) * ch, len = 0.4 + 1.6 * skHash(vec2(cell, 23.0));
    float wide = 0.012 + 0.03 * skHash(vec2(cell, 29.0)) + 0.02 * max(run, 0.0);
    float fluid = run > 0.0 && wing ? exp(-sx * sx / (wide * wide)) * exp(-run / len) * step(0.35, skHash(vec2(cell, 31.0))) * min(1.0, 2.0 * wide / pz) : 0.0;
    // Soot settles behind the engine.
    float soot = exp(-pow((sp - 7.5) / 0.9, 2.0)) * smoothstep(0.55, 0.95, cs);
    diffuseColor.rgb *= (1.0 + 0.12 * blot) * (1.0 - 0.16 * grime) * (1.0 - 0.18 * soot);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.52, 0.47, 0.42), fluid * 0.75);
    diffuseColor.rgb *= (1.0 - 0.5 * seam) * (1.0 - 0.35 * riv);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035), ink * 0.85);
    metalnessFactor *= 1.0 - ink;
    roughnessFactor += 0.3 * blot + 0.12 * grime + 0.2 * seam + 0.15 * fluid;

    // The leading edge is bare metal, polished by the air.
    float lipW = clamp(0.028 * ch, 0.06, 0.24);
    skinLip = clamp((lipW - dm) / max(pc, 0.004) + 0.5, 0.0, 1.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.75, 0.77), skinLip);
    roughnessFactor = clamp(mix(roughnessFactor, 0.3 + 0.2 * blot, skinLip), 0.08, 1.0);
    metalnessFactor = mix(metalnessFactor, 1.0, skinLip);

    // Depth in metres behind each lip.
    // The gaps behind the lips see little sky.
    float cove = (cs - LIP) * ch, step1 = (cs - SLAT) * ch;
    if (cove > -0.001 && wing) skinOcc *= 1.0 - 0.75 * exp(-max(cove, 0.0) / 0.05);
    if (step1 > 0.0 && sp > Z_SLAT && wing) skinOcc *= 1.0 - 0.6 * exp(-step1 / 0.03);
    diffuseColor.rgb *= mix(0.6, 1.0, skinOcc);
    // The joints' thin rims are finer than the shadow map.
    // No direct light reaches them, or a low sun draws them as dots.
    float hingeD = abs(cs - SPOIL) * ch;
    if (wing) skinHide = smoothstep(0.02, 0.06, hingeD);
    if (wing && sp > Z_SLAT) skinHide *= 1.0 - smoothstep(-0.02, -0.008, step1) * (1.0 - smoothstep(0.03, 0.12, step1));
    // Panels are never dead flat: the skin's normal wanders a little.
    skinG = texture(uFogN, vec3(sp * 0.23, cs * 2.1, 0.47)).gb - 0.5;
  }`;

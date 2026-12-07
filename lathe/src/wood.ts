// Wood drawn in code: growth rings round an offset pith, pores and ray flecks.
// The grain lives in piece space, so it turns with the piece.
import { Color, Matrix4, MeshPhysicalMaterial, Vector2 } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';
import { room } from './env.ts';
import { KINDS } from './woods.ts';
import type { Kind } from './woods.ts';

// The wood on the lathe now.
export let kind: Kind = KINDS[0];

export const woodU = {
  uPieceInv: { value: new Matrix4() },
  uPith: { value: new Vector2(-0.9, 0.7) },
  uSeed: { value: 0 },
  uRings: { value: kind.rings },
  uWobble: { value: kind.wobble },
  uEarly: { value: new Color(kind.early) },
  uLate: { value: new Color(kind.late) },
  uFleck: { value: new Color(kind.fleck) },
  uStreak: { value: new Color(kind.streak) },
  // How much of the flecks, the streaks and the pores show.
  uFleckAmt: { value: kind.fleckAmt },
  uStreakAmt: { value: kind.streakAmt },
  // How close the streaks lie across the grain.
  uStreakFreq: { value: kind.streakFreq ?? 1 },
  // How much smoother a fresh cut is than beech: 0 none, 1 mirror.
  uGloss: { value: kind.gloss ?? 0 },
  // Ray size against beech: oak rays are long and wide.
  uFleckSize: { value: kind.fleckSize ?? 1 },
  // Ember glow, as light: colour times strength.
  uGlow: { value: new Color(kind.glow ?? '#000000').multiplyScalar(kind.glowAmt ?? 0) },
  uPoreAmt: { value: kind.poreAmt },
  // Amber heart: the resin colour, and the heart's radius from the spindle.
  uAmber: { value: new Color(kind.amber ?? '#000000') },
  uHeart: { value: kind.heart ?? 0 },
  // Watching burl: the iris colour.
  uIris: { value: new Color(kind.iris ?? '#000000') },
  // Weeping heartwood: the sap colour.
  uSap: { value: new Color(kind.sap ?? '#000000') },
  // Burl: how much the grain swirls, and the colour of its eyes.
  uBurl: { value: kind.burl ?? 0 },
  uEye: { value: new Color(kind.eye ?? kind.late) },
  // Spalting: how strong, the black zone lines, the fungal stain.
  uSpalt: { value: kind.spalt ?? 0 },
  uLine: { value: new Color(kind.line ?? '#1c1712') },
  uStain: { value: new Color(kind.stain ?? '#8c8a86') },
  // The angle the piece turns in one frame; the grain smears over it.
  uBlur: { value: 0 },
  // The uncut surface is duller than fresh wood.
  uSkin: { value: 0.72 },
  // Relief depth of pores and fibres, in scene units.
  uBump: { value: 0.0025 },
};

// Dev tuning: the smear angle is 0.4 rad per turn a second, times shutter.
export const GRAIN = { shutter: 1 };

const NOISE = /* glsl */ `
float wHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float wNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(wHash(i), wHash(i + vec3(1, 0, 0)), f.x),
                 mix(wHash(i + vec3(0, 1, 0)), wHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(wHash(i + vec3(0, 0, 1)), wHash(i + vec3(1, 0, 1)), f.x),
                 mix(wHash(i + vec3(0, 1, 1)), wHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// The wood at a point: colour, relief height and roughness.
// g: how hot the wood glows there.
struct Wd { vec3 c; float h; float r; float g; };
// Piece space: x runs along the grain, the pith runs parallel to x.
// fine fades the pores out where a pixel covers several of them.
Wd wood(vec3 p, float fine) {
  vec3 s = p + uSeed;
  vec2 q = p.yz - uPith;
  float d = length(q) + uWobble * (wNoise(s * vec3(0.7, 2.5, 2.5)) - 0.5) * 2.0;
  // Burl: the rings swirl every way, not along the grain.
  float eye = 0.0, halo = 0.0, ball = 0.0, iris = 0.0, pupil = 0.0;
#ifdef W_BURL
  {
    d += uBurl * ((wNoise(s * 4.0) - 0.5) * 0.45 + (wNoise(s * 13.0) - 0.5) * 0.3 + (wNoise(s * 37.0) - 0.5) * 0.1);
    // Eyes: one knot per cell at most, kept off the cell walls.
    vec3 cell = floor(s * 5.0), f = fract(s * 5.0);
    vec3 at = 0.3 + 0.4 * vec3(wHash(cell), wHash(cell + 17.0), wHash(cell + 41.0));
    float r = length(f - at);
    float on = step(1.0 - 0.75 * uBurl, wHash(cell + 7.0));
    eye = on * (1.0 - smoothstep(0.05, 0.09, r));
    halo = on * smoothstep(0.07, 0.11, r) * (1.0 - smoothstep(0.14, 0.3, r));
#ifdef W_WATCH
    // Watching burl: eyes on the surface at any depth; each iris turns to the viewer.
    {
      float rad = length(p.yz), arc = 6.2832 * rad / 10.0;
      vec2 g = vec2(s.x * 3.4, atan(p.z, p.y) * 1.5915);
      float row = floor(g.y);
      g.x += wHash(vec3(row, 8, 1)) * 5.0;
      vec2 ec = floor(g), at = 0.35 + 0.3 * vec2(wHash(vec3(ec, 2)), wHash(vec3(ec, 9)));
      float eon = step(0.6, wHash(vec3(ec, 5)));
      // Eye space in scene units: along the grain, then round the log.
      vec2 dl = (fract(g) - at) * vec2(1.0 / 3.4, arc);
      float R = min(0.07, 0.3 * arc), er = length(dl) / R;
      vec3 v = normalize((uPieceInv * vec4(cameraPosition, 1.0)).xyz - p);
      vec2 look = vec2(v.x, dot(v, normalize(vec3(0.0, -p.z, p.y))));
      float ir = length(dl / R - look * 0.45);
      float aa = min(fwidth(er), 0.3);
      ball = eon * (1.0 - smoothstep(1.0 - aa, 1.0, er));
      iris = ball * (1.0 - smoothstep(0.5, 0.5 + aa, ir));
      // A dark ring rims the iris; the ball darkens toward its edge.
      halo -= 1.5 * ball * smoothstep(0.38, 0.5, ir) * (1.0 - smoothstep(0.5, 0.5 + aa, ir));
      halo -= 1.2 * ball * (1.0 - sqrt(max(0.0, 1.0 - er * er)));
      pupil = ball * (1.0 - smoothstep(0.2, 0.2 + aa, ir));
      // The lid: a dark rim round the ball; the rings crowd round it.
      halo -= 2.0 * eon * smoothstep(0.95, 1.0, er) * (1.0 - smoothstep(1.05, 1.35, er));
      d += eon * 0.02 * (1.0 - smoothstep(0.0, 2.5, er));
    }
#endif
    // Rings crowd round each eye.
    d += on * 0.06 * (1.0 - smoothstep(0.0, 0.35, r));
    // Pin knots: smaller, in loose clusters between the eyes.
    vec3 c2 = floor(s * 13.0), f2 = fract(s * 13.0);
    float r2 = length(f2 - 0.3 - 0.4 * vec3(wHash(c2 + 3.0), wHash(c2 + 23.0), wHash(c2 + 53.0)));
    float on2 = step(1.0 - 0.4 * uBurl, wHash(c2 + 11.0)) * step(0.4, wNoise(s * 3.0 + 9.0));
    eye = max(eye, on2 * (1.0 - smoothstep(0.06, 0.12, r2)));
  }
#endif
  float ring = fract(d * uRings);
  // Late wood: a band that darkens toward the ring line, then a sharp edge.
  float late = smoothstep(0.5, 0.95, ring) * (1.0 - smoothstep(0.95, 1.0, ring));
  // Fibres: long streaks along the grain, coarse enough to hold at any zoom.
  float fibre = wNoise(s * vec3(3.0, 55.0, 55.0));
  // Pores: finer streaks, faded out when they would shimmer.
  float pore = fine > 0.0 ? mix(0.5, wNoise(s * vec3(6.0, 160.0, 160.0)), fine) : 0.5;
  // Rays: short dark flecks, the mark of beech.
  float fleck = 0.0;
#ifdef W_FLECK
  // Larger rays also run longer along the grain.
  fleck = smoothstep(0.8, 0.92, wNoise(s * vec3(55.0 / (uFleckSize * uFleckSize), 120.0 / uFleckSize, 120.0 / uFleckSize)));
#endif
  // Colour drifts slowly through the blank, as in a real board.
  float drift = wNoise(s * vec3(0.6, 3.0, 3.0));
  vec3 c = mix(uEarly, uLate, late);
  // Pores darken by their amount; beech keeps its 0.9 floor.
  c *= (1.0 - 0.714 * uPoreAmt + uPoreAmt * pore) * (0.92 + 0.14 * drift) * (0.95 + 0.08 * fibre);
#ifdef W_STONE
  // Stone: minerals took the rings as bands of cream, rust, grey and black.
  {
    float t = fract(d * uRings * 0.3 + 0.6 * wNoise(s * vec3(1.2, 4.0, 4.0)) + 0.18 * wNoise(s * vec3(5.0, 18.0, 18.0)));
    vec3 a = t < 0.25 ? mix(uEarly, uLate, smoothstep(0.0, 0.25, t))
           : t < 0.5 ? mix(uLate, uStreak, smoothstep(0.25, 0.5, t))
           : t < 0.75 ? mix(uStreak, uFleck, smoothstep(0.5, 0.75, t))
           : mix(uFleck, uEarly, smoothstep(0.75, 1.0, t));
    // The old rings still show as fine lines in the stone.
    // Stone is mottled at every scale.
    float mot = wNoise(s * vec3(8.0, 30.0, 30.0));
    c = a * (0.9 + 0.1 * (1.0 - late)) * (0.85 + 0.3 * mot);
    // Quartz glints where the light catches a crystal face.
    c += vec3(0.25) * smoothstep(0.93, 0.99, wNoise(s * vec3(90.0, 140.0, 140.0)));
  }
#endif
  // Streaks: dark mineral bands that follow the grain a long way.
  // Close streaks wander and have sharper edges.
  float streak = 0.0;
#ifdef W_STREAK
  float sf = uStreakFreq - 1.0;
  vec3 sw = s;
#ifdef W_WAVY
  sw += sf * 0.07 * vec3(0.0, wNoise(s * vec3(2.5, 1.0, 1.0)), wNoise(s * vec3(2.5, 1.0, 1.0) + 3.0));
#endif
  streak = smoothstep(0.55, 0.55 + 0.25 / uStreakFreq, wNoise(sw * vec3(0.5, 4.0 * uStreakFreq, 4.0 * uStreakFreq) + vec3(0.0, d * 3.0 * uStreakFreq, 0.0)));
#ifdef W_WAVY
  {
    // Olive: thin wavy lines along the grain, bunched where the figure is.
    float v = wNoise(sw * vec3(0.18, 1.6 * uStreakFreq, 1.6 * uStreakFreq)) * 8.0 + d * 3.0;
    float e = abs(fract(v) - 0.5);
    float line = 1.0 - smoothstep(0.045, 0.045 + max(0.03, fwidth(v)), e);
    // Each line darkens and fades along its length.
    line *= 0.55 + 0.45 * wNoise(vec3(floor(v) * 7.0, s.x * 1.5, 0.0));
    float bunch = smoothstep(0.25, 0.55, wNoise(s * vec3(0.4, 2.0, 2.0) + 7.0));
    streak = max(streak * 0.45, line * bunch);
  }
#endif
#endif
  c = mix(c, uStreak, streak * uStreakAmt);
  c = mix(c, uFleck, fleck * uFleckAmt);
#ifdef W_BURL
  // Burl is patchy: dark clouds drift through it.
  c *= 1.0 - uBurl * 0.35 * smoothstep(0.45, 0.75, wNoise(s * 2.2 + 5.0));
  // An eye is a dark knot in a pale ring.
  c = mix(c * (1.0 + 0.3 * halo), uEye, eye);
#endif
#ifdef W_WATCH
  // White of the eye, a ringed iris, a black pupil.
  c = mix(c, mix(uEarly, vec3(0.7, 0.62, 0.48), 0.6) * (1.0 + 0.3 * halo), ball);
  c = mix(c, uIris * (0.55 + 0.6 * wNoise(s * 90.0)) * (1.0 + 0.4 * halo), iris);
  c = mix(c, vec3(0.008), pupil);
#endif
#ifdef W_SPALT
  // Spalting: grey stain in patches, black lines where fungi met.
  {
    float st = wNoise(s * vec3(0.9, 2.6, 2.6) + 13.0);
    c = mix(c, uStain, uSpalt * 0.7 * smoothstep(0.42, 0.72, st));
    float z1 = wNoise(s * vec3(1.3, 4.5, 4.5) + vec3(0.0, 0.4, 0.0) * wNoise(s * 9.0));
    float z2 = wNoise(s * vec3(2.2, 7.5, 7.5) + 31.0);
    float z3 = wNoise(s * vec3(3.5, 12.0, 12.0) + 57.0);
    float w1 = max(0.012, fwidth(z1) * 1.2), w2 = max(0.009, fwidth(z2) * 1.2), w3 = max(0.007, fwidth(z3) * 1.2);
    float zone = max(1.0 - smoothstep(0.0, w1, abs(z1 - 0.5)), 0.85 * (1.0 - smoothstep(0.0, w2, abs(z2 - 0.5))));
    // Fine lines gather where the stain is.
    zone = max(zone, 0.6 * (1.0 - smoothstep(0.0, w3, abs(z3 - 0.5))) * smoothstep(0.4, 0.6, st));
    c = mix(c, uLine, uSpalt * zone);
  }
#endif
  // Pores and fibres sit low; late wood is harder and stands proud.
  float h = 0.45 * fibre + 0.35 * pore + 0.2 * late;
  // Late wood and flecks are a little glossier; pores are dull.
  float r = 0.5 - 0.08 * late - 0.06 * fleck + 0.12 * (1.0 - pore);
  float glow = 0.0;
#ifdef W_WATCH
  // Eyeballs bulge and stay wet.
  h += 0.8 * ball;
  r = mix(r, 0.06, ball);
#endif
#ifdef W_ELDER
  // Elder heartwood: rings too fine to count, older and darker toward the heart.
  {
    float age = 1.0 - smoothstep(0.05, 0.42, length(p.yz));
    float fr = d * 180.0;
    // Rings finer than a pixel blend to their mean, so they never shimmer.
    float sharp = 1.0 - smoothstep(0.12, 0.35, fwidth(fr));
    float band = mix(0.5, 0.5 + 0.5 * sin(fr * 6.2832), sharp);
    c = mix(uEarly, uLate, 0.6 * band + 0.4 * age) * mix(1.0, 0.5, age) * (0.9 + 0.2 * drift);
    // Silk: a gold sheen in the rings moves as the viewer moves.
    vec3 v = normalize((uPieceInv * vec4(cameraPosition, 1.0)).xyz - p);
    float warp = wNoise(s * vec3(1.0, 4.0, 4.0)) * 9.0 + wNoise(s * vec3(3.0, 9.0, 9.0)) * 3.0;
    float silk = smoothstep(0.6, 1.0, sin(d * 30.0 + warp + v.x * 14.0 + v.y * 3.0));
    c += uFleck * 0.18 * silk * (0.4 + 0.6 * age);
    h = 0.5 + 0.1 * band;
    r = mix(0.35, 0.2, silk);
  }
#endif
#ifdef W_RINGLESS
  // Ringless wood: no rings, no fibres, no pores; only a slow drift of tone.
  c = uEarly * (0.95 + 0.1 * drift);
  h = 0.5;
  r = 0.4;
#endif
#ifdef W_STAR
  // Star wood: night sky inside the wood, with stars at every depth.
  {
    // Nebula: faint clouds of streak and fleck colour, thicker in late wood.
    float nb = wNoise(s * vec3(0.8, 3, 3) + 3.0), nb2 = wNoise(s * vec3(1.6, 6, 6) + 17.0);
    float neb = smoothstep(0.55, 0.85, nb) * (0.6 + 0.4 * late);
    c = mix(c, mix(uStreak, uFleck, nb2), 0.45 * neb);
    // Small stars: a point in some cells; the slice through it is a dot.
    vec3 sc = s * 40.0, si = floor(sc);
    vec3 so = fract(sc) - 0.5 - (vec3(wHash(si + 1.0), wHash(si + 2.0), wHash(si + 3.0)) - 0.5) * 0.6;
    float sl = length(so), sw = max(fwidth(sl), 0.03);
    float b = wHash(si + 4.0);
    float st = (1.0 - smoothstep(0.07, 0.07 + sw, sl)) * step(0.7, wHash(si)) * (0.25 + 0.75 * b * b * b);
    // Bright stars: fewer and larger, each with a soft halo.
    vec3 bc = s * 9.0, bi = floor(bc);
    vec3 bo = fract(bc) - 0.5 - (vec3(wHash(bi + 5.0), wHash(bi + 6.0), wHash(bi + 7.0)) - 0.5) * 0.6;
    float bl = length(bo), bw = max(fwidth(bl), 0.01);
    float on = step(0.86, wHash(bi + 8.0));
    float core = on * (1.0 - smoothstep(0.03, 0.03 + bw, bl));
    float halo2 = on * exp(-bl * 28.0);
    float star = max(st, core);
    c = mix(c, vec3(0.85, 0.9, 1.0), star);
    glow = star + 0.6 * halo2;
  }
#endif
#ifdef W_EMBER
  // Ember: char splits into a crack network; the cracks glow from inside.
  {
    // Char checks into blocks: rows around the spindle, each row offset along it.
    vec2 g = vec2(s.x * 5.0, atan(p.z, p.y) * 2.546);
    // A slow warp bends the rows; a fast one roughens the crack edges.
    g += 0.9 * vec2(wNoise(s * vec3(1.5, 4, 4)), wNoise(s * vec3(2, 3, 3) + 7.0)) - 0.45;
    g += 0.12 * vec2(wNoise(s * vec3(14, 30, 30)), wNoise(s * vec3(12, 28, 28) + 3.0)) - 0.06;
    float row = floor(g.y);
    g.x = g.x * mix(0.6, 1.5, wHash(vec3(row, 1, 9))) + wHash(vec3(row, 3, 5)) * 7.0;
    vec2 f = min(fract(g), 1.0 - fract(g));
    // The seam of atan makes fwidth jump; the clamp hides it.
    vec2 aa = min(fwidth(g), vec2(0.08));
    float wide = mix(0.015, 0.06, wNoise(s * vec3(3, 8, 8) + 11.0));
    float crack = 1.0 - smoothstep(wide, wide + aa.x, f.x) * smoothstep(wide, wide + aa.y, f.y);
    // Only some cracks hold fire; the rest are cold and black.
    float fire = smoothstep(0.35, 0.7, wNoise(s * vec3(2, 5, 5) + 23.0));
    glow = crack * fire * (0.6 + 0.4 * wNoise(s * 9.0)) + 0.02 * late;
    c = mix(c, uLate * 0.3, crack);
    h -= 0.6 * crack;
  }
#endif
#ifdef W_AMBER
  // Amber heart: a core of clear resin round the spindle, found by cutting down.
  {
    float ar = length(p.yz) + 0.025 * (wNoise(s * vec3(1.5, 5, 5)) * 2.0 - 1.0);
    float aw = max(fwidth(ar), 0.002);
    float heart = 1.0 - smoothstep(uHeart - aw, uHeart + aw, ar);
    // Resin soaks a dark band of wood round the heart.
    float soak = (1.0 - smoothstep(uHeart, uHeart + 0.04, ar)) * (1.0 - heart);
    c = mix(c, c * 0.5 + uAmber * 0.2, soak);
    float cloud = 0.65 * wNoise(s * vec3(2, 4, 4)) + 0.35 * wNoise(s * vec3(5, 11, 11) + 5.0);
    vec3 am = mix(uAmber * vec3(0.22, 0.12, 0.06), uAmber, smoothstep(0.35, 0.72, cloud));
    // Flow layers: the resin ran in sheets, which show as pale lines.
    float flow = wNoise(s * vec3(1.0, 14.0, 14.0));
    am = mix(am, uAmber * 1.4, 0.5 * (1.0 - smoothstep(0.0, max(0.03, fwidth(flow)), abs(flow - 0.5))));
    // Thick resin is darker: the core reads deeper than the rim.
    am *= mix(0.5, 1.0, smoothstep(0.0, uHeart, ar));
    // Trapped bits: a dark speck or a pale bubble in a few cells.
    vec3 ac = s * 10.0, ai = floor(ac);
    float an = wHash(ai);
    vec3 ao = fract(ac) - 0.5 - (vec3(wHash(ai + 1.0), wHash(ai + 2.0), wHash(ai + 3.0)) - 0.5) * 0.5;
    float dot1 = 1.0 - smoothstep(0.08, 0.13, length(ao));
    am = mix(am, uLate * 0.2, dot1 * step(0.94, an));
    am = mix(am, vec3(1.0, 0.93, 0.75), 0.6 * dot1 * step(an, 0.03));
    c = mix(c, am, heart);
    h *= 1.0 - heart;
    r = mix(r, 0.05, heart);
    // Light seems to come from inside the resin.
    glow = heart * (0.4 + 0.6 * cloud);
  }
#endif
#ifdef W_WEEP
  // Weeping heartwood: a dark red heart that beads with sap where it is cut.
  {
    float wr = length(p.yz) + 0.03 * (wNoise(s * vec3(1.5, 5, 5)) * 2.0 - 1.0);
    float ww = max(fwidth(wr), 0.002);
    float heart = 1.0 - smoothstep(uHeart - ww, uHeart + ww, wr);
    c = mix(c, mix(uSap * 0.3, uSap * 0.12, late), heart);
    // Tears: thin runs of sap along the grain.
    float tn = wNoise(s * vec3(0.8, 30.0, 30.0));
    float tear = (1.0 - smoothstep(0.0, max(0.025, fwidth(tn) * 1.2), abs(tn - 0.5)))
      * smoothstep(0.45, 0.7, wNoise(s * vec3(3, 6, 6) + 13.0));
    // Beads: drops of sap stand in a few pores.
    vec3 bc = s * vec3(12.0, 16.0, 16.0), bi = floor(bc);
    vec3 bo = fract(bc) - 0.5 - (vec3(wHash(bi + 1.0), wHash(bi + 2.0), wHash(bi + 3.0)) - 0.5) * 0.4;
    float bl = length(bo) / 0.3;
    float bead = (1.0 - smoothstep(0.85, 1.0, bl)) * step(0.82, wHash(bi));
    // A drop is a dome: dark at its rim, bright where it is thick.
    float dome = sqrt(max(0.0, 1.0 - bl * bl));
    float wet = max(tear, bead) * heart;
    c = mix(c, uSap * mix(0.5, mix(0.3, 0.9, dome), bead), wet);
    h += 1.2 * dome * bead * heart;
    // The heart is damp all over; the sap itself is glass smooth.
    r = mix(r, mix(0.3, 0.03, wet), heart);
  }
#endif
  return Wd(c, h, r, glow);
}
// The grain smeared over the blur angle; relief fades with the smear.
Wd woodTurned(vec3 p, float fine) {
  Wd w = wood(p, fine);
  if (uBlur < 0.002) return w;
  // A wide smear needs more taps; each pixel shifts its taps by a random step.
  int n = int(clamp(ceil(uBlur * 8.0), 3.0, 12.0));
  float j = wHash(vec3(floor(gl_FragCoord.xy), 7.0));
  vec3 sum = vec3(0.0);
  float rough = 0.0, glow = 0.0;
  for (int k = 0; k < 12; k++) {
    if (k >= n) break;
    float a = ((float(k) + j) / float(n) - 0.5) * uBlur;
    float c = cos(a), s = sin(a);
    Wd t = wood(vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z), fine);
    sum += t.c;
    rough += t.r;
    glow += t.g;
  }
  w.c = sum / float(n);
  w.r = rough / float(n);
  w.g = glow / float(n);
  w.h *= 1.0 - smoothstep(0.0, 0.4, uBlur);
  return w;
}
`;

// Each wood compiles only the features it uses: twelve blur taps make every one costly.
const mats: MeshPhysicalMaterial[] = [];
function features(k: Kind) {
  const d: Record<string, string> = {};
  if (k.fleckAmt > 0) d.W_FLECK = '';
  if (k.streakAmt > 0) d.W_STREAK = '';
  if ((k.streakFreq ?? 1) > 1) d.W_WAVY = '';
  if (k.burl) d.W_BURL = '';
  if (k.spalt) d.W_SPALT = '';
  if (k.stone) d.W_STONE = '';
  if (k.glowAmt && !k.amber && !k.stars) d.W_EMBER = '';
  if (k.stars) d.W_STAR = '';
  if (k.ringless) d.W_RINGLESS = '';
  if (k.elder) d.W_ELDER = '';
  if (k.amber) d.W_AMBER = '';
  if (k.sap) d.W_WEEP = '';
  if (k.iris) d.W_WATCH = '';
  return d;
}

// end: the material for a sawn end face, which shows end grain.
export function woodMaterial(end: boolean) {
  // Sheen gives cut fibres their soft, velvet edge light.
  const m = new MeshPhysicalMaterial({
    roughness: 0.6, metalness: 0, sheen: end ? 0 : 0.15, sheenRoughness: 0.6,
    sheenColor: new Color('#f3d9b8'), envMap: room, envMapIntensity: 0.3,
  });
  m.defines = features(kind);
  m.userData.sheen = m.sheen;
  mats.push(m);
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms) => {
    Object.assign(sh.uniforms, woodU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform mat4 uPieceInv;
varying vec3 vPP;
${end ? '' : 'attribute float aCut;\nattribute float aAO;\nattribute float aTear;'}
varying float vCut;
varying float vAO;
varying float vTear;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vPP = (uPieceInv * modelMatrix * vec4(transformed, 1.0)).xyz;
vCut = ${end ? '0.0' : 'aCut'};
vAO = ${end ? '1.0' : 'aAO'};
vTear = ${end ? '0.0' : 'aTear'};`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec2 uPith;
uniform float uSeed, uRings, uWobble, uBlur, uSkin, uBump;
uniform vec3 uEarly, uLate, uFleck, uStreak;
uniform float uFleckAmt, uStreakAmt, uStreakFreq, uPoreAmt, uBurl;
uniform vec3 uEye, uLine, uStain;
uniform float uSpalt, uGloss, uFleckSize;
uniform vec3 uGlow, uAmber, uSap, uIris;
uniform mat4 uPieceInv;
uniform float uHeart;
varying vec3 vPP;
varying float vCut;
varying float vAO;
varying float vTear;
${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float fine = clamp(1.6 - length(fwidth(vPP)) * 160.0, 0.0, 1.0);
Wd wd = woodTurned(vPP, fine);
// The sawn skin is rough and grey; a cut shows clean fibre.
float skin = 1.0 - vCut;
float saw = wNoise((vPP + uSeed) * vec3(9.0, 40.0, 40.0));
wd.h += skin * 0.8 * saw * (1.0 - smoothstep(0.0, 0.4, uBlur));
${end ? `// End grain: open pores read as dots, and the face drinks the light.
float dots = smoothstep(0.55, 0.85, wNoise((vPP + uSeed) * vec3(4.0, 220.0, 220.0)));
wd.c *= 0.78 * (1.0 - 0.25 * dots * fine);
wd.h += 0.6 * dots * fine;` : ''}
// A catch tears the fibres out in patches: pale tufts, dark pits, deep relief.
float torn = vTear * smoothstep(0.25, 0.6, wNoise((vPP + uSeed) * vec3(14.0, 5.0, 5.0)));
float tuft = wNoise((vPP + uSeed) * vec3(90.0, 14.0, 14.0));
wd.c *= mix(1.0, 0.3 + 1.1 * tuft, torn);
wd.h += torn * 1.6 * (tuft - 0.5) * (1.0 - smoothstep(0.0, 0.4, uBlur));
wd.r = mix(wd.r, 1.0, torn);
// Fresh wood is bright; the old skin is dull. Grooves take less light.
diffuseColor.rgb = wd.c * mix(uSkin, 1.0, vCut) * mix(1.0, vAO, 0.8);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = ${end ? '0.95' : 'mix(0.9, wd.r * (1.0 - uGloss), vCut)'};`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
// Ember cracks and amber glow; a fresh cut glows more than the old skin.
totalEmissiveRadiance += uGlow * wd.g * mix(0.5, 1.3, vCut);
#ifdef W_STAR
// The nebula gives its own faint coloured light.
{
  vec3 sN = vPP + uSeed;
  float neb = smoothstep(0.5, 0.85, wNoise(sN * vec3(0.8, 3, 3) + 3.0));
  // Wisps: finer noise tears the cloud into threads.
  float wisp = wNoise(sN * vec3(3, 11, 11) + 31.0) * 0.6 + wNoise(sN * vec3(7, 26, 26) + 47.0) * 0.4;
  neb *= smoothstep(0.35, 0.8, wisp);
  totalEmissiveRadiance += mix(uStreak, uFleck, wNoise(sN * vec3(1.6, 6, 6) + 17.0)) * neb * 1.8;
}
#endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
// Relief from the grain height, by screen derivatives: no normal map.
{
  vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
  float hx = dFdx(wd.h), hy = dFdy(wd.h);
  vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
  float det = dot(dpx, r1);
  vec3 g = sign(det) * (hx * r1 + hy * r2) * uBump;
  normal = normalize(abs(det) * normal - g);
}`);
  };
  return m;
}

// A fresh blank comes from another part of the tree.
export function newGrain(rand: () => number = Math.random) {
  const a = rand() * Math.PI * 2, d = 0.7 + rand() * 1.2;
  woodU.uPith.value.set(Math.cos(a) * d, Math.sin(a) * d);
  woodU.uSeed.value = rand() * 100;
  woodU.uRings.value = kind.rings * (0.8 + rand() * 0.4);
}

// Puts another wood on the shelf; the next blank is of that wood.
export function setWood(k: Kind) {
  kind = k;
  for (const m of mats) {
    m.defines = features(k);
    m.needsUpdate = true;
    // A glossy wood has less velvet fibre light.
    m.sheen = m.userData.sheen * (1 - (k.gloss ?? 0));
  }
  woodU.uWobble.value = k.wobble;
  woodU.uEarly.value.set(k.early);
  woodU.uLate.value.set(k.late);
  woodU.uFleck.value.set(k.fleck);
  woodU.uStreak.value.set(k.streak);
  woodU.uFleckAmt.value = k.fleckAmt;
  woodU.uStreakAmt.value = k.streakAmt;
  woodU.uStreakFreq.value = k.streakFreq ?? 1;
  woodU.uGloss.value = k.gloss ?? 0;
  woodU.uFleckSize.value = k.fleckSize ?? 1;
  woodU.uGlow.value.set(k.glow ?? '#000000').multiplyScalar(k.glowAmt ?? 0);
  woodU.uPoreAmt.value = k.poreAmt;
  woodU.uAmber.value.set(k.amber ?? '#000000');
  woodU.uHeart.value = k.heart ?? 0;
  woodU.uSap.value.set(k.sap ?? '#000000');
  woodU.uIris.value.set(k.iris ?? '#000000');
  woodU.uBurl.value = k.burl ?? 0;
  woodU.uEye.value.set(k.eye ?? k.late);
  woodU.uSpalt.value = k.spalt ?? 0;
  woodU.uLine.value.set(k.line ?? '#1c1712');
  woodU.uStain.value.set(k.stain ?? '#8c8a86');
}

// @ts-check
// Megacity near kit: people, cats and small scenes as flat silhouettes.
// One small texture holds 41 scenes, drawn from the shared figures.
// Red holds the signed distance, so edges stay sharp; green holds small lights.
import { WebGLRenderTarget, ShaderMaterial, Scene, OrthographicCamera, Mesh, PlaneGeometry, LinearMipmapLinearFilter, LinearFilter, NoToneMapping, RGFormat } from 'three';
import { FIG_GLSL } from '../../figures.js';

/** One scene's width and height in metres; the floor sits FOLK_FOOT above its lower edge. */
export const FOLK_CELL = 2.4, FOLK_FOOT = 0.12;

/** The scenes by name: their cell, eight across, six up. */
export const FOLK = Object.freeze({
  stand: 0, phone: 1, brood: 2, drink: 3, old: 4, child: 5, dance: 6, smoke: 7,
  embrace: 8, kiss: 9, parent: 10, argue: 11, party: 12, grief: 13, knees: 14, dinner: 15,
  propose: 16, baby: 17, guitar: 18, yoga: 19, catSit: 20, catWalk: 21, catLoaf: 22, dog: 23,
  ringLight: 24, fries: 25, sofa: 26, read: 27, scroll: 28, bike: 29, moving: 30, birthday: 31,
  sax: 32, harp: 33, drums: 34, cross: 35, gamer: 36, cello: 37, painter: 38, stargazer: 39, fir: 40,
});

const FS = /* glsl */`
varying vec2 vUv;
uniform float uT;
// Each hand's drift: how far, and where in its beat.
float gA, gS;
${FIG_GLSL}
float who(vec2 p, float build, float pose, float seed) { vec2 h; return walker(p, 0.0, 0.0, 0.0, -1.0, build, pose, uT + seed * 7.0, seed, h); }
vec2 flip(vec2 p) { return vec2(-p.x, p.y); }
// A person on a chair; lean tips the back forward.
float seated(vec2 p, float lean) {
  vec2 hip = vec2(0.0, 0.52), sh = vec2(0.03 + lean, 1.0), hd = vec2(0.07 + lean * 1.5, 1.22);
  float d = smin(length((p - hd) / vec2(0.92, 1.08)) - 0.1, taper(p, hip, sh, 0.13, 0.16), 0.06);
  d = smin(d, min(taper(p, hip, vec2(0.43, 0.54), 0.085, 0.065), taper(p, vec2(0.43, 0.54), vec2(0.4, 0.05), 0.062, 0.045)), 0.03);
  d = min(d, cap(p, vec2(0.39, 0.03), vec2(0.5, 0.03), 0.034));
  float ch = min(rbox(p, vec2(0.05, 0.42), vec2(0.24, 0.025), 0.01), min(cap(p, vec2(-0.17, 0.0), vec2(-0.2, 0.95), 0.018), cap(p, vec2(0.26, 0.0), vec2(0.26, 0.42), 0.016)));
  return min(d, ch);
}
// An arm from the shoulder of a seated person by way of an elbow.
float arm(vec2 p, vec2 s, vec2 e, vec2 h) { vec2 o = gA * vec2(sin(gS), cos(gS * 1.3)); e += o * 0.5; h += o; return min(taper(p, s, e, 0.05, 0.042), taper(p, e, h, 0.042, 0.035)); }
float dotGlow(vec2 p, vec2 c, float r) { return exp(-dot(p - c, p - c) / (r * r)); }
float catHead(vec2 p, vec2 c) {
  float d = length(p - c) - 0.062;
  d = min(d, taper(p, c + vec2(-0.035, 0.035), c + vec2(-0.048, 0.1), 0.024, 0.004));
  return min(d, taper(p, c + vec2(0.035, 0.035), c + vec2(0.048, 0.1), 0.024, 0.004));
}
void main() {
  vec2 g = vUv * vec2(8.0, 6.0), id = floor(g);
  int k = int(id.x + id.y * 8.0 + 0.5);
  vec2 p = vec2(fract(g.x) - 0.5, fract(g.y)) * ${FOLK_CELL.toFixed(1)} - vec2(0.0, ${FOLK_FOOT});
  float d = 1.0, glow = 0.0, fk = float(k);
  // Every scene moves at its own pace: a shift of weight, a breath, a beat.
  bool dancing = k == 6 || k == 12 || k == 24, thing = k == 29 || k == 35 || k == 40 || k == 34 || k == 39, cat = k > 19 && k < 24;
  float beat = k == 34 ? 9.0 : k == 18 ? 7.0 : k == 36 ? 5.0 : k == 33 ? 2.4 : k == 37 ? 2.2 : k == 11 ? 3.1 : 1.1, up = smoothstep(0.1, 1.5, p.y);
  gS = uT * beat + fk * 2.1;
  gA = k == 34 ? 0.0 : k == 11 || k == 33 ? 0.05 : k == 18 ? 0.035 : k == 36 ? 0.012 : 0.022;
  if (dancing) { float b = uT * 4.2 + floor((p.x + 1.1) / 0.75) * 1.3; p.x += 0.03 * sin(b) * sin(p.y * 2.4); }
  else if (cat) p.x += 0.012 * sin(uT * 0.8 + fk) * smoothstep(0.1, 0.4, p.y);
  else if (!thing) {
    p.x += up * (k == 32 ? 0.07 * sin(uT * 1.9) : k == 11 ? 0.035 * sin(uT * 2.3) : 0.034 * sin(uT * (0.55 + 0.07 * mod(fk, 5.0)) + fk * 1.7));
    p.y *= 1.0 + 0.006 * sin(uT * 1.5 + fk);
  }
  if (k == 0) d = who(p, 0.0, 1.0, 0.1);
  else if (k == 1) d = who(p, 8.0, 3.0, 0.3);
  else if (k == 2) {
    // Leaning on the rail on both forearms, head low, looking far off.
    d = smin(length((p - vec2(0.42, 1.43)) / vec2(0.95, 1.08)) - 0.1, taper(p, vec2(-0.1, 0.9), vec2(0.26, 1.27), 0.125, 0.15), 0.06);
    d = min(d, min(taper(p, vec2(-0.1, 0.9), vec2(-0.06, 0.48), 0.09, 0.062), taper(p, vec2(-0.06, 0.48), vec2(-0.14, 0.05), 0.06, 0.042)));
    d = min(d, min(taper(p, vec2(-0.09, 0.9), vec2(0.08, 0.5), 0.085, 0.06), taper(p, vec2(0.08, 0.5), vec2(0.0, 0.05), 0.06, 0.042)));
    d = min(d, min(cap(p, vec2(-0.16, 0.03), vec2(-0.04, 0.03), 0.034), cap(p, vec2(-0.02, 0.03), vec2(0.1, 0.03), 0.034)));
    d = min(d, arm(p, vec2(0.27, 1.24), vec2(0.34, 1.02), vec2(0.6, 1.07)));
  }
  else if (k == 3) d = who(p, 8.0, 4.0, 0.2);
  else if (k == 4) d = who(p, 4.0, 0.0, 0.2);
  else if (k == 5) d = who(p, 3.0, 5.0, 0.2);
  else if (k == 6) d = who(p, 8.0, 10.0, 0.4);
  else if (k == 7) {
    // A smoker: the hand goes up, rests at the mouth, and comes down.
    vec2 h;
    float c = fract(uT / 8.5), up1 = smoothstep(0.1, 0.24, c) * (1.0 - smoothstep(0.42, 0.58, c));
    d = walker(p, 0.0, 0.0, 0.0, up1, 6.0, 0.0, uT, 0.4, h);
    // The ember brightens on each draw.
    glow = dotGlow(p, h + vec2(0.05, 0.02), 0.022 + 0.016 * smoothstep(0.26, 0.36, c) * (1.0 - smoothstep(0.4, 0.46, c)));
  }
  else if (k == 8) d = min(who(p + vec2(0.2, 0.0), 1.0, 14.0, 0.1), who(flip(p) + vec2(0.16, 0.0), 8.0, 14.0, 0.6));
  else if (k == 9) d = smin(who(p + vec2(0.19, 0.0), 0.0, 14.0, 0.2), who(flip(p) + vec2(0.17, 0.0), 8.0, 14.0, 0.7), 0.03);
  else if (k == 10) d = min(min(who(p + vec2(0.25, 0.0), 0.0, 0.0, 0.3), who(flip(p) + vec2(0.3, 0.0), 3.0, 0.0, 0.8)), cap(p, vec2(-0.05, 0.82), vec2(0.18, 0.78), 0.035));
  else if (k == 11) d = min(who(p + vec2(0.55, 0.0), 0.0, 6.0, 0.1), who(flip(p) + vec2(0.5, 0.0), 8.0, 2.0, 0.6));
  else if (k == 12) d = min(who(p + vec2(0.7, 0.0), 7.0, 10.0, 0.1), min(who(p, 8.0, 10.0, 0.7), who(flip(p) + vec2(0.7, 0.0), 1.0, 10.0, 1.3)));
  else if (k == 13) d = min(seated(p, 0.2), arm(p, vec2(0.23, 0.95), vec2(0.4, 0.62), vec2(0.4, 1.1)));
  else if (k == 14) {
    d = smin(length(p - vec2(0.15, 0.74)) - 0.1, taper(p, vec2(-0.15, 0.14), vec2(0.0, 0.58), 0.14, 0.14), 0.05);
    d = min(d, min(taper(p, vec2(-0.12, 0.12), vec2(0.28, 0.56), 0.08, 0.06), taper(p, vec2(0.28, 0.56), vec2(0.3, 0.05), 0.06, 0.045)));
    d = min(d, arm(p, vec2(0.02, 0.55), vec2(0.2, 0.34), vec2(0.36, 0.36)));
  } else if (k == 15) {
    // Dinner for two, by candle.
    d = min(seated(p + vec2(0.78, 0.0), 0.08), seated(flip(p) + vec2(0.78, 0.0), 0.06));
    d = min(d, min(rbox(p, vec2(0.0, 0.74), vec2(0.42, 0.02), 0.01), cap(p, vec2(0.0, 0.0), vec2(0.0, 0.72), 0.03)));
    d = min(d, min(cap(p, vec2(0.0, 0.76), vec2(0.0, 0.9), 0.012), min(cap(p, vec2(-0.2, 0.76), vec2(-0.2, 0.9), 0.014), cap(p, vec2(0.22, 0.76), vec2(0.22, 0.9), 0.014))));
    glow = dotGlow(p, vec2(0.0, 0.95), 0.045);
  } else if (k == 16) {
    // A proposal: one kneels and holds out a ring.
    vec2 q = p + vec2(0.5, 0.0);
    d = smin(length(q - vec2(0.1, 1.2)) - 0.1, taper(q, vec2(0.0, 0.52), vec2(0.06, 0.98), 0.13, 0.16), 0.06);
    d = min(d, min(taper(q, vec2(0.0, 0.5), vec2(0.36, 0.52), 0.08, 0.06), taper(q, vec2(0.36, 0.52), vec2(0.36, 0.04), 0.06, 0.045)));
    d = min(d, min(taper(q, vec2(0.0, 0.5), vec2(-0.04, 0.07), 0.08, 0.06), cap(q, vec2(-0.04, 0.06), vec2(-0.42, 0.05), 0.05)));
    d = min(d, arm(q, vec2(0.08, 0.93), vec2(0.3, 0.86), vec2(0.5, 1.0)));
    d = min(d, who(flip(p) + vec2(0.5, 0.0), 8.0, 4.0, 0.9));
    glow = dotGlow(p, vec2(0.04, 1.05), 0.025);
  } else if (k == 17) d = min(who(p, 8.0, 2.0, 0.3), smin(length((p - vec2(0.2, 1.22)) / vec2(1.3, 0.8)) - 0.1, length(p - vec2(0.26, 1.34)) - 0.06, 0.03));
  else if (k == 18) {
    d = min(seated(p, 0.06), arm(p, vec2(0.09, 0.95), vec2(0.16, 0.72), vec2(0.28, 0.76)));
    d = min(d, min(length(p - vec2(0.2, 0.74)) - 0.15, cap(p, vec2(0.2, 0.74), vec2(0.82, 1.0), 0.024)));
  } else if (k == 19) {
    d = min(length(p - vec2(0.0, 1.6)) - 0.1, smin(taper(p, vec2(0.0, 0.93), vec2(0.0, 1.4), 0.12, 0.15), taper(p, vec2(0.0, 0.93), vec2(0.0, 0.04), 0.08, 0.045), 0.05));
    d = min(d, min(taper(p, vec2(0.03, 0.92), vec2(0.38, 0.72), 0.08, 0.06), taper(p, vec2(0.38, 0.72), vec2(0.04, 0.62), 0.06, 0.045)));
    d = min(d, min(arm(p, vec2(0.12, 1.42), vec2(0.22, 1.7), vec2(0.0, 1.98)), arm(p, vec2(-0.12, 1.42), vec2(-0.22, 1.7), vec2(0.0, 1.98))));
  } else if (k == 20) {
    d = smin(taper(p, vec2(-0.02, 0.1), vec2(0.02, 0.27), 0.1, 0.06), catHead(p, vec2(0.04, 0.38)), 0.02);
    d = min(d, min(cap(p, vec2(0.05, 0.02), vec2(0.04, 0.2), 0.022), cap(p, vec2(-0.1, 0.03), vec2(-0.27, 0.06), 0.02)));
  } else if (k == 21) {
    d = smin(taper(p, vec2(-0.17, 0.23), vec2(0.13, 0.24), 0.075, 0.068), catHead(p, vec2(0.25, 0.32)), 0.03);
    for (int i = 0; i < 4; i++) { float x = i < 2 ? -0.18 + 0.07 * float(i) : 0.02 + 0.07 * float(i - 1); d = min(d, cap(p, vec2(x, 0.2), vec2(x + (mod(float(i), 2.0) - 0.5) * 0.08, 0.015), 0.018)); }
    d = min(d, min(cap(p, vec2(-0.23, 0.26), vec2(-0.31, 0.42), 0.018), cap(p, vec2(-0.31, 0.42), vec2(-0.27, 0.54), 0.016)));
  } else if (k == 22) d = smin(max(length((p - vec2(-0.05, 0.06)) / vec2(1.7, 1.0)) - 0.12, -p.y), catHead(p, vec2(0.13, 0.2)), 0.03);
  else if (k == 23) d = mutt(p, 0.0, 0.0);
  else if (k == 24) {
    // A dance for the phone: a ring light on its tripod.
    vec2 c = vec2(0.72, 1.42);
    d = who(p + vec2(0.35, 0.0), 8.0, 10.0, 0.9);
    d = min(d, min(cap(p, vec2(0.72, 1.2), vec2(0.72, 0.5), 0.014), min(cap(p, vec2(0.72, 0.55), vec2(0.5, 0.0), 0.012), cap(p, vec2(0.72, 0.55), vec2(0.94, 0.0), 0.012))));
    float ring = abs(length(p - c) - 0.19) - 0.028;
    d = min(d, min(ring, rbox(p, c, vec2(0.04, 0.075), 0.01)));
    glow = smoothstep(0.03, -0.01, ring);
  } else if (k == 25) { vec2 h; d = walker(p, 0.0, 0.0, 1.0, -1.0, 7.0, 7.0, 0.35, 0.2, h); d = min(d, taper(p, h + vec2(0.01, -0.02), h + vec2(0.05, 0.15), 0.012, 0.055)); }
  else if (k == 26) {
    // Two on a sofa, seen from behind, heads together.
    d = min(rbox(p, vec2(0.0, 0.42), vec2(0.85, 0.34), 0.1), min(length(p - vec2(-0.13, 1.06)) - 0.1, length(p - vec2(0.1, 1.02)) - 0.1));
    d = min(d, smin(length((p - vec2(-0.2, 0.78)) / vec2(1.3, 1.0)) - 0.17, length((p - vec2(0.2, 0.76)) / vec2(1.2, 1.0)) - 0.16, 0.05));
  } else if (k == 27) d = min(seated(p, 0.03), min(arm(p, vec2(0.06, 0.95), vec2(0.16, 0.72), vec2(0.34, 0.86)), min(cap(p, vec2(0.36, 0.84), vec2(0.28, 1.02), 0.012), cap(p, vec2(0.36, 0.84), vec2(0.48, 1.0), 0.012))));
  else if (k == 28) { d = min(seated(p, 0.12), arm(p, vec2(0.15, 0.95), vec2(0.22, 0.7), vec2(0.38, 0.88))); d = min(d, cap(p, vec2(0.38, 0.86), vec2(0.42, 0.98), 0.014)); glow = dotGlow(p, vec2(0.39, 0.96), 0.05); }
  else if (k == 29) d = bike(p);
  else if (k == 30) {
    d = min(who(p + vec2(0.35, 0.0), 0.0, 15.0, 0.2), rbox(p, vec2(0.2, 1.12), vec2(0.19, 0.15), 0.01));
    d = min(d, min(rbox(p, vec2(0.75, 0.22), vec2(0.27, 0.215), 0.01), rbox(p, vec2(0.72, 0.6), vec2(0.21, 0.155), 0.01)));
  } else if (k == 32) {
    // A sax player, leaning back.
    d = min(who(p, 0.0, 4.0, 0.3), arm(p, vec2(0.12, 1.36), vec2(0.3, 1.08), vec2(0.27, 0.98)));
    d = min(d, min(cap(p, vec2(0.1, 1.5), vec2(0.23, 1.44), 0.012), taper(p, vec2(0.23, 1.44), vec2(0.3, 0.82), 0.016, 0.04)));
    d = min(d, min(taper(p, vec2(0.3, 0.82), vec2(0.42, 0.78), 0.042, 0.05), taper(p, vec2(0.42, 0.78), vec2(0.5, 1.06), 0.045, 0.095)));
  } else if (k == 33) {
    vec2 q = p + vec2(0.35, 0.0);
    d = min(seated(q, 0.05), min(arm(q, vec2(0.1, 0.97), vec2(0.3, 0.88), vec2(0.52, 1.1)), arm(q, vec2(0.08, 0.95), vec2(0.28, 0.75), vec2(0.5, 0.85))));
    d = min(d, min(cap(q, vec2(0.98, 0.06), vec2(1.0, 1.72), 0.028), min(taper(q, vec2(0.3, 1.36), vec2(0.82, 0.12), 0.035, 0.075), rbox(q, vec2(0.86, 0.05), vec2(0.2, 0.04), 0.02))));
    d = min(d, min(cap(q, vec2(0.3, 1.36), vec2(0.62, 1.42), 0.03), cap(q, vec2(0.62, 1.42), vec2(1.0, 1.72), 0.034)));
    for (int i = 0; i < 7; i++) { float x = 0.4 + 0.08 * float(i); d = min(d, cap(q, vec2(x, 1.4 + max(x - 0.62, 0.0) * 0.8), vec2(x + 0.02, 1.2 - (x - 0.3) * 2.0), 0.003)); }
  } else if (k == 34) {
    // A drummer behind the kit; the sticks fall in turn.
    float ha = 0.16 * abs(sin(uT * 4.5)), hb = 0.14 * abs(sin(uT * 4.5 + 0.8));
    d = smin(length(p - vec2(0.0, 1.42)) - 0.105, taper(p, vec2(0.0, 0.7), vec2(0.0, 1.18), 0.15, 0.19), 0.05);
    d = min(d, min(arm(p, vec2(0.17, 1.2), vec2(0.36, 0.98), vec2(0.42, 1.06 + ha)), arm(p, vec2(-0.17, 1.2), vec2(-0.36, 1.0), vec2(-0.3, 0.92 + hb))));
    d = min(d, min(cap(p, vec2(0.42, 1.06 + ha), vec2(0.62, 1.0 + ha * 2.2), 0.009), cap(p, vec2(-0.3, 0.92 + hb), vec2(-0.52, 0.78 + hb * 2.2), 0.009)));
    d = min(d, min(length(p - vec2(0.0, 0.32)) - 0.31, min(rbox(p, vec2(-0.2, 0.74), vec2(0.15, 0.09), 0.02), rbox(p, vec2(0.2, 0.74), vec2(0.15, 0.09), 0.02))));
    d = min(d, min(rbox(p, vec2(-0.58, 0.62), vec2(0.17, 0.07), 0.015), rbox(p, vec2(0.6, 0.45), vec2(0.18, 0.2), 0.02)));
    d = min(d, min(cap(p, vec2(0.5, 1.3), vec2(0.96, 1.2), 0.012), min(cap(p, vec2(-0.96, 1.02), vec2(-0.56, 1.02), 0.011), cap(p, vec2(-0.9, 1.34), vec2(-0.48, 1.22), 0.012))));
    d = min(d, min(cap(p, vec2(0.73, 1.25), vec2(0.8, 0.0), 0.011), min(cap(p, vec2(-0.76, 1.02), vec2(-0.76, 0.0), 0.011), cap(p, vec2(-0.69, 1.28), vec2(-0.88, 0.0), 0.011))));
  } else if (k == 35) {
    // Two padded beams crossed on a base.
    d = min(cap(p, vec2(-0.55, 0.12), vec2(0.55, 1.98), 0.07), cap(p, vec2(0.55, 0.12), vec2(-0.55, 1.98), 0.07));
    d = min(d, rbox(p, vec2(0.0, 0.05), vec2(0.72, 0.05), 0.01));
    for (int i = 0; i < 4; i++) { vec2 c = vec2(i < 2 ? -0.5 : 0.5, mod(float(i), 2.0) < 0.5 ? 0.16 : 1.84); d = min(d, abs(length(p - c + vec2(0.0, 0.12)) - 0.05) - 0.01); }
  } else if (k == 36) {
    // A player with a game pad, bent to the screen.
    d = min(seated(p, 0.2), arm(p, vec2(0.23, 0.95), vec2(0.24, 0.7), vec2(0.45, 0.76)));
    d = min(d, min(rbox(p, vec2(0.49, 0.77), vec2(0.06, 0.02), 0.018), cap(p, vec2(0.53, 0.75), vec2(0.55, 0.7), 0.018)));
    glow = dotGlow(p, vec2(0.49, 0.8), 0.02);
  } else if (k == 37) {
    d = min(seated(p, 0.02), min(arm(p, vec2(0.05, 0.97), vec2(0.24, 0.9), vec2(0.3, 1.1)), arm(p, vec2(0.04, 0.95), vec2(0.2, 0.66), vec2(0.42, 0.66))));
    d = min(d, smin(length((p - vec2(0.37, 0.42)) / vec2(0.85, 1.0)) - 0.2, length((p - vec2(0.33, 0.74)) / vec2(0.85, 1.0)) - 0.14, 0.06));
    d = min(d, min(cap(p, vec2(0.33, 0.8), vec2(0.24, 1.42), 0.022), min(cap(p, vec2(0.38, 0.24), vec2(0.4, 0.0), 0.01), cap(p, vec2(0.12 + 0.12 * sin(gS), 0.6), vec2(0.85 + 0.12 * sin(gS), 0.72), 0.008))));
  } else if (k == 38) {
    d = min(who(p + vec2(0.4, 0.0), 8.0, 4.0, 0.4), cap(p, vec2(0.0, 1.1), vec2(0.2, 1.16), 0.008));
    d = min(d, min(rbox(p, vec2(0.45, 1.2), vec2(0.2, 0.34), 0.005), min(cap(p, vec2(0.42, 1.6), vec2(0.28, 0.0), 0.014), cap(p, vec2(0.48, 1.6), vec2(0.7, 0.0), 0.014))));
  } else if (k == 39) {
    // Bent to a telescope that points at the sky.
    d = smin(length(p - vec2(0.02, 1.3)) - 0.1, taper(p, vec2(-0.32, 0.92), vec2(-0.08, 1.16), 0.12, 0.14), 0.05);
    d = min(d, min(taper(p, vec2(-0.32, 0.9), vec2(-0.28, 0.05), 0.09, 0.045), taper(p, vec2(-0.3, 0.9), vec2(-0.42, 0.05), 0.085, 0.045)));
    d = min(d, min(taper(p, vec2(0.14, 1.28), vec2(0.78, 1.78), 0.035, 0.06), arm(p, vec2(-0.06, 1.14), vec2(0.08, 0.98), vec2(0.24, 1.3))));
    d = min(d, min(cap(p, vec2(0.42, 1.48), vec2(0.42, 0.9), 0.016), min(cap(p, vec2(0.42, 0.95), vec2(0.2, 0.0), 0.014), cap(p, vec2(0.42, 0.95), vec2(0.66, 0.0), 0.014))));
  } else if (k == 40) {
    // A fir with lights: tiers of drooping branches and a star.
    float y = clamp(p.y, 0.2, 1.72), tier = fract((y - 0.2) / 0.253), half_ = (1.8 - y) * 0.36 * (1.12 - 0.34 * tier) + 0.012 * sin(p.y * 70.0 + p.x * 30.0);
    d = max(abs(p.x) - half_, max(0.2 - p.y, p.y - 1.76)) * 0.8;
    d = min(d, min(cap(p, vec2(0.0, 0.05), vec2(0.0, 0.3), 0.04), rbox(p, vec2(0.0, 0.07), vec2(0.13, 0.07), 0.01)));
    vec2 lg = vec2(p.x * 8.0 + floor(p.y * 8.0) * 0.37, p.y * 8.0), li = floor(lg), lf = fract(lg) - 0.5;
    float lh = fract(sin(dot(li, vec2(12.99, 78.23))) * 43758.55);
    if (d < -0.02) glow = exp(-dot(lf, lf) * 60.0) * (0.45 + 0.55 * sin(uT * (0.6 + lh) + lh * 40.0)) * step(0.25, lh);
    glow = max(glow, dotGlow(p, vec2(0.0, 1.82), 0.05));
    d = min(d, length(p - vec2(0.0, 1.82)) - 0.04);
  } else {
    // A birthday: a child, a cake with candles, balloons.
    d = min(who(p + vec2(0.62, 0.0), 3.0, 5.0, 0.3), who(flip(p) + vec2(0.7, 0.0), 8.0, 0.0, 0.5));
    d = min(d, min(rbox(p, vec2(0.05, 0.6), vec2(0.3, 0.02), 0.01), min(cap(p, vec2(0.05, 0.0), vec2(0.05, 0.6), 0.025), rbox(p, vec2(0.05, 0.69), vec2(0.14, 0.07), 0.02))));
    for (int i = 0; i < 3; i++) { float x = -0.05 + 0.1 * float(i); d = min(d, cap(p, vec2(x, 0.75), vec2(x, 0.83), 0.008)); glow += dotGlow(p, vec2(x, 0.87), 0.025); }
    for (int i = 0; i < 2; i++) { vec2 c = vec2(-0.2 + 0.3 * float(i), 1.78 + 0.13 * float(i)); d = min(d, min(length((p - c) / vec2(0.9, 1.1)) - 0.12, cap(p, c - vec2(0.0, 0.13), vec2(0.0, 1.0), 0.005))); }
  }
  // Flames and screens waver.
  if (k != 40) glow *= 0.88 + 0.12 * sin(uT * 5.0 + fk) * sin(uT * 3.1);
  // Distances run from -0.25 to 0.25 m across the red channel.
  gl_FragColor = vec4(0.5 - d * 2.0, clamp(glow, 0.0, 1.0), 0.0, 1.0);
}`;

/**
 * Draws the scenes into one texture; `step` moves the next rows of figures on.
 * @param {import('three').WebGLRenderer} renderer
 * @returns {import('three').WebGLRenderTarget & { step: (t: number, rows?: number) => void }} Use its `texture`; dispose it with the page.
 */
export function makeFolk(renderer) {
  const target = new WebGLRenderTarget(4096, 3072, { format: RGFormat, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, depthBuffer: false });
  const material = new ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FS, depthTest: false, toneMapped: false });
  const geometry = new PlaneGeometry(2, 2), scene = new Scene(), mesh = new Mesh(geometry, material), eye = new OrthographicCamera();
  mesh.frustumCulled = false;
  scene.add(mesh);
  let row = 0;
  const step = (t, rows = 2) => {
    // Only a few rows redraw each time; the rest keep their last pose.
    target.scissorTest = true;
    target.scissor.set(0, row * 512, 4096, rows * 512);
    row = (row + rows) % 6;
    const was = renderer.getRenderTarget(), tone = renderer.toneMapping;
    material.uniforms.uT.value = t;
    renderer.toneMapping = NoToneMapping;
    renderer.setRenderTarget(target);
    renderer.render(scene, eye);
    renderer.setRenderTarget(was);
    renderer.toneMapping = tone;
  };
  target.addEventListener('dispose', () => { geometry.dispose(); material.dispose(); });
  step(0, 6);
  return Object.assign(target, { step });
}

/** GLSL: `rmFolk(cell, p, px)` gives the distance (x) and the light (y) at p, metres from the feet. */
export const FOLK_GLSL = /* glsl */`
uniform sampler2D tFolk;
vec2 rmFolk(float cell, vec2 p, float px) {
  vec2 q = vec2(p.x / ${FOLK_CELL.toFixed(1)} + 0.5, (p.y + ${FOLK_FOOT}) / ${FOLK_CELL.toFixed(1)});
  if (q.x < 0.02 || q.x > 0.98 || q.y < 0.02 || q.y > 0.98) return vec2(1.0, 0.0);
  vec2 t = textureLod(tFolk, (vec2(mod(cell, 8.0), floor(cell / 8.0)) + q) / vec2(8.0, 6.0), clamp(log2(px / 0.0047), 0.0, 5.0)).rg;
  return vec2((0.5 - t.r) * 0.5, t.g);
}`;

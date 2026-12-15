// @ts-check
// Megacity near kit: people, cats and small scenes as flat silhouettes.
// One small texture holds 32 scenes, drawn once from the shared figures.
// Red holds the signed distance, so edges stay sharp; green holds small lights.
import { WebGLRenderTarget, ShaderMaterial, Scene, OrthographicCamera, Mesh, PlaneGeometry, LinearMipmapLinearFilter, LinearFilter, NoToneMapping } from 'three';
import { FIG_GLSL } from '../../figures.js';

/** One scene's width and height in metres; the floor sits FOLK_FOOT above its lower edge. */
export const FOLK_CELL = 2.4, FOLK_FOOT = 0.12;

/** The scenes by name: their cell, eight across, four up. */
export const FOLK = Object.freeze({
  stand: 0, phone: 1, brood: 2, drink: 3, old: 4, child: 5, dance: 6, smoke: 7,
  embrace: 8, kiss: 9, parent: 10, argue: 11, party: 12, grief: 13, knees: 14, dinner: 15,
  propose: 16, baby: 17, guitar: 18, yoga: 19, catSit: 20, catWalk: 21, catLoaf: 22, dog: 23,
  ringLight: 24, fries: 25, sofa: 26, read: 27, scroll: 28, bike: 29, moving: 30, birthday: 31,
});

const FS = /* glsl */`
varying vec2 vUv;
${FIG_GLSL}
float who(vec2 p, float build, float pose, float seed) { vec2 h; return walker(p, 0.0, 0.0, 0.0, -1.0, build, pose, 0.35 + seed, seed, h); }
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
float arm(vec2 p, vec2 s, vec2 e, vec2 h) { return min(taper(p, s, e, 0.05, 0.042), taper(p, e, h, 0.042, 0.035)); }
float dotGlow(vec2 p, vec2 c, float r) { return exp(-dot(p - c, p - c) / (r * r)); }
float catHead(vec2 p, vec2 c) {
  float d = length(p - c) - 0.062;
  d = min(d, taper(p, c + vec2(-0.035, 0.035), c + vec2(-0.048, 0.1), 0.024, 0.004));
  return min(d, taper(p, c + vec2(0.035, 0.035), c + vec2(0.048, 0.1), 0.024, 0.004));
}
void main() {
  vec2 g = vUv * vec2(8.0, 4.0), id = floor(g);
  int k = int(id.x + id.y * 8.0 + 0.5);
  vec2 p = vec2(fract(g.x) - 0.5, fract(g.y)) * ${FOLK_CELL.toFixed(1)} - vec2(0.0, ${FOLK_FOOT});
  float d = 1.0, glow = 0.0;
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
  else if (k == 7) { vec2 h; d = walker(p, 0.0, 0.0, 0.0, 0.0, 6.0, 0.0, 0.3, 0.4, h); glow = dotGlow(p, h + vec2(0.05, 0.02), 0.03); }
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
  } else {
    // A birthday: a child, a cake with candles, balloons.
    d = min(who(p + vec2(0.62, 0.0), 3.0, 5.0, 0.3), who(flip(p) + vec2(0.7, 0.0), 8.0, 0.0, 0.5));
    d = min(d, min(rbox(p, vec2(0.05, 0.6), vec2(0.3, 0.02), 0.01), min(cap(p, vec2(0.05, 0.0), vec2(0.05, 0.6), 0.025), rbox(p, vec2(0.05, 0.69), vec2(0.14, 0.07), 0.02))));
    for (int i = 0; i < 3; i++) { float x = -0.05 + 0.1 * float(i); d = min(d, cap(p, vec2(x, 0.75), vec2(x, 0.83), 0.008)); glow += dotGlow(p, vec2(x, 0.87), 0.025); }
    for (int i = 0; i < 2; i++) { vec2 c = vec2(-0.2 + 0.3 * float(i), 1.78 + 0.13 * float(i)); d = min(d, min(length((p - c) / vec2(0.9, 1.1)) - 0.12, cap(p, c - vec2(0.0, 0.13), vec2(0.0, 1.0), 0.005))); }
  }
  // Distances run from -0.25 to 0.25 m across the red channel.
  gl_FragColor = vec4(0.5 - d * 2.0, clamp(glow, 0.0, 1.0), 0.0, 1.0);
}`;

/**
 * Draws the scenes into one texture, once.
 * @param {import('three').WebGLRenderer} renderer
 * @returns {import('three').WebGLRenderTarget} Use its `texture`; dispose it with the page.
 */
export function makeFolk(renderer) {
  const target = new WebGLRenderTarget(1024, 512, { generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, depthBuffer: false });
  const material = new ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FS, depthTest: false, toneMapped: false });
  const geometry = new PlaneGeometry(2, 2), scene = new Scene(), mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const was = renderer.getRenderTarget(), tone = renderer.toneMapping;
  renderer.toneMapping = NoToneMapping;
  renderer.setRenderTarget(target);
  renderer.render(scene, new OrthographicCamera());
  renderer.setRenderTarget(was);
  renderer.toneMapping = tone;
  geometry.dispose();
  material.dispose();
  return target;
}

/** GLSL: `rmFolk(cell, p, px)` gives the distance (x) and the light (y) at p, metres from the feet. */
export const FOLK_GLSL = /* glsl */`
uniform sampler2D tFolk;
vec2 rmFolk(float cell, vec2 p, float px) {
  vec2 q = vec2(p.x / ${FOLK_CELL.toFixed(1)} + 0.5, (p.y + ${FOLK_FOOT}) / ${FOLK_CELL.toFixed(1)});
  if (q.x < 0.02 || q.x > 0.98 || q.y < 0.02 || q.y > 0.98) return vec2(1.0, 0.0);
  vec2 t = textureLod(tFolk, (vec2(mod(cell, 8.0), floor(cell / 8.0)) + q) / vec2(8.0, 4.0), clamp(log2(px / 0.019), 0.0, 3.0)).rg;
  return vec2((0.5 - t.r) * 0.5, t.g);
}`;

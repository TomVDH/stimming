// CRT screen: a phosphor tube face behind dusty glass, for raw WebGL2.
// The toy draws its picture into a two-channel target: flash in red, glow in green.
// The module fades it, trails it, and shows it through the tube.
// Oscilloscope is the reference; Sonar's tube was its copy (bean stimming-x4ee).
// The menu's TV (shared/menu/crt.ts) is a stills player; it is a separate thing.
//
// Use:
//   const look = { ...CRT, ...fxPreset('sonar', 'crt') };
//   screen program: CRT_VS + CRT_SCREEN; glass: CRT_VS + CRT_GLASS, once per layout.
//   decay and ghost: the toy's quad vertex shader + CRT_DECAY, CRT_GHOST.
//   each frame: setCrt(gl, uniforms, look, colours, frame), then draw.

import { FLASHGUARD } from './flashguard.js';

// The tube's numbers. Each is a knob of CRT_FX in crt-fx.ts.
export interface CrtLook {
    // Barrel bulge of the face.
    warp: number;
    // 1 scales the bulge so the face corners meet the stage corners.
    fill: number;
    // Colour fringe away from the centre.
    fringe: number;
    // Width of the dark rim, in device pixels per CSS pixel.
    edge: number;
    // Aperture grille strength, 0 to 1.
    mask: number;
    // Scanline strength, 0 to 1.
    scan: number;
    // HUD brightness on the face.
    hud: number;
    // HUD halo: the near and the wide mip.
    haloNear: number;
    haloWide: number;
    // A faint copy of the picture to the right, as on old cabling.
    echo: number;
    // 1 for a one-colour phosphor: brightness from the brightest channel.
    mono: number;
    // Corner falloff: its amount, and where it starts and ends.
    vig: number;
    vigIn: number;
    vigOut: number;
    // The dull sheen high on the left.
    sheen: number;
    // The band that rolls down the raster.
    roll: number;
    // Dust and smudges on the glass.
    dust: number;
    smudge: number;
    // The share of the last frame the ghost keeps.
    ghost: number;
}

// The Oscilloscope's tube.
export const CRT: Readonly<CrtLook> = Object.freeze({
    warp: 0.045, fill: 0, fringe: 0.011, edge: 2, mask: 1, scan: 1, hud: 1, haloNear: 0.3, haloWide: 0.18,
    echo: 0, mono: 0, vig: 0.38, vigIn: 0.25, vigOut: 1.1, sheen: 0.008, roll: 0.03, dust: 1, smudge: 1, ghost: 0.35,
});

type Vec3 = ArrayLike<number>;
// The phosphor and glass colours: the toy owns them.
export interface CrtColours {
    flash: Vec3; glow: Vec3;
    // Gain for flash, glow and the halo.
    gain: Vec3;
    // The HUD's colour.
    tint: Vec3;
    // The white core of a hot spot.
    hot: Vec3;
    // Unlit phosphor.
    dark: Vec3;
    // Light a smudge adds; the colour dust catches.
    smudge: Vec3;
    dust: Vec3;
}

// The frame's state.
export interface CrtFrame {
    w: number; h: number; dpr: number;
    // Seconds; the toy wraps it.
    time: number;
    // Power-on, 0 to 1.
    power: number;
    // 0 under reduced motion: no roll, flicker or moving noise.
    motion: number;
}

// The full-screen vertex shader for the screen and the glass.
export const CRT_VS = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

// Afterglow: flash and glow each fade at their own rate.
export const CRT_DECAY = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uDecay; uniform float uEps;
${FLASHGUARD}
void main() { o = vec4(fgSafe(vec3(max(texture(uSrc, vUv).rg * uDecay - uEps, 0.0), 0.0)).xy, 0.0, 1.0); }`;

// Ghosting: the face keeps the brighter of now and a fading past.
export const CRT_GHOST = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc, uOld; uniform float uK;
${FLASHGUARD}
void main() { o = vec4(fgSafe(vec3(max(texture(uSrc, vUv).rg, texture(uOld, vUv).rg * uK), 0.0)).xy, 0.0, 1.0); }`;

// The glass: dust in red, smudges in green, in CSS pixels.
export const CRT_GLASS = `#version 300 es
precision highp float;
out vec4 o;
uniform float uDpr;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
// Specks of dust and a few soft motes.
float dust(vec2 p) {
  vec2 c = floor(p / 7.0);
  float d = 0.0;
  if (hash(c) > 0.94) {
    vec2 o = vec2(hash(c + 3.1), hash(c + 7.7)) * 7.0;
    float r = 0.45 + 1.1 * hash(c + 1.3);
    d += (1.0 - smoothstep(r * 0.4, r, length(p - c * 7.0 - o))) * (0.35 + 0.65 * hash(c + 9.2));
  }
  vec2 c2 = floor(p / 53.0);
  if (hash(c2 + 17.0) > 0.82) {
    vec2 o = vec2(hash(c2 + 5.3), hash(c2 + 2.9)) * 53.0;
    float r = 2.0 + 4.0 * hash(c2 + 8.1);
    d += (1.0 - smoothstep(0.0, r, length(p - c2 * 53.0 - o))) * 0.3;
  }
  return d;
}
float smudge(vec2 p) {
  float n = vnoise(p / 190.0) * 0.6 + vnoise(p / 64.0) * 0.28 + vnoise(p / 21.0) * 0.12;
  return smoothstep(0.56, 0.86, n);
}
void main() {
  vec2 css = gl_FragCoord.xy / uDpr;
  o = vec4(clamp(dust(css), 0.0, 1.0), smudge(css), 0.0, 1.0);
}`;

// The tube face. Inputs: the faded picture, its bloom, the HUD with mips, the glass.
// HUD red is its light; where HUD blue exceeds green, the art dims the beam.
export const CRT_SCREEN = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uAccum, uBloom, uHud, uGlass;
uniform vec2 uRes, uHalo;
uniform float uDpr, uTime, uPower, uMotion;
uniform float uWarp, uFill, uFringe, uEdge, uMask, uScan, uHudK, uEcho, uMono, uSheen, uRoll, uDust, uSmudge;
uniform vec3 uVig;
uniform vec3 uFlash, uGlow, uGain, uTint, uHotCol, uDark, uSmudgeCol, uDustCol;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// Barrel curvature; with fill, the corners land on the stage corners.
vec2 warp(vec2 uv) {
  vec2 as = vec2(uRes.x / uRes.y, 1.0), c = (uv - 0.5) * as;
  float dm = dot(as * 0.5, as * 0.5);
  return c * (1.0 + uWarp * dot(c, c)) / (1.0 + uWarp * dm * uFill) / as + 0.5;
}
vec3 phosphor(vec2 uv) {
  vec2 e = texture(uAccum, uv).rg;
  float a = 1.0 - exp(-e.r * uGain.x), b = 1.0 - exp(-e.g * uGain.y);
  float hot = 1.0 - exp(-e.r * uGain.x * 0.08);
  return uFlash * a + uGlow * b + uHotCol * hot * hot * 0.9;
}
float bright(vec3 c) { return mix(dot(c, vec3(0.3, 0.6, 0.1)), max(c.r, max(c.g, c.b)), uMono); }
void main() {
  vec2 uv0 = gl_FragCoord.xy / uRes, uv = warp(uv0);
  // Power-on: a dot opens to a line, then the raster opens to full height.
  vec2 open = vec2(max(0.002, smoothstep(0.0, 0.3, uPower)), max(0.002, smoothstep(0.22, 0.78, uPower)));
  uv = (uv - 0.5) / open + 0.5;
  // Past the edge of the face the tube is black.
  vec2 edge = min(uv, 1.0 - uv) * uRes;
  float inside = clamp(min(edge.x, edge.y) / (uEdge * uDpr), 0.0, 1.0);

  // Each colour lands a little apart, more so away from centre.
  vec2 ca = (uv - 0.5) * uFringe + vec2(0.7 * uDpr / uRes.x, 0.0);
  vec3 beam = vec3(phosphor(uv + ca).r, phosphor(uv).g, phosphor(uv - ca).b);
  vec3 hud = vec3(texture(uHud, uv + ca * 1.4).r, texture(uHud, uv).r, texture(uHud, uv - ca * 1.4).r) * uTint * uHudK;
  vec4 hv = texture(uHud, uv);
  float cover = clamp(hv.b - hv.g, 0.0, 1.0);
  vec3 light = beam * (1.0 - cover) + hud;
  if (uEcho > 0.0) {
    vec2 echo = vec2(5.0 * uDpr / uRes.x, 0.0);
    light += (phosphor(uv - echo) + texture(uHud, uv - echo).r * uTint) * uEcho;
  }

  // Aperture grille and scanlines follow the bulged raster.
  vec2 pw = uv * uRes;
  float m = floor(mod(pw.x / max(1.0, floor(uDpr + 0.5)), 3.0));
  vec3 grille = mix(vec3(1.0), vec3(m == 0.0, m == 1.0, m == 2.0) * 0.75 + 0.42, uMask);
  float lum = clamp(bright(light), 0.0, 1.0);
  float sy = fract(pw.y / (3.0 * uDpr)) - 0.5, sw = mix(0.2, 0.52, lum);
  light *= grille * mix(1.0, exp(-sy * sy / (sw * sw)) * 1.55, uScan);

  // Halation: the beam's bloom and a halo round the HUD.
  vec2 bl = texture(uBloom, uv).rg;
  vec3 halo = (uFlash * (1.0 - exp(-bl.r * uGain.x)) + uGlow * (1.0 - exp(-bl.g * uGain.y))) * uGain.z * (1.0 - 0.85 * cover);
  halo += uTint * (textureLod(uHud, uv, 3.5).r * uHalo.x + textureLod(uHud, uv, 5.5).r * uHalo.y);

  // Unlit phosphor with the grille just visible.
  vec3 col = uDark * mix(vec3(1.0), grille, 0.5);
  // A faint band rolls down the raster.
  float roll = exp(-pow((fract(uv0.y + uTime * 0.07) - 0.5) * 9.0, 2.0)) * uRoll * uMotion;
  col += light * (1.0 + roll) + halo * (1.0 + roll);

  // Smudges spread the halo; dust blocks light and catches it.
  vec2 gl2 = texelFetch(uGlass, ivec2(gl_FragCoord.xy), 0).rg;
  float du = gl2.r * uDust, sm = gl2.g * uSmudge;
  float glowLum = bright(halo);
  col += halo * sm * 1.1 + uSmudgeCol * sm;
  col = col * (1.0 - 0.5 * du) + du * (0.008 + 0.7 * glowLum) * uDustCol;

  // The corners fall off; a broad dull sheen sits high on the left.
  vec2 c = (uv0 - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  col *= 1.0 - uVig.x * smoothstep(uVig.y, uVig.z, dot(c, c));
  col += (1.0 - smoothstep(0.0, 0.85, length((uv0 - vec2(0.22, 0.86)) * vec2(0.8, 1.5)))) * uSheen;
  col *= 1.0 + 0.012 * sin(uTime * 113.0) * uMotion;
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0 * uMotion) - 0.5) * 0.006;
  col *= inside * (1.0 + 3.0 * (1.0 - smoothstep(0.55, 1.0, uPower)));
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  o = vec4(col, 1.0);
}`;

type Loc = WebGLUniformLocation | null | undefined;
// Sets the screen's uniforms. u maps each uniform name to its location.
// The toy binds the four textures and sets their sampler units.
export function setCrt(gl: WebGL2RenderingContext, u: Record<string, Loc>, look: CrtLook, col: CrtColours, f: CrtFrame) {
    const f1 = (n: string, v: number) => { const l = u[n]; if (l) gl.uniform1f(l, v); };
    const f3 = (n: string, v: Vec3) => { const l = u[n]; if (l) gl.uniform3f(l, v[0], v[1], v[2]); };
    if (u.uRes) gl.uniform2f(u.uRes, f.w, f.h);
    if (u.uHalo) gl.uniform2f(u.uHalo, look.haloNear, look.haloWide);
    f1('uDpr', f.dpr); f1('uTime', f.time); f1('uPower', f.power); f1('uMotion', f.motion);
    f1('uWarp', look.warp); f1('uFill', look.fill); f1('uFringe', look.fringe); f1('uEdge', look.edge);
    f1('uMask', look.mask); f1('uScan', look.scan); f1('uHudK', look.hud); f1('uEcho', look.echo); f1('uMono', look.mono);
    f1('uSheen', look.sheen); f1('uRoll', look.roll); f1('uDust', look.dust); f1('uSmudge', look.smudge);
    f3('uVig', [look.vig, look.vigIn, look.vigOut]);
    f3('uFlash', col.flash); f3('uGlow', col.glow); f3('uGain', col.gain); f3('uTint', col.tint);
    f3('uHotCol', col.hot); f3('uDark', col.dark); f3('uSmudgeCol', col.smudge); f3('uDustCol', col.dust);
}

// The shader's warp on the CPU: a face point to the picture point it shows.
// Points are in CSS pixels, y down; w and h are the canvas size.
export function crtWarp(look: Pick<CrtLook, 'warp' | 'fill'>, x: number, y: number, w: number, h: number): [number, number] {
    const as = w / h, cx = (x / w - 0.5) * as, cy = 0.5 - y / h;
    const f = (1 + look.warp * (cx * cx + cy * cy)) / (1 + look.warp * look.fill * (as * as + 1) / 4);
    return [(cx * f / as + 0.5) * w, (0.5 - cy * f) * h];
}

// The inverse: a picture point to where the face shows it.
export function crtUnwarp(look: Pick<CrtLook, 'warp' | 'fill'>, x: number, y: number, w: number, h: number): [number, number] {
    const as = w / h, tx = (x / w - 0.5) * as, ty = 0.5 - y / h;
    const n = 1 + look.warp * look.fill * (as * as + 1) / 4;
    let sx = tx, sy = ty;
    for (let i = 0; i < 6; i++) { const f = (1 + look.warp * (sx * sx + sy * sy)) / n; sx = tx / f; sy = ty / f; }
    return [(sx / as + 0.5) * w, (0.5 - sy) * h];
}

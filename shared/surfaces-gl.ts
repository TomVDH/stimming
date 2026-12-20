// Shared surface materials for WebGLRenderer: the GLSL half of surfaces.ts, the same maths.
// The relief bakes once into two tiles with mips, so it stays sharp near and calm far.
// No image loads: every tile comes from noise. Lights are linear.
//
//   import * as THREE from 'three';
//   const S = makeSurfacesGL(THREE, renderer);
//   // A host shader takes S.glsl and S.u, then reads one surface:
//   //   Surf s = sfConcrete(p, n, vec3(0.79, 0.78, 0.75), vec3(0.36, 0.35, 0.33), 1.0, 0.35);
//   // p is in metres; n is the part's own normal, in the same frame as p.
//   // s.normal is in that frame too: the host turns it to view space.
import type * as Three from 'three';
import type { Texture, WebGLRenderer } from 'three';

/** The three.js classes that makeSurfacesGL() needs. Pass the three.js namespace. */
export type SurfThree = Pick<typeof Three, 'Camera' | 'HalfFloatType' | 'LinearFilter' | 'LinearMipmapLinearFilter' | 'Mesh' | 'PlaneGeometry' | 'RepeatWrapping' | 'ShaderMaterial' | 'WebGLRenderTarget'>;

// Noise that tiles: a hash, gradient noise, pits and cell borders.
const NOISE = /* glsl */`
vec2 sfH22(vec2 p) {
  vec3 b = fract(vec3(p.x, p.y, p.x) * vec3(0.1031, 0.103, 0.0973));
  vec3 a = b + dot(b, b.yzx + 33.33);
  return fract((a.xx + a.yz) * a.zy);
}
// Gradient noise, about -0.7 to 0.7. P is the cells across the tile.
float sfGrad(vec2 q, vec2 P, float seed) {
  vec2 p = q * P, i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(sfH22(mod(i, P) + seed) * 2.0 - 1.0, f);
  float b = dot(sfH22(mod(i + vec2(1.0, 0.0), P) + seed) * 2.0 - 1.0, f - vec2(1.0, 0.0));
  float c = dot(sfH22(mod(i + vec2(0.0, 1.0), P) + seed) * 2.0 - 1.0, f - vec2(0.0, 1.0));
  float d = dot(sfH22(mod(i + vec2(1.0), P) + seed) * 2.0 - 1.0, f - vec2(1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float sfFbm(vec2 q, float per, int oct, float seed) {
  float s = 0.0, a = 1.0, k = per;
  for (int o = 0; o < oct; o++) { s += sfGrad(q, vec2(k), seed + float(o) * 19.7) * a; k *= 2.0; a *= 0.5; }
  return s;
}
// How deep the nearest round pit is here, 0 to 1. share is the part of cells with one.
float sfPits(vec2 q, float per, float share, float rMax, float seed) {
  vec2 p = q * per, i = floor(p), f = fract(p);
  float deep = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(float(x), float(y)), c = mod(i + o, per) + seed, h = sfH22(c), k = sfH22(c + 71.3);
    float r = k.y * k.y * rMax + 0.06, d = length(o + h * 0.7 + 0.15 - f) / r;
    deep = max(deep, (1.0 - smoothstep(0.55, 1.0, d)) * step(k.x, share));
  }
  return deep;
}
// How far the nearest cell border lies: cracks follow it.
float sfBorder(vec2 q, float per, float seed) {
  vec2 p = q * per, i = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(float(x), float(y));
    float d = length(o + sfH22(mod(i + o, per) + seed) - f);
    d2 = min(d2, max(d1, d));
    d1 = min(d1, d);
  }
  return d2 - d1;
}`;
const VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// Relief in millimetres, stain, pits, cracks.
const RELIEF = /* glsl */`
precision highp float;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 q = vUv, bend = vec2(sfGrad(q, vec2(5.0), 3.1), sfGrad(q, vec2(5.0), 8.4)) * 0.05;
  float swell = sfFbm(q, 3.0, 3, 1.7) * 1.5;
  // The trowel leaves long, shallow ridges.
  float trowel = sfGrad(q + bend, vec2(5.0, 34.0), 12.3) * 0.45 + sfGrad(q + bend.yx, vec2(9.0, 61.0), 4.9) * 0.22;
  float grain = sfFbm(q, 110.0, 3, 23.1) * 0.3;
  float pat = smoothstep(-0.1, 0.35, sfFbm(q, 3.0, 2, 63.2));
  float big = sfPits(q, 46.0, 0.1, 0.24, 31.7) * pat, small = sfPits(q, 120.0, 0.3, 0.26, 57.9) * (pat * 0.7 + 0.3);
  float gate = smoothstep(0.05, 0.3, sfFbm(q, 2.0, 2, 41.3));
  vec2 wob = vec2(sfGrad(q, vec2(40.0), 6.6), sfGrad(q, vec2(40.0), 9.2)) * 0.008;
  float crack = (1.0 - smoothstep(0.004, 0.02, sfBorder(q + bend * 1.6 + wob, 3.0, 77.1))) * gate;
  float h = swell + trowel + grain - big * 1.5 - small * 0.6 - crack * 1.3;
  float stain = sfFbm(q, 4.0, 5, 91.7) * 0.75 + 0.5;
  gl_FragColor = vec4(h, stain, max(big, small * 0.7), crack);
}`;
// Slope, cavity and height from the relief.
const SHAPE = (size: number, tile: number) => /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uRelief;
float at(float x, float y) { return textureLod(uRelief, vUv + vec2(x, y) / ${size.toFixed(1)}, 0.0).x; }
void main() {
  float mm = ${(tile * 1000 * 2 / size).toFixed(6)}, h = at(0.0, 0.0);
  float dx = (at(1.0, 0.0) - at(-1.0, 0.0)) / mm, dy = (at(0.0, 1.0) - at(0.0, -1.0)) / mm, ring = 0.0;
  for (int i = 0; i < 8; i++) { float a = float(i) / 8.0 * 6.2831853, r = i % 2 == 1 ? 4.0 : 9.0; ring += at(cos(a) * r, sin(a) * r); }
  float open = clamp(1.0 - max(ring / 8.0 - h, 0.0) * 0.55, 0.35, 1.0);
  gl_FragColor = vec4(-dx, -dy, open, h);
}`;

/** The surfaces' GLSL for host shaders. tile is the tile's width in metres. */
const SURF = (tile: number) => /* glsl */`
uniform sampler2D sfRelief, sfShape;
struct Surf { vec3 color; float rough; vec3 normal; float ao; float coat; };
vec2 sfHash(vec2 p) { vec3 b = fract(vec3(p.x, p.y, p.x) * vec3(0.1031, 0.103, 0.0973)), a = b + dot(b, b.yzx + 33.33); return fract((a.xx + a.yz) * a.zy); }
// Each face takes the two axes that lie in it. Rounded edges blend three ways.
vec3 sfWeights(vec3 n) { vec3 w = pow(abs(n), vec3(6.0)); return w / (w.x + w.y + w.z); }
vec4 sfTone(vec3 p, vec3 n, float k) {
  vec3 w = sfWeights(n);
  p = p / ${tile.toFixed(3)} * k;
  return texture(sfRelief, p.zy + 0.37) * w.x + texture(sfRelief, p.xz) * w.y + texture(sfRelief, p.xy + 0.71) * w.z;
}
float sfCavity(vec3 p, vec3 n, float k) {
  vec3 w = sfWeights(n);
  p = p / ${tile.toFixed(3)} * k;
  return texture(sfShape, p.zy + 0.37).z * w.x + texture(sfShape, p.xz).z * w.y + texture(sfShape, p.xy + 0.71).z * w.z;
}
// The relief's bend of the surface's own normal.
vec3 sfSlope(vec3 p, vec3 n, float k) {
  vec3 w = sfWeights(n);
  p = p / ${tile.toFixed(3)} * k;
  vec2 X = texture(sfShape, p.zy + 0.37).xy, Y = texture(sfShape, p.xz).xy, Z = texture(sfShape, p.xy + 0.71).xy;
  return vec3(0.0, X.y, X.x) * w.x + vec3(Y.x, 0.0, Y.y) * w.y + vec3(Z.x, Z.y, 0.0) * w.z;
}
// White paint on cast concrete: stains, rain streaks, and grey where it has worn.
Surf sfConcrete(vec3 p, vec3 n, vec3 color, vec3 raw, float k, float wear) {
  vec4 near = sfTone(p, n, 1.0), fine = sfTone(p.yzx, n.yzx, 5.3), wide = sfTone(p + 5.1, n, 0.23);
  float upright = 1.0 - smoothstep(0.3, 0.75, abs(n.y));
  // One stretched read of the stain gives rain its long marks.
  float run = texture(sfRelief, vec2((p.x + p.z) * 0.9, p.y * 0.045) / ${tile.toFixed(3)} * 3.0).y;
  float streak = smoothstep(0.5, 0.95, run) * upright;
  float dirt = clamp((wide.y - 0.35) * 0.5 + (near.y - 0.5) * 0.35, 0.0, 1.0);
  float worn = smoothstep(0.68, 0.78, near.y * 0.45 + wide.y * 0.35 + fine.y * 0.28 + (wear - 0.35) * 0.6);
  vec3 coat = color * (1.0 - dirt * 0.3) * mix(vec3(1.0), vec3(0.74, 0.69, 0.6), streak * 0.55);
  float cut = max(near.z * 0.4, near.w);
  Surf s;
  s.color = mix(coat, raw * (fine.y * 0.5 + 0.75), worn * 0.6) * (1.0 - cut * 0.5);
  s.rough = clamp(0.56 + dirt * 0.25 + worn * 0.22 + (fine.y - 0.5) * 0.14, 0.3, 1.0);
  s.normal = normalize(n + sfSlope(p, n, 1.0) * k * 1.5 + sfSlope(p.yzx, n.yzx, 5.3).zxy * k * 0.5);
  s.ao = sfCavity(p, n, 1.0);
  s.coat = 0.0;
  return s;
}
// Cast pavers on a flat floor: each slab has its own tone, tilt and gloss. side is metres.
Surf sfPavers(vec3 p, vec3 n, vec3 color, float side, float gap, float k) {
  vec2 g = p.xz / side, id = floor(g), f = fract(g) - 0.5;
  vec2 own = sfHash(id + 300.0), two = sfHash(id + 913.0);
  // Each slab takes another part of the tile, a half turn apart.
  vec3 q = vec3(p.x * sign(own.x - 0.5) + own.y * 7.0, p.y, p.z * sign(own.y - 0.5) + own.x * 5.0);
  vec3 turn = vec3(sign(own.x - 0.5), 1.0, sign(own.y - 0.5)), flip = vec3(1.0, 1.0, -1.0);
  vec4 near = sfTone(q, n, 1.0), fine = sfTone(q * flip + 1.7, n, 4.7), wide = sfTone(p + 3.3, n, 0.19);
  // From the slab's edge inward, in metres.
  float edge = (0.5 - max(abs(f.x), abs(f.y))) * side, px = max(fwidth(g.x), fwidth(g.y)) * side;
  float joint = (1.0 - smoothstep(gap - px, gap + px, edge)) * clamp(gap * 2.0 / px, 0.15, 1.0);
  float rim = exp(edge / -0.05);
  // A worn arris: the slab rounds off over its last centimetre.
  float arris = exp(max(edge - gap, 0.0) / -0.008) * clamp(0.02 / px, 0.0, 1.0);
  vec3 outward = abs(f.x) > abs(f.y) ? vec3(sign(f.x), 0.0, 0.0) : vec3(0.0, 0.0, sign(f.y));
  float dirt = clamp((wide.y - 0.35) * 0.75 + (near.y - 0.5) * 0.45 + rim * 0.22, 0.0, 1.0);
  vec3 slab = color * (own.x * 0.2 + 0.88) * mix(vec3(1.0), vec3(1.03, 1.0, 0.95), two.x) * (1.0 - dirt * 0.42)
    * ((fine.y - 0.5) * 0.22 + 1.0) * (1.0 - max(near.z * 0.32, near.w * 0.8));
  vec3 tilt = vec3(two.x - 0.5, 0.0, two.y - 0.5) * 0.02;
  Surf s;
  s.color = mix(slab, vec3(0.1, 0.092, 0.08), joint * 0.85);
  // Foot traffic polishes the middle; dirt and pits stay dull.
  s.rough = clamp(0.46 + own.y * 0.1 + dirt * 0.3 + near.z * 0.2 + (fine.y - 0.5) * 0.18 + joint * 0.3, 0.25, 1.0);
  s.normal = normalize(n + tilt + outward * arris * 0.45 + sfSlope(q, n, 1.0) * turn * k * 1.7 + sfSlope(q * flip + 1.7, n, 4.7) * turn * flip * k * 0.6);
  s.ao = sfCavity(q, n, 1.0) * (1.0 - joint * 0.6);
  s.coat = 0.0;
  return s;
}
// Gloss paint on steel: orange peel, dust on top, chips down to primer.
Surf sfMetal(vec3 p, vec3 n, vec3 color, float chips) {
  vec4 near = sfTone(p, n, 2.1), fine = sfTone(p.zxy, n.zxy, 7.7);
  float chip = smoothstep(0.02, 0.06, near.y * 0.55 + fine.y * 0.45 - (1.02 - chips * 0.6));
  float dust = smoothstep(0.35, 1.0, n.y) * near.y * 0.4 + smoothstep(0.6, 1.0, near.y) * 0.1;
  Surf s;
  s.color = mix(mix(color * (near.y * 0.22 + 0.88), vec3(0.3, 0.27, 0.24), dust), vec3(0.16, 0.09, 0.065) * (fine.y + 0.5), chip);
  s.rough = clamp(0.3 + near.y * 0.14 + dust * 0.5 + chip * 0.45, 0.2, 1.0);
  s.normal = normalize(n + sfSlope(p.zxy, n.zxy, 7.7).yzx * 0.28 + sfSlope(p, n, 2.1) * 0.3);
  s.ao = 1.0;
  s.coat = (1.0 - max(dust, chip)) * 0.8;
  return s;
}
// Satin steel: hand marks and water spots in the gloss.
Surf sfSteel(vec3 p, vec3 n) {
  vec4 near = sfTone(p, n, 3.1), fine = sfTone(p * vec3(1.0, 0.2, 1.0), n, 9.0);
  Surf s;
  s.color = vec3(0.6, 0.6, 0.59) * (near.y * 0.16 + 0.88);
  s.rough = clamp(0.2 + near.y * 0.2 + (fine.y - 0.5) * 0.2 + near.z * 0.12, 0.12, 0.7);
  s.normal = n;
  s.ao = 1.0;
  s.coat = 0.0;
  return s;
}`;

/** Bakes the tiles and returns the surfaces' GLSL and uniforms. tile is the tile's width in metres. */
export function makeSurfacesGL(three: SurfThree, renderer: WebGLRenderer, { size = 1024, tile = 2.4 } = {}) {
  const target = () => new three.WebGLRenderTarget(size, size, {
    type: three.HalfFloatType, depthBuffer: false, wrapS: three.RepeatWrapping, wrapT: three.RepeatWrapping,
    minFilter: three.LinearMipmapLinearFilter, magFilter: three.LinearFilter, generateMipmaps: true, anisotropy: 8,
  });
  const relief = target(), shape = target(), geo = new three.PlaneGeometry(2, 2), flat = new three.Camera();
  const paint = (fs: string, t: Three.WebGLRenderTarget, uniforms = {}) => {
    const m = new three.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
    const q = new three.Mesh(geo, m);
    q.frustumCulled = false;
    renderer.setRenderTarget(t);
    renderer.render(q, flat);
    m.dispose();
  };
  const was = renderer.getRenderTarget();
  paint(RELIEF, relief);
  paint(SHAPE(size, tile), shape, { uRelief: { value: relief.texture } });
  renderer.setRenderTarget(was);
  geo.dispose();
  return {
    tile,
    /** The uniforms of glsl. */
    u: { sfRelief: { value: relief.texture as Texture }, sfShape: { value: shape.texture as Texture } },
    /** Surf, sfTone, sfCavity, sfSlope, sfConcrete, sfPavers, sfMetal and sfSteel. */
    glsl: SURF(tile),
    dispose() { relief.dispose(); shape.dispose(); },
  };
}
export type SurfacesGL = ReturnType<typeof makeSurfacesGL>;

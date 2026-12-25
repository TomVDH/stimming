// Traced reflections for the shared vehicles on WebGL2: one ray a pixel.
// The ray runs through the host's distance field, and past the eight nearest vehicles.
// Each vehicle is a box that wears flat pictures of its own model: the side, the front and the rear.
// Paint, glass and metal send a ray. A rough part, and a ray that hits nothing, keep the plain room.
//
// makeVehicles({ mirror: area }) gives V.boxes. Then the host does this:
//   pastes three functions, then mirrorGLSL(area):
//     float mirMap(vec3 p)                        the distance to the nearest solid, in metres
//     vec3 mirLight(vec3 p, vec3 n, vec3 tone)    the light from p. A tone below 0 is the host's own surface.
//     vec3 mirSoft(vec3 p, vec3 d)                the light from all that lies in direction d, blurred
//   puts mirrorUse('p', 'n') before <lights_fragment_end>, with the point and its normal in the world
//   does so for each material with userData.mirror, and gives it V.boxes.uniforms and uTrace from V.trace
//   calls V.boxes.paint(renderer) once, when all the kinds are made, and again after a lost context
//   calls V.boxes.update() when all the vehicles of a frame stand
import { Color, DataTexture, DoubleSide, FloatType, LinearFilter, Mesh, MeshStandardMaterial, NearestFilter, OrthographicCamera, RedFormat, RGBAFormat, Scene, ShaderMaterial, UnsignedByteType, WebGLRenderTarget } from 'three';
import type { InstancedMesh, WebGLRenderer } from 'three';

/** Where vehicles drive: its corners in x and z, and the heights that part its floors, from low to high. */
export interface MirrorArea { lo: readonly [number, number]; hi: readonly [number, number]; floors: readonly number[] }
// A cell in metres, the vehicles that it lists, and how near a vehicle must be to a cell's middle.
const CELL = 8, NEAR = 8, REACH = 20;
// The most vehicles. A byte holds a vehicle's number, and 0 is none.
const MOST = 250;
// A pantograph stands over this height. It is no part of the box.
const ROOF = 4.4;

// The pictures: one row a kind, with the side, then the front and the rear. In pixels.
const ROW = 64, SIDE = 384, ENDS = 64, SHEET = SIDE + 2 * ENDS, KINDS = 32;

/** One drawn part of a kind. paint: its colour comes from the copy. */
export interface MirrorPart { mesh: InstancedMesh; paint?: boolean }
interface Kind { parts: MirrorPart[]; mid: [number, number, number]; half: [number, number, number] }
/** The box round a kind. */
function shape(parts: MirrorPart[]): Kind {
  const lo = [Infinity, 0, Infinity], hi = [-Infinity, 0, -Infinity];
  for (const { mesh } of parts) {
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > ROOF) continue;
      for (const [k, v] of [[0, p.getX(i)], [1, p.getY(i)], [2, p.getZ(i)]]) { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); }
    }
  }
  const at = (f: (k: number) => number) => [f(0), f(1), f(2)] as [number, number, number];
  return { parts, mid: at(k => (lo[k] + hi[k]) / 2), half: at(k => (hi[k] - lo[k]) / 2) };
}
/** Draws the pictures of all the kinds. Alpha: 0 is empty, 0.5 the part's own colour, 1 the paint of the copy. */
function draw(renderer: WebGLRenderer, to: WebGLRenderTarget, kinds: readonly Kind[]) {
  const was = { target: renderer.getRenderTarget(), auto: renderer.autoClear, color: renderer.getClearColor(new Color()), alpha: renderer.getClearAlpha() };
  renderer.setRenderTarget(to);
  renderer.setClearColor(0, 0);
  renderer.clear();
  renderer.autoClear = false;
  kinds.forEach(({ parts, mid, half }, row) => {
    const s = new Scene(), made: ShaderMaterial[] = [];
    for (const { mesh, paint } of parts) {
      const own = mesh.material as MeshStandardMaterial;
      if (!(own instanceof MeshStandardMaterial)) continue;
      const m = new ShaderMaterial({
        side: DoubleSide, vertexColors: own.vertexColors, uniforms: { tone: { value: paint ? new Color(1, 1, 1) : own.color }, mark: { value: paint ? 1 : 0.5 } },
        vertexShader: `varying vec3 c;
void main() {
  c = vec3(1.0);
#ifdef USE_COLOR
  c = color;
#endif
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
        // The square root keeps the dark colours apart in eight bits.
        fragmentShader: 'varying vec3 c; uniform vec3 tone; uniform float mark; void main() { gl_FragColor = vec4(sqrt(c * tone), mark); }',
      }), copy = new Mesh(mesh.geometry, m);
      copy.frustumCulled = false;
      s.add(copy);
      made.push(m);
    }
    const [x, y, z] = mid, [hx, hy, hz] = half;
    for (const [left, wide, w, dx, dz] of [[0, SIDE, hx, 0, 1], [SIDE, ENDS, hz, 1, 0], [SIDE + ENDS, ENDS, hz, -1, 0]]) {
      const eye = new OrthographicCamera(-w, w, hy, -hy, 0, 4 * hx + 4);
      eye.position.set(x + dx * (hx + 1), y, z + dz * (hz + 1));
      eye.lookAt(x, y, z);
      to.viewport.set(left + 1, row * ROW + 1, wide - 2, ROW - 2);
      renderer.setRenderTarget(to);
      renderer.render(s, eye);
    }
    made.forEach(m => m.dispose());
  });
  renderer.autoClear = was.auto;
  renderer.setClearColor(was.color, was.alpha);
  renderer.setRenderTarget(was.target);
}

/** Keeps every vehicle as a box, and lists the nearest ones for each cell of the area. */
export function makeBoxes({ lo, hi, floors }: MirrorArea) {
  const kinds: Kind[] = [], cols = Math.ceil((hi[0] - lo[0]) / CELL), rows = Math.ceil((hi[1] - lo[1]) / CELL), levels = floors.length + 1;
  const box = new Float32Array(MOST * 12), list = new Uint8Array(cols * NEAR * rows * levels), far = new Float32Array(list.length);
  const sheet = new WebGLRenderTarget(SHEET, ROW * KINDS, { minFilter: LinearFilter, magFilter: LinearFilter });
  const boxes = new DataTexture(box, 3, MOST, RGBAFormat, FloatType), cells = new DataTexture(list, cols * NEAR, rows * levels, RedFormat, UnsignedByteType);
  for (const t of [boxes, cells]) { t.minFilter = t.magFilter = NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; }
  // Puts vehicle id in a cell's list, by its distance.
  function put(at: number, id: number, d: number) {
    let i = at + NEAR - 1;
    if (list[i] && far[i] <= d) return;
    for (; i > at && (!list[i - 1] || far[i - 1] > d); i--) { list[i] = list[i - 1]; far[i] = far[i - 1]; }
    list[i] = id;
    far[i] = d;
  }
  function update() {
    list.fill(0);
    let n = 0;
    for (const [kind, { parts, mid, half }] of kinds.entries()) {
      const { mesh } = parts.find(p => p.paint) ?? parts[0], m = mesh.instanceMatrix.array, c = mesh.instanceColor?.array;
      for (let i = 0; i < mesh.count && n < MOST; i++) {
        const e = i * 16, b = n++ * 12, dx = m[e], dz = m[e + 2];
        const x = m[e] * mid[0] + m[e + 4] * mid[1] + m[e + 8] * mid[2] + m[e + 12], y = m[e + 13] + mid[1], z = m[e + 2] * mid[0] + m[e + 6] * mid[1] + m[e + 10] * mid[2] + m[e + 14];
        box.set([x, y, z, half[0], dx, dz, half[1], half[2]], b);
        for (let k = 0; k < 3; k++) box[b + 8 + k] = c ? c[i * 3 + k] : 1;
        box[b + 11] = kind;
        let level = 0;
        while (level < floors.length && y > floors[level]) level++;
        const wide = REACH + half[0], x0 = Math.max(0, Math.floor((x - wide - lo[0]) / CELL)), x1 = Math.min(cols - 1, Math.floor((x + wide - lo[0]) / CELL));
        const z0 = Math.max(0, Math.floor((z - wide - lo[1]) / CELL)), z1 = Math.min(rows - 1, Math.floor((z + wide - lo[1]) / CELL));
        for (let r = z0; r <= z1; r++) for (let q = x0; q <= x1; q++) {
          // The way from the cell's middle to the box, along it and across it.
          const u = lo[0] + (q + 0.5) * CELL - x, v = lo[1] + (r + 0.5) * CELL - z;
          const a = Math.max(0, Math.abs(u * dx + v * dz) - half[0]), o = Math.max(0, Math.abs(v * dx - u * dz) - half[2]), d = a * a + o * o;
          if (d < REACH * REACH) put(((level * rows + r) * cols + q) * NEAR, n, d);
        }
      }
    }
    boxes.needsUpdate = cells.needsUpdate = true;
  }
  return {
    /** Adds a kind as its parts. They share their places, and the painted part holds the colours of the copies. */
    add(parts: MirrorPart[]) { if (kinds.length < KINDS) kinds.push(shape(parts)); },
    /** Draws the pictures of the kinds. */
    paint(renderer: WebGLRenderer) { draw(renderer, sheet, kinds); },
    update, uniforms: { uBoxes: { value: boxes }, uCells: { value: cells }, uSheet: { value: sheet.texture } },
  };
}
export type Boxes = ReturnType<typeof makeBoxes>;

const n = (v: number) => v.toFixed(2);
/** The function mirrorRay(). reach is the longest ray in metres. */
export const mirrorGLSL = ({ lo, hi, floors }: MirrorArea, { steps = 36, reach = 60 } = {}) => {
  const cols = Math.ceil((hi[0] - lo[0]) / CELL), rows = Math.ceil((hi[1] - lo[1]) / CELL);
  return /* glsl */`
uniform float uTrace;
uniform highp sampler2D uBoxes, uCells, uSheet;
// A picture of a kind at uv: 0 the side, 1 the front, 2 the rear.
vec4 mirrorLook(float kind, int view, vec2 uv) {
  vec2 at = view == 0 ? vec2(0.0, ${SIDE}.0) : vec2(${SIDE}.0 + float(view - 1) * ${ENDS}.0, ${ENDS}.0);
  return textureLod(uSheet, vec2(at.x + 1.5 + uv.x * (at.y - 3.0), kind * ${ROW}.0 + 1.5 + uv.y * ${ROW - 3}.0) / vec2(${SHEET}.0, ${ROW * KINDS}.0), 0.0);
}
// The nearest vehicle on the ray before t. It moves t, and gives the normal and the colour there.
bool mirrorBox(vec3 p, vec3 d, inout float t, inout vec3 n, inout vec3 tone) {
  ivec2 c = clamp(ivec2((p.xz - vec2(${n(lo[0])}, ${n(lo[1])})) / ${n(CELL)}), ivec2(0), ivec2(${cols - 1}, ${rows - 1}));
  int level = ${floors.map(y => `(p.y > ${n(y)} ? 1 : 0)`).join(' + ') || '0'};
  bool hit = false;
  for (int i = 0; i < ${NEAR}; i++) {
    int id = int(texelFetch(uCells, ivec2(c.x * ${NEAR} + i, level * ${rows} + c.y), 0).r * 255.0 + 0.5);
    if (id == 0) break;
    vec4 a = texelFetch(uBoxes, ivec2(0, id - 1), 0), b = texelFetch(uBoxes, ivec2(1, id - 1), 0);
    vec3 o = p - a.xyz, h = vec3(a.w, b.z, b.w);
    // Along the vehicle, up, and across it.
    o = vec3(dot(o.xz, b.xy), o.y, dot(o.xz, vec2(-b.y, b.x)));
    vec3 v = vec3(dot(d.xz, b.xy), d.y, dot(d.xz, vec2(-b.y, b.x)));
    // A vehicle never mirrors itself.
    if (all(lessThan(abs(o), h + 0.4))) continue;
    v = mix(v, vec3(1e-5), lessThan(abs(v), vec3(1e-5)));
    vec3 near = (-sign(v) * h - o) / v, past = (sign(v) * h - o) / v;
    float t0 = max(near.x, max(near.y, near.z)), t1 = min(past.x, min(past.y, past.z));
    if (t0 > t1 || t0 < 0.0 || t0 > t) continue;
    vec3 face = step(vec3(t0 - 1e-4), near) * -sign(v), at = (o + v * t0) / h * 0.5 + 0.5;
    vec4 k = texelFetch(uBoxes, ivec2(2, id - 1), 0), look = vec4(vec3(0.6), 0.5);
    if (abs(face.y) < 0.5) look = abs(face.z) > 0.5 ? mirrorLook(k.w, 0, at.xy) : mirrorLook(k.w, face.x > 0.0 ? 1 : 2, vec2(1.0 - at.z, at.y));
    // Over a bonnet or between two wheels the ray goes on.
    if (look.a < 0.25) continue;
    t = t0;
    hit = true;
    n = normalize(vec3(face.x * b.x - face.z * b.y, face.y, face.x * b.y + face.z * b.x));
    tone = look.rgb * look.rgb * mix(vec3(1.0), k.rgb, smoothstep(0.6, 0.9, look.a));
  }
  return hit;
}
// rgb is the light, and a runs from 1 at a hit to 0 where the ray finds nothing.
vec4 mirrorRay(vec3 p, vec3 d) {
  float end = ${n(reach)}, t = 0.2;
  vec3 n = vec3(0.0, 1.0, 0.0), tone = vec3(-1.0);
  bool hit = mirrorBox(p, d, end, n, tone);
  for (int i = 0; i < ${steps} && t < end; i++) {
    vec3 q = p + d * t;
    float h = mirMap(q);
    if (h < 0.05) {
      const vec2 e = vec2(1.0, -1.0) * 0.25;
      n = normalize(e.xyy * mirMap(q + e.xyy) + e.yyx * mirMap(q + e.yyx) + e.yxy * mirMap(q + e.yxy) + e.xxx * mirMap(q + e.xxx) + vec3(0.0, 1e-5, 0.0));
      tone = vec3(-1.0);
      end = t;
      hit = true;
      break;
    }
    t += max(h, 0.06 + 0.004 * t);
  }
  return hit ? vec4(mirLight(p + d * end, n, tone), 1.0 - smoothstep(${n(reach * 0.6)}, ${n(reach)}, end)) : vec4(0.0);
}
`;
};
/** Puts the ray's light in the place of the room's. */
export const mirrorUse = (p: string, n: string) => /* glsl */`
if (uTrace > 0.0 && material.roughness < 0.6) {
  vec3 mirD = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix), mirP = ${p} + ${n} * 0.25;
  vec4 mirHit = mirrorRay(mirP, mirD);
  mirHit.rgb *= 2.0 * uMirror;
  vec3 mirFar = mirSoft(mirP, mirD) * 2.0 * uMirror;
  radiance = mix(radiance, mix(mirHit.rgb, mirFar, smoothstep(0.1, 0.6, material.roughness)), mirHit.a * uTrace);
  #ifdef USE_CLEARCOAT
  clearcoatRadiance = mix(clearcoatRadiance, mirHit.rgb, mirHit.a * uTrace);
  #endif
}
`;

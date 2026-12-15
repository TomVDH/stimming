// @ts-check
// Megacity near kit: rooms behind glass, by interior mapping.
// One data texture, the room book, holds the state of every window.
// One texel is one room: R kind, G blind, B curtain, A lamp level.
// A tower takes one slot: its faces lie side by side, floors run up.
import { DataTexture, RGBAFormat, UnsignedByteType, NearestFilter, LinearMipmapLinearFilter, Box2, Vector2 } from 'three';

/** The kinds of light in a room. */
export const KIND = Object.freeze({ dark: 0, warm: 1, cool: 2, tv: 3 });

/**
 * @typedef {{ x0: number, y0: number, cols: number, floors: number }} Slot
 * @typedef {{ kind: number, blind: number, curtain: number, level: number }} Room
 */

/**
 * Makes the room book: one RGBA8 texture, `size` texels square.
 * Slots pack in shelves, left to right, then up.
 * @param {number} [size]
 */
export function makeRoomBook(size = 512) {
  const data = new Uint8Array(size * size * 4);
  const texture = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  // Near rooms read texels; far towers read the mips for an average.
  texture.magFilter = NearestFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  let x = 0, y = 0, shelf = 0, lo = size, hi = -1, sent = false;
  const region = new Box2(new Vector2(), new Vector2()), to = new Vector2();
  const book = {
    texture, data, size, dirty: false,
    /** The changed rows, lowest and highest; hi below lo when none. */
    get rows() { return [lo, hi]; },
    /**
     * Marks the row of a byte offset as changed.
     * @param {number} offset An index into `data`.
     */
    mark(offset) {
      const row = Math.floor(offset / (size * 4));
      if (row < lo) lo = row;
      if (row > hi) hi = row;
      book.dirty = true;
    },
    /**
     * Takes a slot for `cols` columns and `floors` floors.
     * @param {number} cols
     * @param {number} floors
     * @returns {Slot}
     */
    alloc(cols, floors) {
      if (cols > size) throw new Error(`rooms: ${cols} columns do not fit a book of ${size}`);
      if (x + cols > size) { x = 0; y += shelf; shelf = 0; }
      if (y + floors > size) throw new Error('rooms: the book is full');
      const slot = { x0: x, y0: y, cols, floors };
      x += cols;
      shelf = Math.max(shelf, floors);
      return slot;
    },
    /**
     * Sets the fields given; the others keep their value.
     * @param {Slot} s
     * @param {number} f
     * @param {number} c
     * @param {Partial<Room>} r Blind, curtain and level run 0 to 1.
     */
    set(s, f, c, r) {
      const i = ((s.y0 + f) * size + s.x0 + c) * 4;
      if (r.kind !== undefined) data[i] = r.kind * 64 | (data[i] & 63);
      if (r.blind !== undefined) data[i + 1] = Math.round(clamp01(r.blind) * 255);
      if (r.curtain !== undefined) data[i + 2] = Math.round(clamp01(r.curtain) * 255);
      if (r.level !== undefined) data[i + 3] = Math.round(clamp01(r.level) * 255);
      book.mark(i);
    },
    /**
     * @param {Slot} s
     * @param {number} f
     * @param {number} c
     * @returns {Room}
     */
    get(s, f, c) {
      const i = ((s.y0 + f) * size + s.x0 + c) * 4;
      return { kind: data[i] >> 6, blind: data[i + 1] / 255, curtain: data[i + 2] / 255, level: data[i + 3] / 255 };
    },
    /**
     * Sends the changed rows to the GPU.
     * Without a renderer, or before the first upload, it sends the whole book.
     * @param {import('three').WebGLRenderer} [renderer]
     */
    flush(renderer) {
      if (!book.dirty) return;
      if (renderer && sent) {
        region.min.set(0, lo);
        region.max.set(size, hi + 1);
        renderer.copyTextureToTexture(texture, texture, region, to.set(0, lo));
      } else {
        texture.needsUpdate = true;
        sent = !!renderer;
      }
      lo = size; hi = -1;
      book.dirty = false;
    },
  };
  return book;
}
const clamp01 = v => Math.min(1, Math.max(0, v));

// The JS twin of the GLSL hash.
const fract = v => v - Math.floor(v);
const hash = (a, b) => fract(Math.sin(a * 41.3 + b * 289.1) * 15731.743);
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/**
 * A TV room's light, 0.7 to 1, as the GLSL `rmTv` gives it.
 * The picture cuts 1.3 times a second and fades over 0.3 s, under the flash guard.
 * @param {number} t Seconds.
 * @param {number} seed
 */
export function tvLevel(t, seed) {
  const s = t * 1.3 + seed * 7, cut = Math.floor(s);
  return 0.7 + 0.3 * (hash(cut, seed) + (hash(cut + 1, seed) - hash(cut, seed)) * smooth(0.6, 1, fract(s)));
}

/** The vertex part: the plane's own position and the view ray, in the plane's frame. */
export const ROOM_VS = /* glsl */`
varying vec3 vRoomP, vRoomV;
`;

// Shared by the near rooms and the far windows.
const ROOM_COMMON = /* glsl */`
uniform sampler2D tRooms;
uniform float uRoomT, uRoomSize;
float rmHash(vec2 p) { return fract(sin(p.x * 41.3 + p.y * 289.1) * 15731.743); }
// The TV's light: soft cuts, 1.3 a second, 0.7 to 1.
float rmTv(float seed) {
  float s = uRoomT * 1.3 + seed * 7.0, cut = floor(s);
  return 0.7 + 0.3 * mix(rmHash(vec2(cut, seed)), rmHash(vec2(cut + 1.0, seed)), smoothstep(0.6, 1.0, fract(s)));
}
// The light colour of a kind, at full level.
// Lamp colour temperatures, 2200 K to 6500 K, in linear light.
vec3 rmKelvin(float i) {
  return i < 0.5 ? vec3(1.0, 0.42, 0.12) : i < 1.5 ? vec3(1.0, 0.53, 0.22) : i < 2.5 ? vec3(1.0, 0.6, 0.3) : i < 3.5 ? vec3(1.0, 0.68, 0.42) : i < 4.5 ? vec3(1.0, 0.77, 0.56) : i < 5.5 ? vec3(1.0, 0.88, 0.78) : vec3(0.86, 0.92, 1.0);
}
// Coloured strips, grow lights and neon: a few rooms in each tower.
vec3 rmAccent(float h) {
  return h < 0.18 ? vec3(0.2, 0.9, 0.85) : h < 0.34 ? vec3(0.9, 0.25, 0.85) : h < 0.5 ? vec3(0.55, 0.3, 1.0) : h < 0.62 ? vec3(1.0, 0.15, 0.12) : h < 0.74 ? vec3(0.3, 1.0, 0.35) : h < 0.87 ? vec3(1.0, 0.3, 0.6) : vec3(0.25, 0.45, 1.0);
}
vec3 rmTint(float kind, float seed) {
  if (kind > 2.5) return mix(vec3(0.25, 0.42, 0.9), vec3(0.6, 0.66, 0.9), rmHash(vec2(floor(uRoomT * 1.3 + seed * 7.0), 4.0))) * rmTv(seed);
  float h = rmHash(vec2(seed, 8.4));
  // Cool rooms: kitchens and work lights, 3500 K to 6500 K.
  if (kind > 1.5) return rmKelvin(h < 0.15 ? 3.0 : h < 0.5 ? 4.0 : h < 0.8 ? 5.0 : 6.0);
  // Warm rooms: most at 2700 K and 3000 K, a few candle-warm or neutral.
  vec3 c = rmKelvin(h < 0.1 ? 0.0 : h < 0.5 ? 1.0 : h < 0.8 ? 2.0 : h < 0.93 ? 3.0 : 4.0);
  // One warm room in fourteen adds a coloured strip or a grow light.
  float a = rmHash(vec2(seed, 31.7));
  return a < 0.07 ? mix(c, rmAccent(rmHash(vec2(seed, 33.1))), 0.75) : c;
}
// One room's texel: kind, blind, curtain, level.
// The low six bits of red hold the room's shape, not its kind.
vec4 rmFetch(vec4 slot, float c, float f) {
  vec4 t = texelFetch(tRooms, ivec2(int(slot.x + c), int(slot.y + f)), 0);
  return vec4(floor(floor(t.r * 255.0 + 0.5) / 64.0), t.gba);
}
// A room's shape: its place in the room, its width in windows, its depth class.
vec3 rmShape(vec4 slot, float c, float f) {
  float r = floor(texelFetch(tRooms, ivec2(int(slot.x + c), int(slot.y + f)), 0).r * 255.0 + 0.5);
  float s = mod(r, 64.0);
  return vec3(mod(s, 4.0), mod(floor(s / 4.0), 4.0) + 1.0, floor(s / 16.0));
}
`;

/**
 * The near room, for `roomPatch`.
 * `rmWindow(p, d, slot, grid)` gives the room light (rgb) and 1 in the glass (a).
 * p and d: the point and the ray in the face's frame, x across, y up, z out.
 * slot: the face's first texel (x, y), its columns and floors.
 * grid: column pitch, glass width, floor height, sill height.
 */
export const ROOM_FS = /* glsl */`
${ROOM_COMMON}
varying vec3 vRoomP, vRoomV;
// A box: 1 inside the rectangle lo to hi.
float rmBox(vec2 p, vec2 lo, vec2 hi) { return step(lo.x, p.x) * step(p.x, hi.x) * step(lo.y, p.y) * step(p.y, hi.y); }
// One furniture shape, in the room's own metres: u across, v up.
float rmFurniture(vec2 p, float kind) {
  if (kind < 0.2) {
    // A sofa: the back, and an arm at each end.
    return max(rmBox(p, vec2(-0.75, 0.0), vec2(0.75, 0.85)), rmBox(vec2(abs(p.x), p.y), vec2(0.75, 0.0), vec2(0.95, 0.62)));
  }
  if (kind < 0.4) {
    // A shelf with gaps between its boards.
    float s = rmBox(p, vec2(0.2, 0.0), vec2(1.0, 1.9));
    float gap = rmBox(vec2(p.x, fract(p.y / 0.42)), vec2(0.26, 0.1), vec2(0.94, 0.85));
    return s * (1.0 - gap * 0.75);
  }
  if (kind < 0.6) {
    // A bed: a low mattress and a headboard.
    return max(rmBox(p, vec2(-0.8, 0.0), vec2(0.8, 0.5)), rmBox(p, vec2(0.7, 0.0), vec2(0.82, 1.05)));
  }
  if (kind < 0.8) {
    // A kitchen: a counter, and cupboards above it.
    return max(rmBox(p, vec2(-1.2, 0.0), vec2(1.2, 0.9)), rmBox(p, vec2(-1.2, 1.45), vec2(1.2, 2.1)));
  }
  // A floor lamp and a chair.
  float lamp = max(rmBox(p, vec2(-0.72, 0.0), vec2(-0.69, 1.45)), rmBox(p, vec2(-0.86 + (p.y - 1.45) * 0.3, 1.45), vec2(-0.55 - (p.y - 1.45) * 0.3, 1.72)));
  float chair = max(rmBox(p, vec2(-0.3, 0.0), vec2(0.35, 0.48)), rmBox(p, vec2(0.22, 0.0), vec2(0.35, 0.95)));
  return max(lamp, chair);
}
// Soft corners: 1 in the open, darker where two surfaces meet.
float rmAo(vec2 a, vec2 lo, vec2 hi) {
  vec2 e = min(a - lo, hi - a);
  return 0.55 + 0.45 * smoothstep(0.0, 0.55, min(e.x, e.y));
}
// One light's share at q on a surface with normal n: Lambert with a soft fall-off.
float rmLamp(vec3 q, vec3 n, vec3 at, float reach) {
  vec3 l = at - q;
  float r2 = dot(l, l);
  return max(dot(n, l * inversesqrt(r2)), 0.0) * reach / (1.0 + r2 * 0.35);
}
// The light in one room, seen through the glass at p, along ray d.
// cx, hw: the room's centre and half width; fx: this window's centre.
// fseed picks this window's furniture; seed picks the room's look.
vec3 rmRoom(vec3 p, vec3 d, float cx, float hw, float floorY, float h, vec4 room, float seed, float depth, float fx, float fseed) {
  float kind = room.x, level = kind > 0.5 ? room.w : 0.0;
  vec3 lo = vec3(cx - hw, floorY, -depth), hi = vec3(cx + hw, floorY + h, 0.0);
  // The exit of the ray from the box: the face it meets first.
  vec3 tx = (mix(lo, hi, step(0.0, d)) - p) / d;
  float t = min(min(tx.x, tx.y), tx.z);
  vec3 q = p + d * t;
  vec3 n = t == tx.x ? vec3(-sign(d.x), 0.0, 0.0) : t == tx.y ? vec3(0.0, -sign(d.y), 0.0) : vec3(0.0, 0.0, 1.0);
  // Paint: five muted tones; an oak floor in planks; a pale ceiling.
  float tone = floor(rmHash(vec2(seed, 3.1)) * 5.0);
  vec3 paint = tone < 1.0 ? vec3(0.62, 0.55, 0.45) : tone < 2.0 ? vec3(0.5, 0.54, 0.47) : tone < 3.0 ? vec3(0.47, 0.5, 0.55) : tone < 4.0 ? vec3(0.72, 0.7, 0.66) : vec3(0.58, 0.48, 0.46);
  vec3 alb;
  float ao;
  if (n.y > 0.5) {
    float plank = floor(q.x / 0.19 + floor(q.z / 1.4) * 0.5);
    alb = vec3(0.36, 0.24, 0.15) * (0.75 + 0.35 * rmHash(vec2(plank, seed)));
    // A rug under the middle of the room.
    vec2 rug = abs(vec2(q.x - cx, q.z + depth * 0.45)) - vec2(hw * 0.6, depth * 0.22);
    if (max(rug.x, rug.y) < 0.0) alb = mix(paint, vec3(0.5, 0.3, 0.25), 0.5) * 0.6;
    ao = rmAo(q.xz, lo.xz, hi.xz);
  } else if (n.y < -0.5) {
    alb = vec3(0.78, 0.76, 0.72);
    ao = rmAo(q.xz, lo.xz, hi.xz);
  } else if (n.z > 0.5) {
    alb = paint;
    ao = rmAo(q.xy, lo.xy, hi.xy);
    // The back wall: a doorway to the hall, and a framed picture.
    float door = rmBox(q.xy, vec2(cx + hw - 1.25, floorY), vec2(cx + hw - 0.35, floorY + 2.05));
    float pic = rmBox(q.xy, vec2(cx - 0.55, floorY + 1.25), vec2(cx + 0.25, floorY + 1.8)) * step(0.4, rmHash(vec2(seed, 11.3)));
    alb = mix(alb, vec3(0.25, 0.2, 0.17) + 0.4 * vec3(rmHash(vec2(seed, 12.0)), rmHash(vec2(seed, 13.0)), rmHash(vec2(seed, 14.0))), pic);
    alb = mix(alb, vec3(0.08), door);
    ao = mix(ao, 1.0, door);
  } else {
    alb = paint * 0.92;
    ao = rmAo(q.zy, lo.zy, hi.zy);
  }
  vec3 tint = rmTint(kind, seed) * (0.55 + 0.45 * rmHash(vec2(seed, 21.7)));
  vec3 lampP = vec3(cx + (rmHash(vec2(seed, 5.3)) - 0.5) * hw, floorY + h - 0.45, -depth * 0.62);
  vec3 light;
  if (kind > 2.5) {
    // The screen sits low by a side wall and throws its light across the room.
    vec3 tv = vec3(cx + hw * 0.55, floorY + 0.9, -depth * 0.6);
    light = tint * (rmLamp(q, n, tv, 1.6) + 0.1);
  } else if (kind > 1.5) {
    // A kitchen strip: even, cool, from the ceiling.
    light = tint * (rmLamp(q, n, vec3(cx, floorY + h - 0.05, -depth * 0.5), 1.2) * 1.3 + 0.35);
  } else {
    // A lamp under its shade: down and out strongly, a soft wash on the ceiling.
    float up = n.y < -0.5 ? 0.5 : 1.0;
    light = tint * (rmLamp(q, n, lampP, 3.2) * up + 0.18);
  }
  // The light that bounces off every wall fills the room a little.
  light += tint * 0.08;
  light *= ao;
  // A dark room still shows the street's faint light near the glass.
  light = mix(vec3(0.03, 0.035, 0.045) * (0.4 + 0.6 * exp(q.z * 0.7)) * ao, light, level);
  vec3 c = alb * light;
  // One piece of furniture stands between the glass and the back wall, lit from the room.
  float zc = -depth * (0.32 + 0.14 * rmHash(vec2(fseed, 7.9)));
  float tc = (zc - p.z) / d.z;
  if (tc < t) {
    vec3 f = p + d * tc;
    vec2 fu = vec2(f.x - fx - (rmHash(vec2(fseed, 9.1)) - 0.5) * 0.6, f.y - floorY);
    float fk = kind > 1.5 && kind < 2.5 ? 0.7 : rmHash(vec2(fseed, 6.6));
    float m = rmFurniture(fu * vec2(sign(rmHash(vec2(fseed, 2.2)) - 0.5), 1.0), fk);
    // Fabric and wood in shadow: the side to the glass faces away from the lamp.
    vec3 fab = mix(vec3(0.22, 0.2, 0.19), vec3(0.32, 0.22, 0.16), rmHash(vec2(seed, 15.5)));
    float rim = smoothstep(0.0, 0.08, m) * (1.0 - smoothstep(0.0, 0.08, rmFurniture((fu + vec2(0.0, 0.05)) * vec2(sign(rmHash(vec2(fseed, 2.2)) - 0.5), 1.0), fk)));
    vec3 lit = mix(vec3(0.03, 0.035, 0.045), tint * 0.22, level) * fab + tint * level * rim * 0.35;
    c = mix(c, lit, m);
  }
  // A warm room's pendant shade: a glowing ball, with a soft halo round it.
  if (kind > 0.5 && kind < 1.5 && level > 0.01) {
    vec3 o = p - lampP;
    float b = dot(o, d), dd = dot(o, o) - b * b, disc = 0.17 * 0.17 - dd;
    if (disc > 0.0 && -b - sqrt(disc) < t) c = mix(c, tint * 2.2, level);
    else if (-b < t) c += tint * level * 0.012 / max(dd, 0.004);
  }
  return c;
}
// The night the glass mirrors, for a ray r in the face's frame (y up).
// Sky above, the city's lit windows at the horizon, the street below.
vec3 rmEnv(vec3 r, vec3 sky) {
  float up = r.y, az = atan(r.x, r.z);
  vec3 c = sky * mix(1.4, 0.35, smoothstep(0.0, 0.45, up));
  // A band of towers: rows of lit windows up to about 12 degrees.
  float band = smoothstep(0.22, 0.0, up) * step(-0.04, up);
  vec2 g = vec2(az * 360.0, up * 200.0), id = floor(g), q = fract(g);
  float tower = step(rmHash(vec2(floor(az * 9.0), 3.3)) * 0.2, up);
  // Soft dots; where a dot is under a pixel, its average glow.
  float px = max(fwidth(g.x), fwidth(g.y));
  float dot1 = smoothstep(0.5, 0.2, length((q - 0.5) * vec2(1.4, 1.0)));
  float lit = step(0.8, rmHash(id)) * mix(dot1, 0.15, smoothstep(0.3, 1.0, px));
  float hue = rmHash(id + 7.1);
  vec3 win = hue < 0.6 ? vec3(1.0, 0.55, 0.25) : hue < 0.85 ? vec3(1.0, 0.75, 0.5) : vec3(0.6, 0.75, 1.0);
  c = mix(c, vec3(0.012, 0.014, 0.02), band * (1.0 - tower)) + win * lit * band * (1.0 - tower) * 1.6;
  // The street: dark, with the sodium glow of its lamps.
  if (up < -0.04) c = vec3(0.02, 0.018, 0.016) + vec3(1.0, 0.5, 0.2) * 0.25 * smoothstep(-0.3, -0.05, up);
  return c;
}
// A pane of glass: its mirrored light (rgb) and its Fresnel share (a).
// Each pane leans a little, so reflections break at every mullion.
vec4 rmGlass(vec3 p, vec3 d, vec4 grid, vec3 sky) {
  vec2 pane = vec2(floor(p.x / grid.x * 2.0), floor(p.y / grid.z));
  vec3 n = normalize(vec3((rmHash(pane) - 0.5) * 0.03, (rmHash(pane + 17.3) - 0.5) * 0.02, 1.0));
  float cosT = clamp(abs(dot(d, n)), 0.0, 1.0);
  float F = 0.04 + 0.96 * pow(1.0 - cosT, 5.0);
  vec3 r = reflect(d, n);
  // The second pane of the unit throws a faint ghost.
  vec3 m = rmEnv(r, sky) + 0.25 * rmEnv(reflect(d, normalize(n + vec3(0.004, 0.003, 0.0))), sky);
  // Dust dulls the mirror near the frame.
  float dust = 1.0 - 0.3 * rmHash(floor(p.xy * 3.0) + pane);
  return vec4(m * F * dust, F);
}
vec4 rmWindow(vec3 p, vec3 d, vec4 slot, vec4 grid) {
  float c = floor(p.x / grid.x), f = floor(p.y / grid.z);
  if (c < 0.0 || f < 0.0 || c >= slot.z || f >= slot.w) return vec4(0.0);
  float cx = (c + 0.5) * grid.x, dx = p.x - cx, yIn = p.y - f * grid.z, top = grid.z - 0.32;
  // The frame and the slab band keep the face's own colour.
  if (abs(dx) > grid.y * 0.5 || yIn < grid.w || yIn > top) return vec4(0.0);
  vec4 room = rmFetch(slot, c, f);
  // A room spans one to four windows; the face's edges end it.
  vec3 sh = rmShape(slot, c, f);
  float c0 = max(c - sh.x, 0.0), c1 = min(c - sh.x + sh.y, slot.z);
  // The room's light comes from its brightest window.
  vec4 lit = room;
  for (int k = 0; k < 4; k++) {
    float cc = c0 + float(k);
    if (cc >= c1) break;
    vec4 o = rmFetch(slot, cc, f);
    if (o.x > 0.5 && o.w > (lit.x > 0.5 ? lit.w : -1.0)) lit = o;
  }
  room.xw = lit.xw;
  float seed = rmHash(vec2(slot.x + c0, slot.y + f)) * 97.0, fseed = rmHash(vec2(slot.x + c, slot.y + f)) * 97.0;
  // Suites run 3 to 8 m deep, by the depth class.
  float depth = 3.0 + sh.z * 1.4 + 0.9 * rmHash(vec2(seed, 1.7));
  vec3 col = rmRoom(vec3(p.x, p.y, 0.0), d, (c0 + c1) * 0.5 * grid.x, (c1 - c0) * 0.5 * grid.x - 0.12, f * grid.z, grid.z - 0.25, room, seed, depth, cx, fseed);
  // A blind from the top, or curtains drawn in from the sides.
  float v = (yIn - grid.w) / (top - grid.w), u = dx / (grid.y * 0.5);
  float cover = max(step(1.0 - room.y, v), step(1.0 - room.z, abs(u)));
  // Cloth glows with the room's light behind it.
  vec3 glow = rmTint(room.x, seed) * (room.x > 0.5 ? room.w : 0.0) * 0.22 + 0.006;
  float fold = room.y > room.z ? 0.85 + 0.15 * step(0.5, fract(yIn * 30.0)) : 0.75 + 0.25 * sin(u * 38.0);
  col = mix(col, glow * fold, cover);
  // A thin mullion splits each pane.
  float mull = 1.0 - step(abs(dx), 0.025);
  return vec4(col * mull, mull);
}
`;

/**
 * The far window: no room, only its light.
 * `rmFarWindow(cell, slot)` gives the light (rgb) and the glass (a).
 * cell: column and floor (floats with the place in the cell), and their pixel footprint.
 */
export const ROOM_FAR = /* glsl */`
${ROOM_COMMON}
// A far room's light with no glass mask: it lights the slab edge above it.
vec3 rmFarLight(vec2 cell, vec4 slot) {
  vec2 id = floor(cell);
  if (id.x < 0.0 || id.y < 0.0 || id.x >= slot.z || id.y >= slot.w) return vec3(0.0);
  vec4 room = rmFetch(slot, id.x, id.y);
  float seed = rmHash(vec2(slot.x + id.x, slot.y + id.y)) * 97.0;
  return rmTint(room.x, seed) * (room.x > 0.5 ? room.w : 0.0) * (0.15 + 0.6 * rmHash(vec2(seed, 21.7)));
}
vec4 rmFarWindow(vec2 cell, vec2 foot, vec4 slot) {
  vec2 id = floor(cell), q = fract(cell);
  if (id.x < 0.0 || id.y < 0.0 || id.x >= slot.z || id.y >= slot.w) return vec4(0.0);
  float w = max(foot.x, foot.y);
  // Glass inside each cell: the slab band and the frame are dark.
  vec2 e = max(vec2(0.04), foot);
  float glass = smoothstep(0.08 - e.x, 0.08 + e.x, q.x) * smoothstep(0.92 + e.x, 0.92 - e.x, q.x) * smoothstep(0.05 - e.y, 0.05 + e.y, q.y) * smoothstep(0.86 + e.y, 0.86 - e.y, q.y);
  vec4 room = rmFetch(slot, id.x, id.y);
  float seed = rmHash(vec2(slot.x + id.x, slot.y + id.y)) * 97.0;
  float lit = room.x > 0.5 ? room.w : 0.0;
  // Blinds and curtains dim a window, not black it.
  vec3 near = rmTint(room.x, seed) * lit * (1.0 - 0.6 * max(room.y, room.z * 0.7)) * (0.15 + 0.6 * rmHash(vec2(seed, 21.7)));
  // Small on the screen, a window blurs into its neighbours' average.
  vec2 uv = (slot.xy + cell) / uRoomSize;
  vec4 avg = textureLod(tRooms, uv, log2(max(w, 1.0)));
  vec3 far = vec3(1.0, 0.64, 0.33) * avg.a * (1.0 - 0.5 * avg.g) * 0.3;
  float k = smoothstep(0.35, 0.9, w);
  return vec4(mix(near * glass, far, k), mix(glass, 0.7, k));
}
`;

/**
 * Puts rooms behind a face's glass.
 * The mesh's own frame is the face's: x across from its left edge, y up from its first floor, z out.
 * @param {import('three').MeshStandardMaterial} mat The glass material.
 * @param {Record<string, { value: any }>} uniforms `tRooms`, `uRoomT`, `uRoomSize`, `uRoomSlot`, `uRoomGrid`, `uSheen`.
 */
export function roomPatch(mat, uniforms) {
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `${ROOM_VS}\nvoid main() {`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRoomP = position;
        vRoomV = position - (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${ROOM_FS}\nuniform vec4 uRoomSlot, uRoomGrid;\nuniform vec3 uSheen;\nvoid main() {`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 rmD = normalize(vRoomV);
        vec4 rmW = rmWindow(vRoomP, rmD, uRoomSlot, uRoomGrid);
        diffuseColor.rgb *= 1.0 - 0.8 * rmW.a;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.1, rmW.a);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec4 rmG = rmGlass(vRoomP, rmD, uRoomGrid, uSheen);
        // Fresnel splits the light: the room through, the night mirrored.
        totalEmissiveRadiance += rmW.rgb * (1.0 - rmG.a) + rmG.rgb * rmW.a;
        // The frames keep a faint sheen of the sky.
        totalEmissiveRadiance += uSheen * pow(1.0 - abs(rmD.z), 4.0) * 0.3 * (1.0 - rmW.a) * (1.0 - roughness);`);
  };
  mat.customProgramCacheKey = () => 'rooms-near-2';
}

/**
 * Lets the rooms light the slabs round them.
 * A soffit takes the room under it; a balcony floor, the room on it.
 * The geometry carries `aRoom`: the column place (smooth along a slab) and floor line in the tower's slot, -1 for none.
 * @param {import('three').MeshStandardMaterial} mat The slab material.
 * @param {Record<string, { value: any }>} uniforms `tRooms`, `uRoomT`, `uRoomSize`, `uRoomSlot` (the tower's whole slot).
 */
export function slabPatch(mat, uniforms) {
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'attribute vec2 aRoom;\nvarying vec2 vSlabRoom;\nvarying float vSlabUp;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSlabRoom = aRoom;\n  vSlabUp = normal.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${ROOM_COMMON}\nuniform vec4 uRoomSlot;\nvarying vec2 vSlabRoom;\nvarying float vSlabUp;\nvoid main() {`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (vSlabRoom.x > -0.5) {
          // Under the slab: the room below. On it: the room above. The edge: a little of both.
          float fl = floor(vSlabRoom.y + 0.5) - (vSlabUp < -0.5 ? 1.0 : 0.0);
          float k = vSlabUp < -0.5 ? 0.32 : vSlabUp > 0.5 ? 0.22 : 0.06;
          // The light eases from one room to the next along the slab.
          float x = vSlabRoom.x - 0.5, c0 = floor(x), w = smoothstep(0.0, 1.0, fract(x));
          if (fl >= 0.0 && fl < uRoomSlot.w) {
            vec3 add = vec3(0.0);
            for (int j = 0; j < 2; j++) {
              float c = clamp(c0 + float(j), 0.0, uRoomSlot.z - 1.0);
              vec4 room = rmFetch(uRoomSlot, c, fl);
              float seed = rmHash(vec2(uRoomSlot.x + c, uRoomSlot.y + fl)) * 97.0;
              float lit = room.x > 0.5 ? room.w : 0.0;
              add += rmTint(room.x, seed) * lit * (1.0 - 0.5 * room.y) * (j == 0 ? 1.0 - w : w);
            }
            totalEmissiveRadiance += diffuseColor.rgb * add * k;
          }
        }`);
  };
  mat.customProgramCacheKey = () => 'rooms-slab-2';
}

/**
 * The uniforms for one face of glass.
 * @param {{ texture: DataTexture, size: number }} book
 * @param {{ value: number }} clock The rooms' time in seconds.
 * @param {import('three').Vector4} slot First texel x, y; columns; floors.
 * @param {import('three').Vector4} grid Column pitch, glass width, floor height, sill.
 * @param {{ value: import('three').Color }} sheen The sky colour the glass mirrors.
 */
export function roomUniforms(book, clock, slot, grid, sheen) {
  return { tRooms: { value: book.texture }, uRoomT: clock, uRoomSize: { value: book.size }, uRoomSlot: { value: slot }, uRoomGrid: { value: grid }, uSheen: sheen };
}

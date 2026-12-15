// @ts-check
// Megacity near kit: rooms behind glass, by interior mapping.
// One data texture, the room book, holds the state of every window.
// One texel is one room: R kind, G blind, B curtain, A lamp level.
// A tower takes one slot: its faces lie side by side, floors run up.
import { DataTexture, RGBAFormat, UnsignedByteType, FloatType, NearestFilter, LinearMipmapLinearFilter, Box2, Vector2 } from 'three';

/**
 * The glass look, one set for every near tower. Dev rows write here.
 * shine: mirror strength; fuzz: blur of what it mirrors; ghost: the second pane;
 * lean: how far panes tilt; dust: dull spots; city: the mirrored windows' light.
 */
export const GLASS = { shine: 1, fuzz: 0.2, ghost: 0.25, lean: 1, dust: 0.3, city: 1 };
const glassU = { uGlassA: { value: [1, 0.2, 0.25, 1] }, uGlassB: { value: [0.3, 1] } };
/** Copies GLASS into the shader uniforms. Call after a change. */
export function glassSync() {
  glassU.uGlassA.value = [GLASS.shine, GLASS.fuzz, GLASS.ghost, GLASS.lean];
  glassU.uGlassB.value = [GLASS.dust, GLASS.city];
}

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
  // The floor plans: per window, its room's left and right edge, depth, owner.
  const plans = new Float32Array(size * size * 4);
  const plan = new DataTexture(plans, size, size, RGBAFormat, FloatType);
  plan.magFilter = plan.minFilter = NearestFilter;
  plan.needsUpdate = true;
  // The TV picture: a dim blue until a toy gives its programmes.
  const tvU = { value: new DataTexture(new Uint8Array([40, 60, 120, 255]), 1, 1, RGBAFormat, UnsignedByteType) };
  tvU.value.needsUpdate = true;
  let x = 0, y = 0, shelf = 0, lo = size, hi = -1, sent = false;
  const region = new Box2(new Vector2(), new Vector2()), to = new Vector2();
  const book = {
    texture, data, size, dirty: false, plan, tvU,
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
     * Writes a tower's floor plans into its slot.
     * @param {Slot} s
     * @param {Float32Array} p Per floor and column: left, right, depth, owner column.
     */
    setPlan(s, p) {
      for (let f = 0; f < s.floors; f++) for (let c = 0; c < s.cols; c++) {
        const i = (f * s.cols + c) * 4, o = ((s.y0 + f) * size + s.x0 + c) * 4;
        plans.set(p.subarray(i, i + 4), o);
        // The owner becomes a column of the book.
        if (p[i + 3] >= 0) plans[o + 3] += s.x0;
      }
      plan.needsUpdate = true;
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
uniform sampler2D tPlan;
uniform sampler2D tTv;
// The face's compass turn: quarter turns of its outward normal from +z.
uniform float uRoomTurn;
${ROOM_COMMON}
varying vec3 vRoomP, vRoomV;
// A box: 1 inside the rectangle lo to hi.
float rmBox(vec2 p, vec2 lo, vec2 hi) { return step(lo.x, p.x) * step(p.x, hi.x) * step(lo.y, p.y) * step(p.y, hi.y); }
float rmDisc(vec2 p, vec2 c, float r) { return step(length(p - c), r); }
// Paints a part over the prop: mask, material, glow.
void rmPut(inout vec3 r, float m, float mat, float g) { if (m > 0.5) r = vec3(1.0, mat, g); }
// One prop's silhouette, in metres: u across, v up from the floor.
// Materials: 0 fabric, 1 wood, 2 leaves, 3 dark metal, 4 white, 5 books and paint.
// Glow: 1 a screen, 2 a TV, 3 an aquarium.
vec3 rmProp(vec2 p, float id) {
  vec3 r = vec3(0.0);
  vec2 a = vec2(abs(p.x), p.y);
  if (id < 0.5) {
    // Sofa.
    rmPut(r, rmBox(p, vec2(-0.85, 0.0), vec2(0.85, 0.82)), 0.0, 0.0);
    rmPut(r, rmBox(a, vec2(0.85, 0.0), vec2(1.0, 0.6)), 0.0, 0.0);
  } else if (id < 1.5) {
    // Sectional with a low chaise end.
    rmPut(r, rmBox(p, vec2(-1.4, 0.0), vec2(1.1, 0.42)), 0.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.4, 0.42), vec2(1.1, 0.8)), 0.0, 0.0);
    rmPut(r, rmBox(p, vec2(1.1, 0.0), vec2(1.25, 0.6)), 0.0, 0.0);
  } else if (id < 2.5) {
    // Armchair and a side table.
    rmPut(r, rmBox(p, vec2(-0.6, 0.0), vec2(0.1, 0.5)), 0.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.55, 0.5), vec2(0.05, 1.0)), 0.0, 0.0);
    rmPut(r, rmBox(p, vec2(0.35, 0.5), vec2(0.8, 0.56)), 1.0, 0.0);
    rmPut(r, rmBox(p, vec2(0.55, 0.0), vec2(0.6, 0.5)), 1.0, 0.0);
  } else if (id < 3.5) {
    // Bed: white bedding, a wooden headboard.
    rmPut(r, rmBox(p, vec2(-1.0, 0.0), vec2(1.0, 0.55)), 4.0, 0.0);
    rmPut(r, rmBox(p, vec2(0.9, 0.0), vec2(1.05, 1.1)), 1.0, 0.0);
  } else if (id < 4.5) {
    // Bunk bed with a ladder.
    rmPut(r, rmBox(a, vec2(0.95, 0.0), vec2(1.02, 1.75)), 1.0, 0.0);
    rmPut(r, rmBox(p, vec2(-1.0, 0.25), vec2(1.0, 0.45)), 0.0, 0.0);
    rmPut(r, rmBox(p, vec2(-1.0, 1.2), vec2(1.0, 1.4)), 0.0, 0.0);
    rmPut(r, rmBox(vec2(p.x, fract(p.y / 0.3) * 0.3), vec2(-0.75, 0.0), vec2(-0.45, 0.04)) * step(p.y, 1.5), 1.0, 0.0);
  } else if (id < 5.5) {
    // Desk and a lit screen.
    rmPut(r, rmBox(p, vec2(-0.7, 0.72), vec2(0.7, 0.76)), 1.0, 0.0);
    rmPut(r, rmBox(a, vec2(0.65, 0.0), vec2(0.7, 0.72)), 1.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.03, 0.76), vec2(0.03, 0.95)), 3.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.3, 0.95), vec2(0.3, 1.3)), 3.0, 1.0);
  } else if (id < 6.5) {
    // Dining table and two chairs.
    rmPut(r, rmBox(p, vec2(-0.8, 0.72), vec2(0.8, 0.77)), 1.0, 0.0);
    rmPut(r, rmBox(a, vec2(0.7, 0.0), vec2(0.75, 0.72)), 1.0, 0.0);
    rmPut(r, rmBox(a, vec2(0.85, 0.45), vec2(1.25, 0.5)), 1.0, 0.0);
    rmPut(r, rmBox(a, vec2(1.2, 0.0), vec2(1.25, 0.95)), 1.0, 0.0);
    rmPut(r, rmBox(a, vec2(0.88, 0.0), vec2(0.91, 0.45)), 1.0, 0.0);
  } else if (id < 7.5) {
    // Kitchen island and two stools.
    rmPut(r, rmBox(p, vec2(-1.0, 0.0), vec2(1.0, 0.92)), 1.0, 0.0);
    rmPut(r, rmBox(p, vec2(-1.05, 0.92), vec2(1.05, 0.97)), 4.0, 0.0);
    rmPut(r, rmBox(vec2(abs(a.x - 0.5), p.y), vec2(0.0, 0.68), vec2(0.18, 0.74)), 3.0, 0.0);
    rmPut(r, rmBox(vec2(abs(a.x - 0.5), p.y), vec2(0.0, 0.0), vec2(0.02, 0.68)), 3.0, 0.0);
  } else if (id < 8.5) {
    // Bookshelf: books of many colours, some rows half full.
    rmPut(r, rmBox(p, vec2(-0.5, 0.0), vec2(0.5, 1.9)), 1.0, 0.0);
    float row = floor(p.y / 0.38), fy = fract(p.y / 0.38), bk = floor(p.x / 0.06);
    float hb = rmHash(vec2(bk, row));
    if (abs(p.x) < 0.45 && fy > 0.1 && p.y < 1.85) r = fy < 0.35 + 0.55 * hb && hb > 0.15 ? vec3(1.0, 5.0 + hb * 0.9, 0.0) : vec3(0.0);
  } else if (id < 9.5) {
    // Plant rack: metal shelves full of plants.
    rmPut(r, rmBox(a, vec2(0.56, 0.0), vec2(0.6, 1.6)), 3.0, 0.0);
    for (int k = 0; k < 3; k++) {
      float y = 0.4 + 0.45 * float(k);
      rmPut(r, rmBox(p, vec2(-0.6, y - 0.03), vec2(0.6, y)), 3.0, 0.0);
      rmPut(r, max(max(rmDisc(p, vec2(-0.35, y + 0.14), 0.14), rmDisc(p, vec2(0.02, y + 0.17), 0.16)), rmDisc(p, vec2(0.36, y + 0.12), 0.12)), 2.0, 0.0);
    }
  } else if (id < 10.5) {
    // A tall plant in a pot.
    rmPut(r, rmBox(p, vec2(-0.02, 0.4), vec2(0.02, 1.0)), 1.0, 0.0);
    rmPut(r, max(max(rmDisc(p, vec2(-0.2, 1.1), 0.22), rmDisc(p, vec2(0.15, 1.3), 0.25)), max(rmDisc(p, vec2(0.0, 1.6), 0.2), rmDisc(p, vec2(0.25, 0.95), 0.15))), 2.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.2, 0.0), vec2(0.2, 0.4)), 1.0, 0.0);
  } else if (id < 11.5) {
    // Wardrobe with two doors.
    rmPut(r, rmBox(p, vec2(-0.8, 0.0), vec2(0.8, 2.1)), 1.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.01, 0.05), vec2(0.01, 2.05)), 3.0, 0.0);
    rmPut(r, rmBox(a, vec2(0.05, 1.0), vec2(0.07, 1.2)), 3.0, 0.0);
  } else if (id < 12.5) {
    // TV console and the screen.
    rmPut(r, rmBox(p, vec2(-0.9, 0.0), vec2(0.9, 0.45)), 1.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.65, 0.75), vec2(0.65, 1.48)), 3.0, 2.0);
    rmPut(r, rmBox(p, vec2(-0.04, 0.45), vec2(0.04, 0.75)), 3.0, 0.0);
  } else if (id < 13.5) {
    // Upright piano and its bench.
    rmPut(r, rmBox(p, vec2(-0.75, 0.0), vec2(0.75, 1.25)), 3.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.7, 0.7), vec2(0.7, 0.76)), 4.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.35, 0.0), vec2(0.35, 0.48)), 3.0, 0.0);
  } else if (id < 14.5) {
    // Exercise bike.
    rmPut(r, rmBox(p, vec2(-0.5, 0.0), vec2(0.5, 0.06)), 3.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.2, 0.0), vec2(-0.14, 0.9)), 3.0, 0.0);
    rmPut(r, rmBox(p, vec2(0.28, 0.3), vec2(0.32, 1.0)), 3.0, 0.0);
    rmPut(r, step(abs(length(p - vec2(0.3, 0.35)) - 0.22), 0.04), 3.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.3, 0.9), vec2(-0.05, 0.96)), 3.0, 0.0);
    rmPut(r, rmBox(p, vec2(0.25, 1.0), vec2(0.45, 1.05)), 3.0, 0.0);
  } else if (id < 15.5) {
    // Easel with a painting.
    float w = 0.3 * (1.0 - p.y / 1.8);
    rmPut(r, step(abs(a.x - w), 0.02) * step(p.y, 1.8), 1.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.4, 0.8), vec2(0.4, 1.5)), 5.0 + rmHash(floor(p * 4.0)) * 0.9, 0.0);
  } else if (id < 16.5) {
    // Aquarium on a stand.
    rmPut(r, rmBox(p, vec2(-0.6, 0.0), vec2(0.6, 0.7)), 1.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.6, 0.7), vec2(0.6, 1.2)), 3.0, 3.0);
  } else if (id < 17.5) {
    // Crib with bars.
    rmPut(r, rmBox(a, vec2(0.68, 0.0), vec2(0.72, 0.95)), 4.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.7, 0.9), vec2(0.7, 0.95)), 4.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.7, 0.3), vec2(0.7, 0.35)), 4.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.7, 0.35), vec2(0.7, 0.9)) * step(fract(p.x / 0.1), 0.25), 4.0, 0.0);
  } else if (id < 18.5) {
    // Drum kit.
    rmPut(r, rmBox(p, vec2(-0.52, 0.0), vec2(-0.49, 1.1)), 3.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.75, 1.1), vec2(-0.25, 1.12)), 3.0, 0.0);
    rmPut(r, rmDisc(p, vec2(0.55, 0.55), 0.15), 3.0, 0.0);
    rmPut(r, max(rmDisc(p, vec2(-0.22, 0.75), 0.12), rmDisc(p, vec2(0.2, 0.78), 0.12)), 3.0, 0.0);
    rmPut(r, rmDisc(p, vec2(0.0, 0.3), 0.3), 4.0, 0.0);
  } else {
    // Kitchen counter, cupboards above.
    rmPut(r, rmBox(p, vec2(-1.3, 0.0), vec2(1.3, 0.9)), 4.0, 0.0);
    rmPut(r, rmBox(p, vec2(-1.3, 1.45), vec2(1.3, 2.1)), 4.0, 0.0);
    rmPut(r, rmBox(vec2(fract(p.x / 0.6 + 0.5), p.y), vec2(0.49, 0.05), vec2(0.51, 0.85)) * rmBox(p, vec2(-1.3, 0.0), vec2(1.3, 0.9)), 3.0, 0.0);
  }
  return r;
}
// A prop material's colour; f picks a fabric or a book colour.
vec3 rmMat(float mat, float f) {
  if (mat > 4.5) {
    float h = fract(mat);
    return h < 0.2 ? vec3(0.4, 0.1, 0.08) : h < 0.4 ? vec3(0.1, 0.15, 0.3) : h < 0.6 ? vec3(0.45, 0.4, 0.3) : h < 0.8 ? vec3(0.12, 0.25, 0.15) : vec3(0.5, 0.45, 0.42);
  }
  if (mat > 3.5) return vec3(0.68, 0.67, 0.64);
  if (mat > 2.5) return vec3(0.04, 0.04, 0.05);
  if (mat > 1.5) return vec3(0.09, 0.2, 0.07);
  if (mat > 0.5) return vec3(0.3, 0.19, 0.11) * (0.8 + 0.4 * f);
  return f < 0.17 ? vec3(0.22, 0.2, 0.19) : f < 0.34 ? vec3(0.3, 0.22, 0.16) : f < 0.5 ? vec3(0.13, 0.17, 0.27) : f < 0.67 ? vec3(0.3, 0.12, 0.09) : f < 0.84 ? vec3(0.19, 0.24, 0.19) : vec3(0.36, 0.34, 0.3);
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
// A cone's share: 1 inside the beam round axis, soft at its edge.
float rmCone(vec3 q, vec3 at, vec3 axis, float w) {
  return mix(0.15, 1.6, smoothstep(1.0 - w, 1.0 - w * 0.4, dot(normalize(q - at), axis)));
}
// The fixture's light on a point q with normal n, before its colour.
// The fixtures: 0 globe, 1 drum, 2 cluster, 3 chandelier, 4 cone, 5 lantern, 6 bare bulb,
// 7 downlights, 8 track, 9 flush, 10 cove, 11 under-cabinet, 12 arc lamp, 13 tripod lamp,
// 14 table lamp, 15 desk lamp, 16 fairy lights, 17 grow light, 18 neon sign.
float rmFixLight(vec3 q, vec3 n, float fx, vec3 L, float cx, float hw, float ceilY, float depth) {
  vec3 down = vec3(0.0, -1.0, 0.0);
  float ceilDim = n.y < -0.5 ? 1.0 : 0.0;
  if (fx < 6.5) {
    // Pendants: the shade decides how much light reaches the ceiling.
    float up = fx < 0.5 ? 0.8 : fx < 1.5 ? 0.3 : fx < 2.5 ? 0.6 : fx < 3.5 ? 0.9 : fx < 4.5 ? 0.12 : fx < 5.5 ? 0.85 : 0.9;
    float reach = fx < 2.5 ? 3.0 : fx < 3.5 ? 3.6 : fx < 4.5 ? 3.4 : fx < 5.5 ? 2.6 : 2.2;
    float k = rmLamp(q, n, L, reach) * mix(1.0, up, ceilDim);
    return fx > 3.5 && fx < 4.5 ? k * rmCone(q, L, down, 0.5) : k;
  }
  if (fx < 7.5) {
    // Two downlights throw pools on the floor and scallops on the walls.
    vec3 a = vec3(cx - hw * 0.5, ceilY - 0.02, -depth * 0.5), b = vec3(cx + hw * 0.5, ceilY - 0.02, -depth * 0.5);
    return (rmLamp(q, n, a, 1.6) * rmCone(q, a, down, 0.35) + rmLamp(q, n, b, 1.6) * rmCone(q, b, down, 0.35)) * (1.0 - 0.8 * ceilDim);
  }
  if (fx < 8.5) {
    // Track spots aim at the back wall.
    vec3 axis = normalize(vec3(0.0, -0.6, -0.8)), at = vec3(cx, ceilY - 0.1, -depth * 0.35);
    return rmLamp(q, n, at, 2.6) * rmCone(q, at, axis, 0.45) * (1.0 - 0.8 * ceilDim);
  }
  if (fx < 9.5) return rmLamp(q, n, vec3(cx, ceilY - 0.05, -depth * 0.5), 2.6) * mix(1.0, 0.25, ceilDim);
  if (fx < 10.5) {
    // A cove strip washes the ceiling from the back wall.
    float wash = ceilDim * 1.4 * exp(-(q.z + depth) * 1.1);
    return rmLamp(q, n, vec3(cx, ceilY - 0.1, -depth + 0.15), 1.6) * 0.6 + wash;
  }
  if (fx < 11.5) {
    vec3 at = vec3(cx, ceilY - 1.1, -depth + 0.3);
    return rmLamp(q, n, at, 1.4) * step(q.y, at.y) + 0.25 * rmLamp(q, n, vec3(cx, ceilY - 0.05, -depth * 0.5), 1.0);
  }
  if (fx < 15.5) {
    // Floor, table and desk lamps sit low: the ceiling gets little.
    float reach = fx < 12.5 ? 2.4 : fx < 13.5 ? 2.2 : fx < 14.5 ? 1.8 : 1.4;
    float k = rmLamp(q, n, L, reach) * mix(1.0, 0.35, ceilDim);
    return fx > 14.5 ? k * rmCone(q, L, down, 0.5) : k;
  }
  if (fx < 16.5) return rmLamp(q, n, L, 1.1);
  if (fx < 17.5) return rmLamp(q, n, L, 1.6) * rmCone(q, L, down, 0.55);
  return rmLamp(q, n, L, 1.2);
}
// The fixture's shape seen at g, metres from its centre L, on a plane facing the glass.
// Returns its glow (x) and its dark parts (y).
vec2 rmFixShape(vec2 g, float fx, float ceilDrop) {
  float cord = step(abs(g.x), 0.008) * step(0.0, g.y) * step(g.y, ceilDrop);
  if (fx < 0.5) return vec2(rmDisc(g, vec2(0.0), 0.17), cord);
  if (fx < 1.5) return vec2(rmBox(g, vec2(-0.28, -0.14), vec2(0.28, 0.14)) * 0.6 + rmBox(g, vec2(-0.27, -0.15), vec2(0.27, -0.12)) * 0.6, cord);
  if (fx < 2.5) return vec2(max(max(rmDisc(g, vec2(-0.2, -0.05), 0.09), rmDisc(g, vec2(0.0, -0.2), 0.09)), rmDisc(g, vec2(0.2, 0.0), 0.09)), max(cord, step(abs(g.y), 0.006) * step(abs(g.x), 0.2)));
  if (fx < 3.5) return vec2(max(rmDisc(vec2(fract(g.x / 0.2 + 0.5) * 0.2 - 0.1, g.y - 0.06), vec2(0.0), 0.045) * step(abs(g.x), 0.42), 0.0), max(cord, rmBox(g, vec2(-0.42, -0.02), vec2(0.42, 0.02))));
  if (fx < 4.5) return vec2(rmBox(g, vec2(-0.2, -0.32), vec2(0.2, -0.29)), max(cord, step(abs(g.x), 0.05 + (-g.y) * 0.6) * step(-0.3, g.y) * step(g.y, 0.0)));
  if (fx < 5.5) return vec2(rmDisc(g, vec2(0.0), 0.3) * 0.7, cord);
  if (fx < 6.5) return vec2(rmDisc(g, vec2(0.0), 0.05) * 2.0, cord);
  // Lamps that stand: a stem to the floor under a shade.
  float stem = step(abs(g.x), 0.012) * step(g.y, 0.0);
  if (fx < 12.5) return vec2(rmBox(g, vec2(-0.2, -0.12), vec2(0.2, 0.08)) * 0.8, max(stem, step(abs(g.y - 0.08 - g.x * 0.0), 0.012) * step(-0.6, g.x) * step(g.x, 0.0)));
  if (fx < 13.5) return vec2(rmBox(g, vec2(-0.18, -0.1), vec2(0.18, 0.14)) * 0.8, step(abs(abs(g.x) - (-g.y) * 0.25), 0.015) * step(g.y, -0.1));
  if (fx < 14.5) return vec2(rmBox(g, vec2(-0.15, -0.08), vec2(0.15, 0.12)) * 0.8, max(stem * step(-0.35, g.y), rmBox(g, vec2(-0.3, -1.05), vec2(0.3, -0.35))));
  return vec2(rmBox(g, vec2(-0.08, -0.02), vec2(0.08, 0.04)), max(step(abs(g.x + g.y * 0.4), 0.012) * step(-0.3, g.y) * step(g.y, 0.0), 0.0));
}
// Furniture: boxes and balls in the room's box, built per pixel.
#define RM_NB 16
vec3 rmB0[RM_NB];
vec3 rmB1[RM_NB];
float rmBM[RM_NB];
int rmNB;
vec4 rmS[4];
float rmSM[4];
int rmNS;
float rmX0, rmX1, rmZ0, rmF, rmCeil;
// A disco ball: its centre, and 1 when the room has one.
vec4 rmDisco;
// How far glass runs along the left and right walls.
vec2 rmGl;
// The TV: its screen's centre z, bottom y, wall side, and 1 when present.
vec4 rmTvA;
void rmBx(float x0, float x1, float y0, float y1, float z0, float z1, float m) {
  if (rmNB >= RM_NB) return;
  // Nothing leaves the room: each box is clipped to its walls.
  vec3 a = vec3(max(min(x0, x1), rmX0), rmF + y0, max(min(z0, z1), rmZ0));
  vec3 b = vec3(min(max(x0, x1), rmX1), rmF + y1, min(max(z0, z1), -0.05));
  // A box clipped to nothing is dropped.
  if (any(greaterThanEqual(a, b))) return;
  rmB0[rmNB] = a;
  rmB1[rmNB] = b;
  rmBM[rmNB] = m;
  rmNB++;
}
// A piece against a side wall, a to b metres out from it.
void rmSide(float s, float a, float b, float y0, float y1, float z0, float z1, float m) {
  if (s < 0.0) rmBx(rmX0 + a, rmX0 + b, y0, y1, z0, z1, m);
  else rmBx(rmX1 - b, rmX1 - a, y0, y1, z0, z1, m);
}
void rmBall(vec3 c, float r, float m) { if (rmNS < 4) { rmS[rmNS] = vec4(c, r); rmSM[rmNS] = m; rmNS++; } }
// A colour round the hue wheel.
vec3 rmHue(float h) { return 0.5 + 0.5 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67))); }
// A statue of a unicorn in diamond, on a stone plinth; it faces along x by s.
void rmUnicorn(float ux, float uz, float s) {
  rmBx(ux - 0.65, ux + 0.65, 0.0, 0.4, uz - 0.32, uz + 0.32, 8.0);
  rmBx(ux - s * 0.45, ux + s * 0.35, 0.95, 1.35, uz - 0.16, uz + 0.16, 11.0);
  for (int k = 0; k < 4; k++) {
    float lx = k < 2 ? 0.23 : -0.35, lz = mod(float(k), 2.0) < 0.5 ? 0.1 : -0.1;
    rmBx(ux + s * (lx - 0.05), ux + s * (lx + 0.05), 0.4, 0.97, uz + lz - 0.05, uz + lz + 0.05, 11.0);
  }
  rmBx(ux + s * 0.25, ux + s * 0.45, 1.25, 1.7, uz - 0.1, uz + 0.1, 11.0);
  rmBx(ux + s * 0.3, ux + s * 0.68, 1.6, 1.82, uz - 0.09, uz + 0.09, 11.0);
  rmBx(ux + s * 0.5, ux + s * 0.54, 1.82, 2.14, uz - 0.02, uz + 0.02, 11.0);
  rmBx(ux - s * 0.55, ux - s * 0.45, 0.85, 1.3, uz - 0.04, uz + 0.04, 11.0);
}
// A box by its foot centre: half widths hx and hz, height hy.
void rmBc(float x, float y, float z, float hx, float hy, float hz, float m) {
  rmBx(x - hx, x + hx, y, y + hy, z - hz, z + hz, m);
}
// One of 33 odd finds, by id, built round x = X and z = Z. hc is the ceiling height.
void rmFind(float id, float X, float Z, float hc) {
  float B = rmZ0 + 0.05;
  if (id < 0.5) {
    // Grand piano, lid up, with a stool.
    rmBc(X, 0.72, Z, 0.62, 0.12, 0.85, 3.0);
    rmBc(X - 0.5, 0.0, Z - 0.7, 0.05, 0.72, 0.05, 3.0);
    rmBc(X + 0.5, 0.0, Z - 0.7, 0.05, 0.72, 0.05, 3.0);
    rmBc(X, 0.0, Z + 0.75, 0.05, 0.72, 0.05, 3.0);
    rmBc(X, 0.7, Z + 1.0, 0.5, 0.04, 0.15, 4.0);
    rmBc(X - 0.5, 0.84, Z, 0.03, 0.45, 0.7, 3.0);
    rmBc(X, 0.0, Z + 1.35, 0.2, 0.45, 0.15, 1.0);
  } else if (id < 1.5) {
    // Telescope on a tripod, aimed out of the glass.
    float g = -0.7;
    rmBc(X - 0.22, 0.0, g + 0.12, 0.02, 1.1, 0.02, 3.0);
    rmBc(X + 0.22, 0.0, g + 0.12, 0.02, 1.1, 0.02, 3.0);
    rmBc(X, 0.0, g - 0.2, 0.02, 1.1, 0.02, 3.0);
    rmBc(X, 1.05, g, 0.04, 0.12, 0.04, 3.0);
    rmBc(X, 1.14, g, 0.07, 0.12, 0.5, 20.0);
  } else if (id < 2.5) {
    // Aquarium with glowing water and two fish.
    rmBc(X, 0.0, Z, 0.7, 0.6, 0.35, 1.0);
    rmBc(X, 0.6, Z, 0.65, 0.8, 0.3, 14.0);
    rmBc(X, 1.4, Z, 0.68, 0.05, 0.33, 3.0);
    rmBc(X - 0.2, 1.0, Z + 0.31, 0.08, 0.05, 0.01, 19.0);
    rmBc(X + 0.25, 0.8, Z + 0.31, 0.06, 0.04, 0.01, 17.0);
  } else if (id < 3.5) {
    // Suit of armour holding a spear.
    rmBc(X - 0.1, 0.0, Z, 0.07, 0.12, 0.1, 20.0);
    rmBc(X + 0.1, 0.0, Z, 0.07, 0.12, 0.1, 20.0);
    rmBc(X - 0.1, 0.12, Z, 0.06, 0.6, 0.07, 20.0);
    rmBc(X + 0.1, 0.12, Z, 0.06, 0.6, 0.07, 20.0);
    rmBc(X, 0.72, Z, 0.22, 0.7, 0.13, 20.0);
    rmBc(X - 0.3, 0.78, Z, 0.05, 0.55, 0.06, 20.0);
    rmBc(X + 0.3, 0.78, Z, 0.05, 0.55, 0.06, 20.0);
    rmBc(X, 1.66, Z, 0.02, 0.12, 0.06, 19.0);
    rmBc(X + 0.45, 0.0, Z, 0.015, 1.9, 0.015, 1.0);
    rmBc(X + 0.45, 1.9, Z, 0.03, 0.12, 0.03, 20.0);
    rmBall(vec3(X, rmF + 1.55, Z), 0.13, 20.0);
  } else if (id < 4.5) {
    // Giant teddy bear in a bow.
    rmBall(vec3(X, rmF + 0.45, Z), 0.45, 18.0);
    rmBall(vec3(X, rmF + 1.05, Z + 0.05), 0.3, 18.0);
    rmBall(vec3(X, rmF + 1.02, Z + 0.34), 0.07, 3.0);
    rmBc(X - 0.2, 1.28, Z, 0.08, 0.12, 0.06, 18.0);
    rmBc(X + 0.2, 1.28, Z, 0.08, 0.12, 0.06, 18.0);
    rmBc(X - 0.5, 0.3, Z + 0.05, 0.1, 0.4, 0.12, 18.0);
    rmBc(X + 0.5, 0.3, Z + 0.05, 0.1, 0.4, 0.12, 18.0);
    rmBc(X - 0.25, 0.0, Z + 0.3, 0.14, 0.15, 0.2, 18.0);
    rmBc(X + 0.25, 0.0, Z + 0.3, 0.14, 0.15, 0.2, 18.0);
    rmBc(X, 0.7, Z + 0.38, 0.18, 0.08, 0.03, 19.0);
  } else if (id < 5.5) {
    // Arcade cabinet with a lit screen.
    rmBc(X, 0.0, Z, 0.35, 1.75, 0.4, 3.0);
    rmBc(X, 1.0, Z + 0.4, 0.27, 0.4, 0.02, 15.0);
    rmBc(X, 0.85, Z + 0.4, 0.3, 0.05, 0.08, 19.0);
    rmBc(X - 0.1, 0.9, Z + 0.42, 0.015, 0.1, 0.015, 3.0);
    rmBc(X + 0.12, 0.9, Z + 0.42, 0.03, 0.02, 0.03, 17.0);
    rmBc(X, 1.45, Z + 0.4, 0.3, 0.15, 0.02, 23.0);
  } else if (id < 6.5) {
    // Pinball machine with a lit field and back box.
    rmBc(X, 0.7, Z, 0.35, 0.12, 0.7, 19.0);
    rmBc(X, 0.82, Z, 0.32, 0.01, 0.65, 15.0);
    rmBc(X, 0.82, Z - 0.65, 0.35, 0.7, 0.05, 15.0);
    rmBc(X - 0.1, 0.83, Z + 0.45, 0.07, 0.03, 0.02, 13.0);
    rmBc(X + 0.1, 0.83, Z + 0.45, 0.07, 0.03, 0.02, 13.0);
    rmBc(X - 0.3, 0.0, Z - 0.6, 0.03, 0.7, 0.03, 20.0);
    rmBc(X + 0.3, 0.0, Z - 0.6, 0.03, 0.7, 0.03, 20.0);
    rmBc(X - 0.3, 0.0, Z + 0.6, 0.03, 0.7, 0.03, 20.0);
    rmBc(X + 0.3, 0.0, Z + 0.6, 0.03, 0.7, 0.03, 20.0);
  } else if (id < 7.5) {
    // Drum kit: kick, snare, two toms, two gold cymbals, stool.
    rmBc(X, 0.05, Z, 0.3, 0.55, 0.25, 19.0);
    rmBc(X - 0.5, 0.55, Z + 0.5, 0.15, 0.2, 0.15, 4.0);
    rmBc(X - 0.5, 0.0, Z + 0.5, 0.01, 0.55, 0.01, 20.0);
    rmBc(X - 0.2, 0.6, Z - 0.2, 0.15, 0.18, 0.15, 19.0);
    rmBc(X + 0.2, 0.6, Z - 0.2, 0.15, 0.18, 0.15, 19.0);
    rmBc(X - 0.6, 1.1, Z - 0.2, 0.18, 0.015, 0.18, 13.0);
    rmBc(X + 0.6, 1.15, Z - 0.1, 0.2, 0.015, 0.2, 13.0);
    rmBc(X - 0.6, 0.0, Z - 0.2, 0.01, 1.1, 0.01, 20.0);
    rmBc(X + 0.6, 0.0, Z - 0.1, 0.01, 1.15, 0.01, 20.0);
    rmBc(X, 0.0, Z + 0.8, 0.15, 0.45, 0.15, 3.0);
  } else if (id < 8.5) {
    // Concert harp with five gold strings.
    rmBc(X, 0.0, Z, 0.35, 0.08, 0.15, 1.0);
    rmBc(X - 0.3, 0.08, Z, 0.03, 1.6, 0.03, 13.0);
    rmBc(X + 0.3, 0.08, Z, 0.05, 1.0, 0.05, 1.0);
    for (int k = 0; k < 5; k++) rmBc(X - 0.2 + 0.1 * float(k), 0.12, Z, 0.006, 1.4 - 0.2 * float(k), 0.006, 13.0);
  } else if (id < 9.5) {
    // Bonsai on a stone plinth.
    rmBc(X, 0.0, Z, 0.25, 0.9, 0.25, 8.0);
    rmBc(X, 0.9, Z, 0.15, 0.08, 0.15, 7.0);
    rmBc(X, 0.98, Z, 0.025, 0.22, 0.025, 1.0);
    rmBall(vec3(X, rmF + 1.3, Z), 0.2, 2.0);
    rmBall(vec3(X + 0.15, rmF + 1.22, Z), 0.13, 2.0);
    rmBall(vec3(X - 0.14, rmF + 1.2, Z + 0.04), 0.12, 2.0);
  } else if (id < 10.5) {
    // Totem of five stacked boxes with wings and a face.
    rmBc(X, 0.0, Z, 0.3, 0.4, 0.3, 1.0);
    rmBc(X, 0.4, Z, 0.26, 0.4, 0.26, 19.0);
    rmBc(X, 0.8, Z, 0.3, 0.4, 0.3, 17.0);
    rmBc(X, 1.2, Z, 0.26, 0.4, 0.26, 16.0);
    rmBc(X, 1.6, Z, 0.3, 0.4, 0.3, 1.0);
    rmBc(X, 0.95, Z, 0.6, 0.08, 0.08, 19.0);
    rmBc(X - 0.12, 1.75, Z + 0.3, 0.05, 0.06, 0.01, 3.0);
    rmBc(X + 0.12, 1.75, Z + 0.3, 0.05, 0.06, 0.01, 3.0);
    rmBc(X, 1.62, Z + 0.3, 0.1, 0.03, 0.01, 19.0);
  } else if (id < 11.5) {
    // Pyramid of gold bars, two deep.
    for (int j = 0; j < 2; j++) {
      float zz = Z + (float(j) - 0.5) * 0.26;
      for (int r = 0; r < 3; r++) {
        float n = 3.0 - float(r);
        for (int c = 0; c < 3; c++) {
          if (float(c) >= n) continue;
          rmBc(X + (float(c) - (n - 1.0) * 0.5) * 0.46, 0.13 * float(r), zz, 0.22, 0.12, 0.12, 13.0);
        }
      }
    }
  } else if (id < 12.5) {
    // Life-size cardboard cut-out of a person.
    rmBc(X, 0.8, Z, 0.22, 0.7, 0.015, 25.0);
    rmBc(X, 0.0, Z, 0.15, 0.8, 0.015, 25.0);
    rmBc(X, 1.5, Z, 0.1, 0.2, 0.015, 25.0);
    rmBc(X - 0.31, 0.85, Z, 0.07, 0.55, 0.015, 25.0);
    rmBc(X + 0.31, 0.85, Z, 0.07, 0.55, 0.015, 25.0);
    rmBc(X, 0.0, Z - 0.2, 0.12, 0.9, 0.01, 25.0);
  } else if (id < 13.5) {
    // Giant rubber duck.
    rmBall(vec3(X, rmF + 0.5, Z - 0.05), 0.5, 17.0);
    rmBall(vec3(X, rmF + 1.15, Z + 0.2), 0.3, 17.0);
    rmBc(X, 0.98, Z + 0.45, 0.14, 0.07, 0.12, 19.0);
    rmBc(X, 0.55, Z - 0.55, 0.08, 0.25, 0.1, 17.0);
    rmBc(X - 0.13, 1.2, Z + 0.47, 0.03, 0.05, 0.02, 3.0);
    rmBc(X + 0.13, 1.2, Z + 0.47, 0.03, 0.05, 0.02, 3.0);
  } else if (id < 14.5) {
    // Neon flamingo sign on the back wall.
    rmBc(X, 1.0, B, 0.28, 0.14, 0.03, 23.0);
    rmBc(X + 0.22, 1.0, B, 0.03, 0.7, 0.03, 23.0);
    rmBc(X + 0.27, 1.64, B, 0.09, 0.06, 0.03, 23.0);
    rmBc(X + 0.38, 1.58, B, 0.04, 0.05, 0.03, 23.0);
    rmBc(X - 0.05, 0.0, B, 0.015, 1.0, 0.03, 23.0);
    rmBc(X + 0.1, 0.3, B, 0.015, 0.7, 0.03, 23.0);
    rmBc(X - 0.35, 1.05, B, 0.1, 0.1, 0.03, 23.0);
  } else if (id < 15.5) {
    // Lava lamp as tall as a person.
    rmBc(X, 0.0, Z, 0.3, 0.35, 0.3, 3.0);
    rmBc(X, 0.35, Z, 0.2, 1.2, 0.2, 24.0);
    rmBc(X, 1.55, Z, 0.12, 0.15, 0.12, 3.0);
  } else if (id < 16.5) {
    // Popcorn machine on wheels.
    rmBc(X, 0.12, Z, 0.3, 0.7, 0.25, 19.0);
    rmBc(X, 0.82, Z, 0.28, 0.55, 0.23, 28.0);
    rmBc(X, 1.37, Z, 0.32, 0.12, 0.27, 19.0);
    rmBc(X, 1.49, Z, 0.04, 0.1, 0.04, 13.0);
    rmBc(X - 0.28, 0.0, Z + 0.2, 0.03, 0.12, 0.1, 3.0);
    rmBc(X + 0.28, 0.0, Z + 0.2, 0.03, 0.12, 0.1, 3.0);
  } else if (id < 17.5) {
    // Jukebox with RGB stripes.
    rmBc(X, 0.0, Z, 0.4, 1.5, 0.25, 1.0);
    rmBc(X, 1.5, Z, 0.3, 0.15, 0.22, 1.0);
    rmBc(X, 0.7, Z + 0.25, 0.3, 0.6, 0.02, 10.0);
    rmBc(X, 1.45, Z + 0.25, 0.3, 0.15, 0.02, 10.0);
    rmBc(X, 0.2, Z + 0.25, 0.25, 0.2, 0.02, 13.0);
    rmBc(X - 0.4, 0.2, Z, 0.02, 1.2, 0.2, 10.0);
    rmBc(X + 0.4, 0.2, Z, 0.02, 1.2, 0.2, 10.0);
  } else if (id < 18.5) {
    // Hot tub with glowing water and steps.
    rmBc(X, 0.0, Z, 0.85, 0.65, 0.85, 1.0);
    rmBc(X, 0.65, Z, 0.75, 0.05, 0.75, 14.0);
    rmBc(X, 0.65, Z + 0.8, 0.85, 0.08, 0.05, 1.0);
    rmBc(X, 0.65, Z - 0.8, 0.85, 0.08, 0.05, 1.0);
    rmBc(X - 0.8, 0.65, Z, 0.05, 0.08, 0.85, 1.0);
    rmBc(X + 0.8, 0.65, Z, 0.05, 0.08, 0.85, 1.0);
    rmBc(X, 0.0, Z + 1.0, 0.4, 0.3, 0.15, 1.0);
  } else if (id < 19.5) {
    // Pool table with green felt and three balls.
    rmBc(X, 0.75, Z, 0.55, 0.12, 1.0, 1.0);
    rmBc(X, 0.87, Z, 0.47, 0.02, 0.92, 16.0);
    rmBc(X - 0.51, 0.87, Z, 0.05, 0.07, 0.98, 1.0);
    rmBc(X + 0.51, 0.87, Z, 0.05, 0.07, 0.98, 1.0);
    rmBc(X, 0.87, Z - 0.95, 0.5, 0.07, 0.05, 1.0);
    rmBc(X, 0.87, Z + 0.95, 0.5, 0.07, 0.05, 1.0);
    rmBc(X - 0.42, 0.0, Z - 0.85, 0.07, 0.75, 0.07, 1.0);
    rmBc(X + 0.42, 0.0, Z - 0.85, 0.07, 0.75, 0.07, 1.0);
    rmBc(X - 0.42, 0.0, Z + 0.85, 0.07, 0.75, 0.07, 1.0);
    rmBc(X + 0.42, 0.0, Z + 0.85, 0.07, 0.75, 0.07, 1.0);
    rmBall(vec3(X - 0.1, rmF + 0.92, Z - 0.4), 0.045, 19.0);
    rmBall(vec3(X + 0.05, rmF + 0.92, Z - 0.5), 0.045, 17.0);
    rmBall(vec3(X, rmF + 0.92, Z + 0.4), 0.045, 4.0);
  } else if (id < 20.5) {
    // Ping-pong table with a net, ball and paddle.
    rmBc(X, 0.72, Z, 0.6, 0.03, 0.9, 16.0);
    rmBc(X, 0.75, Z, 0.65, 0.14, 0.008, 4.0);
    rmBc(X - 0.5, 0.0, Z - 0.8, 0.03, 0.72, 0.03, 20.0);
    rmBc(X + 0.5, 0.0, Z - 0.8, 0.03, 0.72, 0.03, 20.0);
    rmBc(X - 0.5, 0.0, Z + 0.8, 0.03, 0.72, 0.03, 20.0);
    rmBc(X + 0.5, 0.0, Z + 0.8, 0.03, 0.72, 0.03, 20.0);
    rmBc(X - 0.3, 0.75, Z + 0.5, 0.08, 0.01, 0.08, 19.0);
    rmBall(vec3(X + 0.2, rmF + 0.8, Z + 0.4), 0.03, 4.0);
  } else if (id < 21.5) {
    // Rowing machine with a lit display.
    rmBc(X, 0.2, Z, 0.04, 0.05, 0.9, 20.0);
    rmBc(X, 0.25, Z + 0.2, 0.1, 0.06, 0.1, 3.0);
    rmBc(X, 0.0, Z - 0.8, 0.2, 0.4, 0.18, 3.0);
    rmBc(X, 0.45, Z - 0.6, 0.18, 0.02, 0.02, 20.0);
    rmBc(X - 0.12, 0.2, Z - 0.5, 0.07, 0.03, 0.12, 3.0);
    rmBc(X + 0.12, 0.2, Z - 0.5, 0.07, 0.03, 0.12, 3.0);
    rmBc(X, 0.0, Z - 0.8, 0.25, 0.1, 0.05, 3.0);
    rmBc(X, 0.0, Z + 0.8, 0.25, 0.1, 0.05, 3.0);
    rmBc(X, 0.7, Z - 0.85, 0.1, 0.1, 0.02, 6.0);
  } else if (id < 22.5) {
    // Canoe hung from the ceiling on two ropes, a paddle below.
    float cz = rmZ0 + 0.2;
    rmBc(X, 1.55, cz, 0.7, 0.06, 0.1, 1.0);
    rmBc(X, 1.61, cz, 0.9, 0.06, 0.18, 19.0);
    rmBc(X, 1.67, cz, 1.05, 0.06, 0.25, 19.0);
    rmBc(X, 1.73, cz, 0.95, 0.03, 0.2, 1.0);
    rmBc(X - 0.4, 1.76, cz, 0.01, hc - 1.76, 0.01, 3.0);
    rmBc(X + 0.4, 1.76, cz, 0.01, hc - 1.76, 0.01, 3.0);
    rmBc(X + 1.0, 0.0, rmZ0 + 0.1, 0.02, 1.5, 0.02, 1.0);
    rmBc(X + 1.0, 0.0, rmZ0 + 0.1, 0.07, 0.4, 0.015, 1.0);
  } else if (id < 23.5) {
    // Vintage motorbike with a red tank and a lit lamp.
    rmBc(X, 0.0, Z - 0.6, 0.06, 0.65, 0.33, 3.0);
    rmBc(X, 0.0, Z + 0.6, 0.06, 0.65, 0.33, 3.0);
    rmBc(X, 0.5, Z - 0.1, 0.12, 0.2, 0.3, 19.0);
    rmBc(X, 0.65, Z - 0.5, 0.1, 0.08, 0.3, 3.0);
    rmBc(X, 0.0, Z, 0.1, 0.25, 0.2, 20.0);
    rmBc(X, 0.3, Z + 0.55, 0.03, 0.6, 0.03, 20.0);
    rmBc(X, 0.95, Z + 0.5, 0.35, 0.03, 0.03, 20.0);
    rmBc(X, 0.82, Z + 0.62, 0.07, 0.08, 0.03, 28.0);
    rmBc(X + 0.14, 0.2, Z - 0.3, 0.03, 0.1, 0.5, 20.0);
  } else if (id < 24.5) {
    // Stuffed giraffe: the neck goes up through the ceiling.
    rmBc(X, 0.85, Z, 0.28, 0.5, 0.6, 26.0);
    rmBc(X - 0.2, 0.0, Z - 0.45, 0.05, 0.85, 0.05, 26.0);
    rmBc(X + 0.2, 0.0, Z - 0.45, 0.05, 0.85, 0.05, 26.0);
    rmBc(X - 0.2, 0.0, Z + 0.45, 0.05, 0.85, 0.05, 26.0);
    rmBc(X + 0.2, 0.0, Z + 0.45, 0.05, 0.85, 0.05, 26.0);
    rmBc(X, 1.2, Z + 0.5, 0.1, hc - 1.2, 0.1, 26.0);
    rmBc(X, 0.9, Z - 0.65, 0.02, 0.4, 0.02, 3.0);
  } else if (id < 25.5) {
    // Robot with glowing eyes and a blinking chest.
    rmBc(X - 0.15, 0.0, Z, 0.07, 0.6, 0.07, 20.0);
    rmBc(X + 0.15, 0.0, Z, 0.07, 0.6, 0.07, 20.0);
    rmBc(X, 0.6, Z, 0.3, 0.7, 0.2, 20.0);
    rmBc(X, 1.3, Z, 0.2, 0.3, 0.15, 20.0);
    rmBc(X - 0.1, 1.42, Z + 0.15, 0.04, 0.04, 0.01, 15.0);
    rmBc(X + 0.1, 1.42, Z + 0.15, 0.04, 0.04, 0.01, 15.0);
    rmBc(X, 0.9, Z + 0.2, 0.15, 0.2, 0.01, 22.0);
    rmBc(X - 0.4, 0.7, Z, 0.06, 0.6, 0.07, 20.0);
    rmBc(X + 0.4, 0.7, Z, 0.06, 0.6, 0.07, 20.0);
    rmBc(X, 1.6, Z, 0.01, 0.2, 0.01, 3.0);
    rmBall(vec3(X, rmF + 1.85, Z), 0.05, 21.0);
  } else if (id < 26.5) {
    // Pyramid of cans: four rows.
    for (int r = 0; r < 4; r++) {
      float n = 4.0 - float(r);
      for (int c = 0; c < 4; c++) {
        if (float(c) >= n) continue;
        rmBc(X + (float(c) - (n - 1.0) * 0.5) * 0.27, 0.2 * float(r), Z, 0.12, 0.2, 0.12, mod(float(r), 2.0) < 0.5 ? 19.0 : 4.0);
      }
    }
  } else if (id < 27.5) {
    // Ball pit: a low tub of colour with three big balls.
    rmBc(X - 0.8, 0.0, Z, 0.06, 0.4, 0.8, 19.0);
    rmBc(X + 0.8, 0.0, Z, 0.06, 0.4, 0.8, 19.0);
    rmBc(X, 0.0, Z - 0.8, 0.8, 0.4, 0.06, 19.0);
    rmBc(X, 0.0, Z + 0.8, 0.8, 0.4, 0.06, 19.0);
    rmBc(X, 0.0, Z, 0.75, 0.36, 0.75, 29.0);
    rmBall(vec3(X - 0.3, rmF + 0.54, Z - 0.2), 0.2, 19.0);
    rmBall(vec3(X + 0.3, rmF + 0.54, Z + 0.3), 0.2, 17.0);
    rmBall(vec3(X + 0.1, rmF + 0.54, Z - 0.35), 0.2, 16.0);
  } else if (id < 28.5) {
    // Easel with a canvas and three patches of paint.
    rmBc(X - 0.3, 0.0, Z, 0.02, 1.6, 0.02, 1.0);
    rmBc(X + 0.3, 0.0, Z, 0.02, 1.6, 0.02, 1.0);
    rmBc(X, 0.0, Z - 0.3, 0.02, 1.4, 0.02, 1.0);
    rmBc(X, 0.7, Z + 0.03, 0.4, 0.7, 0.015, 4.0);
    rmBc(X - 0.1, 1.1, Z + 0.05, 0.18, 0.2, 0.005, 19.0);
    rmBc(X + 0.15, 0.9, Z + 0.05, 0.12, 0.15, 0.005, 17.0);
    rmBc(X - 0.05, 0.8, Z + 0.05, 0.2, 0.08, 0.005, 16.0);
    rmBc(X, 0.5, Z + 0.1, 0.35, 0.02, 0.08, 1.0);
  } else if (id < 29.5) {
    // Massive globe on a pole.
    rmBc(X, 0.0, Z, 0.25, 0.06, 0.25, 1.0);
    rmBc(X, 0.06, Z, 0.03, 0.9, 0.03, 1.0);
    rmBall(vec3(X, rmF + 1.3, Z), 0.45, 27.0);
  } else if (id < 30.5) {
    // A glowing crystal cluster on a plinth.
    rmBc(X, 0.0, Z, 0.3, 0.95, 0.3, 8.0);
    rmBc(X, 0.95, Z, 0.13, 0.55, 0.13, 21.0);
    rmBc(X - 0.17, 0.95, Z + 0.02, 0.07, 0.32, 0.07, 21.0);
    rmBc(X + 0.17, 0.95, Z - 0.02, 0.07, 0.38, 0.07, 21.0);
    rmBc(X, 1.5, Z, 0.07, 0.15, 0.07, 21.0);
  } else if (id < 31.5) {
    // Three server racks with blinking lights.
    rmBc(X - 0.65, 0.0, Z, 0.3, 2.0, 0.4, 22.0);
    rmBc(X, 0.0, Z, 0.3, 2.0, 0.4, 22.0);
    rmBc(X + 0.65, 0.0, Z, 0.3, 2.0, 0.4, 22.0);
  } else {
    // A ginger cat asleep on a cushion.
    rmBc(X, 0.0, Z, 0.4, 0.08, 0.35, 0.0);
    rmBall(vec3(X, rmF + 0.2, Z), 0.2, 30.0);
    rmBall(vec3(X + 0.24, rmF + 0.15, Z + 0.1), 0.11, 30.0);
    rmBall(vec3(X - 0.2, rmF + 0.12, Z + 0.15), 0.08, 30.0);
    rmBc(X + 0.2, 0.24, Z + 0.1, 0.02, 0.06, 0.02, 30.0);
    rmBc(X + 0.29, 0.24, Z + 0.1, 0.02, 0.06, 0.02, 30.0);
  }
}
// A plant: a pot and a crown of leaves.
void rmPlant(float x, float z, float tall) {
  rmBx(x - 0.18, x + 0.18, 0.0, 0.35 + tall * 0.15, z - 0.18, z + 0.18, 7.0);
  rmBall(vec3(x, rmF + 0.75 + tall * 0.5, z), 0.3 + tall * 0.05, 2.0);
  rmBall(vec3(x + 0.12, rmF + 1.05 + tall * 0.7, z - 0.05), 0.22 + tall * 0.06, 2.0);
}
void rmSofa(float s, float zc, float L) {
  float a = zc - L * 0.5, b = zc + L * 0.5;
  rmSide(s, 0.0, 0.9, 0.0, 0.42, a, b, 0.0);
  rmSide(s, 0.0, 0.24, 0.42, 0.85, a, b, 0.0);
  rmSide(s, 0.0, 0.9, 0.42, 0.62, a, a + 0.2, 0.0);
  rmSide(s, 0.0, 0.9, 0.42, 0.62, b - 0.2, b, 0.0);
}
// Lays out a room's furniture by its kind and seed.
// Materials: 0 fabric, 1 wood, 2 leaves, 3 black, 4 linen, 5 TV, 6 monitor, 7 pot, 8 stone, 9 books.
// 10 RGB strip, 11 diamond, 12 mirror ball.
// 13 gold, 14 lit water, 15 lit screen, 16 felt, 17 yellow, 18 plush, 19 red, 20 steel.
// 21 crystal, 22 server lights, 23 neon, 24 lava glass, 25 cardboard, 26 giraffe.
// 27 globe, 28 warm glow, 29 ball pit, 30 ginger fur.
void rmFurnish(float kind, float seed, float depth) {
  rmNB = 0; rmNS = 0; rmTvA = vec4(0.0); rmDisco = vec4(0.0);
  float W = rmX1 - rmX0, cx = (rmX0 + rmX1) * 0.5;
  float s = rmHash(vec2(seed, 2.2)) < 0.5 ? -1.0 : 1.0;
  // Wall pieces go on a wall with no glass.
  bool glassL = rmGl.x > 0.0, glassR = rmGl.y > 0.0;
  if (s < 0.0 && glassL && !glassR) s = 1.0;
  if (s > 0.0 && glassR && !glassL) s = -1.0;
  bool walls = !(glassL && glassR);
  float L = min(2.1, depth - 1.3), zc = clamp(-depth * 0.55, rmZ0 + L * 0.5 + 0.15, -L * 0.5 - 0.6);
  float hs = rmHash(vec2(seed, 61.1));
  // Rare finds: about one room in seventy has a disco ball, one in eighty a unicorn.
  bool unicorn = kind < 1.5 && W > 2.4 && depth > 3.2 && rmHash(vec2(seed, 90.0)) < 0.0125;
  // One room in forty has one of 33 odd finds; the unicorn room keeps its own.
  bool find = kind < 1.5 && W > 2.4 && depth > 3.2 && !unicorn && rmHash(vec2(seed, 92.0)) < 0.025;
  float findId = min(floor(rmHash(vec2(seed, 93.0)) * 33.0), 32.0);
  if (kind < 1.5 && kind > 0.5 || kind > 2.5) {
    if (!find && rmHash(vec2(seed, 91.0)) < 0.014) {
      rmDisco = vec4(cx, rmCeil - 0.4, -depth * 0.5, 1.0);
      rmBall(rmDisco.xyz, 0.17, 12.0);
    }
  }
  if (unicorn) {
    // A living room built round the statue, by the glass where it shows.
    rmSofa(s, zc, L);
    rmBx(cx - 0.3, cx + 0.3, 0.0, 0.4, zc - 0.45, zc + 0.45, 1.0);
    rmUnicorn(cx - s * min(W * 0.25, 0.6), -1.25, s);
  } else if (find) {
    rmFind(findId, cx, clamp(-depth * 0.5, -2.2, -1.5), rmCeil - rmF);
  } else if (kind > 2.5) {
    // A TV room: the screen on one wall, the sofa facing it.
    if (W > 2.5 && walls) {
      rmSide(s, 0.0, 0.42, 0.0, 0.45, zc - 0.9, zc + 0.9, 1.0);
      rmSide(s, 0.06, 0.1, 0.75, 1.45, zc - 0.62, zc + 0.62, 5.0);
      rmTvA = vec4(zc, 0.75, s, 1.0);
      rmSofa(-s, zc, L);
      rmBx(cx - 0.3, cx + 0.3, 0.0, 0.4, zc - 0.45, zc + 0.45, 1.0);
    } else {
      // A narrow room: the screen on the back wall.
      rmBx(cx - 0.8, cx + 0.8, 0.0, 0.45, rmZ0, rmZ0 + 0.42, 1.0);
      rmBx(cx - 0.62, cx + 0.62, 0.75, 1.45, rmZ0 + 0.06, rmZ0 + 0.1, 5.0);
      rmTvA = vec4(cx, 0.75, 0.0, 1.0);
      rmBx(cx - 0.9, cx + 0.9, 0.0, 0.42, rmZ0 + 2.2, rmZ0 + 3.1, 0.0);
      rmBx(cx - 0.9, cx + 0.9, 0.42, 0.85, rmZ0 + 2.86, rmZ0 + 3.1, 0.0);
    }
  } else if (kind > 1.5) {
    // A kitchen: a counter and cupboards on the back wall, a fridge, an island.
    float body = hs < 0.5 ? 4.0 : 1.0;
    rmBx(rmX0, rmX1 - 0.75, 0.0, 0.88, rmZ0, rmZ0 + 0.62, body);
    rmBx(rmX0, rmX1 - 0.75, 0.88, 0.92, rmZ0, rmZ0 + 0.64, 8.0);
    rmBx(rmX0, rmX1 - 0.75, 1.45, 2.1, rmZ0, rmZ0 + 0.35, body);
    rmBx(rmX1 - 0.72, rmX1, 0.0, 2.0, rmZ0, rmZ0 + 0.7, 8.0);
    if (depth > 4.2 && W > 2.2) {
      float iw = min(1.1, W * 0.5 - 0.8);
      rmBx(cx - iw, cx + iw, 0.0, 0.92, rmZ0 + 1.7, rmZ0 + 2.6, body);
      rmBx(cx - iw - 0.05, cx + iw + 0.05, 0.92, 0.96, rmZ0 + 1.65, rmZ0 + 2.65, 8.0);
      rmBx(cx - iw * 0.6 - 0.18, cx - iw * 0.6 + 0.18, 0.6, 0.66, rmZ0 + 2.8, rmZ0 + 3.15, 3.0);
      rmBx(cx + iw * 0.6 - 0.18, cx + iw * 0.6 + 0.18, 0.6, 0.66, rmZ0 + 2.8, rmZ0 + 3.15, 3.0);
    }
  } else if (hs < 0.32) {
    // A bedroom: the bed's head on the back wall, a stand each side.
    float bw = clamp(W - 1.0, 0.9, 1.6), bx = cx + (rmHash(vec2(seed, 63.0)) - 0.5) * max(W - bw - 1.0, 0.0);
    float bl = min(2.05, depth - 1.0);
    rmBx(bx - bw * 0.5, bx + bw * 0.5, 0.0, 0.32, rmZ0, rmZ0 + bl, 1.0);
    rmBx(bx - bw * 0.5 + 0.02, bx + bw * 0.5 - 0.02, 0.32, 0.56, rmZ0 + 0.55, rmZ0 + bl - 0.02, 0.0);
    rmBx(bx - bw * 0.5, bx + bw * 0.5, 0.0, 1.1, rmZ0, rmZ0 + 0.08, 1.0);
    rmBx(bx - bw * 0.5 + 0.08, bx - 0.04, 0.32, 0.5, rmZ0 + 0.12, rmZ0 + 0.5, 4.0);
    rmBx(bx + 0.04, bx + bw * 0.5 - 0.08, 0.32, 0.5, rmZ0 + 0.12, rmZ0 + 0.5, 4.0);
    rmBx(bx - bw * 0.5 - 0.5, bx - bw * 0.5 - 0.05, 0.0, 0.55, rmZ0, rmZ0 + 0.4, 1.0);
    rmBx(bx + bw * 0.5 + 0.05, bx + bw * 0.5 + 0.5, 0.0, 0.55, rmZ0, rmZ0 + 0.4, 1.0);
    if (depth > 4.2 && walls) rmSide(s, 0.0, 0.6, 0.0, 2.1, rmZ0 + bl + 0.4, rmZ0 + bl + 1.6, 1.0);
  } else if (hs < 0.56) {
    // A living room: a sofa, an armchair by the glass, a low table, books.
    rmSofa(s, zc, L);
    if (walls) {
      rmSide(-s, 0.0, 0.8, 0.0, 0.42, -1.8, -1.0, 0.0);
      rmSide(-s, 0.0, 0.22, 0.42, 0.92, -1.8, -1.0, 0.0);
    }
    rmBx(cx - 0.3, cx + 0.3, 0.0, 0.4, zc - 0.45, zc + 0.45, 1.0);
    if (rmHash(vec2(seed, 64.0)) < 0.6) rmBx(cx - 0.5, cx + 0.5, 0.0, 1.9, rmZ0, rmZ0 + 0.32, 9.0);
  } else if (hs < 0.74) {
    // A dining room: a table and four chairs.
    float tw = min(0.8, W * 0.5 - 0.7);
    rmBx(cx - tw, cx + tw, 0.72, 0.76, zc - 0.5, zc + 0.5, 1.0);
    rmBx(cx - 0.06, cx + 0.06, 0.0, 0.72, zc - 0.3, zc + 0.3, 1.0);
    for (int k = 0; k < 2; k++) {
      float x = cx + (float(k) - 0.5) * tw;
      rmBx(x - 0.2, x + 0.2, 0.0, 0.46, zc - 0.95, zc - 0.55, 1.0);
      rmBx(x - 0.2, x + 0.2, 0.46, 0.95, zc - 0.95, zc - 0.9, 1.0);
      rmBx(x - 0.2, x + 0.2, 0.0, 0.46, zc + 0.55, zc + 0.95, 1.0);
      rmBx(x - 0.2, x + 0.2, 0.46, 0.95, zc + 0.9, zc + 0.95, 1.0);
    }
  } else if (hs < 0.86 || !walls) {
    // A study: a desk with a lit screen on a side wall, a chair, books.
    rmSide(s, 0.0, 0.65, 0.72, 0.76, zc - 0.7, zc + 0.7, 1.0);
    rmSide(s, 0.0, 0.65, 0.0, 0.72, zc - 0.7, zc - 0.66, 1.0);
    rmSide(s, 0.0, 0.65, 0.0, 0.72, zc + 0.66, zc + 0.7, 1.0);
    rmSide(s, 0.1, 0.14, 0.95, 1.35, zc - 0.3, zc + 0.3, 6.0);
    rmSide(s, 0.85, 1.3, 0.44, 0.5, zc - 0.22, zc + 0.22, 3.0);
    rmSide(s, 1.26, 1.3, 0.5, 1.0, zc - 0.22, zc + 0.22, 3.0);
    rmBx(cx - 0.5, cx + 0.5, 0.0, 1.9, rmZ0, rmZ0 + 0.32, 9.0);
  } else {
    // A computer desk: two screens, a tower with RGB light, an office chair.
    float dl = 0.8;
    rmSide(s, 0.0, 0.75, 0.72, 0.76, zc - dl, zc + dl, 3.0);
    rmSide(s, 0.0, 0.75, 0.0, 0.72, zc - dl, zc - dl + 0.04, 3.0);
    rmSide(s, 0.0, 0.75, 0.0, 0.72, zc + dl - 0.04, zc + dl, 3.0);
    rmSide(s, 0.12, 0.15, 0.9, 1.3, zc - 0.62, zc - 0.02, 6.0);
    rmSide(s, 0.12, 0.15, 0.9, 1.3, zc + 0.02, zc + 0.62, 6.0);
    rmSide(s, 0.05, 0.5, 0.0, 0.48, zc + dl - 0.3, zc + dl - 0.08, 3.0);
    rmSide(s, 0.5, 0.52, 0.04, 0.44, zc + dl - 0.28, zc + dl - 0.1, 10.0);
    rmSide(s, 0.0, 0.02, 0.7, 0.72, zc - dl, zc + dl, 10.0);
    rmSide(s, 0.85, 1.35, 0.46, 0.54, zc - 0.25, zc + 0.25, 3.0);
    rmSide(s, 1.3, 1.36, 0.54, 1.25, zc - 0.22, zc + 0.22, 3.0);
    rmSide(s, 1.06, 1.14, 0.0, 0.46, zc - 0.04, zc + 0.04, 3.0);
  }
  // Plants: one by the glass in most rooms, a tall one at the back in some.
  float hp = rmHash(vec2(seed, 66.0));
  if (hp < 0.6 && !unicorn && !find) rmPlant(s < 0.0 ? rmX1 - 0.35 : rmX0 + 0.35, -0.55, 0.0);
  if (hp > 0.7 && kind < 1.5 && !find) rmPlant(s < 0.0 ? rmX1 - 0.35 : rmX0 + 0.35, rmZ0 + 0.35, 1.0);
}
// The channel a TV shows: eight in one texture, four across, two down.
// Each set changes channel now and then, at its own time.
vec2 rmTvCell(float seed) {
  float slot = floor((uRoomT + seed * 7.3) / (30.0 + 40.0 * rmHash(vec2(seed, 52.0))));
  float ch = floor(rmHash(vec2(seed + slot, 51.0)) * 8.0);
  return vec2(mod(ch, 4.0) * 0.25, floor(ch / 4.0) * 0.5);
}
// A place on the screen to a place in its channel: each set crops and mirrors its own way.
vec2 rmTvUv(float seed, vec2 cell, vec2 uv) {
  float z = 0.55 + 0.45 * rmHash(vec2(seed, 53.0));
  vec2 o = vec2(rmHash(vec2(seed, 54.0)), rmHash(vec2(seed, 55.0))) * (1.0 - z);
  if (rmHash(vec2(seed, 56.0)) < 0.5) uv.x = 1.0 - uv.x;
  return cell + clamp(o + uv * z, 0.02, 0.98) * vec2(0.25, 0.5);
}
// A furniture colour at q; f picks the room's fabric.
vec3 rmFurn(float m, vec3 q, float f, float seed) {
  if (m < 0.5) return rmMat(0.0, f);
  if (m < 1.5) return vec3(0.3, 0.19, 0.11) * (0.8 + 0.3 * rmHash(vec2(seed, 70.0)));
  if (m < 2.5) return vec3(0.09, 0.22, 0.06) * (0.6 + 0.8 * rmHash(floor(vec2(q.x - rmX0, q.y) * 14.0) + floor(q.z * 14.0)));
  if (m < 3.5 || m > 4.5 && m < 6.5) return vec3(0.03, 0.03, 0.035);
  if (m < 4.5) return vec3(0.7, 0.68, 0.64);
  if (m < 7.5) return rmHash(vec2(seed, 71.0)) < 0.5 ? vec3(0.42, 0.2, 0.12) : vec3(0.65, 0.64, 0.6);
  if (m < 8.5) return vec3(0.55, 0.55, 0.53);
  if (m < 10.5) return vec3(0.03);
  if (m < 11.5) return vec3(0.8, 0.86, 0.95);
  if (m < 12.5) return vec3(0.5);
  if (m < 13.5) return vec3(0.85, 0.6, 0.18);
  if (m < 14.5) return vec3(0.03, 0.1, 0.14);
  if (m < 15.5) return vec3(0.02);
  if (m < 16.5) return vec3(0.05, 0.28, 0.12);
  if (m < 17.5) return vec3(0.9, 0.75, 0.1);
  if (m < 18.5) return vec3(0.42, 0.26, 0.14);
  if (m < 19.5) return vec3(0.7, 0.14, 0.08);
  if (m < 20.5) return vec3(0.62, 0.64, 0.68);
  if (m < 21.5) return vec3(0.1, 0.12, 0.15);
  if (m < 22.5) return vec3(0.02, 0.02, 0.03);
  if (m < 23.5) return vec3(0.05);
  if (m < 24.5) return vec3(0.1, 0.02, 0.05);
  if (m < 25.5) return vec3(0.6, 0.45, 0.28);
  // Giraffe: patches of brown on yellow.
  if (m < 26.5) return rmHash(floor(q.xy * 7.0) + floor(q.z * 7.0)) < 0.45 ? vec3(0.35, 0.2, 0.08) : vec3(0.85, 0.65, 0.25);
  // Globe: blocks of land on the sea.
  if (m < 27.5) return rmHash(floor(q.xy * 5.0) + floor(q.z * 5.0)) > 0.5 ? vec3(0.15, 0.4, 0.15) : vec3(0.1, 0.25, 0.55);
  if (m < 28.5) return vec3(0.9, 0.8, 0.5);
  if (m < 29.5) return rmHue(rmHash(floor(q.xz * 7.0))) * 0.7;
  if (m < 30.5) return vec3(0.7, 0.4, 0.15);
  // Books: rows of spines in many colours.
  float row = floor((q.y - rmF) / 0.38), fy = fract((q.y - rmF) / 0.38), bk = floor((q.x - rmX0) / 0.06), hb = rmHash(vec2(bk, row));
  return fy > 0.1 && fy < 0.35 + 0.55 * hb && hb > 0.15 ? rmMat(5.0 + hb * 0.9, 0.0) : vec3(0.25, 0.16, 0.09);
}
// Soft shadow under and beside furniture: 1 in the open.
float rmContact(vec3 q, int skip) {
  float ao = 1.0;
  for (int i = 0; i < RM_NB; i++) {
    if (i >= rmNB) break;
    if (i == skip) continue;
    vec3 c = (rmB0[i] + rmB1[i]) * 0.5, e = (rmB1[i] - rmB0[i]) * 0.5;
    float dd = length(max(abs(q - c) - e, 0.0));
    ao *= mix(0.5, 1.0, smoothstep(0.0, 0.4, dd));
  }
  return ao;
}
// A quarter turn r as a direction in a face's x and z: 0 out, 1 along, 2 in, 3 back along.
vec2 rmDir(float r) {
  r = mod(r, 4.0);
  return r < 0.5 ? vec2(0.0, 1.0) : r < 1.5 ? vec2(1.0, 0.0) : r < 2.5 ? vec2(0.0, -1.0) : vec2(-1.0, 0.0);
}
// The light in one room, seen through the glass at p, along ray d.
// x0, x1, depth: the room's box in this face's frame, glass at z 0.
// gs: how far glass runs along its left and right walls.
// Every face sees the room in one frame of its own: its longest glass is its front.
vec3 rmRoom(vec3 p, vec3 d, float x0, float x1, float floorY, float h, vec4 room, float seed, float depth, vec2 gs, float pitch, float faceW) {
  float kind = room.x, level = kind > 0.5 ? room.w : 0.0;
  // Glass round the room, by turn from this face: front, right, back, left.
  float runs[4];
  runs[0] = floor((min(x1, faceW) - max(x0, 0.0)) * 4.0 + 0.5) * 0.25;
  runs[1] = gs.y;
  runs[2] = 0.0;
  runs[3] = gs.x;
  float best = -1.0, F = 0.0;
  for (int r = 0; r < 4; r++) {
    float j = mod(uRoomTurn + float(r), 4.0);
    // A tie goes to the lowest compass turn, so both faces agree.
    float sc = runs[r] > 0.0 ? floor(runs[r] * 4.0 + 0.5) * 4.0 + 3.0 - j : -1.0;
    if (sc > best) { best = sc; F = j; }
  }
  float rel = mod(F - uRoomTurn, 4.0);
  vec2 zc = rmDir(rel), xc = rmDir(rel + 1.0);
  vec2 ca = vec2(dot(vec2(x0, -depth), xc), dot(vec2(x0, -depth), zc)), cb = vec2(dot(vec2(x1, 0.0), xc), dot(vec2(x1, 0.0), zc));
  vec2 bmin = min(ca, cb), bmax = max(ca, cb);
  p = vec3(dot(p.xz, xc), p.y, dot(p.xz, zc) - bmax.y);
  d = vec3(dot(d.xz, xc), d.y, dot(d.xz, zc));
  // Glass by side of the room's own frame.
  float cr[4];
  for (int r = 0; r < 4; r++) cr[r] = runs[int(mod(rel + float(r), 4.0))];
  depth = bmax.y - bmin.y - 0.12;
  float cx = (bmin.x + bmax.x) * 0.5, hw = (bmax.x - bmin.x) * 0.5 - 0.12;
  vec3 lo = vec3(cx - hw, floorY, -depth), hi = vec3(cx + hw, floorY + h, 0.0);
  float ceilY = floorY + h;
  // The exit of the ray from the box: the face it meets first.
  vec3 tx = (mix(lo, hi, step(0.0, d)) - p) / d;
  float t = min(min(tx.x, tx.y), tx.z);
  vec3 q = p + d * t;
  vec3 n = t == tx.x ? vec3(-sign(d.x), 0.0, 0.0) : t == tx.y ? vec3(0.0, -sign(d.y), 0.0) : vec3(0.0, 0.0, -sign(d.z));
  rmGl = vec2(cr[3], cr[1]);
  // A dark room keeps its furniture: the layout follows the seed, not the light.
  rmX0 = lo.x; rmX1 = hi.x; rmZ0 = lo.z; rmF = floorY; rmCeil = floorY + h;
  float fk = room.x > 0.5 ? room.x : 1.0 + floor(rmHash(vec2(seed, 72.0)) * 3.0);
  rmFurnish(fk, seed, depth);
  // The nearest piece of furniture in front of the walls.
  float tf = t, mf = -1.0;
  vec3 nf = n;
  int hit = -1;
  for (int i = 0; i < RM_NB; i++) {
    if (i >= rmNB) break;
    vec3 ia = (rmB0[i] - p) / d, ib = (rmB1[i] - p) / d, mn = min(ia, ib), mx = max(ia, ib);
    float tn = max(max(mn.x, mn.y), mn.z), tm = min(min(mx.x, mx.y), mx.z);
    if (tm > tn && tn > 0.0 && tn < tf) {
      tf = tn; mf = rmBM[i]; hit = i;
      nf = tn == mn.x ? vec3(-sign(d.x), 0.0, 0.0) : tn == mn.y ? vec3(0.0, -sign(d.y), 0.0) : vec3(0.0, 0.0, -sign(d.z));
    }
  }
  for (int i = 0; i < 4; i++) {
    if (i >= rmNS) break;
    vec3 o = p - rmS[i].xyz;
    float b = dot(o, d), disc = b * b - dot(o, o) + rmS[i].w * rmS[i].w;
    if (disc > 0.0) {
      float tn = -b - sqrt(disc);
      if (tn > 0.0 && tn < tf) { tf = tn; mf = rmSM[i]; hit = -1; nf = normalize(p + d * tn - rmS[i].xyz); }
    }
  }
  // The room's fixture, by its kind: kitchens get ceiling lights, TV rooms low lamps.
  float hf = rmHash(vec2(seed, 41.3));
  float fix = kind > 2.5 ? (hf < 0.3 ? 12.0 : hf < 0.5 ? 14.0 : hf < 0.65 ? 10.0 : hf < 0.8 ? 16.0 : hf < 0.9 ? 18.0 : 13.0)
    : kind > 1.5 ? (hf < 0.3 ? 7.0 : hf < 0.5 ? 8.0 : hf < 0.65 ? 9.0 : hf < 0.85 ? 11.0 : 2.0)
    : floor(hf * 19.0);
  if (fix > 10.5 && fix < 11.5 && kind < 1.5) fix = 0.0;
  float lx = cx + (rmHash(vec2(seed, 5.3)) - 0.5) * hw;
  float drop = fix < 0.5 ? 0.45 : fix < 1.5 ? 0.6 : fix < 2.5 ? 0.55 : fix < 3.5 ? 0.5 : fix < 4.5 ? 0.7 : fix < 5.5 ? 0.6 : 0.5;
  vec3 L = fix < 6.5 ? vec3(lx, ceilY - drop, -depth * 0.62)
    : fix < 12.5 ? vec3(cx + hw * 0.3, floorY + 1.85, -depth * 0.55)
    : fix < 13.5 ? vec3(lx, floorY + 1.45, -depth * 0.75)
    : fix < 14.5 ? vec3(lx, floorY + 1.05, -depth * 0.8)
    : fix < 15.5 ? vec3(lx, floorY + 1.05, -depth * 0.45)
    : fix < 16.5 ? vec3(cx, ceilY - 0.4, -depth + 0.25)
    : fix < 17.5 ? vec3(lx, floorY + 1.85, -depth + 0.4)
    : vec3(cx, floorY + 1.5, -depth + 0.1);
  // The fixture's colour: the room's lamp, or its own for grow lights, neon and fairy lights.
  vec3 tint = rmTint(kind > 2.5 ? 1.0 : kind, seed) * (0.55 + 0.45 * rmHash(vec2(seed, 21.7)));
  if (fix > 16.5 && fix < 17.5) tint = vec3(0.85, 0.25, 0.9);
  if (fix > 17.5) tint = rmAccent(rmHash(vec2(seed, 33.1))) * 0.8;
  if (fix > 15.5 && fix < 16.5) tint = rmKelvin(0.0) * 0.8;
  // Paint: five muted tones; an oak floor in planks; a pale ceiling.
  float tone = floor(rmHash(vec2(seed, 3.1)) * 5.0), fab = rmHash(vec2(seed, 15.5));
  vec3 paint = tone < 1.0 ? vec3(0.62, 0.55, 0.45) : tone < 2.0 ? vec3(0.5, 0.54, 0.47) : tone < 3.0 ? vec3(0.47, 0.5, 0.55) : tone < 4.0 ? vec3(0.72, 0.7, 0.66) : vec3(0.58, 0.48, 0.46);
  vec3 alb, glow = vec3(0.0);
  float ao;
  float on = level;
  // The programme's light: the mean colour of its picture.
  vec2 cell = rmTvCell(seed);
  vec3 tvC = textureLod(tTv, cell + vec2(0.125, 0.25), 6.0).rgb * 1.8 + 0.05;
  if (mf > -0.5) {
    q = p + d * tf;
    n = nf;
    alb = rmFurn(mf, q, fab, seed);
    // Low parts sit in the shade of the floor.
    ao = (0.55 + 0.45 * smoothstep(0.0, 0.3, q.y - floorY)) * rmContact(q, hit);
    if (mf > 4.5 && mf < 5.5) {
      // The screen shows the programme.
      float u = rmTvA.z == 0.0 ? (q.x - rmTvA.x + 0.62) / 1.24 : (rmTvA.z < 0.0 ? q.z - rmTvA.x + 0.62 : rmTvA.x + 0.62 - q.z) / 1.24;
      vec2 uv = rmTvUv(seed, cell, vec2(u, (q.y - floorY - rmTvA.y) / 0.7));
      glow = texture(tTv, uv).rgb * 2.2 * step(0.01, dot(n, -d));
    }
    if (mf > 5.5 && mf < 6.5) glow = vec3(0.55, 0.7, 1.0) * 1.2;
    // An RGB strip runs slowly round the hue wheel.
    if (mf > 9.5 && mf < 10.5) glow = rmHue(uRoomT * 0.12 + (q.x + q.z) * 0.6) * 1.6;
    if (mf > 10.5 && mf < 11.5) {
      // Diamond: each facet throws its own fire, and now and then a glint.
      vec3 fq = floor(q * 5.0 + n * 0.5);
      float hd = rmHash(fq.xy + fq.z * 7.1);
      glow = mix(vec3(0.7, 0.82, 1.0), rmHue(hd + dot(n, d)), 0.2) * (0.25 + 0.55 * hd) + vec3(2.5) * step(0.96, fract(hd * 13.0 + uRoomT * 0.2));
    }
    if (mf > 11.5 && mf < 12.5) {
      // Mirror tiles: they catch the light as the ball turns.
      vec3 bd = normalize(q - rmDisco.xyz);
      vec2 tc = floor(vec2((atan(bd.z, bd.x) + uRoomT * 0.5) * 6.0, bd.y * 8.0));
      glow = vec3(1.6) * step(0.75, rmHash(tc));
    }
    // Gold glints now and then.
    if (mf > 12.5 && mf < 13.5) glow = vec3(2.2, 1.6, 0.6) * step(0.97, fract(rmHash(floor(q.xy * 9.0) + floor(q.z * 9.0)) * 7.0 + uRoomT * 0.3));
    // Lit water ripples.
    if (mf > 13.5 && mf < 14.5) glow = vec3(0.1, 0.65, 0.8) * (1.0 + 0.35 * sin(q.y * 11.0 + q.x * 5.0 + uRoomT * 1.6));
    // Game screens flicker in coloured blocks.
    if (mf > 14.5 && mf < 15.5) glow = rmHue(floor(q.x * 9.0) * 0.13 + floor((q.y + q.z) * 9.0) * 0.07 + floor(uRoomT * 2.0) * 0.31) * 1.4;
    if (mf > 20.5 && mf < 21.5) glow = rmHue(uRoomT * 0.1 + q.y * 0.7) * 2.0 * (0.7 + 0.3 * sin(uRoomT * 2.0 + q.x * 8.0));
    if (mf > 21.5 && mf < 22.5) {
      // Server lights: green or red cells, each blinking on its own.
      float rk = floor(q.y * 14.0);
      glow = (rmHash(vec2(rk, 1.0)) < 0.5 ? vec3(0.1, 1.0, 0.2) : vec3(1.0, 0.2, 0.1)) * 2.0 * step(0.5, rmHash(vec2(rk + floor((q.x + q.z) * 10.0) * 13.0, floor(uRoomT * 2.0)))) * step(0.5, n.z);
    }
    // Neon buzzes off for a moment now and then.
    if (mf > 22.5 && mf < 23.5) glow = vec3(1.0, 0.2, 0.55) * 3.0 * step(0.03, rmHash(vec2(floor(uRoomT * 9.0), seed)));
    // Lava: two warm blobs rise and fall in the magenta glass.
    if (mf > 23.5 && mf < 24.5) glow = mix(vec3(0.7, 0.1, 0.35), vec3(1.0, 0.45, 0.1), max(step(abs(q.y - rmF - 0.9 - 0.4 * sin(uRoomT * 0.4)), 0.14), step(abs(q.y - rmF - 0.9 - 0.45 * sin(uRoomT * 0.27 + 2.0)), 0.1))) * 1.6;
    if (mf > 27.5 && mf < 28.5) glow = vec3(1.0, 0.8, 0.4) * 1.5;
  } else if (n.y > 0.5) {
    float plank = floor((q.x - lo.x) / 0.19 + floor(q.z / 1.4) * 0.5);
    alb = vec3(0.36, 0.24, 0.15) * (0.75 + 0.35 * rmHash(vec2(plank, seed)));
    // A rug under the middle of the room.
    vec2 rug = abs(vec2(q.x - cx, q.z + depth * 0.5)) - vec2(hw * 0.6, depth * 0.22);
    if (max(rug.x, rug.y) < 0.0) alb = mix(paint, vec3(0.5, 0.3, 0.25), 0.5) * 0.6;
    ao = rmAo(q.xz, lo.xz, hi.xz) * rmContact(q, -1);
  } else if (n.y < -0.5) {
    alb = vec3(0.78, 0.76, 0.72);
    ao = rmAo(q.xz, lo.xz, hi.xz);
    // Ceiling fixtures: downlight discs, track heads, a flush dome.
    vec2 cq = q.xz - vec2(cx, -depth * 0.5);
    if (fix > 6.5 && fix < 7.5) glow += tint * 3.0 * max(rmDisc(cq, vec2(-hw * 0.5, 0.0), 0.06), rmDisc(cq, vec2(hw * 0.5, 0.0), 0.06));
    if (fix > 7.5 && fix < 8.5) glow += tint * 2.0 * rmDisc(vec2(fract((q.x - cx) / 0.5 + 0.5) - 0.5, (q.z + depth * 0.35) / 0.5), vec2(0.0), 0.12) * step(abs(q.x - cx), hw * 0.7);
    if (fix > 8.5 && fix < 9.5) glow += tint * 1.6 * rmDisc(cq, vec2(0.0), 0.22);
  } else if (n.z > 0.5) {
    alb = paint;
    ao = rmAo(q.xy, lo.xy, hi.xy) * rmContact(q, -1);
    // The back wall: a doorway to the hall, and a framed picture.
    float door = rmBox(q.xy, vec2(cx + hw - 1.25, floorY), vec2(cx + hw - 0.35, floorY + 2.05));
    float pic = rmBox(q.xy, vec2(cx - 0.55, floorY + 1.25), vec2(cx + 0.25, floorY + 1.8)) * step(0.4, rmHash(vec2(seed, 11.3)));
    alb = mix(alb, vec3(0.25, 0.2, 0.17) + 0.4 * vec3(rmHash(vec2(seed, 12.0)), rmHash(vec2(seed, 13.0)), rmHash(vec2(seed, 14.0))), pic);
    alb = mix(alb, vec3(0.08), door);
    ao = mix(ao, 1.0, door);
    // Wall fixtures: the cove line, the cabinet strip, fairy lights, a neon ring.
    if (fix > 9.5 && fix < 10.5) glow += tint * 2.5 * step(ceilY - 0.06, q.y);
    if (fix > 10.5 && fix < 11.5) glow += tint * 2.0 * rmBox(q.xy, vec2(cx - hw * 0.8, ceilY - 1.12), vec2(cx + hw * 0.8, ceilY - 1.09));
    if (fix > 15.5 && fix < 16.5) {
      float u = (q.x - cx) / 0.22, i = floor(u + 0.5);
      float y = ceilY - 0.3 - 0.12 * cos((q.x - cx) / hw * 3.1416 * 0.5);
      // Each bulb twinkles on its own.
      glow += tint * 2.6 * rmDisc(vec2((u - i) * 0.22, q.y - y), vec2(0.0), 0.025) * step(abs(q.x - cx), hw * 0.9) * (0.6 + 0.4 * sin(uRoomT * 2.3 + i * 1.7));
    }
    if (fix > 17.5) {
      // A neon ring; now and then it buzzes off for a moment.
      float buzz = step(0.03, rmHash(vec2(floor(uRoomT * 9.0), seed)));
      glow += tint * 3.0 * step(abs(length(q.xy - vec2(cx, floorY + 1.5)) - 0.25), 0.025) * buzz;
    }
  } else {
    alb = paint * 0.92;
    ao = rmAo(q.zy, lo.zy, hi.zy) * rmContact(q, -1);
  }
  vec3 light = tint * rmFixLight(q, n, fix, L, cx, hw, ceilY, depth);
  if (kind > 2.5) {
    // The screen fills the room with the programme's light.
    vec3 sc = rmTvA.w > 0.5 ? (rmTvA.z == 0.0 ? vec3(rmTvA.x, floorY + 1.1, -depth + 0.3) : vec3(rmTvA.z < 0.0 ? lo.x + 0.3 : hi.x - 0.3, floorY + 1.1, rmTvA.x)) : vec3(cx, floorY + 1.0, -depth * 0.6);
    light = light * 0.3 + tvC * (rmLamp(q, n, sc, 2.2) + 0.12);
  }
  // The light that bounces off every wall fills the room a little.
  light += tint * 0.08;
  light *= ao;
  // A dark room still shows the street's faint light near the glass.
  vec3 dark = vec3(0.03, 0.035, 0.045) * (0.4 + 0.6 * exp(q.z * 0.7)) * ao;
  light = mix(dark, light, on);
  if (rmDisco.w > 0.5 && mf < 11.5) {
    // The disco ball throws turning specks of colour on every surface.
    vec3 bd = normalize(q - rmDisco.xyz);
    vec2 g = vec2((atan(bd.z, bd.x) + uRoomT * 0.5) * 6.0, bd.y * 8.0), gc = floor(g);
    float hs2 = rmHash(gc + 3.3);
    glow += rmHue(hs2) * 1.4 * step(0.6, hs2) * rmDisc(fract(g) - 0.5, vec2(0.0), 0.16);
  }
  vec3 c = alb * light + glow * on;
  // A side wall on the building's edge is the next face's glass: the night shows.
  float side = q.x < cx ? cr[3] : cr[1];
  if (mf < -0.5 && (abs(n.x) > 0.5 && -q.z < side || n.z < -0.5)) {
    float yy = q.y - floorY, mull = step(0.06, abs(fract(-q.z / pitch + 0.5) - 0.5) * pitch);
    vec3 night = vec3(0.012, 0.016, 0.03) * (1.0 + yy * 0.3) + alb * light * 0.06;
    c = mix(vec3(0.02), night, mull * step(0.12, yy) * step(yy, h - 0.1));
  }
  t = min(t, tf);
  // Cards, far to near: one odd piece by the back wall, then the fixture.
  float fsign = sign(rmHash(vec2(seed, 2.2)) - 0.5);
  for (int k = 0; k < 2; k++) {
    float zc = k == 0 ? -depth + 0.35 : L.z;
    float tc = (zc - p.z) / d.z;
    if (tc >= t || tc <= 0.0) continue;
    vec3 f = p + d * tc;
    if (f.x < lo.x || f.x > hi.x) continue;
    if (k == 1) {
      // The fixture itself: its lit shade, its cord, stem or frame.
      if (fix > 6.5 && fix < 11.5 || fix > 15.5 && fix < 16.5 || fix > 17.5) continue;
      if (fix > 16.5) {
        float bar = rmBox(f.xy - L.xy, vec2(-0.5, -0.02), vec2(0.5, 0.02));
        c = mix(c, tint * 3.0 * on + vec3(0.03), bar);
        continue;
      }
      vec2 sh = rmFixShape(f.xy - L.xy, fix, drop);
      c = mix(c, vec3(0.03, 0.03, 0.035) + tint * 0.05 * on, sh.y);
      c = mix(c, tint * (fix > 5.5 && fix < 6.5 ? 4.0 : 2.2) * on + vec3(0.04) * (1.0 - on), min(sh.x, 1.0));
      // A soft halo round a bare or open shade.
      if (fix < 0.5 || fix > 4.5 && fix < 6.5) c += tint * on * 0.01 / max(dot(f.xy - L.xy, f.xy - L.xy), 0.006);
      continue;
    }
    // Odd pieces stand by a free back wall: piano, bike, easel, aquarium, drums, plant rack.
    if (fk < 0.5 || fk > 1.5 && fk < 2.5) continue;
    float hr = rmHash(vec2(seed, 61.1));
    if (fk < 1.5 && (hr < 0.35 || hr > 0.62 && hr < 0.82 || hr > 0.82)) continue;
    float hp = rmHash(vec2(seed, 19.3));
    float id = hp < 0.2 ? 13.0 : hp < 0.35 ? 14.0 : hp < 0.45 ? 15.0 : hp < 0.6 ? 16.0 : hp < 0.7 ? 18.0 : -1.0;
    if (fix > 16.5 && fix < 17.5) id = 9.0;
    if (id < -0.5 || fk > 2.5 && rmTvA.z == 0.0) continue;
    vec2 fu = vec2(f.x - cx, f.y - floorY);
    vec3 pr = rmProp(fu * vec2(fsign, 1.0), id);
    if (pr.x < 0.5) continue;
    vec3 lit = mix(vec3(0.02, 0.022, 0.03), (tint * rmFixLight(f, vec3(0.0, 0.0, 1.0), fix, L, cx, hw, ceilY, depth) * 0.6 + tint * 0.1), on) * rmMat(pr.y, fab);
    if (pr.z > 2.5) lit += vec3(0.15, 0.55, 1.0) * 1.1 * on;
    c = lit;
  }
  return c;
}
// The night the glass mirrors, for a ray r in the face's frame (y up).
// Sky above, the city's lit windows at the horizon, the street below.
uniform vec4 uGlassA;
uniform vec2 uGlassB;
vec3 rmEnv(vec3 r, vec3 sky) {
  float up = r.y, az = atan(r.x, r.z);
  vec3 c = sky * mix(1.4, 0.35, smoothstep(0.0, 0.45, up));
  // A band of towers: rows of lit windows up to about 12 degrees.
  float band = smoothstep(0.22, 0.0, up) * step(-0.04, up);
  vec2 g = vec2(az * 360.0, up * 200.0), id = floor(g), q = fract(g);
  float tower = step(rmHash(vec2(floor(az * 9.0), 3.3)) * 0.2, up);
  // Soft dots; where a dot is under a pixel, its average glow.
  // Fuzz widens the blur: the dots melt into a glow.
  float px = max(fwidth(g.x), fwidth(g.y)) + uGlassA.y * 1.5;
  float dot1 = smoothstep(0.5, 0.2, length((q - 0.5) * vec2(1.4, 1.0)));
  float lit = step(0.9, rmHash(id)) * mix(dot1, 0.08, smoothstep(0.3, 1.0, px));
  float hue = rmHash(id + 7.1);
  vec3 win = hue < 0.6 ? vec3(1.0, 0.55, 0.25) : hue < 0.85 ? vec3(1.0, 0.75, 0.5) : vec3(0.6, 0.75, 1.0);
  c = mix(c, vec3(0.012, 0.014, 0.02), band * (1.0 - tower)) + win * lit * band * (1.0 - tower) * 1.2 * uGlassB.y;
  // The street: dark, with the sodium glow of its lamps.
  if (up < -0.04) c = vec3(0.02, 0.018, 0.016) + vec3(1.0, 0.5, 0.2) * 0.25 * smoothstep(-0.3, -0.05, up);
  return c;
}
// A pane of glass: its mirrored light (rgb) and its Fresnel share (a).
// Each pane leans a little, so reflections break at every mullion.
vec4 rmGlass(vec3 p, vec3 d, vec4 grid, vec3 sky) {
  vec2 pane = vec2(floor(p.x / grid.x * 2.0), floor(p.y / grid.z));
  vec3 n = normalize(vec3(vec2((rmHash(pane) - 0.5) * 0.03, (rmHash(pane + 17.3) - 0.5) * 0.02) * uGlassA.w, 1.0));
  float cosT = clamp(abs(dot(d, n)), 0.0, 1.0);
  float F = (0.04 + 0.96 * pow(1.0 - cosT, 5.0)) * uGlassA.x;
  vec3 r = reflect(d, n);
  // The second pane of the unit throws a faint ghost.
  vec3 m = rmEnv(r, sky) + uGlassA.z * rmEnv(reflect(d, normalize(n + vec3(0.004, 0.003, 0.0))), sky);
  // Dust dulls the mirror near the frame.
  float dust = 1.0 - uGlassB.x * rmHash(floor(p.xy * 3.0) + pane);
  return vec4(m * F * dust, min(F, 1.0));
}
vec4 rmWindow(vec3 p, vec3 d, vec4 slot, vec4 grid) {
  float c = floor(p.x / grid.x), f = floor(p.y / grid.z);
  if (c < 0.0 || f < 0.0 || c >= slot.z || f >= slot.w) return vec4(0.0);
  float cx = (c + 0.5) * grid.x, dx = p.x - cx, yIn = p.y - f * grid.z, top = grid.z - 0.32;
  // The frame and the slab band keep the face's own colour.
  if (abs(dx) > grid.y * 0.5 || yIn < grid.w || yIn > top) return vec4(0.0);
  // The floor plan gives the room's box and the window that owns its light.
  vec4 pl = texelFetch(tPlan, ivec2(int(slot.x + c), int(slot.y + f)), 0);
  if (pl.z <= 0.0) pl = vec4(cx - grid.x * 0.5, cx + grid.x * 0.5, 4.0, slot.x + c);
  // The owner column, then how far glass runs along each side wall.
  float ow = mod(pl.w, 1024.0);
  vec2 gs = vec2(mod(floor(pl.w / 1024.0), 64.0), floor(pl.w / 65536.0)) * 0.25;
  vec4 room = rmFetch(vec4(0.0, slot.y, 0.0, 0.0), ow, f);
  vec4 own = rmFetch(slot, c, f);
  room.yz = own.yz;
  float seed = rmHash(vec2(ow, slot.y + f)) * 97.0;
  vec3 col = rmRoom(vec3(p.x, p.y, 0.0), d, pl.x, pl.y, f * grid.z, grid.z - 0.25, room, seed, pl.z, gs, grid.x, slot.z * grid.x);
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
 * @param {number} [turn] The face's compass turn, 0 to 3: quarter turns of its normal from +z.
 */
export function roomUniforms(book, clock, slot, grid, sheen, turn = 0) {
  return { tRooms: { value: book.texture }, tPlan: { value: book.plan }, tTv: book.tvU, uRoomTurn: { value: turn }, uRoomT: clock, uRoomSize: { value: book.size }, uRoomSlot: { value: slot }, uRoomGrid: { value: grid }, uSheen: sheen, ...glassU };
}

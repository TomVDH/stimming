// @ts-check
// Megacity near kit: rooms behind glass, by interior mapping.
// One data texture, the room book, holds the state of every window.
// One texel is one room: R kind, G blind, B curtain, A lamp level.
// A tower takes one slot: its faces lie side by side, floors run up.
import { CubeTexture, DataTexture, RGBAFormat, UnsignedByteType, FloatType, NearestFilter, LinearMipmapLinearFilter, Vector3 } from 'three';
import { FOLK_GLSL } from './folk.js';
import { ART_GLSL, artU, drawArt } from './art.js';
import { makeSets, SET_MAX } from './sets.js';
import { makeLayouts, layRoom, MAX_BOXES, MAX_BALLS, MAX_ITEMS, REC, REC_ROW } from './layout.js';

/**
 * The glass look, one set for every near tower. Dev rows write here.
 * shine: mirror strength; fuzz: blur of what it mirrors; ghost: the second pane;
 * lean: how far panes tilt; dust: dull spots; city: the mirrored windows' light.
 * light: the windows' own light.
 * fog: breath and steam on the panes; wave: how far old glass bends the room.
 * teal: low-e glass tints the light through it; far: far windows' light against near rooms'.
 */
export const GLASS = { shine: 1, fuzz: 0.12, ghost: 0.2, lean: 1, dust: 0.2, city: 1.2, fog: 0.22, wave: 0.12, light: 1, bounce: 1, porch: 1, teal: 0, far: 1 };
// One table of sets serves every room.
const setsU = { tSets: { value: makeSets() } };
export const glassU = { uGlassA: { value: [1, 0.2, 0.25, 1] }, uGlassB: { value: [0.3, 1, 0.5, 0.4] }, uRoomK: { value: 1 }, uFunk: { value: [-1, -1, 0] }, uBounce: { value: 1 }, uPorch: { value: [1, 1] }, uMains: { value: 1 }, uClock: { value: [0, 0] }, tWet: { value: null }, uWet: { value: [0, 2, 1, 0] }, uWetWind: { value: [1, 0, 0, 1] }, uGlassT: { value: [1, 1, 1] }, uGlassR: { value: [1, 1, 1] }, uFarK: { value: 1 } };
// tWet: a toy's rain tile, from shared/wetglass-sim. uWet: strength 0 to 1, tile metres, bend, unused.
// uWetWind: the wind's heading (x, z), its strength 0 to 1, and the slant gain.
/** Sets the rooms' wall clocks to the real time. */
export function setClock(now = new Date()) {
  const m = now.getMinutes() + now.getSeconds() / 60;
  glassU.uClock.value = [(now.getHours() % 12 + m / 60) / 12, m / 60];
}
/**
 * Throws a party in one room: a disco ball and turning colours.
 * @param {number} x The room's owner column in the book.
 * @param {number} y Its row in the book.
 * @param {number} k 0 to 1.
 */
export const roomParty = (x, y, k) => { glassU.uFunk.value = [x, y, k]; };
/** A second dimmer for the toy's clock: daylight drowns the lamps. */
export const DIM = { day: 1 };
/** Copies GLASS into the shader uniforms. Call after a change. */
export function glassSync() {
  glassU.uGlassA.value = [GLASS.shine, GLASS.fuzz, GLASS.ghost, GLASS.lean];
  glassU.uGlassB.value = [GLASS.dust, GLASS.city, GLASS.fog, GLASS.wave];
  glassU.uRoomK.value = GLASS.light * DIM.day;
  glassU.uBounce.value = GLASS.bounce;
  // Low-e glass passes green and blue more than red.
  glassU.uGlassT.value = [1 - 0.22 * GLASS.teal, 1 - 0.03 * GLASS.teal, 1];
  // Its mirror throws back a stronger teal.
  glassU.uGlassR.value = [1 - 0.5 * GLASS.teal, 1 - 0.1 * GLASS.teal, 1 - 0.06 * GLASS.teal];
  glassU.uFarK.value = GLASS.far;
  // Balcony light: the rooms' share, then the lamps', which go out by day.
  glassU.uPorch.value = [GLASS.porch, GLASS.porch * Math.max(0, DIM.day * 1.18 - 0.18)];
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
  // The pictures wait, so the first frame does not.
  if (typeof document !== 'undefined') setTimeout(drawArt, 200);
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
  // What every window of a room agrees on: two texels a window, near towers only.
  const SHELL_W = 512, SHELL_H = 256, shells = new Float32Array(SHELL_W * SHELL_H * 4);
  const shell = new DataTexture(shells, SHELL_W, SHELL_H, RGBAFormat, FloatType);
  shell.magFilter = shell.minFilter = NearestFilter;
  shell.needsUpdate = true;
  // What stands in every near room, worked out before drawing.
  const lays = makeLayouts(size > 600 ? 8192 : size > 100 ? 4096 : 64);
  let sx = 0, sy = 0, sh = 0;
  // The TV picture: a dim blue until a toy gives its programmes.
  const tvU = { value: new DataTexture(new Uint8Array([40, 60, 120, 255]), 1, 1, RGBAFormat, UnsignedByteType) };
  tvU.value.needsUpdate = true;
  // The figures: an empty texel until a toy gives `makeFolk`'s texture.
  const folkU = { value: new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, RGBAFormat, UnsignedByteType) };
  folkU.value.needsUpdate = true;
  // The city as a cube map: black until a toy captures it; `envK` turns it on.
  const black = () => { const t = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, RGBAFormat, UnsignedByteType); t.needsUpdate = true; return t; };
  const blank = new CubeTexture([black(), black(), black(), black(), black(), black()]);
  blank.needsUpdate = true;
  const envU = { value: /** @type {any} */ (blank) }, envK = { value: 0 };
  let x = 0, y = 0, shelf = 0, lo = size, hi = -1, sent = false;
  // Which rows changed since the last send: windows flip all over a tower, so the rows lie far apart.
  const changed = new Uint8Array(size);
  const book = {
    texture, data, size, dirty: false, plan, shell, layouts: lays.texture, tvU, folkU, envU, envK, blank,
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
      changed[row] = 1;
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
     * @param {Float32Array & { shell?: Float32Array }} p From `vanPlans`: left, right, depth, owner column; and the shells.
     * @returns {{ x: number, y: number }} The slot's first texel in the shell texture.
     */
    setPlan(s, p) {
      for (let f = 0; f < s.floors; f++) for (let c = 0; c < s.cols; c++) {
        const i = (f * s.cols + c) * 4, o = ((s.y0 + f) * size + s.x0 + c) * 4;
        plans.set(p.subarray(i, i + 4), o);
        // The owner becomes a column of the book.
        if (p[i + 3] >= 0) plans[o + 3] += s.x0;
      }
      plan.needsUpdate = true;
      const w = s.cols * 2;
      if (sx + w > SHELL_W) { sx = 0; sy += sh; sh = 0; }
      if (w > SHELL_W || sy + s.floors > SHELL_H) throw new Error('rooms: the shells are full');
      const at = { x: sx, y: sy };
      if (p.shell) for (let f = 0; f < s.floors; f++) shells.set(p.shell.subarray(f * w * 4, (f + 1) * w * 4), ((sy + f) * SHELL_W + sx) * 4);
      sx += w;
      sh = Math.max(sh, s.floors);
      shell.needsUpdate = true;
      return at;
    },
    /**
     * Furnishes a tower's rooms. Call it when their lights have their kinds: a TV room needs its screen.
     * @param {Slot} s
     * @param {{ homes: import('./layout.js').RoomPlan[], seed: number, cols?: number }} p From `vanPlans`.
     * @returns {{ room: import('./layout.js').RoomPlan, layout: import('./layout.js').Layout }[]}
     */
    furnish(s, p) {
      const made = p.homes.map(room => ({ room, layout: layRoom(room, book.get(s, room.f, room.col).kind, p.seed) }));
      const number = new Map(made.map(m => [m.room.f * 1024 + m.room.col + s.x0, lays.add(m.layout)]));
      // The owner's texel packs the room's number over the owner's column.
      for (let f = 0; f < s.floors; f++) for (let c = 0; c < s.cols; c++) {
        const o = ((s.y0 + f) * size + s.x0 + c) * 4 + 3, ow = plans[o] % 1024;
        if (plans[o - 1] > 0) plans[o] = ow + 1024 * (number.get(f * 1024 + ow) ?? 0);
      }
      plan.needsUpdate = true;
      return made;
    },
    /** The column that owns a window's room. @param {number} x @param {number} y The window's texel. */
    planOwner(x, y) { const i = (y * size + x) * 4; return plans[i + 2] > 0 ? plans[i + 3] % 1024 : x; },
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
     * The first send, or one with no renderer, uploads the whole book.
     * Later ones write the rows straight into the texture. `copyTextureToTexture` read the GL state on each call
     * and made the main thread wait on the GPU every frame (Metal, 2026-12-15); a whole upload needs 4 MB a frame.
     * @param {import('three').WebGLRenderer} [renderer]
     */
    flush(renderer) {
      if (!book.dirty) return;
      const handle = renderer && sent ? renderer.properties.get(texture).__webglTexture : null;
      if (handle) {
        const gl = /** @type {WebGL2RenderingContext} */ (renderer.getContext());
        renderer.state.bindTexture(gl.TEXTURE_2D, handle);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
        // One write for each run of changed rows; a scatter of many runs goes up as one block.
        let runs = 0;
        for (let r = lo; r <= hi; r++) if (changed[r] && !changed[r - 1]) runs++;
        if (runs > 32) changed.fill(1, lo, hi + 1);
        for (let r = lo; r <= hi; r++) {
          if (!changed[r]) continue;
          let e = r;
          while (e < hi && changed[e + 1]) e++;
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, r, size, e - r + 1, gl.RGBA, gl.UNSIGNED_BYTE, data.subarray(r * size * 4, (e + 1) * size * 4));
          r = e;
        }
        gl.generateMipmap(gl.TEXTURE_2D);
      } else {
        texture.needsUpdate = true;
        sent = !!renderer;
      }
      changed.fill(0);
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
varying vec2 vRoomA;
`;

// Shared by the near rooms and the far windows.
const ROOM_COMMON = /* glsl */`
uniform sampler2D tRooms;
uniform float uRoomK, uFarK;
uniform vec3 uGlassT, uGlassR;
uniform float uBounce;
// The tower's current: 0 in a power cut.
uniform float uMains;
// The real time: the hour hand's turn, the minute hand's turn.
uniform vec2 uClock;
// One room's party: its owner texel, and how far it is on.
uniform vec3 uFunk;
float rmFunk;
uniform float uRoomT, uRoomSize;
float rmHash(vec2 p) { return fract(sin(p.x * 41.3 + p.y * 289.1) * 15731.743); }
// A room's place on the tower: neighbours sit far apart on this low-discrepancy lattice.
float rmR2 = 0.0, rmTowerK = 0.0;
// A choice for this room: it shifts with the room's place, so neighbours differ.
float rmKey(float salt) { return fract(rmR2 + rmHash(vec2(rmTowerK, salt))); }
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
// The room's use: 0 a shop, 1 living, 2 bed, 3 kitchen, 4 dining, 5 study, 6 lobby, 7 office.
float rmUse;
// The shop: 0 grocer, 1 cafe, 2 clothes, 3 flowers, 4 donuts.
// On an upper floor, 8 is the sky garden.
float rmShop;
vec3 rmTint(float kind, float seed) {
  // Offices share one neutral white, a little dimmed.
  if (rmUse > 6.5) return rmShop > 7.5 ? rmKelvin(2.0) * 1.9 : rmKelvin(4.0) * 0.9;
  // The lobby is the brightest room on the street.
  if (rmUse > 5.5) return rmKelvin(2.0) * 2.2;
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
  return vec4(floor(floor(t.r * 255.0 + 0.5) / 64.0), t.gb, t.a * uRoomK);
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
// Loop bounds that change at run time are uniforms, so the shader compiler cannot unroll them (D3D11 does).
uniform int uRmLQ, uRmLSet, uRmLNB, uRmLS;
uniform sampler2D tPlan, tShell, tLayout;
uniform vec3 uRoomShell;
uniform sampler2D tTv;
// The face's compass turn: quarter turns of its outward normal from +z.
uniform float uRoomTurn;
uniform sampler2D tSets;
uniform samplerCube tEnv;
uniform float uEnvK;
uniform vec4 uGlassA;
uniform vec4 uGlassB;
${ROOM_COMMON}
${FOLK_GLSL}
varying vec3 vRoomP, vRoomV;
varying vec2 vRoomA;
// A box: 1 inside the rectangle lo to hi.
float rmBox(vec2 p, vec2 lo, vec2 hi) { return step(lo.x, p.x) * step(p.x, hi.x) * step(lo.y, p.y) * step(p.y, hi.y); }
float rmDisc(vec2 p, vec2 c, float r) { return step(length(p - c), r); }
// Bars, one per unit: the share of a pixel they cover, so thin lines never flicker.
// duty: a bar's width; w: the pixel's width, in the same units.
float rmBars(float x, float duty, float w) {
  w = max(w, 1e-3);
  float a = x - w * 0.5, b = x + w * 0.5;
  return (floor(b) * duty + min(fract(b), duty) - floor(a) * duty - min(fract(a), duty)) / w;
}
// Paints a part over the prop: mask, material, glow.
void rmPut(inout vec3 r, float m, float mat, float g) { if (m > 0.5) r = vec3(1.0, mat, g); }
// One back-wall prop's silhouette: ids 9, 13 to 16 and 18. In metres: u across, v up from the floor.
// Materials: 0 fabric, 1 wood, 2 leaves, 3 dark metal, 4 white, 5 books and paint.
// Glow: 1 a screen, 2 a TV, 3 an aquarium.
vec3 rmProp(vec2 p, float id) {
  vec3 r = vec3(0.0);
  vec2 a = vec2(abs(p.x), p.y);
  if (id < 9.5) {
    // Plant rack: metal shelves full of plants.
    rmPut(r, rmBox(a, vec2(0.56, 0.0), vec2(0.6, 1.6)), 3.0, 0.0);
    for (int k = 0; k < 3; k++) {
      float y = 0.4 + 0.45 * float(k);
      rmPut(r, rmBox(p, vec2(-0.6, y - 0.03), vec2(0.6, y)), 3.0, 0.0);
      rmPut(r, max(max(rmDisc(p, vec2(-0.35, y + 0.14), 0.14), rmDisc(p, vec2(0.02, y + 0.17), 0.16)), rmDisc(p, vec2(0.36, y + 0.12), 0.12)), 2.0, 0.0);
    }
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
  } else if (id < 18.5) {
    // Drum kit.
    rmPut(r, rmBox(p, vec2(-0.52, 0.0), vec2(-0.49, 1.1)), 3.0, 0.0);
    rmPut(r, rmBox(p, vec2(-0.75, 1.1), vec2(-0.25, 1.12)), 3.0, 0.0);
    rmPut(r, rmDisc(p, vec2(0.55, 0.55), 0.15), 3.0, 0.0);
    rmPut(r, max(rmDisc(p, vec2(-0.22, 0.75), 0.12), rmDisc(p, vec2(0.2, 0.78), 0.12)), 3.0, 0.0);
    rmPut(r, rmDisc(p, vec2(0.0, 0.3), 0.3), 4.0, 0.0);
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
// Track heads aim at picture height on the back wall.
const vec3 RM_AIM = vec3(0.0, -0.316, -0.949);
// The track head nearest to x, measured from the middle of the room.
float rmHead(float x, float hw) {
  float most = floor(hw * 0.7 / 0.8);
  return clamp(floor(x / 0.8 + 0.5), -most, most) * 0.8;
}
// Half the kitchen's width, for its strip light.
float rmCounter;
float rmFixLight(vec3 q, vec3 n, float fx, vec3 L, float cx, float hw, float ceilY, float depth) {
  vec3 down = vec3(0.0, -1.0, 0.0);
  float ceilDim = n.y < -0.5 ? 1.0 : 0.0;
  if (fx < 6.5) {
    // Pendants: the shade decides how much light reaches the ceiling.
    float up = fx < 0.5 ? 0.8 : fx < 1.5 ? 0.3 : fx < 2.5 ? 0.6 : fx < 3.5 ? 0.9 : fx < 4.5 ? 0.12 : fx < 5.5 ? 0.85 : 0.9;
    float reach = fx < 2.5 ? 3.0 : fx < 3.5 ? 3.6 : fx < 4.5 ? 3.4 : fx < 5.5 ? 2.6 : 2.2;
    float k = rmLamp(q, n, L, reach) * mix(1.0, up, ceilDim);
    if (fx > 0.5 && fx < 1.5) {
      // A drum is open above and below; its cloth dims what passes the side.
      vec3 v = q - L;
      float rise = abs(v.y) / max(length(v.xz), 0.01);
      return rmLamp(q, n, L, 3.4) * mix(0.42, 1.0, smoothstep(0.36, 0.56, rise)) * mix(1.0, 0.7, ceilDim);
    }
    return fx > 3.5 && fx < 4.5 ? k * rmCone(q, L, down, 0.5) : k;
  }
  if (fx < 7.5) {
    // Two downlights throw pools on the floor and scallops on the walls.
    vec3 a = vec3(cx - hw * 0.5, ceilY - 0.02, -depth * 0.5), b = vec3(cx + hw * 0.5, ceilY - 0.02, -depth * 0.5);
    return (rmLamp(q, n, a, 1.6) * rmCone(q, a, down, 0.35) + rmLamp(q, n, b, 1.6) * rmCone(q, b, down, 0.35)) * (1.0 - 0.8 * ceilDim);
  }
  if (fx < 8.5) {
    // Track spots aim at the back wall.
    vec3 axis = RM_AIM, at = vec3(cx, ceilY - 0.1, -depth * 0.35);
    float wash = rmLamp(q, n, at, 2.6) * rmCone(q, at, axis, 0.45) * (1.0 - ceilDim) + 0.07 * ceilDim;
    // Each head throws its own pool; a point takes the nearest one.
    vec3 v = q - vec3(cx + rmHead(q.x - cx, hw), at.y - 0.09, at.z);
    float far = length(v);
    return wash * 0.55 + 1.7 * smoothstep(0.978, 0.997, dot(v / far, axis)) * max(-dot(n, v / far), 0.0) / (0.4 + far * far * 0.16);
  }
  if (fx < 9.5) return rmLamp(q, n, vec3(cx, ceilY - 0.05, -depth * 0.5), 2.6) * mix(1.0, 0.25, ceilDim);
  if (fx < 10.5) {
    // A cove strip washes the ceiling from the back wall.
    float off = q.z + depth;
    if (ceilDim > 0.5) return 0.1 + 2.7 * exp(-max(off - 0.1, 0.0) * 1.35);
    // The wall above the ledge is lit straight on; below it, only by the ceiling.
    if (n.z > 0.5 && off < 0.05 && q.y > ceilY - 0.13) return 2.9;
    return rmLamp(q, n, vec3(q.x, ceilY - 0.05, -depth + 0.75), 0.85) + 0.05;
  }
  if (fx < 11.5) {
    // The strip runs the length of the cabinets, short of the fridge.
    vec3 v = vec3(clamp(q.x, L.x - rmCounter + 0.06, L.x + rmCounter - 0.81), L.y, L.z) - q;
    float r2 = dot(v, v);
    return max(dot(n, v * inversesqrt(r2)), 0.0) * 1.5 / (0.3 + r2 * 2.2) * step(q.y, L.y) + 0.14 + 0.3 * rmLamp(q, n, vec3(cx, ceilY - 0.05, -depth * 0.5), 1.0);
  }
  if (fx < 15.5) {
    // Floor, table and desk lamps sit low: the ceiling gets little.
    float reach = fx < 12.5 ? 2.4 : fx < 13.5 ? 2.2 : fx < 14.5 ? 1.8 : 1.4;
    float k = rmLamp(q, n, L, reach) * mix(1.0, 0.35, ceilDim);
    return fx > 14.5 || fx < 12.5 ? k * rmCone(q, L, down, fx < 12.5 ? 0.6 : 0.5) : k;
  }
  if (fx < 16.5) {
    // Fairy lights light the wall along their whole length.
    vec3 v = vec3(clamp(q.x, cx - hw * 0.9, cx + hw * 0.9), ceilY - 0.42, -depth + 0.3) - q;
    float r2 = dot(v, v);
    return (0.25 + max(dot(n, v * inversesqrt(r2)), 0.0)) * 0.2 / (0.3 + r2 * 0.9);
  }
  if (fx < 17.5) return rmLamp(q, n, L, 1.6) * rmCone(q, L, down, 0.55);
  // A neon ring lights the wall in a ring too, and the room from a little way out.
  if (n.z > 0.5 && q.z + depth < 0.05) { float r = length(q.xy - L.xy); return 1.5 * exp(-abs(r - 0.25) * 8.0) + 0.5 * exp(-r * 1.3); }
  return rmLamp(q, n, L + vec3(0.0, 0.0, 0.35), 1.3);
}
// Furniture: boxes and balls in the room's box, built per pixel.
#define RM_NB ${MAX_BOXES}
vec3 rmB0[RM_NB];
vec3 rmB1[RM_NB];
float rmBM[RM_NB];
int rmNB;
vec4 rmS[${MAX_BALLS}];
float rmSM[${MAX_BALLS}];
int rmNS;
float rmX0, rmX1, rmZ0, rmF, rmCeil;
// The back wall's doorway: left, right, and 0 none, 1 shut, 2 open.
vec3 rmDr;
// What the doorway shows: 0 a guess, 1 the entry, 2 a bath, 3 a closet, 4 a hall.
float rmBkUse = 0.0;
// The room's record in the layout texture: its first texel.
ivec2 rmAt;
vec4 rmRec(int i) { return texelFetch(tLayout, rmAt + ivec2(i, 0), 0); }
// How much a figure by the glass shades the cloth in front of it.
float rmShade;
// 1 when cloth hides the whole pixel: the room is not drawn.
float rmSkip = 0.0;
// One pixel in metres at the glass: a long lens keeps edges sharp.
float rmPx;
${ART_GLSL}
// The fixtures in three dimensions: the ray starts at o, measured from the lamp.
// An upright tube of radius r: the near and the far hit; x is above y when it misses.
vec2 rmTube(vec3 o, vec3 d, float r) {
  float a = dot(d.xz, d.xz), b = dot(o.xz, d.xz), k = b * b - a * (dot(o.xz, o.xz) - r * r);
  return k < 0.0 ? vec2(1.0, -1.0) : (vec2(-b) + vec2(-1.0, 1.0) * sqrt(k)) / a;
}
// Lays a small upright metal part over the picture.
void rmRod(inout vec3 c, vec3 o, vec3 d, float r, float y0, float y1, vec3 metal, vec3 lit) {
  float a = length(d.xz), s = (o.x * d.z - o.z * d.x) / a, y = o.y - d.y * dot(o.xz, d.xz) / (a * a);
  float k = smoothstep(rmPx, -rmPx, abs(s) - r) * smoothstep(-rmPx, rmPx, min(y - y0, y1 - y)) * min(1.0, r * 2.0 / rmPx);
  // Round metal: one bright line, dark edges.
  float u = s / r;
  c = mix(c, metal * (lit * (0.16 + 0.9 * exp(-(u + 0.3) * (u + 0.3) * 9.0)) + 0.02) * (1.0 - 0.5 * u * u), k);
}
const vec3 RM_BRASS = vec3(0.85, 0.56, 0.24);
// What stands nearer than this hides a lamp's wires.
float rmT;
// A round plate, on the ceiling or the floor: its side, and the face the eye sees.
void rmPlate(inout vec3 c, vec3 o, vec3 d, float r, float drop, vec3 metal, vec3 lit) {
  float y = drop - 0.028;
  vec2 q = rmTube(o, d, r + rmPx);
  if (q.x > q.y) return;
  float ys = o.y + d.y * q.x, tb = ((d.y > 0.0 ? y : drop) - o.y) / d.y, rb = length(o.xz + d.xz * tb), u = (o.x + d.x * q.x) / r;
  c = mix(c, metal * (lit * (0.1 + 0.5 * exp(-(u + 0.3) * (u + 0.3) * 9.0)) + 0.02), smoothstep(-rmPx, rmPx, min(ys - y, drop - ys)));
  if (tb > 0.0 && rb < r) rmT = min(rmT, tb);
  if (tb > 0.0) c = mix(c, metal * (lit * (0.32 + 0.2 * smoothstep(0.9, 1.0, rb / r)) + 0.02), smoothstep(rmPx, -rmPx, rb - r));
}
// Lays a thin wire from a to b over the picture.
void rmWire(inout vec3 c, vec3 o, vec3 d, vec3 a, vec3 b, float r, vec3 metal, vec3 lit) {
  vec3 u = b - a, w = a - o;
  float uu = dot(u, u), ud = dot(u, d), k = clamp((dot(w, d) * ud - dot(w, u)) / (uu - ud * ud), 0.0, 1.0);
  vec3 q = w + u * k;
  float s = length(q - d * dot(q, d));
  c = mix(c, metal * (lit * 0.55 * (1.0 - 0.6 * min(s * s / (r * r), 1.0)) + 0.02), smoothstep(rmPx, -rmPx, s - r) * min(1.0, r * 2.0 / rmPx) * step(dot(q, d), rmT));
}
// The glow in the air fades before the lamp's bounds cut it.
float rmFade;
// Opal glass: the bulb glows through the middle, and the edge falls off.
float rmGlobe(inout vec3 c, vec3 o, vec3 d, float r, vec3 lit, float t) {
  float near = -dot(o, d), b = length(o + d * near), k = smoothstep(rmPx, -rmPx, b - r);
  if (near > t) return t;
  // Its glow hangs in the air round it.
  c += lit * rmFade * 0.42 * r * r / max(b * b, 0.42 * r * r) * (1.0 - k);
  if (k <= 0.0) return t;
  float face = sqrt(max(1.0 - b * b / (r * r), 0.0));
  vec3 n = (o + d * (near - face * r)) / r;
  // The glass dims under its cap, and the pale floor lifts its lower half.
  vec3 opal = lit * (0.42 + 0.85 * face + 2.6 * exp(-b * b / (r * r) * 4.0)) * (1.0 - 0.3 * smoothstep(0.55, 1.0, n.y)) * (1.0 - 0.08 * n.y);
  // Unlit, it is a pale ball with one soft window in it.
  opal += vec3(0.05, 0.054, 0.062) * (0.35 + 0.65 * face) + vec3(0.05) * (1.0 - smoothstep(0.1, 0.3, length(n.xy - vec2(-0.4, 0.42))));
  c = mix(c, opal, k);
  return near - face * r;
}
// A chandelier: a brass hoop on three wires, with eight candles.
float rmRing(inout vec3 c, vec3 o, vec3 d, vec3 lit, float t) {
  const float R = 0.33, H = 0.016;
  vec2 q = rmTube(o, d, R);
  float hit = t;
  // Pass 0 draws the far half, pass 1 the near half.
  for (int far = 0; far < 2; far++) {
    float way = far == 0 ? 1.0 : -1.0;
    for (int i = 0; i < 3; i++) {
      float a = float(i) * 2.0944 + 0.5;
      vec3 e = vec3(cos(a) * R, H, sin(a) * R);
      if (dot(e.xz, d.xz) * way > 0.0) rmWire(c, o, d, e, vec3(0.0, 0.27, 0.0), 0.0035, RM_BRASS, lit);
    }
    if (q.x < q.y) {
      float tq = far == 0 ? q.y : q.x, y = o.y + d.y * tq, k = smoothstep(-rmPx, rmPx, H - abs(y)) * min(1.0, H * 2.0 / rmPx);
      vec2 n = (o.xz + d.xz * tq) / R;
      // The far half shows its lit inner face.
      vec3 band = RM_BRASS * (far == 0 ? lit * 0.95 : lit * (0.14 + 0.8 * exp(-(n.x + 0.3) * (n.x + 0.3) * 14.0) + 0.5 * smoothstep(0.4, 1.0, y / H))) + 0.01;
      c = mix(c, band, k);
      if (k > 0.5) hit = min(hit, tq);
    }
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.7854 + 0.2;
      vec3 e = vec3(cos(a) * R, 0.0, sin(a) * R);
      if (dot(e.xz, d.xz) * way <= 0.0) continue;
      vec3 v = o - e;
      rmRod(c, v, d, 0.019, H, H + 0.008, RM_BRASS, lit);
      rmRod(c, v, d, 0.011, H + 0.008, 0.085, vec3(0.8, 0.74, 0.62), lit * 0.9 + 0.03);
      // A flame-shaped bulb: narrow at the tip.
      v.y -= 0.107;
      vec3 w = v - d * dot(v, d);
      float g = length(vec2(length(w.xz) * (1.0 + 14.0 * max(w.y, 0.0)), w.y * 0.5)), k = smoothstep(0.013 + rmPx, 0.013 - rmPx, g) * min(1.0, 0.026 / rmPx);
      c += lit * 0.00035 / max(g * g, 0.0003) * (1.0 - k);
      c = mix(c, lit * 3.6 + 0.05, k);
    }
    if (far == 0) rmRod(c, o, d, 0.016, 0.25, 0.3, RM_BRASS, lit);
  }
  return hit;
}
// An enamel cone: dark outside, white inside, with its bulb in view from below.
float rmConeShade(inout vec3 c, vec3 o, vec3 d, bool steel, float tip, vec3 lit, float t) {
  // The radius grows by S for each metre down from the tip at Y.
  const float S = 0.62, Y = 0.08, LOW = -0.28;
  vec3 v = vec3(o.x, o.y - Y, o.z);
  float a = dot(d.xz, d.xz) - S * S * d.y * d.y, b = dot(v.xz, d.xz) - S * S * v.y * d.y, k = b * b - a * (dot(v.xz, v.xz) - S * S * v.y * v.y);
  if (k < 0.0 || abs(a) < 1e-5) return t;
  float w = sqrt(k) / abs(a), hit = t;
  // No glow above the closed top.
  rmFade *= step(o.y - dot(o, d) * d.y, 0.0);
  for (int i = 0; i < 2; i++) {
    float q = -b / a + (i == 0 ? w : -w);
    vec3 f = o + d * q;
    float edge = smoothstep(-rmPx, rmPx, min(f.y - LOW, tip - f.y));
    if (edge > 0.0 && q > 0.0) {
      vec3 n = normalize(vec3(f.xz / max(length(f.xz), 0.001), S).xzy);
      float face = -dot(n, d);
      // White enamel catches the bulb; it is brightest level with it.
      vec3 e = lit * (0.9 + 1.5 * exp(-(f.y + 0.2) * (f.y + 0.2) * 90.0)) + 0.03;
      if (face > 0.0) {
        // Green enamel: light from the floor, one soft streak, a pale rolled lip.
        // An arc lamp's shade is brushed steel.
        e = (steel ? vec3(0.42, 0.41, 0.39) : vec3(0.07, 0.16, 0.12)) * (lit * (0.3 + 0.35 * face) + 0.06) + (lit * 0.3 + 0.012) * exp(-pow((n.x + 0.38) * 7.0, 2.0));
        e = mix(e, vec3(0.8, 0.76, 0.68) * (lit * 0.5 + 0.02), smoothstep(LOW + 0.011, LOW + 0.007, f.y));
      }
      c = mix(c, e, edge);
      if (edge > 0.5) hit = q;
    }
    // The bulb hangs between the far wall and the near one.
    if (i == 0) rmGlobe(c, o - vec3(0.0, -0.225, 0.0), d, 0.045, lit * 1.5, hit);
  }
  return hit;
}
// A paper lantern: thin paper on bamboo hoops, open above and below.
float rmLantern(inout vec3 c, vec3 o, vec3 d, vec3 lit, float t) {
  const float R = 0.3;
  float near = -dot(o, d), b = length(o + d * near), k = smoothstep(rmPx, -rmPx, b - R);
  c += lit * rmFade * 0.03 / max(b * b, 0.05) * (1.0 - k);
  if (k <= 0.0) return t;
  float face = sqrt(max(1.0 - b * b / (R * R), 0.0)), q = near - face * R;
  vec3 n = (o + d * q) / R;
  // The hoops wander a little, as hand-tied bamboo does.
  float turn = atan(n.x, n.z), row = n.y * 9.5 + 0.09 * sin(turn * 3.0 + n.y * 5.0), off = abs(fract(row) - 0.5), px = rmPx / R * 9.5 / max(sqrt(1.0 - n.y * n.y), 0.2);
  float fine = clamp(0.16 / px, 0.0, 1.0), hoop = smoothstep(0.045 + px, 0.045, off) * fine;
  // The bulb shows through as a soft hot middle; the paper dulls at the edge.
  vec3 e = lit * vec3(1.0, 0.93, 0.82) * (0.5 + 0.62 * face + 1.5 * exp(-b * b / (R * R) * 5.5));
  // Paper sags between its hoops, and creases where the sheets meet.
  e *= 1.0 + 0.1 * fine * (off - 0.25) * 4.0 * (0.4 + abs(n.y)) - 0.07 * fine * smoothstep(0.03, 0.0, abs(fract(turn * 1.2732) - 0.5) * 0.7854);
  e = mix(e, e * vec3(0.66, 0.54, 0.4), hoop * 0.75) + vec3(0.05, 0.049, 0.046) * (0.35 + 0.65 * face);
  // Through the lower mouth the bulb is bare.
  float mouth = length(n.xz);
  if (n.y < 0.0) e = mix(e, lit * (2.2 + 2.0 * exp(-mouth * mouth * 40.0)) + 0.02, smoothstep(0.3 + rmPx / R, 0.3, mouth));
  else e = mix(e, lit * 0.35 + 0.01, smoothstep(0.24 + rmPx / R, 0.24, mouth));
  e = mix(e, vec3(0.1, 0.07, 0.04) * (lit + 0.1), smoothstep(0.02 + rmPx / R, 0.02, abs(mouth - (n.y < 0.0 ? 0.31 : 0.25))) * step(0.5, abs(n.y)) * fine);
  c = mix(c, e, k);
  return k > 0.5 ? q : t;
}
// A clear bulb: thin glass, a brass holder, and a cage of glowing wire.
float rmBulb(inout vec3 c, vec3 o, vec3 d, vec3 lit, float t) {
  float a = length(d.xz), s = (o.x * d.z - o.z * d.x) / a, y = o.y - d.y * dot(o.xz, d.xz) / (a * a), b2 = s * s + y * y;
  // Round below, drawn in to a neck above.
  float w = y < 0.0 ? sqrt(max(0.0036 - y * y, 0.0)) : mix(0.06, 0.019, smoothstep(0.0, 0.085, y));
  float k = smoothstep(-rmPx, rmPx, w - abs(s)) * step(-0.06, y) * step(y, 0.09), u = min(abs(s) / max(w, 0.001), 1.0);
  c += lit * rmFade * 0.007 / max(b2, 0.004) * (1.0 - 0.85 * k);
  // Glass shows at its edge, and in one window high on the side.
  c *= 1.0 - k * (0.12 + 0.5 * u * u * u * u);
  c += k * ((lit * 0.22 + 0.03) * u * u * u * u * u * u * u * u + (lit * 0.25 + 0.04) * (1.0 - smoothstep(0.006, 0.012 + rmPx, length(vec2(s + 0.028, (y - 0.016) * 0.5)))));
  // Four wires stand in a ring, wide in the middle and tied at both ends.
  vec4 x = 0.031 * cos(atan(d.x, d.z) + vec4(0.4, 1.97, 3.54, 5.11)) * cos(clamp(y * 34.0, -1.4, 1.4)), g = abs(vec4(s) - x);
  float m = min(min(g.x, g.y), min(g.z, g.w)), run = smoothstep(0.044 + rmPx, 0.044, abs(y));
  c = mix(c, lit * 7.0 + vec3(0.06, 0.045, 0.03), smoothstep(0.0012 + rmPx, 0.0012, m) * run * min(1.0, 0.005 / rmPx));
  c += lit * run * 0.00005 / (m * m + 0.00004) * k;
  rmRod(c, o, d, 0.022, 0.078, 0.125, RM_BRASS, lit);
  return k > 0.5 ? min(t, -dot(o, d)) : t;
}
// Built-in strips. Cove: a plaster ledge that hides its light. Cabinet: a slim metal channel.
float rmStrip(inout vec3 c, vec3 o, vec3 d, vec3 e, bool cove, vec3 lit, float t) {
  vec3 m = -o / d, w = e / abs(d);
  float a = max(max(m.x - w.x, m.y - w.y), m.z - w.z), b = min(min(m.x + w.x, m.y + w.y), m.z + w.z);
  if (a >= b || a <= 0.0 || a >= t) return t;
  float y = (o.y + d.y * a) / e.y;
  bool under = m.y - w.y >= a;
  vec3 s;
  // Light spills over the ledge's top edge; its underside keeps the dark.
  if (cove) s = under ? (d.y > 0.0 ? lit * 0.075 + 0.008 : lit * 2.4) : lit * (0.17 + 0.06 * y + 0.9 * smoothstep(0.8, 1.0, y)) + 0.015;
  // The channel: frosted below, brushed metal above.
  else s = under && d.y > 0.0 ? lit * 4.5 : mix(lit * 3.2, vec3(0.5, 0.51, 0.53) * (lit * 0.22 + 0.03), smoothstep(-0.25, 0.0, y));
  c = mix(c, s, min(1.0, e.y * 2.0 / rmPx));
  return a;
}
// Fairy lights: a dark wire in swags between pins, with small warm bulbs under it.
void rmFairy(inout vec3 c, vec3 o, vec3 d, float hw, vec3 lit, float t) {
  // o is measured from the middle of the string, at the height of its pins.
  float tc = -o.z / d.z, run = hw * 0.9;
  vec2 f = o.xy + d.xy * tc;
  if (tc > t || tc < 0.0 || abs(f.x) > run || abs(f.y + 0.12) > 0.5) return;
  float span = 2.0 * run / max(floor(2.0 * run / 1.15 + 0.5), 1.0), s = fract((f.x + run) / span) * 2.0 - 1.0;
  float y = -0.2 * (1.0 - s * s), slope = 0.8 * s / span, off = abs(f.y - y) / sqrt(1.0 + slope * slope);
  // The wall behind takes a soft line of light.
  c += lit * 0.1 * exp(-off * 9.0);
  c = mix(c, vec3(0.02, 0.025, 0.02), smoothstep(0.0025 + rmPx, 0.0025, off) * min(1.0, 0.005 / rmPx) * 0.85);
  // A pin holds each end of a swag.
  c = mix(c, RM_BRASS * (lit * 0.4 + 0.02), smoothstep(0.006 + rmPx, 0.006, length(vec2((1.0 - abs(s)) * span * 0.5, f.y))));
  float i = floor(f.x / 0.105 + 0.5), bx = i * 0.105, bs = fract((bx + run) / span) * 2.0 - 1.0;
  vec2 g = f - vec2(bx, -0.2 * (1.0 - bs * bs) - 0.017);
  // Each bulb drifts a little in brightness on its own.
  float b = length(g * vec2(1.35, 1.0)), glow = 0.75 + 0.25 * sin(uRoomT * (0.5 + 0.4 * fract(i * 0.37)) + i * 1.7);
  c += lit * glow * 0.0009 / max(b * b, 0.0002);
  c = mix(c, lit * glow * 5.0 + 0.05, smoothstep(0.0105 + rmPx, 0.0105 - rmPx, b) * min(1.0, 0.021 / rmPx));
}
// A neon ring: a glass tube held off the wall, open at the bottom, with its cable.
void rmNeon(inout vec3 c, vec3 o, vec3 d, float low, float seed, vec3 lit, float t) {
  // The room behind the ring is the wall, so the cable hangs there.
  float tc = -o.z / d.z;
  vec2 f = o.xy + d.xy * tc;
  if (tc > t || tc < 0.0 || abs(f.x) > 0.6 || f.y > 0.6) return;
  // Now and then it buzzes off for a moment.
  lit *= step(0.03, rmHash(vec2(floor(uRoomT * 9.0), seed)));
  c = mix(c, vec3(0.015), smoothstep(0.003 + rmPx, 0.003, abs(f.x - 0.012 * sin(f.y * 5.0))) * step(f.y, -0.25) * step(low, f.y) * min(1.0, 0.006 / rmPx));
  float r = length(f), off = abs(r - 0.25), ang = abs(atan(f.x, -f.y));
  // The two ends stop short of each other, in black caps.
  float tube = smoothstep(0.011 + rmPx, 0.011 - rmPx, off) * min(1.0, 0.022 / rmPx), gap = smoothstep(0.075, 0.085, ang), cap = step(ang, 0.17) * gap;
  float u = min(off / 0.011, 1.0);
  c += lit * 0.0011 / max(off * off, 0.0006) * smoothstep(0.1, 0.3, ang);
  vec3 gas = mix(lit * 3.0 + dot(lit, vec3(0.333)) * 3.4, lit * 2.6, u * u) + vec3(0.06) * (1.0 - u * u);
  c = mix(c, mix(gas, vec3(0.02) + lit * 0.03, cap), tube * gap);
  // Three clear clips hold it.
  vec2 k = vec2(abs(f.x) - 0.2165, f.y + 0.125);
  float clip = min(length(k), length(f - vec2(0.0, 0.25)));
  c = mix(c, vec3(0.3) * (lit + 0.06), 0.6 * smoothstep(0.017 + rmPx, 0.017, clip) * smoothstep(0.009, 0.012, off));
}
// Track spots: a black rail under the ceiling, and heads that aim at the back wall.
float rmTrack(inout vec3 c, vec3 o, vec3 d, float hw, vec3 lit, float t) {
  // o is measured from the ceiling, over the middle of the rail.
  vec3 e = vec3(hw * 0.7 + 0.1, 0.014, 0.017), m = -(o + vec3(0.0, 0.014, 0.0)) / d, w = e / abs(d);
  float a = max(max(m.x - w.x, m.y - w.y), m.z - w.z), b = min(min(m.x + w.x, m.y + w.y), m.z + w.z), hit = t;
  if (a < b && a > 0.0 && a < t) { c = vec3(0.022) + lit * (m.y - w.y >= a ? 0.05 : 0.018); hit = a; }
  // One head is worked out: the one nearest to the ray.
  float near = -o.z / d.z;
  vec3 v = o - vec3(rmHead(o.x + d.x * near, hw), -0.105, 0.0);
  if (near > t || near < 0.0) return hit;
  rmRod(c, v, d, 0.007, 0.02, 0.08, vec3(0.1), lit);
  // A capped tube along the aim: side first, then the end that faces the eye.
  const vec3 axis = RM_AIM;
  const float R = 0.037, H = 0.062;
  float da = dot(d, axis), va = dot(v, axis), A = 1.0 - da * da, B = dot(v, d) - va * da, k = B * B - A * (dot(v, v) - va * va - R * R);
  if (k <= 0.0) return hit;
  float q = (-B - sqrt(k)) / A, y = va + da * q, cap = da > 0.0 ? -1.0 : 1.0;
  if (abs(y) > H) {
    q = (cap * H - va) / da;
    vec3 f = v + d * q;
    float r = length(f - axis * cap * H);
    if (r > R) return hit;
    // The front end is the lens; the back end is plain, with a pale edge.
    c = cap > 0.0 ? lit * (0.5 + 5.0 * smoothstep(R * 0.8, R * 0.5, r)) : vec3(0.03) + lit * (0.07 + 0.12 * smoothstep(R * 0.8, R, r));
  } else {
    vec3 n = (v + d * q - axis * y) / R;
    c = vec3(0.028) + lit * (0.03 + 0.22 * exp(-(n.x + 0.45) * (n.x + 0.45) * 14.0) + 0.5 * smoothstep(H - 0.008, H, y));
  }
  return min(hit, q);
}
// A flush light: an opal dish held to the ceiling by a brass ring.
float rmDish(inout vec3 c, vec3 o, vec3 d, vec3 lit, float t) {
  const float R = 0.19, DROP = 0.08;
  // The dish is half a ball pressed flat, so the ray is stretched to meet it.
  vec3 s = vec3(1.0 / R, 1.0 / DROP, 1.0 / R), v = (o + vec3(0.0, 0.02, 0.0)) * s, w = d * s;
  float a = dot(w, w), b = dot(v, w), k = b * b - a * (dot(v, v) - 1.0), hit = t, near = -b / a;
  if (near - 0.25 > t || near < 0.0) return t;
  // The ceiling round the dish catches its light.
  float top = -o.y / d.y, r = length(o.xz + d.xz * top);
  if (top <= t + 0.02) c += lit * 0.05 * exp(-r * 3.5);
  if (k > 0.0 && near < t + 0.02) {
    float q = near - sqrt(k) / a;
    vec3 n = v + w * q;
    float face = max(-dot(normalize(n * s), d), 0.0);
    if (n.y < 0.0) { c = lit * (0.4 + 2.1 * face * face) + vec3(0.05, 0.052, 0.056) * (0.4 + 0.6 * face); hit = q; }
  }
  vec2 g = rmTube(o, d, R + 0.012);
  float y = o.y + d.y * g.x, u = (o.x + d.x * g.x) / R;
  if (g.x < g.y) c = mix(c, RM_BRASS * (lit * (0.05 + 1.1 * exp(-(u + 0.35) * (u + 0.35) * 40.0) + 0.6 * (1.0 - smoothstep(-0.033, -0.028, y))) + 0.015), smoothstep(-rmPx, rmPx, min(-y, y + 0.036)));
  return hit;
}
// Draws a hanging or standing lamp and gives the distance to it, or t when the ray misses.
// drop is the height from the lamp to the ceiling, or to the floor for a standing lamp.
// side is where an arc lamp's base stands from its shade.
float rmPendant(inout vec3 c, vec3 o, vec3 d, float fx, float drop, float side, vec3 tint, float on, float t) {
  float near = -dot(o, d), top = fx < 0.5 ? 0.17 : fx < 1.5 ? 0.12 : fx < 3.5 ? 0.28 : fx < 4.5 ? 0.04 : fx < 5.5 ? 0.29 : 0.12, hit = t;
  float wide = length(o.xz + d.xz * near);
  bool stands = fx > 11.5, arc = stands && fx < 12.5;
  if (near > t && !stands || near < 0.0 || wide > (arc ? 1.3 : 0.6)) return t;
  rmT = t;
  rmFade = 1.0 - smoothstep(0.3, 0.5, wide);
  vec3 lit = tint * on;
  // The cord and the rose on the ceiling.
  bool table = fx > 13.5 && fx < 14.5, desk = fx > 14.5;
  // x: where the plate stands; y: its radius; z: its top.
  vec3 pl = arc ? vec3(side, 0.16, 0.028 - drop) : table ? vec3(0.0, 0.26, -0.5) : desk ? vec3(0.07, 0.055, -0.262) : vec3(0.0, fx > 1.5 && fx < 2.5 ? 0.19 : 0.06, drop);
  if (fx < 12.5 || fx > 13.5) rmPlate(c, o - vec3(pl.x, 0.0, 0.0), d, pl.y, pl.z, table ? vec3(0.62, 0.4, 0.22) : RM_BRASS, arc ? lit * 0.4 : table ? lit * 1.6 : lit);
  if (stands) {
    // Sixteen short lengths make the steel arc; three oak legs hold a tripod or a table.
    // A desk lamp has two arms.
    for (int i = 0; i < (arc ? 16 : desk ? 2 : 3); i++) {
      float u = float(i) / 16.0, v = u + 0.0625, g = float(i) * 2.0944 + 0.6;
      vec3 a = vec3(cos(g) * 0.035, -0.16, sin(g) * 0.035), b = vec3(cos(g) * 0.32, -drop, sin(g) * 0.32);
      if (table) { a = vec3(cos(g) * 0.19, -0.528, sin(g) * 0.19); b.xz *= 0.78; }
      if (desk) { a = i == 0 ? vec3(0.07, -0.27, 0.0) : vec3(0.13, -0.08, 0.0); b = i == 0 ? vec3(0.13, -0.08, 0.0) : vec3(0.015, 0.045, 0.0); }
      if (arc) {
        a = vec3(side * (1.0 - pow(u, 2.2)), mix(0.028 - drop, 0.17, 1.0 - pow(1.0 - u, 2.4)) + 0.26 * sin(3.1416 * u), 0.0);
        b = vec3(side * (1.0 - pow(v, 2.2)), mix(0.028 - drop, 0.17, 1.0 - pow(1.0 - v, 2.4)) + 0.26 * sin(3.1416 * v), 0.0);
      }
      rmWire(c, o, d, a, b, arc ? 0.011 : desk ? 0.0055 : 0.014, arc ? vec3(0.62, 0.6, 0.57) : desk ? RM_BRASS : vec3(0.6, 0.37, 0.19), lit);
    }
    if (near > t || wide > 0.6) return t;
    if (table) {
      // A glazed jar stands on the table and carries the shade.
      rmRod(c, o, d, 0.012, -0.3, -0.08, RM_BRASS, lit);
      const vec3 k = vec3(11.0, 8.5, 11.0);
      vec3 v = (o + vec3(0.0, 0.383, 0.0)) * k, w = d * k;
      float a = dot(w, w), b = dot(v, w), m = b * b - a * (dot(v, v) - 1.0);
      if (m > 0.0) {
        vec3 n = normalize((v + w * ((-b - sqrt(m)) / a)) * k);
        float face = max(-dot(n, d), 0.0);
        c = vec3(0.1, 0.24, 0.29) * (lit * (0.22 + 0.75 * max(n.y, 0.0) + 0.25 * max(-n.y, 0.0)) + 0.03) + (lit * 0.5 + 0.015) * exp(-dot(n.xy - vec2(-0.35, 0.5), n.xy - vec2(-0.35, 0.5)) * 22.0) + lit * 0.05 * pow(1.0 - face, 3.0);
      }
    }
  } else if (fx < 1.5 || fx > 2.5) rmRod(c, o, d, 0.005, top, drop - 0.028, fx > 2.5 && fx < 3.5 ? RM_BRASS : vec3(0.1), lit);
  if (fx < 0.5) {
    rmRod(c, o, d, 0.042, 0.158, 0.215, RM_BRASS, lit);
    return rmGlobe(c, o, d, 0.17, lit, t);
  }
  if (fx > 5.5 && !stands) return rmBulb(c, o, d, lit, t);
  if (fx > 4.5 && !stands) return rmLantern(c, o, d, lit, t);
  if (fx > 3.5 && fx < 12.5 || desk) {
    if (arc) o.y -= 0.12;
    // A desk lamp has the same shade, small and tipped: the ray is turned and stretched.
    float big = 1.0;
    if (desk) {
      big = 2.5;
      const mat2 tip = mat2(0.921, 0.389, -0.389, 0.921);
      o.y -= 0.04;
      o.xy = tip * o.xy * big; o.z *= big; d.xy = tip * d.xy;
      rmPx *= big;
    }
    rmRod(c, o, d, 0.03, -0.012, 0.05, RM_BRASS, lit * 0.6);
    hit = rmConeShade(c, o, d, arc, desk ? 0.07 : 0.0, lit, t * big) / big;
    rmPx /= big;
    return hit;
  }
  if (fx > 2.5 && !stands) return rmRing(c, o, d, lit, t);
  if (fx > 1.5 && !stands) {
    // Three globes on their own cords, drawn far to near.
    vec3 g[3] = vec3[3](vec3(-0.14, 0.02, 0.06), vec3(0.13, 0.13, 0.08), vec3(0.03, -0.16, -0.12));
    for (int i = 0; i < 2; i++) for (int j = 0; j < 2 - i; j++) if (dot(g[j], d) < dot(g[j + 1], d)) { vec3 w = g[j]; g[j] = g[j + 1]; g[j + 1] = w; }
    for (int i = 0; i < 3; i++) {
      vec3 q = o - g[i];
      rmRod(c, q, d, 0.004, 0.1, drop - 0.028 - g[i].y, vec3(0.1), lit);
      rmRod(c, q, d, 0.024, 0.088, 0.13, RM_BRASS, lit);
      hit = rmGlobe(c, q, d, 0.095, lit * 0.9, hit);
    }
    return hit;
  }
  // A drum of cloth: two brass rims, an inside, and a diffuser above the lower rim.
  float r = table ? 0.165 : stands ? 0.2 : 0.27, h = table ? 0.1 : stands ? 0.13 : 0.12;
  vec2 q = rmTube(o, d, r);
  if (q.x > q.y) return t;
  float yf = o.y + d.y * q.y, yn = o.y + d.y * q.x;
  // The far wall shows its lit inside through either opening.
  float kf = smoothstep(-rmPx, rmPx, h - abs(yf));
  vec3 inside = lit * (1.5 + 0.9 * exp(-yf * yf * 60.0)) + vec3(0.03);
  c = mix(c, mix(RM_BRASS * (lit * 0.5 + 0.02), inside, smoothstep(0.006, 0.009, h - abs(yf))), kf);
  if (kf > 0.5) hit = q.y;
  float td = (-h + 0.02 - o.y) / d.y, rd = length(o.xz + d.xz * td);
  if (td > 0.0 && rd < r - 0.004 && d.y > 0.0) { c = lit * (1.5 + 1.4 * exp(-rd * rd * 45.0)) + vec3(0.035); hit = td; }
  float kn = smoothstep(-rmPx, rmPx, h - abs(yn));
  if (kn > 0.0) {
    vec3 n = vec3(o.xz + d.xz * q.x, 0.0).xzy / r;
    float face = max(-dot(n, d) / length(d.xz), 0.0), ang = atan(n.x, n.z);
    // The weave: fine threads, gone when they fall under a pixel.
    float fine = 1.0 - smoothstep(0.0012, 0.004, rmPx), weave = 1.0 + fine * 0.09 * (sin(ang * 420.0) * sin(yn * 1500.0) + 0.6 * (rmHash(vec2(floor(yn * 240.0), 3.0)) - 0.5));
    // One seam runs down the cloth.
    weave *= 1.0 - 0.14 * (1.0 - smoothstep(0.004, 0.012, abs(ang - 0.9)));
    vec3 cloth = lit * vec3(1.0, 0.9, 0.78) * (0.26 + 1.35 * pow(face, 3.0) * exp(-yn * yn * 70.0) + 0.2 * face) * weave;
    cloth += vec3(0.045, 0.043, 0.04) * (0.4 + 0.6 * face);
    vec3 rim = RM_BRASS * (lit * (0.2 + 0.7 * exp(-(n.x + 0.3) * (n.x + 0.3) * 6.0)) + 0.02);
    c = mix(c, mix(rim, cloth, smoothstep(0.006, 0.009, h - abs(yn))), kn);
    if (kn > 0.5) hit = q.x;
  }
  return hit;
}
// The lamp's light on the back of the cloth: spread, and straight through.
vec2 rmHot;
// The view ray, for rooms that repeat their furniture.
vec3 rmP, rmV;
float rmSeed;
// A disco ball: its centre, and 1 when the room has one.
vec4 rmDisco;
// How far glass runs along the left and right walls.
vec2 rmGl;
// 1 where the ray leaves through the room's other window, with nothing before it.
float rmOpen = 0.0;
// The TV: its screen's centre z, bottom y, wall side, and 1 when present.
vec4 rmTvA;
void rmBx(float x0, float x1, float y0, float y1, float z0, float z1, float m) {
  if (rmNB >= RM_NB) return;
  // A street set is clipped to its walls; a layout already fits its room.
  vec3 a = vec3(min(x0, x1), rmF + y0, min(z0, z1)), b = vec3(max(x0, x1), rmF + y1, max(z0, z1));
  if (rmUse < 0.5 || rmUse > 5.5) { a.xz = max(a.xz, vec2(rmX0, rmZ0)); b.xz = min(b.xz, vec2(rmX1, -0.05)); }
  // A box clipped to nothing is dropped.
  if (any(greaterThanEqual(a, b))) return;
  rmB0[rmNB] = a;
  rmB1[rmNB] = b;
  rmBM[rmNB] = m;
  rmNB++;
}
// A piece against a side wall, a to b metres out from it.
void rmBall(vec3 c, float r, float m) { if (rmNS < ${MAX_BALLS}) { rmS[rmNS] = vec4(c, r); rmSM[rmNS] = m; rmNS++; } }
// A colour round the hue wheel.
vec3 rmHue(float h) { return 0.5 + 0.5 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67))); }
const vec4 RM_NONE = vec4(0.0, 0.0, 0.0, -1.0);
// A street room's one set.
vec4 rmQ;
// An open office: rows of desks over the whole floor.
// Each row takes only the two desks the ray passes; the seventh set is the back wall.
vec4 rmOffice(int q) {
  if (q > 6) return RM_NONE;
  // Low cupboards and a glazed meeting room along the back.
  if (q > 5) return vec4((rmX0 + rmX1) * 0.5, 0.0, 0.0, 74.0);
  float r = float(q / 2), z = -2.3 - 3.1 * r, x = rmP.x + rmV.x * (z - rmP.z) / rmV.z, c0 = floor(x / 1.9);
  float c = c0 + (q % 2 == 0 ? 0.0 : fract(x / 1.9) > 0.5 ? 1.0 : -1.0), m = (c + 0.5) * 1.9, h = rmHash(vec2(c + 31.0 * r, rmSeed));
  // Every sixth place is an aisle.
  if (m < rmX0 + 1.0 || m > rmX1 - 1.0 || mod(c, 6.0) > 4.5) return RM_NONE;
  return vec4(m, 0.0, z, (h < 0.3 ? 73.0 : 72.0) + (h > 0.6 ? 200.0 : 0.0));
}
// Puts every set in the room, in one loop.
// A set's number holds its row, a mirror (200), a quarter turn (400) and its height in centimetres (800).
// A turned set has its back to the back wall: its own x runs to the front.
void rmPlace() {
  bool street = rmUse < 0.5 || rmUse > 5.5;
  for (int q = 0; q < uRmLQ; q++) {
    vec4 a = rmUse > 6.5 ? rmOffice(q) : street ? (q < 1 ? rmQ : RM_NONE) : rmRec(6 + q);
    if (a.w < -0.5) { if (street) continue; break; }
    float W = street ? rmX1 - rmX0 : a.y, high = street ? a.y : floor(a.w / 800.0) * 0.01, way = mod(a.w, 800.0);
    float mir = mod(way, 400.0) > 199.0 ? -1.0 : 1.0;
    bool turn = way > 399.0;
    int row = int(mod(way, 200.0) + 0.5);
    for (int i = 0; i < uRmLSet; i++) {
      vec4 m = texelFetch(tSets, ivec2(i * 3 + 1, row), 0);
      if (m.z < -0.5) break;
      vec4 b = texelFetch(tSets, ivec2(i * 3, row), 0);
      vec2 f = texelFetch(tSets, ivec2(i * 3 + 2, row), 0).xy * W;
      float z = m.w < 0.5 ? a.z : m.w < 1.5 ? rmZ0 : 0.0, u0 = mir * (b.x + f.x), u1 = mir * (b.y + f.y);
      if (m.z > 99.0) rmBall(turn ? vec3(a.x + m.x, rmF + high + b.z, z + u0) : vec3(a.x + u0, rmF + high + b.z, z + m.x), b.y, m.z - 100.0);
      else if (turn) rmBx(a.x + m.x, a.x + m.y, high + b.z, high + b.w, z + u0, z + u1, m.z);
      else rmBx(a.x + u0, a.x + u1, high + b.z, high + b.w, z + m.x, z + m.y, m.z);
    }
  }
}
// The sky garden is parked: RM_GARDEN brings its code back.
#ifdef RM_GARDEN
// The sky garden: two rows of trees in planters, benches between them.
void rmGarden(float seed) {
  for (int r = 0; r < 2; r++) {
    float z = -1.7 - 2.7 * float(r), x = rmP.x + rmV.x * (z - rmP.z) / rmV.z, st = 3.3, c0 = floor(x / st);
    for (int k = 0; k < 2; k++) {
      float c = c0 + (k == 0 ? 0.0 : fract(x / st) > 0.5 ? 1.0 : -1.0), h = rmHash(vec2(c + 31.0 * float(r), seed));
      float m = (c + 0.35 + 0.3 * h) * st, tall = 1.45 + 0.45 * fract(h * 7.0);
      if (m < rmX0 + 0.9 || m > rmX1 - 0.9) continue;
      rmBx(m - 0.55, m + 0.55, 0.0, 0.45, z - 0.4, z + 0.4, 8.0);
      if (h < 0.72) {
        rmBx(m - 0.04, m + 0.04, 0.45, tall, z - 0.04, z + 0.04, 1.0);
        rmBall(vec3(m, rmF + tall + 0.25, z), 0.42 + 0.2 * h, 2.0);
      } else rmBx(m - 0.5, m + 0.5, 0.45, 0.85, z - 0.35, z + 0.35, 2.0);
      // A bench beside every other planter.
      if (fract(h * 13.0) < 0.5) rmBx(m + 0.75, m + 1.95, 0.38, 0.45, z - 0.2, z + 0.2, 1.0);
    }
  }
}
#endif
// Starts a room: its doorway, its screen, its disco ball, or the set of a street room.
// Materials: 0 fabric, 1 wood, 2 leaves, 3 black, 4 linen, 5 TV, 6 monitor, 7 pot, 8 stone, 9 books.
// 10 RGB strip, 11 diamond, 12 mirror ball.
// 13 gold, 14 lit water, 15 lit screen, 16 felt, 17 yellow, 18 plush, 19 red, 20 steel.
// 21 crystal, 22 server lights, 23 neon, 24 lava glass, 25 cardboard, 26 giraffe.
// 27 globe, 28 warm glow, 29 ball pit, 30 ginger fur.
void rmFurnish(float seed, float depth) {
  rmNB = 0; rmNS = 0; rmTvA = vec4(0.0); rmDisco = vec4(0.0); rmDr = vec3(0.0);
  rmSeed = seed;
  // The street level: a lobby, an office, or one of five shops.
  if (rmUse < 0.5 || rmUse > 5.5) {
    #ifdef RM_GARDEN
    if (rmUse > 6.5 && rmShop > 7.5) rmGarden(seed);
    #endif
    rmQ = vec4((rmX0 + rmX1) * 0.5, 0.0, 0.0, rmUse > 5.5 ? 65.0 : 67.0 + rmShop);
    return;
  }
  vec4 dr = rmRec(0);
  rmDr = dr.xyz; rmBkUse = dr.w;
  rmTvA = rmRec(1);
  // An open leaf stands square to the wall, on the jamb nearest the corner.
  if (rmDr.y - rmDr.x < 1.001 && rmDr.z > 1.5) { float x = rmDr.x + rmDr.y > rmX0 + rmX1 ? rmDr.y : rmDr.x - 0.04; rmBx(x, x + 0.04, 0.0, 2.03, rmZ0, rmZ0 + 0.85, 4.0); }
  if (rmFunk > 0.0 || mod(rmRec(5).z, 2.0) > 0.5) {
    rmDisco = vec4((rmX0 + rmX1) * 0.5, rmCeil - 0.4, -depth * 0.5, 1.0);
    rmBall(rmDisco.xyz, 0.17, 12.0);
  }
}
// What hangs on a hall's wall. p: metres from its middle, and up from the floor.
void rmHallWall(inout vec3 alb, vec2 p, float seed) {
  float s = floor(rmHash(vec2(seed, 91.0)) * 7.0), h = rmHash(vec2(seed, 92.0)), h2 = rmHash(vec2(seed, 93.0));
  vec3 a = rmMat(0.0, h), b = rmMat(0.0, h2) * 1.2 + 0.1, rim = h2 < 0.5 ? vec3(0.07) : vec3(0.45, 0.31, 0.18);
  if (s < 2.0) {
    // One framed print, tall or wide: hills, a disc or plain bands.
    vec2 e = h < 0.5 ? vec2(0.24, 0.33) : vec2(0.34, 0.23), q = (p - vec2(0.0, 1.5)) / e;
    vec3 art = h2 < 0.35 ? mix(b, a, step(q.y, 0.25 * sin(q.x * 2.6 + h * 9.0) - 0.15)) : h2 < 0.7 ? mix(b, a, rmDisc(q, vec2(0.2 - h * 0.4, 0.1), 0.45)) : mix(a, b, step(h - 0.5, q.y));
    alb = mix(alb, rim, rmBox(q, vec2(-1.0), vec2(1.0)));
    alb = mix(alb, vec3(0.78, 0.76, 0.71), rmBox(q, vec2(-0.9), vec2(0.9)));
    alb = mix(alb, art, rmBox(q, vec2(-0.66, -0.7), vec2(0.66, 0.7)));
  } else if (s < 3.0) {
    // Three small photographs, hung unevenly.
    for (int i = 0; i < 3; i++) {
      float g = rmHash(vec2(seed, 94.0 + float(i)));
      vec2 q = p - vec2(-0.24 + 0.24 * float(i), 1.42 + 0.26 * g);
      alb = mix(alb, rim, rmBox(q, vec2(-0.1, -0.12), vec2(0.1, 0.12)));
      alb = mix(alb, rmMat(0.0, g) * 0.8 + 0.1, rmBox(q, vec2(-0.08, -0.1), vec2(0.08, 0.1)));
    }
  } else if (s < 4.0) {
    // A round mirror.
    alb = mix(alb, rim, rmDisc(p, vec2(0.0, 1.55), 0.29));
    alb = mix(alb, vec3(0.34, 0.37, 0.4) * (0.8 + 0.3 * (p.y - 1.26)), rmDisc(p, vec2(0.0, 1.55), 0.265));
  } else if (s < 5.0) {
    // Two coats on hooks: narrow at the shoulder, wide at the hem.
    alb = mix(alb, vec3(0.3, 0.2, 0.12), rmBox(p, vec2(-0.32, 1.68), vec2(0.32, 1.74)));
    for (int i = 0; i < 2; i++) {
      float g = rmHash(vec2(seed, 97.0 + float(i))), x = p.x - (float(i) - 0.5) * 0.34, dn = 1.7 - p.y;
      alb = mix(alb, rmMat(0.0, g) * 0.5, step(0.0, dn) * step(dn, 0.65 + 0.35 * g) * step(abs(x), 0.04 + 0.1 * smoothstep(0.0, 0.16, dn) + 0.04 * dn));
    }
  } else if (s < 6.0) {
    // A slim table with a bowl.
    alb = mix(alb, vec3(0.3, 0.2, 0.12), max(rmBox(p, vec2(-0.38, 0.76), vec2(0.38, 0.8)), rmBox(vec2(abs(p.x) - 0.34, p.y), vec2(-0.02, 0.0), vec2(0.02, 0.76))));
    alb = mix(alb, a, rmDisc(p, vec2(0.12, 0.86), 0.09) * step(0.8, p.y) * step(p.y, 0.88));
  }
}
// The space behind an open doorway: a kitchen, a bathroom or a hall.
// q: the point in the doorway; d: the ray.
// The light in the room behind: it comes and goes on its own, over minutes.
// Behind a dark room it burns about two times in five.
float rmHall(float seed, float on) {
  float h = rmHash(vec2(seed, 81.0)), w = sin(uRoomT * (0.012 + 0.02 * fract(h * 37.0)) + h * 6.2832);
  return smoothstep(0.0, 0.03, w + mix(-0.3, 0.25, step(0.02, on)));
}
vec3 rmBehind(vec3 q, vec3 d, float seed, vec3 tint, float on) {
  // A hall is shallow and long: doors on its far wall.
  bool inner = rmBkUse > 3.5;
  vec3 lo = vec3(rmDr.x - (inner ? 2.4 : 0.9), rmF, rmZ0 - (inner ? 1.15 : 2.3)), hi = vec3(rmDr.y + (inner ? 2.4 : 0.9), rmF + 2.5, rmZ0);
  vec3 tx = (mix(lo, hi, step(0.0, d)) - q) / d;
  tx.z = d.z < 0.0 ? tx.z : 1e3;
  float t = min(min(tx.x, tx.y), tx.z);
  vec3 h = q + d * t, n = t == tx.x ? vec3(-sign(d.x), 0.0, 0.0) : t == tx.y ? vec3(0.0, -sign(d.y), 0.0) : vec3(0.0, 0.0, 1.0);
  // The plan says what lies behind; old plans guess from the room's use.
  bool guess = rmBkUse < 0.5, closet = rmBkUse > 2.5 && rmBkUse < 3.5;
  bool kitchen = guess && (rmUse < 1.5 || rmUse > 3.5);
  bool bath = rmBkUse > 1.5 && rmBkUse < 2.5 || guess && rmUse > 1.5 && rmUse < 2.5 && rmHash(vec2(seed, 82.0)) < 0.5;
  vec3 alb = n.y > 0.5 ? vec3(0.3, 0.21, 0.14) : vec3(0.62, 0.6, 0.55), glow = vec3(0.0);
  float y = h.y - rmF, x = h.x - (lo.x + hi.x) * 0.5, lit = rmHall(seed, on);
  if (bath) {
    // Tiles, a basin, a mirror with a light over it.
    vec2 g = abs(fract((abs(n.x) > 0.5 ? h.zy : n.y > 0.5 ? h.xz : h.xy) / 0.2) - 0.5);
    alb = mix(vec3(0.7, 0.74, 0.74), vec3(0.42), step(0.46, max(g.x, g.y)));
    if (n.z > 0.5) {
      alb = mix(alb, vec3(0.16, 0.19, 0.2), rmBox(vec2(x, y), vec2(-0.32, 1.1), vec2(0.32, 1.85)));
      alb = mix(alb, vec3(0.85), rmBox(vec2(x, y), vec2(-0.36, 0.72), vec2(0.36, 0.9)));
      glow += vec3(1.0, 0.85, 0.65) * 2.4 * rmBox(vec2(x, y), vec2(-0.3, 1.93), vec2(0.3, 1.98)) * lit;
    }
  } else if (closet) {
    // A rail of clothes under a shelf, on the back and side walls.
    float c = floor((abs(n.x) > 0.5 ? h.z : h.x) / 0.11);
    if (n.y < 0.5) {
      alb = mix(alb, rmMat(0.0, rmHash(vec2(c, seed + 5.0))) * 0.75, step(0.72, y) * step(y, 1.7) * step(0.15, fract((abs(n.x) > 0.5 ? h.z : h.x) / 0.11)));
      alb = mix(alb, vec3(0.72, 0.68, 0.6), step(1.76, y) * step(y, 1.81));
    }
  } else if (rmBkUse > 4.5) {
    // A small room: a bed's end, a desk or a wardrobe against the far wall.
    if (n.z > 0.5) {
      float bk = rmHash(vec2(seed, 87.5)), bs = rmHash(vec2(seed, 88.5)) - 0.5;
      vec2 bq = vec2(x - bs * 0.7, y);
      vec3 cov = rmMat(0.0, rmHash(vec2(seed, 87.0))) * 0.8;
      if (bk < 0.45) {
        // The headboard, two pillows, the cover.
        alb = mix(alb, cov * 0.6, rmBox(bq, vec2(-0.8, 0.0), vec2(0.8, 0.8 + 0.4 * bk)));
        alb = mix(alb, vec3(0.74, 0.72, 0.68), rmBox(vec2(abs(bq.x) - 0.37, bq.y), vec2(-0.3, 0.48), vec2(0.3, 0.68)));
        alb = mix(alb, cov, rmBox(bq, vec2(-0.78, 0.0), vec2(0.78, 0.5)));
      } else if (bk < 0.75) {
        alb = mix(alb, vec3(0.34, 0.23, 0.14), max(rmBox(bq, vec2(-0.6, 0.7), vec2(0.6, 0.75)), rmBox(vec2(abs(bq.x) - 0.56, bq.y), vec2(-0.03, 0.0), vec2(0.03, 0.7))));
        alb = mix(alb, vec3(0.04), rmBox(bq, vec2(-0.28, 0.82), vec2(0.28, 1.18)));
      } else alb = mix(alb, mix(vec3(0.6, 0.58, 0.54), vec3(0.3, 0.2, 0.12), step(0.88, bk)) * mix(0.5, 1.0, step(0.012, abs(abs(bq.x) - 0.25))), rmBox(bq, vec2(-0.75, 0.0), vec2(0.75, 2.1)));
      if (bk < 0.75) rmHallWall(alb, vec2(bq.x + bs * 0.5, max(y, 1.2)), seed + 3.0);
    }
  } else if (n.z > 0.5 && kitchen) {
    // Units, a counter, tiles with a strip light, wall cupboards, an oven.
    vec3 unit = rmHash(vec2(seed, 83.0)) < 0.5 ? vec3(0.66, 0.65, 0.62) : vec3(0.13, 0.17, 0.2);
    float seam = step(0.015, abs(fract(h.x / 0.6) - 0.5) * 0.6);
    if (y < 0.88 || y > 1.45 && y < 2.15) alb = unit * mix(0.35, 1.0, seam);
    else if (y < 0.93) alb = vec3(0.75);
    else if (y < 1.45) glow += vec3(1.0, 0.75, 0.45) * 0.5 * smoothstep(0.93, 1.45, y) * lit;
    alb = mix(alb, vec3(0.03), rmBox(vec2(x, y), vec2(-0.28, 0.15), vec2(0.28, 0.75)));
    glow += vec3(0.2, 0.9, 0.6) * rmBox(vec2(x, y), vec2(0.08, 0.79), vec2(0.2, 0.82));
  } else if (inner) {
    // A hall: plain doors on the far wall, a framed print between them.
    if (n.z > 0.5) {
      float dx = x - (rmHash(vec2(seed, 85.0)) - 0.5) * 1.2;
      alb = mix(alb, vec3(0.86, 0.85, 0.82), rmBox(vec2(abs(dx) - 1.3, y), vec2(-0.42, 0.0), vec2(0.42, 2.03)));
      rmHallWall(alb, vec2(dx, y), seed);
    }
  } else if (n.z > 0.5) {
    // The flat's front door, with its peephole; one side of it holds something.
    float dr = rmBox(vec2(x, y), vec2(-0.45, 0.0), vec2(0.45, 2.05));
    alb = mix(alb, vec3(0.2, 0.13, 0.09), dr);
    alb = mix(alb, vec3(0.8, 0.65, 0.3), rmDisc(vec2(x, y), vec2(0.36, 1.0), 0.03));
    float ws = rmHash(vec2(seed, 90.0)) < 0.5 ? -1.0 : 1.0;
    if (x * ws > 0.5) rmHallWall(alb, vec2(x - ws * 0.92, y), seed);
  }
  vec3 at = vec3((lo.x + hi.x) * 0.5, hi.y - 0.15, (lo.z + hi.z) * 0.5);
  float k = rmLamp(h, n, at, 2.2) + 0.1;
  vec3 lamp = rmKelvin(1.0 + floor(rmHash(vec2(seed, 84.0)) * 4.0)) * 0.75;
  // An unlit hall takes only what spills through the doorway.
  vec3 spill = tint * on * 0.3 * exp((h.z - rmZ0) * 0.9) + vec3(0.008, 0.009, 0.012);
  return (alb * (lamp * k * lit + spill) + glow) * mix(0.25, 1.0, max(on, lit * 0.9));
}
// The doorway of the plan at a point on a wall: start, end, state, what is behind.
// The wall's own axis runs along x on the back wall and from the glass on a side wall.
vec4 rmWay(vec3 q, vec3 n, float edge) {
  vec4 all = rmRec(${REC - 2});
  float side = n.x > 0.5 ? 0.0 : n.x < -0.5 ? 1.0 : 2.0, u = side > 1.5 ? q.x : -q.z;
  for (int i = 0; i < 4; i++) {
    float c = all[i] - 1.0;
    if (c < 0.0 || mod(c, 3.0) != side) continue;
    float a = mod(floor(c / 48.0), 512.0) * 0.05, b = a + floor(c / 24576.0) * 0.15;
    if (u > a - edge && u < b + edge) return vec4(a, b, 1.0 + mod(floor(c / 3.0), 2.0), mod(floor(c / 6.0), 8.0));
  }
  return vec4(0.0);
}
// A white skirting board with a dark line on top.
vec3 rmSkirt(vec3 wall, float y) { return mix(wall, vec3(0.76, 0.75, 0.72), step(y, 0.11)) * (1.0 - 0.4 * step(abs(y - 0.115), 0.006)); }
// A rounded box's distance: centre, half size, corner radius.
float rmSd(vec2 p, vec2 c, vec2 h, float r) { vec2 q = abs(p - c) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
// Lays one shape on a card; the room's light catches its edge.
void rmLay(inout vec4 a, float sd, vec3 col) {
  float m = smoothstep(rmPx, -rmPx, sd);
  a.rgb = mix(a.rgb, col * (1.0 + 2.5 * smoothstep(-0.012, 0.0, sd)), m);
  a.a = max(a.a, m);
}
// A soft light round a small flame or lamp.
float rmHalo(vec2 p, float r) { float k = dot(p, p) / (r * r); return exp(-k * 3.0) * 0.5 + 0.12 / (1.0 + k * 9.0) * smoothstep(4.0, 0.0, k); }
// Small things by the window: q from the middle of their foot, y up.
// glow: the light they give off themselves.
vec4 rmLittle(vec2 q, float id, float h, inout vec3 glow) {
  vec4 a = vec4(0.0);
  vec3 wood = vec3(0.34, 0.2, 0.11), pale = vec3(0.72, 0.68, 0.6), warm = vec3(1.0, 0.56, 0.2);
  vec3 dye = rmMat(0.0, h), dye2 = rmMat(0.0, fract(h * 7.3 + 0.3));
  if (id < 0.5) {
    // Three potted plants: a cactus, a trailing one, a leafy one.
    for (int i = 0; i < 3; i++) {
      float x = q.x - (float(i) - 1.0) * 0.2, w = 0.045 + 0.012 * float(i);
      rmLay(a, rmSd(vec2(x / (0.8 + 2.0 * clamp(q.y, 0.0, 0.1)), q.y), vec2(0.0, 0.05), vec2(w, 0.05), 0.008), i == 1 ? pale : vec3(0.5, 0.25, 0.14));
      vec3 leaf = vec3(0.1, 0.26, 0.09) * (0.8 + 0.3 * float(i));
      if (i == 0) {
        rmLay(a, rmSd(vec2(x, q.y), vec2(0.0, 0.17), vec2(0.028, 0.09), 0.028), leaf);
        rmLay(a, rmSd(vec2(x, q.y), vec2(0.045, 0.18), vec2(0.014, 0.04), 0.014), leaf);
      } else for (int j = 0; j < 7; j++) {
        // Each leaf is a thin ellipse on its own stalk.
        float an = (float(j) - 3.0) * (i == 1 ? 0.5 : 0.34), ln = (i == 1 ? 0.1 : 0.17) * (0.8 + 0.4 * rmHash(vec2(h, float(j))));
        vec2 e = vec2(x, q.y - 0.1), ax = vec2(sin(an), cos(an));
        vec2 l = vec2(dot(e, vec2(ax.y, -ax.x)), dot(e, ax) - ln * 0.55);
        rmLay(a, (length(l / vec2(0.016, ln * 0.5)) - 1.0) * 0.016, leaf * (0.8 + 0.5 * rmHash(vec2(float(j), h))));
      }
    }
  } else if (id < 1.5) {
    // A pile of books with a mug on top; the mug steams.
    for (int j = 0; j < 4; j++) {
      float r1 = rmHash(vec2(h, float(j))), y = 0.018 + 0.037 * float(j);
      rmLay(a, rmSd(q, vec2((r1 - 0.5) * 0.04, y), vec2(0.12 - 0.02 * r1, 0.017), 0.003), rmMat(0.0, fract(r1 * 5.0)));
      rmLay(a, rmSd(q, vec2((r1 - 0.5) * 0.04 + 0.1, y), vec2(0.018, 0.012), 0.001), pale);
    }
    vec2 m = q - vec2(-0.03, 0.148);
    rmLay(a, abs(length(m - vec2(0.045, 0.045)) - 0.024) - 0.005, dye2);
    rmLay(a, rmSd(m, vec2(0.0, 0.045), vec2(0.038, 0.045), 0.008), dye2);
    float up = m.y - 0.1, wv = 0.014 * sin(up * 34.0 - uRoomT * 1.3 + h * 9.0) * smoothstep(0.0, 0.1, up);
    glow += vec3(0.1, 0.085, 0.07) * exp(-pow((m.x - wv) / (0.008 + 0.05 * max(up, 0.0)), 2.0)) * smoothstep(0.0, 0.03, up) * smoothstep(0.2, 0.04, up);
  } else if (id < 2.5) {
    // A bottle and two glasses, each with a little left.
    vec3 gl = vec3(0.035, 0.09, 0.045), wine = vec3(0.3, 0.02, 0.04);
    rmLay(a, rmSd(q, vec2(-0.13, 0.1), vec2(0.036, 0.1), 0.02), gl);
    rmLay(a, rmSd(q, vec2(-0.13, 0.24), vec2(0.012, 0.06), 0.004), gl);
    rmLay(a, rmSd(q, vec2(-0.13, 0.1), vec2(0.037, 0.035), 0.002), pale);
    for (int i = 0; i < 2; i++) {
      vec2 g = q - vec2(0.02 + 0.13 * float(i), 0.0);
      rmLay(a, rmSd(g, vec2(0.0, 0.003), vec2(0.03, 0.003), 0.002), pale * 0.6);
      rmLay(a, rmSd(g, vec2(0.0, 0.05), vec2(0.003, 0.05), 0.001), pale * 0.6);
      float bowl = max(length((g - vec2(0.0, 0.145)) / vec2(1.0, 1.35)) - 0.036, g.y - 0.178);
      rmLay(a, abs(bowl) - 0.002, pale * 0.8);
      rmLay(a, max(bowl + 0.004, g.y - 0.13 - 0.012 * float(i)), wine);
    }
  } else if (id < 3.5) {
    // Three candles on a dish; each flame leans on its own.
    rmLay(a, rmSd(q, vec2(0.0, 0.008), vec2(0.16, 0.008), 0.006), vec3(0.4, 0.36, 0.3));
    for (int i = 0; i < 3; i++) {
      float tall = 0.07 + 0.07 * rmHash(vec2(h, float(i))), fl = sin(uRoomT * (2.1 + float(i)) + h * 20.0) * 0.5 + sin(uRoomT * 5.3 + float(i) * 2.0) * 0.5;
      vec2 k = q - vec2((float(i) - 1.0) * 0.09, 0.016);
      rmLay(a, rmSd(k, vec2(0.0, tall * 0.5), vec2(0.022, tall * 0.5), 0.004), vec3(0.85, 0.78, 0.62));
      // Wax near the flame glows through.
      glow += warm * 0.7 * step(abs(k.x), 0.021) * step(k.y, tall) * smoothstep(tall - 0.06, tall, k.y);
      vec2 f = k - vec2(0.004 * fl * smoothstep(0.0, 0.03, k.y - tall), tall + 0.022);
      glow += vec3(1.0, 0.74, 0.36) * 4.0 * smoothstep(1.0 + rmPx * 90.0, 1.0 - rmPx * 90.0, length(f / vec2(0.0075, 0.02 + 0.002 * fl)));
      glow += warm * rmHalo(f, 0.13) * (0.34 + 0.04 * fl);
    }
  } else if (id < 4.5) {
    // A small lamp: a turned foot and a lit shade.
    rmLay(a, rmSd(q, vec2(0.0, 0.008), vec2(0.055, 0.008), 0.004), dye);
    rmLay(a, length((q - vec2(0.0, 0.07)) / vec2(0.9, 1.3)) - 0.042, dye);
    rmLay(a, rmSd(q, vec2(0.0, 0.14), vec2(0.006, 0.03), 0.002), wood);
    float sh = rmSd(vec2(q.x / (1.0 - 1.9 * (q.y - 0.16)), q.y), vec2(0.0, 0.225), vec2(0.105, 0.062), 0.004);
    rmLay(a, sh, pale * 0.4);
    vec3 lampC = mix(warm, vec3(1.0, 0.78, 0.5), h);
    glow += lampC * smoothstep(rmPx, -rmPx, sh) * (0.55 + 1.1 * exp(-dot(q - vec2(0.0, 0.215), q - vec2(0.0, 0.215)) * 260.0));
    glow += lampC * (rmHalo(q - vec2(0.0, 0.2), 0.24) * 0.3 + 0.4 * exp(-pow(q.x / 0.12, 2.0)) * smoothstep(0.02, 0.0, abs(q.y - 0.006)));
  } else if (id < 5.5) {
    // An old radio: a cloth speaker, a lit dial, two knobs, its aerial.
    rmLay(a, rmSd(vec2(q.x - 0.13 - (q.y - 0.17) * 0.45, q.y), vec2(0.0, 0.26), vec2(0.0025, 0.09), 0.001), vec3(0.6));
    rmLay(a, rmSd(q, vec2(0.0, 0.088), vec2(0.16, 0.085), 0.022), wood * 1.3);
    rmLay(a, length(q - vec2(-0.075, 0.09)) - 0.056, vec3(0.42, 0.34, 0.22) * (0.8 + 0.2 * sin(q.x * 900.0) * step(rmPx, 0.002)));
    rmLay(a, length(q - vec2(0.045, 0.05)) - 0.015, pale);
    rmLay(a, length(q - vec2(0.105, 0.05)) - 0.015, pale);
    float dial = smoothstep(rmPx, -rmPx, rmSd(q, vec2(0.075, 0.115), vec2(0.06, 0.022), 0.004));
    glow += vec3(1.0, 0.62, 0.22) * dial * (0.9 - 0.7 * smoothstep(0.003, 0.0, abs(q.x - 0.05 - 0.05 * h)));
  } else if (id < 6.5) {
    // Two framed photographs and tulips in a vase.
    for (int i = 0; i < 2; i++) {
      vec2 c = vec2(-0.14 + 0.12 * float(i), i == 0 ? 0.09 : 0.065), hs = i == 0 ? vec2(0.06, 0.088) : vec2(0.048, 0.064);
      rmLay(a, rmSd(q, c, hs, 0.003), i == 0 ? wood : vec3(0.75, 0.6, 0.3));
      rmLay(a, rmSd(q, c, hs - 0.011, 0.001), pale);
      rmLay(a, max(length((q - c + vec2(0.0, 0.035)) / vec2(1.0, 1.3)) - 0.03, rmSd(q, c, hs - 0.014, 0.001)), dye * 0.6);
      rmLay(a, length(q - c - vec2(0.0, 0.018)) - 0.014, vec3(0.5, 0.34, 0.25));
    }
    vec2 v = q - vec2(0.14, 0.0);
    for (int j = 0; j < 5; j++) {
      float b = (float(j) - 2.0) * 0.036, ty = 0.23 - abs(b) * 0.7 + 0.02 * rmHash(vec2(h, float(j))), sx = b * pow(clamp((v.y - 0.08) / (ty - 0.08), 0.0, 1.0), 1.6);
      rmLay(a, max(abs(v.x - sx) - 0.0028, abs(v.y - ty * 0.5 - 0.03) - ty * 0.5 + 0.03), vec3(0.12, 0.3, 0.1));
      rmLay(a, length((v - vec2(b, ty)) / vec2(0.8, 1.25)) - 0.017, h < 0.5 ? vec3(0.8, 0.14, 0.1) : vec3(0.88, 0.55, 0.12));
    }
    rmLay(a, rmSd(v, vec2(0.0, 0.055), vec2(0.03 + 0.012 * sin(v.y * 34.0), 0.055), 0.008), dye2 * 1.2);
  } else if (id < 7.5) {
    // Books on end between two stops, one of them leaning.
    for (int j = 0; j < 8; j++) {
      float r1 = rmHash(vec2(float(j), h)), x = -0.14 + 0.034 * float(j), th = 0.08 + 0.035 * r1;
      vec2 b = q; if (j == 7) b.x -= (q.y) * 0.22;
      rmLay(a, rmSd(b, vec2(x, th), vec2(0.015, th), 0.002), rmMat(0.0, fract(r1 * 9.0)));
      rmLay(a, rmSd(b, vec2(x, th * 1.55), vec2(0.015, 0.004), 0.0), vec3(0.75, 0.6, 0.3));
    }
  } else if (id < 8.5) {
    // A fish bowl: one goldfish swims a slow loop.
    vec2 b = q - vec2(0.0, 0.11);
    float bowl = max(length(b) - 0.115, b.y - 0.085), wt = uRoomT * 0.35 + h * 20.0;
    rmLay(a, max(bowl + 0.004, b.y - 0.05), vec3(0.1, 0.2, 0.22));
    rmLay(a, max(bowl + 0.006, b.y + 0.075 - 0.006 * sin(b.x * 90.0)), vec3(0.6, 0.5, 0.36));
    float dir = cos(wt) >= 0.0 ? 1.0 : -1.0;
    // It turns round by narrowing, as a flat fish seen end on.
    vec2 f = (b - vec2(sin(wt) * 0.055, 0.012 * sin(wt * 2.3) - 0.01)) / vec2(dir * (0.35 + 0.65 * abs(cos(wt))), 1.0);
    rmLay(a, (length(f / vec2(0.024, 0.0125)) - 1.0) * 0.0125, vec3(1.0, 0.36, 0.06));
    rmLay(a, max(abs(f.y) - 0.4 * (-0.018 - f.x) - 0.003, abs(f.x + 0.029) - 0.011), vec3(1.0, 0.42, 0.1));
    rmLay(a, abs(bowl) - 0.002, vec3(0.5, 0.56, 0.58));
  } else {
    // A toy bear, sat against the frame.
    vec3 fur = mix(vec3(0.42, 0.26, 0.13), vec3(0.66, 0.5, 0.34), h), pad = fur * 1.5;
    vec2 m = vec2(abs(q.x), q.y);
    rmLay(a, length((m - vec2(0.06, 0.11)) / vec2(0.8, 1.4)) - 0.026, fur);
    rmLay(a, length((q - vec2(0.0, 0.08)) / vec2(0.9, 1.1)) - 0.068, fur);
    rmLay(a, length(m - vec2(0.044, 0.232)) - 0.02, fur);
    rmLay(a, length(q - vec2(0.0, 0.19)) - 0.054, fur);
    rmLay(a, length((m - vec2(0.065, 0.03))) - 0.032, fur);
    rmLay(a, length((m - vec2(0.067, 0.03))) - 0.018, pad);
    rmLay(a, length((q - vec2(0.0, 0.175)) / vec2(1.2, 0.9)) - 0.02, pad);
    rmLay(a, min(length(m - vec2(0.019, 0.2)) - 0.005, length(q - vec2(0.0, 0.183)) - 0.007), vec3(0.01));
    rmLay(a, max(abs(q.x) - 0.034, abs(abs(q.y - 0.14) - abs(q.x) * 0.3) - 0.007), vec3(0.6, 0.06, 0.06));
  }
  return a;
}
float rmNoise(vec2 p);
// Things that stay lit at night, in a dark room too. They bring their own light.
// id: 0 a plant shelf under grow light, 1 an aquarium, 2 a lava lamp, 3 a moon lamp.
vec4 rmGlows(vec2 q, float id, float h, inout vec3 glow) {
  vec4 a = vec4(0.0);
  if (id < 0.5) {
    // Two tiers of seedlings; each has a white-pink strip over it.
    vec3 grow = mix(vec3(1.0, 0.36, 0.78), vec3(1.0, 0.62, 0.86), h), bar = vec3(0.1, 0.1, 0.11);
    rmLay(a, rmSd(vec2(abs(q.x), q.y), vec2(0.31, 0.45), vec2(0.007, 0.45), 0.002), bar);
    for (int i = 0; i < 2; i++) {
      vec2 s = q - vec2(0.0, 0.44 * float(i));
      rmLay(a, rmSd(s, vec2(0.0, 0.447), vec2(0.315, 0.008), 0.002), bar);
      float in1 = step(abs(s.x), 0.303) * step(0.0, s.y) * step(s.y, 0.44), fall = exp(-(0.43 - s.y) * 3.2);
      // The strip itself: single lamps up close, one line from afar.
      float lamp = smoothstep(rmPx, -rmPx, rmSd(s, vec2(0.0, 0.43), vec2(0.28, 0.005), 0.002));
      glow += mix(grow, vec3(1.0, 0.9, 0.97), 0.6) * lamp * (2.2 + 1.2 * cos(s.x * 260.0) * step(rmPx, 0.004));
      // Its light fills the tier.
      glow += grow * in1 * (0.05 + 0.24 * fall);
      for (int j = 0; j < 5; j++) {
        float r1 = rmHash(vec2(float(j) + 5.0 * float(i), h)), x = s.x - (float(j) - 2.0) * 0.118;
        float lit = 0.0, pot = rmSd(vec2(x / (0.85 + 1.6 * clamp(s.y, 0.0, 0.08)), s.y), vec2(0.0, 0.037), vec2(0.036, 0.037), 0.005);
        rmLay(a, pot, vec3(0.42, 0.22, 0.13));
        glow += grow * vec3(0.4, 0.2, 0.12) * smoothstep(rmPx, -rmPx, pot) * 0.35;
        for (int k = 0; k < 5; k++) {
          float an = (float(k) - 2.0) * (0.36 + 0.2 * r1), ln = (0.1 + 0.13 * r1) * (0.8 + 0.35 * rmHash(vec2(r1, float(k))));
          vec2 e = vec2(x, s.y - 0.07), ax = vec2(sin(an), cos(an)), l = vec2(dot(e, vec2(ax.y, -ax.x)), dot(e, ax) - ln * 0.55);
          float sd = (length(l / vec2(0.013 + 0.008 * r1, ln * 0.5)) - 1.0) * 0.013;
          rmLay(a, sd, vec3(0.07, 0.2, 0.07));
          lit = max(lit, smoothstep(rmPx, -rmPx, sd) * (0.7 + 0.3 * step(0.0, l.x)));
        }
        // Leaves go dusky green under pink light, brightest at the top.
        glow += vec3(0.3, 0.42, 0.24) * grow * lit * (0.3 + 1.5 * fall);
      }
    }
    glow += grow * rmHalo(q - vec2(0.0, 0.45), 0.48) * 0.3;
  } else if (id < 1.5) {
    // The tank: lit from its lid, darker and bluer with the depth.
    vec2 b = q - vec2(0.0, 0.19);
    float tank = rmSd(b, vec2(0.0), vec2(0.31, 0.175), 0.006), in1 = smoothstep(rmPx, -rmPx, tank + 0.006), dp = clamp((0.15 - b.y) / 0.32, 0.0, 1.0), t = uRoomT;
    rmLay(a, tank, vec3(0.02, 0.05, 0.06));
    float ray = 0.8 + 0.2 * sin(b.x * 34.0 + b.y * 9.0 + t * 0.5) * sin(b.x * 21.0 - t * 0.37);
    vec3 wat = mix(vec3(0.42, 0.85, 0.95), vec3(0.03, 0.2, 0.42), pow(dp, 0.6)) * 0.62 * ray;
    // Weed sways from the gravel.
    for (int j = 0; j < 7; j++) {
      float r1 = rmHash(vec2(float(j), h + 2.0)), x = -0.27 + 0.09 * float(j) + 0.03 * r1, tall = 0.08 + 0.17 * r1, y = b.y + 0.15, k = clamp(y / tall, 0.0, 1.0);
      float sx = x + 0.018 * sin(t * 0.8 + float(j) * 1.7 + k * 3.0) * k + 0.007 * sin(y * 70.0);
      wat = mix(wat, mix(vec3(0.03, 0.2, 0.08), vec3(0.22, 0.6, 0.16), k) * (0.5 + 0.5 * ray), smoothstep(rmPx, -rmPx, max(abs(b.x - sx) - 0.009 * (1.0 - 0.6 * k), y - tall)));
    }
    // Five fish, each on its own path; they turn at the ends.
    for (int j = 0; j < 5; j++) {
      float r1 = rmHash(vec2(float(j) + 9.0, h)), w = t * (0.16 + 0.14 * r1) + r1 * 20.0, c1 = cos(w), sz = 0.7 + 0.5 * r1;
      vec2 f = (b - vec2(sin(w) * 0.23, -0.06 + 0.17 * rmHash(vec2(r1, 3.0)) + 0.014 * sin(w * 3.1))) / sz;
      f.x /= (c1 >= 0.0 ? 1.0 : -1.0) * (0.3 + 0.7 * sqrt(abs(c1)));
      float body = min((length(f / vec2(0.023, 0.0105)) - 1.0) * 0.0105, max(abs(f.y) - 0.45 * (-0.017 - f.x) - 0.002, abs(f.x + 0.027) - 0.009));
      vec3 fc = r1 < 0.4 ? vec3(1.0, 0.4, 0.08) : r1 < 0.7 ? vec3(0.95, 0.8, 0.2) : vec3(0.35, 0.6, 1.0);
      wat = mix(wat, fc * (0.9 - 0.4 * dp) * (0.75 + 0.5 * step(0.0, f.y)), smoothstep(rmPx, -rmPx, body));
    }
    float bed = b.y + 0.145 - 0.012 * sin(b.x * 13.0 + h * 9.0);
    wat = mix(wat, vec3(0.5, 0.4, 0.27) * (0.35 + 0.25 * rmHash(floor(b * 150.0))), smoothstep(rmPx, -rmPx, bed));
    // Bubbles climb from one stone.
    for (int j = 0; j < 4; j++) {
      float k = fract(t * 0.22 + float(j) * 0.25), r1 = length(b - vec2(0.2 + 0.006 * sin(k * 20.0 + float(j)), -0.13 + 0.27 * k)) - 0.0045 * (0.6 + 0.6 * k);
      wat += vec3(0.3, 0.45, 0.5) * smoothstep(rmPx, -rmPx, abs(r1) - 0.001);
    }
    wat += vec3(0.8, 1.0, 1.0) * 0.7 * smoothstep(0.006, 0.0, abs(b.y - 0.146 - 0.002 * sin(b.x * 50.0 + t)));
    glow += wat * in1 * step(b.y, 0.15);
    rmLay(a, rmSd(q, vec2(0.0, 0.357), vec2(0.318, 0.016), 0.004), vec3(0.03));
    rmLay(a, rmSd(q, vec2(0.0, 0.008), vec2(0.318, 0.01), 0.003), vec3(0.03));
    glow += vec3(0.16, 0.55, 0.75) * rmHalo(b, 0.46) * 0.26 * (1.0 - in1);
  } else if (id < 2.5) {
    // Warm wax rises, parts and sinks in a tapered glass.
    vec2 b = q - vec2(0.0, 0.1);
    float w = 0.05 - 0.085 * b.y, gls = max(abs(b.x) - w, abs(b.y - 0.13) - 0.13), f = 0.0, t = uRoomT * 0.22 + h * 30.0;
    for (int j = 0; j < 5; j++) {
      float r1 = rmHash(vec2(float(j), h)), yy = 0.125 + 0.115 * sin(t * (0.6 + 0.7 * r1) + r1 * 6.28);
      vec2 e = b - vec2(0.012 * sin(t + r1 * 9.0), yy);
      f += (0.011 + 0.009 * r1) * (0.011 + 0.009 * r1) / dot(e, e);
    }
    f += 0.0003 / max(b.y * b.y, 0.0001);
    vec3 liq = h < 0.5 ? vec3(0.75, 0.12, 0.3) : vec3(0.28, 0.16, 0.75), wax = h < 0.5 ? vec3(1.0, 0.5, 0.12) : vec3(1.0, 0.25, 0.55);
    float in1 = smoothstep(rmPx, -rmPx, gls), hot = 0.55 + 0.9 * exp(-b.y * 8.0);
    rmLay(a, gls, vec3(0.02));
    glow += mix(liq * 0.38, wax * 1.15, smoothstep(0.85, 1.15, f)) * hot * in1 * (0.75 + 0.25 * sqrt(max(0.0, 1.0 - b.x * b.x / (w * w))));
    rmLay(a, rmSd(vec2(q.x / (1.0 + 4.0 * abs(q.y - 0.055)), q.y), vec2(0.0, 0.05), vec2(0.036, 0.05), 0.003), vec3(0.4, 0.38, 0.36));
    rmLay(a, rmSd(q, vec2(0.0, 0.378), vec2(0.026 - 0.2 * (q.y - 0.378), 0.02), 0.004), vec3(0.4, 0.38, 0.36));
    glow += mix(liq, wax, 0.5) * rmHalo(q - vec2(0.0, 0.2), 0.36) * 0.28 * (1.0 - in1);
  } else {
    // A globe lamp with the moon's dark seas on it.
    vec2 b = q - vec2(0.0, 0.17);
    float r = length(b) / 0.125, in1 = smoothstep(0.125 + rmPx, 0.125 - rmPx, length(b)), z = sqrt(max(0.0, 1.0 - r * r));
    rmLay(a, rmSd(vec2(abs(q.x) - 0.35 * q.y, q.y), vec2(0.03, 0.035), vec2(0.007, 0.035), 0.002), vec3(0.3, 0.19, 0.11));
    rmLay(a, length(b) - 0.125, vec3(0.02));
    vec2 m = b / 0.125 / (0.5 + 0.5 * z) * 2.2 + h * 20.0;
    float sea = smoothstep(0.42, 0.68, rmNoise(m) * 0.65 + rmNoise(m * 2.7) * 0.35), pit = rmNoise(m * 8.0);
    glow += vec3(1.0, 0.82, 0.56) * in1 * (0.4 + 0.75 * z) * (1.0 - 0.38 * sea) * (0.88 + 0.2 * pit);
    glow += vec3(1.0, 0.75, 0.45) * rmHalo(b, 0.42) * 0.34 * (1.0 - in1);
  }
  return a;
}
// Who stands at street level: a scene, or -1.
const int rmOut[8] = int[8](0, 1, 0, 3, 10, 4, 28, 1);
float rmWho(float seed) {
  return rmHash(vec2(seed, 95.0)) > 0.6 ? -1.0 : float(rmOut[int(rmHash(vec2(seed, 96.0)) * 7.99)]);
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
// Books: rows of spines in many colours.
vec3 rmBooks(vec3 q) {
  float row = floor((q.y - rmF) / 0.38), fy = fract((q.y - rmF) / 0.38), bk = floor((q.x - rmX0) / 0.06), hb = rmHash(vec2(bk, row));
  return fy > 0.1 && fy < 0.35 + 0.55 * hb && hb > 0.15 ? rmMat(5.0 + hb * 0.9, 0.0) : vec3(0.25, 0.16, 0.09);
}
vec3 rmFurn(float m, vec3 q, float f, float seed) {
  if (m > 8.5 && m < 9.5) return rmBooks(q);
  if (m < 0.5) return rmMat(0.0, f);
  if (m < 1.5) return vec3(0.3, 0.19, 0.11) * (0.8 + 0.3 * rmHash(vec2(seed, 70.0)));
  if (m < 2.5) return vec3(0.09, 0.22, 0.06) * (0.35 + 0.75 * rmNoise(vec2(q.x - rmX0 + q.z, q.y - q.z) * 13.0) + 0.6 * rmNoise(vec2(q.x - rmX0 - q.z, q.y + q.z) * 37.0));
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
  return vec3(0.3);
}
// Soft shadow under and beside furniture: 1 in the open.
float rmContact(vec3 q, int skip) {
  float ao = 1.0;
  for (int i = 0; i < uRmLNB; i++) {
    if (i >= rmNB) break;
    if (i == skip) continue;
    vec3 c = (rmB0[i] + rmB1[i]) * 0.5, e = (rmB1[i] - rmB0[i]) * 0.5;
    float dd = length(max(abs(q - c) - e, 0.0));
    // A thin thing casts less shade than a broad one.
    float big = smoothstep(0.02, 0.3, min(e.x, e.z) + e.y * 0.2);
    ao *= mix(mix(0.85, 0.55, big), 1.0, smoothstep(0.0, mix(0.12, 0.34, big), dd));
  }
  return ao;
}
// A quarter turn r as a direction in a face's x and z: 0 out, 1 along, 2 in, 3 back along.
vec2 rmDir(float r) {
  r = mod(r, 4.0);
  return r < 0.5 ? vec2(0.0, 1.0) : r < 1.5 ? vec2(1.0, 0.0) : r < 2.5 ? vec2(0.0, -1.0) : vec2(-1.0, 0.0);
}
// The light in one room, seen through the glass at p, along ray d.
// Every window of a room gives the same box, front and glass, so the room never changes.
// A face's ray in the world: the face's side, then the tower's own turn.
vec3 rmToWorld(vec3 r) {
  float an = uRoomTurn * 1.5707963, ca = cos(an), sa = sin(an);
  vec3 w = vec3(r.z * sa + r.x * ca, r.y, r.z * ca - r.x * sa);
  w.xz = vec2(w.x * vRoomA.x - w.z * vRoomA.y, w.x * vRoomA.y + w.z * vRoomA.x);
  return w;
}
// The city in world direction w, sharp under a long lens.
// The cube gives the towers, their colour and glow; alpha is 0 in open sky.
// Where a window is wider than a pixel, a grid of panes draws it crisp.
vec3 rmCity(vec3 w, float blur) {
  // Radians a pixel covers.
  float far = length(vRoomV), px = length(fwidth(vRoomV)) / max(far, 1.0);
  // Farther glass mirrors softer; so does the city near the horizon.
  float haze = smoothstep(0.16, 0.0, abs(w.y));
  blur += 1.8 * smoothstep(185.0, 420.0, far) + 0.5 * haze;
  float face = float(textureSize(tEnv, 0).x) * 0.64, lod = log2(max(px * face, 1.0)) + blur;
  vec3 base = textureLod(tEnv, w, lod).rgb;
  float fine = 1.0 - smoothstep(0.0012, 0.003, px + blur * 0.0007);
  if (fine <= 0.0) return base;
  vec4 wide = textureLod(tEnv, w, max(lod, 2.0));
  float solid = smoothstep(0.45, 0.8, textureLod(tEnv, w, max(lod, 0.5)).a) * step(-0.12, w.y);
  if (solid <= 0.0) return base;
  vec2 g = vec2(atan(w.x, w.z), w.y / max(length(w.xz), 0.001));
  // Each strip of city has its own floor lines and window width.
  float strip = floor(g.x * 34.0), k = rmHash(vec2(strip, 2.7));
  g = g / vec2(mix(0.0026, 0.0042, k), mix(0.0030, 0.0044, rmHash(vec2(strip, 5.1)))) + vec2(0.0, k * 7.0);
  vec2 id = floor(g), q = abs(fract(g) - 0.5), aa = vec2(px / 0.0034) + 0.04 + blur * 0.15;
  float pane = smoothstep(0.40 + aa.x, 0.40 - aa.x, q.x) * smoothstep(0.30 + aa.y, 0.30 - aa.y, q.y);
  float h = rmHash(id + strip * 3.1), lit = step(0.66, h) * (0.5 + 1.5 * rmHash(id + 9.7));
  vec3 tone = mix(vec3(1.12, 0.96, 0.78), vec3(0.85, 1.0, 1.25), step(0.75, rmHash(id + 4.3)));
  // The panes hold the light the blur spread out, so the mean stays.
  vec3 crisp = wide.rgb * (0.4 + pane * (0.25 + lit * tone * 3.4));
  return mix(base, crisp, fine * solid * (0.8 - 0.45 * haze));
}
// Where a ray from inside a box leaves it, and the wall it meets.
float rmExit(vec3 p, vec3 d, vec3 lo, vec3 hi, out vec3 n) {
  vec3 tx = (mix(lo, hi, step(0.0, d)) - p) / d;
  float t = min(min(tx.x, tx.y), tx.z);
  n = t == tx.x ? vec3(-sign(d.x), 0.0, 0.0) : t == tx.y ? vec3(0.0, -sign(d.y), 0.0) : vec3(0.0, 0.0, -sign(d.z));
  return t;
}
bool rmBit(float v, float b) { return mod(floor(v / b), 2.0) > 0.5; }
// own, oth: the window's part of the room and the other part: left, right, near, far.
// sh: the front's window pitch, two packs of glass runs, the flags (see vanPlans).
vec3 rmRoom(vec3 p, vec3 d, vec4 own, vec4 oth, vec4 sh, float floorY, float h, vec4 room, float seed) {
  float kind = room.x, level = kind > 0.5 ? room.w : 0.0;
  // The room's front, by turn from this face.
  float rel = mod(sh.w, 4.0), pitch = sh.x;
  bool inWing = rmBit(sh.w, 4.0), wing = oth.y > oth.x;
  vec4 mb = inWing ? oth : own, wb = inWing ? own : oth;
  vec2 zc = rmDir(rel), xc = rmDir(rel + 1.0);
  vec2 ca = vec2(dot(vec2(mb.x, -mb.w), xc), dot(vec2(mb.x, -mb.w), zc)), cb = vec2(dot(vec2(mb.y, -mb.z), xc), dot(vec2(mb.y, -mb.z), zc));
  vec2 bmin = min(ca, cb), bmax = max(ca, cb), org = vec2(bmin.x, bmax.y);
  vec3 dFace = d;
  // A pane reaches over the wall's end: the ray starts inside the room, or its wall lines flicker.
  // Where the other part joins, the room goes on.
  bool onL = wing && abs(oth.y - own.x) < 0.05 && oth.z < 0.15, onR = wing && abs(oth.x - own.y) < 0.05 && oth.z < 0.15;
  p.x = clamp(p.x, onL ? p.x : own.x + 0.15, onR ? p.x : max(own.y - 0.15, own.x + 0.151));
  // The room's own frame: x from its left wall, z 0 at its front glass.
  p = vec3(dot(p.xz, xc) - org.x, p.y, dot(p.xz, zc) - org.y);
  d = vec3(dot(d.xz, xc), d.y, dot(d.xz, zc));
  // Glass runs: along the left and right walls from the front, and along the front.
  vec2 gL = vec2(mod(sh.y, 128.0), mod(floor(sh.y / 128.0), 128.0)) / 8.0;
  vec2 gR = vec2(floor(sh.y / 16384.0), mod(sh.z, 128.0)) / 8.0;
  vec2 gF = vec2(mod(floor(sh.z / 128.0), 128.0), floor(sh.z / 16384.0)) / 8.0;
  if (gF.y > 15.8) gF.y = 999.0;
  // Rounded, so two faces never fall either side of a size test.
  vec2 size = floor((bmax - bmin) * 256.0 + 0.5) / 256.0;
  float depth = size.y - 0.12, cx = size.x * 0.5, hw = cx - 0.12;
  vec3 lo = vec3(cx - hw, floorY, -depth), hi = vec3(cx + hw, floorY + h, 0.0);
  float ceilY = floorY + h;
  vec3 n, wlo = lo, whi = hi;
  float t;
  bool atWing = false;
  if (wing) {
    // The wing overlaps the main part a little, so the two join.
    vec2 wa = vec2(dot(vec2(wb.x, -wb.w), xc), dot(vec2(wb.x, -wb.w), zc)) - org, wc = vec2(dot(vec2(wb.y, -wb.z), xc), dot(vec2(wb.y, -wb.z), zc)) - org;
    vec2 w0 = min(wa, wc), w1 = max(wa, wc);
    bool west = w0.x + w1.x < size.x;
    vec3 lo2 = vec3(west ? w0.x + 0.12 : w0.x - 0.14, floorY, w0.y + 0.12), hi2 = vec3(west ? w1.x + 0.14 : w1.x - 0.12, ceilY, w1.y);
    // A pane can reach past the join: its ray then starts in the other part.
    // From outside its box the exit lies behind, and the light blows up.
    // The margin holds a pane that stands on the front plane itself.
    vec3 o0 = inWing ? lo2 : lo, o1 = inWing ? hi2 : hi, a = inWing ? lo : lo2, b = inWing ? hi : hi2;
    atWing = inWing;
    if ((any(lessThan(p.xz, o0.xz)) || any(greaterThan(p.xz, o1.xz))) && all(greaterThan(p.xz, a.xz - 0.005)) && all(lessThan(p.xz, b.xz + 0.005))) {
      vec3 s0 = o0, s1 = o1;
      o0 = a; o1 = b; a = s0; b = s1; atWing = !inWing;
    }
    // The ray leaves its own part; when that spot is inside the other, it goes on.
    t = rmExit(p, d, o0, o1, n);
    vec3 e = p + d * t;
    if (abs(n.y) < 0.5 && all(greaterThan(e.xz, a.xz + 0.005)) && all(lessThan(e.xz, b.xz - 0.005))) { t = rmExit(p, d, a, b, n); atWing = !atWing; }
    if (atWing) { wlo = lo2; whi = hi2; }
  } else t = rmExit(p, d, lo, hi, n);
  vec3 q = p + d * t;
  rmGl = vec2(gL.y, gR.y);
  //#furnish
  // A dark room keeps its furniture: the layout is fixed before drawing.
  rmX0 = lo.x; rmX1 = hi.x; rmZ0 = lo.z; rmF = floorY; rmCeil = floorY + h;
  rmShade = 0.0;
  rmP = p; rmV = d;
  rmFurnish(seed, depth);
  rmPlace();
  // The nearest piece of furniture in front of the walls.
  float tf = t, mf = -1.0;
  vec3 nf = n;
  int hit = -1;
  for (int i = 0; i < uRmLNB; i++) {
    if (i >= rmNB || rmSkip > 0.5) break;
    vec3 ia = (rmB0[i] - p) / d, ib = (rmB1[i] - p) / d, mn = min(ia, ib), mx = max(ia, ib);
    float tn = max(max(mn.x, mn.y), mn.z), tm = min(min(mx.x, mx.y), mx.z);
    if (tm > tn && tn > 0.0 && tn < tf) {
      tf = tn; mf = rmBM[i]; hit = i;
      nf = tn == mn.x ? vec3(-sign(d.x), 0.0, 0.0) : tn == mn.y ? vec3(0.0, -sign(d.y), 0.0) : vec3(0.0, 0.0, -sign(d.z));
    }
  }
  for (int i = 0; i < uRmLS; i++) {
    if (i >= rmNS || rmSkip > 0.5) break;
    vec3 o = p - rmS[i].xyz;
    float b = dot(o, d), disc = b * b - dot(o, o) + rmS[i].w * rmS[i].w;
    if (disc > 0.0) {
      float tn = -b - sqrt(disc);
      if (tn > 0.0 && tn < tf) { tf = tn; mf = rmSM[i]; hit = -1; nf = normalize(p + d * tn - rmS[i].xyz); }
    }
  }
  // The room's fixture comes with its layout.
  float hf = rmKey(41.3), fix = 9.0;
  // Shops, offices and the lobby take ceiling lights.
  if (rmUse < 0.5 || rmUse > 5.5) fix = hf < 0.5 ? 7.0 : hf < 0.75 ? 8.0 : 9.0;
  vec4 lr = rmRec(2), art4 = rmRec(3), rec5 = rmRec(5);
  rmCounter = rec5.w;
  if (rmUse > 0.5 && rmUse < 5.5) fix = lr.x;
  vec3 L = rmUse > 0.5 && rmUse < 5.5 ? vec3(lr.y, floorY + lr.z, lr.w) : vec3(cx, ceilY - 0.05, -depth * 0.5);
  vec3 toL = L - p;
  float farL = dot(toL, toL);
  rmHot = vec2(1.9 / (1.0 + farL * 0.16), pow(max(dot(d, toL * inversesqrt(farL)), 0.0), 90.0));
  // The fixture's colour: the room's lamp, or its own for grow lights, neon and fairy lights.
  vec3 tint = rmTint(kind > 2.5 ? 1.0 : kind, seed) * (0.55 + 0.45 * rmHash(vec2(seed, 21.7)));
  if (fix > 16.5 && fix < 17.5) tint = vec3(0.85, 0.25, 0.9);
  if (fix > 17.5) tint = rmAccent(rmHash(vec2(seed, 33.1))) * 0.8;
  if (fix > 15.5 && fix < 16.5) tint = rmKelvin(0.0) * 0.8;
  // Paint: five muted tones; an oak floor in planks; a pale ceiling.
  float tone = floor(rmKey(3.1) * 5.0), fab = rmHash(vec2(seed, 15.5));
  vec3 paint = tone < 1.0 ? vec3(0.62, 0.55, 0.45) : tone < 2.0 ? vec3(0.5, 0.54, 0.47) : tone < 3.0 ? vec3(0.47, 0.5, 0.55) : tone < 4.0 ? vec3(0.72, 0.7, 0.66) : vec3(0.58, 0.48, 0.46);
  vec3 alb, glow = vec3(0.0);
  float ao, thru = 0.0, thruW = 0.0;
  vec4 way = vec4(0.0);
  float on = level;
  bool street = rmUse < 0.5 || rmUse > 5.5;
  // The programme's light: the mean colour of its picture.
  vec3 c = vec3(0.0);
  // Cloth hides the pixel: skip the surface, keep the figure's shade.
  if (rmSkip < 0.5) {
    vec2 cell = rmTvCell(seed);
    vec3 tvC = textureLod(tTv, cell + vec2(0.125, 0.25), 6.0).rgb * 1.8 + 0.05;
    if (mf > -0.5) { q = p + d * tf; n = nf; }
    // One call: each call is a whole loop more to compile.
    float touch = n.y < -0.5 && mf < -0.5 ? 1.0 : rmContact(q, mf > -0.5 ? hit : -1);
    if (mf > -0.5) {
      alb = rmFurn(mf, q, fab, seed);
      // Low parts sit in the shade of the floor.
      ao = (0.55 + 0.45 * smoothstep(0.0, 0.3, q.y - floorY)) * touch;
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
        float rk = floor(q.y * 30.0);
        glow = (rmHash(vec2(rk, 1.0)) < 0.5 ? vec3(0.1, 1.0, 0.2) : vec3(1.0, 0.2, 0.1)) * 2.0 * step(0.5, rmHash(vec2(rk + floor((q.x + q.z) * 26.0) * 13.0, floor(uRoomT * 2.0)))) * step(0.5, n.z) * step(0.3, fract(q.y * 30.0)) * step(0.45, fract((q.x + q.z) * 26.0));
      }
      // Neon buzzes off for a moment now and then.
      if (mf > 22.5 && mf < 23.5) glow = vec3(1.0, 0.2, 0.55) * 3.0 * step(0.03, rmHash(vec2(floor(uRoomT * 9.0), seed)));
      // Lava: two warm blobs rise and fall in the magenta glass.
      if (mf > 23.5 && mf < 24.5) {
        // Material 24.3 is the small lamp on its side table: its glass is 30 cm tall.
        float sm = step(24.2, mf), cy = mix(0.9, 0.75, sm), am = mix(0.4, 0.11, sm), th = mix(1.0, 0.36, sm);
        // Six wax and liquid pairs, one to a lamp.
        float lh = floor(rmHash(vec2(seed, 150.0)) * 6.0);
        vec3 wax = lh < 1.0 ? vec3(1.0, 0.45, 0.1) : lh < 2.0 ? vec3(0.95, 0.9, 0.25) : lh < 3.0 ? vec3(1.0, 0.2, 0.3) : lh < 4.0 ? vec3(0.4, 1.0, 0.5) : lh < 5.0 ? vec3(0.8, 0.4, 1.0) : vec3(0.3, 0.8, 1.0);
        vec3 liq = lh < 1.0 ? vec3(0.7, 0.1, 0.35) : lh < 2.0 ? vec3(0.1, 0.4, 0.9) : lh < 3.0 ? vec3(0.9, 0.3, 0.05) : lh < 4.0 ? vec3(0.1, 0.5, 0.35) : lh < 5.0 ? vec3(0.25, 0.1, 0.7) : vec3(0.1, 0.25, 0.6);
        glow = mix(liq, wax, max(step(abs(q.y - rmF - cy - am * sin(uRoomT * 0.4)), 0.14 * th), step(abs(q.y - rmF - cy - am * 1.12 * sin(uRoomT * 0.27 + 2.0)), 0.1 * th))) * 1.6;
      }
      if (mf > 27.5 && mf < 28.5) {
        glow = vec3(1.0, 0.8, 0.4) * 1.5;
        vec3 le = hit < 0 ? vec3(0.0) : (rmB1[hit] - rmB0[hit]) * 0.5;
        if (le.y > 0.09 && max(le.x, le.z) < 0.3) {
          // A lampshade: linen, brightest at the bulb, round at the sides, with two rims.
          vec3 lq = (q - (rmB0[hit] + rmB1[hit]) * 0.5) / le;
          float side = abs(n.x) > 0.5 ? lq.z : lq.x, up = abs(n.y);
          alb = vec3(0.7, 0.62, 0.5);
          glow = vec3(1.0, 0.66, 0.36) * mix((0.16 + 0.62 * exp(-2.2 * (lq.y + 0.15) * (lq.y + 0.15))) * (1.0 - 0.45 * side * side) * mix(1.0, 0.35, step(0.9, abs(lq.y))), 0.5, up);
        }
      }
    } else if (n.y > 0.5) {
      float plank = floor((q.x - lo.x) / 0.19 + floor(q.z / 1.4) * 0.5);
      alb = vec3(0.36, 0.24, 0.15) * (0.75 + 0.35 * rmHash(vec2(plank, seed)));
      // Stone tiles in the lobby and the shops.
      if (rmUse < 0.5 || rmUse > 5.5) { vec2 tl = abs(fract(q.xz / 0.8) - 0.5); alb = vec3(0.5, 0.48, 0.45) * (0.85 + 0.15 * rmHash(floor(q.xz / 0.8))) * (max(tl.x, tl.y) > 0.49 ? 0.6 : 1.0); }
      // A rug under the middle of the room.
      vec2 rug = abs(vec2(q.x - cx, q.z + depth * 0.5)) - vec2(hw * 0.6, depth * 0.22);
      if (rmUse > 0.5 && rmUse < 5.5 && max(rug.x, rug.y) < 0.0) alb = mix(paint, vec3(0.5, 0.3, 0.25), 0.5) * 0.6;
      ao = rmAo(q.xz, wlo.xz, whi.xz) * touch;
    } else if (n.y < -0.5) {
      alb = vec3(0.78, 0.76, 0.72);
      ao = rmAo(q.xz, lo.xz, hi.xz);
      // Ceiling fixtures: downlight discs, track heads, a flush dome.
      vec2 cq = q.xz - vec2(cx, -depth * 0.5);
      // Ceilings: a cornice, beams, board-marked concrete, or a ceiling rose.
      float cn = rmKey(43.7);
      float cedge = min(min(q.x - wlo.x, whi.x - q.x), min(q.z - wlo.z, whi.z - q.z));
      if (cn < 0.3) alb *= 1.06 - 0.12 * step(abs(cedge - 0.1), 0.008) + 0.04 * step(cedge, 0.1);
      else if (cn < 0.5) alb = mix(alb, vec3(0.34, 0.23, 0.14), step(abs(fract(q.x / 1.1 + 0.5) - 0.5) * 1.1, 0.07));
      else if (cn < 0.7) {
        // Exposed concrete: a 1.2 by 2.4 m board grid and mottled grey.
        vec2 cf = fract(q.xz / vec2(1.2, 2.4));
        alb = vec3(0.5, 0.5, 0.48) * (0.88 + 0.2 * rmHash(floor(q.xz * 6.0))) * (1.0 - 0.25 * step(min(cf.x, cf.y), 0.012));
      } else if (cn < 0.8) {
        float rr = length(cq);
        alb *= 1.0 + 0.1 * step(rr, 0.3) - 0.14 * step(abs(rr - 0.27), 0.012);
      }
      if (fix > 6.5 && fix < 7.5) {
        // Two cans set into the ceiling: one is drawn, and its mirror gives the other.
        vec2 rel = vec2(abs(cq.x) - hw * 0.5, cq.y), dr = vec2(d.x * (cq.x < 0.0 ? -1.0 : 1.0), d.z);
        float r = length(rel), open = smoothstep(0.062 + rmPx, 0.062 - rmPx, r), ring = smoothstep(0.08 + rmPx, 0.08 - rmPx, r);
        // The ray goes on up the can to its wall or to the lamp at the top.
        float dd = dot(dr, dr), rd = dot(rel, dr), wall = (-rd + sqrt(max(rd * rd + dd * (0.00385 - r * r), 0.0))) / max(dd, 1e-4), top = 0.075 / max(d.y, 0.01);
        float up = min(wall, top) * d.y / 0.075, rt = length(rel + dr * top);
        vec3 can = wall < top ? tint * (0.22 + 1.5 * up * up) : tint * (2.2 + 3.5 * exp(-rt * rt * 1400.0));
        // A white trim ring, and a faint halo on the ceiling round it.
        alb = mix(mix(alb, vec3(0.78), ring), vec3(0.05), open);
        glow += mix(tint * (0.3 * ring * (1.0 - smoothstep(0.062, 0.08, r)) + 0.05 * exp(-r * 9.0)), can, open);
      }
    } else if (n.z > 0.5 && !atWing) {
      alb = rmSkirt(paint, q.y - floorY);
      ao = rmAo(q.xy, lo.xy, hi.xy) * touch;
      // A feature wall in one room of four: colour, slats, brick, tile, paper or panelling.
      float fwH = rmKey(45.1), fy = q.y - floorY;
      if (fwH < 0.25 && rmUse > 0.5 && rmUse < 5.5 && fy > 0.12) {
        float fk = floor(fwH * 24.0), fh = rmHash(vec2(seed, 41.9));
        vec2 fp = vec2(q.x - cx, fy);
        // A pixel's width and height on this wall.
        vec2 fw = rmPx * 1.6 * sqrt(1.0 + (d.xy * d.xy) / max(d.z * d.z, 1e-3));
        if (fk < 1.0) alb = rmAccent(fh) * 0.6;
        else if (fk < 2.0) alb = vec3(0.42, 0.28, 0.17) * (0.8 + 0.2 * mix(rmHash(vec2(floor(fp.x / 0.06), seed)), 0.5, smoothstep(0.3, 1.0, fw.x / 0.06))) * (1.0 - 0.55 * rmBars(fp.x / 0.06, 0.12, fw.x / 0.06));
        else if (fk < 3.0) {
          // Brick: rows 7.5 cm high, every other row shifted half a brick.
          float row = floor(fp.y / 0.075), bx = fp.x / 0.22 + 0.5 * mod(row, 2.0);
          float mortar = 1.0 - (1.0 - rmBars(fp.y / 0.075, 0.1, fw.y / 0.075)) * (1.0 - rmBars(bx, 0.04, fw.x / 0.22));
          alb = mix(vec3(0.6, 0.3, 0.22) * (0.75 + 0.3 * mix(rmHash(vec2(floor(bx), row + seed)), 0.5, smoothstep(0.3, 1.0, fw.y / 0.075))), vec3(0.45, 0.43, 0.4), mortar);
        } else if (fk < 4.0) {
          // Tile: 15 cm squares with a thin grout line.
          vec2 tw = fw / 0.15;
          float grout = 1.0 - (1.0 - rmBars(fp.x / 0.15, 0.05, tw.x)) * (1.0 - rmBars(fp.y / 0.15, 0.05, tw.y));
          alb = mix(rmAccent(fh) * 0.7 * (0.9 + 0.1 * rmHash(floor(fp / 0.15) + seed)), vec3(0.62), grout);
        } else if (fk < 5.0) {
          // Paper in four patterns: stripes, dots, diamonds, a check.
          float pt = floor(fh * 4.0);
          vec2 pf = fract(fp / 0.18) - 0.5, pw = fw / 0.18;
          float px = max(pw.x, pw.y), far = smoothstep(0.35, 1.0, px), ca = rmBars(fp.x / 0.18 - 0.5, 0.5, pw.x), cb = rmBars(fp.y / 0.18 - 0.5, 0.5, pw.y);
          // Far off, dots and diamonds melt into their mean tone.
          float mk = pt < 1.0 ? rmBars(fp.x / 0.18 - 0.38, 0.24, pw.x)
            : pt < 2.0 ? mix(smoothstep(px * 0.5, -px * 0.5, length(pf) - 0.16), 0.08, far)
            : pt < 3.0 ? mix(smoothstep(px * 0.7, -px * 0.7, abs(pf.x) + abs(pf.y) - 0.3), 0.18, far)
            : ca * cb + (1.0 - ca) * (1.0 - cb);
          alb = mix(paint * 0.9, rmAccent(fract(fh * 4.0)) * 0.55, mk * 0.8);
        } else {
          // Half-height panelling: sunk panels under a rail at 1.1 m.
          if (fp.y < 1.1) {
            vec2 pq = vec2(fract(fp.x / 0.6) - 0.5, fp.y - 0.65);
            alb = paint * 0.7 * (1.0 - 0.25 * (1.0 - step(0.0, rmBox(pq, vec2(-0.24, -0.45), vec2(0.24, 0.4)) - 0.5)));
          }
          alb *= 1.0 - 0.4 * step(abs(fp.y - 1.1), 0.02);
        }
        // The skirting stays under it.
        alb = fy < 0.12 ? rmSkirt(paint, fy) : alb;
      }
      // The back wall: a doorway to the hall, and a framed picture.
      // Wall art: one picture, three in a row, a grid, a large canvas or a round mirror.
      alb = rmHang(q.xy - vec2(art4.y, floorY + 1.55), d, art4.x, seed, alb);
      if (rmDr.z > 0.5) {
        float trim = rmBox(q.xy, vec2(rmDr.x - 0.08, floorY), vec2(rmDr.y + 0.08, floorY + 2.13)), door = rmBox(q.xy, vec2(rmDr.x, floorY), vec2(rmDr.y, floorY + 2.05));
        alb = mix(alb, vec3(0.76, 0.75, 0.72), trim);
        if (rmDr.z > 1.5) thru = door;
        else {
          // A shut door: two sunk panels and a brass handle.
          vec2 dp = vec2(abs(q.x - (rmDr.x + rmDr.y) * 0.5), q.y - floorY);
          float panel = max(rmBox(dp, vec2(0.0, 0.2), vec2(0.28, 0.9)), rmBox(dp, vec2(0.0, 1.05), vec2(0.28, 1.85)));
          alb = mix(alb, vec3(0.6, 0.59, 0.56) * (1.0 - 0.14 * panel), door);
          alb = mix(alb, vec3(0.8, 0.6, 0.25), rmBox(q.xy, vec2(rmDr.x + 0.06, floorY + 0.98), vec2(rmDr.x + 0.17, floorY + 1.02)));
        }
      }
      if (rmDr.z > 0.5) {
        // A light switch by the door; its small lamp shows in the dark.
        vec2 sw = q.xy - vec2(rmDr.x - lo.x > hi.x - rmDr.y ? rmDr.x - 0.2 : rmDr.y + 0.2, floorY + 1.1);
        alb = mix(alb, mix(paint, vec3(0.8), 0.3), rmBox(sw, vec2(-0.04), vec2(0.04)));
        alb = mix(alb, mix(paint, vec3(0.6), 0.4), rmBox(sw, vec2(-0.022, -0.028), vec2(0.022, 0.028)));
        // A wall clock over the door tells the real time.
        vec2 ck = q.xy - vec2((rmDr.x + rmDr.y) * 0.5, floorY + 2.33);
        if (rmHash(vec2(seed, 12.6)) < 0.45 && dot(ck, ck) < 0.02) {
          float r = length(ck), hr = 6.2832 * uClock.x, mn = 6.2832 * uClock.y;
          vec2 ha = vec2(sin(hr), cos(hr)), ma = vec2(sin(mn), cos(mn));
          float tick = step(abs(fract(atan(ck.x, ck.y) * 1.90986 + 0.5) - 0.5), 0.09) * step(0.078, r) * step(r, 0.092);
          float hand = max(step(abs(dot(ck, vec2(ha.y, -ha.x))), 0.006) * step(0.0, dot(ck, ha)) * step(dot(ck, ha), 0.052), step(abs(dot(ck, vec2(ma.y, -ma.x))), 0.004) * step(0.0, dot(ck, ma)) * step(dot(ck, ma), 0.08));
          alb = mix(alb, mix(vec3(0.85, 0.83, 0.78), vec3(0.03), max(max(tick, hand), step(0.1, r))), smoothstep(0.112 + rmPx, 0.112 - rmPx, r));
        }
      }
    } else {
      alb = rmSkirt(paint * 0.92, q.y - floorY);
      ao = (abs(n.x) > 0.5 ? rmAo(q.zy, wlo.zy, whi.zy) : rmAo(q.xy, wlo.xy, whi.xy)) * touch;
    }
    // The plan's other doorways, on any wall of the main part.
    if (!street && !atWing && mf < -0.5 && abs(n.y) < 0.5 && n.z > -0.5) {
      way = rmWay(q, n, 0.08);
      if (way.z > 0.5) {
        vec2 wp = vec2(abs(n.z) > 0.5 ? q.x : -q.z, q.y);
        float in0 = rmBox(wp, vec2(way.x, floorY), vec2(way.y, floorY + 2.05));
        alb = mix(alb, vec3(0.76, 0.75, 0.72), rmBox(wp, vec2(way.x - 0.08, floorY), vec2(way.y + 0.08, floorY + 2.13)));
        if (way.z > 1.5) thruW = in0;
        else {
          vec2 dp = vec2(abs(wp.x - (way.x + way.y) * 0.5), q.y - floorY);
          float panel = max(rmBox(dp, vec2(0.0, 0.2), vec2(0.28, 0.9)), rmBox(dp, vec2(0.0, 1.05), vec2(0.28, 1.85)));
          alb = mix(alb, vec3(0.6, 0.59, 0.56) * (1.0 - 0.14 * panel), in0);
          alb = mix(alb, vec3(0.8, 0.6, 0.25), rmBox(wp, vec2(way.x + 0.06, floorY + 0.98), vec2(way.x + 0.17, floorY + 1.02)));
        }
      }
    }
    vec3 light = tint * rmFixLight(q, n, fix, L, cx, hw, ceilY, depth);
    // A large room's second light, flush in the ceiling.
    vec4 sp = street ? vec4(0.0) : rmRec(${REC - 1});
    if (sp.z > 0.0) {
      vec3 warm = rmKelvin(1.0) * sp.z;
      light += warm * rmLamp(q, n, vec3(sp.x, ceilY - 0.12, sp.y), 2.4);
    }
    if (kind > 2.5) {
      // The screen fills the room with the programme's light.
      vec3 sc = rmTvA.w > 0.5 ? (rmTvA.z == 0.0 ? vec3(rmTvA.x, floorY + 1.1, -depth + 0.3) : vec3(rmTvA.z < 0.0 ? lo.x + 0.3 : hi.x - 0.3, floorY + 1.1, rmTvA.x)) : vec3(cx, floorY + 1.0, -depth * 0.6);
      light = light * 0.3 + tvC * (rmLamp(q, n, sc, 2.2) + 0.12);
    }
    // One bounce: the floor colours the ceiling and the low walls.
    // Each wall colours what stands near it.
    vec3 ground = mix(vec3(0.36, 0.24, 0.15), rmMat(0.0, fab), 0.3), from = kind > 2.5 ? tvC * 0.6 : tint;
    float nearF = exp(-max(q.y - floorY, 0.0) * 0.75), nearS = exp(-max(min(q.x - lo.x, hi.x - q.x), 0.0) * 1.4), nearB = exp(-max(q.z + depth, 0.0) * 1.1);
    vec3 bounce = ground * 1.6 * (0.6 - 0.4 * n.y) * (0.45 + 0.55 * nearF)
      + paint * (0.2 + 0.4 * (nearS * (1.0 - abs(n.x)) + nearB * (1.0 - abs(n.z))));
    light += from * (0.03 + bounce * 0.34 * uBounce);
    light *= ao;
    // A dark room still shows the street's faint light near the glass.
    vec3 dark = vec3(0.03, 0.035, 0.045) * (0.4 + 0.6 * exp(q.z * 0.7)) * ao;
    light = mix(dark, light, on);
    if (rmDisco.w > 0.5 && mf < 11.5) {
      // The disco ball throws turning specks of colour on every surface.
      vec3 bd = normalize(q - rmDisco.xyz);
      vec2 g = vec2((atan(bd.z, bd.x) + uRoomT * 0.5) * 6.0, bd.y * 8.0), gc = floor(g);
      float hs2 = rmHash(gc + 3.3);
      // Each speck is a soft blur, wider the farther it lands.
      vec2 gp = fract(g) - 0.5;
      float soft = clamp(length(q - rmDisco.xyz) * 0.045, 0.06, 0.16), spot = exp(-dot(gp, gp) / (soft * soft)) * smoothstep(0.5, 0.3, max(abs(gp.x), abs(gp.y)));
      glow += mix(rmHue(hs2), vec3(1.0), 0.25) * 0.75 * smoothstep(0.5, 0.75, hs2) * spot;
    }
    // An open doorway spills the hall's light into a dark room.
    if (rmDr.z > 1.5 && on < 0.5) {
      vec3 dv = vec3((rmDr.x + rmDr.y) * 0.5, floorY + 1.3, -depth) - q;
      light += rmKelvin(1.0 + floor(rmHash(vec2(seed, 84.0)) * 4.0)) * rmHall(seed, on) * (1.0 - 2.0 * on) * 0.16 * ao / (0.6 + dot(dv, dv));
    }
    c = alb * light + glow * on;
    if (rmUse > 6.5) {
      // Rows of flush panels light an office evenly.
      c = alb * tint * on * (0.42 + 0.3 * max(nf.y, n.y)) * (0.4 + 0.6 * ao) + glow * on;
      // The garden has warm spots over its trees in place of panels.
      if (rmShop > 7.5) { if (mf < -0.5 && n.y < -0.5) c += tint * on * 2.5 * rmDisc(vec2(fract(q.x / 1.65) - 0.5, fract(q.z / 1.35) - 0.5), vec2(0.0), 0.07); }
      else if (mf < -0.5 && n.y < -0.5) { vec2 cp = abs(fract(q.xz / vec2(2.4, 2.2)) - 0.5); c += tint * on * 1.5 * step(cp.x, 0.26) * step(cp.y, 0.07); }
    }
    if (thru > 0.5 && mf < -0.5) c = rmBehind(q, d, seed, tint, on);
    if (thruW > 0.5) {
      // The wall turns to face front, so one function draws every doorway.
      vec3 keep = rmDr;
      float z0 = rmZ0, use0 = rmBkUse, s = n.x > 0.5 ? 1.0 : -1.0;
      bool rear = n.z > 0.5;
      rmDr = vec3(way.xy, 2.0); rmBkUse = way.w;
      rmZ0 = rear ? q.z : q.x * s;
      c = rmBehind(rear ? q : vec3(-q.z, q.y, q.x * s), rear ? d : vec3(-d.z, d.y, d.x * s), seed + way.x, tint, on);
      rmDr = keep; rmZ0 = z0; rmBkUse = use0;
    }
    // A wall on the building's edge is the next face's glass: the night shows.
    // A solid bay stays a wall.
    vec2 side = q.x < cx ? gL : gR;
    bool pane = atWing ? (n.x > 0.5 ? rmBit(sh.w, 64.0) : n.x < -0.5 ? rmBit(sh.w, 16.0) : n.z < -0.5 && rmBit(sh.w, 8.0))
      : abs(n.x) > 0.5 ? -q.z > side.x - 0.01 && -q.z < side.y : n.z < -0.5 && q.x > gF.x && q.x < gF.y;
    if (mf < -0.5 && pane) {
      float yy = q.y - floorY, mull = step(0.06, abs(fract(-q.z / pitch + 0.5) - 0.5) * pitch);
      // Both corner panes are clear: the city shows straight through.
      vec3 night = (uEnvK > 0.5 ? rmCity(rmToWorld(dFace), 0.0) * 0.85 : vec3(0.012, 0.016, 0.03) * (1.0 + yy * 0.3)) + alb * light * 0.05;
      rmOpen = mull * step(0.12, yy) * step(yy, h - 0.1);
      c = mix(vec3(0.02), night, rmOpen);
    }
  }
  t = min(t, tf);
  vec3 bare = c;
  // A card by the back wall: one odd piece. The loop runs once, so continue can leave it.
  float fsign = sign(rmHash(vec2(seed, 2.2)) - 0.5);
  for (int k = 0; k < 1; k++) {
    float zc = -depth + 0.35;
    float tc = (zc - p.z) / d.z;
    if (tc >= t || tc <= 0.0) continue;
    vec3 f = p + d * tc;
    if (f.x < lo.x || f.x > hi.x) continue;
    // Odd pieces stand by a free back wall: piano, bike, easel, aquarium, drums, plant rack.
    float id = art4.z;
    if (id < -0.5) continue;
    vec2 fu = vec2(f.x - art4.w, f.y - floorY);
    vec3 pr = rmProp(fu * vec2(fsign, 1.0), id);
    if (pr.x < 0.5) continue;
    vec3 lit = mix(vec3(0.02, 0.022, 0.03), (tint * rmLamp(f, vec3(0.0, 0.0, 1.0), L + vec3(0.0, 0.0, 0.8), 2.4) * 0.8 + tint * 0.15), on) * rmMat(pr.y, fab);
    if (pr.z > 2.5) lit += vec3(0.15, 0.55, 1.0) * 1.1 * on;
    c = lit;
    t = tc;
  }
  // Outside the loop, so the compiler copies it once.
  if (fix < 6.5 || fix > 11.5 && fix < 15.5) t = rmPendant(c, p - L, d, fix, fix < 6.5 ? ceilY - L.y : L.y - floorY, L.x > cx ? 0.85 : -0.85, tint, on, t);
  else if (fix > 7.5 && fix < 8.5) t = rmTrack(c, p - vec3(cx, ceilY, -depth * 0.35), d, hw, tint * on, t);
  else if (fix > 9.5 && fix < 11.5 || fix > 16.5 && fix < 17.5) {
    // The grow light is the same channel, wider, on two wires from the ceiling.
    bool cove = fix < 10.5, grow = fix > 16.5;
    if (grow) {
      rmT = t;
      for (int i = 0; i < 2; i++) { float x = i == 0 ? -0.36 : 0.36; rmWire(c, p - L, d, vec3(x, 0.01, 0.0), vec3(x, ceilY - L.y, 0.0), 0.0025, vec3(0.5), tint * on * 0.6); }
    }
    t = rmStrip(c, p - (cove ? vec3(cx, ceilY - 0.16, -depth + 0.1) : grow ? L : vec3(L.x - 0.375, L.y + 0.018, L.z)), d, cove ? vec3(hw, 0.035, 0.1) : grow ? vec3(0.5, 0.016, 0.05) : vec3(rec5.w - 0.435, 0.011, 0.02), cove, tint * on, t);
  } else if (fix > 15.5 && fix < 16.5) rmFairy(c, p - vec3(cx, ceilY - 0.28, -depth + 0.04), d, hw, tint * on, t);
  else if (fix > 17.5) rmNeon(c, p - vec3(L.xy, -depth + 0.06), d, floorY - L.y, seed, tint * on, t);
  // The flush light, or a large room's second light: the one nearer the ray.
  vec4 far2 = street ? vec4(0.0) : rmRec(${REC - 1});
  bool flush = fix > 8.5 && fix < 9.5;
  if (flush || far2.z > 0.0) {
    float up = (ceilY - p.y) / d.y;
    vec2 at = p.xz + d.xz * up, own = vec2(cx, -depth * 0.5);
    bool two = !flush || far2.z > 0.0 && length(at - far2.xy) < length(at - own);
    own = two ? far2.xy : own;
    if (length(at - own) < 1.6) t = rmDish(c, p - vec3(own.x, ceilY, own.y), d, two ? rmKelvin(1.0) * far2.z * on : tint * on, t);
  }
  // Someone at home: a figure near the glass, dark against the room.
  // An office holds one person in each seven metres.
  // A street room still picks its own people.
  vec4 wr = rmRec(4);
  float bay = rmUse > 6.5 ? floor((p.x - d.x * 2.4 / d.z) / 7.0) : 0.0, who = on > 0.02 ? (street ? rmWho(seed + bay * 3.1) : wr.x) : -1.0;
  if (who > -0.5 && rmDisco.w < 0.5) {
    float side = street ? (rmHash(vec2(seed, 97.0)) < 0.5 ? -1.0 : 1.0) : wr.w;
    vec3 at = street ? vec3(cx + (rmHash(vec2(seed, 98.0)) - 0.5) * max(hw * 2.0 - 2.0, 0.0), floorY + 0.005, -2.4) : vec3(wr.y, floorY + 0.005, wr.z);
    if (rmUse > 6.5) at.x = (bay + 0.2 + 0.6 * rmHash(vec2(seed + bay, 98.0))) * 7.0;
    vec2 dh = normalize(d.xz);
    float tc = dot(at.xz - p.xz, dh) / dot(d.xz, dh);
    if (tc > 0.0) {
      vec3 f = p + d * tc;
      // They breathe: a slow sway, most at the head.
      float u = dot(f.xz - at.xz, vec2(-dh.y, dh.x)) * side + sin(uRoomT * 0.9 + seed) * 0.012 * (f.y - floorY), px = rmPx;
      vec2 fd = rmFolk(who, vec2(u, f.y - floorY), px);
      rmShade = smoothstep(0.035, -0.03, fd.x) * on;
      if (tc < t) {
        bool fir = who > 39.5;
        vec3 cloth = fir ? vec3(0.03, 0.1, 0.035) : rmMat(0.0, rmHash(vec2(seed, 99.0))) * 0.7 + 0.015;
        vec3 fl = tint * (rmLamp(f, vec3(0.0, 0.0, 1.0), L, 2.4) * 0.5 + 0.1);
        // The room's light catches the edge of the body.
        vec3 fc = cloth * fl + tint * 0.1 * smoothstep(-0.03, 0.0, fd.x) * on;
        c = mix(c, fc, smoothstep(px, -px, fd.x));
        // The fir's lights: one warm white, or many colours.
        vec3 lamp = fir && rmHash(vec2(seed, 99.5)) < 0.6 && f.y - floorY < 1.74 ? rmHue(rmHash(floor(vec2(u, f.y - floorY) * 8.0))) : vec3(1.0, 0.78, 0.5);
        // A phone or a match is small: its light stays tight.
        c += lamp * (fir ? 2.2 * fd.y : 1.2 * fd.y * fd.y) * max(on, fir ? 0.5 : 0.0);
      }
    }
  }
  if (rmSkip < 0.5 && rmUse > 0.5 && rmUse < 5.5) {
    // Small things stand by the glass: on the sill, or on a low shelf.
    float ts = (-0.2 - p.z) / (abs(d.z) < 0.02 ? -0.02 : d.z);
    vec3 f = p + d * ts;
    float wi = floor(f.x / pitch), h2 = rmHash(vec2(wi + 3.7, seed)), h3 = rmHash(vec2(seed, wi + 8.3));
    // Six bits a window: the thing, its half of the pane, a star.
    float wc = wi < -0.5 || wi > 7.5 ? 0.0 : mod(floor((wi < 3.5 ? rec5.x : rec5.y) / exp2(6.0 * mod(wi, 4.0)) + 0.001), 64.0);
    float thing = mod(wc, 16.0), right = mod(floor(wc / 16.0), 2.0), star1 = floor(wc / 32.0);
    float at = (wi + (right < 0.5 ? 0.29 : 0.71)) * pitch, sill = wi > -0.5 && wi < 7.5 && rmBit(sh.w, 128.0 * exp2(wi)) ? 1.0 : 0.0, base = floorY + (sill > 0.5 ? 0.83 : 0.44);
    vec2 lq = vec2(f.x - at, f.y - base);
    // From 11 on, the thing stays lit.
    bool own = thing > 10.5;
    if (ts > 0.0 && ts < t && thing > 0.5 && abs(lq.x) < 1.0 && lq.y > -0.5 && lq.y < 1.4) {
      vec3 gl = vec3(0.0);
      vec4 a = vec4(0.0);
      if (sill < 0.5) {
        // The shelf: a thin top on four slim legs, books below.
        rmLay(a, rmSd(vec2(abs(lq.x), lq.y), vec2(0.3, -0.23), vec2(0.011, 0.21), 0.002), vec3(0.3, 0.19, 0.11));
        rmLay(a, rmSd(lq, vec2(0.0, -0.3), vec2(0.3, 0.008), 0.002), vec3(0.3, 0.19, 0.11));
        rmLay(a, rmSd(lq, vec2(0.0, -0.014), vec2(0.33, 0.014), 0.004), vec3(0.36, 0.23, 0.13));
      }
      vec4 b = own ? rmGlows(lq, thing - 11.0, h2, gl) : rmLittle(lq, thing - 1.0, h2, gl);
      // Its light also falls on the shelf it stands on.
      float lk = own ? mix(0.75, 1.0, on) * uRoomK * uMains : on;
      a = vec4(mix(a.rgb, b.rgb, b.a), max(a.a, b.a));
      vec3 ll = tint * (rmLamp(f, vec3(0.0, 0.0, 1.0), L, 2.4) * 0.8 + 0.42) * on + vec3(0.02, 0.023, 0.03);
      c = mix(c, a.rgb * ll + gl * a.a * lk, a.a) + gl * (1.0 - a.a) * lk;
    }
    // A paper star hangs in one window in thirty.
    vec2 sq = vec2(f.x - (wi + (right < 0.5 ? 0.72 : 0.28)) * pitch, f.y - ceilY + 0.62);
    if (ts > 0.0 && ts < t && star1 > 0.5 && abs(sq.x) < 0.45 && abs(sq.y) < 0.62) {
      float an = mod(atan(sq.x, sq.y) + 0.6283, 1.2566) - 0.6283, r = length(sq), k = r * cos(an) + abs(r * sin(an)) * 2.2;
      float star = smoothstep(rmPx, -rmPx, k - 0.2);
      vec3 sc = h3 < 0.6 ? vec3(1.0, 0.6, 0.26) : vec3(1.0, 0.3, 0.16);
      c = mix(c, vec3(0.02), smoothstep(rmPx, -rmPx, abs(sq.x) - 0.002) * step(0.16, sq.y));
      // The bulb is hottest in the middle; the folds stay darker.
      c = mix(c, sc * (0.45 + 1.5 * exp(-r * r * 90.0)) * (0.72 + 0.28 * smoothstep(0.0, 0.25, abs(an))), star);
      c += sc * rmHalo(sq, 0.36) * 0.16 * (1.0 - star);
    }
  }
  // A lamp, a person or a thing on the sill closes the view.
  vec3 over = abs(c - bare);
  rmOpen *= step(max(over.r, max(over.g, over.b)), 0.02);
  return c;
}
//#after-room
// Soft value noise.
float rmNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(rmHash(i), rmHash(i + vec2(1.0, 0.0)), f.x), mix(rmHash(i + vec2(0.0, 1.0)), rmHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// The night the glass mirrors, for a ray r in the face's frame (y up).
// Sky above, the city's lit windows at the horizon, the street below.
vec3 rmEnv(vec3 r, vec3 sky) {
  if (uEnvK > 0.5) {
    // Fuzz is one blur for the whole pane, so no light flickers at an edge.
    return rmCity(rmToWorld(r), uGlassA.y * 4.0) * uGlassB.y;
  }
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
  float dust = 1.0 - uGlassB.x * smoothstep(0.25, 0.85, rmNoise(p.xy * 0.9 + pane * 3.7) * 0.7 + rmNoise(p.xy * 4.3) * 0.3);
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
  // The depth packs with the room's use and the window's sill.
  float sill = floor(pl.z / 256.0);
  rmShop = sill;
  rmUse = floor(mod(pl.z, 256.0) / 32.0);
  pl.z = mod(pl.z, 32.0);
  // The owner column, then the room's number.
  float ow = mod(pl.w, 1024.0), no = max(floor(pl.w / 1024.0), 0.0);
  rmAt = ivec2(int(mod(no, ${REC_ROW}.0)) * ${REC}, int(no / ${REC_ROW}.0));
  ivec2 sc = ivec2(uRoomShell.xy) + ivec2(int(c) * 2, int(f));
  vec4 oth = texelFetch(tShell, sc, 0), shl = texelFetch(tShell, sc + ivec2(1, 0), 0);
  if (shl.x <= 0.0) shl = vec4(grid.x, 0.0, 127.0 * 16384.0, 0.0);
  vec4 room = rmFetch(vec4(0.0, slot.y, 0.0, 0.0), ow, f);
  vec4 own = rmFetch(slot, c, f);
  // A lone column is one pane of a wide window: the room hangs one cover over all of them.
  bool lone = grid.x - grid.y < 0.001 && slot.w > 1.5;
  if (lone) own.yz = room.yz;
  room.yz = own.yz;
  // The lobby never sleeps; shops and offices keep a night light; none draw curtains.
  if (rmUse < 0.5 || rmUse > 5.5) {
    room.yz = vec2(0.0);
    if (rmUse > 5.5 && rmUse < 6.5) room.xw = vec2(1.0, uRoomK);
    else if (rmUse > 6.5 && rmShop > 7.5) room.xw = vec2(1.0, 0.85 * uRoomK);
    else { room.x = 1.0 + step(0.5, rmHash(vec2(ow, 7.7))); room.w = max(room.w, rmHash(vec2(ow, slot.y + f + 0.9)) < 0.75 ? 0.8 * uRoomK : 0.12); }
  }
  rmFunk = uFunk.z * step(abs(ow - uFunk.x) + abs(slot.y + f - uFunk.y), 0.5);
  if (rmFunk > 0.0) room.xw = vec2(max(room.x, 1.0), max(room.w * (1.0 - rmFunk * 0.6), rmFunk * 0.45 * uRoomK));
  float seed = rmHash(vec2(ow, slot.y + f)) * 97.0;
  rmR2 = fract(ow * 0.7548776662 + (slot.y + f) * 0.5698402910);
  // The tower's key, never the face's: paint and art hold round a corner.
  rmTowerK = uRoomShell.z * 1.31 + slot.y * 0.77;
  // A blind from the top, or curtains drawn in from the sides.
  float v = (yIn - grid.w) / (top - grid.w), u = dx / (grid.y * 0.5);
  // Breath on the pane: thick at the foot and corners, steam in kitchens.
  float hp = rmHash(vec2(slot.x + c + 0.37, slot.y + f)), cloud = rmNoise(p.xy * 2.1 + hp * 40.0) * 0.6 + rmNoise(p.xy * 6.3) * 0.4;
  float wet = (hp > 0.5 ? 0.35 + (hp - 0.5) * 1.3 : 0.1) + (rmUse > 2.5 && rmUse < 3.5 ? 0.3 : 0.0);
  float fog = clamp(smoothstep(0.55, -0.35, v - u * u * 0.3 + (cloud - 0.5) * 0.7) * wet * uGlassB.z * 2.0, 0.0, 0.92) * step(0.02, room.w) * step(0.5, rmUse) * step(rmUse, 5.5);
  // Old glass bends the room a little; fog scatters it.
  vec2 bend = (vec2(rmNoise(p.xy * 1.7 + hp * 9.0), rmNoise(p.xy * 1.3 + 5.0)) - 0.5) * 0.03 * uGlassB.w * step(0.5, rmUse) * step(rmUse, 5.5);
  d = normalize(d + vec3(bend, 0.0));
  // Cloth hangs from the room's corners; its folds keep one width.
  float uc = lone ? (p.x - (pl.x + pl.y) * 0.5) / max((pl.y - pl.x) * 0.5 - 0.1, 0.1) : u, uf = lone ? (p.x - pl.x) * 0.8 : u;
  float cover = max(step(1.0 - room.y, v), step(1.0 - room.z, abs(uc)));
  // Cloth glows with the room's light behind it; a third are sheer.
  float sheer = room.z > 0.0 && rmHash(vec2(ow, slot.y + f + 0.53)) < 0.35 ? 0.62 : 1.0;
  rmSkip = step(0.999, cover * sheer);
  // A pane before the room's front plane: the ray runs on to that plane.
  // A pane behind it starts where it stands.
  vec2 at = p.xy - d.xy * (max(p.z, 0.0) / min(d.z, -0.02));
  vec3 col = rmRoom(vec3(at, min(p.z, 0.0)), d, vec4(pl.xy, 0.0, pl.z), oth, shl, f * grid.z, grid.z - 0.25, room, seed);
  rmSkip = 0.0;
  // The party's lamps step through four colours on the beat.
  if (rmFunk > 0.0) {
    float bt = uRoomT * 2.1, st = floor(bt), sn = smoothstep(0.0, 0.25, fract(bt));
    vec3 h0 = 0.55 + 0.55 * cos(6.2832 * (st * 0.27 + vec3(0.0, 0.33, 0.67))), h1 = 0.55 + 0.55 * cos(6.2832 * ((st + 1.0) * 0.27 + vec3(0.0, 0.33, 0.67)));
    col *= mix(vec3(1.0), mix(h0, h1, sn) * (1.25 + 0.6 * exp(-fract(bt) * 4.0)), rmFunk);
  }
  // The fogged pane glows with the room's own light.
  vec3 hue = rmTint(room.x, seed) * (room.x > 0.5 ? room.w : 0.0);
  col = mix(col, hue * 0.17 * (0.7 + 0.6 * cloud) + 0.004, fog * 0.92);
  bool slats = room.y > room.z;
  // How thick the cloth is here: folds double it, and slats shade each other.
  // Slats thinner than a pixel melt into their mean, so they never beat.
  float sw = clamp(rmPx * 31.0, 0.02, 40.0), sy = yIn * 22.0, fine = 1.0 - smoothstep(0.25, 0.7, sw);
  float sl = mix(0.5, fract(sy), fine), thick = slats ? 0.75 + 0.5 * sl : 1.0 - 0.55 * sin(uf * 38.0 + sin(yIn * 1.7) * 0.6) - 0.2 * sin(uf * 91.0);
  // A cat on the sill or the floor, in this face's frame.
  float oc = ow - slot.x, hc = rmHash(vec2(ow + 0.3, slot.y + f + 0.61)) * 0.06, shade = rmShade, catA = 0.0, cat = floor(rmRec(5).z / 2.0);
  if (cat > 0.5 && oc > -0.5 && oc < slot.z && rmUse > 0.5 && rmUse < 5.5) {
    float os = floor(texelFetch(tPlan, ivec2(int(ow), int(slot.y + f)), 0).z / 256.0);
    vec3 cp = p + d * (-0.16 / min(d.z, -0.05));
    float px = rmPx;
    vec2 cq = vec2((cp.x - (oc + 0.5 + (hc / 0.06 - 0.5) * 0.4) * grid.x) * (hc < 0.03 ? 1.0 : -1.0), cp.y - f * grid.z - (os > 0.5 ? 0.97 : 0.14));
    float cd = rmFolk(19.0 + cat, cq, px).x;
    // Half of them sit behind the cloth: only a shadow shows.
    if (fract(hc * 731.0) < 0.5) shade = max(shade, smoothstep(0.03, -0.02, cd));
    else catA = smoothstep(px, -px, cd);
  }
  // Light sinks into the cloth, scatters, and leaves with its colour.
  float dye = rmHash(vec2(ow, slot.y + f + 0.71));
  vec3 cloth = dye < 0.5 ? vec3(0.86, 0.8, 0.68) : dye < 0.7 ? vec3(0.82, 0.62, 0.4) : dye < 0.85 ? vec3(0.62, 0.72, 0.78) : vec3(0.8, 0.5, 0.46);
  if (slats) cloth = mix(cloth, vec3(0.88, 0.84, 0.76), 0.7);
  float weave = 0.94 + 0.06 * rmNoise(p.xy * vec2(90.0, 260.0));
  vec3 through = hue * pow(cloth, vec3(1.0 + 1.5 * max(thick, 0.0))) * exp(-0.45 * max(thick, 0.0)) * weave * (0.36 * rmHot.x + 0.5 * rmHot.y);
  // Between two slats a thin line of the bare lamp gets out.
  if (slats) {
    vec2 ga = vec2(sy - sw * 0.5, sy + sw * 0.5), gi = floor(ga) * 0.06 + max(fract(ga) - 0.94, 0.0);
    through += hue * 0.45 * (gi.y - gi.x) / sw * rmHot.x;
  }
  vec3 glow = through * (1.0 - 0.85 * shade) + 0.006;
  col = mix(col, glow, cover * sheer);
  // A cat is always a dark shape.
  col = mix(col, vec3(0.004), catA);
  // The frame stands in the model; the pane itself is one sheet.
  float mull = 1.0;
  rmOpen *= mull * step(cover, 0.5) * step(catA, 0.5);
  // A hot pixel would flood the bloom: keep the light in range.
  return vec4(clamp(col * mull, 0.0, 12.0), mull);
}
`;

/**
 * The far window: no room, only its light.
 * `rmFarWindow(cell, slot)` gives the light (rgb) and the glass (a).
 * cell: column and floor (floats with the place in the cell), and their pixel footprint.
 */
export const ROOM_FAR = /* glsl */`
${ROOM_COMMON}
// The windows of one far room share one seed: its first column's.
float rmFarSeed(vec4 slot, vec2 id) {
  return rmHash(vec2(slot.x + id.x - rmShape(slot, id.x, id.y).x, slot.y + id.y)) * 97.0;
}
// A far room's colour: lamps, then shades and curtains that tint the light.
vec3 rmFarTint(float kind, float seed) {
  vec3 c = rmTint(kind, seed);
  if (kind > 2.5) return c;
  float a = rmHash(vec2(seed, 43.9)), b = rmHash(vec2(seed, 47.3));
  // Half keep their lamp; the rest turn amber, daylight, cloth-tinted or coloured.
  if (a < 0.5) return c;
  if (a < 0.66) return rmKelvin(b < 0.6 ? 0.0 : 1.0);
  if (a < 0.78) return rmKelvin(b < 0.5 ? 5.0 : 6.0) * 0.85;
  if (a < 0.93) return c * (b < 0.3 ? vec3(1.0, 0.62, 0.6) : b < 0.55 ? vec3(0.8, 1.05, 0.75) : b < 0.8 ? vec3(0.7, 0.95, 1.5) : vec3(1.05, 0.95, 0.5));
  return mix(c, rmAccent(b), 0.7);
}
// A far room's light with no glass mask: it lights the slab edge above it.
vec3 rmFarLight(vec2 cell, vec4 slot) {
  vec2 id = floor(cell);
  if (id.x < 0.0 || id.y < 0.0 || id.x >= slot.z || id.y >= slot.w) return vec3(0.0);
  vec4 room = rmFetch(slot, id.x, id.y);
  float seed = rmFarSeed(slot, id);
  return rmFarTint(room.x, seed) * (room.x > 0.5 ? room.w : 0.0) * (0.15 + 0.6 * rmHash(vec2(seed, 21.7)));
}
vec4 rmFarWindow(vec2 cell, vec2 foot, vec4 slot) {
  vec2 id = floor(cell), q = fract(cell);
  if (id.x < 0.0 || id.y < 0.0 || id.x >= slot.z || id.y >= slot.w) return vec4(0.0);
  float w = max(foot.x, foot.y);
  // Glass inside each cell: the slab band and the frame are dark.
  vec2 e = max(vec2(0.04), foot);
  float glass = smoothstep(0.08 - e.x, 0.08 + e.x, q.x) * smoothstep(0.92 + e.x, 0.92 - e.x, q.x) * smoothstep(0.05 - e.y, 0.05 + e.y, q.y) * smoothstep(0.86 + e.y, 0.86 - e.y, q.y);
  vec4 room = rmFetch(slot, id.x, id.y);
  float seed = rmFarSeed(slot, id);
  float lit = room.x > 0.5 ? room.w : 0.0;
  // Blinds and curtains dim a window, not black it.
  vec3 near = rmFarTint(room.x, seed) * lit * (1.0 - 0.6 * max(room.y, room.z * 0.7)) * (0.15 + 0.6 * rmHash(vec2(seed, 21.7))) * uRoomK;
  // Small on the screen, a window blurs into its neighbours' average.
  vec2 uv = (slot.xy + cell) / uRoomSize;
  vec4 avg = textureLod(tRooms, uv, log2(max(w, 1.0)));
  // Each tower leans a little warmer or cooler.
  vec3 far = mix(vec3(1.0, 0.56, 0.25), vec3(0.92, 0.74, 0.52), rmHash(slot.xy)) * avg.a * uRoomK * (1.0 - 0.5 * avg.g) * 0.3;
  float k = smoothstep(0.35, 0.9, w);
  // The same glass and the same gain as the near rooms.
  return vec4(mix(near * glass, far, k) * uGlassT * uFarK, mix(glass, 0.7, k));
}
`;

// The light room: the same box, paint, lamp colour and glass, and no furniture.
// D3D11 compiles it in under a second; the full room takes many.
const ROOM_LITE = /* glsl */`
  float lx = cx + (rmHash(vec2(seed, 5.3)) - 0.5) * hw;
  vec3 L = vec3(lx, ceilY - 0.5, -depth * 0.62), toL = L - p;
  float farL = dot(toL, toL);
  rmHot = vec2(1.9 / (1.0 + farL * 0.16), pow(max(dot(d, toL * inversesqrt(farL)), 0.0), 90.0));
  rmShade = 0.0;
  vec3 tint = rmTint(kind > 2.5 ? 1.0 : kind, seed) * (0.55 + 0.45 * rmHash(vec2(seed, 21.7)));
  if (rmSkip > 0.5) return vec3(0.0);
  float tone = floor(rmKey(3.1) * 5.0);
  vec3 alb = tone < 1.0 ? vec3(0.62, 0.55, 0.45) : tone < 2.0 ? vec3(0.5, 0.54, 0.47) : tone < 3.0 ? vec3(0.47, 0.5, 0.55) : tone < 4.0 ? vec3(0.72, 0.7, 0.66) : vec3(0.58, 0.48, 0.46);
  float ao = n.x != 0.0 ? rmAo(q.zy, wlo.zy, whi.zy) : n.y != 0.0 ? rmAo(q.xz, wlo.xz, whi.xz) : rmAo(q.xy, wlo.xy, whi.xy);
  if (n.y > 0.5) alb = vec3(0.3, 0.2, 0.125);
  else if (n.y < -0.5) alb = vec3(0.75, 0.74, 0.7);
  vec3 light = tint * (rmLamp(q, n, L, 3.0) + 0.16);
  if (kind > 2.5) light = light * 0.3 + vec3(0.25, 0.35, 0.6) * (rmLamp(q, n, vec3(cx, floorY + 1.0, -depth * 0.6), 2.2) + 0.12);
  vec3 c = alb * mix(vec3(0.03, 0.035, 0.045) * (0.4 + 0.6 * exp(q.z * 0.7)), light, level) * ao;
  vec2 side = q.x < cx ? gL : gR;
  bool pane = atWing ? (n.x > 0.5 ? rmBit(sh.w, 64.0) : n.x < -0.5 ? rmBit(sh.w, 16.0) : n.z < -0.5 && rmBit(sh.w, 8.0))
    : abs(n.x) > 0.5 ? -q.z > side.x - 0.01 && -q.z < side.y : n.z < -0.5 && q.x > gF.x && q.x < gF.y;
  return pane ? vec3(0.012, 0.016, 0.03) : c;
}
`;
/** The window shader with the light room in place of the full one. */
export const ROOM_FS_LITE = ROOM_FS.slice(0, ROOM_FS.indexOf('//#furnish')) + ROOM_LITE + ROOM_FS.slice(ROOM_FS.indexOf('//#after-room'));

// Rain on the window, read from a toy's wet tile.
// The tile holds the Simulated pane's view of a ramp: rg is the bent place, b the light.
const ROOM_WET = /* glsl */`
uniform sampler2D tWet;
uniform vec4 uWet, uWetWind;
// A bend of the ray (xy) and a light gain (z).
vec3 rmWetAt(vec3 p, vec4 grid) {
  if (uWet.x <= 0.0) return vec3(0.0, 0.0, 1.0);
  // Drops show only where a pixel covers under two centimetres of glass.
  float near = uWet.x * smoothstep(0.03, 0.015, length(fwidth(p.xy)));
  // The face's run (a) and its outward normal (n), in the world's x and z.
  vec2 a = normalize(vRoomA), n = vec2(-a.y, a.x), wd = uWetWind.xy;
  // A face turned from the wind stays drier: the building shelters it.
  near *= mix(1.0, 0.12 + 0.88 * smoothstep(-0.25, 0.6, dot(n, -wd)), uWetWind.z);
  if (near <= 0.0) return vec3(0.0, 0.0, 1.0);
  // The wind along the face slants the runs.
  float ang = atan(dot(a, wd) * uWetWind.z * uWetWind.w);
  mat2 rot = mat2(cos(ang), sin(ang), -sin(ang), cos(ang));
  vec2 cellM = grid.xz, cell = floor(p.xy / cellM);
  // Each window reads its own part of the tile, so no two match.
  vec2 size = min(cellM / uWet.y, vec2(1.0));
  vec2 t = fract(p.xy / cellM) * size + vec2(rmHash(cell + 3.1), rmHash(cell + 8.7)) * (1.0 - size);
  vec2 tt = fract(0.5 + rot * (t - 0.5));
  vec4 s = texture(tWet, tt);
  float k = max(s.b, 1e-3) / 0.35;
  vec2 off = transpose(rot) * ((s.rg / k - 0.05) / 0.3 - tt);
  return vec3(off * uWet.y * uWet.z * near, mix(1.0, clamp(k, 0.0, 4.0), near));
}`;

/** The room shader's loop bounds: the most each loop can run. They are uniforms, so no compiler unrolls the loops. */
const ROOM_LOOPS = { uRmLQ: { value: MAX_ITEMS }, uRmLSet: { value: SET_MAX }, uRmLNB: { value: MAX_BOXES }, uRmLS: { value: MAX_BALLS } };

/**
 * Puts rooms behind a face's glass.
 * The mesh's own frame is the face's: x across from its left edge, y up from its first floor, z out.
 * @param {import('three').MeshStandardMaterial} mat The glass material.
 * @param {Record<string, { value: any }>} uniforms `tRooms`, `uRoomT`, `uRoomSize`, `uRoomSlot`, `uRoomGrid`, `uSheen`.
 * @param {boolean} [lite] The light rooms: they compile fast and show while the full ones compile.
 */
export function roomPatch(mat, uniforms, lite = false) {
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, ROOM_LOOPS, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `${ROOM_VS}\nvoid main() {`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRoomP = position;
        vRoomV = position - (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
        vRoomA = modelMatrix[0].xz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${lite ? ROOM_FS_LITE : ROOM_FS}\nuniform vec4 uRoomSlot, uRoomGrid;\nuniform vec3 uSheen;\n${ROOM_WET}\nvoid main() {`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 rmD = normalize(vRoomV);
        // Rain on the pane bends the ray into the room.
        vec3 rmWt = rmWetAt(vRoomP, uRoomGrid);
        rmD = normalize(rmD + vec3(rmWt.xy, 0.0));
        rmPx = max(length(fwidth(vRoomP)) * 0.5, 0.0015);
        vec4 rmW = rmWindow(vRoomP, rmD, uRoomSlot, uRoomGrid);
        diffuseColor.rgb *= 1.0 - 0.8 * rmW.a;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.1, rmW.a);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // Through both windows stands the real city, so the glass leaves a hole.
        ${lite ? '' : 'if (rmOpen > 0.5) discard;'}
        vec4 rmG = rmGlass(vRoomP, rmD, uRoomGrid, uSheen);
        // Fresnel splits the light: the room through, the night mirrored.
        totalEmissiveRadiance += rmW.rgb * uGlassT * rmWt.z * (1.0 - rmG.a) + rmG.rgb * uGlassR * rmW.a;
        // The frames keep a faint sheen of the sky.
        totalEmissiveRadiance += uSheen * pow(1.0 - abs(rmD.z), 4.0) * 0.3 * (1.0 - rmW.a) * (1.0 - roughness);`);
  };
  mat.customProgramCacheKey = () => lite ? 'rooms-lite-4' : 'rooms-near-81';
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
      .replace('void main() {', `${ROOM_COMMON}\nuniform vec4 uRoomSlot;\nuniform sampler2D tLamp;\nuniform vec2 uPorch;\nvarying vec2 vSlabRoom;\nvarying float vSlabUp;\nvoid main() {`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (vSlabRoom.x > -0.5) {
          // Under the slab: the room below. On it: the room above. The edge: a little of both.
          float fl = floor(vSlabRoom.y + 0.5) - (vSlabUp < -0.5 ? 1.0 : 0.0);
          float k = vSlabUp < -0.5 ? 0.32 : vSlabUp > 0.5 ? 0.22 : 0.06;
          // The light eases from one room to the next along the slab.
          // It mixes over several rooms, and round the corner too.
          float x = vSlabRoom.x - 0.5, c0 = floor(x), sum = 0.0;
          if (fl >= 0.0 && fl < uRoomSlot.w) {
            vec3 add = vec3(0.0);
            for (int j = -2; j < 4; j++) {
              float c = clamp(c0 + float(j), 0.0, uRoomSlot.z - 1.0), far = c0 + float(j) - x, w = exp(-far * far * 0.55);
              sum += w;
              vec4 room = rmFetch(uRoomSlot, c, fl);
              float seed = rmHash(vec2(uRoomSlot.x + c, uRoomSlot.y + fl)) * 97.0;
              float lit = room.x > 0.5 ? room.w : 0.0;
              add += rmTint(room.x, seed) * lit * (1.0 - 0.5 * room.y) * w;
            }
            add /= sum;
            // Bounced light loses some of its colour.
            add = mix(add, vec3(dot(add, vec3(0.3, 0.55, 0.15))) * vec3(1.1, 0.98, 0.84), 0.35);
            // The balcony's own lamps: strong on the slab above them, soft on the floor.
            vec3 lamp = texture2D(tLamp, vec2(clamp(vSlabRoom.x, 0.5, uRoomSlot.z - 0.5) / uRoomSlot.z, (fl + 0.5) / uRoomSlot.w)).rgb;
            totalEmissiveRadiance += diffuseColor.rgb * (add * k * 0.8 + lamp * uPorch.y * uMains * (abs(vSlabUp) > 0.5 ? 0.5 : 0.1));
          }
        }`);
  };
  mat.customProgramCacheKey = () => 'rooms-slab-8';
}

/**
 * Lights balcony props from the room behind them and the lamps beside them.
 * Attributes: `aRoom` is column, floor and the share the glass reaches; `aLamp` is baked lamp light.
 * @param {any} mat A standard material with vertex colours.
 * @param {Record<string, { value: any }>} uniforms From `roomUniforms`, for the whole slot.
 */
export function decorPatch(mat, uniforms) {
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `${ROOM_COMMON}
uniform vec4 uRoomSlot;
uniform vec2 uPorch;
attribute vec3 aRoom, aLamp;
varying vec3 vPorch;
void main() {`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vPorch = aLamp * uPorch.y * uMains;
  if (aRoom.x > -0.5) {
    rmUse = 1.0; rmShop = 0.0;
    // Two rooms share a prop that stands between their windows.
    float x = aRoom.x - 0.5, c0 = floor(x);
    vec3 add = vec3(0.0);
    for (int j = 0; j < 2; j++) {
      float c = clamp(c0 + float(j), 0.0, uRoomSlot.z - 1.0);
      vec4 room = rmFetch(uRoomSlot, c, aRoom.y);
      add += rmTint(room.x, rmHash(vec2(uRoomSlot.x + c, uRoomSlot.y + aRoom.y)) * 97.0) * (room.x > 0.5 ? room.w : 0.0) * (1.0 - 0.7 * room.y) * (j == 0 ? 1.0 - fract(x) : fract(x));
    }
    vPorch += add * aRoom.z * uPorch.x;
  }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'varying vec3 vPorch;\nvoid main() {')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vPorch;');
  };
  mat.customProgramCacheKey = () => 'rooms-decor-2';
}

/**
 * The uniforms for one face of glass.
 * @param {any} book From `makeRoomBook`.
 * @param {{ value: number }} clock The rooms' time in seconds.
 * @param {import('three').Vector4} slot First texel x, y; columns; floors.
 * @param {import('three').Vector4} grid Column pitch, glass width, floor height, sill.
 * @param {{ value: import('three').Color }} sheen The sky colour the glass mirrors.
 * @param {number} [turn] The face's compass turn, 0 to 3: quarter turns of its normal from +z.
 * @param {Vector3} [shell] The face's first texel in the shell texture, and the tower's first book column.
 */
export function roomUniforms(book, clock, slot, grid, sheen, turn = 0, shell = new Vector3()) {
  return { tRooms: { value: book.texture }, tPlan: { value: book.plan }, tShell: { value: book.shell }, tLayout: { value: book.layouts }, uRoomShell: { value: shell }, tTv: book.tvU, tFolk: book.folkU, tEnv: book.envU, uEnvK: book.envK, uRoomTurn: { value: turn }, uRoomT: clock, uRoomSize: { value: book.size }, uRoomSlot: { value: slot }, uRoomGrid: { value: grid }, uSheen: sheen, ...glassU, ...setsU, ...artU };
}

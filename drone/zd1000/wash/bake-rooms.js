// @ts-check
// Sonder office rooms, baked once into one image for the WebGPU facade.
// WebGPU cannot run the room shader, so a WebGL renderer draws it here.
// Each tile is one room seen through one pane, from a point outside it.
// The tile holds the room's own light only: no mirror, no sheen.
import { WebGLRenderer } from 'https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js';
import { ShaderMaterial, Mesh, PlaneGeometry, Scene, OrthographicCamera, Vector3, Vector4 } from 'three';
import { makeRoomBook, roomUniforms, roomPatch, ROOM_FS, ROOM_VS, KIND } from '../../../shared/megacity/near/rooms.js';
import { makeFolk } from '../../../shared/megacity/near/folk.js';
import { ROOM } from './layout.js';

// The room: three Wash bays wide, room for rows of desks.
const ROOM_W = ROOM.w, ROOM_D = ROOM.d;
// The bake glazes the whole front, wall to wall and floor to ceiling.
// Any ray through a Wash pane then meets a surface the tile holds.
const GLASS_W = ROOM.glassW, GLASS_H = ROOM.glassH, SILL = ROOM.sill;
// The eye stands on the pane's axis, this far out from the glass.
const EYE = ROOM.eye;
// The room shader puts the head of the glass 0.32 m under the next floor.
const FLOOR_H = SILL + GLASS_H + 0.32;
// The plan packs the room's use in steps of 32: 7 is an office.
const OFFICE = 7 * 32;
// The book holds one column and one floor per tile.
const MOST = 64;

// One full-screen quad. Its uv runs over the pane, bottom left to top right.
const VS = /* glsl */`
${ROOM_VS}
uniform vec3 uGlass0, uEye;
uniform vec2 uGlassWH;
void main() {
  vRoomP = uGlass0 + vec3(uv * uGlassWH, 0.0);
  vRoomV = vRoomP - uEye;
  vRoomA = vec2(1.0, 0.0);
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

// The room light only, in sRGB.
// Values above 1 clip.
const FS = /* glsl */`
${ROOM_FS}
uniform vec4 uRoomSlot, uRoomGrid;
vec3 bkSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
void main() {
  rmPx = max(length(fwidth(vRoomP)) * 0.5, 0.0015);
  vec4 w = rmWindow(vRoomP, normalize(vRoomV), uRoomSlot, uRoomGrid);
  gl_FragColor = vec4(bkSrgb(w.rgb * uGlassT), 1.0);
}`;

/** Lets the main thread breathe between two tiles. */
const breathe = () => new Promise(done => setTimeout(done, 0));

/**
 * Renders Sonder office rooms once, with WebGL, into one atlas canvas.
 * Tile i holds floor i of one office face.
 * Row 0 is the top of the canvas.
 * Each tile maps the room's whole front: 9 m wide, 3.5 m tall.
 * @param {{ count?: number, size?: number, night?: boolean }} o size: a tile's width in pixels
 * @returns {Promise<{ canvas: HTMLCanvasElement, cols: number, rows: number, count: number }>}
 */
export async function bakeOffices(o = {}) {
  const count = Math.max(1, Math.min(MOST, Math.round(o.count ?? 8))), size = Math.round(o.size ?? 768);
  const tall = Math.round(size * GLASS_H / GLASS_W);
  // Columns are a power of two: 8 tiles make 4 by 2.
  const cols = Math.min(count, 2 ** Math.ceil(Math.log2(Math.sqrt(count)))), rows = Math.ceil(count / cols);
  const canvas = document.createElement('canvas');
  canvas.width = cols * size;
  canvas.height = rows * tall;
  const out = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));

  // The renderer draws one tile at a time on its own canvas.
  const renderer = new WebGLRenderer({ canvas: document.createElement('canvas'), antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(size, tall, false);
  let fail = '';
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    fail = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)].filter(Boolean).join('\n') || 'shader error';
  };
  const geometry = new PlaneGeometry(2, 2);
  /** @type {ShaderMaterial | null} */
  let material = null;
  /** @type {ReturnType<typeof makeFolk> | null} */
  let folk = null;
  try {
    // The book: one face, one column, one floor per tile.
    const book = makeRoomBook(MOST);
    const slot = book.alloc(1, count);
    // Every floor is one open office, wall to wall.
    // Its left wall stands at the face's left edge.
    const plan = new Float32Array(count * 4);
    for (let f = 0; f < count; f++) plan.set([0.1, ROOM_W - 0.1, ROOM_D + OFFICE, 0], f * 4);
    const shell = book.setPlan(slot, plan);
    // Level 1 keeps the lights on.
    // At level 0 the shader picks a night light for each office.
    for (let f = 0; f < count; f++) book.set(slot, f, 0, { kind: KIND.cool, level: o.night ? 0 : 1 });
    book.flush();
    // The figures need a WebGL target, so they come from this renderer.
    folk = makeFolk(renderer);
    book.folkU.value = folk.texture;

    // Grid: column pitch, glass width, floor height, sill.
    const grid = new Vector4(ROOM_W, GLASS_W, FLOOR_H, SILL);
    const clock = { value: 0 };
    const U = roomUniforms(book, clock, new Vector4(slot.x0, slot.y0, 1, count), grid, { value: new Vector3() }, 0, new Vector3(shell.x, shell.y, slot.x0));
    // roomPatch holds the loop bounds. A dry run on an empty shader gives them.
    const probe = { uniforms: {}, vertexShader: '', fragmentShader: '' };
    const dry = /** @type {any} */ ({});
    roomPatch(dry, {});
    dry.onBeforeCompile(probe);
    const glass0 = new Vector3(), eye = new Vector3();
    material = new ShaderMaterial({
      vertexShader: VS, fragmentShader: FS, depthTest: false, depthWrite: false, toneMapped: false,
      // The room's own light level stays at 1, whatever the toy's clock sets.
      uniforms: { ...probe.uniforms, ...U, uRoomK: { value: 1 }, uGlass0: { value: glass0 }, uEye: { value: eye }, uGlassWH: { value: [GLASS_W, GLASS_H] } },
    });
    const quad = new Mesh(geometry, material);
    quad.frustumCulled = false;
    const scene = new Scene().add(quad), camera = new OrthographicCamera();
    await renderer.compileAsync(scene, camera);

    for (let i = 0; i < count; i++) {
      // The pane of floor i, and the eye on its axis.
      glass0.set((ROOM_W - GLASS_W) / 2, i * FLOOR_H + SILL, 0);
      eye.set(ROOM_W / 2, i * FLOOR_H + SILL + GLASS_H / 2, EYE);
      // Each room breathes at its own moment.
      clock.value = i * 3.7;
      renderer.render(scene, camera);
      if (fail) throw new Error(`bake-rooms: the room shader failed\n${fail}`);
      out.drawImage(renderer.domElement, (i % cols) * size, Math.floor(i / cols) * tall);
      await breathe();
    }
  } finally {
    folk?.dispose();
    material?.dispose();
    geometry.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return { canvas, cols, rows, count };
}

// @ts-check
// Megacity near kit: rooms behind glass on WebGPURenderer, as TSL nodes.
// The functions come from rooms-tsl-fns.js, which rooms-tsl.gen.mjs writes from the GLSL.
// The data textures and the uniform records are those of rooms.js.
// Contract: sonder/gpu/README.md.
import { GLOBALS, UNIFORMS, roomFns } from './rooms-tsl-fns.js';
import { parts, maker } from './tsl-parts.js';
import { roomUniforms } from './rooms.js';
import { MAX_BOXES, MAX_BALLS, MAX_ITEMS } from './layout.js';
import { MAX_LEAVES } from './props.js';
import { MAX_PARTS } from './turned.js';
import { SET_MAX } from './sets.js';

// The most that each loop runs. Uniforms keep the compiler from unrolling.
const LOOPS = { uRmLQ: MAX_ITEMS, uRmLSet: SET_MAX, uRmLNB: MAX_BOXES, uRmLS: MAX_BALLS, uRmLP: MAX_LEAVES, uRmLT: MAX_PARTS };
// What each mesh of glass has for itself.
const FACE = { uRoomSlot: 'vec4', uRoomGrid: 'vec4', uRoomShell: 'vec3', uRoomTurn: 'float', uMains: 'float', uPaint: 'color', uRough: 'float', uMetal: 'float' };

/**
 * Reads the room uniforms that `roomPatch` gave a WebGL glass material.
 * @param {any} material
 * @returns {Record<string, { value: any }>}
 */
export function roomsOf(material) {
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' };
  material.onBeforeCompile(shader);
  return shader.uniforms;
}

/**
 * Rooms behind glass.
 * @param {any} THREE three/webgpu
 * @param {any} TSL three/tsl
 * @param {Record<string, any>} U The scene's uniform nodes: uRoomT and uSheen.
 * @param {{ book: any, look?: object, swap?: Record<string, any> }} o book: from `makeRoomBook`; look: standard material parameters; the paint comes from each tower's own glass.
 * swap: other bodies for shader functions, by name; a lab page uses it.
 */
export function makeRooms(THREE, TSL, U, { book, look = {}, swap = {} }) {
  const T = TSL, { global, ret, call, pick } = parts(THREE, T);
  const records = roomUniforms(book, U.uRoomT, new THREE.Vector4(), new THREE.Vector4(), U.uSheen);
  const blank = { color: () => new THREE.Color(), float: () => 0, int: () => 0, vec2: () => new THREE.Vector2(), vec3: () => new THREE.Vector3(), vec4: () => new THREE.Vector4() };
  // A map that has not loaded yet reads as this one.
  const none = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  none.needsUpdate = true;
  /** @type {Record<string, any>} */
  const R = {}, live = [], maps = [];
  // The slabs and the balcony things use uPorch; no function of the glass does.
  for (const [n, type] of Object.entries({ ...UNIFORMS, uPorch: 'vec2' })) {
    if (n in FACE) continue;
    if (n in LOOPS) R[n] = T.uniform(LOOPS[n], 'int');
    else if (U[n]?.isNode) R[n] = U[n];
    else if (type === 'sampler2D') maps.push([R[n] = T.texture(records[n].value ?? none), records[n]]);
    else if (type === 'samplerCube') maps.push([R[n] = T.cubeTexture(records[n].value), records[n]]);
    else live.push([R[n] = T.uniform(blank[type]()), records[n]]);
  }
  // One material serves every pane, so one shader compiles.
  for (const [n, type] of Object.entries(FACE)) {
    R[n] = T.uniform(blank[type]()).onObjectUpdate(({ object }, self) => {
      const v = object.userData.rooms?.[n]?.value;
      if (v === undefined) return;
      if (typeof v === 'number') self.value = v; else self.value.copy(v);
    });
  }
  R.load = (map, at) => map.sample(at).setSampler(false);
  R.tex = (map, uv) => map.sample(uv);
  R.lod = (map, uv, level) => map.sample(uv).level(level);
  /** @type {Record<string, any>} */
  const G = {};
  for (const [n, type, count] of GLOBALS) G[n] = global(type, n, count);
  const F = maker(T, call, swap);
  // What the first slot works out for the later ones.
  const out = { window: global('vec4', 'rmW'), glow: global('vec3', 'rmGlowOut') };

  function material(lite) {
    const m = new THREE.MeshStandardNodeMaterial(look);
    m.name = lite ? 'rooms-lite' : 'rooms';
    const at = T.varying(T.positionGeometry, 'vRmP');
    const ray = T.varying(T.positionGeometry.sub(T.modelWorldMatrixInverse.mul(T.vec4(T.cameraPosition, 1)).xyz), 'vRmV');
    m.colorNode = T.Fn(() => {
      // three keeps a function's code for each backend, so each build makes its own.
      const { rmWetAt, rmWindow, rmGlass } = roomFns(T, R, G, F, ret, pick, lite);
      G.vRoomP.assign(at);
      G.vRoomV.assign(ray);
      G.vRoomA.assign(T.modelWorldMatrix.element(T.int(0)).xz);
      G.rmPx.assign(T.max(T.length(T.fwidth(at)).mul(0.5), 0.0015));
      // Rain on the pane bends the ray into the room.
      const wet = rmWetAt(at, R.uRoomGrid).toVar();
      const d = T.normalize(T.normalize(ray).add(T.vec3(wet.xy, 0))).toVar();
      out.window.assign(rmWindow(at, d, R.uRoomSlot, R.uRoomGrid));
      // Through both windows stands the real city, so the glass leaves a hole.
      if (!lite) G.rmOpen.greaterThan(0.5).discard();
      const g = rmGlass(at, d, R.uRoomGrid, U.uSheen).toVar(), w = out.window;
      // Fresnel splits the light: the room through, the night mirrored.
      out.glow.assign(w.rgb.mul(R.uGlassT).mul(wet.z).mul(T.float(1).sub(g.a)).add(g.rgb.mul(R.uGlassR).mul(w.a)));
      // The frames keep a faint sheen of the sky.
      out.glow.addAssign(T.vec3(U.uSheen).mul(T.pow(T.float(1).sub(T.abs(d.z)), 4)).mul(0.3).mul(T.float(1).sub(w.a)).mul(T.float(1).sub(R.uRough)));
      return T.vec4(T.vec3(R.uPaint).mul(T.float(1).sub(w.a.mul(0.8))), 1);
    })();
    m.roughnessNode = T.mix(R.uRough, 0.1, out.window.a);
    m.metalnessNode = R.uMetal;
    m.emissiveNode = out.glow;
    return m;
  }
  const full = material(false), lite = material(true);

  // The light of one room: its tint, its lamps, and what its blind lets out.
  const lit = ({ rmFetch, rmHash, rmTint }, c, fl, shade) => {
    const s = R.uRoomSlot, room = rmFetch(s, c, fl).toVar();
    const tint = rmTint(room.x, rmHash(T.vec2(s.x.add(c), s.y.add(fl))).mul(97));
    return tint.mul(T.step(0.5, room.x)).mul(room.w).mul(T.float(1).sub(room.y.mul(shade)));
  };
  // The TSL twin of slabPatch in rooms.js.
  function slabLight(porch) {
    const place = T.varying(T.attribute('aRoom', 'vec2'), 'vSlabRoom'), up = T.varying(T.normalGeometry.y, 'vSlabUp');
    const lamps = T.texture(porch);
    return T.Fn(() => {
      const fns = roomFns(T, R, G, F, ret, pick, true), s = R.uRoomSlot, sum = T.vec3(0).toVar();
      const under = up.lessThan(-0.5), over = up.greaterThan(0.5);
      const fl = T.floor(place.y.add(0.5)).sub(T.select(under, 1, 0)).toVar();
      T.If(place.x.greaterThan(-0.5).and(fl.greaterThanEqual(0)).and(fl.lessThan(s.w)), () => {
        G.rmUse.assign(1); G.rmShop.assign(0);
        const x = place.x.sub(0.5).toVar(), c0 = T.floor(x).toVar(), add = T.vec3(0).toVar(), all = T.float(0).toVar();
        // The light eases over several rooms, and round the corner too.
        T.Loop({ start: T.int(-2), end: T.int(4), type: 'int', condition: '<' }, ({ i }) => {
          const at = c0.add(T.float(i)).toVar(), far = at.sub(x), w = T.exp(far.mul(far).mul(-0.55)).toVar();
          all.addAssign(w);
          add.addAssign(lit(fns, T.clamp(at, 0, s.z.sub(1)).toVar(), fl, 0.5).mul(w));
        });
        add.divAssign(all);
        // Bounced light loses some of its colour.
        add.assign(T.mix(add, T.vec3(1.1, 0.98, 0.84).mul(T.dot(add, T.vec3(0.3, 0.55, 0.15))), 0.35));
        // The balcony's own lamps: strong above them, soft on the floor.
        const lamp = lamps.sample(T.vec2(T.clamp(place.x, 0.5, s.z.sub(0.5)).div(s.z), fl.add(0.5).div(s.w))).level(0).rgb;
        sum.assign(add.mul(T.select(under, 0.32, T.select(over, 0.22, 0.06))).mul(0.8).add(lamp.mul(R.uPorch.y).mul(R.uMains).mul(T.select(under.or(over), 0.5, 0.1))));
      });
      return T.diffuseColor.rgb.mul(sum);
    })();
  }
  // The TSL twin of decorPatch in rooms.js; each vertex works out its light.
  function decorLight() {
    const place = T.attribute('aRoom', 'vec3'), porch = T.varying(T.Fn(() => {
      const fns = roomFns(T, R, G, F, ret, pick, true), sum = T.attribute('aLamp', 'vec3').mul(R.uPorch.y).mul(R.uMains).toVar();
      T.If(place.x.greaterThan(-0.5), () => {
        G.rmUse.assign(1); G.rmShop.assign(0);
        // Two rooms share a prop that stands between their windows.
        const x = place.x.sub(0.5).toVar(), c0 = T.floor(x).toVar(), k = T.fract(x).toVar(), last = R.uRoomSlot.z.sub(1);
        const a = lit(fns, T.clamp(c0, 0, last).toVar(), place.y, 0.7).mul(T.float(1).sub(k)), b = lit(fns, T.clamp(c0.add(1), 0, last).toVar(), place.y, 0.7).mul(k);
        sum.addAssign(a.add(b).mul(place.z).mul(R.uPorch.x));
      });
      return sum;
    })(), 'vPorch');
    return T.diffuseColor.rgb.mul(porch);
  }
  /** @type {any[]} */
  const outside = [];
  /** @type {any} */
  let things = null;
  // The slabs and the balcony things take the light of the rooms.
  function glow(tower) {
    for (const o of tower.group.children) {
      if (o.userData.rooms || (o.name !== 'slabs' && o.name !== 'decor')) continue;
      const old = o.material, own = o.userData.rooms = roomsOf(old);
      if (o.name === 'decor' && things) { o.material = things; continue; }
      const m = new THREE.MeshStandardNodeMaterial({ color: old.color, roughness: old.roughness, metalness: old.metalness, vertexColors: old.vertexColors });
      m.name = `rooms-${o.name}`;
      // Each tower has its own lamp map, so its slabs have their own material.
      m.emissiveNode = o.name === 'decor' ? decorLight() : slabLight(own.tLamp.value);
      if (o.name === 'decor') things = m;
      outside.push(m);
      o.material = m;
    }
  }

  /** Copies the records into the nodes. */
  function update() {
    for (const [node, rec] of live) {
      const v = rec.value;
      if (typeof v === 'number') node.value = v; else if (Array.isArray(v)) node.value.fromArray(v); else if (v?.isColor) node.value.setRGB(v.r, v.g, v.b); else if (v) node.value.copy(v);
    }
    for (const [node, rec] of maps) if (rec.value && node.value !== rec.value) node.value = rec.value;
  }
  update();

  // The book keeps only the range of its changed rows; this keeps each row.
  const { texture, data, size } = book, rows = new Uint8Array(size), mark = book.mark;
  book.mark = offset => { rows[Math.floor(offset / (size * 4))] = 1; mark(offset); };
  let sent = false;
  /**
   * Sends the book's changed rows to the GPU. The first send takes the whole book.
   * @param {any} renderer
   */
  function upload(renderer) {
    if (!book.dirty) return;
    const { backend } = renderer, held = backend.get(texture), target = sent && (backend.isWebGPUBackend ? held.texture : held.textureGPU);
    if (!target) { book.flush(); rows.fill(0); sent = true; return; }
    const gl = backend.gl;
    if (gl) {
      backend.state.bindTexture(gl.TEXTURE_2D, target);
      for (const [k, v] of [['UNPACK_FLIP_Y_WEBGL', false], ['UNPACK_PREMULTIPLY_ALPHA_WEBGL', false], ['UNPACK_ALIGNMENT', 4], ['UNPACK_ROW_LENGTH', 0]]) backend.state.pixelStorei(gl[k], v);
    }
    // One write for each run; a scatter of many runs goes up as one block.
    let runs = 0;
    for (let r = 0; r < size; r++) if (rows[r] && !rows[r - 1]) runs++;
    if (runs > 32) rows.fill(1, rows.indexOf(1), rows.lastIndexOf(1) + 1);
    for (let r = rows.indexOf(1); r >= 0 && r < size; r = rows.indexOf(1, r)) {
      let e = r;
      while (e < size && rows[e]) e++;
      if (gl) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, r, size, e - r, gl.RGBA, gl.UNSIGNED_BYTE, data.subarray(r * size * 4, e * size * 4));
      else backend.device.queue.writeTexture({ texture: target, origin: { x: 0, y: r } }, data, { offset: r * size * 4, bytesPerRow: size * 4 }, { width: size, height: e - r });
      r = e;
    }
    // Far towers read the mips.
    backend.generateMipmaps(texture);
    rows.fill(0);
    book.dirty = false;
  }
  return {
    material: full, lite, uniforms: R, update, upload,
    /**
     * Puts the rooms, and their light on the slabs and balconies, in a tower that `dressTower` dressed for WebGL.
     * @param {{ faces: any[], group: any }} tower
     * @param {boolean} [light] True takes the light rooms.
     */
    dress(tower, light = false) {
      glow(tower);
      for (const f of tower.faces) { f.mesh.userData.rooms ??= { uMains: { value: 1 }, ...roomsOf(f.full), uPaint: { value: f.full.color }, uRough: { value: f.full.roughness }, uMetal: { value: f.full.metalness } }; f.mesh.material = light ? lite : full; }
    },
    dispose() { book.mark = mark; full.dispose(); lite.dispose(); outside.forEach(m => m.dispose()); none.dispose(); },
  };
}

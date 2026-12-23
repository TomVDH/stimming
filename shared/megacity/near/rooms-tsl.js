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
import { useAt } from './uses.js';

// The most that each loop runs. Uniforms keep the compiler from unrolling.
const LOOPS = { uRmLQ: MAX_ITEMS, uRmLSet: SET_MAX, uRmLNB: MAX_BOXES, uRmLS: MAX_BALLS, uRmLW: 2, uRmLP: MAX_LEAVES, uRmLT: MAX_PARTS };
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

/** The use that `roomPatch` gave a WebGL glass material; '' holds them all. @param {any} material */
function useOf(material) {
  const m = /^rooms-near-\d+([a-z]*)$/.exec(material.customProgramCacheKey());
  if (!m) throw new Error('This glass has no rooms');
  return m[1];
}

/**
 * Cuts a bent face along its windows and sorts the pieces by the use of each room.
 * The cuts lie in the old flat pieces, so the curve stays the same.
 * @param {any} THREE @param {any} f The face. @param {ArrayLike<number>} plans @param {number} cols Both from the tower.
 * @returns {{ geometry: any, uses: string[] }} One use for each geometry group.
 */
export function cutBent(THREE, f, plans, cols) {
  const { position, normal } = f.mesh.geometry.attributes, n = f.cols.length, foot = [];
  for (let i = 0; i < position.count; i++) if (position.getY(i) < 1e-4) foot.push([position.getX(i), position.getZ(i), normal.getX(i), normal.getZ(i)]);
  foot.sort((a, b) => a[0] - b[0]);
  for (let c = 1; c < n; c++) {
    const u = c * f.pitch, k = foot.findIndex(v => v[0] > u);
    if (k < 1 || u - foot[k - 1][0] < 1e-4) continue;
    const a = foot[k - 1], b = foot[k], t = (u - a[0]) / (b[0] - a[0]);
    foot.splice(k, 0, a.map((v, i) => v + (b[i] - v) * t));
  }
  const pos = [], nor = [], /** @type {Map<string, number[]>} */ cells = new Map();
  for (let y = 0; y <= f.floors; y++) for (const [u, z, nx, nz] of foot) { pos.push(u, y * f.floorH, z); nor.push(nx, 0, nz); }
  for (let y = 0; y < f.floors; y++) for (let i = 0; i + 1 < foot.length; i++) {
    const c = Math.min(n - 1, Math.max(0, Math.floor((foot[i][0] + foot[i + 1][0]) / 2 / f.pitch))), use = useAt(plans[(y * cols + f.col0 + c) * 4 + 2]);
    const a = y * foot.length + i, d = a + foot.length;
    if (!cells.has(use)) cells.set(use, []);
    cells.get(use)?.push(a, a + 1, d, d, a + 1, d + 1);
  }
  const geometry = new THREE.BufferGeometry(), index = [...cells.values()];
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geometry.setIndex(index.flat());
  index.reduce((from, list, i) => { geometry.addGroup(from, list.length, i); return from + list.length; }, 0);
  return { geometry, uses: [...cells.keys()] };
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
    if (!(n in LOOPS) && !U[n]?.isNode && !records[n]) throw new Error(`No value for ${n}`);
    if (n in LOOPS) R[n] = T.uniform(LOOPS[n], 'int');
    else if (U[n]?.isNode) R[n] = U[n];
    else if (type === 'sampler2D') maps.push([R[n] = T.texture(records[n].value ?? none), records[n]]);
    else if (type === 'samplerCube') maps.push([R[n] = T.cubeTexture(records[n].value), records[n]]);
    else live.push([R[n] = T.uniform(blank[type]()), records[n]]);
  }
  // One material serves every pane of one use.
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

  function material(lite, use = '') {
    const m = new THREE.MeshStandardNodeMaterial(look);
    m.name = lite ? 'rooms-lite' : `rooms${use && '-'}${use}`;
    const at = T.varying(T.positionGeometry, 'vRmP');
    const ray = T.varying(T.positionGeometry.sub(T.modelWorldMatrixInverse.mul(T.vec4(T.cameraPosition, 1)).xyz), 'vRmV');
    m.colorNode = T.Fn(() => {
      // three keeps a function's code for each backend, so each build makes its own.
      const { rmWetAt, rmWindow, rmGlass } = roomFns(T, R, G, F, ret, pick, lite, use);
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
  const lite = material(true);
  /** @type {Map<string, any>} */
  const fulls = new Map();
  /** The full rooms of one use. @param {string} use */
  const full = use => { if (!fulls.has(use)) fulls.set(use, material(false, use)); return fulls.get(use); };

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
  const outside = [], cuts = [];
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
      for (const [k, v] of /** @type {[string, number | boolean][]} */ ([['UNPACK_FLIP_Y_WEBGL', false], ['UNPACK_PREMULTIPLY_ALPHA_WEBGL', false], ['UNPACK_ALIGNMENT', 4], ['UNPACK_ROW_LENGTH', 0]])) backend.state.pixelStorei(gl[k], v);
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
    full, lite, uniforms: R, update, upload,
    /**
     * Puts the rooms, and their light on the slabs and balconies, in a tower that `dressTower` dressed for WebGL.
     * @param {{ faces: any[], group: any, plans?: ArrayLike<number>, cols?: any }} tower
     * @param {boolean} [light] True takes the light rooms.
     */
    dress(tower, light = false) {
      glow(tower);
      for (const f of tower.faces) {
        // A face with several uses holds one material for each geometry group.
        const list = [f.full].flat(), [own] = list;
        f.mesh.userData.rooms ??= { uMains: { value: 1 }, ...roomsOf(own), uPaint: { value: own.color }, uRough: { value: own.roughness }, uMetal: { value: own.metalness } };
        let uses = f.mesh.userData.uses ??= list.map(useOf);
        // dressTower leaves the whole shader on a bent face with several uses.
        if (f.bend && !uses[0] && tower.plans) {
          const cut = cutBent(THREE, f, tower.plans, tower.cols);
          f.mesh.geometry = cut.geometry;
          cuts.push(cut.geometry);
          uses = f.mesh.userData.uses = cut.uses;
        }
        const mats = light ? [lite] : uses.map(full);
        f.mesh.material = mats.length > 1 ? mats : mats[0];
      }
    },
    /**
     * Starts the compile of every use at once; three alone compiles one after the other.
     * @param {any[]} towers Towers that `dress` had.
     * @param {(mesh: any) => Promise<any>} start Calls compileAsync with the mesh; three lists the mesh before its first wait.
     */
    compile(towers, start) {
      const seen = new Set(), waits = [];
      for (const { faces } of towers) for (const { mesh } of faces) for (const use of mesh.userData.uses) {
        if (seen.has(use)) continue;
        seen.add(use);
        const was = mesh.material, culled = mesh.frustumCulled;
        mesh.material = full(use);
        // A use that the eye cannot see yet compiles too.
        mesh.frustumCulled = false;
        waits.push(start(mesh));
        mesh.material = was;
        mesh.frustumCulled = culled;
      }
      return Promise.all(waits);
    },
    dispose() { book.mark = mark; fulls.forEach(m => m.dispose()); lite.dispose(); outside.forEach(m => m.dispose()); cuts.forEach(g => g.dispose()); none.dispose(); },
  };
}

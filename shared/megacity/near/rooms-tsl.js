// @ts-check
// Megacity near kit: rooms behind glass on WebGPURenderer, as TSL nodes.
// The functions come from rooms-tsl-fns.js, which rooms-tsl.gen.mjs writes from the GLSL.
// The data textures and the uniform records are those of rooms.js.
// Contract: sonder/gpu/README.md.
import { GLOBALS, UNIFORMS, roomFns } from './rooms-tsl-fns.js';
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
 * Makes the node classes the functions need: a global variable, an early return, a call with no value and a choice.
 * @param {any} THREE
 * @param {any} T
 */
function parts(THREE, T) {
  // A property() inside a function with a layout is a local there.
  // This node declares one variable for the whole shader, on both backends.
  class GlobalNode extends THREE.Node {
    static get type() { return 'StimGlobalNode'; }
    constructor(type, name, count = null) { super(type); this.name = name; this.count = count; this.global = true; this.isPropertyNode = true; }
    getArrayCount() { return this.count; }
    getElementType() { return this.nodeType; }
    generate(b) {
      const data = b.getDataFromNode(this, b.shaderStage, b.globalCache);
      if (!data.declared) { data.declared = true; b.getCodeFromNode(this, 'global').code = `${b.getVar(this.nodeType, this.name, this.count, '<private>')};`; }
      return this.name;
    }
  }
  // Return() carries no value; this one does, inside a loop too.
  class ReturnNode extends THREE.Node {
    static get type() { return 'StimReturnNode'; }
    constructor(value, as) { super('void'); this.value = value; this.as = as; }
    generate(b) { const v = this.value ? ` ${this.value.build(b, this.as)}` : ''; b.addLineFlowCode(`return${v}`, this); return ''; }
  }
  // three builds a call of a void function, but does not write its line.
  class CallNode extends THREE.Node {
    static get type() { return 'StimCallNode'; }
    constructor(call) { super('void'); this.call = call; }
    generate(b) {
      // The stack of a void call gives no text; its inner node does.
      const inner = this.call.isVarNode ? this.call.node : this.call;
      inner.build(b, 'void');
      b.addLineFlowCode(inner.getOutputNode(b).outputNode.build(b), this);
      return '';
    }
  }
  // three writes select() as an if block; hundreds of them stall a WebGL compile.
  class PickNode extends THREE.Node {
    static get type() { return 'StimPickNode'; }
    constructor(test, yes, no, type) { super(type); this.test = test; this.yes = yes; this.no = no; }
    generate(b) { const t = this.nodeType; return `( ${b.getTernary(this.test.build(b, 'bool'), this.yes.build(b, t), this.no.build(b, t))} )`; }
  }
  // WGSL's select() runs both sides, so a heavy side keeps its branch there.
  const choose = (test, yes, no, type, heavy) => {
    const pick = T.nodeObject(new PickNode(test, yes, no, type));
    return heavy ? T.Fn(({ renderer }) => renderer.backend.isWebGPUBackend ? T.select(test, yes, no) : pick)() : pick;
  };
  return {
    pick: choose,
    call: value => { T.nodeObject(new CallNode(value)).toStack(); },
    global: (type, name, count) => T.nodeObject(new GlobalNode(type, name, count)),
    ret: (value = null, as = 'void') => { T.nodeObject(new ReturnNode(value, as)).toStack(); },
  };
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
  for (const [n, type] of Object.entries(UNIFORMS)) {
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
  const F = (name, type, inputs, f) => {
    const fn = T.Fn(swap[name] ?? f, type).setLayout({ name, type, inputs: inputs.map(([t, n]) => ({ type: t, name: n })) });
    return type === 'void' ? (...a) => call(fn(...a)) : fn;
  };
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

  /** Copies the records into the nodes. */
  function update() {
    for (const [node, rec] of live) {
      const v = rec.value;
      if (typeof v === 'number') node.value = v; else if (Array.isArray(v)) node.value.fromArray(v); else if (v?.isColor) node.value.setRGB(v.r, v.g, v.b); else if (v) node.value.copy(v);
    }
    for (const [node, rec] of maps) if (rec.value && node.value !== rec.value) node.value = rec.value;
  }
  update();
  return {
    material: full, lite, uniforms: R, update,
    /**
     * Puts the rooms in a tower that `dressTower` dressed for WebGL.
     * @param {{ faces: any[] }} tower
     * @param {boolean} [light] True takes the light rooms.
     */
    dress(tower, light = false) {
      for (const f of tower.faces) { f.mesh.userData.rooms ??= { uMains: { value: 1 }, ...roomsOf(f.full), uPaint: { value: f.full.color }, uRough: { value: f.full.roughness }, uMetal: { value: f.full.metalness } }; f.mesh.material = light ? lite : full; }
    },
    dispose() { full.dispose(); lite.dispose(); none.dispose(); },
  };
}

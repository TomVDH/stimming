// @ts-nocheck: the pinned TSL types are 0.170; the runtime is 0.187.0.
// Reflection probe on WebGPURenderer: chosen materials mirror the real scene round one place.
// It draws the scene in six directions, and three.js filters that picture by roughness.
// The toy passes the three/tsl and three/webgpu namespaces. It runs on WebGPU and on the WebGL2 backend.
//
//   const probe = makeReflectionProbe(TSL, GPU, renderer, { room: { turn, lo, hi } });
//   probe.see(...walls, ...lights);        // what it draws; leave out the thing that mirrors
//   scene.add(probe.sky(material));        // what lies behind them
//   probe.dress(materials, base);          // base: the filtered picture they had before
//   await probe.ready(scene);              // builds the shaders before the first capture
//   probe.ask(place);                      // after the light or the place changes
//   while (busy) busy = probe.step(scene); // once a frame, after the frame itself
//
// The materials must be node materials. Strength 0 gives the base alone.
// The base lights the matte parts at every strength.
// Draw one frame before the first capture: cascaded shadows take their camera from it.
import { compileTogether } from './warmdraw.js';
import { REFLECTPROBE_FX } from './reflectprobe-fx.js';

export type Room = {
  /** The turn of the box, as a quaternion. A box on a slope leans with it. */
  turn?: unknown;
  /** The low and the high corner in the box's own axes, in metres from the probe. */
  lo: readonly number[]; hi: readonly number[];
};

/**
 * @param o.size The width of one face in pixels. three.js takes 256 or more.
 * @param o.layer The layer that marks what the probe draws.
 * @param o.room The box for near walls. The toy keeps it close to the real walls.
 */
export function makeReflectionProbe(T, G, renderer, { size = 256, layer = 9, near = 0.15, room = { lo: [-10, -1, -10], hi: [10, 10, 10] } as Room } = {}) {
  const { Fn, abs, context, dot, float, max, min, mix, pmremTexture, positionWorld, select, smoothstep, uniform, vec3 } = T;
  const knobs = { ...REFLECTPROBE_FX.defaults };
  const shot = new G.CubeRenderTarget(size, { type: G.HalfFloatType, generateMipmaps: false });
  const filter = new G.PMREMGenerator(renderer), cube = new G.CubeCamera(near, knobs.reach, shot);
  cube.layers.set(layer);
  // The picture that the materials read. It changes only when all six faces are new.
  let out = filter.fromCubemap(shot.texture);
  const vec = () => uniform(new G.Vector3()), u = { amount: uniform(0), box: uniform(1), at: vec(), lo: vec(), hi: vec(), x: vec(), y: vec(), z: vec() };
  const wall = ({ turn = null, lo, hi }) => {
    u.lo.value.set(...lo);
    u.hi.value.set(...hi);
    ['x', 'y', 'z'].forEach((k, i) => { u[k].value.set(+(i === 0), +(i === 1), +(i === 2)); if (turn) u[k].value.applyQuaternion(turn); });
  };
  wall(room);
  let ball = null, face = 7, filled = false, next = null, walls = null;

  // The frame's context, so that each face uses the shaders the frame has.
  let give = () => null, joined = null, plain = null, inside = 0;
  const enter = () => {
    // A compile enters again from inside.
    if (inside++) return;
    plain = renderer.contextNode;
    const node = give();
    if (!node) return;
    // three.js keeps shader code per context node, so one node serves every face.
    if (joined?.plain !== plain || joined.node !== node) joined = { plain, node, both: context({ ...plain.getFlowContextData(), ...node.getFlowContextData() }) };
    renderer.contextNode = joined.both;
  };
  const leave = () => { if (!--inside) renderer.contextNode = plain; };
  /**
   * Compiles one face in that context.
   * K: compileAsync() lets the page draw between two parts, and those frames need their own context.
   */
  const compile = async (scene, camera) => {
    const { _beginPreCompile: begin, _finishPreCompile: finish } = renderer;
    const ours = state => state?.renderTarget === shot;
    // Only three.js 0.187 has these steps.
    if (begin && finish) {
      renderer._beginPreCompile = state => { begin.call(renderer, state); if (ours(state)) enter(); };
      renderer._finishPreCompile = () => { if (ours(renderer._precompilationState)) leave(); finish.call(renderer); };
    }
    enter();
    let done;
    try { done = renderer.compileAsync(scene, camera); } finally { leave(); }
    try { await done; } finally { if (begin && finish) { delete renderer._beginPreCompile; delete renderer._finishPreCompile; } }
  };

  const own = v => vec3(dot(v, u.x), dot(v, u.y), dot(v, u.z));
  /** The way from the probe to the point where a ray leaves the box. */
  const bend = d => {
    const v = own(d).toVar(), p = own(positionWorld.sub(u.at)).toVar();
    const exit = k => select(abs(v[k]).greaterThan(1e-5), select(v[k].greaterThan(0), u.hi[k], u.lo[k]).sub(p[k]).div(v[k]), float(1e6));
    const to = positionWorld.sub(u.at).add(d.mul(max(min(exit('x'), exit('y'), exit('z')), 0.01)));
    return mix(d, to.normalize(), u.box);
  };

  /** Puts the six cameras at the place that was asked for. */
  const aim = () => {
    if (next) cube.position.copy(next.at);
    for (const c of cube.children) { c.far = knobs.reach; c.updateProjectionMatrix(); }
    if (cube.coordinateSystem !== renderer.coordinateSystem) { cube.coordinateSystem = renderer.coordinateSystem; cube.updateCoordinateSystem(); }
    cube.updateMatrixWorld(true);
    ball?.position.copy(cube.position);
    ball?.scale.setScalar(knobs.reach * 0.98);
  };

  return {
    knobs,
    /** The filtered picture. */
    get texture() { return out.texture; },
    /** True while a capture runs or waits. */
    get busy() { return face < 7 || !!next; },
    /** Marks what the probe draws. A light needs the mark too. */
    see(...things) { for (const o of things) o.layers.enable(layer); },
    /** Takes the mark off again. */
    skip(...things) { for (const o of things) o.layers.disable(layer); },
    /** A ball round the probe that only the probe sees. The material reads its way from cameraPosition. */
    sky(material) {
      ball = new G.Mesh(new G.SphereGeometry(1, 32, 16), material);
      ball.layers.set(layer);
      ball.renderOrder = -1;
      ball.frustumCulled = false;
      return ball;
    },
    set(v) {
      for (const k of Object.keys(knobs)) if (typeof v[k] === 'number') knobs[k] = v[k];
      u.box.value = knobs.box;
      if (filled) u.amount.value = knobs.amount;
    },
    /** Gives node materials the captured picture. base(level) is the light they had, as a node in scene light. */
    dress(materials, base) {
      // One node serves all, so their shaders stay alike.
      const node = Fn(builder => {
        // The matte light's level is the plain number 1. Firefox rejects smoothstep() of plain numbers and drops the material.
        // A variable keeps the shader valid there.
        const d = vec3(builder.context.getUV(null, builder)).toVar(), soft = builder.context.getTextureLevel(null), wide = float(soft);
        // The share there is 0, so the code of the picture stays out too.
        if (soft.isConstNode && soft.value >= 0.85) return base(d, wide.toVar());
        const level = wide.toVar();
        // Matte parts and the soft light keep the base: their level is near 1.
        const share = u.amount.mul(smoothstep(0.55, 0.85, level).oneMinus());
        return mix(base(d, level), pmremTexture(out.texture, bend(d), level), share);
      })();
      for (const m of materials) { m.envNode = node; m.needsUpdate = true; }
    },
    /**
     * Lets the faces use the shaders of a frame with contact shade. Without it, each material they show compiles twice.
     * @param from Gives the Screen light's `unshaded`, read at each draw. Call it before ready().
     */
    share(from) { give = from; },
    /** Builds the shaders for the capture without a stop in the picture. */
    async ready(scene) {
      aim();
      // Each face sees other things, so each one builds its own.
      for (const c of cube.children) {
        const target = renderer.getRenderTarget(), mrt = renderer.getMRT();
        renderer.setMRT(null);
        renderer.setRenderTarget(shot, 0);
        const built = compileTogether(renderer, () => compile(scene, c));
        renderer.setRenderTarget(target);
        renderer.setMRT(mrt);
        await built;
      }
    },
    /** Asks for a new capture from a place. One that runs now ends first. A box given here goes with that capture. */
    ask(at, box = null) { next = { at: at.clone(), box: box ?? next?.box ?? null }; },
    /** Draws the next faces. Returns true while more must come. */
    step(scene) {
      if (face > 6) {
        if (!next) return false;
        aim();
        walls = next.box;
        next = null;
        face = 0;
      }
      const [target, side, mip, mrt, auto] = [renderer.getRenderTarget(), renderer.getActiveCubeFace(), renderer.getActiveMipmapLevel(), renderer.getMRT(), renderer.autoClear];
      renderer.setMRT(null);
      renderer.autoClear = true;
      // The filter takes a frame of its own, so no frame carries both.
      if (face < 6) for (let n = 0; n < knobs.faces && face < 6; n++, face++) {
        renderer.setRenderTarget(shot, face);
        enter();
        try { renderer.render(scene, cube.children[face]); } finally { leave(); }
      } else {
        face = 7;
        out = filter.fromCubemap(shot.texture, out);
        u.at.value.copy(cube.position);
        if (walls) wall(walls);
        filled = true;
        u.amount.value = knobs.amount;
      }
      renderer.setRenderTarget(target, side, mip);
      renderer.setMRT(mrt);
      renderer.autoClear = auto;
      return face < 7 || !!next;
    },
    dispose() { shot.dispose(); out.dispose(); filter.dispose(); ball?.geometry.dispose(); },
  };
}

// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1 or later.
// Traced reflections for the shared vehicles on WebGPURenderer, in a small picture of their own: the TSL half of mirror.ts.
// Cars draw into that picture first: one ray for each of its pixels. Their own materials then only read it.
// A ray that hits nothing keeps the plain room. The front is VEHICLES_FX: mirror, trace and rays.
//
//   const mirror = makeMirrorDress(TSL, GPU);
//   mirror.dress(material);         // each lit node material of a car, once
//   mirror.uMirror.value = values.mirror;
//   const R = makeRayPass(TSL, GPU, renderer, { trace, light, soft, near, values });
//     trace: makeTrace() of trace-tsl.ts
//     light(p, n, tone): the light that a surface of this tone at p sends back
//     soft(p, d): the light from all that lies in direction d, blurred
//     near(far): 1 where a point this far from the eye gets rays, down to 0 where it gets none. Without it, all points do.
//   R.add(mesh);                    // each mesh that mirrors sharply
//   mirror.read(R);                 // before the first frame
//   R.draw(scene, camera, true);    // before the scene, when all the vehicles of the frame stand
// cars-tsl.ts does all this for the cars, except the draw.
import { makeLowPass } from './pass-tsl.js';

/** Sets how strongly lit node materials mirror, and lets some of them read a picture of traced reflections. */
export function makeMirrorDress(T, G) {
  const { Fn, clamp, float, floor, ivec2, mix, screenUV, smoothstep, step, textureLoad, uniform, vec2, vec4 } = T, uMirror = uniform(1), dressed = new Set();
  let rays = null, look = null;
  /** The four texels round this pixel, wide texels apart. One beside the vehicles has no say, so no edge takes dark from there. */
  const reader = ({ texture, uSize }) => {
    const picture = T.texture(texture);
    return Fn(([wide]) => {
      const at = screenUV.mul(uSize).sub(0.5).toVar(), b = floor(at).toVar(), k = at.sub(b).toVar(), sum = vec4(0).toVar(), all = float(0).toVar();
      for (let i = 0; i < 4; i++) {
        const o = vec2(i & 1, i >> 1), w = mix(k.oneMinus(), k, o);
        const t = textureLoad(picture, ivec2(clamp(floor(b.add(0.5).add(o.sub(0.5).mul(wide)).add(0.5)), vec2(0), uSize.sub(1)))).toVar(), v = w.x.mul(w.y).add(0.01).mul(step(0.5, t.a)).toVar();
        sum.addAssign(vec4(t.rgb.mul(t.a.sub(1)), t.a.sub(1)).mul(v));
        all.addAssign(v);
      }
      return sum.div(all.max(1e-4));
    });
  };
  class Mirror extends G.LightingNode {
    static get type() { return 'VehicleMirrorNode'; }
    constructor(sharp) { super(); this.sharp = sharp; }
    setup(builder) {
      const { radiance, iblIrradiance, lightingModel: { clearcoatRadiance } } = builder.context;
      radiance.mulAssign(uMirror);
      iblIrradiance.mulAssign(uMirror.mul(0.6));
      if (clearcoatRadiance) clearcoatRadiance.mulAssign(uMirror);
      if (!this.sharp) return;
      // The picture's light takes the place of the room's. A rough part looks wider round its place.
      const k = rays.uTrace.mul(smoothstep(0.35, 0.45, T.roughness).oneMinus()).toVar();
      const put = (to, wide) => { const pic = look(wide).mul(k).toVar(); to.assign(to.mul(pic.a.oneMinus()).add(pic.rgb.mul(2).mul(uMirror))); };
      put(radiance, T.roughness.mul(6).add(1));
      if (clearcoatRadiance) put(clearcoatRadiance, float(1));
    }
  }
  return {
    /** How strongly the materials mirror. */
    uMirror,
    /** Takes a lit node material. The light map's place comes after the room's light, and a vehicle has no light map. */
    dress(m) {
      if (dressed.has(m)) return;
      dressed.add(m);
      const key = m.customProgramCacheKey.bind(m), sharp = () => !!rays?.has(m);
      m.setupLightMap = () => new Mirror(sharp());
      m.customProgramCacheKey = () => `${key()}|mirror${sharp() ? '|rays' : ''}`;
    },
    /** Lets the materials that a ray pass holds read its picture. */
    read(pass) {
      rays = pass;
      look = reader(pass);
      for (const m of dressed) m.needsUpdate = true;
    },
  };
}

/** Keeps the picture of the traced reflections. values holds the knobs of VEHICLES_FX. */
export function makeRayPass(T, G, renderer, { trace, light, soft, near = () => T.float(1), values, reach = 40, layer = 7 }) {
  const { Fn, If, cameraPosition, float, length, min, mix, normalWorld, normalize, positionWorld, reflect, smoothstep, uniform, vec3, vec4 } = T;
  const pass = makeLowPass(G, renderer, { layer, share: () => values.rays });
  const uSize = uniform(new G.Vector2(4, 4)), uTrace = uniform(0);

  // One ray for each pixel. All the materials share the node, so its shader builds once for each way to move the points.
  const ray = Fn(() => {
    const n = normalize(normalWorld).toVar(), eye = positionWorld.sub(cameraPosition).toVar(), d = reflect(normalize(eye), n).toVar(), p = positionWorld.add(n.mul(0.02)).toVar();
    const k = near(length(eye)).toVar(), blur = soft(p, d).toVar(), rgb = vec3(blur).toVar(), share = float(1).toVar();
    If(k.greaterThan(0), () => {
      const hit = trace.nearest(p, d, reach), a = hit.found.mul(smoothstep(reach * 0.6, reach, hit.t).oneMinus()).toVar();
      If(a.greaterThan(0.001), () => { rgb.assign(mix(blur, light(hit.at, hit.normal, hit.tone), k)); });
      share.assign(mix(1, a, k));
    });
    // a is 0 where no vehicle stands, and 1 more than the share of the light where one does.
    return vec4(min(rgb, vec3(20)), share.add(1));
  })();
  /** The material that draws the rays. It moves the points as the mesh's own material does. */
  function make(from) {
    const m = new G.MeshBasicNodeMaterial({ side: from.side, fog: false });
    m.flatShading = from.flatShading;
    m.positionNode = from.positionNode;
    m.blending = G.NoBlending;
    m.fragmentNode = ray;
    return m;
  }
  return {
    texture: pass.texture, uSize, uTrace, has: m => pass.has(m),
    /** Adds a mesh that mirrors sharply. */
    add: mesh => pass.add(mesh, make),
    /** Draws the picture for this frame. on is false for a view so far off that no point gets rays. */
    draw(scene, camera, on = true) {
      trace.sync();
      pass.draw(scene, camera, on && values.trace > 0);
      uSize.value.set(pass.target.width, pass.target.height);
      uTrace.value = pass.drawn ? values.trace : 0;
    },
    dispose: pass.dispose,
  };
}

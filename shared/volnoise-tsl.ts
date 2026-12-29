// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Shared TSL: volume noise, volnoise.ts's volAt word for word, for WebGPURenderer.
// K: volnoise.ts VOL_NOISE. R billows, G fine Worley, B Worley, as there.
// The cube bakes once into a 2D atlas of z slices: it draws on WebGPU and WebGL2 alike.
// Each slice has a one-texel border of wrapped noise, so the filter tiles without seams.
//   const vol = makeVolNoise(TSL, THREE, renderer);   // 64 cubed, about 1.1 MB
//   const n = vol.read(p);                            // inside Fn(); p tiles every 1
//   vol.bake();                                       // once, before the first frame that reads it
// A WebGPU-only caller takes makeVolCube(): a real 3D texture, one tap for each read.

/** The noise at p as a TSL node, in a unit cube that tiles. */
export function volAtNode(T) {
  const { Fn, Loop, vec3, vec4, float, int, dot, fract, sin, floor, mod, min, sqrt, clamp, mix } = T;
  const vh3 = p => fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))).mul(43758.5453123));
  // Inverted Worley noise; it tiles at f cells.
  const worley = Fn(([uv, f]) => {
    const id = floor(uv.mul(f)).toVar(), p = fract(uv.mul(f)).toVar();
    const md = float(9).toVar();
    Loop({ start: int(-1), end: int(2), type: 'int', condition: '<', name: 'x' }, ({ x }) => {
      Loop({ start: int(-1), end: int(2), type: 'int', condition: '<', name: 'y' }, ({ y }) => {
        Loop({ start: int(-1), end: int(2), type: 'int', condition: '<', name: 'z' }, ({ z }) => {
          const o = vec3(float(x), float(y), float(z));
          const d = o.add(vh3(mod(id.add(o), f)).mul(0.8)).add(0.1).sub(p);
          md.assign(min(md, dot(d, d)));
        });
      });
    });
    return clamp(float(1).sub(sqrt(md)), 0, 1);
  }).setLayout({ name: 'vworley', type: 'float', inputs: [{ name: 'uv', type: 'vec3' }, { name: 'f', type: 'float' }] });
  const grad = (i, w, o, f) => dot(vh3(mod(i.add(o), f)).mul(2).sub(1), w.sub(o));
  // Gradient noise; it tiles at f cells.
  const perlin = Fn(([uv, f]) => {
    const p = uv.mul(f), i = floor(p).toVar(), w = fract(p).toVar();
    const u = w.mul(w).mul(w).mul(w.mul(w.mul(6).sub(15)).add(10)).toVar();
    const g = (x, y, z) => grad(i, w, vec3(x, y, z), f);
    return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), u.x), mix(g(0, 1, 0), g(1, 1, 0), u.x), u.y),
      mix(mix(g(0, 0, 1), g(1, 0, 1), u.x), mix(g(0, 1, 1), g(1, 1, 1), u.x), u.y), u.z);
  }).setLayout({ name: 'vperlin', type: 'float', inputs: [{ name: 'uv', type: 'vec3' }, { name: 'f', type: 'float' }] });
  return Fn(([p]) => {
    const pf = clamp(perlin(p, 4).add(perlin(p, 8).mul(0.5)).add(perlin(p, 16).mul(0.25)).mul(0.8).add(0.5), 0, 1);
    const wf = worley(p, 4).mul(0.625).add(worley(p, 8).mul(0.25)).add(worley(p, 16).mul(0.125)).toVar();
    const fine = worley(p, 6).mul(0.625).add(worley(p, 12).mul(0.25)).add(worley(p, 24).mul(0.125));
    return vec4(wf.add(pf.mul(float(1).sub(wf))), fine, wf, 1);
  }).setLayout({ name: 'volAt', type: 'vec4', inputs: [{ name: 'p', type: 'vec3' }] });
}

/** The atlas layout for a cube of edge n: slices of n + 2 texels, cols across. */
export function volAtlas(n: number) {
  const tile = n + 2, cols = Math.ceil(Math.sqrt(n));
  return { tile, cols, rows: Math.ceil(n / cols), w: tile * cols, h: tile * Math.ceil(n / cols) };
}

/** The baked volume noise for a WebGPURenderer. T is three/tsl; G is three/webgpu. */
export function makeVolNoise(T, G, renderer, n = 64) {
  const { Fn, vec2, vec3, float, floor, fract, mod, mix, screenCoordinate, texture } = T;
  const L = volAtlas(n);
  const rt = new G.RenderTarget(L.w, L.h, { type: G.HalfFloatType, depthBuffer: false, magFilter: G.LinearFilter, minFilter: G.LinearFilter, generateMipmaps: false });
  const volAt = volAtNode(T);
  const m = new G.NodeMaterial();
  // Texel j of a slice holds the noise at (j - 0.5) / n: the border wraps.
  m.fragmentNode = Fn(() => {
    const px = floor(screenCoordinate.xy);
    const t = floor(px.div(L.tile)), j = px.sub(t.mul(L.tile));
    const z = t.y.mul(L.cols).add(t.x);
    return volAt(vec3(j.sub(0.5).div(n), z.add(0.5).div(n)));
  })();
  const quad = new G.QuadMesh(m);
  const tex = texture(rt.texture);
  let baked = false;
  // One slice's sample: xy in [0, 1), z its index.
  const slice = (xy, z) => {
    const t = vec2(mod(z, L.cols), floor(z.div(L.cols)));
    return tex.sample(t.mul(L.tile).add(xy.mul(n)).add(1).div(vec2(L.w, L.h))).level(0);
  };
  return {
    texture: rt.texture,
    /** Draws the atlas once; later calls do nothing. */
    bake() {
      if (baked) return;
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(rt);
      quad.render(renderer);
      renderer.setRenderTarget(prev);
      baked = true;
    },
    /** The four channels at p, filtered in all three axes; p tiles every 1. */
    read(p) {
      const q = fract(p).toVar();
      const zf = q.z.mul(n).sub(0.5).toVar();
      const z0 = floor(zf), w = fract(zf);
      return mix(slice(q.xy, mod(z0.add(n), n)), slice(q.xy, mod(z0.add(1), n)), w);
    },
    dispose() { rt.dispose(); m.dispose(); },
  };
}

/** The same noise in a 3D texture that repeats. WebGPU only: a compute pass writes it. */
export function makeVolCube(T, G, renderer, n = 64) {
  const { Fn, vec3, uvec3, instanceIndex, texture3D, textureStore } = T;
  const cube = new G.Storage3DTexture(n, n, n);
  cube.name = 'volume noise';
  cube.format = G.RGBAFormat;
  cube.type = G.HalfFloatType;
  cube.minFilter = cube.magFilter = G.LinearFilter;
  cube.wrapS = cube.wrapT = cube.wrapR = G.RepeatWrapping;
  const volAt = volAtNode(T), node = texture3D(cube);
  const pass = Fn(() => {
    const i = instanceIndex, c = uvec3(i.mod(n), i.div(n).mod(n), i.div(n * n));
    textureStore(cube, c, volAt(vec3(c).add(0.5).div(n))).toWriteOnly();
  })().compute(n ** 3);
  return {
    texture: cube, pass,
    /** Fills the cube. Call it once. */
    bake() { renderer.compute(pass); },
    /** The four channels at p; p tiles every 1. */
    read: p => node.sample(p).level(0),
    dispose() { cube.dispose(); },
  };
}

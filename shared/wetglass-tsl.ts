// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Shared TSL: the Wet pane, Simulated model, on WebGPURenderer (stimming-kck6).
// The twin draws only. wetglass-sim.js keeps the drops, the queues and the fog.
// The sim draws into a recording context that looks like WebGL2.
// Its own render() then gives the draw order, the blends and the amounts.
// So a change in the sim's drawing order reaches this twin without an edit.
// The two shaders below follow DROP_VS, DROP_FS and COMP_FS line for line.
//
// Use:
//   const pane = makeWetGlassTSL(TSL, THREE, renderer, createWetGlassSim({ haze }));
//   post.insert(pane.node);                  // once; linear light in and out
//   pane.size(w, h, cssW, cssH, pr);         // the frame, and the sim's layout
//   pane.advance(dt, drive); pane.draw(dt);  // each frame, before post.render()

/** A context that records what the sim draws. */
function recorder() {
  const rec = { list: [], inst: null, comp: null, drop: null, haze: null, fog: null, fogSize: null, units: {} };
  let prog = null, fb = null, unit = 0, base = 0, eq = 'FUNC_ADD', src = 'ONE', dst = 'ZERO', mask = [1, 1, 1, 1];
  const calls = {
    createShader: () => ({}), createProgram: () => ({ u: {} }), createTexture: () => ({}), createBuffer: () => ({}), createVertexArray: () => ({}), createFramebuffer: () => ({}),
    getUniformLocation: (p, name) => ({ p, name }),
    useProgram: p => { prog = p; },
    uniform1i: (l, v) => { if (l) l.p.u[l.name] = v; },
    uniform1f: (l, v) => { if (l) l.p.u[l.name] = v; },
    uniform2f: (l, a, b) => { if (l) l.p.u[l.name] = [a, b]; },
    uniform3fv: (l, v) => { if (l) l.p.u[l.name] = [...v]; rec.haze = [...v]; },
    activeTexture: u => { unit = Number(String(u).slice(7)); },
    bindTexture: (_t, tex) => { rec.units[unit] = tex; },
    texImage2D: (...a) => {
      const tex = rec.units[unit];
      // The drop bitmap comes with its bytes; the fog comes empty.
      if (a[2] === 'RGBA8') rec.drop = { data: a[8], w: a[3], h: a[4] };
      else if (a[2] === 'R8' && tex) rec.fogSize = [a[3], a[4]];
    },
    texSubImage2D: (...a) => { rec.fog = a[8]; },
    bindFramebuffer: (_t, f) => { fb = f; },
    framebufferTexture2D: (_t, _a, _tt, tex) => { if (fb) fb.tex = tex; },
    vertexAttribPointer: (loc, _n, _t, _norm, _s, off) => { if (loc === 1) base = off / 24; },
    bufferSubData: (_t, _o, data, from, n) => { rec.inst = data.slice(from, from + n); },
    blendEquation: m => { eq = m; },
    blendFunc: (s, d) => { src = s; dst = d; },
    colorMask: (...m) => { mask = m.map(Number); },
    clear: () => { rec.list.push({ clear: true, fb, mask }); },
    drawArraysInstanced: (_m, _f, _c, n) => { if (prog?.u && 'uMode' in prog.u) rec.list.push({ fb, mode: prog.u.uMode, amt: prog.u.uAmt ?? 0, base, n, eq, src, dst, mask }); },
    drawArrays: () => { rec.comp = { ...prog.u }; },
    getExtension: () => null,
  };
  // Constants answer with their names; every other call does nothing.
  const gl = new Proxy(calls, { get: (o, k) => o[k] ?? (/^[A-Z0-9_]+$/.test(String(k)) ? String(k) : () => {}) });
  return { gl, rec };
}

/**
 * @param T The three/tsl namespace.
 * @param THREE The three/webgpu namespace.
 * @param renderer The WebGPURenderer.
 * @param sim A fresh createWetGlassSim(); the twin owns its init and alloc.
 */
export function makeWetGlassTSL(T, THREE, renderer, sim) {
  const { vec2, vec3, vec4, float, uniform, attribute, varying, positionGeometry, texture, screenUV, screenCoordinate, fract, floor, dot, mix, smoothstep, clamp, max, min, exp, pow, sqrt, cos, sin, abs, sign, length, step, select, rtt } = T;
  const { gl, rec } = recorder();
  sim.init(gl);
  sim.finish();
  const fall = (a, b, x) => float(1).sub(smoothstep(a, b, x));

  /* ---------- textures ---------- */
  const dropTex = new THREE.DataTexture(rec.drop.data, rec.drop.w, rec.drop.h, THREE.RGBAFormat);
  dropTex.minFilter = THREE.LinearMipmapLinearFilter;
  dropTex.magFilter = THREE.LinearFilter;
  dropTex.generateMipmaps = true;
  dropTex.needsUpdate = true;
  const makeRT = (filter) => new THREE.RenderTarget(1, 1, { depthBuffer: false, minFilter: filter, magFilter: filter });
  const mist = makeRT(THREE.NearestFilter), wet = makeRT(THREE.NearestFilter), films = makeRT(THREE.LinearFilter);
  let fogTex = null, fogSize = '';
  const fogNode = texture(new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat));
  function fogSync() {
    const [w, h] = rec.fogSize, key = `${w}x${h}`;
    if (key !== fogSize) {
      fogSize = key;
      fogTex?.dispose();
      fogTex = new THREE.DataTexture(new Uint8Array(w * h), w, h, THREE.RedFormat);
      fogTex.magFilter = fogTex.minFilter = THREE.LinearFilter;
      fogTex.unpackAlignment = 1;
      fogNode.value = fogTex;
    }
    if (rec.fog) { fogTex.image.data.set(rec.fog); fogTex.needsUpdate = true; rec.fog = null; }
  }

  /* ---------- the stamps: DROP_VS and DROP_FS ---------- */
  const uRes = uniform(new THREE.Vector2(1, 1));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const corners = new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3);
  function geometry(cap) {
    const g = new THREE.InstancedBufferGeometry();
    g.setIndex([0, 1, 2, 2, 1, 3]);
    g.setAttribute('position', corners);
    const data = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * 6), 6);
    data.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aA', new THREE.InterleavedBufferAttribute(data, 4, 0));
    g.setAttribute('aB', new THREE.InterleavedBufferAttribute(data, 2, 4));
    g.userData = { data, cap };
    return g;
  }
  const EQ = { FUNC_ADD: THREE.AddEquation, MAX: THREE.MaxEquation, FUNC_REVERSE_SUBTRACT: THREE.ReverseSubtractEquation };
  const FACTOR = { ONE: THREE.OneFactor, ZERO: THREE.ZeroFactor, ONE_MINUS_SRC_ALPHA: THREE.OneMinusSrcAlphaFactor };
  function blendMat(o, eq, src, dst) {
    // GL ignores the factors under MAX. WebGPU rejects all but ONE.
    if (eq === 'MAX') src = dst = THREE.OneFactor;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, blending: THREE.CustomBlending });
    m.blendEquation = EQ[eq];
    m.blendSrc = src;
    m.blendDst = dst;
    m.blendEquationAlpha = EQ[eq];
    m.blendSrcAlpha = src;
    // A colour factor has no alpha form; alpha is then not read.
    m.blendDstAlpha = dst === THREE.OneMinusSrcColorFactor ? THREE.OneFactor : dst;
    m.fragmentNode = o;
    return m;
  }
  const aA = attribute('aA', 'vec4'), aB = attribute('aB', 'vec2'), corner = positionGeometry.xy;
  const off = vec2(corner.x.mul(aA.z), select(corner.y.lessThan(0), aB.x.negate(), aB.y)).add(sign(corner).mul(0.75));
  const vOff = varying(off, 'vOff'), vR = varying(vec3(aA.z, aB.x, aB.y), 'vR'), vTurn = varying(vec2(cos(aA.w), sin(aA.w)), 'vTurn');
  const turnV = vec2(cos(aA.w), sin(aA.w));
  const at = aA.xy.add(vec2(turnV.x.mul(off.x).sub(turnV.y.mul(off.y)), turnV.y.mul(off.x).add(turnV.x.mul(off.y))));
  const clip = vec4(at.x.div(uRes.x).mul(2).sub(1), float(1).sub(at.y.div(uRes.y).mul(2)), 0, 1);
  const uAmt = uniform(0).setGroup(T.objectGroup).onObjectUpdate(({ object }, self) => { self.value = object.userData.amt; });

  const q0 = vec2(vOff.x.div(vR.x), vOff.y.div(select(vOff.y.lessThan(0), vR.y, vR.z)));
  // Mode 0 stamps the drop bitmap's middle, already premultiplied.
  const tear = clamp(vR.y.div(vR.z).sub(1).mul(0.9), 0, 1);
  const u = clamp(q0.y.negate().div(0.87), 0, 0.999), cusp = smoothstep(0.55, 1, tear);
  const side = pow(float(1).sub(u), mix(1, 2.2, cusp).sub(0.5)).div(sqrt(u.add(1)));
  const qx = q0.x.div(select(q0.y.lessThan(0), max(0.04, mix(1, side, tear.mul(smoothstep(0, 0.3, u)))), float(1)));
  const t = texture(dropTex, vec2(qx, q0.y).mul(0.26).add(0.5));
  const f = t.gr.sub(t.a.mul(0.5));
  const g = vec2(vTurn.x.mul(f.x).sub(vTurn.y.mul(f.y)), vTurn.y.mul(f.x).add(vTurn.x.mul(f.y)));
  const stamp = vec4(g.y.add(t.a.mul(0.5)), g.x.add(t.a.mul(0.5)), t.b, t.a);
  // Mode 3 is a soft capsule; vR.y is its half length.
  const half = vR.y.sub(vR.x);
  const capC = vec2(vOff.x, vOff.y.sub(clamp(vOff.y, half.negate(), half))).div(vR.x);
  const soft = uAmt.mul(fall(0.05, 1, length(capC)));
  const erase = fall(0.5, 1, dot(q0, q0));
  // A colour mask is a zero in the output: the blend then keeps that channel.
  const only = (a, m) => vec4(a.mul(m[0]), a.mul(m[1]), a.mul(m[2]), a.mul(m[3]));

  const meshes = new Map();
  // Each draw of a frame has its own mesh, so no buffer is written twice.
  function stampMesh(d, seen) {
    const all = d.mask.every(Boolean);
    // With a mask, a fade reads each channel's own factor.
    const byColour = !all && d.dst === 'ONE_MINUS_SRC_ALPHA' && d.src === 'ZERO';
    const kind = [d.fb.tex === films.key, d.mode, d.eq, d.src, d.dst, d.mask.join('')].join(), nth = seen.get(kind) ?? 0;
    seen.set(kind, nth + 1);
    const key = kind + nth;
    let mesh = meshes.get(key);
    if (!mesh) {
      let o = stamp;
      if (d.mode === 1) o = byColour ? only(erase, d.mask) : vec4(0, 0, 0, erase);
      if (d.mode === 2) o = vec4(0, 0, 0, uAmt);
      if (d.mode === 3) o = only(soft, d.mask);
      if (d.mode === 4) o = only(uAmt, d.mask);
      const mat = blendMat(o, d.eq, FACTOR[d.src], byColour ? THREE.OneMinusSrcColorFactor : FACTOR[d.dst]);
      mat.vertexNode = clip;
      mesh = new THREE.Mesh(geometry(64), mat);
      mesh.frustumCulled = false;
      meshes.set(key, mesh);
    }
    return mesh;
  }
  // Clears chosen channels of the film with a full quad.
  const wipers = new Map(), quadGeo = new THREE.PlaneGeometry(2, 2);
  function wiper(mask) {
    let mesh = wipers.get(mask.join(''));
    if (!mesh) {
      const mat = blendMat(vec4(...mask), 'FUNC_ADD', THREE.ZeroFactor, THREE.OneMinusSrcColorFactor);
      mat.vertexNode = vec4(positionGeometry.xy, 0, 1);
      mesh = new THREE.Mesh(quadGeo, mat);
      mesh.frustumCulled = false;
      wipers.set(mask.join(''), mesh);
    }
    return mesh;
  }

  /* ---------- the composite: COMP_FS ---------- */
  const uTime = uniform(0), uPr = uniform(1), uPull = uniform(1), uSize = uniform(new THREE.Vector2(1, 1)), uHaze = uniform(new THREE.Vector3(...rec.haze));
  const hash = p => {
    const a = fract(vec3(p.x, p.y, p.x).mul(0.1031));
    const b = a.add(dot(a, a.yzx.add(33.33)));
    return fract(b.x.add(b.y).mul(b.z));
  };
  const vnoise = p => {
    const i = floor(p), r = fract(p), s = r.mul(r).mul(vec2(3).sub(r.mul(2)));
    return mix(mix(hash(i), hash(i.add(vec2(1, 0))), s.x), mix(hash(i.add(vec2(0, 1))), hash(i.add(vec2(1, 1))), s.x), s.y);
  };
  const knee = c => mix(c, float(1).sub(exp(c.sub(0.8).mul(-5))).mul(0.2).add(0.8), step(0.8, c));
  // The frame has y down in three.js. The GLSL works with y up.
  const down = v => vec2(v.x, float(1).sub(v.y));
  const comp = (sharp, blurred) => {
    const uv = down(screenUV), fc = uv.mul(uSize), cp = fc.div(uPr);
    const rt = (tex, v) => texture(tex, down(v));
    const fogV = fogNode.sample(vec2(uv.x, float(1).sub(uv.y))).r;
    const patchy = vnoise(cp.mul(0.011)).mul(0.6).add(vnoise(cp.mul(0.045)).mul(0.4));
    let fd = clamp(fogV.mul(patchy.mul(0.26).add(0.84)), 0, 1);
    const film = v => { const c = rt(films.texture, v); return max(c.r, c.g); };
    const th = film(uv);
    fd = fd.mul(float(1).sub(smoothstep(0.03, 0.5, th).mul(0.85)));
    const e = vec2(uPr.mul(4)).div(uSize);
    const grad = vec2(film(uv.add(vec2(e.x, 0))).sub(film(uv.sub(vec2(e.x, 0)))), film(uv.add(vec2(0, e.y))).sub(film(uv.sub(vec2(0, e.y)))));
    const wp = cp.mul(vec2(0.075, 0.03)).add(vec2(0, uTime.mul(1.1)));
    const wave = vec2(vnoise(wp).sub(0.5), vnoise(wp.mul(1.3).add(17)).sub(0.5));
    const ruv = uv.add(wave.mul(26).mul(smoothstep(0.02, 0.7, th)).sub(grad.mul(12)).mul(uPr).div(uSize));
    let col = mix(sharp.sample(down(ruv)).level(0).rgb, blurred.sample(down(ruv)).rgb, smoothstep(0, 0.5, fd));
    col = mix(col, col.mul(0.62).add(uHaze.mul(hash(floor(cp.mul(0.8))).mul(0.12).add(0.94))), smoothstep(0.05, 1, fd).mul(0.85));
    const dw = rt(wet.texture, uv), w = dw.add(rt(mist.texture, uv).mul(float(1).sub(dw.a)));
    const wv = w.rgb.div(max(w.a, 1e-3));
    const offs = vec2(wv.g, wv.r).sub(0.5).mul(2).mul(step(0.004, w.a));
    const dl = vec2(offs.x.negate(), offs.y).mul(uPull).mul(wv.b.add(1)).div(uSize), luv = uv.add(dl);
    let lens = vec3(sharp.sample(down(uv.add(dl.mul(0.97)))).r, sharp.sample(down(luv)).g, sharp.sample(down(uv.add(dl.mul(1.03)))).b);
    lens = mix(lens, blurred.sample(down(luv)).rgb, 0.05).mul(1.3);
    lens = lens.add(uHaze.mul(0.25).mul(smoothstep(0, 0.6, fd)));
    const q = vec2(offs.x, offs.y.negate()).mul(5), rho = length(q);
    lens = lens.mul(smoothstep(0.1, 0.85, q.y.negate()).mul(fall(0.8, 1, rho)).mul(0.5).add(1));
    lens = lens.mul(float(1).sub(smoothstep(0.8, 0.96, rho).mul(0.75)));
    lens = lens.add(fall(0.03, 0.11, length(q.sub(vec2(-0.28, 0.46)))).mul(0.6));
    const cover = smoothstep(0.03, 0.22, w.a).mul(float(1).sub(smoothstep(0.9, 1.05, rho).mul(0.1)).sub(smoothstep(0, 0.9, q.y).mul(0.12)));
    col = mix(col, lens, clamp(cover, 0, 1));
    const v = uv.sub(0.5);
    col = col.mul(float(1).sub(dot(v, v).mul(0.35)));
    return vec4(knee(col), 1);
  };

  /* ---------- the frame ---------- */
  let cw = 0, ch = 0, seeded = false;
  const softs = [], scene = new THREE.Scene(), OUT = {};
  function replay(list) {
    const was = renderer.getRenderTarget(), auto = renderer.autoClear;
    renderer.autoClear = false;
    const colour = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    const tex = rec.units, byTex = new Map([[tex[2], wet], [tex[3], mist], [tex[6], films]]);
    films.key = tex[6];
    const seen = new Map();
    for (const d of list) {
      const target = byTex.get(d.fb?.tex);
      if (!target) continue;
      renderer.setRenderTarget(target);
      if (d.clear) {
        if (d.mask.every(Boolean)) renderer.clearColor();
        else { scene.add(wiper(d.mask)); renderer.render(scene, cam); scene.clear(); }
        continue;
      }
      if (!d.n) continue;
      const mesh = stampMesh(d, seen);
      if (mesh.geometry.userData.cap < d.n) { mesh.geometry.dispose(); mesh.geometry = geometry(Math.ceil(d.n * 1.5)); }
      const { data } = mesh.geometry.userData;
      data.array.set(rec.inst.subarray(d.base * 6, (d.base + d.n) * 6));
      data.needsUpdate = true;
      mesh.geometry.instanceCount = d.n;
      mesh.userData.amt = d.amt;
      scene.add(mesh);
      renderer.render(scene, cam);
      scene.clear();
    }
    renderer.setClearColor(colour, alpha);
    renderer.autoClear = auto;
    renderer.setRenderTarget(was);
  }

  return {
    sim,
    /**
     * A linear stage: the frame in, the wet pane over it out.
     * The quarter-size soft copy follows the sim's host, sonder/wetpane.js.
     */
    node(linear) {
      const sharp = rtt(linear);
      const at = (x, y) => sharp.sample(screenUV.add(vec2(x, y).div(uSize))).rgb;
      const blurred = rtt(vec4(at(-1, -1).add(at(1, -1)).add(at(-1, 1)).add(at(1, 1)).mul(0.25), 1), Math.max(1, Math.ceil(cw / 4)), Math.max(1, Math.ceil(ch / 4)));
      softs.length = 0;
      softs.push(blurred);
      return comp(sharp, blurred);
    },
    /**
     * Sets the frame size in pixels and the sim's own layout.
     * @param w @param h The frame in device pixels.
     * @param layW @param layH The pane in CSS pixels, as the sim lays it out.
     * @param pr Device pixels per layout pixel.
     * @param drive The weather now, for the first drops.
     */
    size(w, h, layW, layH, pr, drive) {
      cw = w;
      ch = h;
      sim.layout(layW, layH);
      sim.setPixelRatio(pr);
      sim.alloc(w, h);
      for (const rtx of [mist, wet, films]) rtx.setSize(w, h);
      const was = renderer.getRenderTarget();
      const colour = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
      renderer.setClearColor(0x000000, 0);
      for (const rtx of [mist, wet, films]) { renderer.setRenderTarget(rtx); renderer.clearColor(); }
      renderer.setClearColor(colour, alpha);
      renderer.setRenderTarget(was);
      for (const s of softs) s.setSize(Math.max(1, Math.ceil(w / 4)), Math.max(1, Math.ceil(h / 4)));
      uSize.value.set(w, h);
      if (!seeded && drive) { sim.seed(drive); seeded = true; }
    },
    advance(dt, drive) { sim.advance(dt, drive); },
    /** Draws the drops, mist and film. Call it once a frame, after advance(). */
    draw(dt) {
      rec.list.length = 0;
      sim.render(null, null, dt, { fb: OUT, w: cw, h: ch, linear: true });
      fogSync();
      const c = rec.comp;
      uRes.value.set(cw, ch);
      uTime.value = c.uTime;
      uPr.value = c.uPr;
      uPull.value = c.uPull;
      replay(rec.list);
    },
    dispose() {
      for (const m of meshes.values()) { m.geometry.dispose(); m.material.dispose(); }
      for (const m of wipers.values()) m.material.dispose();
      for (const r of [mist, wet, films]) r.dispose();
      quadGeo.dispose();
      dropTex.dispose();
      fogTex?.dispose();
      sim.dispose();
    },
  };
}

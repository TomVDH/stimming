// @ts-check
// Sonder on WebGPU: the figures on balconies and the glow round string lights.
// The GLSL twins are FOLK_VS, FOLK_FS, HALO_VS and HALO_FS in shared/megacity/vancouver.js.
// The figures' texture comes from folk-tsl.js (slice B); this module only draws the cards.
// A module imports no three.js code: the page passes THREE and TSL.

/**
 * @param {any} THREE three/webgpu
 * @param {any} T three/tsl
 * @param {any} U Shared uniforms; reads uRoomT.
 * @param {{ folkU?: { value: any }, cell?: number, foot?: number, cols?: number, rows?: number }} [opts] folkU holds the figures' texture, as book.folkU does.
 */
export function makeFolk(THREE, T, U, opts = {}) {
  const { Fn, float, vec2, vec3, vec4, select, floor, mod, mix, smoothstep, length, exp, sin, clamp, max, min, normalize, fwidth, attribute, varying, positionLocal, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, modelWorldMatrix, modelViewMatrix, screenSize } = T;
  const CELL = opts.cell ?? 2.4, FOOT = opts.foot ?? 0.12, COLS = opts.cols ?? 8, ROWS = opts.rows ?? 6;
  const empty = new THREE.Texture();
  const tex = T.texture(empty);
  /** @type {any[]} */
  const mine = [];

  // A figure's card turns about its feet to face the eye.
  const card = new THREE.MeshBasicNodeMaterial();
  card.name = 'folk-card';
  card.side = THREE.DoubleSide;
  card.transparent = true;
  const off = attribute('aOff', 'vec2'), cell = attribute('aCell', 'vec3');
  const w = modelWorldMatrix.mul(vec4(positionLocal, 1)).xyz;
  const to = cameraPosition.sub(w), right = normalize(vec3(to.z, 0, to.x.negate()));
  card.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(w.add(right.mul(off.x)).add(vec3(0, off.y, 0)), 1));
  card.fragmentNode = Fn(() => {
    const vOff = varying(off, 'vFolkOff'), vFc = varying(cell, 'vFolkCell');
    const px = max(length(fwidth(vOff)).mul(0.5), 0.0015);
    // The distance (x) and the light (y) at p, metres from the feet.
    const p = vec2(vOff.x.mul(vFc.y), vOff.y);
    const q = vec2(p.x.div(CELL).add(0.5), p.y.add(FOOT).div(CELL));
    const id = floor(vFc.x.add(0.5));
    const at = vec2(mod(id, COLS), floor(id.div(COLS))).add(q).div(vec2(COLS, ROWS));
    const t = tex.sample(at).level(clamp(px.div(0.0047).log2(), 0, 5));
    const out = q.x.lessThan(0.02).or(q.x.greaterThan(0.98)).or(q.y.lessThan(0.02)).or(q.y.greaterThan(0.98));
    const d = select(out, float(1), float(0.5).sub(t.r).mul(0.5));
    const glow = select(out, float(0), t.g);
    // smoothstep needs edge0 below edge1 on WebGPU, so the falling edge is one minus a rising one.
    const a = max(float(1).sub(smoothstep(px.negate(), px, d)), smoothstep(0.1, 0.4, glow)).toVar();
    a.lessThan(0.02).discard();
    // Near black, with one thin lit edge, stronger at the head and shoulders.
    const c = mix(vec3(0.004, 0.0045, 0.006), vec3(0.01, 0.007, 0.006), vFc.z).add(vec3(0.075, 0.045, 0.022).mul(smoothstep(-0.02, -0.006, d)).mul(smoothstep(0.5, 1.7, vOff.y))).add(vec3(2.4, 1.5, 0.7).mul(glow));
    return vec4(c, a);
  })();
  mine.push(card);

  // The halo round each bulb: one instanced quad a bulb, since WebGPU draws points one pixel wide.
  const uPx = T.uniform(2400);
  const halo = new THREE.MeshBasicNodeMaterial();
  halo.name = 'halo';
  halo.transparent = true;
  halo.depthWrite = false;
  halo.blending = THREE.AdditiveBlending;
  halo.fog = false;
  const aColor = attribute('aColor', 'vec3'), aSize = attribute('aSize', 'float'), aPhase = attribute('aPhase', 'float'), aAt = attribute('aAt', 'vec3');
  const corner = positionLocal.xy;
  const at = modelViewMatrix.mul(vec4(aAt, 1));
  // The halo sits in front of its own bulb, so the bulb never hides it.
  const mv = vec4(at.x, at.y, at.z.add(aSize.mul(0.15)), 1);
  const clip = cameraProjectionMatrix.mul(mv);
  const px = clamp(aSize.mul(uPx).div(mv.z.negate()), 2, 96);
  halo.vertexNode = vec4(clip.xy.add(corner.mul(px).div(screenSize).mul(clip.w)), clip.z, clip.w);
  halo.fragmentNode = Fn(() => {
    // A twinkling string breathes, each bulb at its own pace.
    const tw = select(aPhase.lessThan(0), float(1), sin(U.uRoomT.mul(0.9).add(aPhase.mul(17))).mul(0.32).add(0.68));
    const uv = corner.mul(0.5).add(0.5), r = length(uv.sub(0.5)).mul(2);
    // The shared glow orb: a tight core and a wide skirt.
    const dd = r.mul(0.5), orb = exp(dd.mul(-10)).add(exp(dd.mul(-2.25)).mul(0.35));
    const a = orb.mul(float(1).sub(smoothstep(0.8, 1.0, r)));
    return vec4(varying(aColor, 'vHaloC').mul(varying(tw, 'vHaloTw')).mul(a), 1);
  })();
  mine.push(halo);

  const quad = new THREE.PlaneGeometry(2, 2);
  mine.push(quad);

  /** Swaps the parked GLSL meshes of a tower for their node twins. @param {any} group */
  function dress(group) {
    for (const o of [...group.children]) {
      if (o.name === 'folk' && o.isMesh) {
        const m = new THREE.Mesh(o.geometry, card);
        m.name = 'folk';
        group.remove(o);
        group.add(m);
      } else if (o.name === 'halos' && o.isPoints) {
        const g = new THREE.InstancedBufferGeometry();
        g.index = quad.index;
        g.setAttribute('position', quad.attributes.position);
        const n = o.geometry.attributes.position.count;
        g.instanceCount = n;
        g.setAttribute('aAt', new THREE.InstancedBufferAttribute(o.geometry.attributes.position.array, 3));
        for (const k of ['aColor', 'aSize', 'aPhase']) g.setAttribute(k, new THREE.InstancedBufferAttribute(o.geometry.attributes[k].array, o.geometry.attributes[k].itemSize));
        const m = new THREE.Mesh(g, halo);
        m.name = 'halos';
        m.frustumCulled = false;
        // Additive glow draws after the glass.
        m.renderOrder = 2;
        group.remove(o);
        group.add(m);
        mine.push(g);
      }
    }
  }

  return {
    dress,
    material: card,
    halo,
    uniforms: { uPx },
    /** Takes the figures' texture from the page. */
    update() { if (opts.folkU && tex.value !== opts.folkU.value && opts.folkU.value) tex.value = opts.folkU.value; },
    dispose() { for (const m of mine) m.dispose(); empty.dispose(); },
  };
}

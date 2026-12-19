// @ts-check
// Sonder on WebGPU: concrete, metal and cast-wall grain, the TSL twin of surfacePatch.
// The GLSL twin is `surfacePatch` in shared/megacity/vancouver.js.
// A module imports no three.js code: the page passes THREE and TSL.

/**
 * @param {any} THREE three/webgpu
 * @param {any} T three/tsl
 * @param {any} [U] Shared uniforms; unused here, kept for the module contract.
 * @param {{ floorH?: number }} [opts] floorH is FLOOR_H of vancouver.js.
 */
export function makeSurface(THREE, T, U, opts = {}) {
  const { Fn, float, vec2, vec3, select, floor, fract, mix, smoothstep, abs, length, dot, sin, clamp, max, min, normalize, cross, sign, positionWorld, positionLocal, normalLocal, positionView, dFdx, dFdy, fwidth } = T;
  const FH = opts.floorH ?? 3.2;
  const hash = Fn(([p]) => fract(sin(dot(p, vec3(127.1, 311.7, 74.7))).mul(43758.5453)));
  const noise = Fn(([p]) => {
    const i = floor(p), f = fract(p).toVar();
    f.assign(f.mul(f).mul(float(3).sub(f.mul(2))));
    const h = (a, b, c) => hash(i.add(vec3(a, b, c)));
    return mix(
      mix(mix(h(0, 0, 0), h(1, 0, 0), f.x), mix(h(0, 1, 0), h(1, 1, 0), f.x), f.y),
      mix(mix(h(0, 0, 1), h(1, 0, 1), f.x), mix(h(0, 1, 1), h(1, 1, 1), f.x), f.y), f.z);
  });

  /**
   * The grain as three nodes: a colour factor, a roughness shift and a view-space normal.
   * @param {'concrete' | 'metal' | 'wall'} kind
   * @param {any} y0 Node: the height of the first floor line, for the panel joints.
   */
  function grain(kind, y0) {
    const metal = kind === 'metal', wall = kind === 'wall';
    const P = positionWorld, O = positionLocal, A = abs(normalLocal);
    // Fine detail fades out where a pixel spans more than it.
    const fine = clamp(float(1.5).sub(length(fwidth(P)).mul(6)), 0, 1);
    const blot = noise(P.mul(0.6)).mul(0.6).add(noise(P.mul(2.3)).mul(0.4));
    // The place along the face, in the tower's own frame.
    const u = select(A.x.greaterThan(A.z), O.z, O.x);
    const run = noise(vec3(u.mul(metal ? 40 : 3.1).add(A.x.mul(31)), P.y.mul(metal ? 0.4 : 0.11), P.x.mul(0.02)));
    let wet = float(0), joint = float(0), tie = float(0), tone = float(0.5);
    if (!metal) {
      // Rain marks: long, soft, few; they ignore the floors, so none repeat.
      wet = float(1).sub(A.y).mul(smoothstep(0.62, 0.9, run)).mul(smoothstep(0.3, 0.75, noise(vec3(u.mul(0.45), P.y.mul(0.17), A.x.mul(5).add(9)))))
        .mul(float(0.6).add(noise(vec3(u.mul(13), P.y.mul(0.5), 3)).mul(0.4)));
    }
    if (wall) {
      // Cast panels, 1.2 m wide and half a floor high.
      const pc = vec2(u.div(1.2), O.y.sub(y0).div(FH / 2)), pf = fract(pc);
      const pe = min(pf, float(1).sub(pf)).mul(vec2(1.2, FH / 2)), pw = fwidth(vec2(u, O.y));
      const near = clamp(float(1.6).sub(max(pw.x, pw.y).mul(14)), 0, 1);
      joint = float(1).sub(min(smoothstep(0.008, pw.x.add(0.02), pe.x), smoothstep(0.008, pw.y.add(0.02), pe.y))).mul(near).mul(float(1).sub(A.y));
      tone = hash(vec3(floor(pc), floor(A.x.add(0.5)).add(2)));
      tie = float(1).sub(smoothstep(0.018, pw.x.add(0.03), length(pe.sub(vec2(0.24, 0.3))))).mul(near).mul(float(1).sub(A.y));
      // Dirt gathers along the lower edge of a joint.
      wet = max(wet, smoothstep(0.82, 1.0, pf.y).mul(0.5).mul(noise(vec3(u.mul(5), floor(pc.y).mul(3.7), 1))));
    }
    let tint = metal ? blot.mul(0.2).add(0.9)
      : blot.mul(0.16).add(0.91).mul(tone.mul(0.06).add(0.97)).mul(float(1).sub(wet.mul(0.1))).mul(float(1).sub(joint.mul(0.26)).sub(tie.mul(0.2)));
    const colour = vec3(tint);
    const warm = mix(colour, colour.mul(vec3(1.01, 0.98, 0.94)), wet.mul(0.6));
    const rough = metal ? run.sub(0.5).mul(0.3).mul(fine)
      : blot.sub(0.5).mul(0.34).add(tone.sub(0.5).mul(0.1)).add(noise(P.mul(0.17)).sub(0.5).mul(0.3)).sub(wet.mul(0.14));
    // Pits and grain bend the normal: a bump from a height, by screen derivatives.
    const hgt = (metal ? noise(vec3(P.x.add(P.z).mul(90), P.y.mul(2), 0)).mul(0.3)
      : noise(P.mul(9)).add(noise(P.mul(23)).mul(0.5)).add(noise(P.mul(2.6)).mul(1.6))).mul(fine).mul(metal ? 0.001 : 0.0045).sub(max(joint, tie).mul(0.004));
    const n = T.normalViewGeometry.normalize();
    const sx = dFdx(positionView), sy = dFdy(positionView), r1 = cross(sy, n), r2 = cross(n, sx), det = dot(sx, r1);
    const bent = normalize(abs(det).mul(n).sub(sign(det).mul(dFdx(hgt).mul(r1).add(dFdy(hgt).mul(r2)))));
    return { colour: metal ? colour : warm, rough, normal: bent };
  }

  /** @type {Map<any, any>} */
  const made = new Map();
  /** @type {any[]} */
  const mine = [];
  /** The kind a GLSL surfacePatch left in the material's cache key, or null. @param {any} m */
  const kindOf = m => /sf4-(concrete|metal|wall)/.exec(m.customProgramCacheKey?.() ?? '')?.[1] ?? null;

  /**
   * A node twin of one patched material.
   * @param {any} m A MeshStandardMaterial that surfacePatch patched.
   * @param {number} [y0] Podium height, for a wall.
   */
  function dress(m, y0 = 0) {
    const kind = kindOf(m);
    if (!kind) return m;
    if (made.has(m)) return made.get(m);
    const nm = new THREE.MeshStandardNodeMaterial();
    nm.color.copy(m.color);
    for (const k of ['roughness', 'metalness', 'side', 'transparent', 'opacity', 'depthWrite', 'vertexColors', 'name']) nm[k] = m[k];
    const g = grain(/** @type {any} */ (kind), T.uniform(y0));
    nm.colorNode = T.materialColor.mul(g.colour);
    nm.roughnessNode = T.materialRoughness.add(g.rough).clamp(0.04, 1);
    nm.normalNode = g.normal;
    made.set(m, nm);
    mine.push(nm);
    return nm;
  }

  return {
    grain,
    dress,
    kindOf,
    /**
     * Swaps the patched materials of a tower for their node twins.
     * @param {any} group The tower's group.
     * @param {number} [y0] Podium height.
     */
    dressTower(group, y0 = 0) {
      group.traverse(o => { if (o.isMesh && !Array.isArray(o.material)) o.material = dress(o.material, y0); });
    },
    uniforms: {},
    update() {},
    dispose() { for (const m of mine) m.dispose(); made.clear(); mine.length = 0; },
  };
}

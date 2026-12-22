import {
  BufferGeometry, Color, Euler, Float32BufferAttribute, InstancedMesh, Matrix4,
  MeshStandardMaterial, Quaternion, Vector3,
} from 'three';

// A broken plate has a snow crust and a darker blue foot.
function plate() {
  const outline = [[-0.97, -0.38], [-0.46, -0.86], [0.48, -1], [1, -0.26],
    [0.87, 0.64], [0.13, 0.97], [-0.76, 0.61]];
  const xyz = [], rgb = [];
  const foot = [0.16, 0.32, 0.48], edge = [0.45, 0.72, 0.87], snow = [0.93, 0.96, 1];
  for (let i = 0; i < outline.length; i++) {
    const [x, z] = outline[i], [u, v] = outline[(i + 1) % outline.length];
    xyz.push(0, 1.04, 0, u, 1, v, x, 1, z, 0, -1, 0, x, -1, z, u, -1, v);
    rgb.push(...snow, ...snow, ...snow, ...foot, ...foot, ...foot);
    for (const [y, h, c, d] of [[-1, 0.68, foot, edge], [0.68, 1, snow, snow]]) {
      xyz.push(x, h, z, u, h, v, x, y, z, u, h, v, u, y, v, x, y, z);
      rgb.push(...d, ...d, ...c, ...d, ...c, ...c);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(xyz, 3));
  g.setAttribute('color', new Float32BufferAttribute(rgb, 3));
  g.computeVertexNormals();
  return g;
}

export function makePack(scene, frame) {
  const geometry = plate();
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const ridge = new InstancedMesh(geometry, material, 1600);
  const chips = new InstancedMesh(geometry, material, 240);
  const p = new Vector3(), q = new Quaternion(), s = new Vector3(), m = new Matrix4();
  const e = new Euler(0, 0, 0, 'YXZ'), tint = new Color();
  ridge.castShadow = ridge.receiveShadow = chips.castShadow = chips.receiveShadow = true;
  chips.frustumCulled = false;
  chips.visible = false;
  scene.add(ridge);
  frame.add(chips);

  // Pressure lines cross behind the opening and below the lens.
  const r = Math.random;
  let count = 0;
  function bank(x0, z0, length, slope, size, n) {
    for (let i = 0; i < n; i++) {
      const dx = (r() - 0.5) * length;
      const off = (r() - 0.5) * size * 8;
      const wave = 0.56 + 0.24 * Math.sin(dx * 0.53) + 0.2 * Math.sin(dx * 1.18);
      const a = size * (0.14 + r() ** 2 * 1.35) * (0.35 + wave) * (1 - Math.abs(off) / (5 * size));
      p.set(x0 + dx, -0.08 * a, z0 + dx * slope + off + 1.9 * Math.sin(dx * 0.24));
      s.set(a * (0.9 + r()), a * (0.13 + r() * 0.26), a * 0.73);
      q.setFromEuler(e.set(r() - 0.5, r() * 2.6, (r() - 0.5) * 1.94));
      ridge.setMatrixAt(count, m.compose(p, q, s));
      ridge.setColorAt(count++, tint.setScalar(0.68 + r() * 0.32));
    }
  }
  bank(0, -94, 155, -0.25, 1.75, 710);
  bank(-28, -52, 54, 0.66, 1.3, 310);
  bank(28, -35, 43, -0.53, 0.93, 245);
  bank(-13, 40, 16, 0.63, 0.62, 140);
  bank(12, 47, 22, -0.5, 0.45, 140);
  // Low wind-carved lips leave a clear strip through the middle.
  while (count < ridge.count) {
    p.set((r() - 0.5) * 46, -0.065, 32 + 35 * r());
    s.set(0.65 + 3 * r(), 0.06, 0.16 + r() * 0.45);
    q.setFromEuler(e.set(-0.1, 0.21 + r() * 0.11, 0.009));
    ridge.setMatrixAt(count, m.compose(p, q, s));
    ridge.setColorAt(count++, tint.setScalar(0.94));
  }

  // Each splinter leaves a fault and comes down on a moving slab.
  const flights = [];
  let age = 0;
  function scatter(field, reduced) {
    age = 0;
    flights.length = 0;
    const sources = field.slabs.filter(a => a.e < 6);
    const targets = field.slabs.filter(a => a.e > 5 && a.e < 12 && Math.abs(a.cz) > 4);
    for (const slab of targets) {
      const source = sources.reduce((best, a) =>
        Math.hypot(a.cx - slab.cx, a.cz - slab.cz) < Math.hypot(best.cx - slab.cx, best.cz - slab.cz) ? a : best);
      for (let i = 0; i < 8 && flights.length < chips.instanceMatrix.count; i++) {
        const v = slab.local[Math.floor(r() * slab.local.length)];
        const scale = 0.045 + 0.35 * r() ** 3;
        const size = new Vector3(scale, scale * (0.2 + r() * 0.44), scale * (0.42 + r() * 0.6));
        const from = new Vector3((r() - 0.5) * source.rho, source.half, (r() - 0.5) * source.rho)
          .applyQuaternion(source.q).add(source.x);
        const radial = r() * 0.87;
        const to = new Vector3(v[0] * radial, slab.half + size.y * 0.72, v[1] * radial);
        flights.push({ slab, from, to, size, delay: r() * 0.33,
          duration: reduced ? 0 : 0.65 + r() * 1.1, yaw: r() * 6, spin: r() * 14 - 7 });
      }
    }
  }
  function fly(dt) {
    age += dt;
    chips.visible = flights.length > 0;
    let n = 0;
    for (const f of flights) {
      const t = f.duration ? Math.min(1, (age - f.delay) / f.duration) : 1;
      if (t < 0) continue;
      p.copy(f.to).applyQuaternion(f.slab.q).add(f.slab.x).lerp(f.from, 1 - t);
      p.y += 4.905 * f.duration ** 2 * t * (1 - t);
      const a = f.spin * (1 - t);
      q.setFromEuler(e.set(a, f.yaw, a * 0.6)).premultiply(f.slab.q);
      chips.setMatrixAt(n++, m.compose(p, q, f.size));
    }
    chips.count = n;
    chips.instanceMatrix.needsUpdate = true;
  }
  function reset(top) {
    ridge.position.y = top;
    flights.length = 0;
    chips.visible = false;
  }
  return { scatter, fly, reset };
}

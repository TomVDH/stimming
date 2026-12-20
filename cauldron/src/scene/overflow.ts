import { BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, Mesh, MeshStandardMaterial, Object3D, SphereGeometry } from 'three/webgpu';
import { bellyR, POT } from './stage.ts';

// Sweep a continuous strand over the rim and down the iron.
function strand(angle: number, material: MeshStandardMaterial) {
  const geo = new BufferGeometry(), sides = 10, steps = 60;
  const pos = new BufferAttribute(new Float32Array((steps + 1) * sides * 3), 3);
  const indices = [];
  for (let j = 0; j < steps; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides;
    indices.push(a, b, a + sides, b, b + sides, a + sides);
  }
  geo.setAttribute('position', pos);
  geo.setIndex(indices);
  const mesh = new Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.layers.set(2);
  return { mesh, update(age: number, width: number) {
    mesh.visible = age > 0 && age < 2.45;
    if (!mesh.visible) return;
    const start = Math.max(0, (age - 1.23) / 1.22), end = Math.min(1, age / 1.22);
    for (let j = 0; j <= steps; j++) {
      const t = start + (end - start) * j / steps;
      const w = width * Math.min(1, j / 5, (steps - j) / 3, (end - start) * 6)
        * (0.8 + 0.13 * Math.sin(22 * (age - t * 1.22)) + 0.5 * (j / steps) ** 10);
      const arc = Math.PI * Math.min(1, t * 4), a = angle + 0.021 * Math.sin(12 * t);
      const y = t < 0.25 ? POT.RY + 0.09 * Math.sin(arc) : POT.RY - (t - 0.25) * 1.52;
      const r = t < 0.25 ? POT.RR - 0.1 * Math.cos(arc) : Math.max(bellyR(y), 1.11 - (t - 0.25) * 1.8);
      for (let i = 0; i < sides; i++) {
        const f = i * Math.PI * 2 / sides, across = w * Math.cos(f), out = w * Math.sin(f) * 0.72;
        const radius = r - out * Math.cos(arc);
        pos.setXYZ(j * sides + i, radius * Math.sin(a) + across * Math.cos(a),
          y + out * Math.sin(arc), radius * Math.cos(a) - across * Math.sin(a));
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  } };
}

export function createOverflow() {
  const group = new Group(), syrup = new MeshStandardMaterial({ roughness: 0.15 });
  const angles = [-0.47, 0.75, -0.36, -1.29, 0.22];
  const strands = angles.map(a => strand(a, syrup));
  const mesh = new InstancedMesh(new SphereGeometry(1, 12, 8), new MeshStandardMaterial({ roughness: 0.19 }), 20);
  group.add(mesh, ...strands.map(s => s.mesh));
  mesh.frustumCulled = false;
  mesh.layers.set(2);
  const pose = new Object3D(), broth = new Color();
  mesh.setColorAt(0, broth);
  let count = 0, previous = 0;
  function bead(a: number, r: number, y: number, w: number, h: number, colour: Color) {
    pose.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    pose.scale.set(w, h, w);
    pose.updateMatrix();
    mesh.setMatrixAt(count, pose.matrix);
    mesh.setColorAt(count++, colour);
  }
  return {
    mesh: group,
    update(spill: number, rgb: number[], hit: (x: number, z: number) => void) {
      group.visible = spill > 0;
      count = 0;
      if (!group.visible) { previous = 0; return; }
      broth.setRGB(rgb[0], rgb[1], rgb[2]);
      syrup.color.copy(broth);
      for (let i = 0; i < 5; i++) {
        const a = angles[i], delay = i * 0.19;
        const age = spill - delay;
        const width = 0.036 + 0.014 * Math.cos(i * 3);
        strands[i].update(age, width);
        for (let j = 0; j < 4; j++) {
          const start = 1.22 + j * 0.24, fall = age - start;
          const flight = Math.sqrt((-1.01 - POT.GROUND) / 4.9);
          const r = bellyR(-1.01), dir = a + 0.021 * Math.sin(12);
          if (fall >= 0 && fall < flight) bead(dir, r, -1.01 - 4.9 * fall * fall, width * 0.78, width * 1.45, broth);
          if (j === 0 && fall >= flight && previous - delay < start + flight) hit(r * Math.sin(dir), r * Math.cos(dir));
        }
      }
      previous = spill;
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    },
  };
}

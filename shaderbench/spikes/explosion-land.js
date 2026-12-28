import * as G from 'three/webgpu';
import { createNoise2D } from 'simplex-noise';
import { BURSTS, RIM, ease } from './explosion-shot.js';

function sequence(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
}

const n = createNoise2D(sequence(742));
const ridges = (x, z) => {
  let h = 0, gain = 0.55;
  for (let i = 0; i < 6; i++) {
    h += gain * (1 - Math.abs(n(x, z)));
    gain *= 0.52;
    [x, z] = [1.74 * x + 1.09 * z, 1.74 * z - 1.09 * x];
  }
  return h;
};

// A single surface supports the ash front, stones and crater.
export function ground(kind) {
  const volcano = kind === 'eruption';
  return (x, z) => {
    const r = Math.hypot(x, z);
    if (r > 4400) {
      const range = ridges(x / 10900, z / 12900);
      const wall = ease(4900, 11200, r) * (1 - ease(3200, 10000, z));
      const distance = 1 + ease(13000, 28000, r) * 1.35;
      const shelf = 0.54 + 0.19 * n(x / 7200, z / 8100) + 0.08 * (range - 0.5);
      const pass = 0.47 + 0.53 * ease(1200, 9300, Math.abs(x));
      const rock = volcano ? 1640 * Math.max(0, range - 0.17)
        : 220 * range + 270 * ease(0.38, 0.61, shelf) + 320 * ease(0.575, 0.62, shelf);
      const foot = ridges(x / 3500, z / 4100) * (volcano ? 170 : 64);
      return wall * rock * pass * distance + ease(4400, 6800, r) * foot;
    }
    if (!volcano) return 0;
    const a = Math.atan2(x, z), rim = 260 + 21 * Math.sin(a * 5) + 13 * Math.sin(a * 9);
    const d = Math.max(0, r - rim);
    const axis = a + 0.065 * n(x / 720, z / 720) + 0.045 * Math.sin(d / 350);
    const spine = ridges(Math.sin(axis) * 4, Math.cos(axis) * 4 + d / 1650);
    const cut = (spine - 0.56) * 265 * ease(0, 780, d) * (1 - ease(1600, 3800, d));
    const cone = RIM * Math.pow(Math.max(0, 1 - d / 4020), 2.1);
    const notch = 215 * (1 - ease(65, rim, r));
    const rock = (ridges(x / 540, z / 540) - 0.59) * 80 + 5 * n(x / 75, z / 75);
    return Math.max(0, cone + cut - notch + rock * (1 - ease(2400, 4380, r)));
  };
}

// Keep the smallest triangles near the vent.
function terrain(height, material) {
  const segments = 444, geo = new G.PlaneGeometry(2, 2, segments, segments);
  const p = geo.attributes.position;
  const warp = v => v * (2260 + 4920 * v * v + 32700 * v ** 8);
  for (let i = 0; i < p.count; i++) {
    const x = warp(p.getX(i)), z = -warp(p.getY(i));
    p.setXYZ(i, x, height(x, z), z);
  }
  geo.computeVertexNormals();
  return new G.Mesh(geo, material);
}

// Thin ribbons of hot rock follow the slope below breaches.
function fissures(height) {
  const pos = [], colors = [], random = sequence(433);
  for (const [a, run, width] of [[-0.57, 1270, 17], [-0.4, 730, 7], [0.22, 970, 11], [0.85, 1620, 15], [0.92, 800, 8], [1.7, 750, 9], [-1.9, 1520, 16]]) {
    let previous;
    for (let r = 65; r < run; r += 10) {
      const b = a + n(a + 13, r / 470) * 0.08 + n(a, r / 120) * 0.023;
      const w = width * (0.62 + random()) * (1 - ease(run * 0.7, run, r));
      const pair = [-1, 1].map(side => {
        const x = r * Math.sin(b) + w * Math.cos(b) * side;
        const z = r * Math.cos(b) - w * Math.sin(b) * side;
        return [x, height(x, z) + 10, z];
      });
      if (previous) {
        const glow = 0.45 + random() ** 2 * 4;
        for (const v of [previous[0], previous[1], pair[0], pair[0], previous[1], pair[1]]) {
          pos.push(...v);
          colors.push(glow, glow * 0.074, 0.003);
        }
      }
      previous = pair;
    }
  }
  const geo = new G.BufferGeometry();
  geo.setAttribute('position', new G.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new G.Float32BufferAttribute(colors, 3));
  return new G.Mesh(geo, new G.MeshBasicMaterial({ vertexColors: true, side: G.DoubleSide }));
}

// Each heave throws fans of fragments. Stop each at its first impact.
function fragments(height) {
  const pieces = [], random = sequence(803);
  for (const at of BURSTS) {
    for (let fan = 0; fan < 16; fan++) {
      const a = random() * Math.PI * 2, speed = 60 + random() * 177;
      const up = 90 + random() * 118, delay = random() * 0.8;
      for (let i = 0; i < 29; i++) {
        const dir = a + 0.13 * (random() - 0.5), s = speed * (0.75 + random() * 0.38);
        const dx = s * Math.sin(dir), dz = s * Math.cos(dir), dy = up * (0.7 + random() * 0.45);
        const y = sec => RIM + 38 + dy * sec - 9 * sec * sec;
        let life = 1;
        while (life < 40 && y(life) > height(dx * life, dz * life)) life += 0.25;
        pieces.push({ born: at + delay + random() * 0.6, dx, dz, dy, y, life, size: 3 + 7 * random() ** 3 });
      }
    }
  }
  const mesh = new G.InstancedMesh(new G.OctahedronGeometry(), new G.MeshBasicMaterial(), pieces.length);
  mesh.setColorAt(0, new G.Color());
  const obj = new G.Object3D(), color = new G.Color(), along = new G.Vector3(0, 1, 0), vel = new G.Vector3();
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(G.DynamicDrawUsage);
  function update(t) {
    let count = 0;
    for (const p of pieces) {
      const s = t - p.born;
      if (s < 0 || s >= p.life) continue;
      obj.position.set(p.dx * s, p.y(s), p.dz * s);
      vel.set(p.dx, p.dy - 18 * s, p.dz);
      obj.scale.set(p.size, p.size + vel.length() * 0.075, p.size);
      obj.quaternion.setFromUnitVectors(along, vel.normalize());
      obj.updateMatrix();
      mesh.setMatrixAt(count, obj.matrix);
      const heat = Math.exp(-s * 0.23) * p.size;
      mesh.setColorAt(count++, color.setRGB(heat * 2 + 0.03, heat * heat * 0.065 + 0.017, 0.012));
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  return { mesh, update };
}

export function makeLand(kind, material) {
  const scene = new G.Scene(), height = ground(kind);
  scene.add(terrain(height, material));
  const debris = kind === 'eruption' ? fragments(height) : null;
  if (debris) scene.add(fissures(height), debris.mesh);
  return {
    scene, height,
    update(t) { debris?.update(t); },
    dispose() {
      for (const m of scene.children) {
        m.geometry.dispose();
        if (m.material !== material) m.material.dispose();
        m.dispose?.();
      }
    },
  };
}

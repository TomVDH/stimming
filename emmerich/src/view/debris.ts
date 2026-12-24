// Debris view: one instanced mesh per part shape, scaled by half extents, coloured per body.
import * as THREE from 'three/webgpu';
import { chamferBox, wedge, cylinder, cone } from '../geom/prims.ts';
import { attribute, color, mix, smoothstep, uniform } from 'three/tsl';
import { SHAPES, PALETTE_KEYS, fadeOf, ejectaHeat } from '../sim/debris.ts';
import { EJECTA } from '../sim/meteor.ts';
import { PALETTE, swatch } from './palette.ts';
import { toyMaterial } from './materials.ts';
import type { Mesh } from '../geom/prims.ts';
import type { World } from '../sim/world.ts';

// Unit shapes: every body scales one of these by twice its half extents.
const UNIT = { rbox: () => chamferBox(1, 1, 1, 0.08), wedge: () => wedge(1, 1, 1), cyl: () => cylinder(0.5, 1, 10), cone: () => cone(0.5, 1, 10), sails: () => chamferBox(1, 1, 1, 0.04) };

// Peak ember brightness. AgX turns brighter orange toward peach and white.
export const uEmberGain = uniform(1.2);

function toGeometry(g: Mesh) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(g.pos), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(g.nrm), 3));
  geo.setIndex(new THREE.BufferAttribute(Uint32Array.from(g.idx), 1));
  return geo;
}

export function createDebrisView(scene: THREE.Object3D, world: World) {
  const d = world.debris;
  const group = new THREE.Group();
  const meshes = SHAPES.map((shape) => {
    const mat = toyMaterial({ roughness: 0.85, aoAttr: false });
    const geo = toGeometry(UNIT[shape]());
    // Heat per instance: hot ejecta glow, then cool to stone.
    const heat = new THREE.InstancedBufferAttribute(new Float32Array(d.cap), 1);
    geo.setAttribute('aHeat', heat);
    const h = attribute('aHeat', 'float');
    // Glow runs orange, red-orange, then deep red as the rock cools.
    const ember = mix(mix(color('#5A0E02'), color('#D8380A'), smoothstep(0.1, 0.5, h)), color('#FF5A14'), smoothstep(0.6, 1, h));
    mat.emissiveNode = ember.mul(h.pow(1.5)).mul(uEmberGain);
    const mesh = new THREE.InstancedMesh(geo, mat, d.cap);
    // three reads instance colours only if they exist when the shader compiles.
    // setColorAt makes them on first use, after the load warm-up, so all debris drew white.
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(d.cap * 3).fill(1), 3);
    mesh.userData.heat = heat;
    mesh.count = 0;
    mesh.castShadow = true;
    // Small casters drop out of the shadow pass on low tiers.
    mesh.userData.caster = 'small';
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.name = `debris:${shape}`;
    group.add(mesh);
    return mesh;
  });
  const colors = PALETTE_KEYS.map((k) => new THREE.Color(swatch(k) ?? '#9A8F80'));
  // A dark albedo keeps the glow orange; a light one tone-maps to white.
  const basalt = new THREE.Color(PALETTE.basalt);
  scene.add(group);

  const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  return {
    group,
    // Reset emptied the pool; redraw it.
    reset() { d.dirty = true; },
    sync() {
      if (!d.dirty) return;
      d.dirty = false;
      const n = meshes.map(() => 0);
      for (let i = 0; i < d.cap; i++) {
        if (!d.alive[i]) continue;
        const k = d.kind[i], mesh = meshes[k], j = n[k]++;
        // An expiring body shrinks as it sinks into the ground.
        // Ejecta shrink away to nothing, so burning rocks wink out in the air.
        const f = fadeOf(d, i), k2 = 2 * (1 - (d.owner[i] === EJECTA ? 1 : 0.7) * f);
        m.compose(p.set(d.px[i], d.py[i] - 2 * d.hy[i] * f, d.pz[i]), q.set(d.qx[i], d.qy[i], d.qz[i], d.qw[i]), s.set(k2 * d.hx[i], k2 * d.hy[i], k2 * d.hz[i]));
        mesh.setMatrixAt(j, m);
        const ejecta = d.owner[i] === EJECTA;
        mesh.setColorAt(j, ejecta ? basalt : colors[d.color[i]] ?? colors[0]);
        // rest counts ticks since spawn for bodies with a lifetime.
        mesh.userData.heat.array[j] = ejecta ? ejectaHeat(d.rest[i]) : 0;
      }
      meshes.forEach((mesh, k) => {
        mesh.count = n[k];
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.userData.heat.needsUpdate = true;
      });
    },
    awake: () => d.awake,
    dispose() {
      scene.remove(group);
      for (const mesh of meshes) { mesh.geometry.dispose(); mesh.material.dispose(); }
    },
  };
}

// The cars and vans: the shared cars, with paint, brake lamps and springs for each one.
import { Color, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial } from 'three';
import type { Material, Mesh } from 'three';
import type { Small, Vehicle } from '../traffic.ts';
import { makeCar, makeSway, stepSway } from './carkit.js';
import { FADE, uDark, uReach } from './grey.ts';
import { LOOK, room } from './kit.ts';
import { scene } from './world.ts';

// Street colours. The common ones come up more often.
const PAINTS = [0xcfcdc6, 0xcfcdc6, 0x9da1a3, 0x9da1a3, 0x5a5f64, 0x5a5f64, 0x24272b, 0x24272b, 0x2b4562, 0x53708a, 0x7c2a26, 0x3d5446, 0xa8946f].map(c => new Color(c));
// This seed leaves the front wheels straight.
const SEED = 58;
// The shared car's own colours name its parts. The headlamps share the bright metal with the hubs.
const CHROME = 0x969a9f, TAIL = 0x5a0d0a;

/** Adds the fade at the block's edge, the room to mirror, and the lamps. */
function dress(m: Material) {
  const lit = m instanceof MeshStandardMaterial, hex = lit ? m.color.getHex() : 0, own = m.onBeforeCompile;
  const role = hex === CHROME ? 'head' : hex === TAIL ? 'tail' : lit ? 'plain' : 'pad';
  if (lit) m.envMap = room;
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    Object.assign(s.uniforms, { uDark, uReach, uShine: LOOK.shine, uLamps: LOOK.lamps });
    s.vertexShader = 'attribute float glow;\nvarying vec3 vP;\nvarying float vLamp;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
vP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
vLamp = ${role === 'head' ? 'hub.y == 0.0 ? 1.0 : 0.0' : role === 'tail' ? 'glow' : '0.0'};`);
    s.fragmentShader = 'varying vec3 vP;\nvarying float vLamp;\nuniform vec3 uDark;\nuniform vec4 uReach;\nuniform float uShine, uLamps;\n' + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${FADE}  if (gone > 0.995) discard;`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += ${role === 'tail' ? 'vec3(0.63, 0.008, 0.004)' : 'vec3(1.0, 0.92, 0.79)'} * vLamp * uLamps;`)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nradiance *= uShine;\niblIrradiance *= uShine * 0.6;\n#ifdef USE_CLEARCOAT\nclearcoatRadiance *= uShine;\n#endif')
      .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>\n${role === 'pad' ? 'gl_FragColor.a *= 1.0 - gone;' : 'gl_FragColor.rgb = mix(gl_FragColor.rgb, uDark, gone);'}`);
  };
  m.customProgramCacheKey = () => `transit car ${role}`;
}
/** What the front cut hides casts no shadow into the block. */
function dressShadow(m: Material) {
  const own = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.uniforms.uReach = uReach;
    s.vertexShader = 'varying float vZ;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvZ = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).z;');
    s.fragmentShader = 'varying float vZ;\nuniform vec4 uReach;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vZ > uReach.w) discard;');
  };
  m.customProgramCacheKey = () => 'transit car shadow';
}

// The tail lamps' light: on the move, then with the brakes on.
const DIM = 0.12, FULL = 0.6, BRAKES = -0.5;
/** Makes the cars of one kind. set puts one car for this frame, dt seconds on; done draws the cars that set put. */
export function carsOf(kind: Small, own: Vehicle[]) {
  const count = own.length, { group, body, wb, track, length } = makeCar(o => o, { kind, paint: 0xffffff, seed: SEED, rig: true, far: true });
  const place = new InstancedBufferAttribute(new Float32Array(16 * count), 16), tint = new InstancedBufferAttribute(new Float32Array(3 * count), 3);
  const ride = new InstancedBufferAttribute(new Float32Array(4 * count), 4), glow = new InstancedBufferAttribute(new Float32Array(count), 1);
  const meshes = (group.children as Mesh[]).map(o => {
    o.updateMatrix();
    const g = o.geometry.applyMatrix4(o.matrix), mat = o.material as Material, m = new InstancedMesh(g, mat, count);
    g.setAttribute('ride', ride);
    g.setAttribute('glow', glow);
    dress(mat);
    m.instanceMatrix = place;
    if (mat === body) m.instanceColor = tint;
    m.renderOrder = o.renderOrder;
    if (mat instanceof MeshStandardMaterial) {
      m.receiveShadow = true;
      // The small parts lie on the body or under it.
      m.castShadow = 'hub' in g.attributes && g.attributes.position.count > 150 && mat.color.getHex() !== CHROME;
      m.customDepthMaterial = o.customDepthMaterial;
    }
    // The copies spread over the whole road, so one sphere never fits them.
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  // All parts of a car share one shadow material.
  dressShadow(group.children[0].customDepthMaterial!);
  const sways = new Map(own.map(a => [a, makeSway()])), size = { wb, track };
  let n = 0;
  return {
    mid: length / 2, axle: wb / 2,
    /** bend is the way's curve: more than 0 to the car's right. */
    set(a: Vehicle, m: Matrix4, bend: number, dt: number) {
      const s = sways.get(a)!;
      if (dt > 0) stepSway(s, size, dt, a.a, 0, a.v * a.v * bend);
      m.toArray(place.array, 16 * n);
      ride.setXYZW(n, a.s, s.y, s.pitch, s.roll);
      glow.setX(n, a.a < BRAKES || a.v < 0.1 ? FULL : DIM);
      PAINTS[Math.floor(a.paint * PAINTS.length)].toArray(tint.array, 3 * n++);
    },
    done() {
      for (const m of meshes) m.count = n;
      place.needsUpdate = tint.needsUpdate = ride.needsUpdate = glow.needsUpdate = true;
      n = 0;
    },
  };
}

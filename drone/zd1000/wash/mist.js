// The jet's mist: the shared volume fluid (shared/jet.js), tuned cold, after Spark wheel's ice.
// Spray shatters at the wall into fine mist; it blows back a little, sinks and thins.
// The box rides along the wall behind the jet; it never jumps.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { snoise, snoiseVec3 } from 'three/addons/tsl/math/curlNoise.js';
import { createJet as createFluid } from '../../../shared/jet.js';

// Box in metres: along the wall, up it, and out from it.
const SIZE = [9, 7, 4];
// The box reaches this far behind the wall.
// The shared volume fades density near every box face.
const WALL = 0.8;
const STEP = 1 / 60;
// Mist outlives the jet this long; then the fluid sleeps.
const LINGER = 5;
// Emitter points in a slab across the fan; the matrix scales its width.
// Each point feeds one cell, so the slab needs many.
const PTS = 1600;

/**
 * @param {import('three/webgpu').WebGPURenderer} renderer
 * @param {import('three').Scene} scene
 * @param {{ sunDir: import('three').Vector3, sunCol: import('three').Color, sky: import('three').Color, touch?: boolean, sceneZ?: () => any }} o
 */
export async function createMist(renderer, scene, { sunDir, sunCol, sky, touch = false, sceneZ }) {
  const cell = touch ? 0.14 : 0.1;
  const grid = SIZE.map(m => Math.round(m / cell));
  const f = createFluid({ THREE, TSL, curl: { snoise, snoiseVec3 }, renderer, grid, size: SIZE, center: [0, 0, 0], pressure: 6, emitMax: PTS });
  const u = f.u;
  // Cold: almost no heat, no flame; the droplets weigh the mist down.
  u.emitDensity.value = 40; u.emitTemperature.value = 0.25; u.emitGain.value = 1;
  u.buoyancy.value = 0; u.weight.value = 0.35;
  u.turbulence.value = 3; u.turbFrequency.value = 4; u.vorticity.value = 4; u.velDamping.value = 0.5;
  u.cooling.value = 2; u.dissipation.value = 0.32;
  u.intensity.value = 0; u.tMax.value = 0.5;
  // The blast throws mist back off the wall; a light breeze carries it along.
  u.wind.value.set(0.25, -0.05, 0.5);
  u.windStrength.value = 2;
  // Pale water mist: bright toward the sun, bluish in the sky light.
  u.smokeTint.value.setRGB(0.92, 0.94, 0.98);
  u.ambient.value.copy(sky).multiplyScalar(0.8);
  u.sunDir.value.copy(sunDir); u.sunCol.value.copy(sunCol).multiplyScalar(2.2);
  u.sunAlbedo.value.setRGB(0.95, 0.96, 0.98); u.sunStep.value = 0.35;
  u.shadowAbsorption.value = 1.4; u.shadowAmbient.value = 0.45; u.asymmetry.value = 0.55;
  u.skyShadow.value = 0.6;
  u.roundFade.value = 0;
  u.lightPos.value.copy(sunDir).multiplyScalar(200);
  const pts = new Float32Array(PTS * 3);
  for (let i = 0; i < PTS; i++) {
    pts[i * 3] = (Math.random() * 2 - 1) * 1.4;
    pts[i * 3 + 1] = (Math.random() - 0.5) * 0.7;
    // Thickest at the wall, thinning out toward the drone.
    pts[i * 3 + 2] = 0.04 + Math.pow(Math.random(), 2) * 1.1;
  }
  f.setEmitters(pts);
  const vol = f.volume({ steps: touch ? 14 : 22, lift: 0, sceneZ });
  vol.mesh.renderOrder = 5;
  vol.mesh.visible = false;
  scene.add(vol.mesh);
  await f.compile();

  // The box centre follows the jet slowly; x and y along the wall, z out from it.
  const at = new THREE.Vector3(15, 10, SIZE[2] / 2 - WALL);
  const M = new THREE.Matrix4(), R = new THREE.Matrix4(), S = new THREE.Matrix4();
  let acc = 0, since = 1e9, t = 0;
  const place = () => {
    u.origin.value.copy(at);
    vol.mesh.position.copy(at);
  };
  place();

  return {
    /**
     * @param {number} dt
     * @param {{ hit: number[], angle: number, half: number } | null} shot
     * @returns {boolean} true while mist hangs in the air
     */
    update(dt, shot) {
      since = shot ? 0 : since + dt;
      const on = since < LINGER;
      vol.mesh.visible = on;
      if (!on) return false;
      if (shot) {
        const k = 1 - Math.exp(-dt / 1.5);
        at.x += (shot.hit[0] - at.x) * k;
        at.y += (shot.hit[1] - 0.8 - at.y) * k;
        place();
        // Emitter space: a unit line across the fan at the hit, on the wall.
        S.makeScale(shot.half, 1, 1);
        R.makeRotationZ(shot.angle);
        M.makeTranslation(shot.hit[0], shot.hit[1], 0).multiply(R).multiply(S);
        u.emitMatrix.value.copy(M);
        u.sourcePosition.value.set(shot.hit[0], shot.hit[1], 0.1);
        // The blast bounces off the wall and pushes the mist back out.
        u.sourceVelocity.value.set(0, -0.3, 2.2);
      }
      u.emitGain.value = shot ? 1 : 0;
      if (!shot) u.sourceVelocity.value.set(0, 0, 0);
      // Fixed steps, at most three a frame, so a slow frame never spirals.
      acc = Math.min(acc + dt, 3 * STEP);
      while (acc >= STEP) { t += STEP; u.time.value = t; f.step(STEP); acc -= STEP; }
      return true;
    },
    clear() { f.clear(); since = 1e9; vol.mesh.visible = false; },
    dispose() { f.dispose(); }
  };
}

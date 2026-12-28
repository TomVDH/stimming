// The light that headlamps throw on the road, as one soft patch before each vehicle (WebGL2).
import { AdditiveBlending, InstancedMesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import type { Matrix4 } from 'three';
import type { Place } from './kit.js';

// The patch in metres: how long, and how wide. It lies this high over the road.
const LONG = 15, WIDE = 7, HIGH = 0.035;
/** set adds the beams of one vehicle for this frame. front is the way from its middle to its lamps, in metres.
 * done draws them. power is 1 at night and 0 by day. */
export interface Beams { set: (m: Matrix4, front: number) => void; done: (power: number) => void }

/** Makes the beams of count vehicles. strength is the knob of vehicles-fx.ts. */
export function makeBeams({ keep, add, dress }: Place, strength: { value: number }, count: number): Beams {
  const power = { value: 0 }, flat = new PlaneGeometry(LONG, WIDE).rotateX(-Math.PI / 2).translate(LONG / 2, HIGH, 0);
  const m = new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uBeam: strength, uPower: power });
    s.vertexShader = 'varying vec2 vAhead;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAhead = position.xz;');
    s.fragmentShader = 'varying vec2 vAhead;\nuniform float uBeam, uPower;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
  // Two lamps, each with a lobe that widens on its way. The lobes dip, so the light ends before the patch does.
  float ahead = vAhead.x, wide = 0.45 + 0.13 * ahead;
  vec2 off = (vec2(vAhead.y) + vec2(-0.6, 0.6)) / wide;
  float beam = dot(exp(-off * off), vec2(0.5)) * smoothstep(0.1, 2.2, ahead) * smoothstep(${LONG.toFixed(1)}, 4.0, ahead);
  outgoingLight = vec3(0.032, 0.028, 0.0215) * beam * uBeam * uPower;
  diffuseColor.a = 1.0;
  #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'headlamp beams';
  dress?.(m, 'pad');
  const mesh = new InstancedMesh(flat, keep(m), count);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  add(mesh);
  let n = 0;
  const { array } = mesh.instanceMatrix;
  return {
    set(at, front) {
      at.toArray(array, 16 * n);
      for (let k = 0; k < 3; k++) array[16 * n + 12 + k] += at.elements[k] * front;
      n++;
    },
    done(p) {
      power.value = p;
      mesh.count = n;
      mesh.visible = p * strength.value > 0.01 && n > 0;
      mesh.instanceMatrix.needsUpdate = true;
      n = 0;
    },
  };
}

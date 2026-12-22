import { SpotLight, Vector3, type Scene } from 'three/webgpu';
import { uniform } from 'three/tsl';
import { ok } from '../color.ts';
import { turnAt } from '../night/traffic.ts';

/** Only the light reaches the frame. */
export function passingLights(scene: Scene) {
  const white = ok(.97, .018, 245);
  const heads = [new SpotLight(white, 0, 29, .49, .83), new SpotLight(white, 0, 29, .49, .83)];
  const tail = new SpotLight(ok(.63, .245, 27), 0, 20, 1.22, .86);
  for (const lamp of [...heads, tail]) scene.add(lamp, lamp.target);

  // The two headlight cones merge in the blowing snow.
  const beams = [heads[0], tail].map(lamp => ({
    at: uniform(new Vector3()), way: uniform(new Vector3()), power: uniform(0),
    color: lamp.color, angle: lamp.angle,
  }));
  function step(t: number, toFront: boolean) {
    const at = turnAt(t, toFront);
    if (!at) {
      heads[0].intensity = heads[1].intensity = tail.intensity = 0;
      beams[0].power.value = beams[1].power.value = 0;
      return;
    }
    const { x, z, dx, dz, white, red } = at;
    for (const [i, lamp] of heads.entries()) {
      const offset = i ? .71 : -.71;
      lamp.position.set(x + dz * offset, .71, z - dx * offset);
      lamp.target.position.set(x + 12 * dx + dz * offset * 2, 2.08, z + 12 * dz - dx * offset * 2);
      lamp.intensity = 175 * white;
    }
    // The rear lamps cast one broad pool towards the kerb.
    tail.position.set(x - dx * 4.2, .8, z - dz * 4.2);
    tail.target.position.set(x - dx * 10 - (toFront ? 0 : 5), .25, z - dz * 10 - (toFront ? 5 : 0));
    tail.intensity = 49 * red;
    beams[0].at.value.set(x, .71, z);
    beams[0].way.value.set(dx, .114, dz).normalize();
    beams[0].power.value = heads[0].intensity * 2;
    beams[1].at.value.copy(tail.position);
    beams[1].way.value.subVectors(tail.target.position, tail.position).normalize();
    beams[1].power.value = tail.intensity;
  }
  return { beams, step };
}

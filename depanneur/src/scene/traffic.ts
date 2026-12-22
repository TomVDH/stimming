import { SpotLight, Vector3, type Scene } from 'three/webgpu';
import { uniform } from 'three/tsl';
import { ok } from '../color.ts';
import { turnAt } from '../night/traffic.ts';
import { SHAPES } from './cars.ts';

/** Only the light reaches the frame. */
export function passingLights(scene: Scene) {
  const white = ok(.97, .012, 235), red = ok(.63, .245, 27);
  const body = SHAPES.tall, rear = body.axles[0];
  // Reuse the same two lights as the rear comes into view.
  const beams = [-.477, .477].map(offset => {
    const lamp = new SpotLight(white, 0, 26, .245, .72);
    scene.add(lamp, lamp.target);
    return {
      lamp, offset, at: uniform(lamp.position), way: uniform(new Vector3()),
      power: uniform(0), color: uniform(lamp.color), edge: uniform(0), core: uniform(0),
    };
  });
  function step(t: number, toFront: boolean) {
    const at = turnAt(t, toFront);
    for (const beam of beams) {
      const { lamp, offset } = beam;
      if (!at) {
        beam.power.value = lamp.intensity = 0;
        continue;
      }
      const { x, z, dx, dz } = at, tail = at.red > 0;
      const along = tail ? -rear : body.long - rear;
      lamp.position.set(x + dx * along + dz * offset, tail ? .76 : .624, z + dz * along - dx * offset);
      // Low beams dip onto the road. The rear washes the kerb.
      const reach = tail ? -6 : 12, spread = tail ? 0 : offset * .44;
      lamp.target.position.copy(lamp.position);
      lamp.target.position.x += dx * reach + dz * spread - (tail && !toFront ? 4 : 0);
      lamp.target.position.z += dz * reach - dx * spread - (tail && toFront ? 4 : 0);
      lamp.target.position.y -= tail ? .54 : .14;
      lamp.color.copy(tail ? red : white);
      lamp.angle = tail ? 1.08 : .245;
      lamp.distance = tail ? 16 : 26;
      lamp.intensity = tail ? 23 * at.red : 145 * at.white;
      beam.way.value.subVectors(lamp.target.position, lamp.position).normalize();
      beam.power.value = lamp.intensity * (tail ? .24 : 2.1);
      beam.edge.value = Math.cos(lamp.angle);
      beam.core.value = Math.cos(lamp.angle * (1 - lamp.penumbra));
    }
  }
  return { beams, step };
}

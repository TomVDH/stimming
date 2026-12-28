// Snow that a gust blows in through the open door. shared/precipfield-tsl.ts draws each flake.
import { AdditiveBlending, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial, PlaneGeometry, type Node } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { makePrecipFieldTSL } from '../../../shared/precipfield-tsl.js';
import { CUT } from '../measures.ts';
import { ok } from '../color.ts';
import { LEVEL, TUBES, rgb } from '../light.ts';

type N = any;
const { attribute, cameraProjectionMatrix, cameraViewMatrix, float, fract, max, min, mix, positionGeometry, select, sin, smoothstep, step, uniform, varying, vec3, vec4 } = TSL as unknown as Record<string, N>;
const COUNT = 2600, S = Math.SQRT1_2;

export interface Gust {
  mesh: Mesh;
  step(dt: number): void;
  /** k: its strength. reach: how far the first flakes are, 0 at the door to 1 at the end. */
  set(k: number, reach: number): void;
}

/** res: the frame in pixels. expo: the shutter in seconds. */
export function createGust(res: N, expo: N): Gust {
  const P: N = makePrecipFieldTSL(TSL), t: N = uniform(0), k: N = uniform(0), reach: N = uniform(0);
  const seed = attribute('aSeed', 'vec3'), more = attribute('aMore', 'vec2');
  // Metres a second are 4.3 times this.
  const pace = more.y.mul(.4).add(.45), u = fract(seed.x.add(t.mul(pace))).toVar(), low = step(.62, more.x);
  /** The way in, in the door's frame: down from the street, wider in the room, some of it along the floor. */
  const at = (a: N): N => {
    const side = seed.y.sub(.5), curl = sin(a.mul(7).add(seed.z.mul(6.3))).mul(a);
    const x = side.mul(.92).add(side.mul(a).mul(2)).add(curl.mul(.16)), z = mix(float(.7), -3.6, a);
    const high = seed.z.mul(2.05).add(.4).sub(a.mul(a).mul(more.x.add(.35))).add(curl.mul(.12)), floor = seed.z.mul(.07).add(.3).add(curl.mul(.03));
    const y = max(mix(high, floor, low), .295);
    return vec3(x.mul(S).add(z.mul(S)).sub(CUT / 2), y, z.sub(x).mul(S).sub(CUT / 2));
  };
  const pv = cameraProjectionMatrix.mul(cameraViewMatrix), c1 = pv.mul(vec4(at(u), 1)).toVar(), c0 = pv.mul(vec4(at(max(u.sub(expo.mul(pace)), 0)), 1)).toVar();
  const gone = c1.w.lessThan(.35).or(c0.w.lessThan(.35)).or(u.greaterThan(reach)).or(k.lessThan(.001));
  const rad = more.x.mul(.0034).add(.0018).mul(res.y).mul(cameraProjectionMatrix.mul(vec4(0, 1, 0, 0)).y).div(c1.w.mul(2)).toVar();
  const w = P.width(rad, P.coc(c1.w, float(2), float(.004), res.y), 9);
  const s = P.streak(P.px(c0, res), P.px(c1, res), w, P.planeCorner(positionGeometry.xy), res, c1.z.div(c1.w));
  const fade = smoothstep(0, .06, u).mul(float(1).sub(smoothstep(.72, 1, u))).mul(smoothstep(.35, .9, c1.w)).mul(k);
  // The tubes light a flake as soon as it is in.
  const lit = rgb(ok(.96, .012, 200), 1).mul(LEVEL.shop).mul(TUBES).mul(smoothstep(.02, .2, u)).add(.2);
  const col = varying(lit.mul(fade).mul(P.spread(rad, s.len, s.w)).mul(3.6), 'vGustC');
  const mat = new MeshBasicNodeMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false });
  mat.vertexNode = select(gone, P.off, s.pos) as Node;
  mat.fragmentNode = vec4(min(col.mul(P.cover(varying(s.q, 'vGustQ'), varying(s.len, 'vGustL'), varying(s.w, 'vGustW'))), 2), 1) as Node;
  const g = new InstancedBufferGeometry(), plane = new PlaneGeometry(1, 1), fill = (n: number) => new InstancedBufferAttribute(Float32Array.from({ length: COUNT * n }, Math.random), n);
  g.index = plane.index;
  g.setAttribute('position', plane.getAttribute('position'));
  g.setAttribute('aSeed', fill(3));
  g.setAttribute('aMore', fill(2));
  g.instanceCount = COUNT;
  const mesh = new Mesh(g, mat);
  mesh.frustumCulled = false;
  return {
    mesh,
    step(dt) { if (mesh.visible) t.value += dt; },
    set(strength, far) { k.value = strength; reach.value = far; mesh.visible = strength > 0; },
  };
}

// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The boil's bubbles: caps of spheres that stand on the soup.
// One instanced dome each. The same look as shadeBubble in index.html.
import {
  Fn, float, vec3, uniform, instancedBufferAttribute, varying, positionGeometry, positionWorld, cameraPosition,
  clamp, mix, smoothstep, max, min, pow, dot, normalize, length, reflect, exp, atan, asin, sin, cos,
} from 'three/tsl';
import { Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, MeshBasicNodeMaterial, SphereGeometry, Vector3 } from 'three/webgpu';
import { NBUB, type Bubble } from '../sim/boil.ts';
import { spikes } from '../spikes.ts';

// The lamp and the soup's own glow, as in soup.ts.
const KEY = new Vector3(-0.12, 0.45, -0.72).normalize();
const KEYCOL = new Vector3(1.2, 1.02, 0.82).multiplyScalar(0.8);
const SOUPK = 0.75 + 0.35 * 0.5;

export function createBubbles() {
  const U = { alb: uniform(new Color(0.3, 0.2, 0.1)), fire: uniform(new Vector3(1, 0.42, 0.12)) };
  const keyDir = vec3(KEY.x, KEY.y, KEY.z), keyCol = vec3(KEYCOL.x, KEYCOL.y, KEYCOL.z);
  // Per bubble: world x, z, foot radius, dome height; and the surface under it.
  const data = new Float32Array(NBUB * 4), foot = new Float32Array(NBUB);
  const aBub = new InstancedBufferAttribute(data, 4), aFoot = new InstancedBufferAttribute(foot, 1);
  aBub.setUsage(DynamicDrawUsage); aFoot.setUsage(DynamicDrawUsage);
  const bub = instancedBufferAttribute(aBub), by = instancedBufferAttribute(aFoot);

  // A unit hemisphere bends onto the cap of a sphere of radius R.
  const r = bub.z, h = bub.w, R = r.mul(r).add(h.mul(h)).div(h.mul(2));
  const g = positionGeometry, sl = length(g.xz);
  const th = atan(sl, g.y).mul(asin(clamp(r.div(R), 0, 1))).div(Math.PI / 2);
  const dir = g.xz.div(max(sl, 1e-5));
  const n = vec3(dir.x.mul(sin(th)), cos(th), dir.y.mul(sin(th)));
  const vN = varying(n);
  // How far up the dome: 0 at the foot, 1 at the crown.
  const vUp = varying(R.mul(cos(th)).sub(R.sub(h)).div(h));

  // The room in the bubble's mirror: a dark sky, the fire low down, the lamp.
  const env = (rv, rough) => {
    const c = mix(vec3(0.04, 0.028, 0.03), vec3(0.008, 0.009, 0.02), smoothstep(-0.1, 0.6, rv.y)).toVar();
    c.addAssign(U.fire.mul(0.1).mul(exp(max(rv.y, 0).mul(-4))));
    c.assign(mix(c, U.fire.mul(0.15), smoothstep(0, -0.4, rv.y)));
    const k = max(dot(rv, keyDir), 0), sh = mix(400, 20, clamp(rough * 3, 0, 1));
    return c.add(keyCol.mul(pow(k, sh).mul(sh).mul(0.06).add(pow(k, 16).mul(0.04))));
  };

  const mat = new MeshBasicNodeMaterial();
  if (spikes.boil) {
    // The centre transmits the local soup colour. The foot stays dark.
    mat.transparent = true;
    mat.depthWrite = false;
    const eye = normalize(cameraPosition.sub(positionWorld));
    const facing = clamp(dot(normalize(vN), eye), 0, 1);
    const light = pow(max(dot(normalize(vN), normalize(keyDir.add(eye))), 0), 54);
    const edge = float(1).sub(smoothstep(0, 0.27, vUp));
    mat.opacityNode = clamp(float(0.17).add(edge.mul(0.47)).add(light).add(facing.oneMinus().mul(0.62)), 0, 1);
  }
  mat.positionNode = vec3(bub.x, by.add(h).sub(R), bub.y).add(n.mul(R));
  mat.colorNode = Fn(() => {
    const nn = normalize(vN), rd = normalize(positionWorld.sub(cameraPosition)), v = rd.negate();
    const nv = max(dot(nn, v), 0), F = pow(float(1).sub(nv), 4).mul(0.97).add(0.03);
    // The skin is soup, thinned and paler at the crown; round, so it catches the lamp.
    const up = clamp(vUp, 0, 1), alb = vec3(U.alb);
    const skin = mix(alb, alb.mul(1.25).add(0.03), up.mul(up));
    const body = skin.mul(keyCol.mul(0.45).mul(max(dot(nn, keyDir), 0)).add(vec3(1, 0.82, 0.62).mul(SOUPK * 0.42)));
    const hv = normalize(keyDir.add(v));
    // The lamp's mirror image is capped, so a small dome does not bloom.
    const col = body.mul(F.oneMinus()).add(min(env(reflect(rd, nn), 0.12), vec3(0.5)).mul(F.add(0.04))).toVar();
    // A soft sheen, not a pinpoint: many bubbles must not read as stars.
    const nh = max(dot(nn, hv), 0);
    col.addAssign(keyCol.mul(pow(nh, 60).mul(0.6).add(pow(nh, 8).mul(0.06))));
    // The foot sits in a thin dark ring.
    return col.mul(float(1).sub(float(1).sub(smoothstep(0, 0.25, up)).mul(0.22)));
  })();

  const geo = new SphereGeometry(1, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const mesh = new InstancedMesh(geo, mat, NBUB);
  if (spikes.boil) mesh.renderOrder = 1;
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.name = 'bubbles';
  return {
    mesh,
    // Each frame: the bubbles in soup units, the soup's radius and surface, its colour.
    // flick: the fire's light, red channel, for the mirror.
    update(bubbles: Bubble[], rs: number, surfY: (wx: number, wz: number) => number, soupColor: Color, flick = 1) {
      const n = Math.min(NBUB, bubbles.length);
      for (let i = 0; i < n; i++) {
        const b = bubbles[i], wx = b.x * rs, wz = b.z * rs;
        data[i * 4] = wx; data[i * 4 + 1] = wz; data[i * 4 + 2] = Math.max(b.r, 1e-3); data[i * 4 + 3] = Math.max(b.h, 1e-4);
        foot[i] = surfY(wx, wz);
      }
      mesh.count = n;
      aBub.needsUpdate = true; aFoot.needsUpdate = true;
      U.alb.value.copy(soupColor);
      U.fire.value.set(flick, 0.42 * flick, 0.12 * flick);
    },
  };
}
export type Bubbles = ReturnType<typeof createBubbles>;

// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The crown cap, the opener, the cap in flight and the cold mist.
// The same as capGeometry(), openerGeometry(), placeCap() and MIST_FS at c1e9e727.
import { Fn, vec2, vec3, vec4, float, uniform, uv, length, smoothstep } from 'three/tsl';
import { AdditiveBlending, BoxGeometry, Group, LatheGeometry, Matrix4, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, PlaneGeometry, Quaternion, Vector2, Vector3, type BufferGeometry, type Texture } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise } from '../shaders/noise.ts';

// A crown cap, 0.6 cm tall about y = 0: a domed top, a round shoulder, a flared skirt.
// The profile runs from the top's middle, over the shoulder, down the skirt and back inside.
const CAP_PROFILE: [number, number][] = [
  [0, 0.3], [0.5, 0.292], [0.82, 0.27], [0.93, 0.235], [0.985, 0.17], [1, 0.08],
  [1.02, -0.06], [1.055, -0.2], [1.075, -0.27], [1.06, -0.3], [1.0, -0.29],
  [0.97, -0.2], [0.95, 0.18], [0, 0.2],
];
export function capGeometry(r: number): BufferGeometry {
  const g = new LatheGeometry(CAP_PROFILE.map(([x, y]) => new Vector2(Math.max(x * r, 0.001), y)), 126);
  // The skirt crimps into 21 rounded flutes; the top stays smooth.
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i), k = Math.min(1, Math.max(0, (0.12 - y) / 0.2));
    if (k <= 0) continue;
    const a = Math.atan2(P.getZ(i), P.getX(i)), s = 1 + 0.07 * k * Math.cos(a * 21);
    P.setXYZ(i, P.getX(i) * s, y, P.getZ(i) * s);
  }
  g.computeVertexNormals();
  return g;
}
// A flat bar opener: the hook at the cap, the handle out to the right, seen side on.
function openerGeometry(): BufferGeometry {
  const bar = new BoxGeometry(7.5, 0.14, 0.95).translate(3.75, 0, 0);
  const hook = new BoxGeometry(0.16, 0.55, 0.95).translate(-0.05, -0.22, 0);
  return mergeGeometries([bar, hook]);
}

export function createCap(env: Texture | null) {
  const capMat = new MeshStandardNodeMaterial({ color: 0xc8102e, metalness: 0.7, roughness: 0.3, envMap: env, envMapIntensity: 1.1 });
  // The cap tilts about its left edge as the opener lifts its right.
  const hinge = new Group();
  const cap = new Mesh(capGeometry(1.5), capMat);
  hinge.add(cap);
  const opener = new Mesh(openerGeometry(), new MeshStandardNodeMaterial({ color: 0x8f959d, metalness: 1, roughness: 0.34, envMap: env, envMapIntensity: 0.8 }));
  // The cap in flight and on the bar: its own matrix, in the room.
  const fly = new Mesh(cap.geometry, capMat);
  fly.matrixAutoUpdate = false;
  fly.visible = false;
  fly.frustumCulled = false;
  // A puff of cold mist from the neck as the cap gives.
  const mistA = uniform(0), mistT = uniform(0);
  const mistMat = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending });
  mistMat.colorNode = Fn(() => {
    const p = uv().mul(2).sub(1);
    const n = noise(p.mul(2.6).add(vec2(0, mistT.mul(-1.8)))).mul(0.6).add(noise(p.mul(5.3).add(vec2(float(1.7), mistT.mul(-2.6)))).mul(0.4));
    const a = smoothstep(1, 0.15, length(p.mul(vec2(1.25, 0.9)))).mul(smoothstep(0.25, 0.75, n)).mul(mistA);
    return vec4(vec3(0.62, 0.64, 0.66).mul(a), 1);
  })();
  const mist = new Mesh(new PlaneGeometry(1, 1), mistMat);
  mist.visible = false;
  mist.frustumCulled = false;
  let r = 1.5;
  const _cm = new Matrix4(), _cs = new Vector3(1, 1, 1), _wv = new Vector3();
  return {
    hinge, cap, opener, fly, mist, capMat,
    // The cap sized to the bottle's mouth, in the beer's cap colour.
    fit(mouthR: number, rgb: number[]) {
      r = mouthR + 0.12;
      cap.geometry.dispose();
      cap.geometry = fly.geometry = capGeometry(r);
      capMat.color.setRGB(rgb[0], rgb[1], rgb[2]);
    },
    // h: the bottle's height. show: the cap and opener ride on the sharp bottle.
    place(o: { capped: boolean; pry: number; swap: number; mist: number; mistP: Vector3; fly: null | { p: Vector3; q: Quaternion } },
      h: number, show: boolean, w2g: Matrix4, camQ: Quaternion, time: number) {
      hinge.visible = opener.visible = show;
      hinge.position.set(-r, h - 0.6, 0);
      cap.position.set(r, 0.3, 0);
      hinge.rotation.z = o.pry * 0.5;
      opener.position.set(r * 0.35, h + 0.05, 0);
      opener.rotation.z = -0.38 + 0.7 * o.pry;
      const f = o.fly;
      fly.visible = !!f;
      if (f) { fly.matrix.copy(w2g).multiply(_cm.compose(f.p, f.q, _cs)); fly.matrixWorldNeedsUpdate = true; }
      mist.visible = o.mist > 0;
      if (o.mist > 0) {
        const k = 1 - o.mist;
        mist.position.copy(o.mistP).add(_wv.set(0, 1.5 + 7 * k, 0)).applyMatrix4(w2g);
        mist.quaternion.copy(camQ);
        mist.scale.setScalar(2.2 + 6 * k);
        mistA.value = o.mist * o.mist * 0.5;
        mistT.value = time;
      }
    },
  };
}

// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The crown cap, the opener, the cap in flight and the cold mist.
import { Fn, vec2, vec3, vec4, float, uniform, uv, smoothstep, sin, abs, exp, clamp, mix, normalize } from 'three/tsl';
import { CustomBlending, OneFactor, OneMinusSrcAlphaFactor, ExtrudeGeometry, Group, LatheGeometry, Path, Shape, Matrix4, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, PlaneGeometry, Quaternion, Vector2, Vector3, type BufferGeometry, type Texture } from 'three/webgpu';
import { fbm } from '../shaders/noise.ts';
import { room } from '../shaders/room.ts';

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
// A bar blade: a flat steel blade with a round hole over the cap.
// The origin is the hole's far edge, which hooks under the skirt; the handle runs out along +x.
function openerGeometry(r: number): BufferGeometry {
  const W = 1.35 * r, L = 9.5, rr = W * 0.9;
  const s = new Shape();
  s.moveTo(-0.45, -W + rr * 0.6);
  s.quadraticCurveTo(-0.45, -W, -0.45 + rr * 0.6, -W);
  s.lineTo(L - rr, -W);
  s.quadraticCurveTo(L, -W, L, -W + rr);
  s.lineTo(L, W - rr);
  s.quadraticCurveTo(L, W, L - rr, W);
  s.lineTo(-0.45 + rr * 0.6, W);
  s.quadraticCurveTo(-0.45, W, -0.45, W - rr * 0.6);
  s.closePath();
  // The hole sits over the cap; its far edge catches under the skirt.
  const hole = new Path();
  hole.absarc(r * 0.95, 0, r * 0.88, 0, Math.PI * 2, true);
  s.holes.push(hole);
  // A thumb slot near the handle's end.
  const slot = new Path();
  slot.absellipse(L - 1.6, 0, 0.5, W * 0.45, 0, Math.PI * 2, true, 0);
  s.holes.push(slot);
  const g = new ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 40 });
  // The blade lies flat: the shape's plane turns into x and z.
  return g.translate(0, 0, -0.08).rotateX(Math.PI / 2);
}

export function createCap(env: Texture | null) {
  const capMat = new MeshStandardNodeMaterial({ color: 0xc8102e, metalness: 0.7, roughness: 0.3, envMap: env, envMapIntensity: 1.1 });
  // The cap tilts about its left edge as the opener lifts its right.
  const hinge = new Group();
  const cap = new Mesh(capGeometry(1.5), capMat);
  hinge.add(cap);
  // Brushed steel.
  const opener = new Mesh(openerGeometry(1.5), new MeshStandardNodeMaterial({ color: 0xb4bac2, metalness: 1, roughness: 0.3, envMap: env, envMapIntensity: 1.0 }));
  // The cap in flight and on the bar: its own matrix, in the room.
  const fly = new Mesh(cap.geometry, capMat);
  fly.matrixAutoUpdate = false;
  fly.visible = false;
  fly.frustumCulled = false;
  // A puff of cold mist from the neck as the cap gives.
  const mistA = uniform(0), mistT = uniform(0);
  // Premultiplied smoke: it veils what is behind it, as the plume card does.
  const mistMat = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor });
  // The wisp in the card: p in [-1, 1]; it leaves the neck at the bottom and curls as it rises.
  const wisp = (p) => {
    const t = mistT;
    const cx = sin(p.y.mul(2.4).add(t.mul(1.7))).mul(0.22).mul(p.y.add(1).mul(0.5));
    const w = p.y.add(1).mul(0.2).add(0.14);
    const shape = smoothstep(w, w.mul(0.25), abs(p.x.sub(cx))).mul(smoothstep(-1, -0.75, p.y)).mul(smoothstep(1, 0.4, p.y));
    return shape.mul(smoothstep(0.3, 0.72, fbm(p.mul(vec2(2.4, 1.7)).add(vec2(0, t.mul(-0.9)))))).mul(mistA);
  };
  /* ---------- K3 lighting: Fire's smoke shading (shared/fire.js, volume()), in the card's plane ---------- */
  const lightAt = (p) => {
    // Three taps toward the lamp, behind and above, a little left.
    const Lg = normalize(vec2(-0.45, 0.9));
    const tau = wisp(p.add(Lg.mul(0.12))).mul(0.2).add(wisp(p.add(Lg.mul(0.3))).mul(0.35)).add(wisp(p.add(Lg.mul(0.6))).mul(0.65)).mul(4.4);
    const beer = exp(tau.negate()), ms = exp(tau.mul(-0.25)).mul(0.5);
    const powder = float(1).sub(exp(tau.mul(-2)));
    return clamp(mix(beer.add(ms), beer.add(ms).mul(powder), 0.59).add(0.5), 0, 1);
  };
  /* ---------- end K3 lighting ---------- */
  mistMat.colorNode = Fn(() => {
    const p = uv().mul(2).sub(1).toVar();
    const d = wisp(p);
    // Cold vapour: the lamp behind gives it a warm rim; the room keeps it a cool grey.
    const col = room.lamp.mul(0.9).mul(lightAt(p)).add(vec3(0.16, 0.17, 0.19));
    const a = float(1).sub(exp(d.mul(-7))).mul(0.8);
    return vec4(col.mul(a), a);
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
      opener.geometry.dispose();
      opener.geometry = openerGeometry(r);
      capMat.color.setRGB(rgb[0], rgb[1], rgb[2]);
    },
    // h: the bottle's height. show: the cap and opener ride on the sharp bottle.
    place(o: { capped: boolean; pry: number; swap: number; beat: number; mist: number; mistP: Vector3; fly: null | { p: Vector3; q: Quaternion } },
      h: number, show: boolean, w2g: Matrix4, camQ: Quaternion, time: number) {
      // After the pop the opener holds its last angle for a moment, then hides.
      const after = !o.capped && o.beat > 0.7 ? 0.9 - o.beat : -1;
      hinge.visible = show;
      opener.visible = show || after >= 0;
      hinge.position.set(-r, h - 0.6, 0);
      cap.position.set(r, 0.3, 0);
      hinge.rotation.z = o.pry * 0.5;
      // The blade lies on the cap's top and turns about the far skirt with the cap.
      opener.position.set(-r * 1.02, h + 0.1 + Math.max(after, 0) * 2, 0);
      opener.rotation.z = after >= 0 ? 0.53 + after * 0.3 : 0.03 + 0.5 * o.pry;
      const f = o.fly;
      fly.visible = !!f;
      if (f) { fly.matrix.copy(w2g).multiply(_cm.compose(f.p, f.q, _cs)); fly.matrixWorldNeedsUpdate = true; }
      mist.visible = o.mist > 0;
      if (o.mist > 0) {
        // The wisp's foot stays at the neck as it grows and drifts up.
        const k = 1 - o.mist, sc = 2.6 + 6 * k;
        mist.position.copy(o.mistP).add(_wv.set(0, sc * 0.34 + 2.5 * k, 0)).applyMatrix4(w2g);
        mist.quaternion.copy(camQ);
        mist.scale.setScalar(sc);
        mistA.value = o.mist * o.mist * 0.5;
        mistT.value = time;
      }
    },
  };
}

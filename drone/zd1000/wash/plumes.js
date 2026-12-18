// Spray plumes on WebGPU: Storm Passage's torn white spray, after shared/splash.js.
// Storm Passage: github.com/heldeneye/storm-passage, MIT. Its mask: shared/tex/spray-mask.jpg.
// The CPU writes one record per plume at birth; the GPU flies it in closed form.
import * as THREE from 'three/webgpu';
import {
  Fn, uv, vec2, vec3, vec4, float, uniform, mix, smoothstep, fract, sin, floor, dot, pow, max, min, exp, sqrt,
  normalize, length, cameraPosition, cameraViewMatrix, instancedBufferAttribute, texture, select
} from 'three/tsl';

const { SpriteNodeMaterial, Sprite, InstancedBufferAttribute, DynamicDrawUsage, NormalBlending, TextureLoader, Texture,
  LinearMipmapLinearFilter, Vector3 } = THREE;

const sh = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)));
const vn = Fn(([p]) => {
  const i = floor(p), f = fract(p), u = f.mul(f).mul(f.mul(-2).add(3));
  return mix(mix(sh(i), sh(i.add(vec2(1, 0))), u.x), mix(sh(i.add(vec2(0, 1))), sh(i.add(vec2(1, 1))), u.x), u.y);
});
// Henyey-Greenstein phase: water scatters the sun forward.
const hg = (c, g) => float(1 - g * g).div(pow(max(c.mul(-2 * g).add(1 + g * g), 1e-4), 1.5)).mul(0.0796);

/**
 * @param {import('three').Scene} scene
 * @param {{ count: number, sunDir: import('three').Vector3, sunCol: import('three').Color, sky: import('three').Color }} o
 */
export function createPlumes(scene, { count, sunDir, sunCol, sky }) {
  // Three records a plume: start and birth; throw and life; size, alpha, angle, windage.
  const recs = [0, 1, 2].map(() => {
    const a = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
    a.setUsage(DynamicDrawUsage);
    return a;
  });
  const [r0, r1, r2] = recs.map(a => instancedBufferAttribute(a));
  const U = {
    time: uniform(0), wind: uniform(new Vector3(0.5, 0.1, 0.25)), gain: uniform(1),
    sun: uniform(sunDir), sunCol: uniform(sunCol), sky: uniform(sky), maskOn: uniform(0)
  };
  // The mask starts empty; the drawn noise stands in until it loads.
  const maskTex = new Texture();
  new TextureLoader().load(new URL('../../../shared/tex/spray-mask.jpg', import.meta.url).href, t => {
    t.minFilter = LinearMipmapLinearFilter;
    maskTex.copy(t);
    maskTex.needsUpdate = true;
    U.maskOn.value = 1;
  });

  const m = new SpriteNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: NormalBlending });
  const age = U.time.sub(r0.w), life = r1.w, prog = age.div(max(life, 1e-3));
  const alive = age.greaterThanEqual(0).and(prog.lessThan(1));
  const windage = r2.w;
  // The air brakes the throw; the wind takes over what the throw loses.
  const drag = windage.mul(1.32).add(0.16);
  const flown = float(1).sub(exp(age.mul(drag).negate())).div(drag);
  // A light plume floats; a heavy one falls.
  const p = r0.xyz.add(r1.xyz.mul(flown)).add(U.wind.mul(age.sub(flown)))
    .sub(vec3(0, float(4.905).sub(windage.mul(1.68)).mul(age).mul(age), 0));
  m.positionNode = p;
  // A plume swells as it spreads, and thins as it swells.
  m.scaleNode = select(alive, r2.x.mul(sqrt(prog).mul(1.06).add(0.46)), float(0));
  const dist = length(p.sub(cameraPosition));
  const fade = r2.y.mul(float(1).sub(smoothstep(0.29, 1, prog))).mul(smoothstep(0, 0.074, prog)).mul(prog.mul(-0.62).add(1))
    .mul(smoothstep(1.25, 3.4, dist));
  const seed = fract(sin(r2.z.mul(165.31)).mul(17.234));
  // White water in its own shade, brighter as it rises, with forward scatter of the sun.
  const rd = normalize(p.sub(cameraPosition));
  const bright = smoothstep(0.3, 5, p.y).mul(0.25).add(0.62).add(windage.mul(0.2)).mul(seed.mul(0.6).add(0.7));
  m.colorNode = U.sky.mul(bright).add(U.sunCol.mul(hg(rd.dot(U.sun), 0.6)).mul(4).mul(windage.mul(0.6).add(0.4)));
  // The mask leans with the plume's motion on screen, and mirrors with it.
  const proj = cameraViewMatrix.mul(vec4(r1.x, 0, r1.z, 0)).xyz;
  const ang = r2.z.add(proj.x.sign().mul(0.24)).sub(prog.mul(0.32));
  const ca = ang.cos(), sa = ang.sin(), mir = select(proj.x.lessThan(0), float(-1), float(1));
  const q0 = uv().sub(0.5);
  const q = vec2(q0.x.mul(mir), q0.y);
  const qr = vec2(ca.mul(q.x).sub(sa.mul(q.y)), sa.mul(q.x).add(ca.mul(q.y)));
  // Torn spray: warped noise, thick at the core and ragged at the rim.
  const s = qr.mul(vec2(3.2, 7.5)).add(vec2(ca, sa).mul(9));
  const w = vec2(vn(s.add(3.1)), vn(s.sub(5.7))).sub(0.5);
  const n = vn(s.add(w.mul(2.2))).mul(0.55).add(vn(s.mul(2.3).add(w.mul(3)).add(7)).mul(0.3)).add(vn(s.mul(5.1).sub(2)).mul(0.15));
  const r = length(qr.add(w.mul(0.12)));
  const drawn = smoothstep(0.5, 0.12, r).mul(smoothstep(0.3, 0.75, n.add(smoothstep(0.35, 0, r).mul(0.35))));
  const mk = texture(maskTex, qr.add(0.5)).r;
  const shape = select(U.maskOn.greaterThan(0.5), mk.mul(mk.mul(4.21).add(0.29)).mul(float(1).sub(smoothstep(0.39, 0.5, length(q0)))),
    drawn.mul(drawn.mul(2.4).add(0.29)));
  m.opacityNode = min(0.88, fade.mul(shape).mul(0.39).mul(U.gain));

  const sprite = new Sprite(m);
  sprite.count = count;
  sprite.frustumCulled = false;
  sprite.renderOrder = 6;
  scene.add(sprite);

  let cursor = 0, last = -1e9, maxLife = 0;
  return {
    U,
    /** Start, birth time in s, throw in m/s, life in s, size in m, alpha, mask angle, windage. */
    emit(x, y, z, t, vx, vy, vz, lifeS, size, alpha, angle, wind) {
      const i = cursor * 4, [a0, a1, a2] = recs.map(a => a.array);
      a0[i] = x; a0[i + 1] = y; a0[i + 2] = z; a0[i + 3] = t;
      a1[i] = vx; a1[i + 1] = vy; a1[i + 2] = vz; a1[i + 3] = lifeS;
      a2[i] = size; a2[i + 1] = alpha; a2[i + 2] = angle; a2[i + 3] = wind;
      cursor = (cursor + 1) % count;
      last = t; maxLife = Math.max(maxLife, lifeS);
      recs.forEach(a => { a.needsUpdate = true; });
    },
    /** @returns {boolean} true while a plume hangs in the air */
    update(t) {
      U.time.value = t;
      const live = t - last < maxLife;
      sprite.visible = live;
      return live;
    },
    clear() {
      recs.forEach(a => { a.array.fill(0); a.needsUpdate = true; });
      last = -1e9;
      sprite.visible = false;
    }
  };
}

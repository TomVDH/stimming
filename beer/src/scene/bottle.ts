// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The bottle: brown glass lit from behind, the beer inside, the labels, the painted cap.
// The same as BOTTLE_FS in beer/room.js and the bottle in beer/index.html at c1e9e727.
import { Fn, If, vec2, vec3, vec4, float, uniform, texture, uv, positionWorld, normalWorldGeometry, cameraPosition, normalize, dot, max, pow, abs, smoothstep, fract, reflect, mix } from 'three/tsl';
import { CanvasTexture, DoubleSide, LatheGeometry, Mesh, MeshBasicNodeMaterial, NoColorSpace, Vector2, Vector3, Vector4 } from 'three/webgpu';
import { room, lampAt, studio, toW, KEY_DIR } from '../shaders/room.ts';
import { labCanvas } from './label.ts';
import type { Outline } from '../sim/vessel.ts';

export function createBottle() {
  const labTex = new CanvasTexture(labCanvas);
  labTex.colorSpace = NoColorSpace;
  labTex.anisotropy = 8;
  const u = {
    // Body label v0, v1; neck label v0, v1 (bottle cm).
    lab: uniform(new Vector4()), bh: uniform(20), bLevel: uniform(0), painted: uniform(0), alpha: uniform(1), alphaFront: uniform(0),
    cap: uniform(new Vector3(0.5, 0.5, 0.5)), capOn: uniform(1),
    tintB: uniform(new Vector3()), paint: uniform(new Vector3()), beerCol: uniform(new Vector3()),
  };
  // alpha: the out-of-focus bottle fades as the sharp one comes in.
  const makeMat = (alpha) => { const m = new MeshBasicNodeMaterial({ side: DoubleSide, transparent: true }); m.colorNode = colorFn(alpha); return m; };
  const colorFn = (alpha) => Fn(() => {
    const vW = positionWorld;
    // The geometry's normal, not turned for the back face, as in the GLSL.
    const n = normalWorldGeometry, v = normalize(cameraPosition.sub(vW));
    // Shared values are variables before any branch: a branch must not own them.
    const y = uv().y.mul(u.bh).toVar(), uu = fract(uv().x.add(0.5)).toVar();
    const nv = max(dot(n, v), 0);
    const F = pow(float(1).sub(nv), 5).mul(0.96).add(0.04).toVar();
    const bw = toW(vW);
    const back = lampAt(vec2(bw.x.mul(1.8).sub(6), bw.y.mul(1.6)));
    // d: height over the beer's level, in world cm; the level line has a soft edge.
    const d = bw.y.sub(u.bLevel).toVar();
    const inBeer = smoothstep(0.06, -0.06, d).toVar();
    // Empty brown glass is dark; the beer glows amber where the lamp shines through it.
    const glassOnly = back.mul(u.tintB).mul(0.45);
    const thin = pow(float(1).sub(nv), 1.5);
    // The beer is seen through brown glass: deep amber, brightest at the thin edges.
    const glow = back.mul(u.tintB.sqrt()).mul(u.beerCol).mul(thin.mul(1.1).add(0.45));
    const body = mix(glassOnly, glow, inBeer).mul(float(1).sub(pow(float(1).sub(nv), 2).mul(0.6))).toVar();
    // Subsurface: the lamp soaks through the beer.
    body.addAssign(room.lamp.mul(u.tintB).mul(u.beerCol).mul(0.12).mul(inBeer).mul(nv.mul(0.5).add(0.5)));
    // The surface: a thin cream band of foam, then a bright meniscus line.
    const foam = smoothstep(-0.32, -0.12, d).mul(smoothstep(0.02, -0.04, d));
    body.assign(mix(body, room.lamp.mul(u.tintB.sqrt()).mul(0.22).mul(nv.mul(0.6).add(0.4)), foam.mul(0.5)));
    body.addAssign(room.lamp.mul(u.beerCol.add(0.25)).mul(u.tintB.sqrt()).mul(0.3).mul(smoothstep(0.08, 0, abs(d))));
    If(u.painted.greaterThan(0.5), () => { body.assign(u.paint.mul(max(dot(n, normalize(KEY_DIR)), 0).mul(0.5).add(0.05))); });
    const rv = reflect(v.negate(), n).toVar();
    const c = body.add(studio(vW, rv).mul(F)).toVar();
    const lab = vec4(0).toVar();
    If(y.greaterThan(u.lab.x).and(y.lessThan(u.lab.y)), () => { lab.assign(texture(labTex, vec2(uu, y.sub(u.lab.x).div(u.lab.y.sub(u.lab.x)).mul(0.7)))); });
    If(y.greaterThan(u.lab.z).and(y.lessThan(u.lab.w)), () => { lab.assign(texture(labTex, vec2(uu, y.sub(u.lab.z).div(u.lab.w.sub(u.lab.z)).mul(0.26).add(0.74)))); });
    If(lab.a.greaterThan(0.5), () => {
      const diff = max(dot(n, normalize(KEY_DIR)), 0);
      c.assign(pow(lab.rgb, vec3(2.2)).mul(diff.mul(0.55).add(0.03)).add(room.lamp.mul(pow(float(1).sub(nv), 3)).mul(0.3)).add(studio(vW, rv).mul(0.04)));
    });
    // The crown cap: lacquered metal. It shows only on a capped bottle at rest.
    If(u.capOn.greaterThan(0.5).and(y.greaterThan(u.bh.sub(0.62))), () => {
      const diff = max(dot(n, normalize(KEY_DIR)), 0);
      c.assign(u.cap.mul(diff.mul(0.5).add(0.06)).add(studio(vW, rv).mul(F.mul(0.6).add(0.15)).mul(mix(vec3(1), u.cap, 0.6))));
    });
    return vec4(c, alpha);
  })();
  const mesh = new Mesh(new LatheGeometry([new Vector2(1, 0), new Vector2(1, 1)], 96), makeMat(u.alpha));
  mesh.matrixAutoUpdate = false;
  mesh.frustumCulled = false;
  // The lifted bottle near the focal plane draws sharp: over the room the beer refracts,
  // and again after the glass, where no glass stands in front of it.
  const sharpMat = makeMat(u.alphaFront);
  const sharp = new Mesh(mesh.geometry, sharpMat);
  const front = new Mesh(mesh.geometry, sharpMat);
  for (const m of [sharp, front]) { m.matrixAutoUpdate = false; m.frustumCulled = false; }
  front.renderOrder = 5;
  return {
    mesh, sharp, front, u, labTex,
    shape(outline: Outline) {
      mesh.geometry.dispose();
      mesh.geometry = sharp.geometry = front.geometry = new LatheGeometry(outline.map(([y, r]) => new Vector2(Math.max(r, 0.001), y)), 96);
    },
    place(matrix: import('three/webgpu').Matrix4) {
      for (const m of [mesh, sharp, front]) { m.matrix.copy(matrix); m.matrixWorldNeedsUpdate = true; }
    },
  };
}

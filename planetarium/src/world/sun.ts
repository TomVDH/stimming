// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The Sun: a true-size disc in the scene, and Star Chart's lens flare over the frame.
// K: Star Chart's lensFlare and shared/flare.js (after Buoy Business), ported to TSL.
// Its size and glare follow the world's distance; the world and its air cover it.
// The disc stands far behind the world, so the depth test hides it.
import { AdditiveBlending, CustomBlending, Group, Matrix4, Mesh, MeshBasicNodeMaterial, OneFactor, OneMinusDstColorFactor, PlaneGeometry, Vector3, ZeroFactor, type Object3D, type PerspectiveCamera } from 'three/webgpu';
import { Fn, abs, dot, exp, float, fwidth, length, max, min, mix, positionGeometry, sRGBTransferEOTF, screenSize, screenUV, smoothstep, sqrt, uniform, uv as uvOf, vec2, vec3, vec4 } from 'three/tsl';
import { reachTan } from '../../../shared/star/rim.js';
import { gainOf, glareOf, sunAngle, sunLight } from './sunmath.ts';
import { RG } from './airtables.ts';
import { hue as starHue, starAngle, starAu, type Star } from './stars.ts';
import { makeStarFace } from './star/surface.ts';

// Star Chart's gains: orb, streak, ghosts.
const SL = [0.32, 0.55, 0.18];
// Buoy Business: streak thinness and length.
const THIN = 209, LEN = 0.22;
// The Sun's light in the lens: white with a warm cast.
const WARM = vec3(1, 0.93, 0.82), ORANGE = vec3(1, 0.42, 0.1);
const ONE = [1, 1, 1];
// A far star's glare and gain stop here: its disc, not its flare, fills the sky.
const GLARE_MAX = 0.12, GAIN_MAX = 1.2;
// A far star's disc dims toward its edge; the Sun's is too small to show it.
const LIMB = 0.6;

// One ghost: a soft disc of radius r at a frame point.
const ghost = (uv, at, asp, r) => { const g = uv.sub(at).mul(vec2(asp, 1)); return exp(dot(g, g).div(-(r * r))); };
// An aperture ghost: a soft disc with a brighter rim.
const ring = (uv, at, asp, r) => max(ghost(uv, at, asp, r).sub(ghost(uv, at, asp, r * 0.7).mul(0.55)), 0);

export type SunAir = { through(rKm: number): [number, number, number] } | null;
export type Sun = ReturnType<typeof makeSun>;

// The disc's distance from the eye, in world radii; the camera sees to 2000.
const DIST = 1500;

// H gives the frame's height in device pixels.
export function makeSun(sunDir: Vector3, H: () => number) {
  // src is the Sun on the frame, 0 to 1 from the top left.
  // disc and glare are radii in frame heights.
  const src = uniform(new Vector3()), glare = uniform(0.05), gain = uniform(1), light = uniform(new Vector3(1, 1, 1)), tint = uniform(new Vector3(1, 1, 1)), limb = uniform(0);
  const shade = Fn(() => {
    const s = src.xy, asp = screenSize.x.div(screenSize.y), uv = screenUV;
    const d = uv.sub(s).mul(vec2(asp, 1)).toVar(), r = length(d).toVar();
    // The eye's bloom: a round glow on the core.
    const glow = exp(r.negate().div(glare.mul(1.6))).mul(0.8);
    // The orb spans about twice the glare, squashed sideways.
    const orb = exp(length(vec2(d.x.mul(0.6), d.y)).negate().div(glare.mul(2.2)));
    // The streak reaches farther as the glare grows, and ends inside the frame.
    const grow = min(glare.mul(0.9), 0.35);
    const len = grow.mul(2).add(1).mul(LEN * 3.6), reach = grow.add(0.62);
    const ay = abs(d.y);
    const line = exp(ay.mul(-THIN)).add(exp(ay.mul(-THIN * 0.08)).mul(0.3))
      .mul(exp(abs(d.x).negate().div(len))).mul(float(1).sub(smoothstep(reach.mul(0.45), reach, abs(d.x))));
    // Ghosts lie on the line through the frame's centre; near it, a little off axis.
    const c0 = vec2(0.5).sub(s);
    const toC = mix(vec2(-0.16, 0.11), c0, smoothstep(0, 0.15, length(c0)));
    const gh = ring(uv, s.add(toC.mul(0.7)), asp, 0.04).mul(0.9).add(ring(uv, s.add(toC.mul(2.2)), asp, 0.13).mul(0.5));
    const gc = ring(uv, s.add(toC.mul(1.4)), asp, 0.08).mul(0.7).add(ghost(uv, s.sub(toC.mul(0.45)), asp, 0.025).mul(0.4));
    const lens = mix(WARM, vec3(1), 0.45).mul(orb.mul(SL[0] * 0.5))
      .add(WARM.mul(line.mul(SL[1])))
      .add(mix(WARM, WARM.mul(ORANGE), 0.4).mul(gh).add(mix(WARM.zyx, vec3(0.6, 0.9, 0.8), 0.5).mul(gc)).mul(SL[2]));
    const fl = WARM.mul(glow).add(lens.mul(1.6)).mul(gain).mul(light);
    // Star Chart's values are display values; three encodes the output, so decode first.
    return vec4(sRGBTransferEOTF(min(fl, 1)), 1);
  });
  const material = new MeshBasicNodeMaterial({ transparent: true, depthTest: false, depthWrite: false });
  material.vertexNode = vec4(positionGeometry.xy, 0, 1);
  material.colorNode = shade();
  // Screen blend: the flare washes the frame instead of clipping it.
  Object.assign(material, { blending: CustomBlending, blendSrc: OneMinusDstColorFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor });
  const geometry = new PlaneGeometry(2, 2);
  const flare = new Mesh(geometry, material);
  flare.frustumCulled = false;
  flare.renderOrder = 10;

  // The disc: a white core with an edge one pixel soft, tinted by the air.
  const dm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending });
  const q = length(uvOf().mul(2).sub(1));
  const w = fwidth(q);
  const dim = float(1).sub(limb.mul(float(1).sub(sqrt(max(float(1).sub(q.mul(q)), 0)))));
  dm.colorNode = vec4(tint.mul(dim).mul(float(1).sub(smoothstep(w.negate().add(1), 1, q))), 1);
  // A far star's disc takes Star Chart's face (bean stimming-m52e).
  const face = makeStarFace();
  const disc = new Mesh(geometry, dm);
  disc.frustumCulled = false;
  const mesh = new Group();
  mesh.add(disc, flare);

  const p = new Vector3(), fwd = new Vector3(), c = new Vector3(), s = new Vector3(), inv = new Matrix4();
  // Places the Sun for this frame; k is the Dev flare strength.
  // star: a far world's own star, null for the Sun; au is the distance from it.
  function update(camera: PerspectiveCamera, world: Object3D, au: number, air: SunAir, k: number, star: Star | null = null) {
    const a = star ? starAngle(star, au) : sunAngle(au);
    const h = star ? starHue(star.tK) : ONE, d = star ? starAu(star, au) : au;
    camera.getWorldDirection(fwd);
    p.copy(camera.position).addScaledVector(sunDir, 1000).project(camera);
    const x = p.x * 0.5 + 0.5, y = 0.5 - p.y * 0.5, asp = camera.aspect;
    // Off the frame by more than a quarter height, the flare is gone.
    const off = Math.hypot(Math.max(0, Math.abs(x - 0.5) - 0.5) * asp, Math.max(0, Math.abs(y - 0.5) - 0.5));
    const fade = 1 - Math.min(1, off / 0.25);
    // The world's own space, where it is a unit sphere.
    world.updateWorldMatrix(true, false);
    inv.copy(world.matrixWorld).invert();
    c.copy(camera.position).applyMatrix4(inv);
    s.copy(sunDir).transformDirection(inv);
    const L = sunLight([c.x, c.y, c.z], [s.x, s.y, s.z], a, air ? r => air.through(r * RG) : () => ONE);
    // A far star's disc and corona span tens of degrees: it stays while any of it can reach the frame.
    // Tom, 2026-12-07: on far worlds the star vanished as its centre crested out of view (stimming-3glm).
    const edge = star ? Math.atan(reachTan(Math.sin(a), star.rSun)) + Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.hypot(1, asp)) : 0;
    const near = star ? Math.acos(Math.max(-1, Math.min(1, fwd.dot(sunDir)))) < edge : fwd.dot(sunDir) > 0 && fade > 0;
    mesh.visible = near && k > 0;
    if (!mesh.visible) return;
    // The disc stands DIST away, past every world; never under 1.5 pixels.
    const px = 2 * DIST * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, H());
    disc.position.copy(camera.position).addScaledVector(sunDir, DIST);
    disc.material = star ? face.material : dm;
    // A far star's billboard reaches past the limb, out to its corona.
    let reach = Math.tan(a);
    if (star) {
      // The face stands square to its own sight line, so it maps the sphere exactly.
      disc.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      disc.lookAt(camera.position);
      reach = face.update(star, au, disc.quaternion, world, sunDir);
    } else disc.quaternion.copy(camera.quaternion);
    disc.scale.setScalar(Math.max(DIST * reach, 1.5 * px));
    const top = Math.max(L[0], L[1], L[2], 1e-6);
    tint.value.set(h[0] * L[0] / top, h[1] * L[1] / top, h[2] * L[2] / top);
    limb.value = star ? LIMB : 0;
    flare.visible = top > 1e-4;
    src.value.set(x, y, 0);
    glare.value = star ? Math.min(glareOf(d), GLARE_MAX) : glareOf(au);
    gain.value = (star ? Math.min(gainOf(d), GAIN_MAX) : gainOf(au)) * k * fade;
    light.value.set(h[0] * L[0], h[1] * L[1], h[2] * L[2]);
  }

  // u is for QA.
  return { mesh, update, u: { src, glare, gain, light, tint, limb, face: face.u }, dispose: () => { material.dispose(); dm.dispose(); face.dispose(); geometry.dispose(); } };
}

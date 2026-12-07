// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The edge of what we can see: the observable universe as a ball, seen from outside.
// Inside, the web is a fine foam; the skin is the first light, limb-bright.
// The ball is drawn analytically; the mesh only covers the pixels.
import { float, vec2, vec3, vec4, uniform, texture3D, positionWorld, cameraPosition, cameraViewMatrix, sqrt, max, clamp, dot, mix, length } from 'three/tsl';
import { AdditiveBlending, FrontSide, Mesh, MeshBasicNodeMaterial, SphereGeometry } from 'three/webgpu';
import type { Data3DTexture } from 'three/webgpu';

// The skin's depth, as a part of the radius.
export const SKIN = 0.015;
// Foam cells across one radius: the B channel holds 16 a tile.
export const FOAM = 60 / 16;

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };

// The skin's colour: in the hall of mirrors one side runs warm, as the real dipole does.
// d: the pixel's way from the centre on screen; axis: the warm side; k: 0 to 1.
export const dipole = (d, axis, k) => {
  const dd = dot(d, axis).mul(k);
  return mix(vec3(1.0, 0.62, 0.32), vec3(0.7, 0.68, 0.95), dd.mul(-0.35).add(0.35).mul(k)).mul(dd.mul(0.55).add(1));
};
// A screen direction with no NaN at the centre.
export const unit = (v) => v.div(max(length(v), 1e-4));

export type Edge = { mesh: Mesh; U: Record<string, { value: number }> };

// R: the ball's radius in Mpc, centred on the web's origin.
export function createEdge(R: number, noise: Data3DTexture): Edge {
  // dip: the warm side, 0 until the hall of mirrors. skin: the skin alone, once the eye is outside.
  const U = { fade: uniform(0), dip: uniform(0), skin: uniform(0) };
  const ro = cameraPosition, rd = positionWorld.sub(cameraPosition).normalize();
  // The ray's nearest approach to the centre, squared.
  const tc = dot(ro, rd).negate(), b2 = max(dot(ro, ro).sub(tc.mul(tc)), 0);
  const half = sqrt(max(float(R * R).sub(b2), 0));
  const Ri = R * (1 - SKIN), halfI = sqrt(max(float(Ri * Ri).sub(b2), 0));
  // The foam: three looks through the ball, so it reads as depth, not a skin.
  const foamAt = (k: number) => {
    const p = ro.add(rd.mul(tc.add(half.mul(k)))).div(R).mul(FOAM);
    return sstep(0.36, 0.6, texture3D(noise, p).level(0).b);
  };
  const foam = foamAt(-0.66).add(foamAt(0)).add(foamAt(0.66)).div(3);
  // The web's even glow, deepest through the middle, with its threads on top.
  const fill = half.div(R);
  const web = vec3(0.62, 0.58, 0.86).mul(fill.mul(0.014).add(foam.mul(fill).mul(0.05)));
  // The first light: a thin shell, so the limb glows brighter than the face.
  const shell = half.sub(halfI).div(R * SKIN);
  const front = ro.add(rd.mul(tc.sub(half))).div(R).mul(1.6);
  const mottle = texture3D(noise, front).level(0).a.mul(0.6).add(0.7);
  const onScreen = unit(cameraViewMatrix.mul(vec4(front, 0)).xy);
  const skin = dipole(onScreen, vec2(1, 0), U.dip).mul(shell.mul(mottle).mul(0.018));

  const mat = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: FrontSide, blending: AdditiveBlending });
  mat.colorNode = vec4(web.mul(U.fade).add(skin.mul(max(U.fade, U.skin))), 1);
  // Facets sit inside the true sphere, so the mesh runs a little larger.
  const mesh = new Mesh(new SphereGeometry(R * 1.01, 96, 48), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return { mesh, U };
}

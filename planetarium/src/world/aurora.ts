// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Earth's aurora: curtains of light on the ovals round the magnetic poles.
// A shell ray-marches them in the globe's own space; units are km.
// The curtains' noise varies only with the bearing round the magnetic axis.
// A strip per hemisphere holds it, drawn once a render; each step reads it.
import { AdditiveBlending, HalfFloatType, Mesh, MeshBasicNodeMaterial, NodeMaterial, NodeUpdateType, QuadMesh, RenderTarget, RendererUtils, RepeatWrapping, SphereGeometry, TempNode, type Vector3 } from 'three/webgpu';
import { Discard, Fn, Loop, abs, acos, atan, cameraPosition, context, cos, dot, exp, float, interleavedGradientNoise, length, max, min, mix, modelWorldMatrixInverse, mx_noise_float, normalize, passTexture, positionLocal, pow, screenCoordinate, sin, smoothstep, sqrt, step, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { RG } from './airtables.ts';

// The curtains' base and top, in km above the ground.
const LOW = 95, TOP = 330, RA = RG + TOP;
// Samples per ray.
const N = 56;
const D = Math.PI / 180;
// The geomagnetic north pole, IGRF-14 for 2025: 80.8 N, 72.6 W.
const PLAT = 80.8 * D, PLON = -72.6 * D;
const POLE = [Math.cos(PLON) * Math.cos(PLAT), Math.sin(PLAT), -Math.sin(PLON) * Math.cos(PLAT)];
// Two axes square to the magnetic axis: the bearing's zero and its quarter turn.
const A1 = (() => { const [, y, z] = POLE, l = Math.hypot(z, y); return [0, z / l, -y / l]; })();
const A2 = [POLE[1] * A1[2] - POLE[2] * A1[1], POLE[2] * A1[0] - POLE[0] * A1[2], POLE[0] * A1[1] - POLE[1] * A1[0]];
// Texels round the oval: about 14 to each cell of the finest noise, the rays.
const W = 8192;
// Oxygen green (557.7 nm), oxygen red (630 nm), nitrogen violet (427.8 nm), in linear light.
const GREEN = [0.03, 1, 0.12], RED = [1, 0.02, 0.03], VIOLET = [0.18, 0.02, 1];

// A gaussian of x over w; pow() is undefined on a negative base.
const bell = (x, w) => { const u = x.div(w); return exp(u.mul(u).negate()); };

// Near and far hits on a sphere at the origin; ok is 1 on a hit.
const sphere = (o, d, r) => {
  const b = dot(o, d), h = b.mul(b).sub(dot(o, o).sub(r * r));
  const s = sqrt(max(h, 0));
  return { near: b.negate().sub(s), far: b.negate().add(s), ok: step(0, h) };
};

// The noise at a bearing: the fold in radians, the rays' gain, the base's waver in km.
// s is the bearing's unit vector, offset by 7 in y on the north side.
const pattern = (s, time) => {
  // Big folds drift slowly; small ripples run faster.
  const fold = mx_noise_float(s.mul(4).add(vec3(time.mul(0.02), 0, 0))).mul(2.4 * D)
    .add(mx_noise_float(s.mul(8).add(vec3(0, time.mul(0.07), 0))).mul(0.4 * D))
    .add(mx_noise_float(s.mul(30).add(vec3(time.mul(0.15), 0, 0))).mul(0.25 * D));
  const rays = pow(max(mx_noise_float(s.mul(90).add(vec3(0, 0, time.mul(0.15)))).mul(0.5).add(0.5), 0), 4).mul(2.4).add(0.25);
  return vec4(fold, rays, mx_noise_float(s.mul(30)).mul(8), 1);
};

// Cloning a pass texture drops its uv: set the level in place.
const read = (t, at) => { const s = t.sample(at); s.levelNode = float(0); return s; };

const quad = new QuadMesh();
let saved;
const strip = () => {
  const t = new RenderTarget(W, 1, { depthBuffer: false, type: HalfFloatType, generateMipmaps: false });
  t.texture.wrapS = RepeatWrapping;
  return t;
};

// Draws the two strips before the shell that reads them.
class Strips extends TempNode {
  static get type() { return 'AuroraStripsNode'; }

  constructor(time) {
    super('vec4');
    this.time = time;
    this.rts = [strip(), strip()];
    this.south = passTexture(this, this.rts[0].texture);
    this.north = passTexture(this, this.rts[1].texture);
    this.mats = null;
    // Once per render: a frame drawn while the clock sleeps still bakes.
    this.updateBeforeType = NodeUpdateType.RENDER;
  }

  updateBefore(frame) {
    const r = frame.renderer;
    saved = RendererUtils.resetRendererState(r, saved);
    for (let k = 0; k < 2; k++) { r.setRenderTarget(this.rts[k]); quad.material = this.mats[k]; quad.render(r); }
    RendererUtils.restoreRendererState(r, saved);
  }

  setup(builder) {
    if (!this.mats) {
      const ctx = context(builder.getSharedContext());
      // The texel's bearing round the magnetic axis, from -pi to pi.
      const b = uv().x.sub(0.5).mul(2 * Math.PI);
      const q = vec3(...A1).mul(cos(b)).add(vec3(...A2).mul(sin(b)));
      this.mats = [0, 7].map(y => { const m = new NodeMaterial(); m.contextNode = ctx; m.fragmentNode = pattern(q.add(vec3(0, y, 0)), this.time); return m; });
    }
    return this.north;
  }

  dispose() { for (const t of this.rts) t.dispose(); for (const m of this.mats ?? []) m.dispose(); super.dispose(); }
}

export type Aurora = { mesh: Mesh; strength: { value: number }; time: { value: number }; dispose(): void };

export function makeAurora(sunDir: Vector3): Aurora {
  const strength = uniform(1), time = uniform(0);
  const strips = new Strips(time);
  const sun = normalize(modelWorldMatrixInverse.mul(vec4(uniform(sunDir), 0)).xyz);
  const eye = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz.mul(RG);
  const M = vec3(...POLE);
  // The Sun's side in the magnetic equator plane: magnetic noon.
  const noon = normalize(sun.sub(M.mul(dot(sun, M))));

  // Colatitude from the nearer magnetic pole, in radians.
  const colat = n => acos(min(abs(dot(n, M)), 1));

  // The light a point gives off, per km of path.
  const glow = p => {
    const r = length(p), n = p.div(r), z = dot(n, M);
    // Round the oval without a seam: the point's bearing from the magnetic axis.
    const q = normalize(n.sub(M.mul(z)));
    // The bearing as a place on the strip, from 0 to 1.
    const at = vec2(atan(dot(q, vec3(...A2)), dot(q, vec3(...A1))).div(2 * Math.PI).add(0.5), 0.5);
    // The south's curtains differ from the north's: each side has its strip.
    const k = mix(read(strips.south, at), read(strips.north, at), step(0, z));
    const c = dot(q, noon);
    // The oval sits 15 degrees from the pole at noon, 23 at midnight.
    const oval = float(19 * D).sub(c.mul(4 * D));
    const d = colat(n).sub(oval).sub(k.x);
    // A thin bright sheet in a softer glow, a fainter arc poleward, a faint diffuse band.
    const arc = bell(d, 0.18 * D).add(bell(d, 0.9 * D).mul(0.35)).add(bell(d.add(2.2 * D), 0.3 * D).mul(0.4));
    const band = bell(d, 4 * D).mul(0.1);
    // Rays: bright streaks along the field lines.
    const rays = k.y;
    // Brightest near magnetic midnight.
    const night = smoothstep(0.4, -0.8, c).mul(0.65).add(0.35);
    // The base wavers between about 100 and 120 km.
    const above = r.sub(RG + LOW + 15).sub(k.z);
    const green = smoothstep(-4, 3, above).mul(exp(max(above, 0).div(-38)));
    const red = smoothstep(60, 160, above).mul(exp(max(above.sub(160), 0).div(-90))).mul(0.22);
    const violet = bell(above.add(2), Math.sqrt(30)).mul(0.35);
    const colour = vec3(...GREEN).mul(green).add(vec3(...RED).mul(red)).add(vec3(...VIOLET).mul(violet));
    // Daylight drowns it: only the dark sky shows it.
    const dark = smoothstep(0.12, -0.12, dot(n, sun));
    return colour.mul(arc.mul(rays).add(band).mul(night).mul(dark));
  };

  const shell = Fn(() => {
    const o = positionLocal.mul(RG).toVar();
    const d = normalize(o.sub(eye)).toVar();
    // The ray ends at the ground or where it leaves the shell.
    const g = sphere(o, d, RG);
    const hit = g.ok.mul(step(0, g.near));
    const len = min(sphere(o, d, RA).far, g.near.mul(hit).add(float(1e9).mul(float(1).sub(hit)))).toVar();
    // Five probes skip rays far from the ovals or all in daylight.
    let near = float(9), dark = float(-1);
    for (let k = 0; k < 5; k++) {
      const n = normalize(o.add(d.mul(len.mul(k / 4))));
      near = min(near, colat(n));
      dark = max(dark, dot(n, sun).negate());
    }
    Discard(near.greaterThan(38 * D).or(dark.lessThan(-0.15)));
    // A per-pixel offset breaks the steps into fine grain.
    const dt = len.div(N).toVar();
    const t0 = interleavedGradientNoise(screenCoordinate.xy).toVar();
    const L = vec3(0).toVar();
    Loop(N, ({ i }) => {
      L.addAssign(glow(o.add(d.mul(float(i).add(t0).mul(dt)))));
    });
    // Saturates softly where the curtains stand edge on.
    return vec4(float(1).sub(exp(L.mul(dt).mul(strength).mul(0.0025).negate())), 1);
  });

  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending });
  material.colorNode = shell();
  const geometry = new SphereGeometry(RA / RG, 160, 80);
  const mesh = new Mesh(geometry, material);
  // After the air shell.
  mesh.renderOrder = 2;
  return { mesh, strength, time, dispose: () => { material.dispose(); geometry.dispose(); strips.dispose(); } };
}

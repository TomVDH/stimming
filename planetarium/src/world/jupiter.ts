// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Jupiter's clouds: Cassini's map, carried by the jets and the fluid's eddies.
// The paint pass writes where each texel's cloud came from; the material reads the map there.
// The map: R and G move one copy's longitude and latitude, in radians; B and A the other's.
// The fluid spins the map's ovals: each holds its place, and the jets go round it.
import { ClampToEdgeWrapping, HalfFloatType, LinearFilter, MeshStandardNodeMaterial, NodeMaterial, QuadMesh, RGBAFormat, RenderTarget, RepeatWrapping, SRGBColorSpace, Texture, type WebGPURenderer } from 'three/webgpu';
import { Fn, abs, exp, float, floor, fract, length, max, mix, smoothstep, sqrt, texture, uniform, uv, vec2, vec4 } from 'three/tsl';
import { fillMap } from './maps.ts';
import { PHASE_S, R_KM, VORTICES, profileData } from './jupiterbands.ts';
import { jitter, makeFlow, omega, profileTexture, sph, type FlowWorld } from './flow.ts';

// The paint map's size: longitude by latitude.
const MAP_W = 2048, MAP_H = 1024;
// The warm-up runs one phase in this many advances.
const WARM = 24;
// The fluid moves in steps of this many true seconds, at least.
// Smaller steps round away in the half-float displacement maps.
const CHUNK = 1800;
const DEG = 180 / Math.PI;

const wrapPi = x => x.sub(floor(x.add(Math.PI).div(2 * Math.PI)).mul(2 * Math.PI));

// A vortex's own frame: east and north offsets over the semi-axes, and their length.
const frame = (v, lon, lat) => {
  const la = v.lat / DEG, a = v.a / DEG, b = v.b / DEG;
  const x = wrapPi(lon.sub(v.lon / DEG)).mul(Math.cos(la) / a), y = lat.sub(la).div(b);
  return { x, y, r: length(vec2(x, y)), a, b };
};

// The vortices' wind, east and north, in km/s.
// It runs along each oval's ellipses, fastest just inside the rim.
const swirl = (lon, lat) => {
  let w = vec2(0);
  for (const v of VORTICES) {
    const { x, y, r, a, b } = frame(v, lon, lat), q = r.div(0.85);
    const speed = q.mul(exp(float(1).sub(q.mul(q).mul(q).mul(q)).div(4))).mul(v.v * v.spin / 1000);
    const k = speed.div(sqrt(x.mul(x).mul(b * b).add(y.mul(y).mul(a * a))).add(1e-6));
    w = w.add(vec2(y.mul(-a), x.mul(b)).mul(k));
  }
  return w;
};

// 1 where the jets blow; 0 inside an oval, so the oval holds its place.
const calm = (lon, lat) => {
  let m = float(0);
  for (const v of VORTICES) m = max(m, float(1).sub(smoothstep(1, 1.5, frame(v, lon, lat).r)));
  return float(1).sub(m);
};

// Jupiter's fluid: plain bands, no hexagon, no calm caps; the ovals spin.
// Eddies about 6 degrees east and 2 north: twice Saturn's.
const FLOW: FlowWorld = {
  rKm: R_KM, phaseS: PHASE_S,
  colat: (_lon, latD) => float(90).sub(latD),
  quiet: () => float(1),
  eddy: 9, squash: 3,
  calm, swirl,
};

export type Jupiter = ReturnType<typeof makeJupiter>;

export function makeJupiter() {
  const profile = profileTexture(profileData());
  const prof = texture(profile);
  const flow = makeFlow(prof, FLOW);
  // Jupiter's eddies stir three times harder than Saturn's.
  flow.U.stir.value = 5e-8;
  // phase: the fluid maps' phase, 0 to 1; blend: how far from the last step to this one.
  const phase = uniform(0), blend = uniform(1);

  // Cassini, December 2000: equal steps of longitude and latitude, north up, east right.
  const cassini = new Texture();
  cassini.colorSpace = SRGBColorSpace;
  cassini.wrapS = RepeatWrapping;
  cassini.wrapT = ClampToEdgeWrapping;
  const img = texture(cassini);

  const pass = Fn(() => {
    const q = uv();
    const lon = q.x.mul(2 * Math.PI), lat = q.y.sub(0.5).mul(Math.PI);
    // Two copies of the map, half a phase apart, each carried by one fluid map.
    // Each copy's jets turn it by their speed times its age.
    const f1 = fract(phase.add(jitter(sph(lon, lat)))), f2 = fract(f1.add(0.5));
    const raw = mix(flow.last.sample(q), flow.maps.sample(q), blend), om = omega(prof, lat, R_KM).mul(calm(lon, lat)).mul(PHASE_S);
    return vec4(wrapPi(om.mul(f1).add(raw.x)), raw.y, wrapPi(om.mul(f2).add(raw.z)), raw.w);
  });

  const make = () => {
    const rt = new RenderTarget(MAP_W, MAP_H, { type: HalfFloatType, format: RGBAFormat, depthBuffer: false });
    rt.texture.minFilter = rt.texture.magFilter = LinearFilter;
    rt.texture.wrapS = RepeatWrapping;
    rt.texture.wrapT = ClampToEdgeWrapping;
    return rt;
  };
  // Two maps: the material reads one while the pass writes the other.
  const maps = [make(), make()];
  let front = 0;
  const pm = new NodeMaterial();
  pm.fragmentNode = pass();
  const quad = new QuadMesh(pm);

  // The surface: Cassini's colour where the cloud came from, lit by the Sun.
  const map = texture(maps[0].texture);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  const s = map.sample(uv()), u = uv();
  const at = (dlon, dlat) => img.sample(vec2(u.x.sub(dlon.div(2 * Math.PI)), u.y.sub(dlat.div(Math.PI)).clamp(0, 1))).rgb;
  // Each copy shows most at mid-life and none as it starts again.
  const f = fract(phase.add(jitter(sph(u.x.mul(2 * Math.PI), u.y.sub(0.5).mul(Math.PI)))));
  material.colorNode = mix(at(s.x, s.y), at(s.z, s.w), abs(f.mul(2).sub(1)));

  const paint = (renderer: WebGPURenderer) => {
    const back = maps[1 - front];
    renderer.setRenderTarget(back);
    quad.render(renderer);
    renderer.setRenderTarget(null);
    front = 1 - front;
    map.value = back.texture;
  };

  let lastT = 0, flowT = 0, span = CHUNK, warm = false;
  const frac = (x: number) => ((x / PHASE_S) % 1 + 1) % 1;
  // The first time Jupiter shows, the fluid runs one phase, so the eddies stand.
  // It costs about 0.6 s once.
  const warmUp = (renderer: WebGPURenderer, t: number) => {
    warm = true;
    lastT = t - PHASE_S;
    for (let k = 1; k <= WARM; k++) {
      const tk = t - PHASE_S + PHASE_S * k / WARM;
      flow.advance(renderer, PHASE_S / WARM, tk, frac(tk), frac(lastT));
      lastT = tk;
    }
    flowT = t;
    phase.value = frac(t);
    paint(renderer);
  };
  return {
    material, flow, map: () => maps[front], u: { phase },
    // Fills Cassini's map, on the first visit.
    load: () => fillMap(cassini, 'jupiter'),
    // Starts the fluid and paints the first map.
    start(renderer: WebGPURenderer) { flow.init(renderer); paint(renderer); },
    // Moves the clouds on to true time t, in seconds.
    update(renderer: WebGPURenderer, t: number) {
      if (!warm) warmUp(renderer, t);
      if (t === lastT) return;
      const ph = frac(t);
      if (Math.abs(t - flowT) >= CHUNK) { flow.advance(renderer, t - flowT, t, ph, frac(flowT)); span = Math.abs(t - flowT); flowT = t; }
      // The shown eddies run one step behind, blended, so they never jump.
      blend.value = Math.min(1, Math.abs(t - flowT) / span);
      lastT = t;
      phase.value = ph;
      paint(renderer);
    },
    dispose() { for (const m of maps) m.dispose(); flow.dispose(); profile.dispose(); cassini.dispose(); pm.dispose(); material.dispose(); },
  };
}

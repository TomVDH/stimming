// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// The Albedo scene's airplane: the shared airframe (shared/airframe.ts), painted in TSL.
import * as G from 'three/webgpu';
import { airframe, BODY, DARK, landing, LIGHTS, METAL, pose, RED, TRIPS } from '../../shared/airframe.js';
import { BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, Group, Mesh, NodeMaterial, OneFactor, Vector3, ZeroFactor } from 'three/webgpu';
import * as TSL from 'three/tsl';

const { Fn, abs, attribute, clamp, dot, exp, float, fract, frontFacing, fwidth, length, max, min, mix, modelWorldMatrix, normalize, positionWorld, pow, reflect, select, sin, smoothstep, step, varying, vec2, vec3, vec4, cameraProjectionMatrix, cameraViewMatrix } = TSL;

/**
 * w gives the far layer's light: cam, keyD, keyC, fill(N), bounce, sky(dir), hazeAt(dir, clear), clear(P), lampK, px, t.
 * world(x, y, z) turns the terrace's metres into the world's.
 */
export function makeAirliner(w, world) {
  const kept = [], keep = o => { kept.push(o); return o; }, group = new Group(), at = new Vector3(), way = new Vector3(), o = new Vector3(...world(0, 0, 0));
  const vN = varying(modelWorldMatrix.mul(vec4(attribute('normal', 'vec3'), 0)).xyz), q = varying(attribute('position', 'vec3')), part = varying(attribute('aPart', 'float'));
  const paint = keep(new NodeMaterial());
  paint.side = DoubleSide;
  paint.fragmentNode = Fn(() => {
    const is = n => abs(part.sub(n)).lessThan(0.5);
    const P = positionWorld, N = normalize(vN).mul(select(frontFacing, 1, -1)).toVar(), toP = P.sub(w.cam), V = normalize(toP).toVar();
    // Cabin windows 0.53 m apart, and the flight deck's glass; far off they fade to their mean.
    const fw = fwidth(q.z).toVar(), cabin = step(abs(q.y.sub(0.5)), 0.17).mul(step(abs(q.z.sub(0.4)), 12.4));
    const pane = mix(step(abs(fract(q.z.div(0.53)).sub(0.5)), 0.23), 0.46, clamp(fw.mul(3), 0, 1)).mul(cabin);
    const deckGlass = step(abs(q.y.sub(0.62)).add(q.z.sub(15.6).mul(0.12)), 0.26).mul(smoothstep(15, 15.05, q.z)).mul(step(q.z, 16.6));
    const glass = select(is(BODY), max(pane, deckGlass), 0).toVar();
    const base = select(is(RED), vec3(0.62, 0.035, 0.03), select(is(DARK), vec3(0.025), select(is(METAL), vec3(0.4), vec3(0.8)))).toVar();
    base.assign(mix(base, vec3(0.02), glass));
    const key = w.keyC.mul(max(dot(N, w.keyD), 0));
    const lit = key.add(w.fill(N).mul(N.y.mul(0.35).add(0.65))).add(w.bounce.mul(N.y.mul(-0.5).add(0.5)).mul(0.5));
    // Gloss paint: the sky at a glance, and the sun's own highlight.
    const R = reflect(V, N).toVar(), F = pow(float(1).sub(max(dot(N, V.negate()), 0)), 5).mul(0.6).add(select(is(DARK), 0.01, 0.045));
    const sky = w.sky(normalize(vec3(R.x, max(R.y, 0.01), R.z))).mul(smoothstep(-0.3, 0.1, R.y));
    const sun = w.keyC.mul(exp(float(1).sub(dot(R, w.keyD)).mul(-500)).mul(14));
    const c = base.mul(lit).add(sky.add(sun).mul(F)).add(vec3(1, 0.8, 0.5).mul(glass).mul(w.lampK).mul(0.35));
    const clear = w.clear(P).toVar();
    return vec4(mix(w.hazeAt(V, clear), c, clear), length(toP).div(1000));
  })();
  const jet = new Mesh(keep(airframe(G)), paint), gear = new Mesh(keep(landing(G)), paint);

  // Each light is a soft disc that faces the eye and never falls under three pixels.
  const glow = keep(new NodeMaterial()), g = keep(new BufferGeometry()), put = (name, n, f) => g.setAttribute(name, new BufferAttribute(new Float32Array(LIGHTS.flatMap(l => [0, 1, 2, 3].flatMap(i => f(l, i)))), n));
  put('position', 3, l => l[0]);
  put('aHue', 3, l => l[1]);
  put('aSpot', 3, (l, i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, l[2]]);
  g.setIndex(LIGHTS.flatMap((_, i) => [0, 1, 2, 1, 3, 2].map(j => i * 4 + j)));
  const spot = attribute('aSpot', 'vec3'), hue = varying(attribute('aHue', 'vec3')), uvq = varying(spot.xy);
  const C = modelWorldMatrix.mul(vec4(attribute('position', 'vec3'), 1)).xyz, toEye = w.cam.sub(C), dist = length(toEye), fwd = normalize(modelWorldMatrix.mul(vec4(0, 0, 1, 0)).xyz);
  const beat = fract(w.t.div(1.1)), kind = n => abs(spot.z.sub(n)).lessThan(0.5);
  const strobe = step(beat, 0.05).add(step(abs(beat.sub(0.14)), 0.025)), beacon = pow(max(sin(w.t.mul(5.2)), 0), 12);
  const ahead = pow(max(dot(fwd, toEye.div(dist)), 0), 12);
  // A lamp's level against the day: the landing light beats the sky, the rest show from dusk.
  const level = varying(select(kind(3), ahead.mul(mix(16, 1.6, w.lampK)), select(kind(1), strobe.mul(4), select(kind(2), beacon.mul(1.2), w.lampK.mul(1.4).add(0.12)))).mul(w.lampK.mul(0.6).add(0.4)));
  const big = max(select(kind(3), 1.7, 0.28), w.px.mul(dist).mul(select(kind(3), 6, 1.8)));
  const seen = cameraViewMatrix.mul(vec4(C, 1));
  glow.vertexNode = cameraProjectionMatrix.mul(seen.add(vec4(spot.xy.mul(big), big.mul(1.5), 0)));
  const air = varying(w.clear(C));
  glow.fragmentNode = Fn(() => {
    const r = dot(uvq, uvq), k = exp(r.mul(-22)).add(exp(r.mul(-5)).mul(0.1)).mul(smoothstep(1, 0.6, r));
    return vec4(hue.mul(level).mul(k).mul(air.mul(0.8).add(0.2)), 0);
  })();
  // The frame's alpha holds a distance, so the glow leaves it alone.
  glow.blending = CustomBlending;
  glow.blendSrc = glow.blendDst = glow.blendDstAlpha = OneFactor;
  glow.blendSrcAlpha = ZeroFactor;
  glow.transparent = true;
  glow.depthWrite = false;
  glow.side = DoubleSide;
  const lamps = new Mesh(g, glow);
  for (const m of [jet, gear, lamps]) { m.frustumCulled = false; group.add(m); }
  group.visible = false;

  let trip = 0, t = 0;
  const place = () => {
    o.set(...world(0, 0, 0));
    group.visible = !!TRIPS[trip];
    if (!group.visible) return;
    const p = pose(trip, t, world);
    way.set(...p.way);
    at.set(...p.at);
    group.position.copy(at);
    group.lookAt(...p.look);
    group.rotateZ(p.roll);
    gear.visible = trip === 2;
  };
  return {
    group, at,
    /** The landing lights from an eye: their place, and how far they face it, 0 to 1. */
    landing(eye) {
      if (trip !== 2) return null;
      const p = at.clone().addScaledVector(way, 13.5);
      p.y -= 2.9;
      return { at: p.toArray(), level: Math.max(0, way.dot(o.copy(eye).sub(p).normalize())) ** 12 };
    },
    /** 0 off, 1 distant, 2 overhead. */
    set(next) { if (next !== trip) { trip = next; t = TRIPS[trip]?.open ?? 0; place(); } },
    get on() { return trip > 0; },
    move(dt) { if (!trip) return; t = (t + dt) % TRIPS[trip].long; place(); },
    dispose() { kept.splice(0).forEach(x => x.dispose()); },
  };
}

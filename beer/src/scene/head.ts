// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The head: bubbles pressed on the glass, a domed top, a foot that hangs into the beer.
// The lamp light through the head is Fire's smoke shading (K3 lighting).
// The same maths as FOAM_VS and FOAM_FS in beer/body.js at c1e9e727.
import { Fn, If, vec2, vec3, vec4, float, uniform, attribute, varying, normalize, length, dot, max, min, mix, exp, pow, abs, sin, atan, floor, clamp, smoothstep, step, select, cross, transpose, mat3,
  positionLocal, positionWorld, cameraPosition, dFdx, dFdy } from 'three/tsl';
import { Mesh, MeshBasicNodeMaterial, Vector2, Vector3 } from 'three/webgpu';
import { room, LAMP_POS, BACK_Z, toW, KEY_DIR } from '../shaders/room.ts';
import { fbm, voro, hash, vn, hgPhase, safe } from '../shaders/noise.ts';
import { body, bodyGeometry, gp, LEV, wallHit } from './beer.ts';
import { trace } from './trace.ts';

export const head = {
  top: uniform(0), dome: uniform(0), rock: uniform(0), mound: uniform(0),
  // The swirl's share of the surface slope.
  swirl: uniform(new Vector2()),
  // Jet landing x, z; strength 0 to 1.
  hit: uniform(new Vector3()),
  foamCol: uniform(new Vector3(1, 1, 1)), cell: uniform(0.15), coarse: uniform(0),
};
const KEY = vec3(1, 0.95, 0.88);

// A young head is a mound where the jet lands; it spreads as it grows.
// Foam is stiff: its top follows a swirl far less than the beer under it.
const TH = (q, t0, Rw) => {
  const dq = q.sub(head.hit.xy);
  return max(t0.mul(mix(float(1), exp(dot(dq, dq).negate().div(Rw.mul(Rw).mul(0.55))).mul(1.8), head.mound)).sub(dot(head.swirl, q).mul(0.65)), 0.02);
};

// The head's shape: position (xyz) and the jet's mark (w).
const headShape = Fn(() => {
  const aTS = attribute('aTS', 'vec2');
  const dir = normalize(positionLocal.xz.add(1e-6));
  // The head's foot sits on the beer's plane, edge to edge with it.
  const wb = wallHit(dir, body.level);
  const Rw = max(wb.x, 0.5), t0 = max(head.top.sub(body.level), 0);
  const thw = TH(dir.mul(wb.x), t0, Rw);
  const pos = vec3(0).toVar(), hitW = float(0).toVar();
  If(aTS.x.greaterThan(0.999), () => {
    const rT = gp(min(wb.y.add(thw), trace.gh.sub(0.05))).y;
    const xz = dir.mul(rT).mul(aTS.y);
    const k4 = aTS.y.mul(aTS.y).mul(aTS.y).mul(aTS.y);
    const y0 = mix(LEV(xz).add(TH(xz, t0, Rw)), wb.y.add(thw), k4);
    // The top domes and stands in soft peaks.
    const k = aTS.y;
    let y = y0.add(head.dome.mul(float(1).sub(k.mul(k)))).add(head.rock.mul(fbm(xz.mul(0.9).add(3.7)).sub(0.45)).mul(float(1).sub(k.mul(k).mul(0.5))));
    // The jet digs a crater and throws up a churning ring.
    const dh = xz.sub(head.hit.xy);
    const d = length(dh), a = atan(dh.y, dh.x);
    const crater = exp(d.mul(d).negate().div(0.7)), ring = exp(d.sub(1.3).mul(d.sub(1.3)).negate().div(0.5));
    const churn = sin(room.time.mul(9).add(a.mul(5)).add(d.mul(3))).mul(fbm(xz.mul(1.7).add(room.time.mul(0.8)))).mul(0.5).add(0.5);
    y = y.add(head.hit.z.mul(crater.mul(-1.4).add(ring.mul(churn).mul(0.5))));
    pos.assign(vec3(xz.x, y, xz.y));
    hitW.assign(head.hit.z.mul(exp(d.mul(d).negate().div(2.2))));
  }).Else(() => {
    // The foot hangs into the beer, unevenly round the glass.
    const hang = fbm(vec2(atan(dir.y, dir.x).mul(2.5), 1.7)).mul(0.3).add(0.1);
    const y = wb.y.sub(0.05).sub(hang).add(aTS.x.mul(thw.add(0.05).add(hang)));
    const r = gp(min(y, trace.gh.sub(0.05))).y;
    pos.assign(vec3(dir.x.mul(r), y, dir.y.mul(r)));
  });
  return vec4(pos, hitW);
});
const shape = headShape();
// The shaped point, passed on: positionWorld would give the unit lathe here.
// The glass frame is the world: the mesh has no transform.
const vPos = varying(shape.xyz, 'vFoamPos');
const vHit = varying(shape.w, 'vFoamHit');
const vS = varying(attribute('aTS', 'vec2').x, 'vFoamS');
const vHang = varying(Fn(() => {
  const dir = normalize(positionLocal.xz.add(1e-6));
  const aTS = attribute('aTS', 'vec2');
  return select(aTS.x.greaterThan(0.999), float(0.3), fbm(vec2(atan(dir.y, dir.x).mul(2.5), 1.7)).mul(0.3).add(0.1));
})(), 'vFoamHang');

// The head as a volume: foam extinction is high; bubble cells vary it.
const foamD = Fn(([p]) => {
  const lev = LEV(p.xz), R = max(gp(clamp(p.y, trace.gyb, trace.gh)).y, 0.1);
  const rr = length(p.xz).div(R);
  const top = head.top.add(dot(body.slope.sub(head.swirl.mul(0.65)), p.xz)).add(head.dome.mul(float(1).sub(rr.mul(rr))));
  const out = p.y.lessThan(lev).or(p.y.greaterThan(top)).or(rr.greaterThan(1));
  return select(out, float(0), vn(p.mul(5)).mul(0.8).add(0.6).mul(2.6));
});
/* ---------- K3 lighting: Fire's smoke shading (shared/fire.js, volume()) ---------- */
// The cloudbottle/scene.js template: Beer, a multiple-scatter lobe, powder, an ambient floor.
const ABSORB = 2.0, AMBIENT = 0.5, POWDER = 0.59, MULTI = 1.0, G_HG = 0.55;
const lightT = Fn(([p, Lg]) => {
  // Three taps toward the light; the far tap stands for the rest of the head.
  const sum = foamD(p.add(Lg.mul(0.25))).mul(0.25).add(foamD(p.add(Lg.mul(0.7))).mul(0.45)).add(foamD(p.add(Lg.mul(1.6))).mul(0.9));
  const tau = sum.mul(ABSORB * 0.5);
  const beer = exp(tau.negate());
  const ms = exp(tau.mul(-0.25)).mul(0.5);
  const base = mix(beer, beer.add(ms), MULTI);
  const powder = float(1).sub(exp(tau.mul(-2)));
  return clamp(mix(base, base.mul(powder), POWDER).add(AMBIENT), 0, 1);
});
/* ---------- end K3 lighting ---------- */

export function createHead() {
  const m = new MeshBasicNodeMaterial({ transparent: true });
  m.positionNode = shape.xyz;
  m.colorNode = Fn(() => {
    const vW = vPos;
    const v = normalize(cameraPosition.sub(vW));
    const n0 = normalize(cross(dFdx(vW), dFdy(vW)));
    const n = select(dot(n0, v).lessThan(0), n0.negate(), n0);
    // Shared values are variables before any branch: a branch must not own them.
    const sf = clamp(vW.y.sub(LEV(vW.xz)).div(max(head.top.sub(body.level), 0.05)), 0, 1).toVar();
    const r = length(vW.xz).toVar();
    const isTop = vS.greaterThan(0.999);
    // Wrap light from the key: foam scatters, so no face goes dark.
    const key = clamp(dot(n, normalize(KEY_DIR)).add(0.6).div(1.6), 0, 1).toVar();
    const side = select(isTop, float(1), pow(max(dot(normalize(vec3(vW.x, 0, vW.z)), v), 0), 0.8).mul(0.38).add(0.62));
    const q = select(isTop, vW.xz, vec2(atan(vW.x, vW.z).mul(max(r, 1)), vW.y));
    // Bubbles grow with height and age; the jet's churn makes them loose and big.
    // The cell size must not vary with height, or the grid stretches.
    const cs = head.cell.mul(1.9).mul(head.coarse.add(1)).mul(vHit.mul(2.5).add(1));
    const F = voro(q.div(cs)).toVar();
    const F2 = voro(q.div(cs.mul(0.45)).add(7.3)).toVar();
    const wall = float(1).sub(smoothstep(0.03, 0.12, F.y.sub(F.x))).toVar();
    const domeK = clamp(dot(F.zw, vec2(0.6, -0.5)).mul(1.3).add(0.5), 0, 1);
    const id = hash(floor(q.div(cs).add(F.zw))).toVar(), id2 = hash(floor(q.div(cs.mul(0.45)).add(7.3).add(F2.zw))).toVar();
    // Pressed on the glass, a bubble is a round grey face with a bright rim.
    const tex = float(0).toVar();
    If(isTop, () => { tex.assign(domeK.mul(0.14).add(0.8).add(wall.mul(0.1))); }).Else(() => {
      const r1 = id.mul(0.2).add(0.3), r2 = id2.mul(0.2).add(0.3);
      const in1 = smoothstep(r1, r1.sub(0.07), F.x).mul(step(float(0.3).sub(sf.mul(0.2)), id));
      const in2 = smoothstep(r2, r2.sub(0.07), F2.x).mul(step(0.25, id2));
      // A square, not pow(): pow() of a negative base is undefined on some GPUs.
      const rq = F.x.sub(r1).add(0.04).div(0.035);
      const rim1 = exp(rq.mul(rq).negate());
      // A small key glint sits up left in each face.
      const so = F.zw.sub(vec2(0.12, -0.12).mul(r1).mul(2));
      const spot = exp(dot(so, so).negate().div(r1.mul(r1).mul(0.04)));
      // Faces sit well under the white between them, so the bubbles read at a glance.
      const face1 = smoothstep(float(0), r1, F.x).mul(0.1).add(0.56).add(spot.mul(0.3));
      tex.assign(mix(float(0.97), face1, in1.mul(sf.mul(0.3).add(0.7))));
      tex.assign(mix(tex, float(0.8), in2.mul(float(1).sub(in1)).mul(0.7)));
      tex.addAssign(rim1.mul(0.16).mul(step(float(0.35).sub(sf.mul(0.25)), id)));
      tex.mulAssign(id.mul(0.06).add(0.95));
      // Fine foam reads as cream: the smaller the bubbles, the gentler their pattern.
      tex.assign(mix(mix(float(0.94), float(1), tex), tex, smoothstep(0.03, 0.14, head.cell)));
    });
    // Kept under white, so the bubbles survive the film curve.
    let col = head.foamCol.mul(key.mul(0.56).add(0.3)).mul(side).mul(tex).mul(mix(0.86, 1, sf));
    // The glass shades the head where they meet: round the top's edge, and just under it on the side.
    const wallR = max(gp(clamp(vW.y, trace.gyb, trace.gh)).y, 0.1);
    const occ = select(isTop, smoothstep(wallR.mul(0.72), wallR, r), smoothstep(0.82, 1, sf));
    col = col.mul(float(1).sub(occ.mul(0.22)));
    // Each cell catches a small glint of the key on its dome.
    const go = F.zw.sub(vec2(-0.18, 0.2));
    const gl = exp(dot(go, go).mul(-60)).mul(step(0.45, id));
    col = col.add(KEY.mul(0.28).mul(gl).mul(key).mul(select(isTop, float(0.5), float(1))));
    // The lamp behind, through the head: Fire's smoke shading along the view.
    const Lw = normalize(vec3(LAMP_POS[0] * 0.4, LAMP_POS[1] + 4, BACK_Z).sub(toW(vW)));
    const Lg = transpose(mat3(room.g2w)).mul(Lw);
    const vw = normalize(room.g2w.mul(vec4(v, 0)).xyz);
    const ph = hgPhase(dot(vw, Lw).negate(), float(G_HG)).mul(12.566);
    let lit = float(0), Tv = float(1);
    for (let i = 0; i < 3; i++) {
      const pp = vW.sub(v.mul(0.05 + 0.2 * i));
      const al = float(1).sub(exp(foamD(pp).mul(-0.2)));
      lit = lit.add(Tv.mul(al).mul(lightT(pp, Lg)));
      Tv = Tv.mul(float(1).sub(al));
    }
    // Thin foam at the rim of the silhouette lets the most light through.
    const thin = pow(float(1).sub(abs(dot(n, v))), 2);
    const through = room.lamp.mul(mix(exp(body.sigma.mul(-1.6)), vec3(1), sf.mul(0.65).add(0.35))).mul(lit).mul(ph);
    // Lit from behind, the translucent head glows, kept under white.
    col = col.add(min(through, vec3(1.6)).mul(head.foamCol).mul(thin.mul(0.3).add(0.1)));
    // The head's foot: wet, dense and golden, blending softly into the beer.
    const wetC = room.lamp.mul(exp(body.sigma.mul(-2.2))).mul(0.6).add(head.foamCol.mul(0.24));
    col = mix(col, wetC, pow(float(1).sub(smoothstep(float(0), 0.28, sf)), 1.6).mul(0.8));
    // Warm cream low, cool white high.
    col = col.mul(mix(vec3(1, 0.93, 0.84), vec3(1, 1, 1.02), sf));
    // In the crater, golden beer shows between loose bubbles.
    col = mix(col, room.lamp.mul(exp(body.sigma.mul(-1.5))).mul(0.7).mul(wall.mul(0.6).add(0.7)), smoothstep(0.25, 0.9, vHit).mul(0.75));
    // Under the beer's level the foot thins: solid, then a net of bubble walls, then beer.
    const dl = LEV(vW.xz).sub(vW.y);
    const kk = clamp(dl.div(max(vHang, 0.05)), 0, 1);
    const under = isTop.not().and(dl.greaterThan(0));
    const alpha = select(under, max(float(1).sub(kk.mul(1.3)), wall.mul(float(1).sub(kk)).mul(0.9)), float(1));
    col = select(under, mix(col, room.lamp.mul(exp(body.sigma.mul(-1.4))).mul(0.6).add(head.foamCol.mul(0.2)), kk.mul(0.5)), col);
    return vec4(safe(col), alpha);
  })();
  const mesh = new Mesh(bodyGeometry(24, 128, 24), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return { mesh };
}

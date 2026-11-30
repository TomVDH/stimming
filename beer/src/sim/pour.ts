// The pour: the glass's pose, the fill, the bottle's lift and tip, the jet, the cap game, sip and swirl.
// The same as poseStep(), settleLevels(), bottleStep(), openerStep(), foamStep(), sipStep(),
// swirlStep() and the acts in beer/index.html at c1e9e727. The scene reads its state.
import { Euler, Matrix3, Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { clamp, ease, lerp, smooth } from '../util.ts';
import { makeModel } from './model.ts';
import { tiltLevel, tiltVolBelow, type Vessel } from './vessel.ts';

const G = 981, TH0 = 1.3;
// A capped bottle lifts this far, into view, and waits.
export const PRESENT = 0.42;
// Where the bottle stands to be opened: in front of the glass, by the camera.
export const OPEN_AT = { x: 0.4, z: 0.6 };
// How far a swirl may pull the glass (cm).
export const REACH = 3.2;

export type PourBeer = { id: string; half: number; fizz: number; power: number; headK?: number; rock?: number | boolean; pour?: { tilt?: number; yeast?: boolean } | null; bottle: { cl: number } };
export type Sounds = { pop(): void; tink(a: number): void; sip(): void; clink(): void; ring(f: number): void };

export function createPour(glass: Vessel, bottleV: Vessel, snd: Sounds) {
  const model = makeModel();
  // vol: beer (cm³); foam: head (cm³); age: mean foam age (s).
  // crown: height of the head's dome above the rim (cm); crownCap: its most volume.
  const fill = { vol: 0, foam: 0, age: 0, level: 0, top: 0, post: 0, cap: 1, crown: 0, crownCap: 0, slope: 0 };
  const fx = { surge: 0, wall: 0, wallT: 0, chill: 0.55, mound: 0 };
  // Lacing rings: height (cm), strength, age (s), seed. The oldest goes first.
  const laces: { h: number; s: number; age: number; seed: number }[] = [];
  const pour = { on: false, auto: 0, flow: 0, hx: 0, hy: 0 };
  // lift: 0 at rest, 1 over the glass. th: tip (rad). Lw: beer level in bottle frame (cm).
  const bot = { lift: 0, th: 0, vol: 0, cap: 330, Lw: 0, head: -9, q: 0, focus: 0, glug: 0, choke: 0, landed: false,
    pos: new Vector3(), tpos: new Vector3(), vel: new Vector3(), aimG: new Vector3(), jet: new Vector3(), lip: new Vector3(), v0: new Vector3(), T: 0.1, w0: 0.8 };
  // swap: 0 glass in front, 1 bottle in front; beat: a pause after the pop before they swap back.
  const opener = { capped: true, pry: 0, target: 0, key: false, hold: 0, swap: 0, beat: 0, mist: 0, mistP: new Vector3(),
    fly: null as null | { p: Vector3; v: Vector3; q: Quaternion; w: Vector3; hits: number; rest: boolean } };
  const sip = { beer: 0, foam: 0, t: 0 };
  const swirl = { on: false, tx: 0, tz: 0, x: 0, z: 0, vx: 0, vz: 0, sx: 0, sz: 0, wx: 0, wz: 0, spilt: 0 };
  // The glass frame keeps the glass upright at the origin; the room turns round it.
  // tilt leans the rim toward the bottle (+x); dx, dz: where the glass stands on the bar.
  const pose = { tilt: 0, dx: 0, dz: 0, turn: 0 };
  const G2W = new Matrix4(), W2G = new Matrix4(), R_W2G = new Matrix3(), GRAV = new Vector3(0, -1, 0);
  const rest = { x: 11.5, z: -6 };
  const s = {
    beer: null as unknown as PourBeer, fizz: 0.65, foamTime: 'fast', reduced: false,
    capHeight: 0,
  };
  const _m1 = new Matrix4(), _m2 = new Matrix4(), _aw = new Vector3(), _rw = new Vector3(), _jp = new Vector3(), _jv = new Vector3();
  const _qd = new Quaternion(), _wv = new Vector3(), _flat = new Quaternion();

  const bodyDepth = () => Math.max(fill.level - glass.ybot, 0.5);
  const headHalf = () => s.beer.half * (s.foamTime === 'real' ? 3 : 1);
  const bottleLevel = (vol: number, th: number) => tiltLevel(bottleV, vol, th);
  // The tip (rad) at a place on the way to the glass.
  const tipAt = (L: number) => TH0 * smooth(0.45, 1, L);
  const rock = () => (typeof s.beer.rock === 'number' ? s.beer.rock : 0) || 0.2;

  function updatePose() {
    // The glass tips on the edge of its foot, as a hand would tip it.
    // The hand also draws it back, so the bowl stays where it was.
    const px = glass.ro(0.2), back = Math.sin(pose.tilt) * glass.h * 0.5;
    G2W.makeTranslation(swirl.x + px - back + pose.dx, 0, swirl.z + pose.dz).multiply(_m1.makeRotationZ(-pose.tilt)).multiply(_m2.makeTranslation(-px, 0, 0));
    if (pose.turn) G2W.multiply(_m1.makeRotationY(pose.turn));
    W2G.copy(G2W).invert();
    R_W2G.setFromMatrix4(W2G);
    GRAV.set(0, -1, 0).applyMatrix3(R_W2G);
  }
  // Duvel's ritual: pour into a glass held at an angle, then right it as it fills.
  function poseStep(dt: number) {
    // The ritual angle, capped: a macro shot reads 45° as a lurch.
    const ritual = Math.min(s.beer.pour?.tilt ?? 45, 28) * Math.PI / 180;
    // The glass waits upright while the bottle is still capped.
    const pouring = !opener.capped && opener.swap < 0.02 && bot.lift > 0.15 && (pour.on || pour.auto > 0);
    const frac = (fill.vol + fill.foam) / Math.max(fill.cap, 1);
    const target = pouring ? ritual * clamp(1 - frac / 0.55) : 0;
    pose.tilt += (target - pose.tilt) * ease(dt, 0.65);
    if (Math.abs(pose.tilt) < 1e-4) pose.tilt = 0;
    updatePose();
  }
  function syncFill() {
    fill.vol = model.body; fill.foam = model.foam; fill.age = model.foamAge;
    // The rising cloud keeps the page awake and hazes the body.
    fill.post = clamp(model.gas / 15);
    fx.surge = clamp(model.gas / Math.max(model.liquid, 30) / 0.05);
  }
  function addLace(h: number) {
    if (laces.some(l => Math.abs(l.h - h) < 0.35)) return;
    laces.push({ h, s: 1, age: 0, seed: Math.random() * 50 });
    if (laces.length > 6) laces.shift();
  }
  function settleLevels() {
    fill.cap = glass.volBelow(glass.h - 0.05);
    model.limit(fill.cap, Infinity); syncFill();
    fill.level = fill.vol > 0.5 ? glass.levelFor(fill.vol) : glass.ybot;
    // A stiff head stands as a dome over the rim; past that it spills.
    const rimR = glass.ri(glass.h - 0.1), disc = Math.PI * rimR * rimR;
    fill.crownCap = disc * rock() * 1.6 / 2;
    model.limit(fill.cap, fill.cap + fill.crownCap); syncFill();
    fill.top = fill.foam > 0.5 ? glass.levelFor(Math.min(fill.vol + fill.foam, fill.cap)) : fill.level;
    fill.crown = Math.max(fill.vol + fill.foam - fill.cap, 0) * 2 / disc;
    // A canted glass: levels from the tipped volume; past the low lip it spills.
    const t = pose.tilt;
    fill.slope = Math.tan(t);
    if (t > 0.01) {
      const c = Math.cos(t), low = glass.h * c - rimR * Math.sin(t);
      const capT = tiltVolBelow(glass, low, t);
      model.limit(capT, capT); syncFill();
      fill.crown = 0;
      fill.level = fill.vol > 0.5 ? tiltLevel(glass, fill.vol, t) / c : glass.ybot;
      fill.top = fill.foam > 0.5 ? tiltLevel(glass, fill.vol + fill.foam, t) / c : fill.level;
    }
  }
  function recap() { Object.assign(opener, { capped: true, pry: 0, target: 0, key: false, fly: null, mist: 0 }); }
  function fillBottle() { bot.cap = s.beer.bottle.cl * 10; bot.vol = bot.cap; recap(); }
  function freshGlass() {
    fillBottle();
    model.reset();
    Object.assign(fill, { vol: 0, foam: 0, age: 0, post: 0 });
    Object.assign(fx, { surge: 0, wall: 0, wallT: 0, chill: 0.32 });
    laces.length = 0;
    settleLevels();
  }
  // The cap gives: it flies up and off to the right, away from the lens. p: its place in the room.
  function popCap(p: Vector3, q: Quaternion) {
    const o = opener;
    o.capped = false;
    o.pry = o.target = 0;
    o.key = false;
    o.beat = 0.9;
    // A short hop, a few cm high: it lands on the bar in view.
    o.fly = { p: p.clone(), v: new Vector3(30 + 10 * Math.random(), 90 + 15 * Math.random(), 4), q: q.clone(), w: new Vector3(9, 4, 14), hits: 0, rest: false };
    o.mist = 1;
    o.mistP.copy(p);
    snd.pop();
  }
  // capAt reports where the cap sits in the room, for the pop.
  function openerStep(dt: number, capAt: () => { p: Vector3; q: Quaternion }): boolean {
    const o = opener, engaged = pour.on || pour.auto > 0;
    const at = o.capped && engaged && o.swap > 0.97;
    let popped = false;
    if (o.capped) {
      if (!engaged) o.target = 0;
      // P and Space lever it open by themselves.
      if (at && (pour.auto > 0 || o.key)) o.target = Math.min(1, o.target + dt * 1.3);
      o.pry += ((at ? o.target : 0) - o.pry) * ease(dt, 0.05);
      if (o.pry > 0.96) { const c = capAt(); popCap(c.p, c.q); popped = true; }
    }
    // The swap: they trade places while capped and engaged, and for a beat after the pop.
    o.beat = Math.max(0, o.beat - dt);
    const want = (o.capped && engaged) || o.beat > 0 ? 1 : 0;
    o.swap = clamp(o.swap + (want ? 1 : -1) * dt / 1.3);
    const sw = smooth(0, 1, o.swap), arc = Math.sin(Math.PI * sw);
    // The glass goes to the bottle's place by the back; the bottle comes round the front.
    pose.dx = rest.x * sw;
    pose.dz = rest.z * sw - 4 * arc;
    o.hold = sw;
    const f = o.fly;
    if (f && !f.rest) {
      f.v.y -= G * dt;
      f.p.addScaledVector(f.v, dt);
      _wv.copy(f.w).multiplyScalar(dt);
      _qd.setFromAxisAngle(_wv.clone().normalize(), _wv.length());
      if (_wv.lengthSq() > 0) f.q.premultiply(_qd);
      // The bar top: it bounces, softer each time, then lies flat.
      if (f.p.y < 0.3 && f.v.y < 0) {
        f.p.y = 0.3;
        snd.tink(Math.abs(f.v.y) / 160);
        f.v.y *= -0.32; f.v.x *= 0.55; f.v.z *= 0.55; f.w.multiplyScalar(0.45);
        if (++f.hits > 3 || Math.abs(f.v.y) < 18) {
          f.rest = true;
          _flat.setFromEuler(new Euler(Math.PI, Math.random() * 6.28, 0));
        }
      }
    }
    if (f && f.rest) f.q.slerp(_flat, ease(dt, 0.08));
    if (o.mist > 0) o.mist = Math.max(0, o.mist - dt / 1.6);
    return popped;
  }
  function bottleStep(dt: number) {
    const beer = s.beer;
    const engaged = pour.on || pour.auto > 0;
    const full = fill.vol + fill.foam > fill.cap + fill.crownCap * 0.8;
    if (pour.auto) {
      pour.auto += dt;
      // The pour per ritual leaves the yeast: it stops with a little beer left.
      const keep = beer.pour?.yeast ? 0.04 : 0.005;
      if (full || bot.vol < bot.cap * keep || pour.auto > 30) pour.auto = 0;
    }
    if (engaged) {
      // A full bottle is heavy: the hand takes near two seconds to bring it over.
      // A capped bottle stops in view, upright, until the cap is off.
      bot.lift = Math.min(opener.capped || opener.swap > 0.02 ? PRESENT : 1, bot.lift + dt * 0.55);
      // It tips on the last half of the way, as the mouth nears the rim.
      if (bot.lift < 1) bot.th += (tipAt(bot.lift) - bot.th) * ease(dt, 0.12);
      else {
        // Aim for a head over the lip. A full glass tips back.
        const target = full ? -0.6 : 0.85;
        // Damped: the tip slows as the beer nears the lip.
        const err = target - bot.head;
        bot.th += clamp(err * (err > 0 ? 1.2 : 2.0), -1.6, err > 0 && bot.head > -0.4 ? 0.55 : 1.4) * dt;
      }
    } else {
      // It comes upright first, then goes home at the same calm pace.
      bot.th = Math.max(0, bot.th - dt * 1.5);
      if (bot.th < tipAt(bot.lift) + 0.02) bot.lift = Math.max(0, bot.lift - dt * 0.6);
    }
    bot.th = clamp(bot.th, 0, 2.55);
    const th = bot.th, c = Math.cos(th), sn = Math.sin(th), h = bottleV.h;
    bot.Lw = bot.vol > 0.5 ? bottleLevel(bot.vol, th) : -99;
    const rm = bottleV.ri(h - 0.25);
    const lipY = -rm * sn + h * c;
    bot.head = bot.vol > 0.5 ? bot.Lw - lipY : -9;
    // Flow over a weir: Q grows as head^1.5.
    // A steep bottle chokes at the neck: air slugs make the flow pulse.
    bot.glug += dt * (4 + 3 * pour.flow);
    const choke = smooth(1.1, 1.5, th) * clamp(bot.vol / bot.cap * 4);
    bot.choke = choke;
    const q = (bot.head > 0 ? 75 * Math.pow(Math.min(bot.head, 1.5), 1.5) : 0) * (1 + 0.35 * choke * Math.sin(bot.glug * Math.PI * 2));
    const dv = Math.min(q * dt, bot.vol);
    bot.vol -= dv;
    bot.q += ((dt > 0 ? dv / dt : 0) - bot.q) * ease(dt, 0.07);
    // The jet leaves the lip along the bottle's axis.
    // Beer runs over the lip slowly, so the jet falls steeply.
    const sp = 0.6 * Math.sqrt(2 * G * Math.max(bot.head, 0.05));
    bot.v0.set(-sn * sp, c * sp, 0);
    bot.w0 = clamp(2 * Math.sqrt(Math.max(bot.q, 0.3) / (Math.PI * sp)), 0.1, 1.7);
    // Aim, in the glass frame: the low inner wall while canted, the surface once upright.
    const rimR = glass.ri(glass.h - 0.3);
    const tl = clamp(pose.tilt / 0.45);
    // A sideways drag slides the pour along the rim; the jet still lands inside.
    const ax = clamp(lerp(rimR * 0.2, glass.ri(glass.h * 0.5) * 0.5, tl) + pour.hx, -rimR * 0.6, rimR * 0.75);
    // The jet lands on the beer, or on the bowl's floor while the glass is empty.
    let floorY = glass.ybot + 0.2;
    for (let y = glass.ybot; y < glass.h; y += 0.1) if (glass.ri(y) >= Math.abs(ax) + 0.3) { floorY = y; break; }
    const surf = fill.vol > 0.5 ? fill.top + fill.crown + (fill.slope + swirl.sx) * ax : -99;
    // While canted the jet strikes the low wall a little above the beer and slides down it (Tom, 2026-11-30).
    const yAim = Math.min(Math.max(surf, floorY) + 4 * tl, glass.h - 1);
    bot.aimG.set(lerp(ax, glass.ri(yAim) - 0.3, tl), yAim, -0.6);
    const aimW = _aw.copy(bot.aimG).applyMatrix4(G2W);
    // The mouth sits just above the rim's highest point.
    const rimTop = Math.max(_rw.set(-rimR, glass.h, 0).applyMatrix4(G2W).y, _rw.set(rimR, glass.h, 0).applyMatrix4(G2W).y);
    // A drag up raises the bottle: a longer drop, a bigger head.
    const mouthY = rimTop + 0.7 + fill.crown + pour.hy;
    const yT = aimW.y;
    const vy = bot.v0.y, T = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(mouthY - yT, 0.1))) / G;
    bot.T = T;
    // The lip stays inside the rim, so the jet always enters the glass.
    // While canted it comes closer to the low rim, so the jet reaches the wall.
    const mx = Math.min(aimW.x - bot.v0.x * T, _rw.set(rimR * (0.55 + 0.4 * tl), glass.h, 0).applyMatrix4(G2W).x);
    const lipX = -rm * c - h * sn, lipYw = lipY;
    // Pour pose: the lip at (mx, mouthY). Rest pose: upright on the table.
    const px = mx - lipX, py = mouthY - lipYw, pz = aimW.z;
    // The hand holds the bottle at its middle; the bottle turns about that point.
    // The grip goes up, across in one arc, and down to the pour: slow out, slow in.
    const L = smooth(0, 1, bot.lift), grip = h * 0.45;
    // On the way the grip aims at the pour pose for the first tip angle.
    // Near the end it takes the true pose, so the lip arrives on its mark.
    const cF = Math.cos(TH0), sF = Math.sin(TH0), near = smooth(0.8, 1, L);
    const pgx = lerp(mx + rm * cF + h * sF - grip * sF, px - grip * sn, near);
    const pgy = lerp(mouthY + rm * sF - h * cF + grip * cF, py + grip * c, near);
    const gy = lerp(grip, pgy, smooth(0, 0.7, L)) + 3 * Math.sin(Math.PI * L);
    const gx = lerp(rest.x, pgx, smooth(0.3, 1, L));
    bot.tpos.set(gx + grip * sn, gy - grip * c, lerp(rest.z, pz, smooth(0.05, 0.55, L)));
    // While they swap, the bottle stands where the glass stood, by a path round the front.
    if (opener.swap > 0) {
      const sw = smooth(0, 1, opener.swap), arc = Math.sin(Math.PI * sw);
      _aw.set(lerp(rest.x, OPEN_AT.x, sw), 0.3 * sw, lerp(rest.z, OPEN_AT.z, sw) + 8 * arc);
      bot.tpos.lerp(_aw, opener.capped ? 1 : sw);
    }
    // A critically damped spring smooths every move; a soft one gives the bottle weight.
    if (dt > 0) {
      const w = 9;
      bot.vel.addScaledVector(_aw.copy(bot.tpos).sub(bot.pos).multiplyScalar(w * w).addScaledVector(bot.vel, -2 * w), dt);
      bot.pos.addScaledVector(bot.vel, dt);
    } else { bot.pos.copy(bot.tpos); bot.vel.set(0, 0, 0); }
    bot.lip.set(bot.pos.x + lipX, bot.pos.y + lipYw, bot.pos.z);
    bot.focus = Math.max(smooth(0.25, 0.75, bot.lift), opener.hold);
    bot.landed = false;
    // The jet rests on the lower lip: its centre is one radius in from it.
    bot.jet.set(bot.lip.x + c * bot.w0 * 0.42, bot.lip.y + sn * bot.w0 * 0.42, bot.lip.z);
    // Follow the jet to where it lands: the head, the beer, the floor or the far wall.
    {
      const jp = _jp.copy(bot.jet).applyMatrix4(W2G), jv = _jv.copy(bot.v0).applyMatrix3(R_W2G);
      let tEnd = 0.36;
      for (let i = 1; i <= 90; i++) {
        const t = i * 0.004, x = jp.x + jv.x * t + 0.5 * GRAV.x * G * t * t, y = jp.y + jv.y * t + 0.5 * GRAV.y * G * t * t;
        if (y > glass.h - 0.1) continue;
        const sY = fill.vol > 0.5 ? fill.top + fill.crown + (fill.slope + swirl.sx) * x : glass.ybot + 0.15;
        if (y <= Math.max(sY, glass.ybot + 0.15) || Math.hypot(x, jp.z) >= glass.ri(y) - 0.22) { tEnd = t; bot.aimG.set(x, y, jp.z); bot.landed = true; break; }
      }
      bot.T = tEnd;
    }
    // The glass takes what the jet brings; a long drop whips up more head.
    if (dv > 0) {
      const drop = Math.max(bot.lip.y - yT, 0);
      // The jet speeds up as it falls and thins; a jet down the canted wall is a film.
      const sp0 = bot.v0.length(), vHit = Math.sqrt(sp0 * sp0 + 2 * G * drop);
      model.pourIn(dv, { speed: vHit, width: bot.w0 * Math.sqrt(sp0 / vHit), drop, film: tl, depth: bodyDepth(), fizz: s.fizz, beer });
      syncFill();
      const f = bot.q / 40;
      fx.wall = Math.min(fx.wall + f * dt * 0.25, 0.85);
    }
    pour.flow = bot.q / 40;
  }
  function foamStep(dt: number) {
    model.step(dt, { depth: bodyDepth(), fizz: s.fizz, half: headHalf(), beer: s.beer });
    syncFill();
    // The surge clears; wall bubbles let go over minutes.
    const thickH = fill.top - fill.level;
    const moundT = (bot.q > 1 ? 1 : 0) * (1 - smooth(0.6, 2.2, thickH));
    fx.mound += (moundT - fx.mound) * ease(dt, moundT > fx.mound ? 0.3 : 1.5);
    fx.wall *= Math.exp(-dt / 150);
    fx.wallT += dt;
    fx.chill = Math.max(fx.chill - dt * fx.chill / 150, 0.12);
    for (const l of laces) { l.age += dt; l.s = Math.max(0.6, l.s - dt / 400); }
  }
  // A full glass or an empty bottle starts over.
  function readyPour() {
    if (fill.vol + fill.foam > fill.cap * 0.9) freshGlass();
    else if (bot.vol < bot.cap * 0.05 && bot.lift < 0.05) fillBottle();
  }
  // A sip drains at a steady rate with an eased start; the head rides down.
  function sipStep(dt: number) {
    if (sip.beer < 0.05) { sip.beer = sip.foam = 0; return; }
    sip.t += dt;
    const db = Math.min(sip.beer, fill.vol, dt * 45 * smooth(0, 0.35, sip.t) + 1e-3);
    // The foam goes in step with the beer.
    const df = sip.foam * db / sip.beer;
    model.sip(db, df);
    syncFill();
    sip.foam -= df;
    sip.beer = fill.vol > 0 ? sip.beer - db : 0;
  }
  // Grab the glass: it slides on the table after the pointer and springs home.
  // The beer surface tilts as a damped slosh wave; a wave past the rim spills.
  function swirlStep(dt: number) {
    if (!swirl.on) { swirl.tx = 0; swirl.tz = 0; }
    // A stiff spring: the hand leads, the glass follows.
    const k = swirl.on ? 260 : 90, c = 2 * Math.sqrt(k) * (swirl.on ? 0.9 : 1.0);
    const ax = k * (swirl.tx - swirl.x) - c * swirl.vx, az = k * (swirl.tz - swirl.z) - c * swirl.vz;
    swirl.vx += ax * dt; swirl.vz += az * dt;
    swirl.x += swirl.vx * dt; swirl.z += swirl.vz * dt;
    // The first slosh mode of a cylinder: k = 1.84 / R.
    const R = Math.max(glass.ri(fill.level), 1), kk = 1.84 / R;
    const depth = Math.max(fill.level - glass.ybot, 0.2);
    const w = Math.sqrt(G * kk * Math.tanh(kk * depth));
    // A head damps the wave.
    const zeta = 0.1 + 0.3 * clamp(fill.foam / Math.max(fill.vol, 1));
    const ex = -0.55 * ax / G, ez = -0.55 * az / G;
    swirl.wx += (-w * w * (swirl.sx - ex) - 2 * zeta * w * swirl.wx) * dt;
    swirl.wz += (-w * w * (swirl.sz - ez) - 2 * zeta * w * swirl.wz) * dt;
    swirl.sx = clamp(swirl.sx + swirl.wx * dt, -0.45, 0.45);
    swirl.sz = clamp(swirl.sz + swirl.wz * dt, -0.45, 0.45);
    if (fill.vol < 1) { swirl.sx = swirl.sz = swirl.wx = swirl.wz = 0; return; }
    const tilt = Math.hypot(swirl.sx, swirl.sz), rimR = glass.ri(glass.h - 0.1);
    // Swirling frees gas: the head swells a little.
    model.agitate(Math.hypot(swirl.wx, swirl.wz) * dt * 0.004);
    // Spill past the rim.
    const overTop = fill.top + fill.crown + 0.35 * tilt * rimR - glass.h;
    if (overTop > 0 && fill.foam > 0) { const d = Math.min(fill.foam, overTop * 90 * dt); model.sip(0, d / fill.foam); swirl.spilt += d; }
    const overBeer = fill.level + tilt * rimR - glass.h;
    if (overBeer > 0) { const d = Math.min(fill.vol, overBeer * 140 * dt); model.sip(d, 0); swirl.spilt += d; }
    syncFill();
  }
  const swirlLively = () => swirl.on || Math.abs(swirl.x) + Math.abs(swirl.z) + Math.abs(swirl.vx) + Math.abs(swirl.vz) > 0.01 || Math.abs(swirl.sx) + Math.abs(swirl.sz) + Math.abs(swirl.wx) + Math.abs(swirl.wz) > 0.002;
  const lively = () => opener.swap > 0 || opener.beat > 0 || opener.pry > 0.01 || opener.mist > 0 || (!!opener.fly && !opener.fly.rest) || pose.tilt > 1e-3 || swirlLively() || sip.beer > 0.05 || pour.on || pour.auto > 0 || pour.flow > 0.01 || fill.post > 0.02 || bot.lift > 0.001;

  const api = {
    model, fill, fx, laces, pour, bot, opener, sip, swirl, pose, rest, s, G2W, W2G, R_W2G, GRAV,
    updatePose, settleLevels, freshGlass, fillBottle, readyPour, addLace, swirlLively, lively, bodyDepth,
    // One frame of the sim, in today's order. capAt gives the cap's place for the pop.
    step(dt: number, pace: number, capAt: () => { p: Vector3; q: Quaternion }) {
      poseStep(dt);
      bottleStep(dt);
      openerStep(dt, capAt);
      sipStep(dt);
      swirlStep(dt);
      foamStep(dt * pace);
      settleLevels();
    },
    pourKey() { readyPour(); pour.hx = pour.hy = 0; pour.auto = 1e-3; },
    sipNow() {
      snd.sip(); pour.auto = 0;
      if (fill.foam > 2) addLace(fill.top + fill.crown * 0.5);
      if (sip.beer < 0.05) sip.t = 0;
      // A sip drinks a share of the head in step with its share of the beer.
      // So the last sip takes the head with it; no plug of foam stays on an empty glass.
      const db = fill.cap * 0.1;
      sip.beer += db;
      sip.foam += clamp(db / Math.max(fill.vol, 1) * 0.85, 0.15, 0.95);
    },
    clear() {
      snd.clink(); pour.auto = 0; pour.on = false; sip.beer = sip.foam = 0;
      Object.assign(swirl, { on: false, x: 0, z: 0, vx: 0, vz: 0, sx: 0, sz: 0, wx: 0, wz: 0 });
      freshGlass(); Object.assign(bot, { lift: 0, th: 0 });
    },
    // A new beer: the bottle comes home and the glass starts over.
    reset(beer: PourBeer) {
      s.beer = beer;
      freshGlass();
      Object.assign(bot, { lift: 0, th: 0, q: 0 });
      bottleStep(0);
    },
  };
  return api;
}
export type Pour = ReturnType<typeof createPour>;

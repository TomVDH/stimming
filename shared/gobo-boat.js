// Gobo extension: a boat's rail and high gulls, as sun shadows.
// gobo.js never loads this file. Only a toy that needs it imports it.
// It needs no render target: the lit pass computes the shapes.
//
// The swell rolls and pitches the boat, so the sun moves on the deck.
// The rail's shadow then sways; gull shadows cross now and then.
//
// Use, in a raw WebGL2 toy:
//   paste GOBO_BOAT into the lit pass;
//   sunTerm *= goboBoat(p);           p in metres on the deck
//   const boat = boatGobo({ ... });   once; the toy's own settings
//   await boat.load(gl);              the gull mask, shared/gobo-gull.png
//   boat.place(corners, L);           at resize: view corners, base sun
//   setBoat(gl, prog, boat, L, t, unit);   each frame
// The gull mask comes from Derpy Seagull by Ray (xxroomanxx), CC-BY-4.0.
// Units are metres; the deck is z = 0, z points up.

/** The sun's angular radius in radians. */
const SUN_R = 0.00465;

/**
 * The toy's settings for the boat shadows.
 * @typedef {object} BoatOpts
 * @property {number} [roll]    roll amplitude in degrees
 * @property {number} [pitch]   pitch amplitude in degrees
 * @property {number} [rollT]   roll period in seconds
 * @property {number} [pitchT]  pitch period in seconds
 * @property {number} [railH]   top rail height in metres
 * @property {number} [gap]     post spacing in metres
 * @property {number} [inset]   rail base past the view edge, metres
 * @property {number[]} [axis]  the rail's run on the deck: the hull's fore and aft
 * @property {number} [span]    gull wingspan in metres
 * @property {number} [gulls]   gull count, 0 to 4
 * @property {number} [sun]     sun disc against the real sun's
 * @property {number} [depth]   how much light the shapes stop, 0 to 1
 * @property {boolean} [test]   holds one gull in view, for checks
 */

/** @param {BoatOpts} [o] */
export function boatGobo(o = {}) {
  const s = {
    roll: 3.5, pitch: 1.6, rollT: 7.3, pitchT: 11.1,
    railH: 0.8, gap: 1.7, inset: 0.3, axis: [0, 1], span: 1.4, gulls: 3, sun: 2.5, depth: 0.8, ...o,
  };
  // The rail frame: u along the rail, v out across it.
  // mid is the view's centre on the deck.
  const f = { u: [0, 1], v: [1, 0], vr: 2, mid: [0, 0] };
  /** @type {WebGLTexture | null} */
  let gull = null;
  return {
    s, f,
    get gull() { return gull; },
    /**
     * Loads the gull mask, with mips for the soft shadow.
     * @param {WebGL2RenderingContext} gl
     */
    async load(gl) {
      const img = new Image();
      img.src = new URL('./gobo-gull.png', import.meta.url).href;
      await img.decode();
      gull = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, gull);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    /**
     * Sets the rail just past one edge of the view.
     * With no out, the rail stands on the side the sun shines from.
     * @param {number[][]} corners  the view's floor corners, metres
     * @param {number[]} L          the sun direction with no swell
     * @param {number[]} [axis]     the rail's run; s.axis when absent
     * @param {number[]} [out]      the view edge for the rail, as a deck direction
     */
    place(corners, L, axis = s.axis, out) {
      const n = Math.hypot(axis[0], axis[1]) || 1;
      f.u = [axis[0] / n, axis[1] / n];
      const pick = out || L;
      const side = -f.u[1] * pick[0] + f.u[0] * pick[1] < 0 ? -1 : 1;
      f.v = [-f.u[1] * side, f.u[0] * side];
      f.vr = Math.max(...corners.map(c => c[0] * f.v[0] + c[1] * f.v[1])) + s.inset;
      f.mid = [0, 1].map(i => corners.reduce((a, c) => a + c[i], 0) / corners.length);
    },
    /**
     * The gulls at time t: each one's shadow and the deck point under it.
     * Gulls circle high; each circle's centre drifts over the deck.
     * @param {number[]} L  the sun direction with no swell
     * @param {number} t    seconds
     * @returns {{ sx: number, sy: number, gx: number, gy: number, z: number, hd: number, flap: number }[]}
     */
    gullsAt(L, t) {
      const out = [], fr = (x) => x - Math.floor(x);
      for (let g = 0; g < Math.min(4, s.gulls); g++) {
        const z = 6 + 3 * fr(g * 0.618 + 0.2);
        let R = 5 + 3 * fr(g * 0.37 + 0.5);
        const w = (2.6 + 0.8 * fr(g * 0.71)) / R * (g % 2 ? 1 : -1);
        let c = [f.mid[0] + Math.sin(t * 0.021 + g * 2.1) * 6, f.mid[1] + Math.cos(t * 0.017 + g * 1.3) * 5];
        // The test switch holds gull 0 on a small circle in view.
        if (s.test && g === 0) { c = [...f.mid]; R = 1.2; }
        const an = t * w + g * 2.4;
        const sx = c[0] + R * Math.cos(an), sy = c[1] + R * Math.sin(an);
        const hd = an + Math.sign(w) * Math.PI / 2;
        // A few slow wing beats, then a long glide.
        const flap = 1 - 0.25 * Math.max(Math.sin(t * 9 + g * 3), 0) * (Math.sin(t * 0.4 + g) > 0.7 ? 1 : 0);
        // The bird flies over the point its shadow is cast from.
        out.push({ sx, sy, gx: sx + z * L[0] / L[2], gy: sy + z * L[1] / L[2], z, hd, flap });
      }
      return out;
    },
    /**
     * The sun in the rail frame, rolled and pitched by the swell.
     * @param {number[]} L  the sun direction with no swell
     * @param {number} t    seconds
     * @returns {number[]}
     */
    sunAt(L, t) {
      const lu = L[0] * f.u[0] + L[1] * f.u[1], lv = L[0] * f.v[0] + L[1] * f.v[1];
      const a = s.roll * Math.PI / 180 * Math.sin(2 * Math.PI * t / s.rollT);
      const b = s.pitch * Math.PI / 180 * Math.sin(2 * Math.PI * t / s.pitchT + 1.3);
      // Roll turns the sun about the rail; pitch turns it about v.
      const v1 = lv * Math.cos(a) - L[2] * Math.sin(a), z1 = lv * Math.sin(a) + L[2] * Math.cos(a);
      const u2 = lu * Math.cos(b) - z1 * Math.sin(b), z2 = lu * Math.sin(b) + z1 * Math.cos(b);
      return [u2, v1, Math.max(z2, 0.05)];
    },
  };
}

/**
 * Sets the uniforms for one frame.
 * @param {WebGL2RenderingContext} gl
 * @param {{ u: (n: string) => WebGLUniformLocation | null }} prog
 * @param {ReturnType<typeof boatGobo> | null} boat  null turns the shadows off
 * @param {number[]} L  the sun direction with no swell
 * @param {number} t    seconds
 * @param {number} unit the texture unit for the gull mask
 */
export function setBoat(gl, prog, boat, L, t, unit) {
  gl.uniform1f(prog.u('uBoatOn'), boat && boat.gull ? 1 : 0);
  gl.uniform1i(prog.u('uBoatGull'), unit);
  if (!boat || !boat.gull) return;
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, boat.gull);
  const { s, f } = boat, Ls = boat.sunAt(L, t);
  gl.uniform4f(prog.u('uBoatF'), f.u[0], f.u[1], f.v[0], f.v[1]);
  gl.uniform3f(prog.u('uBoatL'), Ls[0], Ls[1], Ls[2]);
  gl.uniform4f(prog.u('uBoatR'), f.vr, s.railH, s.gap, SUN_R * s.sun);
  gl.uniform4f(prog.u('uBoatG'), t, s.gulls, s.depth, 0);
  gl.uniform1f(prog.u('uBoatSpan'), s.span);
  // The swell tilts the sun, so the shadows shift with it.
  const gs = boat.gullsAt(L, t), P = new Float32Array(16), Z = new Float32Array(4);
  gs.forEach((g, i) => {
    const sh = [g.sx + g.z * (L[0] / L[2] - (Ls[0] * f.u[0] + Ls[1] * f.v[0]) / Ls[2]), g.sy + g.z * (L[1] / L[2] - (Ls[0] * f.u[1] + Ls[1] * f.v[1]) / Ls[2])];
    P.set([sh[0], sh[1], g.hd, g.flap], i * 4);
    Z[i] = g.z;
  });
  gl.uniform4fv(prog.u('uBoatGP'), P);
  gl.uniform4f(prog.u('uBoatGZ'), Z[0], Z[1], Z[2], Z[3]);
}

// Paste into the lit pass. Multiply goboBoat(p) into the sun term.
export const GOBO_BOAT = /* glsl */`
uniform float uBoatOn, uBoatSpan;
uniform vec4 uBoatF, uBoatR, uBoatG, uBoatGZ;
uniform vec4 uBoatGP[4];
uniform sampler2D uBoatGull;
uniform vec3 uBoatL;
// A soft line: c is the shadow's centre, w its half width, pen its blur.
float boatLine(float d, float w, float pen) {
  float k = 1.0 - smoothstep(w - pen, w + pen, abs(d));
  return k * min(1.0, w / pen);
}
// The distance from p to segment a b, and the place along it.
vec2 boatSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return vec2(length(pa - ba * h), h);
}
// One gull from above, from the baked mask.
// q is in the gull's frame, metres: x along the span, y ahead.
// The mask's mips give the sun disc's blur.
float gullShape(vec2 q, float flap, float pen) {
  float sp = uBoatSpan * 1.04;
  vec2 uv = vec2(q.x / (sp * flap) + 0.5, 0.5 - q.y / (sp * 0.5));
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return 0.0;
  float lod = log2(max(pen / (sp / 256.0), 1.0)) - 0.5;
  return textureLod(uBoatGull, uv, lod).r;
}
float goboBoat(vec2 p) {
  if (uBoatOn < 0.5) return 1.0;
  vec3 L = uBoatL;
  // u along the rail, v across it toward the sun.
  float u = dot(p, uBoatF.xy), v = dot(p, uBoatF.zw);
  vec2 sl = L.xy / L.z;
  float vr = uBoatR.x, H = uBoatR.y, gap = uBoatR.z, sr = uBoatR.w;
  float occ = 0.0;
  // Top rail, a tube; and a lifeline at half height.
  float zt = H, zm = H * 0.5;
  float pt = max(zt * sr / L.z, 0.004), pm = max(zm * sr / L.z, 0.003);
  occ = max(occ, boatLine(v - (vr - zt * sl.y), 0.02 / L.z * length(L), pt));
  occ = max(occ, 0.8 * boatLine(v - (vr - zm * sl.y), 0.005 / L.z * length(L), pm));
  // Posts: each casts a slanted bar from its foot.
  float k = floor((u + zt * sl.x * 0.5) / gap + 0.5);
  for (int i = -1; i <= 1; i++) {
    float uk = (k + float(i)) * gap;
    vec2 a = vec2(uk, vr), b = vec2(uk - zt * sl.x, vr - zt * sl.y);
    vec2 sg = boatSeg(vec2(u, v), a, b);
    float pp = max(sg.y * zt * sr / L.z, 0.003);
    occ = max(occ, boatLine(sg.x, 0.014, pp));
  }
  // Gulls: the shadow centre, heading and wing beat come from gullsAt().
  for (int g = 0; g < 4; g++) {
    if (float(g) >= uBoatG.y) break;
    vec4 gp = uBoatGP[g];
    vec2 d = p - gp.xy;
    if (dot(d, d) > uBoatSpan * uBoatSpan) continue;
    vec2 hd = vec2(cos(gp.z), sin(gp.z));
    vec2 gq = vec2(dot(d, vec2(hd.y, -hd.x)), dot(d, hd));
    // Gulls take the real sun's disc: the rail's soft sun washes them out.
    float pen = uBoatGZ[g] * 0.00465 / L.z;
    occ = max(occ, 0.85 * gullShape(gq, gp.w, pen));
  }
  return 1.0 - uBoatG.z * occ;
}
`;

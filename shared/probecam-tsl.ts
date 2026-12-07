// @ts-nocheck: the pinned TSL types are 0.170; the runtime is 0.186.1.
// Probe cameras on WebGPURenderer, in TSL. The looks live in probecam.ts.
// The toy passes the three/tsl and three/webgpu namespaces; this file imports none.
//
// Use:
//   const cam = makeProbeCam(TSL, GPU, renderer);
//   cam.set(probeUniforms(look, knobs));
//   renderer.setRenderTarget(cam.input); pipe.render(); renderer.setRenderTarget(null);
//   if (!cam.due(now)) cam.present(); else { draw into cam.input; cam.render(now, reduced); }
// cam.input takes the toy's finished frame, in display colour.
// cam.render() draws the camera's frame to the screen.
// due() caps the frame rate at the camera's own; present() shows the held frame.
//
// Two passes. Sense: the frame on the camera's square sensor, at its own lines.
// Show: the sensor's frame scaled to the screen.
import type { ProbeNumbers } from './probecam.js';

// Voyager's reseau on its 800-line frame: 23 rows, 26 px from each edge.
// Even rows hold 12 marks; odd rows hold 11, set half a step over.
// Even rows 4 to 18 keep only the two marks at each margin.
// Mark 202 sits in row 4, column 8, and fixes the frame's orientation.
const RS = { edge: 26, dx: (800 - 52) / 11, dy: (800 - 52) / 22 };

export type ProbeCam = {
  input: unknown;
  set(n: ProbeNumbers): void;
  setSize(w: number, h: number): void;
  due(now: number): boolean;
  present(): void;
  render(now: number, reduced: boolean): void;
};

export function makeProbeCam(T, G, renderer): ProbeCam {
  const { Fn, uniform, texture, uv, vec2, vec3, vec4, float, uint, floor, fract, mix, clamp, max, pow, exp, dot, step, sin } = T;
  const target = (w, h, half) => new G.RenderTarget(w, h, { depthBuffer: false, ...(half ? { type: G.HalfFloatType } : {}) });
  const input = target(1, 1, false);
  // Two sensor frames: one draws while the other holds the last residual image.
  const sensor = [target(1, 1, true), target(1, 1, true)];
  let cur = 0, lines = 0, last = 0, size = [1, 1], shotAt = 0, fresh = true;
  const U = {
    // S fits the square to the view: cover for Fill, contain for Frame.
    S: uniform(1), asp: uniform(1), lines: uniform(800),
    gain: uniform(1), colour: uniform(1), levels: uniform(255),
    bandR: uniform(new G.Vector3()), bandG: uniform(new G.Vector3()), bandB: uniform(new G.Vector3()), clear: uniform(new G.Vector3()),
    reg: uniform(new G.Vector4()),
    shade: uniform(0), warp: uniform(0), noise: uniform(0), coh: uniform(0), lost: uniform(0),
    ghost: uniform(0), decay: uniform(0), marks: uniform(0), seed: uniform(0), mix: uniform(1),
  };
  let n: ProbeNumbers | null = null;
  const tIn = texture(input.texture), tHist = texture(sensor[1].texture), tSensor = texture(sensor[0].texture);

  // An integer hash: no faint stripes, as float hashes draw.
  const hash = (x, y, s) => {
    const h = uint(x).mul(uint(1597334677)).bitXor(uint(y).mul(uint(3812015801))).bitXor(uint(s).mul(uint(2246822519))).toVar();
    h.assign(h.mul(uint(1597334677)));
    h.assign(h.bitXor(h.shiftRight(uint(16))));
    h.assign(h.mul(uint(2246822519)));
    h.assign(h.bitXor(h.shiftRight(uint(13))));
    return float(h).div(4294967295.0);
  };
  const linear = c => mix(c.div(12.92), pow(c.add(0.055).div(1.055), vec3(2.4)), step(0.04045, c));
  // A dark rounded dot: the shadow of a metal square on the faceplate.
  const dot3 = d => exp(dot(d, d).mul(-0.42));
  const reseau = Fn(([P]) => {
    const row = clamp(floor(P.y.sub(RS.edge).div(RS.dy).add(0.5)), 0, 22);
    const wide = step(fract(row.mul(0.5)), 0.25);
    const off = float(1).sub(wide).mul(0.5);
    const col = clamp(floor(P.x.sub(RS.edge).div(RS.dx).sub(off).add(0.5)), 0, wide.add(10));
    const at = vec2(col.add(off).mul(RS.dx).add(RS.edge), row.mul(RS.dy).add(RS.edge));
    const partial = wide.mul(step(3.5, row)).mul(step(row, 18.5));
    const keep = float(1).sub(partial.mul(float(1).sub(max(step(col, 1.5), step(9.5, col)))));
    const odd = vec2(RS.edge + 8 * RS.dx, RS.edge + 4 * RS.dy);
    return max(dot3(P.sub(at)).mul(keep), dot3(P.sub(odd)));
  });

  const sense = Fn(() => {
    const s = uv();
    const d = s.sub(0.5), r2 = dot(d, d).mul(4);
    // Barrel distortion: the scene bends; the reseau on the faceplate does not.
    const sw = d.mul(float(1).add(U.warp.mul(r2))).add(0.5);
    const fit = vec2(U.asp, 1).div(U.S);
    const u0 = sw.sub(0.5).div(fit).add(0.5);
    // One sensor pixel, in the frame's uv.
    const px = vec2(1).div(fit.mul(U.lines));
    // Nine taps over the pixel's area: no shimmer on stars.
    const area = o => {
      let a = vec3(0);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) a = a.add(linear(tIn.sample(u0.add(o).add(px.mul(vec2(i / 3, j / 3)))).rgb));
      return a.div(9);
    };
    const mid = area(vec2(0));
    const rgb = vec3(dot(area(U.reg.xy.mul(px)), U.bandR), dot(mid, U.bandG), dot(area(U.reg.zw.mul(px)), U.bandB));
    const c = mix(vec3(dot(mid, U.clear)), rgb, U.colour).mul(U.gain).toVar();
    c.mulAssign(float(1).sub(U.shade.mul(r2)));
    const P = s.mul(U.lines);
    c.mulAssign(float(1).sub(reseau(s.mul(800)).mul(U.marks).mul(0.85)));
    // The residual image: bright areas linger and fade.
    const l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    const res = tHist.sample(s).a.mul(U.decay);
    c.addAssign(max(res.sub(l), 0).mul(U.ghost));
    // Noise in counts: a random part per colour frame and the tube's coherent hum.
    const x = floor(P.x), y = floor(P.y), sd = U.seed;
    const tri = k => hash(x, y, sd.mul(3).add(k)).add(hash(y, x, sd.mul(5).add(k))).sub(1).mul(2.45);
    const hum = k => sin(P.x.mul(0.83).add(P.y.mul(0.13)).add(sd.mul(1.7)).add(k * 2.1));
    c.addAssign(vec3(tri(1), tri(2), tri(3)).mul(U.noise).add(vec3(hum(0), hum(1), hum(2)).mul(U.coh)).div(255));
    const q = clamp(c, 0, 1);
    const stepped = floor(q.mul(U.levels).add(0.5)).div(max(U.levels, 1));
    const v = mix(q, stepped, step(0.5, U.levels));
    // Lost data: a zero-filled segment from a random point to one end of the line.
    const gone = step(hash(y, 7, sd), U.lost);
    const cut = hash(y, 13, sd).mul(U.lines);
    const tail = mix(step(cut, P.x), step(P.x, cut), step(0.5, hash(y, 17, sd)));
    return vec4(v.mul(float(1).sub(gone.mul(tail))), max(l, res));
  })();
  const senseMat = new G.NodeMaterial();
  senseMat.fragmentNode = sense;
  const senseQ = new G.QuadMesh(senseMat);

  const show = Fn(() => {
    const u = uv();
    const s = u.sub(0.5).mul(vec2(U.asp, 1)).div(U.S).add(0.5);
    const inside = step(0, s.x).mul(step(s.x, 1)).mul(step(0, s.y)).mul(step(s.y, 1));
    return vec4(mix(tIn.sample(u).rgb, tSensor.sample(s).rgb.mul(inside), U.mix), 1);
  })();
  const pipe = new G.RenderPipeline(renderer, show);
  pipe.outputColorTransform = false;

  const fit = () => {
    const asp = size[0] / size[1];
    U.asp.value = asp;
    U.S.value = n && n.frame >= 0.5 ? Math.min(asp, 1) : Math.max(asp, 1);
  };
  return {
    input,
    set(next) {
      n = next;
      if (next.lines !== lines) {
        lines = next.lines;
        for (const t of sensor) t.setSize(lines, lines);
      }
      U.lines.value = lines;
      U.gain.value = next.gain; U.colour.value = next.colour; U.levels.value = next.levels;
      U.bandR.value.set(...next.bandR); U.bandG.value.set(...next.bandG); U.bandB.value.set(...next.bandB); U.clear.value.set(...next.clear);
      U.reg.value.set(...next.register);
      U.shade.value = next.shade; U.warp.value = next.warp; U.noise.value = next.noise; U.coh.value = next.coherent;
      U.lost.value = next.lost; U.ghost.value = next.ghost; U.marks.value = next.marks; U.mix.value = next.mix;
      fit();
      fresh = true;
    },
    setSize(w, h) {
      size = [Math.max(1, w), Math.max(1, h)];
      input.setSize(size[0], size[1]);
      fit();
      fresh = true;
    },
    // A new frame is due one frame time after the last; a change shows at once.
    // The clock steps by whole frame times, so the rate holds near the camera's own.
    due(now) {
      const step = 1 / Math.max(1, n ? n.fps : 60);
      if (!fresh && now < shotAt) return false;
      shotAt = now - shotAt > step ? now + step : shotAt + step;
      fresh = false;
      return true;
    },
    present() { pipe.render(); },
    render(now, reduced) {
      if (!n) return;
      // Noise and lost lines hold still; Animate gives a new draw per exposure.
      U.seed.value = reduced || n.animate < 0.5 ? 0 : Math.floor(now / Math.max(0.05, n.expo)) % 65536;
      const dt = last ? Math.min(0.25, Math.max(0, now - last)) : 0;
      last = now;
      U.decay.value = reduced ? 0 : Math.exp(-dt / Math.max(0.01, n.fade));
      // Draw into one sensor frame; the other holds the residual image.
      const prev = cur;
      cur = 1 - cur;
      tHist.value = sensor[prev].texture;
      tSensor.value = sensor[cur].texture;
      const tm = renderer.toneMapping, cs = renderer.outputColorSpace;
      renderer.toneMapping = G.NoToneMapping;
      renderer.outputColorSpace = G.LinearSRGBColorSpace;
      renderer.setRenderTarget(sensor[cur]);
      senseQ.render(renderer);
      renderer.setRenderTarget(null);
      renderer.toneMapping = tm;
      renderer.outputColorSpace = cs;
      pipe.render();
    },
  };
}

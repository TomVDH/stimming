// Engine sound for the Drive mode of the car studio. It only reads window.lab.D; it changes nothing in the studio.
(() => {
/*CORE*/
const WORKLET = "WORKLET", REF = "REF", STOCK = "STOCK", OPEN = "OPEN", KEY = 'car-engine-sound-4';
const G = [
  ['Mix', '', [['vol', 'Volume', -30, 6, 1, -6, 'dB'], ['exLoud', 'Exhaust', -30, 12, 1, 2, 'dB'], ['bellow', 'Bellow', 0, 100, 1, 60, '%'], ['belAt', 'Bellow at', 1800, 5500, 50, 3300, 'rpm'], ['blLoud', 'Engine block', -40, 12, 1, -10, 'dB'], ['cmLoud', 'Cam rattle', -40, 12, 1, -24, 'dB'], ['whLoud', 'First gear whine', -40, 6, 1, -25, 'dB'], ['foot', 'Gas pedal', 5, 100, 1, 30, '%']]],
  ['Exhaust tone', 'ex', [['exClear', 'Clarity', 0, 100, 1, 14, '%'], ['exOpen', 'Open pipe', 0, 100, 1, 30, '%'], ['exBright', 'Brightness', 300, 12000, 50, 1500, 'Hz'], ['exBass', 'Bass', -18, 12, 1, 0, 'dB'], ['belW', 'Bellow width', 300, 1600, 50, 750, 'rpm'], ['belHz', 'Bellow pitch', 60, 140, 1, 100, '%']]],
  ['Engine', 'en', [['enBright', 'Brightness', 300, 14000, 50, 5000, 'Hz']]],
  ['Whine', 'wh', [['whPitch', 'Pitch', 6, 20, 1, 12, 'teeth'], ['whRough', 'Roughness', 0, 100, 1, 15, '%'], ['whShake', 'Engine shake', 0, 100, 1, 15, '%']]],
  ['Cone intake', 'in', [['inLoud', 'Loudness', -40, 16, 1, -15, 'dB'], ['inBright', 'Brightness', 300, 12000, 50, 1800, 'Hz'], ['inHiss', 'Hiss', -50, 10, 1, -30, 'dB']]],
  ['VTEC', 'vt', [['bite', 'Change', 0, 100, 1, 20, '%']]],
  ['Modulation', 'mod', [['mAir', 'Air', 0, 100, 1, 8, '%'], ['mJit', 'Jitter', 0, 100, 1, 8, '%'], ['mEdge', 'Edge on gas', 0, 100, 1, 0, '%'], ['mLoad', 'Opens on gas', 0, 100, 1, 25, '%']]],
  ['Follow the camera', 'pos', [['split', 'Front to rear', 0, 100, 1, 70, '%'], ['pan', 'Left to right', 0, 100, 1, 60, '%'], ['dist', 'Distance', 0, 100, 1, 50, '%']]],
  ['Cabin, driver view', 'cab', [['inside', 'Loudness', -30, 6, 1, -9, 'dB'], ['space', 'Echo', 0, 100, 1, 45, '%'], ['cabin', 'Muffle', 0, 100, 1, 60, '%']]],
];
const DEF = {}, V = {}, ON = { en: true, ex: true, in: false, wh: true, mod: true, pos: true, cab: true, vt: true }; for (const g of G) for (const s of g[2]) V[s[0]] = DEF[s[0]] = s[5];
try { const o = JSON.parse(localStorage.getItem(KEY)) || {}; for (const k in DEF) if (Number.isFinite(o[k])) V[k] = o[k]; if (o.off) for (const k in ON) ON[k] = !o.off.includes(k); } catch {}
const db = (x) => Math.pow(10, x / 20), i16 = (s) => { const b = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); return Float32Array.from(new Int16Array(b.buffer), (v) => v / 32767); };
let ctx = null, node = null, g = null, on = false, loop = 0;
function graph(ctx, src) {
  const SR = ctx.sampleRate, gn = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; }, fl = (type, f) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = 0.7; return b; }, ch = (...n) => n.reduce((a, b) => (a.connect(b), b)), dl = (t) => { const d = ctx.createDelay(0.05); d.delayTime.value = t; return d; };
  const cv = (...x) => { const c = ctx.createConvolver(); c.normalize = false; const b = ctx.createBuffer(x.length, x[0].length, SR); x.forEach((y, i) => b.copyToChannel(y, i)); c.buffer = b; return c; };
  const noise = (seed) => { const r = rand(seed), b = ctx.createBuffer(1, SR * 5, SR), y = b.getChannelData(0); for (let i = 0; i < y.length; i++) y[i] = r() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; };
  const g = {}; for (const k of ['stock', 'open', 'ex', 'hiss', 'in', 'wh', 'vol', 'wet', 'dry', 'air', 'airI', 'jit', 'edge', 'opE', 'opI', 'clear', 'belG', 'inG', 'bl', 'cm', 'en', 'enG', 'exG', 'enS', 'exS', 'gbS', 'gbG']) g[k] = gn(0);
  for (const [k, t, f] of [['exLp', 'lowpass', 420], ['exLp2', 'lowpass', 420], ['bass', 'lowshelf', 130], ['inLp', 'lowpass', 650], ['inLp2', 'lowpass', 650], ['hissHp', 'highpass', 2200], ['cab', 'lowpass', 6000]]) g[k] = fl(t, f);
  const sp = ctx.createChannelSplitter(8), tap = (i) => { const x = gn(1); sp.connect(x, i); return x; }; src.connect(sp); const E = tap(0), I = tap(1), W = tap(2), L = tap(3), K = tap(4), M = tap(5), U = tap(6), O = tap(7);
  // The exhaust: a loud pulse grows a steep front, air rides on it, and it never arrives at quite the same time.
  const pre = fl('lowpass', 14000), pipe = dl(0.004), blow = gn(1), wob = dl(0.0006), nLp = fl('lowpass', 2000), eL = gn(0); L.connect(eL.gain); ch(E, pre, pipe, blow, wob); ch(pre, eL, g.edge).connect(pipe.delayTime); ch(noise(5), nLp, g.air).connect(blow.gain); ch(noise(6), fl('lowpass', 900), g.jit).connect(wob.delayTime);
  ch(wob, cv(i16(STOCK)), g.stock, g.exLp); ch(wob, cv(i16(OPEN)), g.open, g.exLp); g.duck = gn(1); g.dk = gn(0); ch(U, g.dk).connect(g.duck.gain); ch(g.exLp, g.exLp2, g.bass, g.duck, g.ex);
  // The muffler takes the treble away, so the clear part of each pulse goes past it.
  ch(wob, fl('highpass', 320), g.clear, g.exLp);
  // The bellow: a low body and two moving mouth tones. Open they say a, closed they say o.
  g.b0 = fl('bandpass', 86); g.b0.Q.value = 0.9; g.f1 = fl('bandpass', 420); g.f1.Q.value = 3.2; g.f2 = fl('bandpass', 820); g.f2.Q.value = 4; g.m1 = gn(-190); g.m2 = gn(-340); O.connect(g.m1); O.connect(g.m2); g.m1.connect(g.f1.frequency); g.m2.connect(g.f2.frequency); const bs = gn(0), bn = gn(1 / 240), a0 = gn(1.7), a1 = gn(1.7), a2 = gn(0.9); U.connect(bs.gain); pre.connect(g.b0); pre.connect(g.f1); pre.connect(g.f2); ch(g.b0, a0, bs); ch(g.f1, a1, bs); ch(g.f2, a2, bs); ch(bs, bn, fl('highpass', 28), fl('lowpass', 560), fl('lowpass', 560), g.belG, g.ex);
  // The engine itself: the knock of the burning gas in the block, and the cams under the valve cover.
  g.enLp = fl('lowpass', 9000); ch(K, fl('highpass', 220), cv(metalIR(SR, 320, 2600, 26, 0.0025, 0.007, 51)), g.bl, g.enLp); ch(M, cv(metalIR(SR, 1700, 8200, 34, 0.0009, 0.0035, 53)), g.cm, g.enLp); g.enLp.connect(g.en);
  // The cone intake breathes with its own rushing air.
  const inA = gn(1); ch(nLp, g.airI).connect(inA.gain); ch(I, inA, g.inLp, g.inLp2, g.in); ch(I, g.hissHp, g.hiss, g.in);
  L.connect(g.opE); L.connect(g.opI); for (const f of [g.exLp, g.exLp2]) g.opE.connect(f.frequency); for (const f of [g.inLp, g.inLp2]) g.opI.connect(f.frequency);
  ch(W, cv(bodyIR(SR)), g.wh);
  // Two places on the car. Front: engine, cone and gears. Rear: the tailpipe. Each has its own level, shade and side.
  for (const k of ['en', 'ex', 'gb']) { g[k + 'Sh'] = fl('lowpass', 20000); g[k + 'P'] = ctx.createStereoPanner(); ch(g[k + 'S'], g[k + 'Sh'], g[k + 'G'], g[k + 'P']); g[k + 'S'].gain.value = 1; g[k + 'G'].gain.value = 1; } g.en.connect(g.enS); g.in.connect(g.enS); g.wh.connect(g.gbS); g.ex.connect(g.exS);
  for (const [s, az, far, seed] of [['exP', 0, 1, 11], ['enP', 0, 0.2, 23], ['gbP', 0, 0.4, 37]]) { g[s].connect(g.dry); ch(g[s], cv(cabinIR(SR, 0, az, far, seed), cabinIR(SR, 1, az, far, seed)), g.wet); }
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 4; lim.ratio.value = 16; lim.attack.value = 0.002; lim.release.value = 0.15; g.dry.connect(g.cab); g.wet.connect(g.cab); g.fade = gn(1); ch(g.cab, g.inG, g.vol, lim, g.fade, ctx.destination);
  g.set = (now) => { const s = (p, v) => (now ? (p.value = v) : p.setTargetAtTime(v, ctx.currentTime, 0.03)), o = (V.exOpen / 100) * 1.5708, k = 0.1, q = ON.mod ? 1 : 0, op = (q * V.mLoad) / 100;
    s(g.stock.gain, REF.stock * k * Math.cos(o)); s(g.open.gain, REF.open * k * Math.sin(o)); s(g.clear.gain, REF.pulse * k * Math.pow(V.exClear / 100, 1.5)); s(g.en.gain, ON.en ? 1 : 0); s(g.bl.gain, REF.block * k * db(V.blLoud)); s(g.cm.gain, REF.cams * k * db(V.cmLoud)); s(g.enLp.frequency, V.enBright); s(g.bass.gain, V.exBass); const h = V.belHz / 100; s(g.belG.gain, -Math.pow(V.bellow / 100, 1.3) * 5.2); s(g.dk.gain, -0.92 * Math.min(1, V.bellow / 60)); s(g.b0.frequency, 86 * h); s(g.f1.frequency, 310 * h); s(g.f2.frequency, 560 * h); s(g.m1.gain, -175 * h); s(g.m2.gain, -290 * h); s(g.ex.gain, ON.ex ? db(V.exLoud) : 0); s(g.hiss.gain, db(V.inHiss)); s(g.in.gain, ON.in ? REF.intake * k * db(V.inLoud) : 0); s(g.wh.gain, ON.wh ? REF.whine * k * 2 * db(V.whLoud) : 0);
    for (const f of [g.exLp, g.exLp2]) s(f.frequency, V.exBright * (1 - 0.6 * op)); for (const f of [g.inLp, g.inLp2]) s(f.frequency, V.inBright * (1 - 0.6 * op)); s(g.opE.gain, V.exBright * 1.4 * op); s(g.opI.gain, V.inBright * 1.2 * op);
    s(g.air.gain, ((q * V.mAir) / 100) * 3); s(g.airI.gain, ((q * V.mAir) / 100) * 2.4); s(g.jit.gain, ((q * V.mJit) / 100) * 0.0011); s(g.edge.gain, ((-q * V.mEdge) / 100) * 9e-6);
    g.room(now); s(g.vol.gain, db(V.vol - 11)); };
  // place: where the camera is, from ears().
  g.place = (e, now) => { if (e.inside !== g.in_) { g.in_ = e.inside; g.room(now); } const s = (p, v) => (now ? (p.value = v) : p.setTargetAtTime(v, ctx.currentTime, 0.05)); for (const k of ['en', 'ex', 'gb']) { s(g[k + 'G'].gain, e[k].gain); s(g[k + 'Sh'].frequency, e[k].cut); s(g[k + 'P'].pan, e[k].pan); } };
  // The cabin counts only when the camera sits in the car. Outside, nothing muffles the sound.
  g.in_ = 0; g.room = (now) => { const s = (p, v) => (now ? (p.value = v) : p.setTargetAtTime(v, ctx.currentTime, 0.06)), q = ON.cab ? g.in_ : 0, c = (q * V.space) / 100; s(g.wet.gain, Math.sin(c * 1.5708)); s(g.dry.gain, Math.cos(c * 1.5708)); s(g.cab.frequency, 20000 * Math.pow(0.03, (q * V.cabin) / 100)); s(g.inG.gain, db(q * V.inside)); };
  g.set(true); return g;
}
// How each end of the car reaches the camera. The body shades the end that points away: quieter and duller.
function ears(cam = window.lab.camera, D = window.lab.D) {
  const flat = { gain: 1, cut: 20000, pan: 0 }; if (!cam) return { en: flat, ex: flat, gb: flat, inside: 0 };
  const m = cam.matrixWorld.elements, c = Math.cos(D.h), s = -Math.sin(D.h), x = m[12] - D.x, y = m[13], z = m[14] - D.z, inside = Math.abs(x * c + z * s + 0.1) < 1.3 && Math.abs(z * c - x * s) < 0.75 && y > 0.6 && y < 1.4 ? 1 : 0; const hum = inside ? 1 : Math.pow(1.3 / Math.max(1.3, Math.hypot(1.4 * c - x, 0.6 - y, 1.4 * s - z)), 2);
  if (!ON.pos) return { en: flat, ex: flat, gb: { ...flat, gain: hum }, inside };
  const far = Math.hypot(x, y - 0.5, z) || 1, face = inside ? 0 : (x * c + z * s) / far, out = { inside };
  // The gearbox hums into the cabin. Outside, only an ear close to the engine hears it.
  for (const [k, at, up, way, hide] of [['en', 1.55, 0.6, 1, 1], ['ex', -2.05, 0.3, -1, 1], ['gb', 0.9, 0.3, 1, 0.15]]) {
    const dx = at * c - x, dy = up - y, dz = at * s - z, d = Math.hypot(dx, dy, dz), shade = hide * (V.split / 100) * (1 - way * Math.min(1, Math.max(-1, face * 1.25))) / 2;
    out[k] = { gain: db(-26 * shade) * (inside ? 1 : Math.min(4, Math.pow(6 / Math.max(1.2, d), 1.6 * V.dist / 100))), cut: 20000 * Math.pow(0.05, shade), pan: Math.max(-1, Math.min(1, ((dx * m[0] + dy * m[1] + dz * m[2]) / Math.max(1, d)) * (V.pan / 100) * 1.4)) };
  }
  out.gb.gain = hum; return out;
}
// What the engine needs to know about the car, read from the studio.
function car() { const D = window.lab.D, joined = D.shift <= 0; return { rpm: D.rpm, gas: joined ? D.gas : 0, v: Math.abs(D.vx * Math.cos(D.h) - D.vz * Math.sin(D.h)), first: joined && String(D.gear) === '1' ? 1 : 0, gear: joined ? Number(D.gear) || 0 : 0, vtec: ON.vt ? 1 : 0, bite: V.bite / 100, belAt: V.belAt, belW: V.belW, foot: V.foot / 50, teeth: V.whPitch, rough: V.whRough / 100, shake: ON.mod ? V.whShake / 100 : 0 }; }
const driving = () => document.body.classList.contains('drive');
async function make(c, t = {}) { const u = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' })); await c.audioWorklet.addModule(u); URL.revokeObjectURL(u); const n = new AudioWorkletNode(c, 'car-engine', { numberOfInputs: 0, outputChannelCount: [8], processorOptions: t }); return { n, g: graph(c, n) }; }
function feed() { loop = 0; if (!on || !driving()) return rest(); node.port.postMessage(car()); g.place(ears()); loop = requestAnimationFrame(feed); }
function rest() { if (g && ctx?.state === 'running') { g.fade.gain.setTargetAtTime(0, ctx.currentTime, 0.03); setTimeout(() => { if (!loop) ctx.suspend(); }, 160); } }
const halt = () => { cancelAnimationFrame(loop); loop = 0; rest(); };
let making = null; // Quick clicks share one start.
async function wake() { if (!on || !driving() || document.hidden || loop) return; making ??= (async () => { ctx = new AudioContext({ sampleRate: 44100, latencyHint: 'interactive' }); const m = await make(ctx); node = m.n; g = m.g; g.place(ears(), true); })(); await making; if (!on || !driving() || loop) return; await ctx.resume(); g.fade.gain.setTargetAtTime(1, ctx.currentTime, 0.05); if (!loop) loop = requestAnimationFrame(feed); }
/*RIDE*/
new MutationObserver(() => { countOn(); driving() ? wake() : halt(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] }); document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); else wake(); });
// Z presses the gas pedal half way. W or the up arrow still gives it all.
let half = false, full = false, pressed = 0; const HALF = 0.5;
// The studio makes its car after this script starts, so the pedal waits for it.
const fitPedal = () => { if (!window.lab?.D) return setTimeout(fitPedal, 200); pressed = window.lab.D.gas; Object.defineProperty(window.lab.D, 'gas', { configurable: true, enumerable: true, get: () => pressed, set: (v) => { pressed = half && !full && v > HALF ? Math.max(HALF, Math.min(v, pressed - 0.03)) : v; } }); };
fitPedal();
const pedal = (e, down) => { if (e.code === 'KeyW' || e.code === 'ArrowUp') { full = down; if (!down && half) setTimeout(() => half && dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w', bubbles: true })), 0); } if (e.code !== 'KeyZ' || !driving() || (down && (e.metaKey || e.ctrlKey || e.altKey))) return; e.stopImmediatePropagation(); e.preventDefault(); if (down && e.repeat) return; half = down;
  // The studio hears the same gas key; only its strength differs.
  if (down) { if (!full) dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w', bubbles: true })), (full = false); } else if (!full) dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w', bubbles: true })); };
addEventListener('keydown', (e) => e.isTrusted && pedal(e, true), true); addEventListener('keyup', (e) => e.isTrusted && pedal(e, false), true); addEventListener('blur', () => { if (half) dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w', bubbles: true })); half = full = false; });
window.engineSound = { pedal, sound, V, ON, car, ears, make, get ctx() { return ctx; } };
})();

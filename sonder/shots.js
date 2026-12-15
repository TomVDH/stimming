// @ts-check
// Sonder: the slow TV cuts. Each shot is a start, an end and a length.
// The rare rooms come from the room shader's own hash, read back once.
import { gardenFloor } from '../shared/megacity/vancouver.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderMaterial, WebGLRenderTarget, Vector2, Vector3, GLSL3, NearestFilter } from 'three';

// The same tests as rmRoom in shared/megacity/near/rooms.js.
const FS = /* glsl */`
precision highp float;
uniform sampler2D tPlan;
uniform vec2 uAt;
out vec4 o;
float h2(vec2 p) { return fract(sin(p.x * 41.3 + p.y * 289.1) * 15731.743); }
void main() {
  vec2 at = floor(gl_FragCoord.xy) + uAt;
  vec4 pl = texelFetch(tPlan, ivec2(at), 0);
  float ow = mod(pl.w, 1024.0), use = floor(mod(pl.z, 256.0) / 32.0), deep = mod(pl.z, 32.0);
  float seed = h2(vec2(ow, at.y)) * 97.0;
  bool roomy = pl.z > 0.0 && use < 1.5 && pl.y - pl.x > 2.4 && deep > 3.2 && ow == at.x;
  float rare = h2(vec2(seed, 90.0)) < 0.0012 ? 1.0 : h2(vec2(seed, 92.0)) < 0.025 ? 0.6 : h2(vec2(seed, 91.0)) < 0.014 ? 0.4 : 0.0;
  o = vec4(roomy ? rare : 0.0, 0.0, 0.0, 1.0);
}`;
/**
 * The windows of a slot whose rooms hold a rare find.
 * @param {import('three').WebGLRenderer} renderer
 * @param {any} plan The book's plan texture.
 * @param {{ x0: number, y0: number, cols: number, floors: number }} slot
 * @returns {{ floor: number, col: number }[]}
 */
export function rareRooms(renderer, plan, slot) {
  const rt = new WebGLRenderTarget(slot.cols, slot.floors, { minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
  const mat = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FS, uniforms: { tPlan: { value: plan }, uAt: { value: new Vector2(slot.x0, slot.y0) } }, depthTest: false });
  const quad = new FullScreenQuad(mat), px = new Uint8Array(slot.cols * slot.floors * 4), was = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  quad.render(renderer);
  renderer.readRenderTargetPixels(rt, 0, 0, slot.cols, slot.floors, px);
  renderer.setRenderTarget(was);
  quad.dispose(); mat.dispose(); rt.dispose();
  const out = [];
  for (let i = 0; i < slot.cols * slot.floors; i++) if (px[i * 4] > 50) out.push({ floor: Math.floor(i / slot.cols), col: i % slot.cols });
  return out;
}

/** Every shot runs this many times its own length. */
const SLOW = 2.4;
/** The order of the cuts: a wide or moving shot sits between two tight ones. */
const ORDER = ['rise', 'garden', 'room', 'below', 'rare', 'along', 'room', 'orbit', 'rare', 'crest', 'room', 'down', 'rare', 'rack'];
const DEG = 180 / Math.PI;
/**
 * The cutter. Each call gives the next shot.
 * y: metres; yaw: degrees; mm: the lens; px: metres aside; low: 1 puts the eye at the street.
 * @param {{ tower: any, top: number, low: number, hx: number, hz: number, life: any, rare: { floor: number, col: number }[], rng?: () => number }} o
 */
export function makeCutter({ tower, top, low, hx, hz, life, rare, rng = Math.random }) {
  const slot = tower.slot, glass = tower.faces.filter(f => f.cols.length > 0 && !f.podium && f.width > 5);
  const V = new Vector3(), pick = a => a[Math.floor(rng() * a.length)], side = () => rng() < 0.5 ? -1 : 1;
  let at = Math.floor(rng() * ORDER.length), seen = [];
  // A window, as the camera's own numbers: turn, height, metres aside.
  const aimAt = (face, floor, col) => {
    const u = (col - face.col0 + 0.5) * face.pitch;
    V.copy(face.normal).transformDirection(tower.group.matrixWorld);
    const yaw = Math.atan2(V.x, V.z);
    V.copy(face.origin).addScaledVector(face.tangent, u);
    tower.group.localToWorld(V);
    return { yaw: yaw * DEG, y: V.y + (floor + 0.5) * face.floorH, px: (V.x - hx) * Math.cos(yaw) - (V.z - hz) * Math.sin(yaw) };
  };
  const faceOf = col => glass.find(f => col >= f.col0 && col < f.col0 + f.cols.length);
  const litRoom = () => {
    for (let k = 0; k < 300; k++) {
      const f = pick(glass), floor = Math.floor(rng() * f.floors), col = f.col0 + Math.floor(rng() * f.cols.length), id = `${floor}/${col}`;
      if (life.state(slot, floor, col) !== 'lit' || life.shut(slot, floor, col) || seen.includes(id)) continue;
      seen = [id, ...seen].slice(0, 12);
      return aimAt(f, floor, col);
    }
    return null;
  };
  const rareRoom = () => {
    const open = rare.filter(r => faceOf(r.col) && !seen.includes(`${r.floor}/${r.col}`));
    if (!open.length) return null;
    const r = pick(open), f = faceOf(r.col);
    seen = [`${r.floor}/${r.col}`, ...seen].slice(0, 12);
    // Its light comes on and its shutters open before the cut.
    life.tap(slot, r.floor, r.col, true);
    life.blind(slot, r.floor, r.col, false);
    return aimAt(f, r.floor, r.col);
  };
  // A slow drift over a room, from just beside it.
  const tight = (r, mm, secs) => { const s = side(); return { from: { ...r, px: r.px + s * 1.1, mm }, to: { ...r, px: r.px - s * 0.7, y: r.y + 0.25, mm: mm * 1.07 }, secs }; };
  const make = {
    garden: () => { const f = pick(glass.filter(g => !g.nook)), n = f.cols.length, floor = gardenFloor(f.floors), s = side(), r = aimAt(f, floor, f.col0 + Math.floor(n / 2)); return f.floors < 30 ? null : { from: { ...r, px: r.px - s * 4, mm: 560 }, to: { ...r, px: r.px + s * 4, mm: 600 }, secs: 17 }; },
    room: () => { const r = litRoom(); return r && tight(r, 720 + rng() * 380, 11 + rng() * 4); },
    rare: () => { const r = rareRoom(); return r && tight(r, 1000 + rng() * 300, 13); },
    rise: () => { const r = litRoom(), mm = 380 + rng() * 120; return r && { from: { ...r, y: r.y - 5, mm }, to: { ...r, y: r.y + 5, mm }, secs: 15 }; },
    down: () => { const r = litRoom(), mm = 380 + rng() * 120; return r && { from: { ...r, y: r.y + 5, mm }, to: { ...r, y: r.y - 5, mm }, secs: 15 }; },
    along: () => { const r = litRoom(), s = side(), mm = 480 + rng() * 120; return r && { from: { ...r, px: -s * 8, mm }, to: { ...r, px: s * 8, mm }, secs: 17 }; },
    orbit: () => { const r = litRoom(), s = side(), yaw = (r?.yaw ?? 0) + s * 34, y = low + (top - low) * (0.35 + rng() * 0.4); return { from: { y, yaw, px: 0, mm: 210 }, to: { y: y + 3, yaw: yaw - s * 13, px: 0, mm: 220 }, secs: 16 }; },
    below: () => { const s = side(), yaw = (pick(glass) ? rng() * 360 : 0), y = low + (top - low) * 0.5; return { from: { y, yaw, px: 0, mm: 190, low: 1 }, to: { y: y + 14, yaw: yaw + s * 5, px: 0, mm: 215, low: 1 }, secs: 16 }; },
    crest: () => { const yaw = rng() * 360, s = side(); return { from: { y: top - 20, yaw, px: 0, mm: 270 }, to: { y: top - 2, yaw: yaw + s * 8, px: 0, mm: 250 }, secs: 18 }; },
    rack: () => { const r = litRoom(), s = side(); return { from: { y: r?.y ?? 80, yaw: (r?.yaw ?? 0) + 24 * s, px: -11 * s, mm: 300 }, to: { y: (r?.y ?? 80) + 1, yaw: (r?.yaw ?? 0) + 21 * s, px: -10 * s, mm: 310 }, secs: 14, rack: true }; },
  };
  return () => {
    for (let k = 0; k < ORDER.length; k++) {
      const kind = ORDER[at++ % ORDER.length], shot = make[kind]();
      if (shot) return { kind, ...shot, secs: shot.secs * SLOW };
    }
    return { kind: 'orbit', ...make.orbit() };
  };
}

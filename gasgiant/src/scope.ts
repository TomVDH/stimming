// The briefing's telescope on WebGPU: the shared probe camera behind a shared wavelength filter.
import type { RenderTarget, WebGPURenderer } from 'three/webgpu';
import { makeBand, makeProbeCam } from '../../shared/probecam-tsl.js';
import { bandFlat, bandUniforms, probeBand, probeFlat, probeLook, probeUniforms, type BandNumbers, type ProbeNumbers } from '../../shared/probecam.js';
import { PROBE_FX, PROBEBAND_FX, PROBECAM_FX, PROBEFAULTS_FX, PROBEFILM_FX, PROBETONE_FX } from '../../shared/probecam-fx.js';
import { fxRows } from '../../shared/fxrows.js';
import { fxPreset, fxStored } from '../../shared/fx-presets.js';
import type { FxSpec } from '../../shared/fx-spec.js';
import { SLIPS, slipOf } from './slips.js';

/** One telescope picture. A new object is a new exposure. */
export interface Scope { camera: ProbeNumbers; band: BandNumbers | null;
  // A bad link: the share of blocks that is black, and the strength of the compression.
  gate?: [number, number];
  // The camera's name, for its data line.
  name?: string }

// One telescope on colour film, soft with air. Each picture has its own filter.
const LOOK = probeLook('zond7')!;
// Four probes, on the telescope's film: pale, soft and grainy. Each later one is sharper.
const FILM = { fps: 6, colour: 1, sat: 0.35, tintG: 0.98, tintB: 0.9 };
const PROBES = [
  { name: 'probe of 2064', band: 'halpha', tint: 0, ...FILM, lines: 420, blur: 3.4, halo: 0.08, grain: 17, grainSize: 1.6, water: 0.12 },
  { name: 'probe of 2097', band: 'halpha', tint: 0, ...FILM, lines: 480, blur: 2.6, halo: 0.1, grain: 16, grainSize: 1.6, water: 0.12 },
  { name: 'probe of 2141', band: 'halpha', tint: 0, ...FILM, lines: 520, blur: 2.3, halo: 0.1, grain: 15, grainSize: 1.6, water: 0.1 },
  { name: 'probe of 2203', band: 'halpha', tint: 0, ...FILM, lines: 600, blur: 2, halo: 0.1, grain: 14, grainSize: 1.6, water: 0.1 },
];
// The probes of the long run in brief.ts, one camera each. A picture is a still, so its grain and its faults stand still.
// FILM is the start of each one. The rest is that camera's own: its lens, its film or tube, and its fault.
const PLATE = { ...FILM, animate: 0, colour: 0, grainSize: 1.6 };
const RUN: Record<string, any>[] = [
  // 15: the picture with a ship in it. Old damage, lost lines, a shaken tape.
  { name: 'probe of 2203, damaged', band: 'halpha', ...PLATE, lines: 520, blur: 1.8, halo: 0.2, grain: 15, grainSize: 1.6, contrast: 1, lift: 0.02, ceil: 0.92, water: 0.35, dust: 0.6, shade: 0.3,
    lineNoise: 4, streak: 14, streakLen: 110, jitter: 0.8, lost: 1.6, tintG: 0.965, tintB: 0.86 },
  // 16: the shutter stayed open too long. Fog in the lens.
  { name: 'probe of 2071', band: 'red', ...PLATE, lines: 300, blur: 2.8, halo: 0.5, grain: 18, lift: 0.04, ceil: 0.9, water: 0.2, tintG: 0.97, tintB: 0.88 },
  // 17: a television tube. Its lines show, and each has its own light.
  { name: 'probe of 2078', band: 'halpha', ...PLATE, lines: 260, blur: 1.6, halo: 0.12, grain: 8, lineNoise: 6, jitter: 1, raster: 0.35, ghost: 0, noise: 4, tintR: 0.97, tintG: 0.98, tintB: 0.96 },
  // 18: film scanned in strips.
  { name: 'probe of 2084', band: 'orange', ...PLATE, lines: 460, blur: 2, halo: 0.06, grain: 13, stripes: 0.07, stripeW: 26, stripeDir: 1, seam: 0.035, water: 0.3, lift: 0.02 },
  // 19: one line at each turn of the probe. The lines wander.
  { name: 'probe of 2091', band: 'nir', ...PLATE, lines: 320, blur: 1.6, grain: 9, wobble: 2.4, bend: 0.05, lineNoise: 3, lost: 1, contrast: 1.1, tintG: 0.99, tintB: 0.95 },
  // 20: too much light, on coarse film.
  { name: 'probe of 2104', band: 'green', ...PLATE, lines: 420, blur: 2.2, halo: 0.42, grain: 22, grainSize: 2.3, contrast: 1.3, ceil: 0.92, dust: 0.7, tintG: 0.97, tintB: 0.86 },
  // 21: a long exposure in the dark. Cosmic rays cross the film.
  { name: 'probe of 2112', band: 'red', ...PLATE, lines: 520, blur: 1.8, halo: 0.16, grain: 21, noise: 5, hits: 1.6, hitLen: 7, glow: 0.35, lift: 0.03 },
  // 22: a square frame, and the planet runs out of its side. The film dried with stains.
  { name: 'probe of 2119', band: 'halpha', ...PLATE, frame: 1, lines: 420, blur: 1.4, grain: 13, water: 0.75, dust: 1.1, contrast: 1.12, tintG: 0.975, tintB: 0.88 },
  // 23: the probe turned while the shutter was open.
  { name: 'probe of 2127', band: 'orange', ...PLATE, lines: 440, blur: 1.6, halo: 0.14, grain: 15, water: 0.1 },
  // 24: the signal ends before the picture does.
  { name: 'probe of 2149', band: 'halpha', ...PLATE, lines: 480, blur: 1.3, grain: 10, lineNoise: 4.5, jitter: 0.7, lost: 1.6, tintR: 0.98, tintG: 0.98, tintB: 0.93 },
  // 25: a dark tail follows each bright edge on its line.
  { name: 'probe of 2158', band: 'ch4w', ...PLATE, lines: 500, blur: 2, halo: 0.1, grain: 14, undershoot: 1.3, lineNoise: 2, tintG: 0.985, tintB: 0.92 },
  // 26: a night picture, pushed. Coarse grain, and light at the readout corner.
  { name: 'probe of 2169', band: 'clear', ...PLATE, lines: 460, blur: 2, halo: 0.2, grain: 24, grainSize: 2.1, glow: 0.5, lift: 0.035 },
  // 27: the focus is wrong.
  { name: 'probe of 2180', band: 'red', ...PLATE, lines: 260, blur: 5, halo: 0.3, grain: 12, grainSize: 1.2, tintG: 0.965, tintB: 0.86 },
  // 28: a clean one. A worn print, with its corners dark.
  { name: 'probe of 2191', band: 'halpha', ...PLATE, lines: 600, blur: 2, halo: 0.12, grain: 16, shade: 0.45, dust: 0.6, contrast: 1.15 },
  // 29: tape noise. Bright streaks along the lines.
  { name: 'probe of 2214', band: 'orange', ...PLATE, lines: 520, blur: 1.5, grain: 9, lineNoise: 5, streak: 18, streakLen: 70, jitter: 1.2, tintR: 0.98, tintG: 0.985, tintB: 0.94 },
  // 30: a wide lens. It bends the horizon.
  { name: 'probe of 2225', band: 'halpha', ...PLATE, lines: 520, blur: 2.2, halo: 0.22, grain: 16, warp: 0.05, shade: 0.4 },
  // 31: too fast past the clouds.
  { name: 'probe of 2234', band: 'nir', ...PLATE, lines: 480, blur: 1.4, grain: 14, lost: 0.4 },
  // 32: hard radiation at the edge of the night.
  { name: 'probe of 2246', band: 'red', ...PLATE, lines: 480, blur: 2, halo: 0.1, grain: 19, hits: 2.4, hitLen: 5, noise: 4, lift: 0.025 },
  // 33: a filter that shows only the high cloud.
  { name: 'probe of 2257', band: 'ch4m', ...PLATE, lines: 540, blur: 2.2, halo: 0.15, grain: 15, water: 0.3, contrast: 1.1, tintR: 0.97, tintG: 0.98, tintB: 0.95 },
  // 34: low over the clouds. The last lines are gone.
  { name: 'probe of 2268', band: 'orange', ...PLATE, lines: 440, blur: 2.4, halo: 0.3, grain: 17, lost: 1.2, lineNoise: 4, jitter: 0.8 },
  // 35: the fall has begun, and the picture is a smear.
  { name: 'probe of 2279', band: 'halpha', ...PLATE, lines: 440, blur: 2, grain: 18, halo: 0.2, streak: 10, streakLen: 50, lineNoise: 3 },
  // 36: cloud on every side. The lens is wet.
  { name: 'probe of 2288', band: 'red', ...PLATE, lines: 380, blur: 3.4, halo: 0.55, grain: 19, water: 0.35, dust: 0.4, contrast: 0.95, lift: 0.03, tintG: 0.97, tintB: 0.88 },
];
const FILTERS = [...['uv', 'uvfalse', 'halpha'], ...PROBES.map(p => p.band), ...RUN.map(p => p.band as string)].map(id => probeBand(id)!);
const CAMERA: FxSpec[] = [PROBE_FX, PROBETONE_FX, PROBEFILM_FX, PROBEFAULTS_FX].map(fx => ({ ...fx, group: fx.group.replace('Spacecraft', 'Telescope') }));
const FILTER: FxSpec[] = FILTERS.map((_, i) => ({ ...PROBEBAND_FX, id: `scope${i + 1}`, group: i < 3 ? `Telescope filter ${i + 1}` : `Filter, ${[...PROBES, ...RUN][i - 3].name}` }));
// The cameras of the three old photographs, the infrared picture and the papers. 0.4545 passes the photograph's own tone.
const PLAIN = { fps: 60, gain: 1, colour: 0, regRx: 0, regRy: 0, regBx: 0, regBy: 0, shade: 0, warp: 0, noise: 0, gamma: 0.4545, rangeLo: 0, rangeHi: 1, contrast: 1, lift: 0, ceil: 1, sat: 0, tintR: 1, tintG: 1, tintB: 1,
  grain: 0, grainSize: 1, chroma: 0, halo: 0, water: 0, dust: 0, animate: 1, expo: 0.25 };
// The star's pulse steps with the grain, once a frame at `fps`.
const PHOTOS = [
  { name: 'survey negative', fps: 6, lines: 900, blur: 0.8, grain: 7, grainSize: 1.5, water: 0.12, dust: 0.45, ceil: 0.94, colour: 1, sat: 1, tintR: 0.95, tintG: 0.98 },
  { name: 'print', fps: 8, lines: 760, blur: 1, grain: 20, grainSize: 1.6, contrast: 1.1, tintG: 0.97, tintB: 0.9 },
  { name: 'digital', fps: 4, lines: 150, square: 1, noise: 13, bits: 6, tintR: 0.9, tintG: 0.98 },
  // Not a photograph of the star: this camera takes the live planet.
  { name: 'infrared', fps: 6, lines: 480, blur: 2.2, halo: 0.03, grain: 14, grainSize: 1.6, water: 0.1, colour: 1, sat: 1 },
  // The scanned papers, then the photocopies.
  { name: 'scans', fps: 8, lines: 1080, blur: 0.25, grain: 4, grainSize: 1.2, ceil: 0.97, colour: 1, sat: 1, tintG: 0.985, tintB: 0.95 },
  { name: 'photocopies', fps: 8, lines: 1000, blur: 0.3, grain: 3, grainSize: 1.2, contrast: 1.08, ceil: 0.97, tintR: 0.96, tintB: 0.99 },
  // The observatory's film.
  { name: 'old film', fps: 12, lines: 700, blur: 1.1, halo: 0.12, grain: 13, grainSize: 1.7, contrast: 1.12, water: 0.12, dust: 0.5, ceil: 0.92, tintG: 0.985, tintB: 0.94 },
  ...PROBES.map(({ band, tint, ...set }) => set),
  { name: 'white infrared', fps: 6, lines: 640, blur: 1.7, halo: 0.08, grain: 17, grainSize: 1.6, contrast: 1.1, water: 0.1, tintG: 0.95, tintB: 0.86 },
  ...RUN.map(({ band, ...set }) => set as { name: string }),
];
// The first photograph of the long run, and its filter.
const FIRST = PHOTOS.length - RUN.length, SIEVE = 3 + PROBES.length;
const SHOWN = ['fps', 'lines', 'bits', 'blur', 'halo', 'contrast', 'lift', 'ceil', 'tintR', 'tintG', 'tintB', 'noise', 'grain', 'grainSize', 'water', 'dust', 'square', 'animate', 'expo'];
const PHOTO: FxSpec[] = PHOTOS.map(({ name }, i) => ({ ...PROBECAM_FX, id: `photo${i + 1}`, group: `Photograph ${i + 1}, ${name}`, sections: undefined }));
const own = (toy: string, fx: FxSpec) => ({ ...fxPreset(toy, fx.id), ...fxStored(toy, fx.id, fx.rows.map(r => r[0])) });

/** The pictures, and their Dev rows. */
export function scopes(toy: string, onChange: () => void) {
  // The camera's rate stands above Film's, so each Film frame moves.
  const camera = Object.assign(probeFlat(LOOK), { fps: 60, lines: 620, blur: 2.6, halo: 0.35, water: 0.1, lift: 0.015, animate: 1, expo: 0.25 }, ...CAMERA.map(fx => own(toy, fx)));
  const filters = FILTERS.map((b, i) => Object.assign(bandFlat(b), i < 3 || i >= SIEVE ? {} : { tint: PROBES[i - 3].tint }, own(toy, FILTER[i])));
  const photos = PHOTOS.map(({ name, ...set }, i) => Object.assign(probeFlat(LOOK), PLAIN, set, own(toy, PHOTO[i])));
  const build = (): Scope[] => [...FILTERS.slice(0, 3).map((b, i) => ({ camera: probeUniforms(LOOK, camera), band: bandUniforms(b, filters[i]) })),
    ...photos.map((p, i) => {
      const own = i >= FIRST ? i - FIRST + SIEVE : i > 6 && i < 7 + PROBES.length ? i - 4 : 0;
      return { camera: probeUniforms(LOOK, p), band: own < 3 ? null : bandUniforms(FILTERS[own], filters[own]), name: PHOTOS[i].name };
    })];
  let shots = build();
  const redo = () => { shots = build(); onChange(); };
  return {
    camera, filters, photos, redo,
    get shots() { return shots; },
    rows: [...CAMERA.flatMap(fx => fxRows(fx, camera, redo)), ...FILTER.flatMap((fx, i) => i < SIEVE ? fxRows(fx, filters[i], redo) : []),
      // A camera of the long run shows only what it uses.
      ...PHOTO.flatMap((fx, i) => fxRows(fx, photos[i], redo, { only: i < FIRST ? SHOWN : Object.keys(PHOTOS[i]) }))],
  };
}

export function makeScope(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer) {
  const camera = makeProbeCam(T, G, renderer), band = makeBand(T, G), input = camera.input as RenderTarget;
  // Half floats keep the dark side smooth through the filter.
  const plate = new G.RenderTarget(1, 1, { type: G.HalfFloatType, depthBuffer: false });
  const material = new G.NodeMaterial();
  material.depthTest = material.depthWrite = false;
  // A lost block is black. The grid is 12 blocks high, as in the coarsest picture.
  const gate = T.uniform(0), grid = T.uniform(new G.Vector2(21, 12)), cell = T.uv().sub(0.5).mul(grid).add(32).floor();
  const kept = T.step(gate, T.fract(T.sin(T.dot(cell, T.vec2(12.9898, 78.233))).mul(43758.5453)).mul(0.98).add(0.01));
  // This pass has its top at 0.
  // The data line lies on the film, so the camera's blur, lines and grain take it too. x, y: its foot. z, w: its size.
  const slip = T.uniform(new G.Vector4(0, 0, 0, 1)), none = new G.Texture(), at = T.vec2(T.uv().x, T.uv().y.oneMinus()).sub(slip.xy).div(slip.zw), line: any = T.texture(none, at);
  const on = T.step(0, at.x).mul(T.step(at.x, 1)).mul(T.step(0, at.y)).mul(T.step(at.y, 1)).mul(T.step(0.0001, slip.z));
  const photo = T.mix(band.node(T.texture(plate.texture, T.uv()).rgb), T.vec3(line.r.mul(0.72)), line.g.mul(on).mul(0.9));
  material.fragmentNode = T.vec4(photo.mul(kept), 1);
  const caption = (name: string | undefined, asp: number) => {
    const own = name ? SLIPS[name] : undefined;
    if (!own) return slip.value.set(0, 0, 0, 1);
    // A square picture and a narrow screen shrink the line.
    const { map, wide } = slipOf(G, own), room = own.x === 0.5 ? Math.min(1, 0.94 / asp) : 0.94, w = Math.min(room, 0.064 * (own.big ?? 1) * wide / asp), h = w * asp / wide;
    line.value = map;
    slip.value.set(0.03 + (0.94 - w) * own.x, 0.955 - h, w, h);
  };
  const quad = new G.QuadMesh(material);
  let shot: Scope | undefined, taken = 0, burst = 0;
  // The shared camera's block compression, in three steps from coarse to fine.
  const squeeze = (k: number) => {
    const step = Math.ceil(k * 3);
    if (step === burst || !shot) return;
    burst = step;
    const { camera: own } = shot;
    camera.set(step ? { ...own, lines: [own.lines, 280, 168, 96][step], fx: { ...own.fx, blocks: [0, 22, 34, 44][step] } } : own);
  };
  // The shared camera draws to the screen. This turns it to Film's frame.
  // The project declarations are r170. This method is from r186.
  const screen = renderer as unknown as { setOutputRenderTarget(rt: RenderTarget | null): void };
  const onto = (out: RenderTarget | null, paint: () => void) => {
    screen.setOutputRenderTarget(out);
    try { paint(); } finally { screen.setOutputRenderTarget(null); }
  };
  return {
    /** The finished picture goes here, in display colour. */
    plate,
    /** False between the camera's own frames. */
    due(next: Scope, w: number, h: number) {
      if (next !== shot) {
        shot = next;
        burst = 0;
        camera.set(next.camera);
        band.set(next.band);
        caption(next.name, w / h);
      }
      if (plate.width !== w || plate.height !== h) {
        plate.setSize(w, h);
        grid.value.set(12 * w / h, 12);
        camera.setSize(w, h);
        caption(next.name, w / h);
      }
      return camera.due(performance.now() / 1000);
    },
    /** Shows the held frame. */
    hold(out: RenderTarget | null) { onto(out, () => camera.present()); },
    /** again: the last exposure once more, with the same grain. */
    shoot(still: boolean, out: RenderTarget | null, again = false) {
      if (!again) taken = performance.now() / 1000;
      const [lost, squeezed] = shot?.gate ?? [0, 0];
      gate.value = lost;
      squeeze(squeezed);
      renderer.setRenderTarget(input);
      quad.render(renderer);
      onto(out, () => camera.render(taken, still));
    },
  };
}

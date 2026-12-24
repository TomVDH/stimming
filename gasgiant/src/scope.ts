// The briefing's telescope on WebGPU: the shared probe camera behind a shared wavelength filter.
import type { RenderTarget, WebGPURenderer } from 'three/webgpu';
import { makeBand, makeProbeCam } from '../../shared/probecam-tsl.js';
import { bandFlat, bandUniforms, probeBand, probeFlat, probeLook, probeUniforms, type BandNumbers, type ProbeNumbers } from '../../shared/probecam.js';
import { PROBE_FX, PROBEBAND_FX, PROBECAM_FX, PROBEFAULTS_FX, PROBEFILM_FX, PROBETONE_FX } from '../../shared/probecam-fx.js';
import { fxRows } from '../../shared/fxrows.js';
import { fxPreset, fxStored } from '../../shared/fx-presets.js';
import type { FxSpec } from '../../shared/fx-spec.js';

/** One telescope picture. A new object is a new exposure. */
export interface Scope { camera: ProbeNumbers; band: BandNumbers | null }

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
const FILTERS = [...['uv', 'uvfalse', 'halpha'], ...PROBES.map(p => p.band)].map(id => probeBand(id)!);
const CAMERA: FxSpec[] = [PROBE_FX, PROBETONE_FX, PROBEFILM_FX, PROBEFAULTS_FX].map(fx => ({ ...fx, group: fx.group.replace('Probe', 'Telescope') }));
const FILTER: FxSpec[] = FILTERS.map((_, i) => ({ ...PROBEBAND_FX, id: `scope${i + 1}`, group: i < 3 ? `Telescope filter ${i + 1}` : `Filter, ${PROBES[i - 3].name}` }));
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
];
const SHOWN = ['fps', 'lines', 'bits', 'blur', 'halo', 'contrast', 'lift', 'ceil', 'tintR', 'tintG', 'tintB', 'noise', 'grain', 'grainSize', 'water', 'dust', 'square', 'animate', 'expo'];
const PHOTO: FxSpec[] = PHOTOS.map(({ name }, i) => ({ ...PROBECAM_FX, id: `photo${i + 1}`, group: `Photograph ${i + 1}, ${name}`, sections: undefined }));
const own = (toy: string, fx: FxSpec) => ({ ...fxPreset(toy, fx.id), ...fxStored(toy, fx.id, fx.rows.map(r => r[0])) });

/** The pictures, and their Dev rows. */
export function scopes(toy: string, onChange: () => void) {
  // The camera's rate stands above Film's, so each Film frame moves.
  const camera = Object.assign(probeFlat(LOOK), { fps: 60, lines: 620, blur: 2.6, halo: 0.35, water: 0.1, lift: 0.015, animate: 1, expo: 0.25 }, ...CAMERA.map(fx => own(toy, fx)));
  const filters = FILTERS.map((b, i) => Object.assign(bandFlat(b), i < 3 ? {} : { tint: PROBES[i - 3].tint }, own(toy, FILTER[i])));
  const photos = PHOTOS.map(({ name, ...set }, i) => Object.assign(probeFlat(LOOK), PLAIN, set, own(toy, PHOTO[i])));
  const build = (): Scope[] => [...FILTERS.slice(0, 3).map((b, i) => ({ camera: probeUniforms(LOOK, camera), band: bandUniforms(b, filters[i]) })),
    ...photos.map((p, i) => {
      const own = i > 6 && i < 7 + PROBES.length ? i - 4 : 0;
      return { camera: probeUniforms(LOOK, p), band: own < 3 ? null : bandUniforms(FILTERS[own], filters[own]) };
    })];
  let shots = build();
  const redo = () => { shots = build(); onChange(); };
  return {
    camera, filters, photos, redo,
    get shots() { return shots; },
    rows: [...CAMERA.flatMap(fx => fxRows(fx, camera, redo)), ...FILTER.flatMap((fx, i) => fxRows(fx, filters[i], redo)), ...PHOTO.flatMap((fx, i) => fxRows(fx, photos[i], redo, { only: SHOWN }))],
  };
}

export function makeScope(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer) {
  const camera = makeProbeCam(T, G, renderer), band = makeBand(T, G), input = camera.input as RenderTarget;
  // Half floats keep the dark side smooth through the filter.
  const plate = new G.RenderTarget(1, 1, { type: G.HalfFloatType, depthBuffer: false });
  const material = new G.NodeMaterial();
  material.depthTest = material.depthWrite = false;
  material.fragmentNode = T.vec4(band.node(T.texture(plate.texture, T.uv()).rgb), 1);
  const quad = new G.QuadMesh(material);
  let shot: Scope | undefined, taken = 0;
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
        camera.set(next.camera);
        band.set(next.band);
      }
      if (plate.width !== w || plate.height !== h) {
        plate.setSize(w, h);
        camera.setSize(w, h);
      }
      return camera.due(performance.now() / 1000);
    },
    /** Shows the held frame. */
    hold(out: RenderTarget | null) { onto(out, () => camera.present()); },
    /** again: the last exposure once more, with the same grain. */
    shoot(still: boolean, out: RenderTarget | null, again = false) {
      if (!again) taken = performance.now() / 1000;
      renderer.setRenderTarget(input);
      quad.render(renderer);
      onto(out, () => camera.render(taken, still));
    },
  };
}

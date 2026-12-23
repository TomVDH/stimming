// The briefing's telescope on WebGPU: the shared probe camera behind a shared wavelength filter.
import type { RenderTarget, WebGPURenderer } from 'three/webgpu';
import { makeBand, makeProbeCam } from '../../shared/probecam-tsl.js';
import { bandFlat, bandUniforms, probeBand, probeFlat, probeLook, probeUniforms, type BandNumbers, type ProbeNumbers } from '../../shared/probecam.js';
import { PROBE_FX, PROBEBAND_FX, PROBEFAULTS_FX, PROBEFILM_FX, PROBETONE_FX } from '../../shared/probecam-fx.js';
import { fxRows } from '../../shared/fxrows.js';
import { fxPreset, fxStored } from '../../shared/fx-presets.js';
import type { FxSpec } from '../../shared/fx-spec.js';

/** One telescope picture. A new object is a new exposure. */
export interface Scope { camera: ProbeNumbers; band: BandNumbers }

// One telescope on colour film, soft with air. Each picture has its own filter.
const LOOK = probeLook('zond7')!, FILTERS = [probeBand('uv')!, probeBand('uvfalse')!, probeBand('halpha')!];
const CAMERA: FxSpec[] = [PROBE_FX, PROBETONE_FX, PROBEFILM_FX, PROBEFAULTS_FX].map(fx => ({ ...fx, group: fx.group.replace('Probe', 'Telescope') }));
const FILTER: FxSpec[] = FILTERS.map((_, i) => ({ ...PROBEBAND_FX, id: `scope${i + 1}`, group: `Telescope filter ${i + 1}` }));
const own = (toy: string, fx: FxSpec) => ({ ...fxPreset(toy, fx.id), ...fxStored(toy, fx.id, fx.rows.map(r => r[0])) });

/** The pictures, and their Dev rows. */
export function scopes(toy: string, onChange: () => void) {
  // The camera's rate stands above Film's, so each Film frame moves.
  const camera = Object.assign(probeFlat(LOOK), { fps: 60, lines: 620, blur: 2.6, halo: 0.35, water: 0.1, lift: 0.015, animate: 1, expo: 0.25 }, ...CAMERA.map(fx => own(toy, fx)));
  const filters = FILTERS.map((b, i) => Object.assign(bandFlat(b), own(toy, FILTER[i])));
  const build = (): Scope[] => FILTERS.map((b, i) => ({ camera: probeUniforms(LOOK, camera), band: bandUniforms(b, filters[i]) }));
  let shots = build();
  const redo = () => { shots = build(); onChange(); };
  return {
    camera, filters, redo,
    get shots() { return shots; },
    rows: [...CAMERA.flatMap(fx => fxRows(fx, camera, redo)), ...FILTER.flatMap((fx, i) => fxRows(fx, filters[i], redo))],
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
  let shot: Scope | undefined;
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
    shoot(still: boolean, out: RenderTarget | null) {
      renderer.setRenderTarget(input);
      quad.render(renderer);
      onto(out, () => camera.render(performance.now() / 1000, still));
    },
  };
}

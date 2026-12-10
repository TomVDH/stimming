// The foam field: nested squares of foam dye that follow the camera.
// Each square is a texture. A breaking crest lays foam in it; the foam keeps its place on the water,
// drifts with the surface and fades, so a trail is what the crest left behind, not a drawn shape.
// A part: the surface reads it (createSeaSurface's field option); Rig legs' fluid is a different, finer part.
// The squares keep their texels still while the camera moves, so nothing swims.
import { ClampToEdgeWrapping, HalfFloatType, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, Vector2, WebGLRenderTarget } from 'three';
import type { IUniform, Texture, WebGLRenderer } from 'three';

export interface FoamFieldConfig {
  /** How many nested squares. */
  levels: number;
  /** Side of the finest square, in metres. */
  size: number;
  /** Each square is this many times wider than the one inside it. */
  ratio: number;
  /** Cells along one side of every square. */
  cells: number;
  /** Foam fades in this many seconds of sea time. */
  life: number;
}
export const FOAMFIELD_DEFAULTS: Readonly<FoamFieldConfig> = Object.freeze({ levels: 3, size: 96, ratio: 4, cells: 512, life: 4 });
/** The choices the FX lab offers for the finest square and for the cells. */
export const FOAMFIELD_SIZES: readonly number[] = [48, 96, 192, 384];
export const FOAMFIELD_CELLS: readonly number[] = [256, 512, 768, 1024];
/** The side of each square, finest first. */
export const fieldSizes = (c: Pick<FoamFieldConfig, 'levels' | 'size' | 'ratio'>): number[] =>
  Array.from({ length: c.levels }, (_, i) => c.size * c.ratio ** i);
/** Where a square's centre stands: the camera, snapped to a whole texel. */
export const snapCentre = (x: number, side: number, cells: number) => Math.round(x / (side / cells)) * (side / cells);

const VS = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// spill is the sea's own GLSL: spillAll(p, r) gives the breaking crest in x.
const stepFS = (spill: string) => /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uPrev;
uniform vec2 uCentre, uOld, uDrift;
uniform float uL, uDt, uBreak, uLife;
${spill}
void main() {
  vec2 p = uCentre + (vUv - 0.5) * uL;
  // The foam stays on the water: look back along the drift, in the square as it stood.
  vec2 q = (p - uDrift * uDt - uOld) / uL + 0.5;
  float inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
  float prev = texture2D(uPrev, q).r * inside;
  // A crest breaks in uneven patches, so the foam starts broken; the rogue lays its own.
  float core = spillAll(p, length(p - uCentre)).x * uBreak * (0.6 + 0.4 * vn(p * 0.11 + uTime * 0.15));
  core = max(core, rogueSpill(p).x);
  gl_FragColor = vec4(max(prev * exp(-uDt / uLife), core), 0.0, 0.0, 1.0);
}`;

/** shared holds the sea's uniforms the spill code reads: uTime, uRed and uRogue. */
export function createFoamField(renderer: WebGLRenderer, spill: string, shared: Record<string, IUniform>, config: Partial<FoamFieldConfig> = {}) {
  const cfg: FoamFieldConfig = { ...FOAMFIELD_DEFAULTS, ...config };
  const sides = fieldSizes(cfg);
  const target = () => new WebGLRenderTarget(cfg.cells, cfg.cells, {
    type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter,
    wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, depthBuffer: false,
  });
  const u = {
    uPrev: { value: null as Texture | null }, uCentre: { value: new Vector2() }, uOld: { value: new Vector2() }, uDrift: { value: new Vector2() },
    uL: { value: 1 }, uDt: { value: 0 }, uBreak: { value: 0 }, uLife: { value: cfg.life }, ...shared,
  };
  const mat = new ShaderMaterial({ vertexShader: VS, fragmentShader: stepFS(spill), uniforms: u, depthTest: false, depthWrite: false });
  const quad = new Mesh(new PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const scene = new Scene(), cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(quad);
  const levels = sides.map(side => ({ side, a: target(), b: target(), centre: new Vector2(), primed: false }));
  return {
    config: cfg as Readonly<FoamFieldConfig>,
    sides,
    /** Each square's current foam texture, finest first. */
    texture: (i: number) => levels[i].a.texture as Texture,
    /** Each square's centre in world metres. */
    centre: (i: number) => levels[i].centre,
    tune(c: Partial<Pick<FoamFieldConfig, 'life'>>) { if (c.life !== undefined) { cfg.life = c.life; u.uLife.value = c.life; } },
    /**
     * Moves the squares to the camera, lays the crests' foam and fades the rest, for dt seconds of sea time.
     * drift is the surface drift in m/s; breakK is how hard the rollers break.
     */
    step(dt: number, camX: number, camZ: number, breakK: number, drift: Vector2) {
      if (dt <= 0) return;
      const keep = renderer.getRenderTarget();
      u.uDt.value = Math.min(dt, 0.1);
      u.uBreak.value = breakK;
      u.uDrift.value.copy(drift);
      for (const L of levels) {
        const cx = snapCentre(camX, L.side, cfg.cells), cz = snapCentre(camZ, L.side, cfg.cells);
        u.uOld.value.copy(L.centre);
        // The first step has no past: the square starts where the camera is.
        if (!L.primed) { u.uOld.value.set(cx, cz); L.primed = true; }
        L.centre.set(cx, cz);
        u.uCentre.value.copy(L.centre);
        u.uL.value = L.side;
        u.uPrev.value = L.a.texture;
        renderer.setRenderTarget(L.b);
        renderer.render(scene, cam);
        [L.a, L.b] = [L.b, L.a];
      }
      renderer.setRenderTarget(keep);
    },
    dispose() {
      for (const L of levels) { L.a.dispose(); L.b.dispose(); }
      mat.dispose();
      quad.geometry.dispose();
    },
  };
}



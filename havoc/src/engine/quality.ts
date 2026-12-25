// Quality tiers: one hardware ladder and one knob table for every page.
// Pure: no DOM, no renderer.

// GPU budgets are ms on the RTX 3070 at 1440p, home camera.
// The 3070 budget stands in for each lower GPU class.
export type TierName = 'low' | 'medium' | 'high' | 'max' | 'xp';
export type Page = 'toy' | 'aqua';
export type Quality = Readonly<Record<string, number>>;

// Values for every page, or for each page.
type KnobRow = { all?: number[] } & Partial<Record<Page, number[]>>;

export interface Tier {
  readonly id: TierName;
  readonly short: string;
  readonly name: string;
  readonly promise: string;
  readonly gpuMs: number | null;
}

export const TIERS: readonly Tier[] = Object.freeze(([
  { id: 'low', short: 'LO', name: 'Low', promise: 'Integrated GPU at 60 fps', gpuMs: 3 },
  { id: 'medium', short: 'MD', name: 'Medium', promise: 'Mid-range GPU at 60 fps', gpuMs: 6.5 },
  { id: 'high', short: 'HI', name: 'High', promise: 'RTX 3070 at 60 fps, with headroom', gpuMs: 10 },
  { id: 'max', short: 'MX', name: 'Ultra', promise: 'RTX 3070 at 60 fps, no headroom', gpuMs: 14 },
  { id: 'xp', short: 'XP', name: 'Extreme', promise: 'Experimental, no frame promise', gpuMs: null },
] satisfies Tier[]).map((t) => Object.freeze(t)));
export const TIER_IDS = Object.freeze(TIERS.map((t) => t.id));

// One row per knob; values run low, medium, high, max, xp.
// A row holds `all`, or the `toy` and `aqua` values.
// On/off rows hold 0 or 1.
export const KNOBS: Record<string, KnobRow> = {
  // Shared: the cut walls look the same on both pages.
  stepsWall: { all: [8, 12, 20, 32, 48] },
  shafts: { all: [0, 0.6, 1, 1, 1] },
  // Split: the scenes differ, so each page has its own values.
  scale: { toy: [1, 1, 1, 1.25, 1.5], aqua: [0.6, 0.75, 0.85, 1, 1] },
  fxaa: { toy: [1, 1, 0, 0, 1], aqua: [0, 0, 0, 1, 1] },
  shadowSize: { toy: [1024, 1536, 2048, 3072, 4096], aqua: [512, 1024, 1024, 2048, 4096] },
  // Toy only.
  // XP supersamples, so it skips MSAA; half-scale AO stays cheap.
  prepass: { toy: [0, 0.5, 0.5, 1, 0.5] },
  ao: { toy: [0, 1, 1, 1, 1] },
  aoSamples: { toy: [0, 8, 16, 28, 16] },
  msaa: { toy: [0, 0, 4, 4, 0] },
  shadowSoft: { toy: [1.5, 2, 3, 3.5, 4] },
  smallShadows: { toy: [0, 0, 1, 1, 1] },
  terrainShadows: { toy: [0, 1, 1, 1, 1] },
  fxBudget: { toy: [0.45, 0.7, 1, 1.15, 1.3] },
  blades: { toy: [49152, 131072, 262144, 262144, 262144] },
  terrainSegs: { toy: [256, 384, 384, 384, 384] },
  // The water samples a copy of the scene behind it (experimental).
  refract: { toy: [0, 0, 0, 0, 1] },
  // Buoy Business only.
  stepsTop: { aqua: [1, 2, 4, 6, 8] },
  // Slice sea grid segments over 1,320 m: 7.5 m down to 2.5 m.
  seaGrid: { aqua: [176, 176, 264, 377, 528] },
  fishTarget: { aqua: [0.5, 0.75, 1, 1, 1] },
  gpuGrid: { aqua: [128, 256, 256, 256, 512] },
  gpuHz: { aqua: [30, 60, 0, 0, 0] },
  cube: { aqua: [128, 256, 256, 512, 512] },
  fogSteps: { aqua: [6, 8, 12, 16, 24] },
  shadows: { aqua: [0, 1, 1, 1, 1] },
  flares: { aqua: [0, 1, 1, 1, 1] },
  fish: { aqua: [80, 160, 240, 400, 400] },
  gulls: { aqua: [7, 14, 14, 14, 14] },
  rain: { aqua: [15000, 30000, 60000, 60000, 60000] },
  lampEvery: { aqua: [6, 3, 3, 3, 1] },
};

export const tierIndex = (id: TierName) => TIER_IDS.indexOf(id);

// Built once, so a per-frame read allocates nothing.
// No prototype, so names like 'constructor' find nothing.
const PAGES: Page[] = ['toy', 'aqua'];
const STORE: Record<string, Record<string, Quality>> = Object.create(null);
for (const page of PAGES) {
  STORE[page] = Object.create(null);
  TIER_IDS.forEach((id, k) => {
    const q: Record<string, number> = {};
    for (const [knob, row] of Object.entries(KNOBS)) {
      const list = row.all ?? row[page];
      if (list) q[knob] = list[k];
    }
    STORE[page][id] = Object.freeze(q);
  });
}

// Every knob value a page has at a tier.
export function qualityFor(page: Page, tier: TierName): Quality {
  const q = STORE[page]?.[tier];
  if (!q) throw new RangeError(`No quality for page ${page} at tier ${tier}`);
  return q;
}

// Effect player: plays an fx.json effect, a timeline of burst rows.
// Rows fire by delay and repeat in particle time; nothing is random here.
import type { Burst, BurstOpts, Ends } from './fxstyles/types.ts';
import type { Triple } from './slab.ts';

// One row of an effect; ROW_FIELDS says what each field means.
export interface Row {
  pool: string;
  n?: number;
  delay?: number;
  repeat?: number;
  every?: number;
  radius?: number;
  inner?: number;
  height?: number;
  offset?: [number, number];
  up?: Ends;
  power?: number;
  scale?: number;
  along?: boolean;
}

export interface Effect {
  bursts?: Row[];
}

// Where an effect plays; `to` ends a path.
export interface PlayAt {
  x: number;
  y: number;
  z: number;
  to?: Triple;
  // Turns counts per metre into counts.
  perMetre?: number;
}

// Row fields, with what each means; the fx.json check uses this list.
export const ROW_FIELDS = {
  pool: 'the pool to burst',
  n: 'count',
  delay: 'seconds after the play',
  repeat: 'extra firings after the first',
  every: 'seconds between firings',
  radius: 'outer spawn radius, m',
  inner: 'share of the radius left empty, 0..1, for shells',
  height: 'centre offset up, m',
  offset: '[x, z] centre offset, m',
  up: '[lo, hi] launch angle',
  power: 'launch speed scale',
  scale: 'size scale',
  along: 'spread along the path, for trails',
};

// `burst(pool, opts)` queues one burst; `now()` is particle time in seconds.
export function createFxPlayer(burst: Burst, now: () => number) {
  // Pending firings, earliest first: [time, row, at].
  const queue: [number, Row, PlayAt][] = [];
  const fire = (row: Row, at: PlayAt) => {
    const [ox, oz] = row.offset ?? [0, 0];
    const opts: BurstOpts = {
      x: at.x + ox, y: at.y + (row.height ?? 0), z: at.z + oz,
      n: (row.n ?? 100) * (at.perMetre ?? 1), radius: row.radius ?? 4, inner: row.inner ?? 0,
      power: row.power ?? 1, scale: row.scale ?? 1,
    };
    if (row.up) opts.up = row.up;
    // A row along a path spreads from the play point to `at.to`.
    if (row.along && at.to) opts.to = [at.to[0] + ox, at.to[1] + (row.height ?? 0), at.to[2] + oz];
    burst(row.pool, opts);
  };
  const player = {
    // Schedules every row of `effect` from now; rows due now fire at once.
    play(effect: Effect | null | undefined, at: PlayAt) {
      const t0 = now();
      for (const row of effect?.bursts ?? []) {
        if (!row?.pool) continue;
        const times = 1 + Math.max(0, Math.floor(row.repeat ?? 0));
        for (let k = 0; k < times; k++) queue.push([t0 + (row.delay ?? 0) + k * (row.every ?? 0), row, at]);
      }
      queue.sort((a, b) => a[0] - b[0]);
      player.step();
    },
    // Fires every row whose time has come.
    step() {
      const t = now();
      while (queue.length && queue[0][0] <= t + 1e-9) {
        const next = queue.shift();
        if (next) fire(next[1], next[2]);
      }
    },
    get pending() { return queue.length; },
    // Reset rewinds time, so pending rows belong to the old run.
    reset() { queue.length = 0; },
  };
  return player;
}

export type FxPlayer = ReturnType<typeof createFxPlayer>;

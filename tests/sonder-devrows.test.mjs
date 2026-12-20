import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEV_ROWS } from '../shared/devrows.js';
import { FX_PRESETS } from '../shared/fx-presets.js';

const src = readFileSync(new URL('../sonder/main.js', import.meta.url), 'utf8');
// Each shared module Sonder imports: its import, and the call that puts its rows in the Dev sheet.
const MODULES = [
  { mod: 'slowtv', imports: "from '../shared/slowtv.js'", rows: 'slow.devRows(' },
  { mod: 'lens', imports: "from '../shared/film-dev.js'", rows: 'filmRows(' },
  { mod: 'film', imports: "from '../shared/film-dev.js'", rows: 'filmRows(' },
  { mod: 'sky', imports: "from './sky.js'", rows: "moduleRows('sky'" },
  { mod: 'precip', imports: "from './precip.js'", rows: "moduleRows('precip'" },
  { mod: 'output', imports: "from '../shared/output.js'", rows: "moduleRows('output'" },
  { mod: 'daytime', imports: "from '../shared/daytime.js'", rows: "moduleRows('daytime'" },
  { mod: 'bokeh', imports: "from '../shared/three-post.js'", rows: "moduleRows('bokeh'" },
];

for (const { mod, imports, rows } of MODULES) {
  // A module with a Dev group that Sonder uses must show it; the open gaps are todos (plan 4b.4 to 4b.7).
  const shown = src.includes(rows);
  test(`${mod}: Sonder shows its Dev group`, { todo: !shown && 'plan 4b: not wired yet' }, () => {
    assert.ok(src.includes(imports), `${mod} is not imported`);
    assert.ok(DEV_ROWS[mod], `${mod} has no Dev rows`);
    assert.ok(shown, `${mod} rows are not in the Dev sheet`);
  });
  const stored = !!FX_PRESETS.sonder?.[mod];
  test(`${mod}: Sonder has a preset entry`, { todo: !stored && 'plan 4b: no preset yet' }, () => {
    assert.ok(stored, `FX_PRESETS.sonder has no ${mod}`);
  });
}

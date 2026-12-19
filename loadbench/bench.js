// The load bench page: one toy at a time through probe().
// Read window.__bench. Notes: loadbench/AGENTS.md.
import { loadScope } from './scope.js';
import { probe, reference, loadReference, COLUMNS, line } from './probe.js';
import { createQueue } from './queue.js';
import { pageExists } from './net.js';

const q = new URLSearchParams(location.search);
const base = new URL('../', location.href).pathname;
const cold = q.get('mode') !== 'warm';
const cap = Number(q.get('cap')) || 45000;
const csv = k => (q.has(k) ? q.get(k).split(',').map(s => s.trim()).filter(Boolean) : null);
const out = document.getElementById('out');
const t0 = performance.now();

const gpu = () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return String(name).replace(/\s+/g, ' ');
  } catch { return 'unknown'; }
};
const header = `# mode=${cold ? 'cold' : 'warm'} date=${new Date().toISOString().slice(0, 10)} commit=${q.get('commit') || 'unknown'} cap=${cap} gpu=${gpu()}`;

let queue = null;
let ids = [];
let now = null;
let ready = false;
let failure = null;

const show = text => { out.textContent += `\n${text}`; };

window.__bench = {
  state: () => ({
    done: ready && queue.done,
    error: failure,
    n: queue ? new Set(queue.log.map(r => r.id)).size : 0,
    total: ids.length,
    now,
    ms: Math.round(performance.now() - t0),
  }),
  tsv(from = 0) {
    const rows = queue ? queue.log.slice(from).map(line) : [];
    return [header, ...(from === 0 ? [COLUMNS.join('\t')] : []), ...rows].join('\n') + '\n';
  },
  missing: () => ids.filter(id => !queue?.log.some(r => r.id === id)),
};

const exists = id => pageExists(fetch.bind(globalThis), `${base}${id}/index.html`);

// Ask for a page only when the rest of the rule passes, four at a time.
async function scope() {
  const toys = await fetch(`${base}toys.json`).then(r => r.json());
  const only = csv('only'), tiers = csv('tier'), shelf = q.get('shelf');
  const keep = r => (!only || only.includes(r.id)) && (!tiers || tiers.includes(r.tier)) && (!shelf || r.shelf === shelf);
  const rest = loadScope(toys, () => true).filter(keep);
  const found = new Set();
  for (let i = 0; i < rest.length; i += 4) {
    const batch = rest.slice(i, i + 4);
    const hits = await Promise.all(batch.map(r => exists(r.id)));
    batch.forEach((r, j) => { if (hits[j]) found.add(r.id); });
  }
  return rest.filter(r => found.has(r.id)).map(r => r.id);
}

async function main() {
  show(header);
  await loadReference();
  ids = await scope();
  show(`${ids.length} toys in scope`);
  queue = createQueue({
    ids,
    probe: id => probe(id, { cold, cap, base }),
    reference,
    onStart: id => { now = id; show(`running ${id}`); },
  });
  ready = true;
  let shown = 0;
  const flush = () => {
    for (; shown < queue.log.length; shown++) {
      const r = queue.log[shown];
      show(`${r.id}  ff=${r.ff ?? '-'}  ref=${r.ref ?? '-'}${r.noisy ? '  noisy' : ''}${r.fail ? '  fail' : ''}`);
    }
  };
  while (await queue.step()) flush();
  flush();
  now = null;
  show('done');
}

main().catch(e => { failure = String(e); show(`error: ${failure}`); });

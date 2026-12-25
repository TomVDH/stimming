// Scans the menu, shared shell, and live toys for URL query flags.
// Usage: node tools/query-flags.mjs [--write | --check | --json]
import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP_DIRS = new Set([
  'node_modules', '.git', '.worktrees', 'dist', 'docs', '.beans', 'tests', '_site',
  'accesslab', 'annexlab', 'fxlab', 'shaderbench', 'glasslab', 'icons', 'introlab',
  'inventorylab', 'lab', 'menulab', 'modlab', 'overview', 'serieslab', 'citylab',
]);
const SKIP_TOY_SUBDIRS = new Set(['archive', 'protos', 'dev', 'stages']);
const SKIP_BUILT_SHARED = new Set([
  'shared/signal.js', 'shared/signal-core.js', 'shared/stim.js', 'shared/intro.js',
  'shared/mobile.js', 'shared/ui-motion.js', 'shared/signal-tray.js',
  'shared/menu/dial.js', 'shared/menu/controls.js', 'shared/menu/loading.js',
  'shared/menu/startup.js', 'shared/menu/icons-menu.js', 'shared/menu/wordmark.js',
  'shared/menu/navigation.js',
]);
const PUBLIC_SUBPAGES = new Set([
  'observatory/sim.html', 'tvtree/channels.html', 'eastvan/postcard/index.html',
]);

const MENU_SHELL_ROWS = [
  ['Public navigation', new Set(['all', 'lab']), 'Open All Toys and the Lab password gate on `menu.html`.'],
  ['Intentional dev unlock', new Set(['dev', 'toy']), '`?dev` shows the Dev drawer (also unlocked via 5-click Annex emblem); `?toy` skips the menu logo on return.'],
  ['Menu & shell backdoors', new Set(['godmode', 'raw']), '`?godmode` reveals All Toys, `A` key, and unlimited re-rolls; `?raw` falls back to the raw HTML shelf.'],
  ['QA & iframe hooks', new Set(['qa', 'toyonly', 'lorem', 'phone', 'intro']), '`?qa` exposes test handles; `?toyonly` hides the annex; `?lorem`/`?phone`/`?intro` preview shell states.'],
  ['Visual A/B trials', new Set(['barshape', 'dial', 'diamond', 'fontflip', 'hoverentry', 'reg', 'style']), 'Visual trial toggles in Signal Stim and Signal Dial.'],
];

const TOY_NOTES = {
  ascent: 'Jump to flight time, debug handle',
  beer: 'WebGL/WebGPU switch, compile log, record',
  bread: 'Idle timeout, camera preset',
  broodsnijder: 'Force loaf, cut state, camera shot, QA',
  calaeno: 'Initial time, view, craft, debug handle',
  canal: 'Initial dusk slider, idle timeout',
  carpark: 'Which garage: `tower`, `shaft`, `silo`, `screw`, `barge`, `paternoster`, `carousel`, `library`, `field`, `stacker`, `pencil` or `sky`',
  emmerich: 'Sea (`classic`, `lite` or `new`), sea state, village seed, quality tier, WebGL 2, renderer checks',
  cauldron: 'WebGL/WebGPU switch, cooked gallery state',
  contour: 'QA handle, reproducible seed',
  eastvan: 'Seek time, dev controls',
  fireworks: 'Scene preset, idle timeout, dev controls',
  flarestack: 'Initial hour, weather, idle timeout',
  foghorn: 'Force ship spawn',
  forge: 'Camera FOV override, QA handle',
  frietkot: 'Day/night, crowd, sign, idle timeout',
  fruit: 'Initial state, QA handle',
  gasgiant: 'Altitude, benchmark mode, QA handle',
  hurricane: 'Camera angles, freeze still, time, QA handle',
  interchange: 'QA handle, idle timeout',
  jethover: 'Dev controls, QA handle',
  lanterns: 'Camera, festival state, time, QA handle',
  launch: 'Idle timeout',
  meteor: 'Dusk preset, idle timeout',
  motorway: 'Position jump',
  observatory: '`?embed`/`?scope`/`?ra`/`?dec` power `sim.html` telescope view; rest are dev',
  pop: 'Shape and material presets',
  railgun: 'Quality rung, volume resolution, far/sleep hooks',
  pool: '`?gi=rays` or `?gi=off` picks the bounced light',
  rosewindow: '`?gi=probes` or `?gi=rays` picks the bounced light; the toy\'s clock: `0.3` shows the midnight moon; `?theme=cafe` opens the café; QA handle',
  salmonrun: 'Dev controls',
  shadyos: 'Force haunt event, QA handle',
  starchart: 'Idle state, opening optic, perf rung, QA handle',
  steelworks: 'Camera FOV override, QA handle',
  subway: 'Idle timeout',
  tarpwrap: 'Dev controls, QA handle',
  terrarium: 'Moss preset, orbit toggle',
  tornado: 'Storm tuning, baked rig, camera, and capture hooks',
  traffic: 'QA handle, idle timeout',
  trainride: '`?line`/`?time`/`?mode` route links; rest are dev and perf hooks',
  viaduct: 'Scene preset, tuning panel, chase cam, idle timeout',
  windfarm: 'Tuning panel',
  window: 'Force weather/events, position, fog, stand-in',
};

function addFlag(map, area, flag) {
  if (!map.has(area)) map.set(area, new Set());
  map.get(area).add(flag);
}

function extractFileFlags(text, rel, area, map) {
  for (const m of text.matchAll(/new\s+URLSearchParams\(\s*(?:window\.)?location\.search\s*\)\s*\.\s*(?:has|get|getAll)\(\s*['"]([a-zA-Z0-9_-]+)['"]\s*\)/g)) {
    addFlag(map, area, m[1]);
  }
  const vars = new Set();
  for (const m of text.matchAll(/(?:const|let|var)\s+([a-zA-Z_$][\w$]*)\s*=\s*new\s+URLSearchParams\(\s*(?:window\.)?location\.search\s*\)/g)) {
    vars.add(m[1]);
  }
  for (const m of text.matchAll(/(?:const|let|var)\s+([a-zA-Z_$][\w$]*)\s*=\s*new\s+URLSearchParams\(\s*search\s*\)/g)) {
    vars.add(m[1]);
  }
  if (/import\s*\{[^}]*\bqs\b[^}]*\}/.test(text)) vars.add('qs');
  for (const v of vars) {
    const re = new RegExp(`\\b${v}\\s*\\.\\s*(?:has|get|getAll)\\(\\s*['"]([a-zA-Z0-9_-]+)['"]\\s*\\)`, 'g');
    for (const m of text.matchAll(re)) addFlag(map, area, m[1]);
  }
  for (const m of text.matchAll(/\/[?&\\[]*([a-zA-Z0-9_-]+)[\\]?=&b]*\/i?\.test\(\s*(?:window\.)?location\.search\s*\)/g)) {
    addFlag(map, area, m[1]);
  }
  if (rel === 'shared/fontflip.js') {
    addFlag(map, area, 'fontflip');
    addFlag(map, area, 'reg');
  }
}

/**
 * Scans the repository for URL query flags across the menu, shell, and live toys.
 * @param {string} [rootDir]
 * @returns {{ menu: string[], shared: string[], customToys: [string, string[]][], qaOnlyToys: string[] }}
 */
export function scanQueryFlags(rootDir = ROOT) {
  const byArea = new Map();
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      const rel = relative(rootDir, full).replaceAll('\\', '/');
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        if (rel.includes('/') && SKIP_TOY_SUBDIRS.has(entry.name)) continue;
        walk(full);
        continue;
      }
      if (!/\.(html|js|ts|mjs)$/.test(entry.name) || SKIP_BUILT_SHARED.has(rel)) continue;
      if (entry.name.endsWith('.html') && rel.includes('/') && entry.name !== 'index.html' && !PUBLIC_SUBPAGES.has(rel)) continue;
      const area = rel.includes('/') ? rel.split('/')[0] : 'menu';
      extractFileFlags(readFileSync(full, 'utf8'), rel, area, byArea);
    }
  };
  walk(rootDir);

  const menu = [...(byArea.get('menu') ?? [])].sort();
  const shared = [...(byArea.get('shared') ?? [])].sort();
  const customToys = [];
  const qaOnlyToys = [];
  for (const [area, set] of [...byArea.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (area === 'menu' || area === 'shared') continue;
    const flags = [...set].sort();
    if (flags.length === 1 && flags[0] === 'qa') qaOnlyToys.push(area);
    else customToys.push([area, flags]);
  }
  return { menu, shared, customToys, qaOnlyToys };
}

/**
 * Formats a query-flag scan report as Markdown.
 * @param {ReturnType<typeof scanQueryFlags>} report
 * @returns {string}
 */
export function renderMarkdown(report) {
  const fmt = (flags) => flags.map(f => `\`?${f}\``).join(', ');
  const allShell = new Set([...report.menu, ...report.shared]);
  const lines = [
    '# URL query flags',
    '',
    'Generated by `node tools/query-flags.mjs --write`. Covers the menu, shared shell, and live toy pages (workbenches and dev sub-pages excluded).',
    '',
    '## Menu and shared shell',
    '',
    '| Group | Flags | Role |',
    '|---|---|---|',
  ];

  const seenShell = new Set();
  for (const [label, allowed, role] of MENU_SHELL_ROWS) {
    const present = [...allShell].filter(f => allowed.has(f)).sort();
    if (!present.length) continue;
    for (const f of present) seenShell.add(f);
    lines.push(`| ${label} | ${fmt(present)} | ${role} |`);
  }
  const extraShell = [...allShell].filter(f => !seenShell.has(f)).sort();
  if (extraShell.length) {
    lines.push(`| Uncategorized shell flags | ${fmt(extraShell)} | Newly added query flags in \`menu.html\` or \`shared/\` |`);
  }

  lines.push(
    '',
    `## Toys with custom query flags (${report.customToys.length})`,
    '',
    '| Toy | Flags | Purpose |',
    '|---|---|---|',
  );
  for (const [toy, flags] of report.customToys) {
    lines.push(`| \`${toy}\` | ${fmt(flags)} | ${TOY_NOTES[toy] ?? 'Toy-specific dev or preset flag'} |`);
  }

  lines.push(
    '',
    `## Toys with \`?qa\` only (${report.qaOnlyToys.length})`,
    '',
    report.qaOnlyToys.map(t => `\`${t}\``).join(', '),
    '',
    '## Regenerate',
    '',
    '- Update this file: `node tools/query-flags.mjs --write`',
    '- Check freshness: `node tools/query-flags.mjs --check`',
    '',
  );
  return lines.join('\n');
}

const isCli = process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
if (isCli) {
  const report = scanQueryFlags(ROOT);
  const outPath = join(ROOT, 'docs', 'query-flags.md');
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    const md = renderMarkdown(report);
    if (process.argv.includes('--write')) {
      writeFileSync(outPath, md, 'utf8');
      console.log(`wrote ${relative(ROOT, outPath)} (${report.customToys.length} custom toys, ${report.qaOnlyToys.length} qa-only toys)`);
    } else if (process.argv.includes('--check')) {
      const cur = existsSync(outPath) ? readFileSync(outPath, 'utf8') : '';
      if (cur !== md) {
        console.error('docs/query-flags.md is stale. Run: node tools/query-flags.mjs --write');
        process.exit(1);
      }
      console.log('docs/query-flags.md is up to date');
    } else {
      process.stdout.write(md);
    }
  }
}

// Builds TypeScript toys, live menu modules and shared UI timing.
// Run: node tools/build.mjs          (build once, write to disk)
// Run: node tools/build.mjs --dev    (serve the repo on port 8000, rebuild on change)
import * as esbuild from 'esbuild';
import { createServer, request } from 'node:http';
import { readdirSync, existsSync, writeFileSync, renameSync, watch } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateControls } from '../accesslab/control-schema.js';
import { saveAnnex } from './annex-save.mjs';
import { MOVES, validateAccess, validateAnnex, validateMeta } from '../accesslab/inventory-model.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dev = process.argv.includes('--dev');
const port = Number(process.env.PORT || 8000);

// A toy is TypeScript when it has src/main.ts.
const toys = readdirSync(root, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith('.') && d.name !== 'node_modules')
  .map((d) => d.name)
  .filter((name) => existsSync(join(root, name, 'src', 'main.ts')));

// Code outside the toy's src stays a separate file on the site.
// The import path is rewritten from the source file to the bundle.
const keepOutside = (toy) => ({
  name: 'keep-outside',
  setup(build) {
    const src = join(root, toy, 'src') + sep;
    build.onResolve({ filter: /^\.\.?\// }, (args) => {
      const abs = resolve(args.resolveDir, args.path);
      if (abs.startsWith(src)) return undefined;
      let path = relative(join(root, toy, 'dist'), abs).split(sep).join('/');
      if (!path.startsWith('.')) path = './' + path;
      return { path, external: true };
    });
  },
});

const options = (toy) => ({
  entryPoints: [join(root, toy, 'src', 'main.ts')],
  outfile: join(root, toy, 'dist', 'main.js'),
  bundle: true,
  format: 'esm',
  target: 'es2022',
  // Bare imports resolve through the page's importmap.
  external: ['three', 'three/*', 'culori', 'tone', 'gsap', 'simplex-noise'],
  loader: { '.glsl': 'text' },
  sourcemap: dev ? 'inline' : false,
  legalComments: 'none',
  // Minify is opt-in: MINIFY=1 npm run build.
  minify: !dev && process.env.MINIFY === '1',
  logLevel: dev ? 'warning' : 'info',
  plugins: [keepOutside(toy)],
});

if (!toys.length) console.log('No TypeScript toys found.');

const saveInventory = async (req, res, id) => {
  if (!/^[a-z0-9-]+$/.test(id)) { res.writeHead(400).end('Invalid toy id'); return; }
  // One character can span two chunks.
  req.setEncoding('utf8');
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 2_000_000) { res.writeHead(413).end('Review is too large'); return; }
  }
  try {
    const record = JSON.parse(text);
    if (record.id !== id || record.schema !== 3) { res.writeHead(400).end('Review id or schema does not match'); return; }
    const errors = [];
    const bad = (recordId, message) => errors.push(`${recordId}: ${message}`);
    if (record.shelfMove !== undefined && !MOVES.includes(record.shelfMove)) {
      bad(id, `shelfMove "${record.shelfMove}" is not one of ${MOVES.join(', ')}`);
    }
    validateControls(id, record.controls, bad);
    validateAccess(id, record.access, bad);
    validateMeta(id, record.meta, bad);
    validateAnnex(id, record.annex, bad);
    if (errors.length) { res.writeHead(400).end(errors.join('\n')); return; }
    const file = join(root, 'docs', 'inventory', `${id}.json`);
    const temp = `${file}.tmp`;
    writeFileSync(temp, JSON.stringify(record, null, 2) + '\n');
    renameSync(temp, file);
    const collate = spawnSync(process.execPath, [join(root, 'tools', 'inventory.mjs')], { cwd: root, encoding: 'utf8' });
    if (collate.status !== 0) throw new Error(collate.stderr || 'Master inventory rebuild failed');
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ file: `docs/inventory/${id}.json`, master: 'docs/inventory.json' }));
  } catch (error) {
    res.writeHead(400, { 'content-type': 'text/plain' }).end(String(error?.message || error));
  }
};

// Writes <id>/annex.json only; the review record stays as it is.
const putAnnex = async (req, res, id) => {
  // One character can span two chunks.
  req.setEncoding('utf8');
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 2_000_000) { res.writeHead(413).end('Annex is too large'); return; }
  }
  try {
    const out = saveAnnex(root, id, JSON.parse(text));
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(out));
  } catch (error) {
    res.writeHead(error?.status || 400, { 'content-type': 'text/plain' }).end(String(error?.message || error));
  }
};

// A toy may build more pages than main.ts: each extra entry writes <toy>/dist/<name>.js.
const extras = { observatory: ['viewer', 'sim/main', 'viewer-modern'], flarestack: ['spikewater'], tvtree: ['viewer'], transit: ['hub', 'broadway', 'brussels', 'mechelen', 'waterfront', 'cologne', 'antwerp', 'drive', 'rotterdam', 'montreal', 'berri'], planetarium: ['lab'], starchart: ['sun', 'chart', 'glyphs', 'facts', 'info', 'rail', 'clock', 'choir', 'legacy', 'sound', 'articles'] };
const extraOptions = (toy, name) => ({
  ...options(toy),
  entryPoints: [join(root, toy, 'src', `${name}.ts`)],
  outfile: join(root, toy, 'dist', `${name}.js`),
});
const menuEntries = ['shared/menu/icons/kit.ts', 'shared/menu/icons/mount.ts', 'shared/menu/icons/fruit.ts', 'shared/menu/icons/domino.ts', 'shared/menu/icons/glass.ts', 'shared/menu/dial.ts', 'shared/menu/crt.ts', 'shared/menu/controls.ts', 'shared/menu/loading.ts', 'shared/menu/startup.ts', 'shared/menu/icons-menu.ts', 'shared/menu/wordmark.ts', 'shared/menu/navigation.ts', 'shared/ui-motion.ts', 'shared/mobile.ts', 'shared/stim.ts', 'shared/control-inspect.ts', 'shared/signal-core.ts', 'shared/signal.ts', 'shared/signal-tray.ts', 'shared/intro.ts'];
// Shared FX modules in TypeScript build with the menu sources.

menuEntries.push('shared/volnoise.ts', 'shared/oilfire.ts', 'shared/ocean.ts', 'shared/ocean-recipe.ts', 'shared/ocean-sky.ts', 'shared/ocean-surface.ts', 'shared/ocean-rollers.ts', 'shared/foamfluid.ts', 'shared/fluid2d.ts', 'shared/smoke2d.ts', 'shared/spray.ts', 'shared/crestspray.ts', 'shared/spraymask.ts', 'shared/splash.ts', 'shared/seasplash.ts', 'shared/stormspray.ts', 'shared/foamfield.ts', 'shared/waterscape.ts', 'shared/three-post.ts', 'shared/clouddeck.ts', 'shared/probecam.ts', 'shared/probecam-tsl.ts', 'shared/fx-spec.ts', 'shared/fxrows.ts', 'shared/film.ts', 'shared/film-tsl.ts', 'shared/flare-tsl.ts', 'shared/volnoise-tsl.ts', 'shared/film-gl.ts', 'shared/lens.ts', 'shared/lens-fx.ts', 'shared/starburst.ts', 'shared/stock.ts', 'shared/filmcam-gl.ts', 'shared/filmcam-tsl.ts', 'shared/jet.ts', 'shared/backend.ts', 'shared/figures.ts', 'shared/wetglass-sim.ts', 'shared/stormsea.ts', 'shared/clouddeck-tsl.ts', 'shared/clouddeck-fx.ts', 'shared/clouds-fx.ts', 'shared/glow-fx.ts', 'shared/bokeh-fx.ts', 'shared/screenlight-fx.ts', 'shared/gobo-fx.ts', 'shared/threepost-fx.ts', 'shared/glass-fx.ts', 'shared/opal-fx.ts', 'shared/photon2d-fx.ts', 'shared/crt-fx.ts', 'shared/volnoise-fx.ts', 'shared/probecam-fx.ts', 'shared/smoke-fx.ts', 'shared/fire-fx.ts', 'shared/jet-fx.ts', 'shared/water-fx.ts', 'shared/daytime-fx.ts', 'shared/weather-fx.ts', 'shared/precip-fx.ts', 'shared/fog-fx.ts', 'shared/operatorcam.ts', 'shared/lens-styles.ts', 'shared/lenslights.ts');
// The catalog kit for the space band builds with them too.
menuEntries.push('shared/catalog/format.ts', 'shared/catalog/marks.ts', 'shared/catalog/veil.ts', 'shared/catalog/card.ts', 'shared/catalog/article.ts', 'shared/catalog/rail.ts', 'shared/catalog/clock.ts', 'shared/catalog/switch.ts');
// The TSL star kit: light, noise, tone, ramp and rim.
menuEntries.push('shared/star/light.ts', 'shared/star/noise.ts', 'shared/star/tone.ts', 'shared/star/planck.ts', 'shared/star/rim.ts');
// The nudge: one quiet hint line a toy shows once.
menuEntries.push('shared/nudge.ts');
// The 3D gas for WebGL2 and WebGPU, and its front.
menuEntries.push('shared/fluid3d.ts', 'shared/fluid3d-tsl.ts', 'shared/fluid3d-fx.ts');
// Smoke lobes that ride a gas: WebGPU, its WebGL2 twin, and their front.
menuEntries.push('shared/billows-tsl.ts', 'shared/billows.ts', 'shared/billows-fx.ts');
// Eruptions and blasts on that fluid, and their front.
menuEntries.push('shared/explosion-tsl.ts', 'shared/explosion.ts', 'shared/explosion-drive.ts', 'shared/explosion-fx.ts');
// The parts of a blast on WebGPU.
menuEntries.push('shared/sources-tsl.ts', 'shared/flame-tsl.ts', 'shared/mist-tsl.ts', 'shared/shockwave-tsl.ts');
menuEntries.push('shared/stormbase-tsl.ts', 'shared/stormbase.ts');
// A dense cloud that runs over the ground: WebGPU, its WebGL2 twin, its front and its map.
menuEntries.push('shared/surge-tsl.ts', 'shared/surge.ts', 'shared/surge-fx.ts', 'shared/surge-map.ts');
// Screen light: SSGI, GTAO and SSR on three 0.186.1 nodes.
menuEntries.push('shared/screenlight-tsl.ts');
// Bokeh: the TSL twin of shared/bokeh.js.
menuEntries.push('shared/bokeh-tsl.ts');
// Baked light: still parts with their light from Blender (stimming-c7n3).
menuEntries.push('shared/bakedlight-fx.ts', 'shared/bakedlight-tsl.ts');
// Burnt-in titles: text that looks photographed with its picture (stimming-v7nd).
menuEntries.push('shared/burnin.ts', 'shared/burnin-fx.ts', 'shared/burnin-tsl.ts');
// Rushing fog: the TSL twin of RUSH_FOG in shared/fogvolume.js.
menuEntries.push('shared/fogvolume-tsl.ts');
// Bloom, grade and depth of field: the TSL twin of shared/three-post.ts.
menuEntries.push('shared/three-post-tsl.ts');
// Sky, water and rain field: TSL twins of shared/sky.js, water.js, precipfield.js (stimming-kck6).
menuEntries.push('shared/sky-tsl.ts', 'shared/water-tsl.ts', 'shared/precipfield-tsl.ts', 'shared/wetglass-tsl.ts');
// The physical sky for WebGPU: atmosphere.js's twin, and its baked map (stimming-fmf5).
menuEntries.push('shared/atmosphere-tsl.ts');
// Its WebGL2 half: the same sky baked with raw GLSL, for three 0.170 toys.
menuEntries.push('shared/atmosphere-gl.ts');
menuEntries.push('shared/bay-light.ts');
// Wet ground: film, puddles and streaks, for WebGL2.
menuEntries.push('shared/wetground.ts', 'shared/wetground-fx.ts');
// The surfaces' WebGL2 half.
menuEntries.push('shared/surfaces-gl.ts');
// The airplane's geometry and flight paths, for the lab and Albedo.
menuEntries.push('shared/airframe.ts');
// Surface materials for WebGPU: concrete, pavers, painted metal, steel (stimming-qmbl).
menuEntries.push('shared/surfaces.ts', 'shared/surfaces-outdoor.ts', 'shared/surfaces-fx.ts');
// The weather of a whole scene: one storm, fog, wind and clock (stimming-vqjw).
menuEntries.push('shared/conditions.ts', 'shared/weather-tuning.ts');
// Signals and systems: how shared modules connect (stimming-sluc).
menuEntries.push('shared/signals.ts', 'shared/system.ts', 'shared/system-skyweather.ts', 'shared/system-smokefire.ts', 'shared/system-picture.ts', 'shared/system-wetpane.ts', 'shared/system-seastate.ts', 'shared/devtree.ts');
// Vehicles: the cars, their WebGPU rig and their springs (stimming-9y5h).
menuEntries.push(...['compact-fx', 'compact-tsl', 'looks-tsl', 'index', 'sizes', 'car', 'carbody', 'compact', 'compactlamp', 'compactnear', 'compactplate', 'compactskin', 'compacttail', 'compactwheel', 'meshwork', 'clowntruck', 'rig-tsl', 'springs', 'kit', 'hull', 'panto', 'bike', 'bus', 'coach', 'tram', 'train', 'carriage', 'intercity', 'highspeed', 'redhst', 'bluehst', 'doubledeck', 'shunter', 'freight', 'commuter', 'ferry', 'marine', 'mirror', 'mirror-tsl', 'pass', 'pass-tsl', 'beams', 'trace', 'trace-tsl', 'cars-tsl', 'bvh', 'subway', 'metro', 'firstmetro', 'lighttrain', 'corridor', 'vehicles-fx'].map(f => `shared/vehicles/${f}.ts`));
// Diorama kit: the parts of a cut-open block (stimming-mgeh).
menuEntries.push(...readdirSync(join(root, 'shared/diorama')).filter(f => f.endsWith('.ts')).map(f => `shared/diorama/${f}`));
// CRT screen: a phosphor tube face for raw WebGL2.
menuEntries.push('shared/crtscreen.ts');
// Slow TV: a left-alone toy goes calm, then sleeps.
menuEntries.push('shared/slowtv.ts');
// Grade: exposure, tone curves and the baked table, for both backends (stimming-rh6k).
menuEntries.push('shared/colourspace.ts', 'shared/aces2.ts', 'shared/tonemap.ts', 'shared/grade-fx.ts', 'shared/gradecheck.ts', 'shared/gradecolour.ts', 'shared/gradelut.ts', 'shared/grade-gl.ts', 'shared/grade-tsl.ts');
// Photon2D: light as waves on a GPU grid (stimming-wl8s).
menuEntries.push('shared/photon2d.ts');
// Probe GI: bounced light from a grid of probes, for raw WebGL2 (stimming-w1lx).
menuEntries.push('shared/probegi.ts', 'shared/probegi-fx.ts');
menuEntries.push('shared/graphics.ts');
// Ray-traced GI: bounced light by path tracing, for WebGPU (stimming-v2hp).
menuEntries.push('shared/raygi.ts', 'shared/raygi-fx.ts', 'shared/raygi-gl.ts');
// Caustics: light that moving water gathers on the floor, for raw WebGL2 (stimming-pqkv).
menuEntries.push('shared/caustics.ts', 'shared/caustics-fx.ts');
// Leaf litter: leaves and twigs up close, for both backends (stimming-zgev).
menuEntries.push('shared/litter-fx.ts', 'shared/litter-tsl.ts', 'shared/litter.ts');
// Pollen film: dust that floats on water, for both backends (stimming-867q).
menuEntries.push('shared/pollen-fx.ts', 'shared/pollen-tsl.ts', 'shared/pollen.ts');
// Far lights: far lamps as points that twinkle, for WebGPURenderer (stimming-snn8).
menuEntries.push('shared/farlights-fx.ts', 'shared/farlights-tsl.ts');
// Reflection probe: chosen things mirror the scene round them, for WebGPURenderer (stimming-779c).
menuEntries.push('shared/reflectprobe-fx.ts', 'shared/reflectprobe-tsl.ts');
// Light loop: several lamps and soft shadows in short shaders.
menuEntries.push('shared/lightloop-tsl.ts');
// Solid parts: no colour in the shadow and normal passes, for WebGPURenderer (stimming-w1n5).
menuEntries.push('shared/solidparts-tsl.ts');
// Panel loop: many area lights in one loop (stimming-w1n5).
menuEntries.push('shared/panelloop-tsl.ts');
// Warm draw: the frame's last shaders compile side by side, for WebGPURenderer (stimming-w1n5).
menuEntries.push('shared/warmdraw.ts');
// Soft compile: Firefox and Zen keep moving while WebGL2 shaders compile (stimming-w1n5).
menuEntries.push('shared/softcompile.ts');
// Breath: long load work that lets the page draw in between (stimming-w1n5).
menuEntries.push('shared/breath.ts');
// Same shader: plain materials share one shader (stimming-w1n5).
menuEntries.push('shared/sameshader.ts');
// Noise table: MaterialX noise that Windows compiles fast, for WebGPURenderer (stimming-w1n5).
menuEntries.push('shared/noisetable-tsl.ts');
// Space sound: the choir, the rumble and the far hum (stimming-sva7).
menuEntries.push('shared/space-sound.ts');
// Handles: Signal Stim selection handles on a 2D canvas (stimming-tz6a).
menuEntries.push('shared/handles.ts');
// Traffic sim: paths, lights and drivers, pure maths (stimming-dnsb).
menuEntries.push('shared/trafficsim.ts');
// The Shader bench scenes build file by file, so each loads on its first pick.
menuEntries.push(...readdirSync(join(root, 'shaderbench/scenes')).filter(f => f.endsWith('.ts')).map(f => `shaderbench/scenes/${f}`));
const builds = [
  { entryPoints: [...menuEntries.map(p => ({ in: join(root, p), out: p.replace(/\.ts$/, '') })),
      // The Albedo scene stands on the toy's own island.
      { in: join(root, 'albedo/src/island.ts'), out: 'shaderbench/scenes/island' }], outdir: root, outbase: root,
    bundle: false, format: 'esm', target: 'es2022', sourcemap: dev ? 'inline' : false,
    minify: !dev && process.env.MINIFY === '1', logLevel: dev ? 'warning' : 'info' },
  ...toys.map((toy) => options(toy)),
  ...Object.entries(extras).flatMap(([toy, names]) => names.map((name) => extraOptions(toy, name))),
];

if (!dev) {
  await Promise.all(builds.map((o) => esbuild.build(o)));
} else {
  const contexts = await Promise.all(builds.map((o) => esbuild.context(o)));
  const rebuild = async (list) => {
    const start = Date.now();
    const done = await Promise.allSettled(list.map((c) => c.rebuild()));
    const failed = done.filter((r) => r.status === 'rejected').length;
    console.log(`Built ${list.length} in ${Date.now() - start} ms${failed ? `, ${failed} failed` : ''}`);
  };
  // esbuild's own watch polls every file; 145 of them keep four cores busy (stimming-emme).
  // A build reads only the top folders of its entry points; the rest is external.
  const folders = builds.map((o) => new Set(o.entryPoints.map((e) => relative(root, e.in ?? e).split(sep)[0])));
  const changed = new Set();
  let timer = 0;
  let busy = false;
  const flush = async () => {
    if (busy) return;
    busy = true;
    while (changed.size) {
      const now = new Set(changed);
      changed.clear();
      await rebuild(contexts.filter((_, i) => now.has('*') || [...folders[i]].some((d) => now.has(d))));
    }
    busy = false;
  };
  const mark = (name) => {
    changed.add(name);
    clearTimeout(timer);
    timer = setTimeout(flush, 150);
  };
  // Built .js files sit beside shared sources, so .js counts only inside src/.
  const isSource = (path) => {
    const parts = path.split(sep);
    return parts[0] !== 'dist' && (parts[0] === 'src' || /\.(tsx?|glsl)$/.test(path) || parts.at(-1) === 'tsconfig.json');
  };
  for (const name of new Set(folders.flatMap((f) => [...f]))) {
    watch(join(root, name), { recursive: true }, (_, path) => { if (!path || isSource(path)) mark(name); })
      .on('error', (error) => console.error(`Watch stopped for ${name}: ${error.message}`));
  }
  watch(root, (_, path) => { if (path === 'tsconfig.json' || path === 'package.json') mark('*'); });
  await rebuild(contexts);
  // The local proxy adds review writes to esbuild's read-only file server.
  // An empty context serves files only; one with entries rebuilds on each request.
  const first = await esbuild.context({ logLevel: 'warning' });
  const { port: upstream } = await first.serve({ servedir: root, port: 0, host: '127.0.0.1' });
  const server = createServer((req, res) => {
    const save = req.method === 'PUT' && req.url?.match(/^\/__inventory\/([a-z0-9-]+)$/);
    if (save) { saveInventory(req, res, save[1]); return; }
    const annex = req.method === 'PUT' && req.url?.match(/^\/__annex\/([a-z0-9-]+)$/);
    if (annex) { putAnnex(req, res, annex[1]); return; }
    const { 'if-none-match': _inm, 'if-modified-since': _ims, ...reqHeaders } = req.headers;
    const proxy = request({ host: '127.0.0.1', port: upstream, path: req.url, method: req.method, headers: reqHeaders }, response => {
      res.writeHead(response.statusCode || 502, { ...response.headers, 'cache-control': 'no-store' });
      response.pipe(res);
    });
    proxy.on('error', () => res.writeHead(502).end('Local file server unavailable'));
    req.pipe(proxy);
  });
  server.listen(port, '127.0.0.1', () => console.log(`Serving ${root} on http://localhost:${port}/`));
}

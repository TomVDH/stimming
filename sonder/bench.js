// @ts-check
// Sonder bench: `?bench` runs five fixed views and prints frame cost.
// It draws frames by hand with the loop halted, so two runs compare.

/** The five views: lens in mm, scan height in metres, yaw in degrees. */
export const VIEWS = [
  { name: 'tight room', mm: 1200, y: 42, yaw: 0 },
  { name: '560 mm', mm: 560, y: 42, yaw: 0 },
  { name: '250 mm', mm: 250, y: 42, yaw: 0 },
  { name: '71 mm wide', mm: 71, y: 42, yaw: 0 },
  // A low scan height clamps to the podium: the street seen from there.
  { name: 'street', mm: 71, y: 0, yaw: 40 },
];

const WARM = 20, FRAMES = 90;
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];

/**
 * @param {{ CAM: any, aim: () => void, place: (dt: number, snap?: boolean) => any, render: () => void, renderer: any, load: any, tier: string }} api
 */
export async function runBench(api) {
  const { CAM, aim, place, render, renderer } = api;
  const queue = renderer.backend?.device?.queue;
  const gl = queue ? null : renderer.backend?.gl ?? renderer.getContext();
  const info = renderer.info;
  const px = new Uint8Array(4);
  // finish() can return at once; reading one pixel waits for the GPU.
  const sync = () => queue ? queue.onSubmittedWorkDone() : gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const saved = { ...CAM };
  info.autoReset = false;
  const measure = async v => {
    CAM.mm = v.mm; CAM.y = v.y; CAM.yaw = v.yaw; CAM.wobble = 0;
    aim();
    place(0, true);
    for (let i = 0; i < WARM; i++) { place(0, true); render(); }
    await sync();
    const ms = [];
    let calls = 0, tris = 0;
    for (let i = 0; i < FRAMES; i++) {
      place(0, true);
      info.reset();
      const t0 = performance.now();
      render();
      // The read waits for the GPU, so the time covers both sides.
      await sync();
      ms.push(performance.now() - t0);
      calls = info.render.drawCalls ?? info.render.calls;
      tris = info.render.triangles;
    }
    return { view: v.name, median: +median(ms).toFixed(2), worst: +Math.max(...ms).toFixed(2), calls, triangles: tris };
  };
  const pass = async () => {
    const rows = [];
    for (const v of VIEWS) rows.push(await measure(v));
    return rows;
  };
  // Two passes: a run is trusted when the medians agree within 10%.
  const a = await pass();
  const b = await pass();
  const rows = a.map((r, i) => ({ ...r, median2: b[i].median, worst2: b[i].worst, agree: Math.abs(r.median - b[i].median) <= 0.1 * Math.max(r.median, b[i].median) }));
  info.autoReset = true;
  Object.assign(CAM, saved);
  aim();
  const out = { tier: api.tier, size: `${renderer.domElement.width}x${renderer.domElement.height}`, load: api.load, rows };
  globalThis.__sonderBench = out;
  console.table(rows);
  console.log('sonder bench', JSON.stringify(out));
  const box = document.createElement('pre');
  box.style.cssText = 'position:fixed;left:8px;top:8px;margin:0;padding:8px 10px;background:#000c;color:#cfe;font:11px/1.4 monospace;z-index:99;white-space:pre';
  box.textContent = [`bench  tier ${out.tier}  ${out.size}`, `load ${Math.round(api.load.first)} ms  compile ${Math.round(api.load.compile)} ms`,
    ...rows.map(r => `${r.view.padEnd(11)} med ${String(r.median).padStart(6)}/${String(r.median2).padStart(6)}  worst ${String(r.worst).padStart(6)}  calls ${String(r.calls).padStart(4)}  tris ${r.triangles}  ${r.agree ? 'ok' : 'NOISY'}`)].join('\n');
  document.body.appendChild(box);
  return out;
}

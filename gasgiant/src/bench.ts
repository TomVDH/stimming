// ?bench: times the frame by depth and by part, at one size, from the default settings.
// Each frame is forced and waited out with a one-pixel read, so a hidden tab and the screen's rate do not matter.

const WARM = 12, FRAMES = 30;

/**
 * @param {object} api
 * @param {HTMLCanvasElement} api.canvas
 * @param {WebGL2RenderingContext} api.gl
 * @param {{ alt: number, v: number }} api.S The capsule: height in km, fall speed.
 * @param {{ ok: boolean }} api.BK The far bake.
 * @param {(dt: number) => void} api.render
 * @param {(id: string, v: string | number) => void} api.tune
 * @param {BenchApi['flags']} api.flags The ?qa switches: noTw, noRoll, cards.
 */
interface BenchApi {
  canvas: HTMLCanvasElement; gl: WebGL2RenderingContext; S: { alt: number; v: number }; BK: { ok: boolean };
  render(dt: number): void; tune(id: string, v: string | number): void;
  flags: { cards?: boolean | { fmt: string; mb: number; bakeMs: number; encMs: number }; noTw?: boolean; noRoll?: boolean };
}
interface BenchRow { name: string; med: number; min: number; text: string }

export async function run(api: BenchApi) {
  const { canvas, gl, S, BK, render, tune, flags } = api;
  const box = document.createElement('pre');
  box.style.cssText = 'position:fixed;left:12px;top:12px;z-index:99;margin:0;padding:12px 14px;max-width:calc(100vw - 24px);max-height:calc(100vh - 24px);overflow:auto;background:rgba(8,10,14,.92);color:#e8e6df;font:12px/1.5 ui-monospace,Menlo,Consolas,monospace;border:1px solid #444;border-radius:6px;white-space:pre';
  document.body.append(box);
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const head = [
    'Gas giant dive bench, ' + new Date().toISOString().slice(0, 16).replace('T', ' '),
    'GPU: ' + (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown'),
    `Frame: ${canvas.width} x ${canvas.height} (${(canvas.width * canvas.height / 1e6).toFixed(2)} MP), screen ratio ${devicePixelRatio}`,
    'Default settings. ' + FRAMES + ' forced frames a part. Dive: the capsule moves. Still: it hangs.',
  ];
  const pix = new Uint8Array(4);
  // The map pass runs on each frame at this step, as it does in a 30 fps frame.
  const one = () => { render(1 / 29); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pix); };
  const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
  const rows: BenchRow[] = [];
  const show = (note: string) => { box.textContent = [...head, '', 'Part                              median    min', ...rows.map(r => r.text), '', note].join('\n'); };
  async function part(name: string, alt: number, dive: boolean, on?: () => void, undo?: () => void) {
    show('Running: ' + name);
    await wait(60);
    S.alt = alt; S.v = dive ? 1 : 0;
    on?.();
    for (let i = 0; i < WARM; i++) one();
    await wait(30);
    const ms = [];
    for (let i = 0; i < FRAMES; i++) { const t0 = performance.now(); one(); ms.push(performance.now() - t0); }
    undo?.();
    ms.sort((a, b) => a - b);
    const r = { name, med: +ms[FRAMES >> 1].toFixed(2), min: +ms[0].toFixed(2) } as BenchRow;
    r.text = name.padEnd(32) + ms[FRAMES >> 1].toFixed(1).padStart(8) + ms[0].toFixed(1).padStart(7);
    rows.push(r);
  }
  // The upper void's cards bake on the first approach: wait for them, 20 s at most.
  S.alt = -20; S.v = 1;
  for (let i = 0; i < 400 && !flags.cards; i++) { one(); await wait(50); }
  const bakeOff: [() => void, () => void] = [() => tune('bake', 0), () => tune('bake', 25)];
  await part('Dive at -20 km (base)', -20, true);
  await part('Dive, no twisters', -20, true, () => { flags.noTw = true; }, () => { flags.noTw = false; });
  await part('Dive, no cabin', -20, true, () => tune('cabin', 'off'), () => tune('cabin', 'on'));
  await part('Half-size march, no bake', -20, false, ...bakeOff);
  await part('Full-size march, no bake', -20, false, () => { tune('bake', 0); tune('march', 'full'); }, () => { tune('march', 'half'); tune('bake', 25); });
  // The first cavity spreads the far bake over 192 frames.
  S.alt = -20; S.v = 0;
  show('Building the far bake');
  for (let i = 0; i < 300 && !BK.ok; i++) { one(); if (i % 20 === 0) await wait(10); }
  await part('Still, bake ready, rolling', -20, false);
  await part('Still, bake ready, no roll', -20, false, () => { flags.noRoll = true; }, () => { flags.noRoll = false; });
  for (const [alt, label] of ([[10, 'tops'], [-72, 'mushball fall'], [-88, 'water deck'], [-120, 'shelves'], [-200, 'nave'], [-300, 'cyclone approach'], [-400, 'cyclone eye'], [-520, 'dark']] as [number, string][])) await part(`Dive at ${alt} km (${label})`, alt, true);
  await part('Dive at -20 km again (drift)', -20, true);
  S.alt = -20; S.v = 0;
  const out = { toy: 'gasgiant', when: head[0], gpu: head[1], frame: [canvas.width, canvas.height], hidden: document.hidden, cards: !!flags.cards, rows: rows.map(({ name, med, min }) => ({ name, med, min })) };
  (globalThis as unknown as { __bench: typeof out }).__bench = out;
  show((document.hidden ? 'The page was in the background: run it again in front.\n' : '') + (flags.cards ? '' : 'The twister cards did not bake in time: the -20 km rows used the relief march.\n') + 'If the last row is far from the first, the machine was busy: run it again.\nDone. Select the text to copy, or press C.');
  addEventListener('keydown', e => { if (e.key === 'c' || e.key === 'C') navigator.clipboard?.writeText(box.textContent); });
}

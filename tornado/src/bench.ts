// ?bench: times the frame part by part, at one size, from the default settings.
// Each frame is forced and waited out with a one-pixel read, so a hidden tab and the screen's rate do not matter.
// The clock is held: every part draws the same storm.

const MP = 1.5e6, WARM = 8, FRAMES = 30;

interface BenchApi {
  canvas: HTMLCanvasElement; gl: WebGL2RenderingContext;
  frame: (w: number, h: number) => void;
  off: Set<string>; res: (v: number) => void;
  act: {
    funnel: (v: string) => void;
    lens: (v: number) => void;
    look: (v: string, w: boolean) => void;
  };
  stormSize: () => number[];
}
interface BenchRow { name: string; med: number; min: number; storm: string; text?: string }
declare global { var __bench: unknown }

export async function run(api: BenchApi) {
  const { canvas, gl, frame, off, res, act, stormSize } = api;
  const k = Math.sqrt(MP / (canvas.clientWidth * canvas.clientHeight));
  const W = Math.round(canvas.clientWidth * k), H = Math.round(canvas.clientHeight * k);
  const box = document.createElement('pre');
  box.style.cssText = 'position:fixed;left:12px;top:12px;z-index:99;margin:0;padding:12px 14px;max-width:calc(100vw - 24px);max-height:calc(100vh - 24px);overflow:auto;background:rgba(8,10,14,.92);color:#e8e6df;font:12px/1.5 ui-monospace,Menlo,Consolas,monospace;border:1px solid #444;border-radius:6px;white-space:pre';
  document.body.append(box);
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const head = [
    'Tornado alley bench, ' + new Date().toISOString().slice(0, 16).replace('T', ' '),
    'GPU: ' + (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown'),
    `Frame: ${W} x ${H} (${(W * H / 1e6).toFixed(2)} MP), screen ratio ${devicePixelRatio}`,
    'Three F4.5 down, clock held, default settings. ' + FRAMES + ' forced frames a part.',
  ];
  const pix = new Uint8Array(4);
  const one = () => { frame(W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pix); };
  const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
  const rows: BenchRow[] = [];
  const show = (note: string) => { box.textContent = [...head, '', 'Part                      median    min   vs base', ...rows.map(r => r.text), '', note].join('\n'); };
  async function part(name: string, on?: () => void, undo?: () => void) {
    show('Running: ' + name);
    await wait(60);
    on?.();
    // A new program links in the background: give it time, then warm up.
    await wait(400);
    for (let i = 0; i < WARM; i++) one();
    const ms: number[] = [];
    for (let i = 0; i < FRAMES; i++) { const t0 = performance.now(); one(); ms.push(performance.now() - t0); }
    undo?.();
    ms.sort((a, b) => a - b);
    const med = ms[FRAMES >> 1], base = rows[0]?.med ?? med;
    const r: BenchRow = { name, med: +med.toFixed(2), min: +ms[0].toFixed(2), storm: stormSize().join(' x ') };
    r.text = name.padEnd(24) + med.toFixed(1).padStart(8) + ms[0].toFixed(1).padStart(7) + ((med - base >= 0 ? '+' : '') + (med - base).toFixed(1)).padStart(10);
    rows.push(r);
  }
  const sw = (id: string): [() => void, () => void] => [() => off.add(id), () => off.delete(id)];
  await part('All (base)');
  await part('No storm draw', ...sw('storm'));
  await part('No far-bake slice', ...sw('bake'));
  await part('No object passes', ...sw('obj'));
  await part('No ground pass', ...sw('ground'));
  await part('Storm at 0.25', () => res(0.25), () => res(0));
  await part('Storm at 0.50', () => res(0.5), () => res(0));
  await part('Shells funnel', () => act.funnel('shells'), () => act.funnel('tube'));
  await part('Lens 50 mm', () => act.lens(50), () => act.lens(35));
  await part('Glass on', () => act.look('glass', true), () => act.look('glass', false));
  await part('All again (drift)');
  const out = { toy: 'tornado', when: head[0], gpu: head[1], frame: [W, H], hidden: document.hidden, rows: rows.map(({ name, med, min, storm }) => ({ name, med, min, storm })) };
  globalThis.__bench = out;
  show((document.hidden ? 'The page was in the background: run it again in front.\n' : '') + 'If the last row is far from the first, the machine was busy: run it again.\nDone. Select the text to copy, or press C.');
  addEventListener('keydown', e => { if (e.key === 'c' || e.key === 'C') navigator.clipboard?.writeText(box.textContent); });
}

// Dev, under ?rec: the frame recorder, as today's beerRec.
// start(step, count, wide) records the glass by the toy's own clock, twelve frames to a sheet.
// wide records the whole frame, for the bottle.
// show(page) lays a sheet over the page; hide() takes it away.
import { Vector3, type PerspectiveCamera } from 'three/webgpu';
import type { Vessel } from '../sim/vessel.ts';

type RecDeps = { canvas: HTMLCanvasElement; camera: PerspectiveCamera; glass: Vessel; box: { xmax: number }; clock: () => number };

export function createRec({ canvas, camera, glass, box, clock }: RecDeps) {
  const TW = 200, TH = 250, PER = 12;
  const a = new Vector3(), b = new Vector3();
  return {
    on: false, pages: [] as HTMLCanvasElement[], n: 0, next: 0, t0: 0, step: 0.5, max: 48, wide: false,
    start(step = 0.5, max = 48, wide = false) {
      Object.assign(this, { on: true, pages: [], n: 0, next: 0, t0: clock(), step, max, wide });
      document.getElementById('beer-rec')?.remove();
    },
    // It runs right after a draw: a WebGPU canvas holds its frame only until the task ends.
    tick() {
      if (!this.on) return;
      const t = clock() - this.t0;
      if (t < this.next) return;
      this.next += this.step;
      if (this.n % PER === 0) {
        const c = document.createElement('canvas');
        c.width = TW * 4; c.height = TH * 3;
        this.pages.push(c);
      }
      const g = this.pages[this.pages.length - 1].getContext('2d')!, k = this.n % PER;
      const R = box.xmax + 0.8;
      a.set(-R, glass.h + 1.2, 0).project(camera);
      b.set(R, glass.ybot - 0.8, 0).project(camera);
      const W = canvas.width, H = canvas.height;
      const x0 = (Math.min(a.x, b.x) * 0.5 + 0.5) * W, x1 = (Math.max(a.x, b.x) * 0.5 + 0.5) * W;
      const y0 = (0.5 - Math.max(a.y, b.y) * 0.5) * H, y1 = (0.5 - Math.min(a.y, b.y) * 0.5) * H;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hh = Math.max(y1 - y0, (x1 - x0) * TH / TW) * 0.56, hw = hh * TW / TH;
      const dx = (k % 4) * TW, dy = Math.floor(k / 4) * TH;
      if (this.wide) g.drawImage(canvas, 0, 0, W, H, dx, dy, TW, Math.min(TH, TW * H / W));
      else g.drawImage(canvas, cx - hw, cy - hh, hw * 2, hh * 2, dx, dy, TW, TH);
      g.fillStyle = '#fff';
      g.font = '14px monospace';
      g.fillText(t.toFixed(2) + ' s', dx + 6, dy + 16);
      this.n++;
      if (this.n >= this.max) this.on = false;
    },
    show(i: number) {
      document.getElementById('beer-rec')?.remove();
      const c = this.pages[i];
      if (!c) return 'none';
      c.id = 'beer-rec';
      c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;object-fit:contain;background:#000;z-index:99999';
      document.body.appendChild(c);
      return this.pages.length;
    },
    hide() { document.getElementById('beer-rec')?.remove(); },
  };
}

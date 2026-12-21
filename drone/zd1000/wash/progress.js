import { RenderTarget, DataTexture, FloatType, RedFormat } from 'three/webgpu';
import { screenUV, texture, vec2, vec4, floor, fract } from 'three/tsl';
import { WALL } from './layout.js';
import { createPass } from './pass.js';
import { ALL, BAYS, FLOORS, SAMPLES, floorForRow, scorePanes, renewPanes } from './panes.js';

export function createProgress(renderer, dirt, chime) {
  const times = new Float32Array(BAYS * FLOORS);
  const history = new Map();
  const done = new DataTexture(times, BAYS, FLOORS, RedFormat, FloatType);
  done.needsUpdate = true;
  const pass = createPass(renderer);
  // One aligned row per pane avoids reading the entire dirt map.
  const target = new RenderTarget(SAMPLES, times.length, { depthBuffer: false });
  const i = floor(screenUV.y.mul(times.length));
  const side = Math.sqrt(SAMPLES), j = screenUV.x.mul(side);
  const cell = vec2(fract(j), floor(j).add(0.5).div(side));
  const bay = i.mod(BAYS), row = floor(i.div(BAYS));
  const x = bay.mul(WALL.bay).add(cell.x.mul(WALL.bay - 0.1)).add(0.05);
  const y = row.mul(WALL.floor).add(WALL.sill + 0.05).add(cell.y.mul(WALL.floor - WALL.sill - 0.1));
  const film = texture(dirt, vec2(x.div(WALL.w), y.div(WALL.h)));
  const sample = pass.mat(vec4(film.r.max(film.g).max(film.b), 0, 0, 1));
  let version = 0, pending = false, next = 0;
  function invalidate() {
    version++;
    done.needsUpdate = true;
  }
  return {
    done,
    mask(floor) { return history.get(floor) ?? 0; },
    reset() { history.clear(); times.fill(0); invalidate(); },
    renew(oldY, y) {
      renewPanes(times, Math.round(oldY / WALL.floor), Math.round(y / WALL.floor), history);
      invalidate();
    },
    async check(now, base) {
      if (pending || now < next) return;
      pending = true;
      next = now + 0.25;
      const request = version;
      try {
        pass.draw(sample, target);
        const bytes = await renderer.readRenderTargetPixelsAsync(target, 0, 0, SAMPLES, times.length);
        if (version !== request) return;
        scorePanes(bytes, times, now, index => {
          done.needsUpdate = true;
          const row = Math.floor(index / BAYS);
          const first = Math.round(base / WALL.floor);
          const floor = floorForRow(row, first);
          const mask = (history.get(floor) ?? 0) | (1 << (index % BAYS));
          history.set(floor, mask);
          chime(floor, mask === ALL);
        });
      } finally { pending = false; }
    }
  };
}

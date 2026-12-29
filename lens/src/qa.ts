// Test hooks, on ?qa only. A hidden pane draws few frames, so settle() draws them at once.
import type { Renderer } from './render.ts';

interface Hooks {
  want: Record<string, number>; now: Record<string, number>;
  look: object; post: object; bird: { pose: object }; shoot: (on: boolean) => void; expose: () => void;
  render: (moving: boolean) => void; poke: () => void; renderer: () => Renderer | null;
}
export function hook(h: Hooks) {
  Object.assign(window, { __qa: {
    ...h,
    // Jumps to a state and gathers n samples.
    settle(state: Record<string, number> = {}, n = 96, pose: object = {}) {
      Object.assign(h.bird.pose, pose);
      h.expose();
      Object.assign(h.want, state);
      Object.assign(h.now, h.want);
      const r = h.renderer();
      if (!r) return null;
      r.reset();
      while (r.samples < n) h.render(false);
      return { samples: r.samples, cost: r.cost };
    },
  } });
}

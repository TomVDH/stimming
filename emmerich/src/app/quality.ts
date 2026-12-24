// Quality: the tier, the render scale and the governor that moves it.
import { qualityFor, tierIndex } from '../engine/quality.ts';
import { applyCasters } from './views.ts';
import type { App } from './state.ts';

// Render scale steps for 'auto'; a fixed setting picks one directly.
const RES_STEPS = [1, 0.85, 0.72, 0.6];

export type Governor = (ms: number, now: number) => void;

// fitStage sizes the canvas to its stage again.
export function qualityControls(app: App, fitStage: () => void): { controls: Pick<App, 'setTier' | 'setResolution'>; govern: Governor } {
  function applyPixelRatio() {
    const tierScale = qualityFor('toy', app.pipeline.tier).scale;
    app.renderer.setPixelRatio(Math.min(window.devicePixelRatio * tierScale * app.resScale, 3));
    fitStage();
  }

  // Auto resolution: slow frames step the scale down; frames at the display
  // refresh step it back up. A failed step up waits 30 s before the next try.
  const gov = { ema: 16, hold: 3000, refresh: 16.7, atRefresh: 0, noUpUntil: 0, lastUp: -1e9 };
  function govern(ms: number, now: number) {
    if (ms > 60) return;
    gov.refresh = Math.min(gov.refresh * 1.002, ms);
    gov.ema += (ms - gov.ema) * 0.05;
    gov.atRefresh = ms < gov.refresh * 1.15 ? gov.atRefresh + ms : 0;
    gov.hold -= ms;
    if (gov.hold > 0) return;
    const i = RES_STEPS.indexOf(app.resScale);
    if (gov.ema > 20 && i < RES_STEPS.length - 1) {
      if (now - gov.lastUp < 6000) gov.noUpUntil = now + 30000;
      app.resScale = RES_STEPS[i + 1];
      gov.hold = 2500; gov.ema = 16;
      applyPixelRatio();
    } else if (i > 0 && gov.atRefresh > 4000 && now > gov.noUpUntil) {
      app.resScale = RES_STEPS[i - 1];
      gov.hold = 2500; gov.atRefresh = 0; gov.lastUp = now;
      applyPixelRatio();
    }
  }

  return {
    govern,
    controls: {
      // Quality tier: pipeline passes, shadow size and pixel ratio.
      setTier(tier) {
        app.pipeline.setTier(tier);
        // Particle spawn share per quality tier.
        app.knobs.fxBudget.value = qualityFor('toy', tier).fxBudget;
        // FX styles read the tier as a number to cap costly loops.
        app.knobs.fxTier.value = tierIndex(tier);
        applyCasters(app);
        applyPixelRatio();
      },
      setResolution(v) {
        app.look.resolution = v;
        app.resScale = v === 'auto' ? 1 : Number(v);
        gov.ema = 16; gov.hold = 2000;
        applyPixelRatio();
      },
    },
  };
}

// One developer value controls menu and shell motion.
export const UI_FPS = 30;
export const UI_STEP = 1000 / UI_FPS;

// Duplicate stops hold each sample until the next frame.
export function sampledEasing(duration: number, sample: (progress: number) => number): string {
  const count = Math.max(1, Math.floor(duration * UI_FPS / 1000));
  const stops: string[] = [];
  for (let i = 0; i < count; i++) {
    const value = sample(i / count);
    stops.push(`${value} ${i / count * 100}%`, `${value} ${(i + 1) / count * 100}%`);
  }
  stops.push(`${sample(1)} 100%`);
  return `linear(${stops.join(',')})`;
}

// CSS events avoid a permanent animation polling loop.
export function installUIFrameRate(): void {
  if (!CSS.supports('animation-timing-function', 'linear(0, 1)')) return;
  const seen = new WeakSet<Animation>();
  const cache = new Map<string, string>();
  const apply = (element: Element) => {
    const menu = ['dial', 'all', 'lab'].includes(document.documentElement.dataset.view ?? '');
    if (!menu && !element.closest('.sg-ui, .sg-sheet, .intro')) return;
    for (const animation of element.getAnimations()) {
      if (seen.has(animation) || !(animation.effect instanceof KeyframeEffect)) continue;
      const effect = animation.effect;
      const timing = effect.getTiming();
      if (typeof timing.duration !== 'number' || timing.duration <= 0) continue;
      const key = `${timing.duration}:${timing.easing}`;
      let easing = cache.get(key);
      if (!easing) {
        const probe = new KeyframeEffect(null, [], { duration: 1000, easing: timing.easing, fill: 'both' });
        const clock = new Animation(probe);
        easing = sampledEasing(timing.duration, progress => {
          clock.currentTime = progress * 1000;
          return probe.getComputedTiming().progress ?? progress;
        });
        clock.cancel();
        if (cache.size >= 128) cache.clear();
        cache.set(key, easing);
      }
      effect.updateTiming({ easing });
      seen.add(animation);
    }
  };
  const onStart = (event: Event) => { if (event.target instanceof Element) apply(event.target); };
  document.addEventListener('animationstart', onStart, true);
  document.addEventListener('transitionrun', onStart, true);
  for (const animation of document.getAnimations()) {
    const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null;
    if (target instanceof Element) apply(target);
  }
}

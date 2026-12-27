// Catalog kit: the object switch, ported from Planetarium's.
// A pick fades the canvas to black, swaps the object at black, then brings the light back.
// Tom, 2026-12-07: "just like with star chart -- there is a fade to black".

export interface SwitchOptions {
  // The element that fades: the toy's canvas.
  canvas: HTMLElement;
  // The object on show now.
  now: () => string;
  // Shows the object; it runs at black.
  swap: (id: string) => void;
  // The black holds until this settles, such as a map download.
  ready?: (id: string) => Promise<unknown>;
  // True swaps at once, with no fade: reduced motion.
  calm?: () => boolean;
  // Asks the toy for a frame.
  wake?: () => void;
  // The fade down and the fade up, in ms.
  down?: number;
  up?: number;
  // A slow download holds the black this long at most, in ms.
  hold?: number;
}

// The fade's end may come late on a slow frame; the wait ends this long after it at most, in ms.
const LATE = 150;

export function makeSwitch(o: SwitchOptions) {
  const down = o.down ?? 400, up = o.up ?? 1100, hold = o.hold ?? 10000;
  // Each pick outdates the one before it.
  let picks = 0, want: string | null = null;
  const fadeTo = (on: boolean, ms: number) => {
    o.canvas.style.transition = `opacity ${ms}ms ${on ? 'ease-out' : 'ease-in'}`;
    o.canvas.style.opacity = on ? '' : '0';
  };
  // Resolves when the canvas stands black: the swap never shows.
  const dark = () => new Promise<void>(done => {
    const end = (e?: Event) => {
      if (e && (e as TransitionEvent).propertyName !== 'opacity') return;
      clearTimeout(timer);
      o.canvas.removeEventListener?.('transitionend', end);
      done();
    };
    const timer = setTimeout(end, down + LATE);
    o.canvas.addEventListener?.('transitionend', end);
  });
  const landed = (id: string) => (o.ready ? Promise.race([o.ready(id), new Promise<void>(done => setTimeout(done, hold))]) : Promise.resolve());
  // The swap at black; a pick back to the shown object only brings the light back.
  const land = (id: string, ms: number) => {
    want = null;
    if (id !== o.now()) o.swap(id);
    fadeTo(true, ms);
    o.wake?.();
  };
  return {
    // The object the switch goes to, or the one on show.
    at: () => want ?? o.now(),
    get busy() { return want !== null; },
    to(id: string) {
      if (id === (want ?? o.now())) return;
      const pick = ++picks;
      const waiting = landed(id);
      want = id;
      const still = !!o.calm?.();
      // Reduced motion shows no fade; the black only covers a download.
      if (!still) fadeTo(false, down);
      else if (o.ready) fadeTo(false, 0);
      void (still ? Promise.resolve() : dark()).then(() => waiting).then(() => { if (pick === picks) land(id, still ? 0 : up); });
    },
  };
}

export type Switch = ReturnType<typeof makeSwitch>;

// The observatory film: a muted video, copied to a canvas one frame at a time.
export const REEL_W = 960, REEL_H = 540;

export function makeReel(file: string) {
  const canvas = Object.assign(document.createElement('canvas'), { width: REEL_W, height: REEL_H }), c = canvas.getContext('2d')!;
  let video: HTMLVideoElement | undefined, last = -1, full = false;
  return {
    canvas,
    load() {
      if (video) return;
      const v = video = document.createElement('video');
      v.muted = v.playsInline = true;
      v.preload = 'auto';
      // A film whole in memory seeks without the server's help.
      fetch(file).then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(data => { v.src = URL.createObjectURL(data); }).catch(() => {});
    },
    /** Copies the film's frame at this second. False until the first frame is here. pace: the film's speed. */
    show(at: number, pace = 1) {
      this.load();
      const v = video!;
      const runs = at > last;
      last = at;
      if (v.readyState >= 1) {
        v.playbackRate = Math.min(4, Math.max(0.1, pace));
        const to = Math.min(at, v.duration - 0.05);
        // The film plays by itself. A held shot, or a late film, seeks.
        if (Math.abs(v.currentTime - to) > (runs ? 0.3 : 0.02) && !v.seeking) v.currentTime = to;
        if (!runs) v.pause();
        else if (v.paused && !v.ended) v.play().catch(() => {});
      }
      if (v.readyState >= 2) {
        c.drawImage(v, 0, 0, REEL_W, REEL_H);
        full = true;
      }
      return full;
    },
  };
}

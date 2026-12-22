// The wind follows the street. The bell follows the shop clock.
import { audioKit, sound, whenVisible } from '../../../shared/stim.js';
import { doorCrossed } from './visits.ts';
import { PASS_SECONDS } from './traffic.ts';

type Clip = 'wind' | 'cafe' | 'car' | 'bell';
type Trip = { start: number; rate: number; toFront: boolean; audioTime?: () => number };
const between = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

export function streetSound(stage: HTMLElement) {
  const kit = audioKit({ gain: 1, noiseSeconds: 0 });
  const bank = new Map<Clip, Promise<AudioBuffer>>();
  let visible = !document.hidden, speed = 0;
  let mix: ReturnType<typeof begin> | null = null;
  // Muting keeps the same car on the road.
  const now = () => performance.now() / 1000;
  const nextCar = (delay: number): Trip => ({
    start: now() + delay, rate: between(.93, 1.06), toFront: Math.random() < .5,
  });
  let car: Trip | undefined;
  function traffic() {
    if (!car) car = nextCar(between(6, 11));
    else if (!car.audioTime && (now() - car.start) * car.rate >= PASS_SECONDS) car = nextCar(between(36, 73));
    return car;
  }

  function begin(ac: AudioContext, out: GainNode) {
    const voices = new Set<AudioBufferSourceNode>();
    let stopped = false, bell: AudioBuffer | undefined;
    const wind = ac.createGain(), tone = ac.createBiquadFilter(), bass = ac.createBiquadFilter();
    wind.gain.value = 0;
    tone.type = 'lowpass';
    tone.Q.value = -.5;
    bass.type = 'lowshelf';
    bass.frequency.value = 210;
    bass.gain.value = 3;
    tone.connect(bass).connect(wind).connect(out);

    function load(name: Clip, play: (buffer: AudioBuffer) => void) {
      let buffer = bank.get(name);
      if (!buffer) {
        buffer = fetch(`./sound/${name}.mp3`).then(r => {
          if (!r.ok) throw new Error(name);
          return r.arrayBuffer();
        }).then(bytes => ac.decodeAudioData(bytes));
        bank.set(name, buffer);
      }
      buffer.then(b => { if (!stopped) play(b); }, () => bank.delete(name));
    }

    function source(buffer: AudioBuffer, next?: () => void) {
      const node = ac.createBufferSource();
      node.buffer = buffer;
      voices.add(node);
      node.onended = () => {
        voices.delete(node);
        node.disconnect();
        if (!stopped) next?.();
      };
      return node;
    }

    let last = -1;
    function breeze() {
      const now = ac.currentTime;
      if (now - last < .08) return;
      last = now;
      const gust = Math.min(1, speed / 11) ** .65;
      wind.gain.setTargetAtTime(.05 + .23 * gust, now, .36);
      tone.frequency.setTargetAtTime(720 + 2650 * gust, now, .45);
    }
    load('wind', buffer => {
      const loop = source(buffer);
      loop.loop = true;
      loop.connect(tone);
      loop.start(ac.currentTime, Math.random() * buffer.duration);
      breeze();
    });

    // The café drifts in mid-phrase, with long quiet gaps.
    load('cafe', buffer => {
      function music(delay: number) {
        const start = ac.currentTime + delay, duration = between(13, 21);
        const clip = source(buffer, () => music(between(52, 94)));
        const level = ac.createGain(), pan = ac.createStereoPanner();
        pan.pan.value = -.32;
        clip.connect(pan).connect(level).connect(out);
        const peak = between(.059, .09);
        level.gain.setValueAtTime(0, start).linearRampToValueAtTime(peak, start + 4)
          .setValueAtTime(peak, start + duration - 5).linearRampToValueAtTime(0, start + duration);
        clip.start(start, Math.random() * (buffer.duration - duration), duration);
      }
      music(between(5, 11));
    });

    load('car', buffer => {
      function pass() {
        const trip = traffic(), side = trip.toFront ? .58 : -.58;
        const time = ac.currentTime, start = time + (trip.start - now());
        trip.audioTime = () => (ac.currentTime - start) * trip.rate;
        const engine = source(buffer, () => {
          car = nextCar(between(36, 73));
          pass();
        });
        const level = ac.createGain(), pan = ac.createStereoPanner();
        engine.playbackRate.value = trip.rate;
        level.gain.value = between(.095, .145);
        engine.connect(pan).connect(level).connect(out);
        // Unmuting mid-turn joins the recording at the same angle.
        const elapsed = Math.max(0, (time - start) * trip.rate);
        const progress = Math.min(1, Math.max(0, (elapsed - 3) / 5));
        pan.pan.setValueAtTime(side * (1 - 2 * progress), Math.max(time, start + 3 / trip.rate))
          .linearRampToValueAtTime(-side, Math.max(time, start + 8 / trip.rate));
        engine.start(Math.max(time, start), elapsed);
      }
      pass();
    });
    load('bell', buffer => { bell = buffer; });

    return {
      step(before: number, hour: number) {
        breeze();
        if (!bell || !doorCrossed(before, hour)) return;
        const ring = source(bell), level = ac.createGain();
        level.gain.value = .17;
        ring.connect(level).connect(out);
        ring.start();
      },
      stop() {
        // Continue silently from the last audible sample.
        if (car?.audioTime) {
          car.start = now() - car.audioTime() / car.rate;
          delete car.audioTime;
        }
        stopped = true;
        for (const node of voices) node.stop();
        wind.disconnect();
      },
    };
  }

  function sync() {
    if (!sound.on || !visible || document.documentElement.classList.contains('ax-held')) {
      mix?.stop();
      mix = null;
      if (kit.ac?.state === 'running') void kit.ac.suspend().catch(() => {});
    } else if (car && !mix && kit.ac && kit.out) {
      kit.wake();
      mix = begin(kit.ac, kit.out);
    }
  }
  sound.onChange(sync);
  // A remembered Sound setting still needs the first gesture.
  for (const event of ['pointerdown', 'pointerup', 'keydown', 'touchend']) {
    addEventListener(event, sync, { capture: true, passive: true });
  }
  whenVisible(stage, on => { visible = on; sync(); });
  stage.addEventListener('focus', sync);
  return (wind: number, before: number, hour: number, lights?: (t: number, front: boolean) => void) => {
    speed = wind;
    // Start the first pass after the street has loaded.
    const first = !car, trip = traffic();
    if (first) sync();
    mix?.step(before, hour);
    lights?.(trip.audioTime?.() ?? (now() - trip.start) * trip.rate, trip.toFront);
  };
}

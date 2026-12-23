// The wind follows the street. The bell follows the shop clock.
import { audioKit, sound, whenVisible } from '../../../shared/stim.js';
import { doorCrossed } from './visits.ts';
import { PASS_SECONDS } from './traffic.ts';

type Clip = 'wind' | 'cafe' | 'car' | 'bell';
type Trip = { start: number; rate: number; toFront: boolean; audioTime?: () => number };
const between = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

// Widen the stereo difference without changing the mono mix.
function widen(buffer: AudioBuffer) {
  if (buffer.numberOfChannels !== 2) return;
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  for (let i = 0; i < left.length; i++) {
    const side = .25 * (left[i] - right[i]);
    left[i] += side;
    right[i] -= side;
  }
}

/** tv: Slow TV's sound level. Asleep, the sound stops. */
export function streetSound(stage: HTMLElement, tv: { readonly level: number; readonly state: string } | null) {
  const kit = audioKit({ gain: 1, noiseSeconds: 0 });
  const bank = new Map<Clip, Promise<AudioBuffer>>();
  let visible = !document.hidden, ready = false, speed = 0;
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

  function begin(ac: AudioContext, main: GainNode) {
    const out = ac.createGain();
    out.gain.value = tv?.level ?? 1;
    out.connect(main);
    const voices = new Set<AudioBufferSourceNode>();
    let next = 0;
    let stopped = false, bell: AudioBuffer | undefined;
    const wind = ac.createGain(), tone = ac.createBiquadFilter(), bass = ac.createBiquadFilter();
    // Cut the rumble below the pitched-down wind.
    const lowCut = ac.createBiquadFilter();
    lowCut.type = 'highpass';
    lowCut.frequency.value = 32;
    lowCut.Q.value = -3;
    wind.gain.value = 0;
    tone.type = 'lowpass';
    tone.Q.value = -.5;
    bass.type = 'lowshelf';
    bass.frequency.value = 240;
    bass.gain.value = 6.5;
    lowCut.connect(tone).connect(bass).connect(wind).connect(out);
    // The wind carries the café: a gust brings it nearer and clearer, a lull takes it away.
    const carry = ac.createGain(), air = ac.createBiquadFilter(), drift = ac.createStereoPanner();
    air.type = 'lowpass';
    air.Q.value = -2;
    air.frequency.value = 1100;
    carry.gain.value = .55;
    drift.pan.value = -.32;
    air.connect(drift).connect(carry).connect(out);

    function load(name: Clip, play: (buffer: AudioBuffer) => void) {
      let buffer = bank.get(name);
      if (!buffer) {
        buffer = fetch(`./sound/${name}.mp3`).then(r => {
          if (!r.ok) throw new Error(name);
          return r.arrayBuffer();
        }).then(bytes => ac.decodeAudioData(bytes)).then(decoded => {
          if (name === 'wind') widen(decoded);
          return decoded;
        });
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
      out.gain.setTargetAtTime(tv?.level ?? 1, now, .3);
      wind.gain.setTargetAtTime(.03 + .12 * gust, now, .6);
      tone.frequency.setTargetAtTime(560 + 1700 * gust, now, .45);
      carry.gain.setTargetAtTime(.55 + .75 * gust, now, 1.4);
      air.frequency.setTargetAtTime(1100 + 3400 * gust, now, 1.8);
      // The sound wanders across the street as the air moves.
      drift.pan.setTargetAtTime(-.32 + .2 * Math.sin(now * .13) + .12 * gust, now, 2.5);
    }
    load('wind', buffer => {
      // The next swell rises while this one fades: the wind never stops.
      function swell() {
        const start = ac.currentTime, crest = start + between(5, 8);
        const fade = crest + between(9, 18), end = fade + between(6, 10);
        const loop = source(buffer);
        next = window.setTimeout(() => { if (!stopped) swell(); }, (fade - start) * 1000);
        loop.loop = true;
        loop.playbackRate.value = between(.72, .82);
        const level = ac.createGain();
        level.gain.setValueAtTime(0, start).linearRampToValueAtTime(1, crest)
          .setValueAtTime(1, fade).linearRampToValueAtTime(0, end);
        loop.connect(level).connect(lowCut);
        loop.start(start, Math.random() * buffer.duration);
        loop.stop(end);
      }
      swell();
      breeze();
    });

    // The café drifts in mid-phrase, with long quiet gaps.
    load('cafe', buffer => {
      function music(delay: number) {
        const start = ac.currentTime + delay, duration = between(34, 50);
        const clip = source(buffer, () => music(between(52, 94)));
        const level = ac.createGain();
        clip.connect(level).connect(air);
        const peak = between(.059, .09);
        level.gain.setValueAtTime(0, start).linearRampToValueAtTime(peak, start + 4)
          .setValueAtTime(peak, start + duration - 5).linearRampToValueAtTime(0, start + duration);
        clip.start(start, Math.random() * (buffer.duration - duration), duration);
      }
      music(between(5, 11));
    });

    if (car) load('car', buffer => {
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
        level.gain.value = .003;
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
        clearTimeout(next);
        for (const node of voices) node.stop();
        wind.disconnect();
        carry.disconnect();
        out.disconnect();
      },
    };
  }

  function sync() {
    if (!sound.on || !visible || tv?.state === 'sleep' || document.documentElement.classList.contains('ax-held')) {
      mix?.stop();
      mix = null;
      if (kit.ac?.state === 'running') void kit.ac.suspend().catch(() => {});
    } else if (ready && !mix && kit.ac && kit.out) {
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
  const step = (wind: number, before: number, hour: number, lights?: (t: number, front: boolean) => void) => {
    speed = wind;
    if (lights) {
      const trip = traffic();
      lights(trip.audioTime?.() ?? (now() - trip.start) * trip.rate, trip.toFront);
    }
    if (!ready) { ready = true; sync(); }
    mix?.step(before, hour);
  };
  return { step, sync };
}

// Maps sim events to sound voices.
import { approachOf } from '../sim/meteor.js';
import { TSUNAMI } from '../sim/tsunami.js';

// The voice for one sim event: [voice, numbers, seconds it lasts, loudness].
// Pure, so a test can hold it. `rate` is the play speed.
export function voiceFor(e, rate = 1) {
  const s = (v) => v / rate;
  switch (e.type) {
    case 'blast': return ['boom', { r: e.a }, 4, 1];
    case 'rod.impact': return ['boom', { r: e.a * 2 }, 4, 1];
    case 'shell.whistle': return ['whistle', { seconds: s(e.a) }, s(e.a), 0.8];
    case 'meteor.spotted': return ['roar', { seconds: s(approachOf(e.tier)), r: e.a }, s(approachOf(e.tier)), 0.9];
    case 'rod.streak': return ['roar', { seconds: s(e.a), r: 40 }, s(e.a), 1];
    case 'jet.enter': return ['jet', { seconds: s(e.a) }, s(e.a), 1];
    case 'tsunami.drawback': return ['wash', { seconds: s(TSUNAMI.low), peak: 0.35, level: 0.16 }, 4, 1];
    case 'tsunami.surge': return ['wash', { seconds: s(TSUNAMI.calm - TSUNAMI.low) * 0.6, peak: 0.18, level: 0.7 }, 8, 1];
    case 'cow.thrown': return ['moo', { up: 1.1 + Math.min(0.5, e.a / 60) }, 1, 0.5];
    default: return /\.collapsed$/.test(e.type) ? ['crumble', { knocks: 7 }, 0.8, 0.5] : null;
  }
}

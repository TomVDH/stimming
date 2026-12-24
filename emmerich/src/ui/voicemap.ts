// Maps sim events to sound voices.
import { approachOf } from '../sim/meteor.ts';
import { TSUNAMI } from '../sim/tsunami.ts';
import type { WorldEvent } from '../sim/events.ts';
import type { VoiceNumbers } from './voices.ts';

export type VoiceName = 'boom' | 'whistle' | 'roar' | 'jet' | 'wash' | 'moo' | 'crumble';
// The voice, its numbers, the seconds it lasts and its loudness.
export type VoiceCall = [VoiceName, VoiceNumbers, number, number];

// The voice for one sim event: [voice, numbers, seconds it lasts, loudness].
// Pure, so a test can hold it. `rate` is the play speed.
export function voiceFor(e: WorldEvent, rate = 1): VoiceCall | null {
  const s = (v: number) => v / rate;
  switch (e.type) {
    case 'blast': return ['boom', { r: e.a }, 4, 1];
    case 'rod.impact': return ['boom', { r: e.a * 2 }, 4, 1];
    case 'shell.whistle': return ['whistle', { seconds: s(e.a) }, s(e.a), 0.8];
    case 'meteor.spotted': return e.tier ? ['roar', { seconds: s(approachOf(e.tier)), r: e.a }, s(approachOf(e.tier)), 0.9] : null;
    case 'rod.streak': return ['roar', { seconds: s(e.a), r: 40 }, s(e.a), 1];
    case 'jet.enter': return ['jet', { seconds: s(e.a) }, s(e.a), 1];
    case 'tsunami.drawback': return ['wash', { seconds: s(TSUNAMI.low), peak: 0.35, level: 0.16 }, 4, 1];
    case 'tsunami.surge': return ['wash', { seconds: s(TSUNAMI.calm - TSUNAMI.low) * 0.6, peak: 0.18, level: 0.7 }, 8, 1];
    case 'cow.thrown': return ['moo', { up: 1.1 + Math.min(0.5, e.a / 60) }, 1, 0.5];
    default: return /\.collapsed$/.test(e.type) ? ['crumble', { knocks: 7 }, 0.8, 0.5] : null;
  }
}

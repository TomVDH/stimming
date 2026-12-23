// Star Chart's voices: one preset per body, on the shared choir (shared/space-sound.ts).
// The Sun's preset is the voice Tom set by ear (2026-11-24).
// The choir lab (lab.html) tunes presets live; the toy plays them.
import { SUN, PROGRESSIONS, fx0, fxOn } from '../../shared/space-sound.js';
import type { ChordStep, HarmonyKey, VoicePatch, VoicePreset, WaveKey } from '../../shared/space-sound.js';

// The lab and sound.ts take the engine from here too.
export * from '../../shared/space-sound.js';

const P: (o: VoicePatch) => VoicePreset = o => ({ ...SUN, ...o, oct: o.oct || SUN.oct, fx: o.fx ? fxOn(o.fx) : fx0() });
// A song from the library, with its harmony.
const song: (id: string) => { prog: ChordStep[] | null; harmony: HarmonyKey } = id => ({ prog: PROGRESSIONS[id].chords, harmony: PROGRESSIONS[id].harmony ?? 0 });
// The analog pad: raw detuned saws, a filter swell on each chord, chorus and drift.
const ANALOG: VoicePatch = { wave: 'analog', voice: 0, det: 12, res: 3, aDrift: 6, chorus: 0.5, swellA: 3, swellAmt: 0.7 };
// Glows on songs play the current chord as an arpeggio.
const ARP: VoicePatch = { glowStyle: 'arp', chord: 'current' };
// First presets (2026-11-24): giants and odd stars are synths, far and cold.
// Each star's level: NORM matches it to the Sun; gain is Tom's trim on top.
export const VOICES: Record<string, VoicePreset> = {
  sun: SUN,
  zetaoph: P({ ...song('lydian'), ...ARP, det: 12, res: 5, fmot: 0.45, voice: 0.35, vowel: 1.3, metal: 0.3, bright: 1.4, step: 9, dist: 0.5, rev: 10, mix: 1.3, width: 1.5, oct: [1, 0.6, 0.6], swR: 0.07, swD: 0.12, fx: { sweep: 0.45, screech: 0.2 }, gain: 1 }),
  regulus: P({ ...song('sus'), ...ARP, wave: 'square', voice: 0.75, vowel: 1.2, metal: 0.1, bright: 1.3, step: 6, dist: 0.1, width: 1.4, swR: 0.18, gain: 1 }),
  vega: P({ ...song('lydian'), ...ARP, wave: 'triangle', voice: 0.55, vowel: 1.25, metal: 0.3, bright: 1.25, step: 7, dist: 0.15, width: 1.3, oct: [1, 0.5, 0.4], swD: 0.15, gain: 1 }),
  sirius: P({ ...song('sus'), ...ARP, wave: 'organ', voice: 0.6, vowel: 1.2, metal: 0.08, bright: 1.25, step: 7, dist: 0.05, width: 1.2, oct: [1, 0.5, 0.5], swD: 0.15, gain: 1 }),
  procyon: P({ ...song('sus'), ...ARP, voice: 0.85, vowel: 1.1, bright: 1.1, step: 7.5, oct: [1, 0.5, 0.55], gain: 1 }),
  epseri: P({ ...song('rise'), ...ARP, voice: 0.9, vowel: 0.9, metal: 0.05, bright: 0.9, rev: 6.5, swR: 0.15, swD: 0.25, oct: [1, 0.5, 0.5], gain: 1 }),
  proxima: P({ ...song('rise'), ...ARP, wave: 'square', voice: 0.8, vowel: 0.8, bright: 0.75, step: 9, rev: 6, dist: 0.2, oct: [1, 0.5, 0.4], swR: 0.1, swD: 0.25, gain: 1 }),
  luhman: P({ ...song('ice'), ...ARP, wave: 'pulse', det: 6, res: 4, fmot: 0.35, voice: 0.4, vowel: 0.7, metal: 0.2, bright: 0.6, step: 11, dist: 0.65, rev: 11, mix: 1.5, width: 1.6, oct: [0.8, 0.5, 0.5], swR: 0.05, swD: 0.1, fx: { dark: 0.45, sweep: 0.35 }, gain: 1 }),
  wise: P({ ...song('ice'), ...ARP, glowWave: 'sine', wave: 'fm', res: 3, fmot: 0.3, voice: 0.3, vowel: 0.6, metal: 0.25, bright: 0.5, step: 13, dist: 0.85, rev: 13, mix: 1.7, width: 1.8, oct: [0.7, 0.5, 0.6], swR: 0.04, swD: 0.08, fx: { dark: 0.6, echo: 0.5, sweep: 0.3 }, gain: 1 }),
  ttauri: P({ ...song('sus'), ...ARP, wave: 'pulse', det: 9, res: 3, fmot: 0.4, voice: 0.45, vowel: 0.9, metal: 0.12, bright: 0.85, step: 9, dist: 0.55, rev: 10, mix: 1.4, width: 1.7, swR: 0.2, swD: 0.3, fx: { sweep: 0.3, echo: 0.35 }, gain: 1 }),
  arcturus: P({ ...song('ominous'), ...ARP, ...ANALOG, glowWave: 'sawtooth', det: 7, fmot: 0.25, vowel: 0.85, bright: 0.8, step: 10, rev: 10, width: 1.3, oct: [1, 0.6, 0.8], swR: 0.08, gain: 1 }),
  rigel: P({ ...song('descent'), ...ARP, ...ANALOG, glowWave: 'sawtooth', det: 8, res: 5, fmot: 0.3, vowel: 1.3, metal: 0.18, bright: 1.3, step: 10, dist: 0.3, rev: 10, mix: 1.2, width: 1.6, oct: [1, 0.6, 0.8], swR: 0.08, gain: 1 }),
  // Betelgeuse: Tom's standard choir, set by ear in the lab (2026-11-24).
  betelgeuse: P({ harmony: 3, glowWave: 'sawtooth', chord: 'minor', det: 10, res: 5.5, fmot: 0.35, voice: 0.5, vowel: 0.75, metal: 0.2, bright: 0.7, step: 12, dist: 0.35, rev: 11, mix: 1.2, width: 1.6, oct: [0.9, 0.7, 1], swR: 0.05, swD: 0.3, fx: { dark: 0.25 }, gain: 1 }),
  vycma: P({ ...song('descent'), ...ARP, ...ANALOG, glowWave: 'sawtooth', det: 14, res: 6, fmot: 0.5, vowel: 0.65, metal: 0.15, bright: 0.6, step: 14, dist: 0.7, rev: 12, mix: 1.5, width: 1.8, oct: [0.8, 0.7, 1], swR: 0.04, swD: 0.25, fx: { dark: 0.4, echo: 0.4 }, gain: 1 }),
  siriusb: P({ ...song('overtones'), ...ARP, glowWave: 'sine', wave: 'fm', res: 5, fmot: 0.3, voice: 0.2, vowel: 1.3, metal: 0.55, bright: 1.3, step: 9, dist: 0.6, rev: 10, mix: 1.5, width: 1.5, oct: [1, 0.4, 0.15], swR: 0.1, swD: 0.1, fx: { machine: 0.4, echo: 0.4 }, gain: 1 }),
  // WR 124: a Wolf-Rayet star, very hot, in a fast wind and a big pink shell of shed gas (M1-67).
  // A bright, airy, very wide choir: a slow phaser for the wind, long echoes for the shell.
  wr124: P({ ...song('lydian'), ...ARP, voice: 0.7, vowel: 1.35, metal: 0.1, bright: 1.45, step: 9, dist: 0.45, rev: 12, mix: 1.5, width: 2, oct: [1, 0.6, 0.5], swR: 0.09, swD: 0.22, fx: { sweep: 0.5, echo: 0.3 }, gain: 1 }),
  // S5-HVS1: an A star that Sagittarius A* threw out of the galaxy at 1,755 km/s, with a long pale wake.
  // A bright, glassy voice that lifts away; changed notes glide, the melody is quick, a long echo trails.
  s5hvs1: P({ ...song('rise'), ...ARP, wave: 'triangle', move: 'glide', voice: 0.5, vowel: 1.3, metal: 0.2, bright: 1.4, step: 5, dist: 0.6, rev: 12, mix: 1.5, width: 1.9, oct: [1, 0.5, 0.4], swR: 0.1, swD: 0.12, glowWave: 'sine', fx: { sweep: 0.25, echo: 0.55 }, gain: 1 }),
  // Beta Lyrae: a blue-white giant pours gas onto a partner hidden in a disc; they eclipse each 112 s.
  // Two chords trade places for the pair; notes and melody glide like the stream; the choir dims once per orbit.
  betalyr: P({ ...song('lydian'), ...ARP, swTurn: true, move: 'glide', melody: 'glide', voice: 0.75, vowel: 1.2, metal: 0.2, bright: 1.3, step: 10, dist: 0.35, rev: 11, mix: 1.3, width: 1.7, oct: [1, 0.6, 0.6], swR: 1 / 112, swD: 0.35, fx: { sweep: 0.3, echo: 0.3 }, gain: 1 }),
  // Fomalhaut: a white star in a narrow ring of icy dust; the ringed model's voice, moved whole (Tom).
  // A warm choir, dimmed; a phaser and a quicker swell for the belt's clumps; a little icy metal.
  fomalhaut: P({ ...song('rise'), ...ARP, voice: 0.8, vowel: 0.85, metal: 0.15, bright: 0.75, step: 9, dist: 0.4, rev: 11, mix: 1.4, width: 1.8, oct: [1, 0.6, 0.6], swR: 0.15, swD: 0.3, fx: { sweep: 0.5, echo: 0.35 }, gain: 1 }),
  // The Thorne–Żytkow object: a red supergiant with a neutron star in its core (1977 prediction).
  // It starts from the quasar's sound (Tom's reference): darker and heavier for the giant,
  // a metal ring for the core, and a slow swell for its faint pulse.
  tzo: P({ ...song('ominous'), ...ARP, ...ANALOG, wave: 'pulse', det: 12, res: 5, fmot: 0.45, aDrift: 8, metal: 0.3, bright: 0.75, step: 13, dist: 0.6, rev: 13, mix: 1.7, width: 1.8, oct: [0.8, 0.7, 1], swR: 0.08, swD: 0.3, glowWave: 'sawtooth', fx: { radio: 0.25, machine: 0.3, dark: 0.3, echo: 0.35 }, gain: 1 }),
  // The holes and the quasar: far, cold and slow (2026-11-24). Taps never fire on them.
  // Cygnus X-1: a black hole fed by a blue supergiant; X-ray hot. Glassy FM overtones.
  cygx1: P({ ...song('overtones'), ...ARP, wave: 'fm', voice: 0.1, det: 8, res: 6, fmot: 0.4, metal: 0.35, bright: 1.1, step: 10, dist: 0.75, rev: 13, mix: 1.7, width: 1.8, oct: [0.9, 0.7, 0.8], swR: 0.05, swD: 0.12, glowWave: 'sine', fx: { sweep: 0.35, dark: 0.3, echo: 0.35 }, gain: 1 }),
  // Sagittarius A*: the hole at the centre of our galaxy. The deepest, slowest pad.
  sgra: P({ ...song('phrygian'), ...ARP, ...ANALOG, det: 14, res: 5, fmot: 0.5, bright: 0.5, step: 16, dist: 0.85, rev: 14, mix: 1.8, width: 1.9, oct: [0.6, 0.8, 1.1], swR: 0.03, swD: 0.2, glowWave: 'sawtooth', fx: { dark: 0.5, echo: 0.45 }, gain: 1 }),
  // 3C 273: the first quasar, radio-loud and billions of light years away. A far transmission.
  qso: P({ ...song('sus'), ...ARP, ...ANALOG, wave: 'pulse', det: 10, res: 4, fmot: 0.45, bright: 1.3, step: 11, dist: 0.95, rev: 14, mix: 1.9, width: 1.9, oct: [1, 0.7, 0.8], swR: 0.04, swD: 0.15, glowWave: 'sine', fx: { radio: 0.35, sweep: 0.3, echo: 0.4 }, gain: 1 }),
  // The Vela pulsar, nearer the quasar (Tom, 2026-11-24: less uncomfortable): the quasar's detuned pulse pad,
  // a trace of metal and machine for the neutron star, no screech, more body in the middle and low singers.
  // Tom set it in the lab (2026-11-24): up 11 semitones to G♯5, voice drift 19 cents, filter swell 0.75.
  neutron: P({ ...song('overtones'), ...ARP, ...ANALOG, key: 11, aDrift: 19, swellAmt: 0.75, wob: 1, blastWave: 'square', glowWave: 'sine', wave: 'pulse', det: 10, res: 4, fmot: 0.45, metal: 0.25, bright: 1.2, step: 7, dist: 0.85, rev: 13, mix: 1.8, width: 1.8, oct: [1, 0.6, 0.5], swR: 0.04, swD: 0.1, fx: { radio: 0.3, sweep: 0.3, echo: 0.4, machine: 0.2 }, gain: 1 }),
};
// Normalization: each star's level against the Sun, measured offline.
// K-weighted as in ITU-R BS.1770, at 44.1 kHz, swell off, a fixed seed, 6 to 22 s of a 22 s render.
// All 51 bodies carry measured values (2026-11-24 and 2026-11-26).
// Every body but the Sun and 3C 273 carries a value measured on 2026-12-20, with its new voice.
// The lab's Normalize every star measures them again and writes this table out.
// Checked on 2026-12-20 three more ways: a 48 s render, the loudest 0.4 s moments, an ear-weighted pass.
// Each agrees with this table within 1.5 dB.
// The lab now measures 48 s and takes the loudest 30 percent of its 3 s windows.
export const NORM: Record<string, number> = {
  sun: 1,
  zetaoph: 0.81,
  regulus: 1.04,
  vega: 1.27,
  sirius: 2.28,
  procyon: 1.25,
  epseri: 1.04,
  proxima: 1.31,
  luhman: 0.41,
  wise: 0.25,
  ttauri: 0.53,
  fomalhaut: 0.78,
  arcturus: 0.89,
  betalyr: 1.03,
  rigel: 0.67,
  betelgeuse: 1.33,
  vycma: 0.62,
  wr124: 0.61,
  siriusb: 0.87,
  neutron: 0.08,
  tzo: 0.21,
  cygx1: 0.4,
  sgra: 0.21,
  qso: 0.08,
  s5hvs1: 0.36,
  st218: 0.5,
  wohg64: 0.29,
  quasi: 0.16,
  wr140: 0.36,
  vfts352: 0.4,
  xxtri: 0.88,
  epsaur: 0.75,
  mothra: 0.32,
  earendel: 0.26,
  etacar: 0.4,
  v838: 0.34,
  uhz1: 0.21,
  momz14: 0.22,
  eincross: 0.12,
  polaris: 2.2,
  hubblev1: 0.76,
  gaiabh1: 1.56,
  przyb: 2.71,
  rlep: 0.3,
  ring: 0.48,
  crab: 0.09,
  magnetar: 0.12,
  mira: 0.96,
  powehi: 0.42,
  gargantua: 0.18,
  j1407: 0.41,
};
// Tap normalization: each star's blast and glow against the Sun's, measured the same way.
// K-weighted, blast and glow on the star's key and first chord, 0.1 to 14 s.
export const TAPNORM: Record<string, number> = {
  sun: 1,
  zetaoph: 1.08,
  regulus: 1.05,
  vega: 1.1,
  s5hvs1: 0.98,
  sirius: 1.04,
  procyon: 1.08,
  epseri: 1.0,
  proxima: 0.98,
  luhman: 0.99,
  wise: 0.99,
  ttauri: 1.08,
  fomalhaut: 1.0,
  arcturus: 1.24,
  betalyr: 1.06,
  rigel: 1.24,
  betelgeuse: 1.24,
  vycma: 1.34,
  wr124: 1.07,
  siriusb: 0.99,
  neutron: 1.11,
  tzo: 1.34,
  cygx1: 0.99,
  sgra: 1.41,
  qso: 1.2,
  st218: 1.34,
  wohg64: 1.34,
  quasi: 1.34,
  wr140: 1.07,
  vfts352: 1.06,
  xxtri: 1.24,
  epsaur: 1.24,
  mothra: 1.05,
  earendel: 1.07,
  etacar: 1.24,
  v838: 1.24,
  uhz1: 1.07,
  momz14: 1.07,
  eincross: 1.2,
  polaris: 1.08,
  hubblev1: 1.08,
  gaiabh1: 1.0,
  przyb: 1.08,
  rlep: 1.34,
  ring: 0.99,
  crab: 1.11,
  magnetar: 1.11,
  mira: 1.24,
  powehi: 1.41,
  gargantua: 1.41,
  j1407: 1.0,
};
// Glow trim: the glow lifts each star's mix by 1.5 dB at most.
// K-weighted, glow alone in the star's choir and room, 2 s windows.
// A star under 1.5 dB keeps 1: the trim never makes a glow louder.
export const GLOWNORM: Record<string, number> = {
  zetaoph: 0.84,
  regulus: 0.78,
  vega: 0.95,
  epseri: 0.9,
  proxima: 0.92,
  wr124: 0.95,
  betalyr: 0.82,
  fomalhaut: 0.68,
  cygx1: 0.67,
  mothra: 0.84,
  etacar: 0.88,
  uhz1: 0.62,
  momz14: 0.46,
  hubblev1: 0.58,
  ring: 0.4,
};
// The new spin (Tom, 2026-12-20: "a completely new spin on all objects; start with the first 5").
// Each body takes a film instrument, the Score voicing and a riff of its own.
// Tom, 2026-12-20: a riff is five or six notes that make sense as a melody; the choir replays it slowly.
// No slowed choir on these: seven notes with it made 250 oscillators, and the sound crackled.
// SPIN lists the bodies that have it; the lab marks them.
// 3C 273 keeps its old voice (Tom, 2026-12-20: "old 3c273 was better").
const FIRST = ['zetaoph', 'vega', 'betelgeuse', 'sgra', 'sirius', 'arcturus', 'rigel', 'proxima', 'luhman'];
// Every body but the Sun and 3C 273 has the new spin (Tom, 2026-12-20: "push through all of them").
export const SPIN = [...FIRST, 'regulus', 'procyon', 'przyb', 'epseri', 's5hvs1', 'fomalhaut', 'j1407', 'gaiabh1', 'wise', 'ttauri', 'polaris', 'hubblev1', 'xxtri', 'betalyr', 'vfts352', 'mira', 'epsaur', 'rlep', 'vycma', 'wohg64', 'st218', 'wr124', 'wr140', 'etacar', 'quasi', 'tzo', 'siriusb', 'neutron', 'magnetar', 'crab', 'ring', 'cygx1', 'powehi', 'gargantua', 'v838', 'mothra', 'earendel', 'uhz1', 'momz14', 'eincross'];
// The voices these bodies had before, with their measured levels; the lab loads them.
const PREV_NORM: Record<string, number> = { zetaoph: 0.76, vega: 0.81, betelgeuse: 0.55, sgra: 0.16, sirius: 0.51, arcturus: 0.82, rigel: 0.68, proxima: 0.49, luhman: 0.21 };
export const PREV: Record<string, VoicePreset> = Object.fromEntries(FIRST.map(id => [id, { ...VOICES[id], norm: PREV_NORM[id] }]));
// A preset from a relative's: its sound, with changes; fx lists only the effects to turn on.
const from = (id: string, o: VoicePatch = {}): VoicePreset => ({ ...VOICES[id], ...o, oct: o.oct || VOICES[id].oct, fx: o.fx ? fxOn(o.fx) : VOICES[id].fx });
// Presets for the newer bodies, each shaped from a relative.
Object.assign(VOICES, {
  // Stephenson 2-18: the largest known star, thick dust. VY CMa's pad, deeper, farther and wider.
  st218: from('vycma', { ...song('rain'), wave: 'strings', melody: 'off', step: 16, dist: 0.8, rev: 13, mix: 1.6, width: 1.95, bright: 0.5, swR: 0.05 }),
  // WOH G64: a red supergiant in an egg of glow and a dust torus. VY CMa's pad, an ominous song.
  wohg64: from('vycma', { ...song('ominous'), bright: 0.6, metal: 0.1, swR: 0.06, swD: 0.3 }),
  // The quasi-star: a black hole feeds inside a giant envelope. The Thorne-Zytkow voice, darker.
  quasi: from('tzo', { ...song('phrygian'), bright: 0.6, metal: 0.35, step: 15, rev: 14, mix: 1.8 }),
  // WR 140: a Wolf-Rayet pair puffing nested dust shells. WR 124's wide choir; a deeper, slower swell.
  wr140: from('wr124', { ...song('tide'), move: 'glide', swR: 0.05, swD: 0.32, rev: 13, mix: 1.6 }),
  // VFTS 352: two hot O stars whose envelopes touch. Beta Lyrae's gliding choir, brighter, no orbit swell.
  vfts352: from('betalyr', { ...song('sus'), swTurn: false, bright: 1.45, metal: 0.15, swR: 0.14 }),
  // XX Trianguli: an orange giant blotched with giant spots. Arcturus's pad on a warmer song.
  xxtri: from('arcturus', { ...song('rise'), bright: 0.85, swD: 0.3 }),
  // Epsilon Aurigae: an F supergiant a dark disc crosses for two years. Rigel's pad, a held, dimming song.
  epsaur: from('rigel', { ...song('sus'), bright: 1, swR: 0.04, swD: 0.38 }),
  // Mothra: a lensed pair of stars, very far away. S5-HVS1's glassy voice, faint and distant.
  mothra: from('s5hvs1', { ...song('far'), dist: 0.95, rev: 14, mix: 1.8, width: 1.9, bright: 1.1 }),
  // V838 Monocerotis: Betelgeuse's pad, far and wide, a long tail of echoes.
  v838: from('betelgeuse', { ...song('far'), ...ARP, wave: 'bell', voice: 0.3, dist: 0.95, rev: 18, mix: 2.1, width: 2, bright: 0.95, fx: { echo: 0.7 } }),
  // Eta Carinae: Rigel's pad, low, wide and stormy.
  etacar: from('rigel', { ...song('storm'), wave: 'cs80', dist: 0.9, rev: 14, mix: 1.7, width: 1.8, bright: 1.15, det: 14 }),
  // Earendel: the farthest single star seen, on a lensed arc. An airy, far choir.
  earendel: from('wr124', { ...song('frontier'), wave: 'strings', voice: 0.4, dist: 1, rev: 15, mix: 1.9, bright: 1.35 }),
  // UHZ1 and MoM-z14: far galaxies. Earendel's airy choir, lower, farther and darker.
  uhz1: from('wr124', { ...song('abyss'), voice: 0.3, dist: 1, rev: 16, mix: 2, bright: 0.9 }),
  eincross: from('qso', { ...song('tide'), melody: 'arp', dist: 1, rev: 15, mix: 1.9, bright: 0.9 }),
  momz14: from('wr124', { ...song('rain'), voice: 0.25, dist: 1, rev: 17, mix: 2.1, bright: 0.7 }),
  // Powehi (M87*): the first black hole imaged. Sagittarius A*'s deep pad, slower and darker.
  powehi: from('sgra', { ...song('abyss'), step: 18, rev: 15, bright: 0.45, det: 16 }),
  // Gargantua: a film's black hole. Sagittarius A*'s pad, wide and slow.
  gargantua: from('sgra', { ...song('descent'), wave: 'organ', voice: 0.5, step: 16, rev: 16, bright: 0.5, det: 12 }),
  // Mira: a red giant that swells and fades on a slow beat. Betelgeuse's pad, a deeper, slower swell.
  mira: from('betelgeuse', { ...song('overtones'), ...ARP, wave: 'strings', swR: 0.05, swD: 0.38 }),
  // The Ring Nebula: a white dwarf in its glowing shell. Sirius B's choir, wider and farther.
  ring: from('siriusb', { ...song('far'), wave: 'bell', dist: 0.9, rev: 14, mix: 1.8, width: 1.8 }),
  // The Crab Nebula: the pulsar of 1054 in its glowing cage. The pulsar's choir, wider and farther.
  crab: from('neutron', { ...song('beat'), dist: 0.95, rev: 14, mix: 1.9, width: 1.9 }),
  // SGR 1806-20: a magnetar, its field wound tight. The pulsar's choir, lower and darker, slower.
  magnetar: from('neutron', { ...song('storm'), bright: 0.8, metal: 0.4, step: 10, swR: 0.03 }),
  // Polaris: the North Star, beating every four days. Procyon's pad, lower, on a quicker swell.
  polaris: from('procyon', { ...song('frontier'), wave: 'strings', swR: 0.1, swD: 0.3 }),
  // Hubble V1: Polaris's swell, deeper and farther.
  hubblev1: from('procyon', { ...song('far'), wave: 'triangle', swR: 0.12, swD: 0.34, dist: 0.9, rev: 13 }),
  // Gaia BH1: the Sun's choir, darker, with a hole beside it.
  gaiabh1: from('sun', { ...song('ice'), ...ARP, bright: 0.8, det: 12, rev: 12 }),
  // Przybylski's star: Procyon's pad, brighter and odder.
  przyb: from('procyon', { ...song('lydian'), wave: 'bell', voice: 0.3, bright: 1.25, det: 14 }),
  // R Leporis: a crimson carbon star in its soot. VY CMa's pad, darker, on a slow swell.
  rlep: from('vycma', { ...song('rain'), wave: 'cs80', vib: 6, bright: 0.5, swR: 0.04, swD: 0.36 }),
  // Zeta Ophiuchi: a hot blue runaway. A brass choir on Frontier; its riff leaps a fifth, climbs and comes back.
  zetaoph: from('zetaoph', { ...song('frontier'), wave: 'cs80', voicing: 'score', melody: 'motif', leadLvl: 2.2, motif: [7, 12, 14, 12, 9, 7], step: 10, vib: 5, voice: 0.5, metal: 0.1, fx: { sweep: 0.3 }, slowed: false }),
  // Vega: a white star. A flute choir on Lydian float; a five-note riff on tones both chords share.
  // Tom, 2026-12-20: the bell and the raised fourth were discordant.
  vega: from('vega', { ...song('lydian'), wave: 'triangle', voicing: 'score', melody: 'motif', leadLvl: 2.2, motif: [4, 9, 7, 2, 4], step: 10, voice: 0.55, metal: 0, slowed: false }),
  // Betelgeuse: a red supergiant. A low string choir on Rain city; its riff rises a minor sixth and falls back.
  betelgeuse: from('betelgeuse', { ...song('rain'), ...ARP, wave: 'strings', voicing: 'score', melody: 'motif', leadLvl: 2.2, motif: [0, 3, 7, 8, 7, 3], step: 14, vib: 7, leadOct: -1, voice: 0.6, fx: { dark: 0.2 }, slowed: false }),
  // Sagittarius A*: an organ choir on Abyss; five low notes that lean on the half step and sink.
  sgra: from('sgra', { ...song('abyss'), wave: 'organ', voice: 0.5, voicing: 'score', melody: 'motif', leadLvl: 2.2, motif: [0, 1, 0, -2, -5], step: 18, leadOct: -1, chorus: 0.3, fx: { dark: 0.4, echo: 0.5 }, slowed: false }),
  // The second five (Tom, 2026-12-20: "Yes, next five"). Each riff stays on tones its chords share.
  // Sirius: a string choir on Suspended drift; five notes round the fifth.
  sirius: from('sirius', { ...song('sus'), wave: 'strings', voicing: 'score', melody: 'motif', leadLvl: 2.2, motif: [7, 9, 7, 2, 0], step: 9, voice: 0.5, metal: 0, det: 8, slowed: false }),
  // Arcturus: a warm brass choir on Ominous minor; six notes up the minor chord and down.
  arcturus: from('arcturus', { ...song('ominous'), wave: 'cs80', voicing: 'score', melody: 'motif', leadLvl: 2.2, motif: [0, 3, 7, 5, 3, 0], step: 12, voice: 0.5, vib: 4, slowed: false }),
  // Rigel: a bright organ choir on Dark descent; five notes that step down from the fifth.
  rigel: from('rigel', { ...song('descent'), wave: 'organ', voicing: 'score', melody: 'motif', leadLvl: 2.2, motif: [0, 7, 5, 3, 2], step: 11, voice: 0.5, metal: 0, slowed: false }),
  // Proxima: a small synth choir on Slow rise; five notes that fall and turn.
  proxima: from('proxima', { ...song('rise'), wave: 'pulse', voicing: 'score', melody: 'motif', leadLvl: 2.2, motif: [7, 4, 2, 0, 2], step: 8, voice: 0.5, det: 8, slowed: false }),
  // Luhman 16: a hollow reed choir on Ice; five low notes round the key note.
  luhman: from('luhman', { ...song('ice'), wave: 'square', voicing: 'score', melody: 'motif', leadLvl: 2.2, motif: [0, 3, 0, -2, 0], step: 14, voice: 0.5, metal: 0, slowed: false, fx: { dark: 0.45 } }),
  // J1407b: shares Fomalhaut's warm ringed choir.
  j1407: from('fomalhaut', { ...song('tide'), wave: 'pulse', det: 8, voice: 0.6 }),
});
// The rest of the bodies: the voice each had, then its new spin.
const PREV_NORM2: Record<string, number> = { regulus: 0.75, procyon: 0.94, przyb: 0.82, epseri: 1.05, s5hvs1: 0.2, fomalhaut: 0.41, j1407: 0.23, gaiabh1: 0.76, wise: 0.18, ttauri: 0.28, polaris: 1.25, hubblev1: 0.39, xxtri: 0.72, betalyr: 0.45, vfts352: 0.38, mira: 0.49, epsaur: 0.62, rlep: 0.13, vycma: 0.27, wohg64: 0.27, st218: 0.23, wr124: 0.31, wr140: 0.24, etacar: 0.18, quasi: 0.13, tzo: 0.12, siriusb: 0.5, neutron: 0.05, magnetar: 0.05, crab: 0.05, ring: 0.26, cygx1: 0.26, powehi: 0.16, gargantua: 0.1, v838: 0.12, mothra: 0.21, earendel: 0.22, uhz1: 0.17, momz14: 0.16, eincross: 0.08 };
for (const id in PREV_NORM2) PREV[id] = { ...VOICES[id], norm: PREV_NORM2[id] };
// A body's own voice with the spin: a harmonic instrument, the Score voicing, a riff, no slowed choir.
// Ring metal stays at 0.15 or less: more of it is discordant under seven notes.
const spin = (id: string, wave: WaveKey, motif: number[], step: number, o: VoicePatch = {}): VoicePreset => from(id, { wave, voicing: 'score', melody: 'motif', leadLvl: 2.2, motif, step, voice: 0.5, leadOct: 0, slowed: false, metal: Math.min(VOICES[id].metal, 0.15), ...o });
Object.assign(VOICES, {
  // regulus: a bright brass choir.
  regulus: spin('regulus', 'cs80', [0, 7, 9, 7, 2], 8),
  // procyon: a flute choir.
  procyon: spin('procyon', 'triangle', [2, 7, 9, 7, 0, 2], 9),
  // przyb: a string choir; the bell is out.
  przyb: spin('przyb', 'strings', [9, 7, 4, 2, 4], 10),
  // epseri: a warm brass choir.
  epseri: spin('epseri', 'cs80', [0, 4, 7, 9, 7], 9),
  // s5hvs1: a flute choir, quick.
  s5hvs1: spin('s5hvs1', 'triangle', [4, 7, 9, 14, 12], 6),
  // fomalhaut: a string choir.
  fomalhaut: spin('fomalhaut', 'strings', [9, 7, 4, 2, 0], 10),
  // j1407: a synth choir.
  j1407: spin('j1407', 'pulse', [7, 4, 0, 9, 7], 10),
  // gaiabh1: the plain choir.
  gaiabh1: spin('gaiabh1', 'sawtooth', [0, 3, 2, 0, -2], 12),
  // wise: a low flute choir.
  wise: spin('wise', 'triangle', [0, -2, 0, 3, 0], 16, { leadOct: -1 }),
  // ttauri: a synth choir.
  ttauri: spin('ttauri', 'pulse', [0, 2, 7, 2, 0, -5], 9),
  // polaris: a string choir.
  polaris: spin('polaris', 'strings', [0, 7, 9, 7, 4, 2], 10),
  // hubblev1: a flute choir.
  hubblev1: spin('hubblev1', 'triangle', [2, 7, 9, 7, 2], 12),
  // xxtri: a brass choir.
  xxtri: spin('xxtri', 'cs80', [2, 4, 7, 4, 2, 0], 10),
  // betalyr: a string choir.
  betalyr: spin('betalyr', 'strings', [2, 4, 9, 7, 4], 10),
  // vfts352: a bright organ choir.
  vfts352: spin('vfts352', 'organ', [7, 2, 0, 2, 7, 9], 9),
  // mira: a string choir on pure fifths.
  mira: spin('mira', 'strings', [0, 7, 12, 7, 0], 14),
  // epsaur: an organ choir.
  epsaur: spin('epsaur', 'organ', [0, -5, 0, 2, 7], 13),
  // rlep: a dark brass choir.
  rlep: spin('rlep', 'cs80', [0, 3, 5, 3, 2, 0], 13, { leadOct: -1 }),
  // vycma: a low string choir.
  vycma: spin('vycma', 'strings', [0, 3, 2, 0, -5], 14, { leadOct: -1 }),
  // wohg64: a dark organ choir.
  wohg64: spin('wohg64', 'organ', [7, 5, 3, 0, 3], 14, { leadOct: -1 }),
  // st218: the lowest string choir.
  st218: spin('st218', 'strings', [0, 2, 3, 7, 5, 3], 16, { leadOct: -1 }),
  // wr124: the airy choir.
  wr124: spin('wr124', 'sawtooth', [9, 4, 7, 2, 4, 9], 9),
  // wr140: a flute choir.
  wr140: spin('wr140', 'triangle', [0, 4, 7, 9, 7, 4], 10),
  // etacar: a brass choir.
  etacar: spin('etacar', 'cs80', [0, 3, 7, 3, 0, -5], 9),
  // quasi: an organ choir on the half step.
  quasi: spin('quasi', 'organ', [0, 1, 0, -5, -2, 0], 15, { leadOct: -1 }),
  // tzo: a dark synth choir.
  tzo: spin('tzo', 'pulse', [0, 3, 5, 7, 3], 13, { leadOct: -1 }),
  // siriusb: a flute choir on pure fifths; the FM is out.
  siriusb: spin('siriusb', 'triangle', [12, 7, 0, 7, 12], 9),
  // neutron: its synth choir on pure fifths.
  neutron: spin('neutron', 'pulse', [12, 7, 12, 0, 7], 7),
  // magnetar: a reed choir.
  magnetar: spin('magnetar', 'square', [0, 3, 0, 7, 3], 10),
  // crab: a synth choir.
  crab: spin('crab', 'pulse', [0, 7, 5, 3, 0], 8),
  // ring: a flute choir; the bell is out.
  ring: spin('ring', 'triangle', [9, 7, 2, 0, 2, 7], 12),
  // cygx1: a reed choir; the FM is out.
  cygx1: spin('cygx1', 'square', [0, 7, 4, 7, 12], 10),
  // powehi: a low string choir.
  powehi: spin('powehi', 'strings', [0, -5, 0, 1, 0], 18, { leadOct: -1 }),
  // gargantua: an organ choir.
  gargantua: spin('gargantua', 'organ', [0, 3, 7, 5, 2, 0], 16, { leadOct: -1 }),
  // v838: a string choir; the bell is out.
  v838: spin('v838', 'strings', [0, 2, 7, 9, 2], 14),
  // mothra: a flute choir.
  mothra: spin('mothra', 'triangle', [7, 9, 7, 2, 0, 2], 12),
  // earendel: the plain choir, far.
  earendel: spin('earendel', 'sawtooth', [9, 7, 4, 7, 2], 14),
  // uhz1: a dark brass choir.
  uhz1: spin('uhz1', 'cs80', [0, 1, 0, -2, 0, -5], 16),
  // momz14: a synth choir.
  momz14: spin('momz14', 'pulse', [0, 3, 7, 5, 3], 16),
  // eincross: a reed choir.
  eincross: spin('eincross', 'square', [7, 4, 7, 9, 4, 0], 10),
});
for (const id in VOICES) VOICES[id] = { ...VOICES[id], norm: NORM[id] ?? 1, tapNorm: TAPNORM[id] ?? 1, glowNorm: GLOWNORM[id] ?? 1 };
export const preset: (band: string) => VoicePreset = band => VOICES[band] || SUN;

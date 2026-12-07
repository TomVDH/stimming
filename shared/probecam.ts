// Probe cameras: the looks of the space probes' cameras, as data.
// Plan: docs/plans/probe-optics.md.
// probecam-tsl.ts draws them on WebGPURenderer.
// A GLSL twin for raw WebGL2 reads the same table.
// probeUniforms() turns a look and the Dev knobs into the shader's numbers.
// Both paths read it, so both get the same numbers.

export type Vec3 = [number, number, number];

export type ProbeLook = {
  id: string;
  // The filter's name: its probe or its camera.
  name: string;
  kind: 'film' | 'tube' | 'spin' | 'ccd';
  // Lines across the square frame.
  lines: number;
  // Bits per pixel; 0 is an analogue signal.
  bits: number;
  // Scales the light before the curve.
  gain: number;
  // The weights of the toy's linear RGB for each filter: red, green and blue out.
  bands: [Vec3, Vec3, Vec3];
  // The clear filter's weights.
  clear: Vec3;
  // 0 is the clear filter in grey; 1 is the three-filter colour.
  colour: number;
  // Each colour frame's shift, in sensor pixels: red x, y, blue x, y.
  register: [number, number, number, number];
  // How much the frame darkens toward its corners.
  shade: number;
  // Barrel distortion at the frame's edge, as a share of the radius.
  warp: number;
  // Random noise, in counts of an 8-bit frame.
  noise: number;
  // Coherent noise from the tube's electronics, in counts.
  coherent: number;
  // The share of lines with a zero-filled segment.
  lost: number;
  // The residual image of bright areas: its weight.
  ghost: number;
  // How long the residual image takes to fade, in seconds.
  fade: number;
  // The marks on the frame; 'reseau' is Voyager's grid of 202 dots.
  marks: 'none' | 'reseau';
  // Seconds between exposures: with Animate on, noise and lost lines change once per exposure.
  expo: number;
  // The camera's frame rate: the image updates no faster (Tom, 2026-12-06).
  fps: number;
};

// Voyager 1 and 2 ISS: selenium-sulfur vidicons, 800 x 800, 8 bits.
// No red filter: orange, green and violet make the colour.
// Sources: pds-rings.seti.org/voyager/iss/inst_cat_wa2.html; VICAR RESLOC help.
const VOYAGER: ProbeLook = {
  id: 'voyager', name: 'Voyager ISS', kind: 'tube',
  lines: 800, bits: 8, gain: 1.45,
  // Orange 615 nm, green 585 nm, violet 400 nm.
  bands: [[0.85, 0.15, 0], [0.45, 0.55, 0], [0.06, 0.04, 0.9]],
  // The selenium-sulfur tube sees blue and green best.
  clear: [0.2, 0.5, 0.3],
  colour: 1,
  register: [1.4, 0.6, -1.1, -0.8],
  shade: 0.14, warp: 0.012,
  noise: 1.4, coherent: 0.8,
  lost: 0.004, ghost: 0.35, fade: 0.6,
  marks: 'reseau', expo: 0.5,
  // Tom, 2026-12-06: "voyager for isntance is at 18 fps".
  fps: 18,
};

export const PROBE_LOOKS: ProbeLook[] = [VOYAGER];

// The Dev knobs: 1 keeps the look's own value; 0 lines or bits keeps the look's.
// Lost lines and animation start off (Tom, 2026-12-06): each is a slider.
export type ProbeKnobs = Record<string, number>;

// The numbers the shader takes.
export type ProbeNumbers = {
  lines: number; levels: number; gain: number; colour: number;
  bandR: Vec3; bandG: Vec3; bandB: Vec3; clear: Vec3;
  register: [number, number, number, number];
  shade: number; warp: number; noise: number; coherent: number;
  lost: number; ghost: number; fade: number; marks: number; expo: number; animate: number; fps: number;
  mix: number; frame: number;
};

const k = (o: ProbeKnobs, key: string, d = 1) => o[key] ?? d;

export function probeUniforms(look: ProbeLook, o: ProbeKnobs): ProbeNumbers {
  const reg = k(o, 'register');
  const bits = k(o, 'bits', 0) || look.bits;
  return {
    lines: Math.round(k(o, 'lines', 0) || look.lines),
    // 0 levels: an analogue signal, no steps.
    levels: bits > 0 ? 2 ** bits - 1 : 0,
    gain: look.gain * k(o, 'gain'),
    colour: look.colour * k(o, 'colour'),
    bandR: look.bands[0], bandG: look.bands[1], bandB: look.bands[2], clear: look.clear,
    register: look.register.map(v => v * reg) as [number, number, number, number],
    shade: look.shade * k(o, 'shade'),
    warp: look.warp * k(o, 'warp'),
    noise: look.noise * k(o, 'noise'),
    coherent: look.coherent * k(o, 'noise'),
    lost: look.lost * k(o, 'lost', 0),
    ghost: look.ghost * k(o, 'ghost'),
    fade: look.fade,
    marks: (look.marks === 'reseau' ? 1 : 0) * k(o, 'marks'),
    expo: look.expo * k(o, 'expo'),
    animate: k(o, 'animate', 0),
    fps: k(o, 'fps', 0) || look.fps,
    mix: k(o, 'mix'),
    frame: k(o, 'frame', 0),
  };
}

export const probeLook = (id: string): ProbeLook | undefined => PROBE_LOOKS.find(l => l.id === id);

// The Dev export: the look with the knobs folded in, ready to paste as new defaults.
// view keeps the knobs that are not part of a look: mix, frame and the marks' weight.
export function probeExport(look: ProbeLook, o: ProbeKnobs) {
  const n = probeUniforms(look, o);
  const r = (v: number) => Math.round(v * 1e4) / 1e4;
  const folded: ProbeLook = {
    ...look,
    lines: n.lines, bits: Math.round(Math.log2(n.levels + 1)), gain: r(n.gain), colour: r(n.colour),
    register: n.register.map(r) as ProbeLook['register'],
    shade: r(n.shade), warp: r(n.warp), noise: r(n.noise), coherent: r(n.coherent),
    lost: r(n.lost), ghost: r(n.ghost), expo: r(n.expo), fps: n.fps,
  };
  return { camera: look.id, look: folded, view: { mix: n.mix, frame: n.frame, marks: n.marks, animate: n.animate }, knobs: { ...o } };
}

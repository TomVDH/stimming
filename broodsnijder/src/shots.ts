/* ---------- shots ---------- */
// Each shot drifts from one eye point to another, as a slow dolly.
// fov is the lens across the frame, in degrees.
import { type ShotSpec } from './types.ts';
import { TOP } from './values.ts';
export const SHOTS: Record<string, ShotSpec> = {
  low: { from: [-0.75, TOP + 0.05, 1.25], to: [-0.6, TOP + 0.05, 1.1], at: [0.05, TOP + 0.3, 0], fov: 58, roll: 0, shake: 0.2 },
  macro: { from: [-0.16, TOP + 0.52, 0.56], to: [-0.1, TOP + 0.46, 0.48], at: [0.03, TOP + 0.2, 0], fov: 42, roll: -0.06, shake: 1 },
  push: { from: [0.06, TOP + 0.8, -0.82], to: [0.04, TOP + 0.68, -0.7], at: [0, TOP + 0.1, 0.05], fov: 52, roll: 0.1, shake: 0.6 },
  side: { from: [1.75, TOP + 0.06, 0.78], to: [1.6, TOP + 0.06, 0.7], at: [0, TOP + 0.13, 0.12], fov: 40, roll: 0, shake: 0.4 },
  // dash: the anime before bag cut; side on, the loaf crosses in two frames.
  dash: { calm: true, from: [-0.36, TOP + 0.2, 1.15], to: [-0.38, TOP + 0.19, 1.1], at: [-0.5, TOP + 0.12, 0.25], fov: 52, roll: -0.08, shake: 0 },
  // finalBlow: the anime put in bag cut; low in front, looking up at the bag against a red sky.
  finalBlow: { calm: true, from: [-0.6, TOP + 0.04, 1.75], to: [-0.62, TOP + 0.04, 1.66], at: [-0.95, TOP + 0.2, 0.25], fov: 40, roll: 0.06, shake: 0 },
  // The saucer's own cuts. scanner: down the beam from under the saucer while the scan line sweeps.
  scanner: { calm: true, from: [0.18, TOP + 1.1, 0.3], to: [0.15, TOP + 1.0, 0.26], at: [0, TOP + 0.1, -0.06], fov: 52, roll: 0.3, shake: 0.3 },
  // beamCarry: low to the side; the loaf floats to the bag in the beam.
  beamCarry: { watch: true, calm: true, from: [-0.25, TOP + 0.25, 1.45], to: [-0.27, TOP + 0.25, 1.38], at: [0, 0, 0], fov: 56, roll: 0, shake: 0 },
  // bagLift: low in front, looking up as the bag rises into the saucer.
  bagLift: { calm: true, from: [-0.35, TOP + 0.12, 1.8], to: [-0.37, TOP + 0.12, 1.72], at: [-0.95, TOP + 0.75, 0.25], fov: 54, roll: 0, shake: 0 },
  // The orbit's own cuts. zeroG: slow and wide; the planet rises behind the machine.
  zeroG: { calm: true, from: [1.7, TOP + 0.35, 2.3], to: [1.55, TOP + 0.33, 2.1], at: [0, TOP + 0.35, -0.4], fov: 40, roll: 0.04, shake: 0.2 },
  // bagDock: high in front; the bag drifts in like a capsule and squares up.
  bagDock: { calm: true, from: [-0.3, TOP + 0.65, 1.95], to: [-0.32, TOP + 0.62, 1.85], at: [-0.85, TOP + 0.2, 0.2], fov: 50, roll: 0, shake: 0 },
  // seal: close on the mouth as it shuts like a hatch.
  seal: { calm: true, from: [-0.22, TOP + 0.28, 0.8], to: [-0.23, TOP + 0.27, 0.76], at: [-0.52, TOP + 0.13, 0.25], fov: 40, roll: 0, shake: 0 },
  // The 8-bit's own cuts. sideScroll: far off on a long lens, flat as a side-on game screen.
  sideScroll: { calm: true, from: [0.1, TOP + 0.26, 7], to: [0.1, TOP + 0.26, 6.95], at: [0, TOP + 0.2, -0.1], fov: 9, roll: 0, shake: 0.6 },
  // jumpSide: the same flat view, over the chute; the loaf jumps to the bag, and the bag gets it.
  jumpSide: { calm: true, from: [-0.5, TOP + 0.3, 7], to: [-0.5, TOP + 0.3, 6.95], at: [-0.5, TOP + 0.25, 0.25], fov: 13, roll: 0, shake: 0 },
  // manga: the anime cutting cut. The frame is three panels; this shot only names it, PANELS holds the three views.
  manga: { calm: true, from: [-0.16, TOP + 0.52, 0.56], to: [-0.1, TOP + 0.46, 0.48], at: [0.03, TOP + 0.2, 0], fov: 42, roll: 0, shake: 0 },
  // Ten more cutting cuts (Tom, 2026-11-30: "lets have 15 min for each").
  // blade: at wire height on the far side; the slices come through the wires at the lens.
  blade: { from: [0.04, TOP + 0.2, 1.05], to: [0.03, TOP + 0.19, 0.95], at: [0, TOP + 0.13, -0.1], fov: 50, roll: 0, shake: 0.8 },
  // grip: close on the lever knob as the hand drives it down. knob: the aim follows the knob.
  grip: { knob: true, from: [1.0, TOP + 0.62, 0.62], to: [0.94, TOP + 0.56, 0.56], at: [0, 0, 0], fov: 34, roll: -0.08, shake: 0.5 },
  // crumbs: down on the deck past the blades; the crumbs fall toward the lens.
  crumbs: { from: [-0.48, TOP + 0.03, 0.78], to: [-0.44, TOP + 0.03, 0.72], at: [0.05, TOP + 0.1, 0.05], fov: 56, roll: 0.04, shake: 0.6 },
  // barcode: straight down on the blades, the frame turned a quarter; the loaf crosses the wires like a barcode.
  barcode: { calm: true, from: [0, TOP + 1.25, 0.5], to: [0, TOP + 1.12, 0.46], at: [0, TOP, 0.08], fov: 46, roll: 1.57, shake: 0.3 },
  // dutch: three quarters from the front, the frame tilted hard.
  dutch: { from: [0.8, TOP + 0.38, 1.02], to: [0.72, TOP + 0.35, 0.92], at: [0, TOP + 0.14, 0], fov: 44, roll: 0.38, shake: 0.5 },
  // crane: a long rise from the counter to high over the machine.
  crane: { calm: true, from: [0.95, TOP + 0.12, 1.25], to: [0.45, TOP + 1.15, 0.6], at: [0, TOP + 0.15, 0], fov: 48, roll: 0, shake: 0.2 },
  // nose: rides along just ahead of the loaf, looking back at its face as it pushes through the wires.
  nose: { ride: [0.15, 0.2, 0.58, 0, 0.1, 0], calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 60, roll: 0.04, shake: 1 },
  // rail: behind the pusher and above it, along the line of travel.
  rail: { from: [0.4, TOP + 0.3, -0.98], to: [0.36, TOP + 0.28, -0.88], at: [0, TOP + 0.12, 0.2], fov: 50, roll: -0.03, shake: 0.5 },
  // wire: very close on one wire where it bites the crust.
  wire: { from: [0.24, TOP + 0.33, 0.32], to: [0.22, TOP + 0.31, 0.28], at: [0.04, TOP + 0.21, -0.02], fov: 26, roll: 0.05, shake: 1.3 },
  // circle: the camera circles the machine while the blades run.
  circle: { spin: true, calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, TOP + 0.15, 0], fov: 46, roll: 0, shake: 0.3 },
  fan: { from: [-0.95, TOP + 0.1, 1.75], to: [-0.8, TOP + 0.1, 1.5], at: [0.08, TOP + 0.12, 0.26], fov: 44, roll: 0, shake: 0 },
  // The stack cut: back far enough to hold a tower of fifteen slices.
  stack: { calm: true, from: [-0.5, TOP + 0.3, 2.15], to: [-0.42, TOP + 0.3, 1.95], at: [0.12, TOP + 0.3, 0.26], fov: 46, roll: 0, shake: 0 },
  // The pop cut: the whole room, for a loaf that flies about in it.
  room: { calm: true, from: [0.4, TOP + 0.75, 3.9], to: [0.3, TOP + 0.7, 3.6], at: [0, TOP + 0.6, 0.1], fov: 62, roll: 0, shake: 0 },
  // The regular ways in. tossCam: low by the cradle, looking up at the arc.
  tossCam: { watch: true, calm: true, from: [0.95, TOP + 0.12, 1.15], to: [0.9, TOP + 0.12, 1.08], at: [0, 0, 0], fov: 52, roll: -0.04, shake: 0 },
  // shoveCam: high behind the machine; the loaf skids in across the deck below.
  shoveCam: { calm: true, from: [0.4, TOP + 0.55, -1.0], to: [0.37, TOP + 0.52, -0.94], at: [-0.12, TOP + 0.08, -0.22], fov: 48, roll: 0.03, shake: 0 },
  // hookCam: in front and a little high; the loaf comes down on its chain.
  hookCam: { watch: true, calm: true, from: [0.75, TOP + 0.55, 1.25], to: [0.7, TOP + 0.52, 1.18], at: [0, 0, 0], fov: 44, roll: 0, shake: 0 },
  // blinkCam: close on the cradle from the front.
  blinkCam: { calm: true, from: [0.38, TOP + 0.3, 0.78], to: [0.35, TOP + 0.29, 0.72], at: [0, TOP + 0.12, -0.22], fov: 42, roll: 0, shake: 0 },
  // The toaster cut: low and in front, with room above the loaf for the slices to jump.
  toast: { calm: true, from: [0.55, TOP + 0.05, 1.5], to: [0.46, TOP + 0.05, 1.36], at: [0.02, TOP + 0.24, 0.26], fov: 46, roll: 0, shake: 0 },
  still: { from: [0, TOP + 0.05, 1.5], to: [0, TOP + 0.05, 1.28], at: [0, TOP + 0.14, 0.26], fov: 44, roll: 0, shake: 0 },
  seam: { from: [0.9, TOP + 0.34, 0.95], to: [0.8, TOP + 0.31, 0.88], at: [0, TOP + 0.12, 0.26], fov: 36, roll: 0.2, shake: 0 },
  eyes: { from: [0.1, TOP + 0.95, 1.0], to: [0.06, TOP + 0.82, 0.88], at: [0, TOP + 0.1, 0.28], fov: 34, roll: 0, shake: 0 },
  // The fly-in takes. Their points are measured from the loaf, out in the void.
  // ground: the flat colour behind the loaf. streak: the angle of the speed lines.
  // In the first two the camera is side-on, so the loaf lies along the streaks.
  fly1: { rel: true, from: [0.3, 0.14, 1.55], to: [-0.1, 0.1, 1.4], at: [0, 0.1, 0], fov: 50, roll: 0, shake: 0, ground: [0.66, 0.23, 32], streak: 0, calm: true },
  fly2: { rel: true, from: [-0.35, -0.2, 1.3], to: [0.05, -0.16, 1.08], at: [0, 0.1, 0], fov: 56, roll: 0, shake: 0, ground: [0.56, 0.21, 262], streak: 0.5, calm: true },
  fly3: { rel: true, from: [0.05, 1.6, 0.3], to: [0.02, 1.25, 0.22], at: [0, 0.1, 0], fov: 46, roll: 0.5, shake: 0, ground: [0.88, 0.19, 96], streak: 1.57 },
  // The launch: from below, the loaf leaves up a dusk sky.
  fly4: { rel: true, from: [0.5, -1.0, 1.7], to: [0.46, -1.0, 1.64], at: [0, 2.3, 0], fov: 62, roll: -0.1, shake: 0, ground: [0.4, 0.15, 272], streak: 1.57 },
  // The trail: the camera chases the loaf to the machine through a lens that widens to a fisheye.
  trail: { trail: true, calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 70, roll: 0, shake: 0 },
  // The blades wake: close on the bank, dark above it for the twinkle.
  rev: { from: [-0.62, TOP + 0.2, 0.95], to: [-0.5, TOP + 0.2, 0.82], at: [0.02, TOP + 0.5, 0], fov: 52, roll: 0.08, shake: 1 },
  // The ring takes: the walk-on, low and wide; up at the top bar; the dive, from behind the cradle.
  ramp: { from: [-0.25, 0.14, 3.4], to: [-0.18, 0.14, 3.2], at: [0.55, 0.5, 0.3], fov: 80, roll: 0, shake: 0 },
  topbar: { from: [-1.25, TOP + 0.08, 1.7], to: [-1.12, TOP + 0.08, 1.56], at: [0.05, TOP + 0.98, 0], fov: 62, roll: 0.09, shake: 0 },
  dive: { from: [-1.95, TOP + 0.72, -1.55], to: [-1.8, TOP + 0.68, -1.42], at: [0, TOP + 0.5, -0.12], fov: 64, roll: -0.05, shake: 0 },
  // The magic takes: the hat on the counter; then the cradle, where the loaf appears.
  hat: { calm: true, from: [-1.1, 0.34, 2.4], to: [-1.02, 0.33, 2.28], at: [-0.42, 0.3, 1.25], fov: 38, roll: 0.03, shake: 0 },
  poof: { calm: true, from: [-1.75, TOP + 0.6, -1.4], to: [-1.6, TOP + 0.56, -1.28], at: [0, TOP + 0.25, -0.2], fov: 50, roll: -0.03, shake: 0 },
  // The grave takes: wide and low; close on the mound; up at the rising loaf; then its glide to the cradle.
  grave: { calm: true, from: [-1.05, 0.2, 2.6], to: [-0.98, 0.2, 2.48], at: [-0.38, 0.2, 0.95], fov: 52, roll: 0, shake: 0 },
  mound: { calm: true, from: [-0.8, 0.24, 2.0], to: [-0.76, 0.23, 1.92], at: [-0.4, 0.1, 1.2], fov: 30, roll: 0, shake: 0.3 },
  rise: { calm: true, from: [-1.2, 0.1, 2.05], to: [-1.1, 0.1, 1.95], at: [-0.38, 0.44, 1.2], fov: 50, roll: 0.07, shake: 0 },
  glide: { calm: true, from: [-1.65, TOP + 0.2, 2.15], to: [-1.5, TOP + 0.2, 2.0], at: [0, TOP + 0.75, 0.2], fov: 76, roll: 0.04, shake: 0 },
  // The claw takes: from low in front, looking up the cable; then close on the cradle.
  claw1: { calm: true, from: [-1.55, TOP + 0.22, 2.0], to: [-1.4, TOP + 0.22, 1.85], at: [0.35, TOP + 0.85, -0.2], fov: 74, roll: 0.04, shake: 0 },
  claw2: { calm: true, from: [-1.75, TOP + 0.6, -1.4], to: [-1.6, TOP + 0.56, -1.28], at: [0, TOP + 0.5, -0.2], fov: 58, roll: -0.03, shake: 0 },
  // The 8-bit take: side-on from behind the machine, dead still, as a platform game is seen.
  // scroll: how fast the ground drifts; here slow bands stand in for clouds.
  bit: { calm: true, from: [1.15, TOP + 0.5, -3.7], to: [1.15, TOP + 0.5, -3.7], at: [1.15, TOP + 0.42, -0.24], fov: 52, roll: 0, shake: 0, ground: [0.74, 0.11, 235], streak: 0, scroll: 0.05 },
  // The saucer takes: from low, looking up; then from the side of the beam.
  // The pigeons: the flock comes in over the counter; the drop on the cradle; the row at the crumbs.
  flockIn: { calm: true, from: [1.7, TOP + 0.2, 2.3], to: [1.5, TOP + 0.2, 2.1], at: [0.5, TOP + 1.0, -1.2], fov: 74, roll: -0.05, shake: 0 },
  flockDrop: { calm: true, from: [1.55, TOP + 0.8, -1.55], to: [1.4, TOP + 0.74, -1.42], at: [0, TOP + 0.5, -0.22], fov: 50, roll: 0.03, shake: 0 },
  peck: { calm: true, from: [-1.25, 0.52, 2.15], to: [-1.1, 0.48, 2.0], at: [0.13, 0.15, 0.6], fov: 48, roll: 0, shake: 0 },
  sky: { calm: true, from: [-1.7, TOP + 0.12, 2.1], to: [-1.5, TOP + 0.12, 1.9], at: [0.15, TOP + 0.9, -0.2], fov: 74, roll: 0.06, shake: 0 },
  beam: { calm: true, from: [-2.1, TOP + 0.5, -1.5], to: [-1.9, TOP + 0.48, -1.35], at: [0, TOP + 0.66, -0.2], fov: 62, roll: -0.04, shake: 0 },
  // The western takes. The standoff: low on the counter, the loaf near, the machine beyond.
  duel: { calm: true, from: [0.68, 0.1, 3.2], to: [0.64, 0.1, 3.05], at: [0.6, 0.34, 0.4], fov: 80, roll: 0, shake: 0 },
  // The machine's eyes are its two buttons.
  eyesM: { calm: true, from: [0.345, 0.235, 1.3], to: [0.345, 0.23, 1.18], at: [0.345, 0.218, 0.5], fov: 15, roll: 0, shake: 0 },
  eyesM2: { calm: true, from: [0.345, 0.23, 1.0], to: [0.345, 0.226, 0.94], at: [0.345, 0.218, 0.5], fov: 9, roll: 0, shake: 0 },
  // The loaf's stare: its split is a squint, seen from the machine's side.
  eyesL: { calm: true, from: [1.1, 0.42, 0.05], to: [1.12, 0.4, 0.12], at: [1.28, 0.17, 0.9], fov: 34, roll: 0, shake: 0 },
  eyesL2: { calm: true, from: [1.16, 0.36, 0.3], to: [1.18, 0.35, 0.34], at: [1.28, 0.2, 0.9], fov: 20, roll: 0, shake: 0 },
  // The knob twitches, like a hand over a holster.
  knob: { calm: true, from: [1.35, 0.76, 0.3], to: [1.27, 0.75, 0.24], at: [0.6, 0.7, -0.39], fov: 22, roll: 0.05, shake: 0 },
  // The orbit takes: stars in place of streaks, and a slow camera.
  sp1: { rel: true, calm: true, from: [1.7, 0.5, 2.7], to: [1.4, 0.42, 2.45], at: [0, 0.1, 0], fov: 40, roll: 0.12, shake: 0, ground: [0.98, 0.01, 250], streak: 0, stars: true },
  // The flyby: the crust slides past the lens like a hull.
  sp2: { rel: true, calm: true, from: [0, 0.33, 0.3], to: [0, 0.31, 0.28], at: [0.12, 0.13, 0], fov: 62, roll: -0.06, shake: 0, ground: [0.98, 0.01, 250], streak: 0, stars: true },
  // The docking: the camera rides behind the loaf to the cradle.
  dock: { dock: true, calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 46, roll: 0, shake: 0, ground: [0.98, 0.01, 250], streak: 0, stars: true },
  // The stare-down: the loaf, seen through the blades.
  face: { from: [0.1, TOP + 0.17, 0.5], to: [0.06, TOP + 0.16, 0.38], at: [0, TOP + 0.13, -0.22], fov: 30, roll: 0.06, shake: 0.2 },
  slam: { from: [-1.0, TOP + 0.3, -1.0], to: [-0.92, TOP + 0.26, -0.92], at: [0, TOP + 0.12, -0.2], fov: 50, roll: -0.08, shake: 0 },
  // The bag cuts. The slide: the camera runs beside the loaf along the chute.
  slide: { follow: true, calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 46, roll: 0.03, shake: 0 },
  // More ways to see the loaf go to the bag (Tom, 2026-11-30: "a variety of to bag cuts and in bag cuts").
  // ride: the eye and the aim, each as an offset from the loaf.
  slideTop: { ride: [0, 1.1, 0.25, -0.2, 0, 0], calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 50, roll: 0.3, shake: 0 },
  slideBack: { ride: [0.8, 0.26, 0.14, -0.6, 0.08, 0], calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 60, roll: 0, shake: 0 },
  // watch: the eye stays; the aim follows the loaf.
  // slideMouth looks back from above the bag; slideRail stands clear of the bag, above the chute lip.
  slideMouth: { watch: true, calm: true, from: [-1.2, TOP + 0.92, 0.82], to: [-1.12, TOP + 0.85, 0.76], at: [0, 0, 0], fov: 56, roll: -0.03, shake: 0 },
  slideRail: { watch: true, calm: true, from: [-0.12, TOP + 0.15, 1.2], to: [-0.18, TOP + 0.14, 1.14], at: [0, 0, 0], fov: 44, roll: 0.02, shake: 0 },
  // Ten more before bag cuts (Tom, 2026-11-30: "lets have 15 min for each").
  // bagEye: just above the bag's mouth, looking up the chute; the loaf comes at the lens and goes under it.
  bagEye: { watch: true, calm: true, from: [-0.4, TOP + 0.44, 0.32], to: [-0.4, TOP + 0.42, 0.31], at: [0, 0, 0], fov: 64, roll: 0.02, shake: 0 },
  // floorSkid: flat on the chute beside the loaf's path; it skids past at lens height.
  floorSkid: { watch: true, calm: true, from: [-0.78, TOP + 0.025, 0.62], to: [-0.76, TOP + 0.025, 0.6], at: [0, 0, 0], fov: 60, roll: 0, shake: 0 },
  // train: low and wide from the side; the loaf passes huge.
  train: { watch: true, calm: true, from: [-0.3, TOP + 0.06, 0.8], to: [-0.32, TOP + 0.06, 0.76], at: [0, 0, 0], fov: 72, roll: 0, shake: 0 },
  // whip: the aim sits on the machine, then snaps along the chute to the bag.
  whip: { whip: [[0, TOP + 0.2, 0], [-0.62, TOP + 0.14, 0.25]], calm: true, from: [-0.15, TOP + 0.4, 1.35], to: [-0.18, TOP + 0.38, 1.3], at: [0, 0, 0], fov: 42, roll: 0, shake: 0 },
  // highTrack: high over the chute and a little in front, tracking the loaf; the board's grain below.
  highTrack: { ride: [0.55, 1.55, 0.95, -0.3, 0, 0], calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 40, roll: 0.06, shake: 0 },
  // longLens: far off on a long lens; loaf, chute and bag are stacked flat.
  longLens: { watch: true, calm: true, from: [-2.4, TOP + 0.45, 3.8], to: [-2.38, TOP + 0.45, 3.76], at: [0, 0, 0], fov: 11, roll: 0, shake: 0 },
  // roll: the eye swings over the loaf from its near side to its far side as it slides.
  roll: { twist: true, calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 56, roll: 0, shake: 0 },
  // overBag: high behind the bag, looking back up the chute; the loaf comes down at the lens. (It took Under chute's place: the chute is solid.)
  overBag: { watch: true, calm: true, from: [-1.75, TOP + 0.95, 0.62], to: [-1.7, TOP + 0.9, 0.6], at: [0, 0, 0], fov: 42, roll: -0.04, shake: 0 },
  // held: side on; halfway down, the slide stops in a grainy held frame for a beat.
  held: { watch: true, calm: true, from: [-0.32, TOP + 0.26, 1.0], to: [-0.34, TOP + 0.25, 0.96], at: [0, 0, 0], fov: 44, roll: 0, shake: 0 },
  // vertigo: a dolly zoom on the bag's mouth; the mouth keeps its size while the room stretches. zoom: the lens from start to end.
  vertigo: { zoom: [16, 36], calm: true, from: [-0.52, TOP + 0.2, 2.3], to: [-0.52, TOP + 0.18, 1.3], at: [-0.5, TOP + 0.13, 0.25], fov: 16, roll: 0, shake: 0 },
  // More ways to see the loaf fill the bag.
  // Eleven more put in bag cuts (Tom, 2026-11-30: "lets have 15 min for each").
  // lastLight: inside, low and to one side; the light goes as the loaf fills the mouth.
  lastLight: { calm: true, from: [-1.36, TOP + 0.09, 0.3], to: [-1.35, TOP + 0.09, 0.3], at: [-0.4, TOP + 0.15, 0.25], fov: 70, roll: 0.05, shake: 0 },
  // crumbsFirst: inside on the floor; crumbs tumble in ahead of the loaf.
  crumbsFirst: { calm: true, from: [-1.37, TOP + 0.05, 0.25], to: [-1.36, TOP + 0.05, 0.25], at: [-0.6, TOP + 0.12, 0.25], fov: 66, roll: 0, shake: 0 },
  // heelGoes: low outside the mouth, looking along the bag; the heel slides into the paper.
  heelGoes: { calm: true, from: [-0.18, TOP + 0.06, 0.46], to: [-0.2, TOP + 0.06, 0.44], at: [-0.7, TOP + 0.1, 0.25], fov: 48, roll: 0, shake: 0 },
  // endSwell: beyond the closed end; the paper swells toward the lens.
  endSwell: { calm: true, from: [-1.9, TOP + 0.16, 0.3], to: [-1.85, TOP + 0.15, 0.29], at: [-1.2, TOP + 0.13, 0.25], fov: 44, roll: 0, shake: 0 },
  // xray: side on; the paper turns see-through for a beat and shows the loaf inside.
  xray: { calm: true, from: [-0.95, TOP + 0.3, 1.3], to: [-0.95, TOP + 0.28, 1.22], at: [-0.95, TOP + 0.13, 0.25], fov: 40, roll: 0, shake: 0 },
  // pullOut: from close on the mouth back to the whole room.
  pullOut: { calm: true, from: [-0.35, TOP + 0.2, 0.6], to: [1.2, TOP + 1.6, 3.2], at: [-0.55, TOP + 0.12, 0.25], fov: 40, roll: 0, shake: 0 },
  // sideTrack: rides along the bag at paper height as it fills.
  sideTrack: { ride: [0.3, 0.36, 1.2, -0.25, 0.1, 0], calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 50, roll: 0, shake: 0 },
  // creaseMacro: very close on a crease in the top of the paper as it pulls tight.
  creaseMacro: { calm: true, from: [-0.78, TOP + 0.37, 0.36], to: [-0.8, TOP + 0.36, 0.34], at: [-0.92, TOP + 0.27, 0.22], fov: 28, roll: 0.1, shake: 0 },
  // breath: side on, a little high; the bag puffs once as the air is pushed out.
  breath: { calm: true, from: [-0.9, TOP + 0.42, 1.45], to: [-0.9, TOP + 0.4, 1.38], at: [-0.92, TOP + 0.13, 0.25], fov: 44, roll: 0, shake: 0 },
  // backlit: low behind the bag, facing the lamp; the paper glows.
  backlit: { calm: true, from: [-1.65, TOP + 0.05, -0.5], to: [-1.6, TOP + 0.05, -0.46], at: [-0.8, TOP + 0.16, 0.4], fov: 46, roll: 0, shake: 0 },
  // mouthSpin: straight into the mouth from outside; the frame turns half a turn. turn: radians a second.
  mouthSpin: { turn: 2.2, calm: true, from: [-0.2, TOP + 0.15, 0.25], to: [-0.22, TOP + 0.15, 0.25], at: [-1.2, TOP + 0.13, 0.25], fov: 54, roll: 0, shake: 0 },
  mouth: { calm: true, from: [0.0, TOP + 0.46, 0.72], to: [-0.06, TOP + 0.42, 0.66], at: [-0.9, TOP + 0.1, 0.25], fov: 52, roll: 0.03, shake: 0 },
  bulge: { calm: true, from: [-0.9, TOP + 0.55, 1.75], to: [-0.92, TOP + 0.5, 1.62], at: [-0.92, TOP + 0.12, 0.25], fov: 46, roll: 0, shake: 0 },
  seamTop: { calm: true, from: [-0.9, TOP + 1.6, 0.32], to: [-0.9, TOP + 1.45, 0.32], at: [-0.9, TOP, 0.25], fov: 50, roll: 0.2, shake: 0 },
  // From inside the bag, at its closed end: the mouth is a bright window and the loaf comes at the lens.
  inbag: { calm: true, from: [-1.38, TOP + 0.15, 0.25], to: [-1.38, TOP + 0.15, 0.25], at: [0, TOP + 0.12, 0.25], fov: 78, roll: 0, shake: 0 },
  // Tight on the folded mouth, for the clip.
  clip2: { calm: true, from: [-0.12, TOP + 0.22, 0.72], to: [-0.16, TOP + 0.2, 0.66], at: [-0.5, TOP + 0.09, 0.25], fov: 24, roll: -0.04, shake: 0 },
  clip: { from: [-0.05, TOP + 0.3, 1.0], to: [-0.12, TOP + 0.27, 0.9], at: [-0.5, TOP + 0.1, 0.25], fov: 40, roll: 0, shake: 0 },
};
// A cut shot holds this long before the next cut, so a fast pull does not strobe.
export const HOLD = 0.4, DRIFT = 2.6;
export const cam = { shot: 'wide', t: 0 };

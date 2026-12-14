/* ---------- values that more than one module writes ---------- */
export const state = {
  // The boot sets this once the first frame can draw.
  ready: false,
  // The page is on screen and the tab is shown.
  visible: false,
  onScreen: false,
  // Quiet steps make no sound and no picture jolts.
  quiet: true,
  // The slow-frame step dropped the pixel ratio to 1.
  lowDpr: false,
  slow: 0,
  // The sign-off runs: other eggs wait.
  signoff: false,
};

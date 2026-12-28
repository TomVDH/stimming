// CRT's front: the look of crtscreen.ts, and no renderer.
// The defaults are the Oscilloscope's tube, CRT.
import type { FxSpec } from './fx-spec.js';
import type { CrtLook } from './crtscreen.js';

// The Oscilloscope's tube.
export const CRT: Readonly<CrtLook> = Object.freeze({
    warp: 0.045, fill: 0, fringe: 0.011, edge: 2, mask: 1, scan: 1, hud: 1, haloNear: 0.3, haloWide: 0.18,
    echo: 0, mono: 0, vig: 0.38, vigIn: 0.25, vigOut: 1.1, sheen: 0.008, roll: 0.03, dust: 1, smudge: 1, ghost: 0.35,
});

export const CRT_FX = {
  id: 'crt', role: 'effect', needs: ['flashguard'], group: 'CRT', defaults: { ...CRT },
  neutral: { warp: 0, fringe: 0, mask: 0, scan: 0, haloNear: 0, haloWide: 0, vig: 0, sheen: 0, roll: 0, dust: 0, smudge: 0, ghost: 0 },
  rows: [
    ['warp', 'Barrel distortion', 0, 0.12, 0.001, CRT.warp, 'Barrel curve of the tube face.'],
    ['fill', 'Corner fill', 0, 1, 1, CRT.fill, 'Stretches the face to the stage corners.'],
    ['fringe', 'Convergence error', 0, 0.03, 0.0005, CRT.fringe, 'Red and blue part toward the edge.'],
    ['edge', 'Rim width', 0.25, 4, 0.05, CRT.edge, 'Width of the dark rim round the face.'],
    ['mask', 'Aperture grille', 0, 1, 0.01, CRT.mask, 'How strongly the grille\u2019s stripes show.'],
    ['scan', 'Scanlines', 0, 1, 0.01, CRT.scan, 'How strongly the scan lines show.'],
    ['hud', 'HUD brightness', 0, 3, 0.01, CRT.hud, 'Brightness of the drawn labels.'],
    ['haloNear', 'HUD glow, near', 0, 1, 0.01, CRT.haloNear, 'Close glow round the labels.'],
    ['haloWide', 'HUD glow, wide', 0, 1, 0.01, CRT.haloWide, 'Wide glow round the labels.'],
    ['echo', 'Signal echo', 0, 0.3, 0.005, CRT.echo, 'A faint copy of the picture to the right.'],
    ['mono', 'Monochrome', 0, 1, 1, CRT.mono, 'A tube with one phosphor colour.'],
    ['vig', 'Vignette', 0, 1, 0.01, CRT.vig, 'How dark the corners get.'],
    ['vigIn', 'Vignette start', 0, 2, 0.01, CRT.vigIn, 'Where the corners start to fall off.'],
    ['vigOut', 'Vignette end', 0, 2, 0.01, CRT.vigOut, 'Where the falloff is full.'],
    ['sheen', 'Glass reflection', 0, 0.05, 0.001, CRT.sheen, 'Dull reflection high on the left.'],
    ['roll', 'Hum bar', 0, 0.2, 0.005, CRT.roll, 'The bright band of mains hum that moves down the raster.'],
    ['dust', 'Dust', 0, 3, 0.01, CRT.dust, 'Dust specks on the glass.'],
    ['smudge', 'Smudges', 0, 3, 0.01, CRT.smudge, 'Smudges that spread the glow.'],
    ['ghost', 'Persistence', 0, 0.95, 0.01, CRT.ghost, 'Share of the last frame that trails.'],
  ],
  sections: [
    ['Face', ['warp', 'fill', 'fringe', 'edge']],
    ['Raster', ['mask', 'scan', 'roll']],
    ['Signal', ['mono', 'echo', 'hud', 'haloNear', 'haloWide', 'ghost']],
    ['Falloff', ['vig', 'vigIn', 'vigOut']],
    ['Glass', ['sheen', 'dust', 'smudge']],
  ],
  names: { fill: ['Off', 'On'], mono: ['Off', 'On'] },
  nameTips: { fill: ['The face keeps its own shape.', 'The face reaches the stage corners.'], mono: ['A colour tube.', 'One phosphor colour.'] },
} as const satisfies FxSpec;

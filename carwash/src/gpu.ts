// Load order: post/pane runs first.
import './post/pane.ts';
import { bloomChain } from '../../shared/glow.js';
import { program, gl, target } from './gl.ts';
import { SIM_FS } from './glass/shader.ts';
import { SCENE_FS } from './scene/scene.ts';
import { DOWN_FS, BOK_FS, FINAL_FS, COPY_FS, KNEE_FS } from './post/shaders.ts';
import { PANE_FS } from './post/pane.ts';

// The scene in passes from one source: D3D11 cannot compile it as one program.
// D, or E then F, draws the desert past the exit; T the tunnel; O then P the outside.
// L adds the solid things in front, M the blower and the see-through layers, N the light in the air.
const scenePart = (d: string) => program(SCENE_FS.replace('#version 300 es\n', `#version 300 es\n#define PASS_${d}\n// PASS: ${d}\n`), 'scene ' + d);
export const [sceneD, sceneE, sceneF, sceneT, sceneO, sceneP, sceneL, sceneM, sceneN] = [...'DEFTOPLMN'].map(scenePart);
export const simP = program(SIM_FS, 'sim'), downP = program(DOWN_FS, 'down');
export const bokP = program(BOK_FS, 'bokeh'), paneP = program(PANE_FS, 'pane'), finalP = program(FINAL_FS, 'final'), copyP = program(COPY_FS, 'copy');
export const kneeP = program(KNEE_FS, 'knee');
export const bloom = bloomChain(gl);
export const rtScene = target(), rt4 = target(), rt8 = target(), rt32 = target(), rt128 = target(), rtPane = target();
// The scene passes hand colour and distance on through two exact buffers.
export const rtSeg = [target(1, true), target(1, true)];
// Two lens blurs: tight discs for wiped glass, wide ones for wet glass. The knee feeds the bloom.
export const rtBokS = target(), rtBokL = target(), rtKnee = target();
export const sims = [target(2), target(2)];
export const vao = gl.createVertexArray();

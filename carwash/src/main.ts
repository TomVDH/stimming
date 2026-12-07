// Load order: input runs first.
import './input.ts';
import { stage as mark, onReducedChange, reduced, whenVisible } from '../../shared/stim.js';
import { state } from './state.ts';
import { stage } from './bar.ts';
import { linked, gl, canvas } from './gl.ts';
import { stages } from './run/stations.ts';
import { resize } from './view/size.ts';
import { stepLights } from './run/lights.ts';
import { draw } from './draw.ts';
import { soundRest, kit } from './sound/sound.ts';
import { syncBar, wake } from './loop.ts';

// The intro holds until the shaders link and the first frame draws.
await linked();
resize();
stages(0);
stepLights();
draw();
gl.finish();
canvas.classList.add('on');
state.ready = true;
syncBar();
mark('first-frame');
new ResizeObserver(() => { resize(); stages(0); draw(); }).observe(stage);
onReducedChange(() => { if (reduced()) { cancelAnimationFrame(state.raf); state.raf = 0; } syncBar(); draw(); wake(); });
// A hidden tab stops the loop and the clock with it.
whenVisible(stage, v => {
  state.visible = v;
  if (!v) { cancelAnimationFrame(state.raf); state.raf = 0; soundRest(); kit.rest(() => true); return; }
  wake();
});
// The establishing shot lives quietly until Proceed.
wake();

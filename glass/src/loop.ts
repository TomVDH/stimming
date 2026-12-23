import { clamp, TAU } from './ui/bar.ts';
import { stepBrick, stepFlash } from './tools.ts';
import { game } from './state.ts';
import { rest, sfx, shatterSound } from './sound.ts';
import { aim, flex, RINGF, shatter, stepBulge, stepRewind } from './pane.ts';
import { backdrop, bullet, dents, kbd, layers, onScreen, reduce, slowMotion, windPower } from './main.ts';
import { upload } from './crack/shards.ts';
import { playRecorded } from './crack/replay.ts';
import { swing } from './crack/pendulum.ts';
import { showDust } from './crack/impact.ts';
import { FH, GLOW, T } from './crack/cracks.ts';
import { stepSim } from './crack/bodies.ts';
import { renderBack, renderCracks } from './city.ts';
export function wake() {
  if (!game.raf && game.ready && onScreen && !document.hidden) { game.last = performance.now(); game.raf = requestAnimationFrame(frame); }
}
// Use sets the city drifting for a while.
export function stir() {
  game.liveUntil = performance.now() + 3000;
  wake();
}
export function frame(ms: number) {
  game.raf = 0;
  if (game.frozen) { draw(); return; }
  const raw = Math.max(0, (ms - game.last) / 1000), elapsed = Math.min(raw, 1 / 30);
  // Only the glass and projectile run in slow motion.
  const dt = game.rw ? elapsed : elapsed*(slowMotion ? .25 : bullet && !reduce && game.waveAge<.35 ? .075 : 1);
  game.last = ms;
  if (game.playhead>=0 && !game.rw) {playRecorded(dt);draw();wake();return;}
  // Sustained slow frames drop the pixel ratio to 1.
  if (!game.lowDpr) {
    game.slow = raw > 0.03 ? game.slow + 1 : Math.max(0, game.slow - 1);
    if (game.slow > 20) { game.lowDpr = true; dispatchEvent(new Event('perf-low')); }
  }
  let busy = !!game.pending;
  if (game.waveAge<.5) {game.waveAge+=dt;busy=true;}
  if (game.ballState && !game.rw) {swing(dt);busy=true;}
  if (game.using && game.tool==='fork' && !game.pending && !game.rw && game.state!=='shattered') {
    const {x,y}=game.using.at;
    flex.x=x; flex.y=y;
    game.resonance=clamp((ms-game.using.t0)/1500);
    busy=true;
  }
  if (game.rw) { stepRewind(dt); busy = true; }
  else if (game.cClock < game.growEnd + GLOW) { game.cClock = Math.min(game.cClock + dt, game.growEnd + GLOW); busy = true; }
  if (game.pending && game.cClock >= game.pending.at) shatter();
  if (flex.t < 0.7) { flex.t += dt; busy = true; }
  if (game.sim && game.sim.active && !game.rw) {
    stepSim(dt); upload(); busy = true;
    if (game.nextLayer<layers && game.sim.t>=game.nextLayer*.38) {
      game.nextLayer++;
      sfx(()=>shatterSound(game.impactX/game.XB));
    }
    showDust(game.sim.t);
    if (!game.sim.active) game.dust.visible=false;
  }
  if (game.bulge && !game.rw) { stepBulge(dt); busy = true; }
  if (game.brick && !game.brick.sleep && !game.rw) { stepBrick(dt); busy = true; }
  if (game.using && game.using.wind) busy = true;
  if (game.flash) { stepFlash(); busy = true; }
  // Dents and the bow ease toward their goals.
  const ez = reduce ? 1 : 1 - Math.exp(-dt * 9);
  for (const D of dents) if (Math.abs(D.goal - D.sink) > 1e-5) { D.sink += (D.goal - D.sink) * ez; busy = true; }
  if (Math.abs(game.sagGoal - game.sag) > 1e-5) { game.sag += (game.sagGoal - game.sag) * (reduce ? 1 : ez * 0.4); busy = true; }
  // The city drifts while in use, then eases to a stop.
  const want = !reduce && backdrop==='city' && ms < game.liveUntil ? 1 : 0;
  if (want || game.drift > 0) {
    game.drift += (want - game.drift) * (1 - Math.exp(-elapsed * (want ? 1.5 : 0.8)));
    if (!want && game.drift < 0.01) game.drift = 0;
    game.dClock += elapsed * game.drift;
    game.bokehMat.uniforms.uT.value = game.dClock;
    game.backDirty = true;
    busy = true;
  }
  draw();
  // A wake during this frame may already hold the next one.
  if (busy && onScreen && !document.hidden) game.raf ||= requestAnimationFrame(frame);
  else if (!game.raf) rest();
}
export function draw() {
  if (game.backDirty) renderBack();
  if (game.crackDirty || game.cClock !== game.lastCT) { renderCracks(); game.lastCT = game.cClock; game.crackDirty = false; }
  const [hz, tau] = RINGF[game.glass], k = flex.t < 0.7 ? Math.cos(flex.t * TAU * hz) * Math.exp(-flex.t / tau) : 0;
  const buzz = reduce ? 0 : game.resonance*.096*Math.sin(game.resonance*TAU*18);
  game.paneMat.uniforms.uFlex.value.set(flex.x, flex.y, flex.a * k + buzz, game.S * 0.3);
  game.paneMat.uniforms.uWave.value.set(game.impactX,game.impactY,bullet && !reduce && !game.rw ? game.waveAge*5 : 9);
  game.paneMat.uniforms.uStretch.value=game.glass==='molten' ? Math.min(1,game.sag*9+game.damage*.16)*game.bendK : 0;
  // Dents sink away from the viewer.
  const U = game.paneMat.uniforms.uDent.value;
  dents.forEach((D, i) => U[i].set(D.x, D.y, -D.sink * game.bendK, D.r));
  game.paneMat.uniforms.uSag.value = -game.sag * game.bendK;
  // The aim ring shows for keys, and grows while a brick winds up.
  const wind = game.using && game.using.wind ? windPower(game.using) : 0;
  game.mark.visible = (kbd && game.state !== 'shattered' && !game.rw) || wind > 0;
  if (game.mark.visible) {
    const at = wind ? game.using!.at : aim;
    game.mark.position.set(at.x, FH / 2 + at.y, T / 2 + 0.004);
    game.mark.scale.setScalar(1 + 2.2 * Math.max(0, wind - 0.35));
  }
  game.composer.render();
}

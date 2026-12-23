import { clamp } from '../ui/bar.ts';
import { endFlash, rewindBrick } from '../tools.ts';
import { game } from '../state.ts';
import { replay, scrub, ui } from '../main.ts';
import { draw, wake } from '../loop.ts';
import { upload } from './shards.ts';
import { endUse } from './score.ts';
import { showDust } from './impact.ts';
import { applyFrame, record } from './bodies.ts';
export function seek(s:number) {
  const cracks=Math.max(.01,game.crackDuration)*60;
  const pos=s*(cracks+game.frames.length-1)-cracks;
  game.pane.visible=pos<0;
  game.shardMesh.visible=!game.pane.visible;
  game.cClock=pos<0 ? (pos+cracks)/60 : game.liveClock;
  if (game.frames.length) {applyFrame(Math.max(0,Math.min(pos,game.frames.length-1)));upload();}
  if (game.brick && game.brick.trk.length) {
    game.brick.ri=clamp(game.brickOffset+pos,0,game.brick.trk.length-1);
    rewindBrick(0);
  }
  showDust(Math.max(0,pos/60));
}
export function freeze(on:boolean) {
  if (!game.ready || game.rw || game.frozen===on) return;
  if (on) {
    endUse();
    endFlash(false);
    if (game.playhead<0) {
      game.liveClock=game.cClock;
      if (game.sim) record();
    }
    scrub.value=String(game.playhead<0 ? 1000 : Math.round(game.playhead*1000));
    scrub.hidden=!game.frames.length && !game.liveClock;
  } else {
    if (game.playhead>=0 && !game.frames.length) { game.cClock=game.liveClock; game.playhead=-1; }
    wake();
  }
  game.frozen=on;
  replay.hidden=!on || scrub.hidden;
  ui.action('freeze').pressed=on;
  ui.action('freeze').label=on?'Resume':'Freeze';
  draw();
}
export function playRecorded(dt:number) {
  game.playhead=Math.min(1,game.playhead+dt/(Math.max(.01,game.crackDuration)+(game.frames.length-1)/60));
  seek(game.playhead);
  if (game.playhead===1) game.playhead=-1;
}

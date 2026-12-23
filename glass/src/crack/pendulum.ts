import { mode } from '../util.ts';
import { clamp } from '../ui/bar.ts';
import { game } from '../state.ts';
import { sfx, thudSound } from '../sound.ts';
import { tap } from '../pane.ts';
export function stopBall() {
  game.ballState=null;
  game.ball.visible=game.cable.visible=false;
}
export function swing(dt:number) {
  const b=game.ballState!;
  const len=2.45-b.y;
  if (!b.released && game.using) {
    b.angle=clamp(.24+Math.hypot(game.using.at.x-b.x,game.using.at.y-b.y)/len, .24,1.08);
  } else {
    b.speed-=Math.sin(b.angle)*dt*10/len;
    b.angle+=b.speed*dt;
    if (!b.hit && len*Math.sin(b.angle)<.11) {
      b.hit=true;
      tap(b.x,b.y,true);
      if (game.pending) game.pending.push=1;
      else if (mode()==='armored' || mode()==='laminated') b.speed*=-.6;
      sfx(()=>thudSound(b.x/game.XB,1));
    }
    if (b.hit && (b.angle<-.7 || b.speed>=0 && b.angle>.12 || Math.abs(b.speed)<.01)) {stopBall();return;}
  }
  const z=len*Math.sin(b.angle), y=len*Math.cos(b.angle);
  game.ball.visible=game.cable.visible=true;
  game.ball.position.set(b.x,3.45-y,z);
  game.cable.position.set(b.x,3.45-y*.5,z*.5);
  game.cable.scale.y=len;
  game.cable.rotation.x=-b.angle;
}

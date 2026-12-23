import { KINDS, mode } from '../util.ts';
import { clamp, rnd } from '../ui/bar.ts';
import { shoot, throwBrick } from '../tools.ts';
import { game } from '../state.ts';
import { bus, LEAD, level, live, MAXV, partials, popSound, RING, RING_D, RING_G, sfx, tinkle, track } from '../sound.ts';
import { BEAD } from '../render/rendering.ts';
import { drop, flexAt, knock, press, release, showChip, tap } from '../pane.ts';
import { replay, ui, windPower } from '../main.ts';
import { wake } from '../loop.ts';
import { buildShards } from './shards.ts';
import { stopBall } from './pendulum.ts';
import { impact } from './impact.ts';
import { polyArea } from './faces.ts';
import { addSeg, grow, segs } from './cracks.ts';
import { hfInit } from './bodies.ts';
import { ribbons } from '../city.ts';
export function resetExtras() {
  clearTimeout(game.holdT2);
  game.using=null;
  stopBall();
  game.stroke=[]; game.outline=[]; game.flicked=null;
  game.dust.visible=false;
  game.waveAge=9;
  game.resonance=0;
  game.playhead=-1;
  if (game.frozen) {
    game.frozen=false;
    replay.hidden=true;
    ui.action('freeze').pressed=false;
    ui.action('freeze').label='Freeze';
  }
}
export function ringPane(x:number) {
  const a=live();
  if (!a || game.voices>=MAXV) return;
  const dst=bus(a,x/game.XB), freq=220*Math.pow(2,[0,5,-4,-7,3,9,-2,7,12,10,-5,4,-12,14,2][KINDS.indexOf(game.glass)]/12);
  const [o,gs]=partials(a,dst,a.currentTime+LEAD,freq,RING,RING_G,RING_D.map(d=>d*2),level());
  track(o,...gs,dst);
}
export function score(x:number,y:number) {
  if (!game.stroke.length || game.stroke.length>=180) return;
  const [a,b]=game.stroke[game.stroke.length-1], d=Math.hypot(x-a,y-b);
  if (d<game.S*.014) return;
  const chain=game.tool==='trace', start=chain ? Math.max(game.cClock,game.growEnd):game.cClock;
  const t=start+(chain ? d*1.1 : .008);
  addSeg(a,b,x,y,start,t,1.7);
  if (chain && game.stroke.length%3===0) {
    const dir=Math.atan2(y-b,x-a)+(game.stroke.length%2?1:-1)*rnd(.55,1.4);
    grow(x,y,dir,game.S*rnd(.08,.26),t,r=>r*.6,.86,.31,null);
    sfx(()=>tinkle(.07,1.3,x/game.XB));
  }
  game.growEnd=Math.max(game.growEnd,t);
  for(const s of segs) game.growEnd=Math.max(game.growEnd,s.tb);
  game.stroke.push([x,y]);
  game.state='cracked';
  ribbons();showChip();wake();
}
export function closeCut() {
  if (game.stroke.length<3) return;
  if (polyArea(game.stroke.flat())<0) game.stroke.reverse();
  if (polyArea(game.stroke.flat())<.001) return;
  game.outline=game.stroke;
  const [a,b]=game.stroke[0], [x,y]=game.stroke[game.stroke.length-1];
  addSeg(x,y,a,b,game.cClock,game.cClock+.05,2);
  game.growEnd=Math.max(game.growEnd,game.cClock+.05);
  ribbons();wake();
}
export function punch(x:number,y:number) {
  let inside=false;
  game.outline.forEach(([a,b],i)=>{
    const [c,d]=game.outline[(i+1)%game.outline.length];
    if ((b>y)!==(d>y) && x<a+(y-b)*(c-a)/(d-b)) inside=!inside;
  });
  if (!inside) return false;
  // The cutout falls as one body. Triangles around the hole stay in the frame.
  const w=game.PW/2,h=game.PH/2;
  const border=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>new game.THREE.Vector2(u,v));
  const hole=game.outline.map(([u,v])=>new game.THREE.Vector2(u,v)), verts=border.concat(hole);
  const polys=game.THREE.ShapeUtils.triangulateShape(border,[hole]).map(tri=>{
    const pts=tri.map(i=>verts[i].toArray());
    return (polyArea(pts.flat())<0 ? pts.reverse():pts).flat();
  });
  const size=polyArea(game.outline.flat());
  if (!buildShards([game.outline.flat(),...polys])) return false;
  for (const b of game.bodies) {
    if (Math.abs(b.size*b.size-size)>.000001) b.hang=true;
    else { b.v=[0,.1,-1.4]; b.w=[2,1,.4]; }
  }
  impact(x,y); drop(); wake();
  sfx(()=>popSound(x/game.XB,1));
  return true;
}
export function gather(x:number,y:number) {
  if (!game.sim) return;
  hfInit();
  for(const b of game.bodies) {
    if (b.sweep || b.hang) continue;
    if (game.tool==='brush') {
      if (Math.hypot(x-b.p[0],y+1-b.p[1])>.38) continue;
      b.sweep=(game.force[0]===0 ? x>=0?1:-1 : Math.sign(game.force[0]))*3.2;
    }
    b.sleep=false;
    b.still=b.lain=0;
    b.rel=game.sim.t;
  }
  game.sim.active=true;wake();
}
export function moveUse(x:number,y:number) {
  if (!game.using) return;
  game.force=[clamp((x-game.previous[0])*44,-5,5),clamp((y-game.previous[1])*44,-5,5)];
  game.previous=[x,y];
  if (game.tool==='brush') gather(x,y);
  else if (game.tool==='cut' || game.tool==='trace') score(x,y);
  if (game.flicked) game.flicked.v=[...game.force,.6];
}
export function beginUse(at: { x: number; y: number }, hard: boolean) {
  if (game.frozen || game.rw || game.playhead>=0) return;
  endUse();
  game.using = { at, t0: performance.now() };
  game.previous=[at.x,at.y]; game.force=[0,0]; game.flicked=null;
  if (game.tool==='magnet' || game.tool==='brush') {
    if (!game.sim && !game.pending) tap(at.x,at.y,true);
    if (game.sim) gather(at.x,at.y);
  } else if (game.state==='shattered') knock(at.x,at.y);
  else if (game.tool==='fork') {
    ringPane(at.x);
    flexAt(at.x,at.y,.021);
    game.holdT2=setTimeout(()=>{
      if (!game.using || game.frozen || game.pending || game.rw || game.state==='shattered') return;
      const {x,y}=game.using.at;
      tap(x,y,true);
      game.pending={at:game.growEnd,x,y};
      game.resonance=0;
      wake();
    },1500);
  } else if (game.tool==='ball') {
    game.ballState={x:at.x,y:at.y,angle:.24,speed:0,released:false,hit:false};
    showChip();
  } else if (game.tool==='cut' || game.tool==='trace') {
    if (game.pending) return;
    if (game.tool==='cut' && game.outline.length && punch(at.x,at.y)) return;
    game.stroke=[[at.x,at.y]];
    ringPane(at.x);
  } else if (game.tool === 'hammer') {
    tap(at.x, at.y, hard);
    // On armored glass a held hammer pounds on, four blows a second.
    const pound = () => { if (!game.using || mode() !== 'armored') return; tap(at.x, at.y, true); game.holdT2 = setTimeout(pound, 250); };
    game.holdT2 = setTimeout(() => (mode() === 'armored' ? pound() : press(at.x, at.y)), 480);
  } else if (game.tool === 'gun') {
    shoot(at.x, at.y);
    // Held, the gun fires on, about ten rounds a second.
    const auto = () => {
      if (!game.using) return;
      const sp = game.S * 0.012;
      shoot(clamp(at.x + rnd(-sp, sp), -game.PW / 2 + BEAD, game.PW / 2 - BEAD), clamp(at.y + rnd(-sp, sp), -game.PH / 2 + BEAD, game.PH / 2 - BEAD), true);
      game.holdT2 = setTimeout(auto, 95);
    };
    game.holdT2 = setTimeout(auto, 260);
  } else game.using.wind = true;
  wake();
}
export function endUse() {
  clearTimeout(game.holdT2);
  release();
  const u = game.using;
  game.using = null;
  if (u && game.tool==='cut') closeCut();
  game.stroke=[];
  game.resonance=0;
  if (game.ballState) game.ballState.released=true;
  if (u && game.tool==='magnet' && game.sim) for (const b of game.bodies) {
    if (b.hang || b.sweep) continue;
    b.rel=game.sim.t;
    b.v=[game.force[0]+rnd(-.7,.7),game.force[1]+rnd(.1,1),rnd(-1,1)];
    b.w=[rnd(-6,6),rnd(-4,4),2];
  }
  if (u && u.wind) throwBrick(u.at.x, u.at.y, windPower(u));
}

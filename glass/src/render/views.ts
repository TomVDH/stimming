import { game } from '../state.ts';
import { WALLZ } from './rendering.ts';
import { backdrop, goldCanvas } from '../main.ts';
import { wake } from '../loop.ts';
import { segs } from '../crack/cracks.ts';
export function fitView() {
  const size=game.wallMat.uniforms.uViewSize.value;
  if (!game.viewTexture) return size.set(0,0);
  const {width,height}=game.viewTexture.image as HTMLCanvasElement, aspect=width/height;
  const h=Math.max(game.PH*1.26,game.PW*1.12/aspect)*(1-WALLZ/game.homeZ);
  size.set(h*aspect,h);
}
export function changeView() {
  const id=backdrop;
  game.viewTexture?.dispose();
  game.viewTexture=null;
  game.wallMat.uniforms.tView.value=null;
  fitView();
  game.backDirty=true;
  wake();
  if (id==='city') return;
  new game.THREE.TextureLoader().load(`./${id}.webp`, tex=>{
    if (backdrop!==id) {tex.dispose();return;}
    tex.colorSpace=game.THREE.SRGBColorSpace;
    game.viewTexture?.dispose();
    game.viewTexture=game.wallMat.uniforms.tView.value=tex;
    fitView();
    game.backDirty=true;
    wake();
  });
}
export function clearGold() {
  goldCanvas.getContext('2d')!.clearRect(0,0,goldCanvas.width,goldCanvas.height);
  if (game.goldMap) game.goldMap.needsUpdate=true;
}
export function gild() {
  const ctx=goldCanvas.getContext('2d')!, w=goldCanvas.width, h=goldCanvas.height;
  ctx.strokeStyle='white';
  ctx.lineWidth=3;
  ctx.lineCap='round';
  ctx.beginPath();
  for (const s of segs) {
    ctx.moveTo((s.ax/game.PW+.5)*w,(.5-s.ay/game.PH)*h);
    ctx.lineTo((s.bx/game.PW+.5)*w,(.5-s.by/game.PH)*h);
  }
  ctx.stroke();
  game.goldMap.needsUpdate=true;
}

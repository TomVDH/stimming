import { game } from '../state.ts';
import { reduce } from '../main.ts';
export function createExtras() {
  game.extras=new game.THREE.Group();
  game.scene.add(game.extras);
  game.ball=new game.THREE.Mesh(new game.THREE.SphereGeometry(.155,32,20),new game.THREE.MeshStandardMaterial({color:0x565b63,metalness:.86,roughness:.27}));
  game.cable=new game.THREE.Mesh(new game.THREE.CylinderGeometry(.009,.009,1,8),new game.THREE.MeshStandardMaterial({color:0x878994,metalness:.78}));
  const g=new game.THREE.BufferGeometry();
  g.setAttribute('position',new game.THREE.BufferAttribute(new Float32Array(720*3),3));
  game.dust=new game.THREE.Points(g,new game.THREE.PointsMaterial({color:0xd8f1ff,size:.008,transparent:true,depthWrite:false}));
  game.dust.frustumCulled=false;
  game.dust.visible=game.ball.visible=game.cable.visible=false;
  game.extras.add(game.ball,game.cable,game.dust);
}
export function impact(x:number,y:number) {
  game.impactX=x;
  game.impactY=y;
  game.waveAge=0;
}
export function showDust(t:number) {
  game.dust.visible=!reduce && t>0 && t<2.4;
  if (!game.dust.visible) return;
  const attr=game.dust.geometry.getAttribute('position');
  for(let i=0;i<attr.count;i++) {
    const a=i*2.39996, r=(.15+1.15*(i%47)/47)*(1-Math.exp(-t*4));
    attr.setXYZ(i,game.impactX+Math.cos(a)*r,1+game.impactY+Math.sin(a)*r-.38*t*t,.03+r*Math.sin(i*17)*.67);
  }
  attr.needsUpdate=true;
  game.dust.material.opacity=.75*(1-t/2.4);
}

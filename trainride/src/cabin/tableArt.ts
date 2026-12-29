import * as THREE from 'three';
import { ROUTE } from '../route/load.ts';

// Bake the small carriage materials once, on the first opening.
export function print(w: number, h: number, paint: (c: CanvasRenderingContext2D, rand: () => number) => void, font = '') {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const draw = () => {
    let seed = 45;
    paint(canvas.getContext('2d')!, () => (seed = seed * 16807 % 2147483647) / 2147483647);
  };
  draw();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  // The font can arrive after the first print; a new width clears the canvas.
  if (font && !document.fonts.check(font, '0→')) document.fonts.load(font, '0→').then(() => { canvas.width = w; draw(); map.needsUpdate = true; }, () => {});
  return map;
}

export const walnut = () => print(1024, 512, (c, rand) => {
  const img = c.createImageData(1024,512);
  const grain = Array.from({length:1024}, () => rand()-.5);
  for (let y=0; y<512; y++) for (let x=0; x<1024; x++) {
    const v = y + 6*Math.sin(.009*x+.023*y) + 2*Math.sin(.032*x-.04*y)
      + 17*Math.exp(-((x-695)**2/87000+(y-150)**2/4300));
    const f = v*.59 + 2*Math.sin(v*.052) + Math.sin(.014*x);
    const k = 12*Math.sin(.085*v) + 6*Math.sin(.039*v) + 7*Math.sin(f)
      - 15*Math.pow(.5+.5*Math.sin(2*f),8) + 18*grain[Math.floor(v+64)] + 12*(rand()-.5);
    const i = (y*1024+x)*4;
    img.data[i]=157+k; img.data[i+1]=101+.84*k; img.data[i+2]=63+.63*k; img.data[i+3]=255;
  }
  c.putImageData(img,0,0);
  // A shallow routed groove and the shadow of the wall along the back edge.
  for (const [pad,ink] of [[13,'#351b0baa'],[15,'#ffe5ae60']] as const) {
    c.strokeStyle=ink; c.lineWidth=2; c.beginPath();
    c.roundRect(pad,pad,1024-2*pad,512-2*pad,38); c.stroke();
  }
  const shade=c.createLinearGradient(0,0,0,95);
  shade.addColorStop(0,'#1c0a01b0'); shade.addColorStop(1,'#1c0a0100');
  c.fillStyle=shade; c.fillRect(0,0,1024,95);
});

const TYPE = '"Iosevka Charon", "Iosevka Arrows", monospace';
export const ticketPrint = () => print(1024, 456, (c, rand) => {
  const red='#b12b22', ink='#21242a';
  const {terminus,end} = ROUTE.ride;
  c.fillStyle='#f5ecd6'; c.fillRect(0,0,1024,456);
  c.strokeStyle='#bc815f35';
  for (let i=-15;i<80;i++) {
    c.beginPath();
    for (let x=0;x<=1024;x+=4) c.lineTo(x,i*7+Math.sin(x*.021+i*.16)*16+Math.sin(x*.056-i*.12)*8);
    c.stroke();
  }
  const text=(s:string,x:number,y:number,size:number,col=ink)=>{
    c.font=`700 ${size}px ${TYPE}`; c.fillStyle=col; c.fillText(s,x,y);
  };
  c.fillStyle=red; c.fillRect(0,0,1024,80);
  c.fillStyle='white'; c.fillRect(35,29,44,14); c.fillRect(50,14,14,44);
  text('Fahrkarte   /   Billet   /   Biglietto',108,51,27,'white');
  text('2. Kl.',864,53,35,'white');
  text('VON  /  DE',35,126,20); text('NACH  /  À',488,126,20);
  text(terminus,32,194,59); text('→',382,193,60); text(end,486,194,59);
  c.fillStyle=ink; c.fillRect(34,218,727,2);
  text('EINFACHE FAHRT',35,263,25); text('1 ERW.',344,263,25); text('FENSTER',594,263,25);
  text(`STRECKE   ${(ROUTE.meta.L/1000).toFixed(1)} km`,35,310,23);
  text('WAGEN   04',344,310,23); text('PLATZ   45',594,310,23);
  for (let x=35;x<535;x+=3+Math.floor(rand()*7)) c.fillRect(x,354,rand()*4+1,58);
  text('41  045  0716',559,403,20);
  c.setLineDash([6,6]); c.lineWidth=2; c.strokeStyle='#514539';
  c.beginPath(); c.moveTo(800,0); c.lineTo(800,456); c.stroke(); c.setLineDash([]);
  text('04',865,193,78); text('WAGEN',864,225,26);
  text('45',865,322,78); text('PLATZ',864,355,26);
  c.save(); c.translate(731,329); c.rotate(-.24); c.strokeStyle='#873529a6'; c.lineWidth=5;
  for (const r of [86,77]) { c.beginPath(); c.arc(0,0,r,0,Math.PI*2); c.stroke(); }
  c.textAlign='center'; text(terminus,0,6,23,'#873529ae'); text('• 41 •',0,41,18,'#873529ae'); c.restore();
  for (let i=0;i<26000;i++) {
    c.fillStyle=rand()>.5?'#30180016':'#fff8e421'; c.fillRect(rand()*1024,rand()*456,2,1);
  }
  for (const x of [0,1024]) {
    c.globalCompositeOperation='destination-out';
    c.fillStyle='#000'; c.beginPath(); c.arc(x,225,19,0,Math.PI*2); c.fill();
  }
}, `700 20px ${TYPE}`);

export const crema = () => print(256,256,(c,rand)=>{
  const g=c.createRadialGradient(126,125,0,128,128,128);
  for (const [r,col] of [[0,'#331605'],[.77,'#491d06'],[.86,'#8f481c'],[.95,'#e5a558'],[1,'#582302']] as const) g.addColorStop(r,col);
  c.fillStyle=g; c.fillRect(0,0,256,256);
  for(let i=0;i<1100;i++) {
    const a=rand()*Math.PI*2, r=121-rand()**3*(12+10*Math.sin(3*a));
    c.fillStyle=rand()>.4?'#643110ab':'#ffd99a99';
    c.beginPath(); c.arc(128+r*Math.cos(a),128+r*Math.sin(a),rand()*2,0,Math.PI*2); c.fill();
  }
});

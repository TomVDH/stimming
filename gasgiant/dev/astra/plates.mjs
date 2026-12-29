export function random(seed) {
  return () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296;
}
export function canvas(w=1600,h=900) {
  return Object.assign(document.createElement('canvas'),{width:w,height:h});
}
export const sat = x => Math.min(1,Math.max(0,x));
export const ease = x => sat(x)**2 * (3-2*sat(x));
export const mix = (a,b,k) => a+(b-a)*k;
export function rect(g,c,x=0,y=0,w=1600,h=900) {
  g.fillStyle=c; g.fillRect(x,y,w,h);
}
export function line(g,c,x,y,u,v,w=1) {
  g.beginPath(); g.moveTo(x,y); g.lineTo(u,v);
  g.strokeStyle=c; g.lineWidth=w; g.stroke();
}
export function disc(g,c,x,y,r,h=r) {
  g.beginPath(); g.ellipse(x,y,r,h,0,0,Math.PI*2); g.fillStyle=c; g.fill();
}
export function spot(g,x,y,r,colors) {
  const ramp=g.createRadialGradient(x,y,0,x,y,r);
  colors.forEach((c,i) => ramp.addColorStop(i/(colors.length-1),c));
  rect(g,ramp,x-r,y-r,2*r,2*r);
}
export function text(g,c,x,y,size,s,face='Charon',style='') {
  g.font=`${style} ${size}px ${face}`;
  g.fillStyle=c; g.fillText(s,x,y);
}
export function image(g,img,x,y,w,a=0,opacity=1) {
  const h=w*img.height/img.width;
  g.save(); g.translate(x,y); g.rotate(a); g.globalAlpha*=sat(opacity);
  g.drawImage(img,-w/2,-h/2,w,h); g.restore();
}

// Fixed field coordinates. The plates change pointing, never the catalogue.
export function field(g, seed=4417, n=2400, magnitude=1, ink='#dce6ed') {
  const r=random(seed);
  for (let i=0;i<n;i++) {
    const x=r()*2400-400,y=r()*1700-400,s=(.37+2.2*r()**9)*magnitude;
    g.globalAlpha=.16+.8*r();
    disc(g,ink,x,y,s);
    if(s>1.4) {
      g.globalAlpha*=.22;
      disc(g,ink,x,y,s*1.8);
      g.globalAlpha*=.4;
      disc(g,ink,x,y,s*3);
    }
  }
  g.globalAlpha=1;
}

// Keep the last few rostrum exposures for scrubbing. All new artwork is
// generated at a fixed resolution so the small viewer and full screen agree.
export function store() {
  const cache=new Map();
  return (key,draw,w,h) => {
    if (!cache.has(key)) {
      if (cache.size>=6) cache.delete(cache.keys().next().value);
      const c=canvas(w,h);
      draw(c.getContext('2d'));
      cache.set(key,c);
    }
    return cache.get(key);
  };
}
export async function negatives() {
  const names='orbit0 orbit1 orbit2 orbit3 orbit4 primary polar shut wheel keel carrier launch pod watch meridian'.split(' ');
  const art={};
  // Limit in-flight requests on the local review server.
  async function load() {
    while(names.length) {
      const name=names.shift(), img=new Image();
      img.src=new URL(`./negatives/${name}.webp`,import.meta.url).href;
      await img.decode();
      art[name]=img;
    }
  }
  await Promise.all([load(),load()]);
  const stars=canvas(2000,1300);
  const sky=stars.getContext('2d');
  sky.translate(200,200); field(sky,805,2700,.55,'#a8bbc5');
  art.sky=stars;
  // A faster inner circulation and a slower outer deck. The joins use
  // feathered mattes, like the join of the cloud lid over the eye.
  for (const [key,src,radius,crop] of [['inner','polar',.228,.5],['lid','shut',.33,1]]) {
    const img=art[src], w=img.width*crop;
    const c=canvas(w,w),g=c.getContext('2d');
    image(g,img,w/2,w/2,img.width);
    g.globalCompositeOperation='destination-in';
    const fade=g.createRadialGradient(w/2,w/2,0,w/2,w/2,radius*img.width);
    fade.addColorStop(0,'black'); fade.addColorStop(.57,'black'); fade.addColorStop(1,'transparent');
    rect(g,fade,0,0,w,w); art[key]=c;
  }
  return art;
}

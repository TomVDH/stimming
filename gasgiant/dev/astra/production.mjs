// Astra's complete picture path. It has no toy, iframe or review-store dependency.
import * as GPU from 'three/webgpu';
import * as TSL from 'three/tsl';
import {makeToyFilm} from '../../../shared/film-tsl.js';
import {makeProbeCam} from '../../../shared/probecam-tsl.js';
import {PROBE_LOOKS,probeUniforms} from '../../../shared/probecam.js';
import {makeBurnIn} from '../../../shared/burnin-tsl.js';
import {titleStrip,titlePlace} from '../../../shared/burnin.js';
import {canvas,store,negatives,mix,ease,sat,rect,text} from './plates.mjs';
import {flight} from './flight.mjs';
import {documents,records} from './records.mjs';

const locked = new Set(['dome','fall','storm','near','cast','far','rim','star','sun','shade','home','violet','azure','heat','splash-planet']);

export async function production(screen) {
  const renderer=new GPU.WebGPURenderer({canvas:screen,alpha:false});
  const [art]=await Promise.all([negatives(),renderer.init(),document.fonts.load('500 64px Charon')]);
  if (!renderer.backend.isWebGPUBackend) throw Error('Astra requires WebGPU for the finished picture.');
  screen.dataset.backend='webgpu';
  const width=1600,height=900;
  renderer.setSize(width,height,false);
  const plate=canvas(width,height),g=plate.getContext('2d',{alpha:false});
  const cache=store(),source=new GPU.CanvasTexture(plate);
  // The scan starts at the head of the plate, as does RenderPipeline.
  source.flipY=false;
  source.generateMipmaps=false;
  source.minFilter=GPU.LinearFilter;
  const print=new GPU.RenderPipeline(renderer,TSL.texture(source));
  print.outputColorTransform=false;
  const camera=new GPU.OrthographicCamera(-1,1,1,-1,.1,2);
  const film=makeToyFilm(TSL,GPU,renderer,{camera,look:{fps:24,blend:0,shutter:0},
    finish:{grain:.84,hal:1.17,split:.56,roll:.62}});
  const probe=makeProbeCam(TSL,GPU,renderer);
  probe.setSize(width,height);
  const titles=makeBurnIn(TSL,GPU,renderer);
  titles.size(width,height);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let take, strips=[], last, frame;
  function load(next) {
    for(const s of strips) s.map.dispose();
    take=next;
    const face={face:'Charon',weight:500,lead:1.22,track:.016};
    strips=take.lines.map(w=>titleStrip(GPU,w.lines,{...face,track:w.big ? .13 : .016}));
    film.reset();
    film.setFinish({hal:take.haze?1.17:0});
    last=null;
    frame=-1;
    // The font loader finishes after the first synchronous projection.
    if (strips.length) document.fonts.ready.then(()=>{
      if(next===take && last && !screen.hidden) draw(...last);
    });
  }
  function draw(time,line=null) {
    last=[time,line];
    const {cut,lines}=take,{scene,secs,from,to}=cut;
    const still=reduced.matches;
    const k=sat(time/secs),u=still ? .5 : ease(k),now=1000*time;
    const zoom=mix(from.zoom,to.zoom,u);
    rect(g,'#030609');
    g.save();
    g.translate(800+800*mix(from.x,to.x,u),450-450*mix(from.y,to.y,u));
    g.scale(zoom,zoom);g.translate(-800,-450);
    const doc=documents.has(scene);
    const position=still && locked.has(scene) ? .5 : k;
    const optics=(doc ? records : flight)(g,art,cache,scene,position,still);
    g.restore();
    if (cut.year && (!optics||['log','field','notice','mag','seal'].includes(scene))) {
      g.save();
      g.shadowColor='#000';g.shadowBlur=7;
      text(g,doc?'#3c332b':'#d6dace',1436,91,32,String(cut.year));
      g.restore();
    }
    source.needsUpdate=true;
    renderer.setRenderTarget(optics?probe.input:titles.input);
    print.render();
    if(optics) {
      const {n,lines,knobs}=optics;
      probe.set(probeUniforms(PROBE_LOOKS[n],{lines,...knobs,lag:0,ghost:0}));
      probe.render(time,still);
      renderer.setRenderTarget(titles.input);
      probe.present();
    }
    const i=line??lines.findLastIndex(w=>w.from<=time);
    const strip=strips[i],w=lines[i];
    if(strip?.px) {
      const [x,y]=w.at;
      const size=Math.min(w.big ? .109 : .048,(.96-x)*8/9/strip.wide);
      const place=titlePlace(strip,size,x,y,16/9);
      const fade=line!==null||w.big||still?1:ease((time-w.from)/.22)*ease(((lines[i+1]?.from??secs)-time)/.23);
      titles.layer(0,strip,place,fade,9,1,doc? .96 : .9);
    } else titles.layer(0,null);
    titles.render(film.frame(now),time,still);
    film.render(now);
  }
  function capture() {
    draw(...last);
    const proof=canvas(416,234);
    proof.getContext('2d').drawImage(screen,0,0,416,234);
    return proof;
  }
  function show(time,line,running) {
    // The editor has a continuous clock. The print advances at 24 fps.
    const next=Math.floor(time*24);
    if (running && frame===next) return;
    frame=next;
    draw(time,line);
  }
  return {load,show,capture};
}

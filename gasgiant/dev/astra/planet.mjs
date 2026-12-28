import {connect,prepare,watchPlanet} from './projector.mjs';
import {ring} from './ring.mjs';
import {byID} from './reel.mjs';

// The left column was exposed with the six planet passes from 1c6ca22f5^.
// Keep the order and timing of those negatives fixed.
const frames = [
  ['globe',0,'Full disc · No telescope filter'],
  ['azure',3,'R · Blue telescope'],
  ['storm',2.8,'Y · Eye open'],
  ['fall',5.1,'AP · Six trajectories'],
  ['storm',5.8,'Y · Closing'],
  ['storm',9.2,'Y · Cloud cover'],
  ['dive',0,'Descent · 260 km above the clouds']
];
const width = 960, height = 540;
const status = document.querySelector('#status');
const screen = document.querySelector('iframe');
const article = document.querySelector('article');

function element(parent,tag,text = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}

function pair([id,time,title]) {
  const h = element(article,'h2');
  const tag = byID[id]?.tag;
  if (tag) {
    const link = element(h,'a',title);
    link.href = `./?remaster=x&order=All%20cuts&cut=${tag}&take=astra&at=${time}`;
  } else h.textContent = title;
  h.id = `${id}-${time}`;
  const row = element(article,'section');
  row.className = 'matched';
  return ['Before','Current'].map(label => {
    const box = element(row,'figure');
    element(box,'figcaption',label);
    const canvas = Object.assign(element(box,'canvas'),{width,height});
    canvas.setAttribute('aria-label',`${label}: ${title}`);
    return canvas.getContext('2d');
  });
}

async function render() {
  await prepare();
  const rows = frames.map(pair);
  const before = new Image();
  before.src = 'planet-before.webp';
  const original = before.decode().then(() => rows.forEach(([left],i) => {
    left.drawImage(before,0,i*height,width,height,0,0,width,height);
  })).catch(() => false);
  const engine = await connect(screen,status,false,true);
  const {S,tune} = screen.contentWindow.__gg;
  // The map and belt clocks normally advance during load and between cuts.
  // Pin only this disposable screening copy. Each shot keeps its own spin.
  for (const [key,value] of [['tMap',2620],['tC',30]]) {
    Object.defineProperty(S,key,{get:() => value,set:() => {}});
  }
  tune('cabin','off');
  for (const [i,[id,time]] of frames.entries()) {
    status.textContent = `Rendering ${i+1} of ${frames.length}`;
    if (id === 'dive') {
      S.approach = 1;
      screen.contentWindow.exposeFrame();
    } else {
      const take = ring(engine.source,id === 'globe' ? 'violet' : id);
      if (id === 'globe') {
        Object.assign(take.cut,{scope:undefined,grey:0,gain:1.42,to:{}});
        Object.assign(take.cut.from,{x:.03,y:0,lit:143,zoom:3.72,behind:53});
      }
      take.cut.year = undefined;
      engine.load(take,[]);
      engine.show(time);
    }
    // Let Film clear the last exposure before reading the next.
    for (let n=0; n<6; n++) await new Promise(requestAnimationFrame);
    rows[i][1].drawImage(await engine.capture(width,height),0,0);
  }
  status.textContent = await original === false ? 'Original frames unavailable' : '';
  watchPlanet(() => location.reload());
}

render().catch(error => { status.textContent = error.message; }).finally(() => screen.remove());

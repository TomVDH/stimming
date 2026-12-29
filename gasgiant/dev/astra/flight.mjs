import {descent,exposure} from './cuts.mjs';
import {random,rect,disc,spot,line,text,image,ease,sat,field} from './plates.mjs';

const {PI,sin,cos}=Math;
const years=[2064,2071,2078,2084,2091,2099,2104,2112,2119,2127,2132,2141,2149,
  2155,2160,2177,2188,2191,2198,2203,2211,2226,2241,2257,2279,2288];
const beats=[1.85,1.29,1.14,.96,.84,.87,.74,.59,.48,.41,.34,.43,.65,
  .32,.31,.29,.27,.25,.36,.85,.38,.4,.46,.57,.87,1.68];
const stations={2084:'कोडैकनाल',2091:'LEIDEN',2112:'東京',2119:'ПУЛКОВО',2127:'تهران',2149:'南京'};
const sensor=(n,lines,knobs={}) => ({n,lines,knobs});

function globe(g,p,phase,x,y,r,tilt) {
  image(g,p['orbit'+phase],x,y,r*4.46,tilt);
}
function primary(g,p,x,y,w,a) {
  g.save();
  g.globalCompositeOperation='lighter';
  image(g,p.primary,x,y,w,a);
  g.restore();
}
function cyclone(g,p,x,y,w,a,lid=0) {
  image(g,p.polar,x,y,w,a);
  image(g,p.inner,x,y,w*.5,a+.21*sin(a*2.7));
  if(lid>0) image(g,p.lid,x,y,w*.443,a*1.31,lid);
}
function register(g,year,meta,ink='#cbdedbd9') {
  text(g,ink,77,76,24,`${year}   ${meta}`);
  for(const x of [68,1532]) for(const y of [109,823]) {
    line(g,ink,x,y,x+(x<800?30:-30),y,2);
    line(g,ink,x,y,x,y+(y<400?19:-19),2);
  }
  for(let i=0;i<11;i++) rect(g,`hsl(0 0% ${i*9}%)`,1346+i*16,57,16,14);
}
function target(g,x,y,r,ink='#d1decba6') {
  for (const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]])
    line(g,ink,x+u*r,y+v*r,x+u*(r+22),y+v*(r+22),2);
}
function point(g,x,y,r,k=1) {
  g.save(); g.translate(x,y); g.rotate(-.18); g.globalAlpha=k;
  spot(g,0,0,7*r,['#fffef9','#dcefff51','#aacaff10','#98bcfa00']);
  for (let i=0;i<4;i++) {
    g.rotate(PI/2);
    g.beginPath(); g.moveTo(0,-r*.18); g.lineTo(12*r,0); g.lineTo(0,r*.18);
    g.fillStyle='#ecf5ff85'; g.fill();
  }
  disc(g,'#fffef6',0,0,r);
  g.restore();
}

// The occulting bar takes four seconds to settle. Only the primary and
// its diffraction pattern vanish. The faint source stays on the same pixel.
function occult(g,p,k) {
  const seal=ease((k-.16)/.33), x=709,y=405;
  rect(g,'#202832');
  image(g,p('dot',c=>field(c,92,1940,1.04)),800,450,1600);
  g.save(); g.translate(x,y); g.rotate(-.48);
  const end=-680+680*seal;
  rect(g,'#03050a',-44,end-1100,88,1100);
  disc(g,'#03050a',0,end,116);
  g.restore();
  point(g,x,y,65,1-seal*.992);
  if(seal>.97) {
    g.strokeStyle='#b6d8ff37'; g.lineWidth=2;
    g.beginPath();g.arc(x,y,116,-2.1,3.79);g.stroke();
  }
  const brightness=ease((k-.35)*7);
  point(g,992,364,6+brightness*3,.23+brightness*(.6+.14*sin(23*k)));
  if(k>.67) target(g,992,364,39);
  register(g,2031,`S 4417     ${seal<.99?'OPEN     0.06 s':'MASK     18.0 s'}`);
  text(g,'#afbacb',1303,788,24,'0.18″');
  line(g,'#afbacb',1303,799,1450,799,3);
  return sensor(17,832,{colour:0,shade:.47,blur:1.15,grain:8,noise:1.8,tintB:1.12});
}

function fleet(g,p,k,still) {
  const [i,phase]=exposure(beats,k),year=years[i],d=i/25;
  const cx=897+sin(i*4)*36,cy=416+cos(i*7)*47;
  const mag=48*14**d, tilt=-.31+.08*sin(i*5);
  image(g,p.sky,803+i*2,450,2000);
  if(i<24) {
    globe(g,p,[3,0,1,2,1,3][i%6],cx,cy,mag,tilt);
    if (i===19) image(g,p.launch,785,372,238,-.1,.84);
  } else cyclone(g,p,cx,cy,2010+440*(i-24),-.47+.1*i);
  register(g,year,`${stations[year]||'S 4417 b'}      ${String(i+1).padStart(2,'0')} / 26`);
  if (i<14) target(g,cx,cy,mag*1.24+25);
  const lens=[12,9,11,12,14,17,18,17][Math.floor(i*.30)];
  return sensor(lens,Math.round(362+670*d),{grain:9-6*d,blur:1.1-.75*d,shade:.38,
    marks:i%3===1?1:0, colour:i>13?1:0, gain:1.44, gamma:.81, noise:1.4-d, lost:still?0:.7*(1-d),
    blocks:still?0:sat(1-phase*6)*36});
}

function entry(g,p,scene,k,still) {
  const {x,y,width,angle}=descent(scene,k);
  cyclone(g,p,x,y,width,angle);
  if(scene!=='fall') return;
  for(let i=0;i<6;i++) {
    const age=sat((k-.042*i)/.76), path=ease(age);
    if(!age||age===1) continue;
    const a=.23+i*.087, d=1110-1015*path;
    const u=x+d*cos(a),v=y+d*sin(a);
    const rnd=random(221+i);
    g.save();g.translate(u,v);g.rotate(a);
    const alpha=1-ease((age-.72)/.28);
    for(let n=88;n>0;n--) {
      const j=n/88,r=(1.2+12*j)*(.61+.72*rnd());
      const dx=370*j*sat(age*5),dy=j*(sin(n*.11+i)*3+10*(rnd()-.5)+j*(17-i*4));
      g.globalAlpha=alpha*(1-j)**1.25;
      disc(g,'#18252ba4',dx,dy+4,r*1.5,r);
      disc(g,'#e0d8c7b8',dx,dy,r*1.45,r*.76);
    }
    g.globalAlpha=alpha;
    image(g,p.pod,0,0,11-6*path,PI);
    spot(g,1,0,still?8:11+sin(age*41)*3,['#fff6d8','#f77838ba','#fa681500']);
    g.restore();
  }
}

function opening(g,p,scene,k,still) {
  const closing=scene==='voyage';
  const [n,t]=exposure(closing?[1.9,1.4,1.3,1,1,1.2,1.6,2.1]:[1.8,1.1,1,2.8],k);
  const lid=closing?[0,.04,.17,.36,.64,.8,.95,1][n]:[1,.74,.28,0][n];
  const year=closing?[2318,2321,2329,2341,2366,2398,2427,2437][n]:n<2?2436:2437;
  const blank=closing && n>0 && t<.115 && !still;
  if(!blank) {
    cyclone(g,p,closing?841:798,closing?396:458,closing?2210:3220,-.26+n*.085,lid);
    register(g,year,closing?'P-39     AUTO  /  REPEAT':'P-39     CHANNEL  2');
  }
  const pulse=still||n===0?0:sat(1-(t-.115)*5);
  return sensor(14,736,{grain:6,blocks:pulse*90,errors:pulse*.45,noise:.6,
    shade:.56,colour:1,tintR:closing ? .85 : 1.02,tintB:closing?1.23:.94});
}

export function flight(g,p,cache,scene,k,still) {
  image(g,p.sky,800,450,2000);
  switch(scene) {
    case 'splash-planet':
    case 'azure': {
      const splash=scene==='splash-planet';
      cyclone(g,p,splash?471:643,splash?421:437,splash?3090:2530,-.4+.108*k);
      if(splash) {
        const shade=g.createLinearGradient(510,0,1600,0);
        shade.addColorStop(0,'#00082000'); shade.addColorStop(1,'#030617bf'); rect(g,shade);
      } else register(g,2318,'POLAR     468 nm      1 / 32');
      return sensor(17,986,{tintR:.54,tintG:.88,tintB:1.53,grain:6,blur:.67,shade:.48,sat:1.15});
    }
    case 'sun':
    case 'eclipse': {
      const eclipse=scene==='eclipse';
      primary(g,p,eclipse?754:777,eclipse?435:426,949,.035*(k+(eclipse?1:0)));
      if(eclipse) {
        const x=2210-790*k;
        disc(g,'#030408',x,570,1040);
        g.strokeStyle='#b4532e8a';g.lineWidth=3;
        g.beginPath();g.arc(x,570,1041,PI-.35,PI+.48);g.stroke();
      }
      break;
    }
    case 'star':
      primary(g,p,722,480,1870,.08*k);
      disc(g,'#060606',145+1160*k,573-214*k,14);
      break;
    case 'far': {
      globe(g,p,2,514,389,343,-.41);
      const z=1/(.68+4.2*k);
      image(g,p.carrier,1002+381*z,327+117*z,1230*z,-.14-.27*k);
      break;
    }
    case 'cast': {
      globe(g,p,0,1264,745,464,-.4);
      const x=435-287*k,y=262-131*k;
      image(g,p.launch,x,y,841-188*k,-.13);
      for(let i=0;i<6;i++) {
        const d=sat((k-i*.066-.035)/.645);
        if(!d) continue;
        const t=d*d;
        image(g,p.pod,x+186+828*t,y+46+374*d+57*(i-2)*sin(d*PI),39-33*d,.32+.53*d,1-ease(5*d-4));
      }
      break;
    }
    case 'shade': {
      cyclone(g,p,1190,887,3780,.1*k);
      const shadow=cache('shadow',c=>{
        image(c,p.launch,324,150,634);
        c.globalCompositeOperation='source-in';rect(c,'#060911');
      },648,300);
      image(g,shadow,1540-1470*k,289+335*k,212,-.2,.86);
      break;
    }
    case 'near': {
      // The camera is between the forward shield and the wheel. The hub
      // passes below frame. Its nearest spoke crosses much faster than b.
      globe(g,p,1,860-50*k,485,547,-.36);
      const x=1910-1300*k;
      image(g,p.wheel,x,1404,3930,-.62+.59*k);
      image(g,p.keel,x+298-415*k,1750,5960,.09);
      break;
    }
    case 'home':
      image(g,cache('home',c=>field(c,442,5800,.69)),800,450,1600);
      point(g,874,348,4);
      image(g,p.wheel,2190-306*k,730,2982,.35+.18*k);
      target(g,874,348,34);
      break;
    case 'port': {
      globe(g,p,0,570,335,348,-.31);
      image(g,p.pod,957-49*k,420,2227,.11);
      const b=ease((k-.12)/.77);
      g.save();g.translate(948-49*k,597);g.rotate(.078);
      g.beginPath();g.roundRect(-115,-103,225,218,17);g.clip();
      g.globalAlpha=b;
      spot(g,-17,44,180,['#d8e4dfab','#cbdedc45','#a1c4cd00']);
      const r=random(927);
      for(let j=0;j<560;j++) {
        const x=r()*238-119,y=r()*220-110;
        if(r()<b*(y+130)/245) disc(g,'#e7f6fa5a',x,y,.4+r()*1.64);
      }
      g.restore();
      register(g,2456,'BERTH 06    /    RESP.  02');
      return sensor(18,732,{colour:0,grain:7,shade:.44});
    }
    case 'rim': {
      const x=836+174*k,y=1709-109*k;
      primary(g,p,764,343,334,-.15);
      globe(g,p,4,x,y,1332,-.26);
      if(!still) for(const [beat,a] of [[.17,-1.94],[.39,-1.65],[.57,-1.35],[.81,-1.76]]) {
        const life=(k-beat)*9.3;
        if(life<0||life>.38) continue;
        g.save(); g.translate(x+1012*cos(a),y+1012*sin(a));g.rotate(-.24);
        g.scale(1,.31);g.globalCompositeOperation='lighter';
        g.globalAlpha=(1-life/.38)*(.65+.33*cos(life*48));
        for(let j=0;j<6;j++) spot(g,j*23,sin(j*17)*23,41,['#e6edff','#799eff60','#3347ff00']);
        g.restore();
      }
      break;
    }
    case 'dot': return occult(g,cache,k);
    case 'sent': return fleet(g,p,k,still);
    case 'early':
      globe(g,p,3,949,477,691,.39);
      image(g,p.launch,811,337,437,-.07,.93);
      register(g,2203,'ECHO   14    /    0119');
      return sensor(14,456,{colour:0,grain:10,blur:1.33,lost:1.8,errors:.36,blocks:25,shade:.46});
    case 'white':
      globe(g,p,1,556,448,383,-.29);
      point(g,592,470,29);
      register(g,2039,'CLEAR     64 s');
      return sensor(18,598,{blur:2.2,grain:7,halo:.3});
    case 'heat':
      cyclone(g,p,534,423,2614,.08*k);
      spot(g,534,423,182,['#fff5c8','#ff9900cc','#ff42002e','#f8140000']);
      register(g,2239,'IR    10.2 μm');
      target(g,534,423,72);
      text(g,'#f8e2cf',668,390,29,'306 K');
      return sensor(17,512,{tintR:1.72,tintG:.69,tintB:.34,shade:.51,grain:7});
    case 'violet': {
      globe(g,p,3,732,679-167*k,656,-.77);
      register(g,2291,'V     /     401 nm');
      const d=still?0:ease((k-.72)*3.6);
      return sensor(17,722,{grain:7,tintR:1.23,tintG:.71,tintB:1.66,shade:.48,lost:8*d,errors:3*d,smear:.2+d*2, gain:1+d*3});
    }
    case 'voyage':
    case 'crew': return opening(g,p,scene,k,still);
    case 'faces': {
      const i=Math.min(3,Math.floor(k*4));
      cyclone(g,p,790,400,2032+i*143,i*PI/2+.03*k);
      register(g,2441,`${['N','S','E','W'][i]}     ${[0,180,90,270][i]}°     04:17:35 UT`);
      target(g,790,400,124);
      return sensor([12,14,17,19][i],684,{marks:1,colour:1,shade:.36});
    }
    case 'fall':
    case 'storm': entry(g,p,scene,k,still); break;
    default: throw Error(`No exposure for ${scene}`);
  }
}

// Camera originals for the Earth section. Coordinates are on the negative,
// before the rostrum moves. A pin through the same star registers C, F and J.
import {engrave} from './archive.mjs';
import {exposure} from './cuts.mjs';
import {rect,disc,line,spot,image,field,text,random,ease} from './plates.mjs';

const {PI,sin,cos}=Math;
const ink='#302921', blue='#163452', red='#873021', ivory='#d6c9aa';
const mono='"Courier New",monospace',roman='Georgia,serif',hand='"Bradley Hand","Segoe Print",cursive';
const stations=[
  ['KODAIKANAL','8.I.57','तारा  4417','08 h 16 m'],
  ['LEIDEN','14.III.57','helderheid','plaat  308'],
  ['東京天文台','昭和32年5月18日','観測記録','赤経  08 h'],
  ['ПУЛКОВО','21.VII.57','вспышка','№ 2786'],
  ['تهران','۱ مهر ۱۳۳۶','روشنایی','۴۴۱۷'],
  ['南京','1957.11.26','观测记录','星等  4.1']
];
function oval(g,c,x,y,w,h,tilt=0,weight=2) {
  g.beginPath();g.ellipse(x,y,w,h,tilt,0,PI*2);
  g.lineWidth=weight;g.strokeStyle=c;g.stroke();
}
function pen(g,c,x,y,size,s,r) {
  g.save();g.translate(x,y);g.rotate(r()*.088-.044);
  for(const ch of s) {
    g.save();g.translate(0,(r()-.5)*size*.13);g.rotate((r()-.5)*.18);
    g.transform(1,0,-.1-r()*.19,1,0,0);
    text(g,c,0,0,size*(.9+r()*.16),ch,hand);
    const advance=g.measureText(ch).width;
    g.restore();g.translate(advance*.96,0);
  }
  g.restore();
}
// Hand-drawn plate codes, one path per stroke. The pen angle, baseline,
// spacing and pressure are different at each station.
const digits=[
  [[6,0,2,2,0,8,1,13,5,14,8,10,9,4,7,0,4,0]],
  [[1,4,6,0,5,14]],[[0,4,3,0,7,1,8,4,0,14,9,13]],
  [[0,2,6,0,8,2,4,7,8,8,8,12,5,14,0,13]],
  [[5,0,0,9,10,8],[7,3,7,14]],[[9,0,2,1,1,7,6,6,9,9,6,14,1,13]],
  [[8,0,3,3,1,9,2,14,7,13,9,9,7,6,1,8]],[[0,1,9,0,3,14],[2,7,8,6]],
  [[6,0,2,1,2,5,8,9,7,14,1,13,2,9,8,4,8,1,5,0]],
  [[7,7,2,7,0,5,2,1,6,0,8,3,6,11,3,15]]
];
function code(g,c,x,y,s,scale,r) {
  g.save();g.translate(x,y);g.scale(scale,scale);g.lineJoin=g.lineCap='round';
  g.transform(1,r()*.11-.06,-r()*.45,1,0,0);
  for(const ch of s) {
    for(const points of digits[ch]??[[4,13,4.5,13]]) {
      g.beginPath();g.lineWidth=.65+r()*.52;g.strokeStyle=c;
      for(let j=0;j<points.length;j+=2) g.lineTo(points[j]+r(),points[j+1]+r());
      g.stroke();
    }
    g.translate(11+r()*3,r()*2-1);
  }
  g.restore();
}
function circle(g,x,y,w,h,r,c=red) {
  g.lineWidth=2.5;g.strokeStyle=c;g.beginPath();
  for(let j=0;j<145;j++) {
    const t=j*.05+.3;
    g.lineTo(x+w*cos(t)+4*sin(t*3)+r(),y+h*sin(t)-w*.08*cos(t)+r());
  }
  g.stroke();
}
function paper(g,r,color=ivory) {
  rect(g,color,-300,-300,2200,1500);
  for(let j=0;j<130;j++) {
    const x=r()*1650,y=r()*1000;
    spot(g,x,y,8+r()*146,['#4b26070b','#94562800']);
  }
  for(let i=0;i<16000;i++) {
    rect(g,i%2?'#6341121c':'#ffffed28',r()*1700-50,r()*960-30,1+r()*4,r()*1.7);
  }
  const fold=157+r()*240;
  const shade=g.createLinearGradient(fold-150,0,fold+92,0);
  for (const [k,c] of [[0,'#48281700'],[.54,'#39140b37'],[.61,'#270f0466'],[.625,'#fff3bd35'],[1,'#fde7c700']]) shade.addColorStop(k,c);
  rect(g,shade,-200,-200,2000,1300);
}
function glass(g,which,i) {
  const survey=which==='survey',print=which==='print',r=random(873+i);
  const positive=survey&&(i===1||i===4);
  const base=positive?'#cfc6ae':['#25231e','#102029','#1b2323','#171a1b','#51473e','#121921'][i];
  const c=positive?'#201510':'#e8e5cf';
  const penInk=positive?'#242f50':'#e6cf9e';
  rect(g,base,-160,-150,1920,1200);
  g.save();g.translate(871,416);g.rotate(survey?[.02,-.24,.13,-.04,.29,-.08][i]:.02);
  const scale=survey?[.93,1.2,1.08,.91,1.24,1.09][i]:1;
  g.scale(scale,scale);g.translate(-871,-416);
  field(g,303,4900,1.1,c);
  const x=871+(print?[-31,4,30,-31][i]:0),y=416+(print?[-9,11,-12,-9][i]:0);
  const radius=survey?[9,8,10,55,7,9][i]:print?12:[16,16,20,16][i];
  spot(g,x,y,radius*5,[c,c+'73',c+'23',c+'0c',c+'00']);
  disc(g,c,x,y,radius);
  for(let n=0;n<4100;n++) {
    const a=PI*2*r(),d=radius*(.6+r()**4*4.3);
    disc(g,c+'44',x+d*cos(a),y+d*sin(a),r()*1.9);
  }
  if(survey&&i===3) {
    for(let j=-6;j<=6;j++) line(g,'#fffbd381',x+j,y-98-r()*199,x+j,y+120+r()*205,r()*1.25);
    line(g,'#fdfbf3bf',510,y,1200,y,2);
  }
  for(let n=0;n<28;n++) {
    const u=r()*1610,v=r()*904;
    line(g,c+'46',u,v,u+r()*15,v+r()*350,.3+r()*.7);
  }
  g.restore();
  if(survey) {
    const [site,date,,number]=stations[i];
    const left=i%2===0;
    g.save();g.translate(left?57:1221,68);g.rotate(left?-.034:.018);
    rect(g,'#dacba9',-5,-14,326,125);
    text(g,ink,16,32,36,site,roman);
    line(g,ink,15,46,296,46);
    text(g,ink,15,88,27,date,mono);
    g.restore();
    code(g,penInk,left?1192:174,114,'44.17',4+r(),r);
    text(g,penInk,1219,756,33,number,roman);
    if(i!==3) circle(g,871,416,78+i*6,91,r,positive?red:penInk);
    else {
      line(g,penInk,1115,254,989,352,4);
      line(g,penInk,989,352,1006,315,4);
      line(g,penInk,989,352,1027,346,4);
      pen(g,penInk,1114,247,62,'?',r);
    }
  } else {
    for(let j=-2;j<=2;j++) for(let l=-1;l<=1;l++) {
      const u=871+j*248,v=416+l*223;
      line(g,c,u-13,v,u+13,v);line(g,c,u,v-13,u,v+13);
    }
    text(g,c,85,83,30,print?`1979   /   103a-O    PL. 0${[1,2,3,1][i]}`:`1996    C C D    0${i+1}   ${[1,1,1.041,1][i].toFixed(3)}`,mono);
    if(print) circle(g,871,416,113,74,r,'#e4ae6a');
    else for(let n=0;n<=i;n++) {
      const v=n===2?525:589;
      line(g,c,1190+72*n,v,1236+72*n,v,3);
      line(g,c,1213+72*n,v-9,1213+72*n,v+9,2);
      line(g,c+'77',1213+72*n,641,1213+72*n,658);
    }
  }
}
function hole(g,r) {
  rect(g,'#89806a');
  for(let i=0;i<66000;i++) {
    const x=r()*1780-80,y=r()*1040-90,u=x-962,v=(y-411)*1.73;
    const d=Math.hypot(u,v),a=Math.atan2(v,u);
    const bend=Math.exp(-(((d-255)/207)**2));
    const m=(4+r()*27)*(1+bend),z=a+.3*sin(d*.031)+r()*.43;
    const l=13+42*r()+12*cos(x*.065+y*.033)+bend*14;
    line(g,`hsl(38 15% ${l}%)`,x,y,x+m*cos(z)*bend-6,y+m*sin(z)*bend*.61-m*(1-bend),.4+r()*2.7);
  }
  for(let i=0;i<2400;i++) {
    const a=r()*PI*2,d=167+r()*32+9*sin(17*a);
    disc(g,'#3229197c',962+d*cos(a),411+d*sin(a)*.57,r()*22);
  }
  disc(g,'#110f0c',962,411,175,101);
  disc(g,'#040403',962,441,152,69);
  for(let j=0;j<27;j++) rect(g,j%2?'#e1dac6':'#201913',1205+j*9,539,9,25);
  text(g,ivory,1212,605,24,'1 m',mono);
}
function watch(g,p,i,k,night) {
  if(i===1) {
    rect(g,'#13191c');
    for(let j=0;j<58;j++) line(g,'#605e46',j*32,0,j*31-95,900,4);
    image(g,p.meridian,779,448,1740,-.07);
  } else {
    rect(g,night?'#23364b':'#777c7e');
    if(night) {
      g.save();g.translate(300,-290);g.rotate(.14*k);g.translate(-300,290);
      field(g,232,4700,.96);g.restore();
    }
    const size=i===2?2460:1490;
    image(g,p.watch,i===2?520:986,i===2?664:548,size);
    if(night) {
      rect(g,'#07152879');
      spot(g,1054,733,145,['#ffa6478d','#f98d2600']);
      rect(g,'#ffe893',1021,724,65,16);
    }
    const r=random(131);
    for(let j=0;j<1600;j++) {
      const h=782+53*sin(j*.008)+r()*13;
      rect(g,'#141511',j,h,2,300);
    }
  }
  text(g,ivory,65,79,29,night?'1987     03:18':`${[1957,1979,1996][i]}     /     DRY RIDGE`,mono);
  if(!night) {
    g.save();g.translate(1091,769);g.rotate(-.024);
    rect(g,'#d6cbb6',0,0,429,108);
    text(g,ink,21,32,21,'NIGHT OBSERVER',mono);
    pen(g,blue,38,88,43,['A. Bell','J. Bell','S. Rana'][i],random(54+i));
    g.restore();
  }
}

function chart(g,r,x,y,w,h,series,cap) {
  text(g,ink,x,y-19,22,cap,mono);
  for(let j=0;j<=10;j++) line(g,'#41322250',x+w*j/10,y,x+w*j/10,y+h);
  for(let j=0;j<=6;j++) line(g,'#41322260',x,y+h*j/6,x+w,y+h*j/6);
  line(g,ink,x,y,x,y+h,2);line(g,ink,x,y+h,x+w,y+h,2);
  for(let s=0;s<series.length;s++) {
    const color=s?red:ink;
    g.beginPath();
    for(let j=0;j<=100;j++) {
      const u=x+w*j/100,v=y+h*(1-series[s](j/100))+(r()-.5)*5;
      g.lineTo(u,v);
      if(!s&&j%4===0) g.fillRect(u-2,v-2,4,4);
    }
    g.lineWidth=s?2:3;g.strokeStyle=color;g.stroke();
  }
}
function notebook(g,r) {
  for(let j=-2;j<17;j++) line(g,'#57728e79',0,j*68,1600,j*68,1.3);
  line(g,'#97412f9c',462,0,462,900,2);
  line(g,'#97412f9c',468,0,468,900);
  pen(g,blue,516,122,54,'21 July 1957      03.18',r);
  pen(g,blue,527,255,49,'4417 — fogging at centre',r);
  pen(g,blue,516,328,49,'new plate.    still there.',r);
  pen(g,blue,522,458,49,'04.26   changed objective',r);
  pen(g,blue,712,537,55,'no difference',r);
  circle(g,902,514,255,53,r,blue);
  for(let i=0;i<21;i++) oval(g,'#173049ac',318+sin(i)*6,442+cos(i)*8,6+i*4,6+i*1.75,.13+i*.082,1.4);
  for(let i=0;i<69;i++) disc(g,'#0f2b4763',534+8*r()**2*20,592+r()**3*21,r()*4);
  code(g,blue,1241,731,'4417',3,r);
}
function newspaper(g) {
  text(g,ink,288,102,89,'The Ridge County Record',roman,'bold');
  for(const y of [124,132,190,200,360]) line(g,ink,65,y,1526,y,y===132?4:2);
  text(g,ink,142,173,26,'VOL. LXXV     No. 14                    MONDAY, APRIL 7, 1958                    FIVE CENTS',roman);
  text(g,ink,95,314,91,'Local star flares a second time',roman,'bold');
  const columns=[
    ['RIDGE STATION, Sunday.','For the second time in less','than a year, a star too faint','to see with the naked eye has','burned a hole in a picture','taken at the observatory.'],
    ['The flare was discovered','on Saturday morning in the','same part of the sky as the','first, which was recorded on','July 21 last. The plates have','been sent away for study.'],
    ['The two events came at an','interval of exactly 258 days.','Dr. A. Bell, who was present','on both occasions, would not','be drawn on the meaning of','this coincidence.'],
    ['“We have asked for copies','of the photographs made at','other stations,” he said. “It','may be that we have been','looking at the wrong thing','all along.”']
  ];
  columns.forEach((col,j)=>col.forEach((s,i)=>text(g,ink,92+366*j,415+i*36,27,s,roman)));
  text(g,ink,795,731,53,'Council backs new water main',roman,'bold');
}
function schedule(g,r,scene,i) {
  const grid=scene==='notice'&&i===0;
  if(grid) {
    for(let j=0;j<18;j++) {
      if(j%2) rect(g,'#43886a24',0,j*59,1600,59);
      disc(g,'#302c22',94,28+j*59,12);
      const date=new Date(Date.UTC(1957,6,21+258*(j+20)));
      text(g,ink,221,43+j*59,32,`  ${j+20}      ${date.toISOString().slice(0,10)}      ${j+20}.00000         258.000`,mono);
    }
    circle(g,1128,292,157,230,r);
  } else if(scene==='notice') {
    text(g,ink,517,153,34,'29 November 1979',mono);
    text(g,ink,412,284,39,'Dear Art,',mono);
    ['I checked the clock at both ends.','The interval is 258 days exactly.','There is no rounding error.'].forEach((s,j)=>text(g,ink,412,378+j*68,40,s,mono));
    line(g,red,767,466,1192,457,4);
    pen(g,blue,1060,668,58,'Try again.',r);
  } else if(scene==='path') {
    text(g,ink,148,113,35,'1986    /    S 4417',mono);
    for(let j=0;j<27;j++){
      line(g,'#32281434',351,32+j*33,1565,32+j*33);
      line(g,'#32281434',351+j*46,0,351+j*46,900);
    }
    oval(g,ink,961,409,449,196,-.39);
    for(let j=0;j<37;j++) {
      const a=j*PI*2/37,x=961+418*cos(a)+75*sin(a)+r()*10,y=409-170*cos(a)+180*sin(a)+r()*10;
      disc(g,ink,x,y,5);line(g,ink,x-13,y,x+13,y);line(g,ink,x,y-14,x,y+14);
      if(j%6===0) text(g,ink,x+10,y-15,19,String(1979+j/6),mono);
    }
    circle(g,961,409,64,56,r);pen(g,red,1039,386,49,'?',r);
    text(g,ink,962,783,28,'residual motion    ± .002″',roman,'italic');
  } else {
    const [site,,s]=stations[i];
    text(g,ink,213,124,57,site,roman,'bold');
    text(g,ink,883,122,47,s,roman);
    line(g,ink,211,153,1414,153,4);
    const shift=i%2?0:66;
    chart(g,r,237+shift,265,956,291,[v=>.23+.67*Math.exp(-(((v-.49)*13)**2))],`S 4417      /     ${[1988,1989,1990,1991,1992,1995][i]}`);
    text(g,ink,944,651,51,'P = 258.000 d',roman,'italic');
    circle(g,1084,634,198,55,r,blue);
    code(g,blue,1274,251,'44.17',3,r);
  }
}
function analysis(g,r,scene) {
  if(scene==='paper') {
    text(g,ink,182,97,42,'PHOTOELECTRIC PHOTOMETRY OF S 4417',roman);
    line(g,ink,181,132,1433,132,2);
    for(let i=0;i<2;i++) chart(g,r,214+i*670,258,555,294,[v=>.5+(i ? .366 : -.192)*ease((.235-Math.abs(v-.5))*18)],i?'b. OBSERVED     +4.1%':'a. PREDICTED    −2.1%');
    circle(g,1157,298,171,89,r);
    text(g,ink,761,653,28,'Fig. 4.    Relative flux at conjunction, 1996.',roman,'italic');
  } else if(scene==='mag') {
    text(g,ink,382,95,45,'Letters to the Editor',roman,'italic');
    line(g,ink,203,130,1463,130,3);
    ['Contamination of the plate','A nearby variable','Gravitational lensing','An error in the clock'].forEach((s,j)=>{
      text(g,ink,456,234+89*j,53,s,roman);
      for(let l=0;l<3;l++) line(g,blue,421+r()*34,220+j*89+r()*13,1167+r()*37,186+j*89+r()*21,1+r()*4);
    });
    pen(g,blue,451,625,72,'5.   Intention',r);
    text(g,ink,1200,801,25,'MAY   2004',roman);
  } else if(scene==='ones') {
    const bits=[1957,7,21].map((n,i)=>n.toString(2).padStart(i?8:16,'0')).join('');
    text(g,ink,187,109,30,'2031     OPTICAL TELEMETRY       /       WORD   001',mono);
    for(let j=0;j<5;j++) for(let l=0;l<32;l++) {
      const x=175+l*40,y=197+j*67;
      text(g,j===3?ink:'#3d413cc4',x,y,39,j===3?bits[l]:String(Math.round(r())),mono);
      if(j===3&&bits[l]==='1') rect(g,ink,x,526,21,46);
    }
    for(const [i,x] of [163,803,1123].entries()) {
      g.strokeStyle=red;g.lineWidth=3;g.strokeRect(x,353,i?314:632,67);
      line(g,red,x+18,423,x+26,607,2);
      code(g,red,x+(i?82:172),605,['1957','07','21'][i],5,r);
    }
  } else if(scene==='dates') {
    text(g,ink,332,90,33,'TRANSLATION     /     2044     /     RECORD  03',mono);
    ['1957   07   21     FIRST PLATE','1969   07   20     MOON LANDING','1989   11   09     BERLIN','2001   09   11     NEW YORK','2044   03   16     TRANSCRIPTION','2051   10   04     —','2203   02   18     —','2456   07   21     —'].forEach((s,i)=>{
      text(g,ink,410,174+i*82,38,s,mono);
      if(i===4) line(g,red,291,530,1372,522,4);
    });
    circle(g,612,728,223,52,r);
    pen(g,red,1076,720,55,'last?',r);
  } else if(scene==='bread') {
    text(g,ink,201,113,49,'Eleven-year forecast errors, 2040–51',roman);
    ['Wheat','Births','Rainfall','Turnout','Bread','Mortality'].forEach((s,i)=>{
      const curve=x=>.44+.2*sin(11*x+i)+.1*cos(32*x+i)+.05*sin(78*x);
      chart(g,r,207+i%3*423,221+Math.floor(i/3)*277,372,184,[curve,v=>curve(v)+.03*cos(i+v*43)],s);
    });
    circle(g,808,573,224,147,r);
    text(g,ink,1134,785,24,'actual  /  decoded',mono);
  } else {
    text(g,ink,172,95,35,'RETURN  /  ALTITUDE           41 FLIGHTS        2436',mono);
    for(let j=0;j<41;j++){
      const amp=r()*.3+.18;
      g.beginPath();
      for(let n=0;n<=70;n++){
        const f=n/70;
        g.lineTo(182+j*29+sin(4*f+j)*92*(1-f)+f*j*2,158+420*f**(1+amp));
      }
      g.strokeStyle='#182435be';g.lineWidth=2.6;g.stroke();
      disc(g,red,182+j*31,578,5);
    }
    line(g,red,125,578,1514,578,2);
    text(g,red,1067,634,31,'LOSS OF SIGNAL',mono);
  }
}

const passengers=['M. HOSSEINI','A. NAIR','Y. KATO','R. DE WIT','V. ORLOV','X. CHEN'];
function ledger(g,r,cargo) {
  const c=cargo?'#ccd9cf':ink;
  if(cargo) rect(g,'#152021',-100,-100,1800,1200);
  text(g,c,155,107,51,cargo?'FREIGHT     /     2456':'Passage home     /     2443',cargo?mono:roman);
  line(g,c,154,136,1452,136,4);
  text(g,c,201,200,30,cargo?'UNIT        NET MASS          STASIS        RETURN':'BERTH       PASSENGER         TICKET        RETURN',mono);
  for(let j=0;j<6;j++) {
    const y=281+j*75;
    line(g,c,147,y-54,1431,y-54);
    const s=cargo?`${[62.4,71.7,54.6,78.1,81.9,59.7][j]} kg`:passengers[j];
    text(g,c,202,y,38,`0${j+1}`,mono);
    text(g,c,458,y,38,s,mono);
    text(g,c,904,y,38,cargo?j===5?'OPEN':'ON':`R  301${j}`,mono);
    text(g,c,1239,y,38,cargo?'—':'PAID',mono);
  }
  if(cargo) rect(g,'#e8a44e4a',874,604,244,71);
  else circle(g,1286,464,111,247,r);
}
function special(g,r,scene,i) {
  if(scene==='seal') {
    if(i===0) {
      rect(g,'#b89769',0,0,1600,900);
      for(const x of [0,1600]) line(g,'#50362b',x,-30,800,528,5);
      for(let j=0;j<130;j++) {
        const a=r()*PI*2;disc(g,'#65190e',806+108*cos(a),513+95*sin(a),r()*17+8);
      }
      disc(g,'#761d14',806,513,118,104);
      oval(g,'#a54e34',805,515,91,86,0,5);
      text(g,'#350e09',746,534,48,'4417',roman);
      pen(g,blue,600,201,58,'sealed  2044',r);
    } else {
      text(g,ink,347,264,45,'To be opened at your discretion.',mono);
      text(g,ink,401,466,71,'17 October 2058',mono);
      circle(g,742,443,404,92,r);
    }
  } else {
    text(g,ink,151,100,36,'Sleep laboratory    /    Independent accounts    /    2058',roman);
    for(let j=0;j<8;j++) {
      const x=188+j%4*334,y=185+Math.floor(j/4)*275;
      g.save();g.translate(x,y);g.rotate((r()-.5)*.12);
      rect(g,'#f2e9d287',0,0,299,230);
      text(g,blue,14,33,21,'0'+(j+1),mono);
      for(let l=0;l<3;l++) {
        const a=100+r()*12,b=71+r()*9;
        g.strokeStyle=blue;g.lineWidth=r()+.5;g.strokeRect(a,b,91,80);
        for(const u of [0,1]) for(const v of [0,1]) line(g,blue,a+91*u,b+80*v,288*u+6,209*v+11);
        oval(g,blue,144,112,15+r()*5,17+r()*4);
      }
      g.restore();
    }
  }
}

const count={
  survey:[1.4,1.16,1.12,3.7,1.29,1.93],print:[1.6,.8,1.2,2.6],chip:[1.5,1.4,2.3,1.3],
  rooms:[2.4,2.2,3.4],abroad:[2.35,1.45,1.2,1.1,1.05,1.85],notice:[2.4,4.2],seal:[3.8,3.5],symbol:[2,2,2,2]
};
export const documents=new Set([...Object.keys(count),'log','news','field','path','dome','paper','mag','ones',
  'dates','bread','sleep','lines','list','cargo']);
export function records(g,p,cache,scene,k) {
  const [i,t]=exposure(count[scene]??[1],k);
  const glassPlate=['survey','print','chip'].includes(scene);
  if(scene==='dome') watch(g,p,0,k,true);
  else {
    const plate=cache(scene+i,c=>{
      const r=random(8329+i+scene.charCodeAt(1));
      if(glassPlate) return glass(c,scene,i);
      if(scene==='field') return hole(c,r);
      if(scene==='rooms') return watch(c,p,i,0,false);
      if(scene==='symbol') {
        rect(c,'#11100e');
        const leaf=cache('leaf'+i,v=>engrave(v.canvas,i),960,960);
        image(c,leaf,984,450,918,-.017);
        return;
      }
      c.translate(800,450);c.rotate((r()-.5)*.092);c.translate(-800,-450);
      paper(c,r,scene==='news'?'#c2b9a4':scene==='log'?'#ccb993':i%2?'#c1b79f':'#d5ccb6');
      if(scene==='log') notebook(c,r);
      else if(scene==='news') newspaper(c);
      else if(['path','notice','abroad'].includes(scene)) schedule(c,r,scene,i);
      else if(['list','cargo'].includes(scene)) ledger(c,r,scene==='cargo');
      else if(['seal','sleep'].includes(scene)) special(c,r,scene,i);
      else analysis(c,r,scene);
    });
    image(g,plate,800,450,glassPlate?1600:1618+38*t);
  }
  const night=scene==='dome'||scene==='rooms'||scene==='field';
  return {n:17,lines:night?716:1016,knobs:{shade:night ? .39 : .4,grain:night?10:6,
    blur:night?1.1:.62,noise:.016,dust:.26,colour:night ? .52 : 1,marks:0,contrast:1.06,lag:0,
    tintR:scene==='dome' ? .76 : 1.02,tintB:scene==='dome'?1.12:.93}};
}

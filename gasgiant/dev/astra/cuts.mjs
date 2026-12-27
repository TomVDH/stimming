// Shooting script. The original frame is 1600 × 900. A move is the change
// in registration and scale over the shot, independent of the subject.
const lower = [-.83,-.55], right = [.14,-.51];
const cue = (from, text, at = lower, big = false) => ({from, lines:text.split('/'), at, big});
const shot = (secs, year, move, ...lines) => ({ secs, year, move, lines });
const lock = [0,0,1];
const script = {
  'splash-planet': shot(6, 0, [0,0,1.024], cue(0,'S 4417 b',[.03,.09],true)),
  sun: shot(6, 0, [-23,9,1.05]),
  eclipse: shot(12, 0, [-7,4,1.01]),
  far: shot(17, 2456, [24,-5,1.03], cue(4.2,'The ship began its turn.'),cue(11.6,'We were still falling.')),
  cast: shot(24, 2456, [-50,-17,1.05], cue(14,'The sixth berth was mine.')),
  star: shot(13, 0, [0,19,1.02]),
  shade: shot(9, 2456, [42,-22,1.04]),
  survey: shot(10.6, 1957, lock, cue(.32,'Six observatories.'),cue(3.55,'On July 21 one star/burned through the plate.')),
  log: shot(5.2, 1957, [-68,-33,1.14], cue(.65,'He changed the lens.')),
  news: shot(5, 1958, [-83,17,1.07], cue(.9,'It happened again.')),
  field: shot(6, 1958, [45,18,1.08], cue(1.6,'No one heard it land.')),
  notice: shot(6.6, 1979, [0,-54,1.08], cue(.7,'Every 258 days.'),cue(3.6,'To the minute.')),
  print: shot(6.2, 1979, lock, cue(1.7,'Only one star moved.')),
  path: shot(5.8, 1986, [55,9,1.13], cue(.85,'It went round/a patch of empty sky.')),
  dome: shot(6.4, 1987, [-21,2,1.04]),
  abroad: shot(9, 1988, lock, cue(2.2,'The dates agreed.')),
  rooms: shot(8, 1957, lock, cue(.6,'The observers retired.'),cue(4.7,'The clocks kept time.')),
  chip: shot(6.5, 1996, lock, cue(.75,'A transit should cost us light.')),
  paper: shot(5.3, 1996, [14,-56,1.08], cue(.85,'We gained 4.1 percent.')),
  mag: shot(6.4, 2004, [-44,-55,1.07], cue(1.3,'No one remembered/adding the last line.')),
  dot: shot(8.4, 2031, lock, cue(1.5,'We covered the star.'),cue(5,'The other light kept time.')),
  ones: shot(6.1, 2031, [0,-72,1.06], cue(.75,'The intervals spelled out a date.')),
  white: shot(6.2, 2039, [13,14,1.06], cue(2,'One point on the disc.',right)),
  dates: shot(7.9, 2044, [0,-142,1.05], cue(.28,'We knew the first dates.'),cue(4.2,'The rest were ahead of us.')),
  bread: shot(6, 2051, [-92,8,1.11], cue(.85,'The price of bread./Eleven years in advance.')),
  seal: shot(7.3, 2058, [0,-19,1.09], cue(.35,'We picked a day at random.'),cue(4,'It was inside.')),
  sleep: shot(6, 2058, [24,8,1.05], cue(1,'Eight strangers described/the same room.')),
  sent: shot(17.6, 2064, lock, cue(.35,'The first picture/took a lifetime.'),cue(10.3,'We had twenty more/on the way.')),
  early: shot(8, 2203, [4,1,1.03], cue(.35,'The negative is dated 2203.'),cue(4.25,'We built that ship in 2443.')),
  heat: shot(6.3, 2239, [-42,11,1.08], cue(2.1,'As warm as a hand.',right)),
  violet: shot(5.9, 2291, [19,-73,1.09], cue(1.45,'The shutter stayed open.',right)),
  azure: shot(7.2, 2318, [0,-25,1.1], cue(2.4,'Then we tried blue.',[.16,.57])),
  symbol: shot(8, 0, lock, cue(.8,'We had drawn it/before.')),
  voyage: shot(12.5, 2318, lock, cue(.44,'We left the lens fixed.'),cue(8.3,'One hundred and/nineteen years.')),
  lines: shot(5.7, 2436, [-40,-28,1.06], cue(.65,'Forty-one machines./All lost at the same height.')),
  crew: shot(6.7, 2436, lock, cue(1.4,'Then six people/came within range.')),
  faces: shot(8.5, 2441, lock, cue(.17,'North. South. East. West.'),cue(4.52,'It faced every camera.')),
  list: shot(4.6, 2443, [-50,-36,1.07], cue(.3,'Six return tickets.')),
  cargo: shot(5.3, 2456, [0,-54,1.11], cue(.72,'On the ship’s copy/we went by weight.')),
  home: shot(7.6, 2449, [0,0,1.07], cue(2.3,'That one is home.')),
  port: shot(7, 2456, [26,-10,1.09], cue(1.18,'Two breaths a minute.')),
  near: shot(10.8, 2456, [12,-9,1.03], cue(.48,'Five are still asleep.'),cue(5.45,'Today is the last date/on the list.')),
  rim: shot(9.3, 0, [0,36,1.018], cue(3.38,'It stayed open.',[.21,-.34])),
  fall: shot(13, 0, lock),
  storm: shot(10.4, 0, lock, cue(4.6,'You are the reply.',right))
};

export function direct(id) {
  const {lines,move,year,secs} = structuredClone(script[id]);
  const from = {x:0,y:0,zoom:1};
  const to = {x:move[0]/800,y:-move[1]/450,zoom:move[2]};
  const cut = {id:`${id}:astra`, scene:id, from, to, secs, year};
  return {cut, lines, in:0, out:secs, haze:true};
}

export function descent(scene, k) {
  // One camera move on two reels. The join keeps its angular speed.
  const t = scene === 'fall' ? k*13 : 13 + k*10.4;
  return {x:654-6*t, y:348+4*t, width:2040*1.036**t, angle:-.26+.021*t};
}

// These frames identify the subject even at filmstrip size.
export function proofTime(scene) {
  return ({dot:.83, voyage:.38, crew:.89, sent:.72, fall:.54, near:.61, survey:.55,
    rim:.29, cast:.45, violet:.52, early:.35, chip:.51, seal:.77, notice:.73,
    symbol:.1, dates:.82, far:.6, rooms:.47, shade:.47})[scene] ?? .61;
}

export function exposure(weights, k) {
  const sum = weights.reduce((a,b) => a+b);
  let t = k*sum;
  for (const [i,d] of weights.entries()) {
    if (t < d || i === weights.length-1) return [i,t/d];
    t -= d;
  }
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { ALT_TOP, ALT_DEEP, BROWN_TOP, WATER_BASE, DEPTH_STOPS, LAYERS, trackPosition, cycloneTrack, cycloneFlow, levelHull, stepHull, crushView, frameBend, furnaceLoad, gasKelvin, bar, diveSpeed, entryChar, airLoad, deckWind, cavityRattle, pressureLoad, meterState, paneRain } from '../gasgiant/src/world.ts';
import { TW_MAX, nearCount, twisterUniforms } from '../gasgiant/twisters.js';
import { cabinTransfer, GI_W } from '../gasgiant/src/bulkhead.ts';
import { ARRIVALS, SHEDDING, LOSSES, WAKE_GROUPS, WAKE_STEPS, companion, stormPosition, wakePoint, writeWake } from '../gasgiant/src/world.ts';

test('probes cross from above in succession and hold their distance before failure', () => {
  const crossings = [];
  for (const [i,h] of LOSSES.entries()) {
    const offset = alt => companion(i,alt).map((x,k)=>x-stormPosition(alt)[k]);
    let alt = ARRIVALS[i];
    assert.ok(offset(alt)[1]>0.5*Math.hypot(offset(alt)[0],offset(alt)[2]));
    while (alt>190 && offset(alt)[1]>0) alt--;
    crossings.push(alt);
    const distance = Math.hypot(...offset(h));
    assert.ok(distance>(i===2 ? 40 : 20));
    assert.ok(Math.abs(distance-Math.hypot(...offset(h+12)))<1);
    assert.ok(offset(h)[1]<0);
    assert.deepEqual(companion(i,h-12),companion(i,h));
    assert.ok(offset(h-12)[1]>0, 'the capsule has passed below the wreck');
    if (i===2) assert.ok(offset(h-6)[2]>0, 'the wreck is behind the turning capsule');
  }
  assert.ok(crossings[0]>crossings[1]+8 && crossings[1]>crossings[2]+8);
  assert.ok(SHEDDING[0]>SHEDDING[1] && SHEDDING[1]>LOSSES[2]);
});

test('wake parcels leave the hull, drift in the wind and meet stronger shear inside a front', () => {
  const release = -269;
  const parcel = wakePoint(2,release,1,0,false);
  assert.deepEqual(wakePoint(2,release,0,0,false).position,companion(2,release));
  assert.notDeepEqual(parcel.position,companion(2,release+1));
  assert.deepEqual(wakePoint(2,release,1,0,true).position,companion(2,release+1,true));
  assert.ok(parcel.shear>wakePoint(2,-280,1,0,false).shear);
});

test('the wake arrives with the probe and lengthens through the chamber', () => {
  const wake = new Float32Array(12*WAKE_STEPS);
  const bounds = new Float32Array(12*WAKE_GROUPS);
  let previous = 0;
  for (const h of [211,90,-35,-120,-190,-246,-341]) {
    const eye = stormPosition(h);
    writeWake(wake,bounds,2,h,eye,-1,false,[11.58,-40.37]);
    let p = companion(2,h).map((v,k)=>v-eye[k]);
    let length = 0;
    for (let j=0;j<WAKE_STEPS;j++) {
      const index = (2*WAKE_STEPS+j)*4;
      const q = Array.from(wake.slice(index,index+3));
      length += Math.hypot(...q.map((v,k)=>v-p[k]));
      p = q;
    }
    if (h===211) assert.ok(p[1]>15, 'the wake reaches above the window on arrival');
    assert.ok(length>previous);
    previous = length;
  }
  assert.ok(previous>180);
});

test('the survivor recedes after the hook and follows the Nave aisle through Indigo', () => {
  const offset = (h,axis) => companion(2,h,false,axis).map((v,k)=>v-stormPosition(h)[k]);
  const axis = [14,-39];
  assert.ok(offset(-21,axis)[2]>axis[1]);
  assert.ok(offset(-28,axis)[0]<axis[0]);
  assert.ok(offset(-35,axis)[2]<axis[1]);
  assert.ok(offset(-35,[17,-39])[0]>offset(-35,axis)[0]);
  let north = 0;
  for (let h=-31;h>=-150;h--) {
    const [x,,z] = offset(h);
    assert.ok(-z>north && x/(-z)<0.47, 'recede into the scene, not out of the right edge');
    north = -z;
  }
  for (const h of [-165,-175,-193]) {
    const [x,,z] = offset(h);
    assert.ok(0.243*x-0.97*z>120);
  }
  for (let h=-226;h>=-246;h--) {
    const [x,y,z] = offset(h);
    const bend = Math.sin(0.09817*(-230-h-y));
    assert.ok(Math.hypot(x-3+3.4*bend,0.58*(z+9-6.2*bend))<6.8);
  }
  assert.ok(offset(-193)[0]>20 && offset(-262)[0]<0);
  for (let h=32;h>=-350;h--) {
    const a = offset(h), b = offset(h-1);
    const cosine = a.reduce((s,x,k)=>s+x*b[k],0)/(Math.hypot(...a)*Math.hypot(...b));
    assert.ok(cosine>Math.cos(3*Math.PI/180), `jump at ${h} km`);
    assert.ok(companion(2,h)[1]>companion(2,h-1)[1], `rise at ${h} km`);
  }
});

test('indirect light returns to the front wall from both halves of the port', () => {
  const map = cabinTransfer();
  const at = (x, y, source) => map[4 * (y * GI_W + x) + source];
  // The aperture and wall are coplanar. Direct light cannot reach here.
  for (const row of [2, 5, 7]) {
    const left = at(1, row, 0), right = at(1, row, 1);
    assert.ok(left > right && right > 0);
    assert.equal(left, at(12, row, 1));
    assert.equal(right, at(12, row, 0));
    // Switching the side slit mirrors its contribution to the wall.
    assert.equal(at(1, row, 2), at(12, row, 3));
    assert.equal(at(1, row, 3), at(12, row, 2));
  }
  assert.ok(at(11, 5, 3) > at(1, 5, 3));
  assert.ok(Math.max(...map) < 255, 'no clipped bounce weights');
});

test('the horn fails before the display, independent of descent rate', () => {
  for (const rate of [0.85, 1.35]) {
    let state = 0;
    let warningSeconds = 0;
    const seen = new Set();
    for (let h = -300; h > -470; h -= diveSpeed(h, 5)*rate/30) {
      state = meterState(h, warningSeconds, state);
      if (state === 2) assert.ok(bar(h) >= 145 && gasKelvin(h) >= 745);
      if (state >= 3 && warningSeconds < 6.45) assert.equal(state, 3);
      if (warningSeconds > 6.5 && warningSeconds < 7.3) assert.ok(state > 3 && state < 4);
      if (state >= 3 && state < 4) warningSeconds += 1 / 30;
      seen.add(Math.floor(state));
      if (state === 4) {
        assert.ok(h < -409 && h > -450);
        assert.ok(Math.abs(warningSeconds - 7.3) < 0.04);
        assert.equal(meterState(h, 0, state), 4);
        assert.equal(meterState(ALT_TOP, 0, state), 0);
        break;
      }
    }
    assert.deepEqual([...seen], [0, 1, 2, 3, 4]);
  }
  assert.equal(meterState(-505, 0, 0), 4, 'jumping to the Furnace skips the alarm');
});

test('pressure releases before the hot glass and liner cool', () => {
  const cold = gasKelvin(-470);
  const hot = gasKelvin(ALT_DEEP);
  const start = furnaceLoad(cold, cold, bar(-470));
  const rush = furnaceLoad(hot, cold, bar(ALT_DEEP));
  const hold = furnaceLoad(hot, hot, bar(ALT_DEEP));
  const lifted = furnaceLoad(hot, hot, bar(-470));
  assert.equal(start.glass, 0);
  assert.equal(rush.glass, 1);
  assert.ok(rush.seal < hold.seal);
  assert.equal(rush.pinch, hold.pinch);
  assert.equal(lifted.pinch, 0);
  assert.equal(lifted.seal, hold.seal);
  assert.equal(lifted.glass, hold.glass);
  const pinch = pressure => furnaceLoad(hot, hot, pressure).pinch;
  assert.ok(pinch(bar(-495)) > 0 && pinch(bar(-495)) < 0.05, 'gentle flex in Last');
  assert.ok(pinch(bar(-580)) > 0.35, 'visible distortion before the rail snaps');
  for (const threshold of [770, 870, 917]) {
    assert.ok(pinch(threshold) - pinch(threshold - 0.01) >= 0.1, 'a joint snaps without easing');
  }
});

test('the frame bows, holds, then keeps its folds on the way up', () => {
  assert.deepEqual(frameBend(300, 300), { bow: 0, rail: 0, cheek: 0, slip: 0 });
  const held = frameBend(769, 769);
  assert.equal(held.bow, 1);
  assert.equal(held.rail, 0);
  assert.equal(frameBend(770, 770).rail, 1);
  assert.equal(frameBend(869, 869).cheek, 0);
  assert.equal(frameBend(870, 870).cheek, 1);
  assert.equal(frameBend(917, 917).slip, 1);
  assert.deepEqual(frameBend(300, 880), { bow: 0, rail: 1, cheek: 1, slip: 0 });
});

test('the cabin folds twice and cuts to silence within a quarter second', () => {
  const first = crushView(90/4800);
  assert.ok(first.fold>0 && first.fold<0.5);
  assert.equal(first.black,0);
  assert.ok(crushView(160/4800).fold>first.fold);
  const closed = crushView(240/4800);
  assert.equal(closed.fold,1);
  assert.equal(closed.black,1);
  assert.ok(closed.silent);
});

test('the blackout hides the return to orbit and keeps the cut silent', () => {
  assert.deepEqual(crushView(-1), { black: 0, orbit: false, silent: false, fold: 0 });
  let previous = crushView(0);
  for (let i = 1; i <= 100; i++) {
    const frame = crushView(i / 100);
    if (frame.orbit !== previous.orbit) {
      assert.equal(previous.black, 1);
      assert.equal(frame.black, 1);
    }
    if (frame.black===1 || frame.orbit) assert.ok(frame.silent);
    assert.ok(frame.orbit ? frame.black <= previous.black : frame.black >= previous.black);
    previous = frame;
  }
  assert.deepEqual(previous, { black: 0, orbit: true, silent: true, fold: 1 });
});

test('pressure builds through the voids without masking transition rattles', () => {
  assert.ok(pressureLoad(0) < pressureLoad(-250));
  assert.ok(pressureLoad(-250) < pressureLoad(-550));
  assert.equal(pressureLoad(ALT_DEEP), 1);
  for (const { top, bot, kind } of LAYERS) {
    const middle = (top + bot) / 2;
    assert.equal(cavityRattle(top, 0, 1), 0);
    assert.equal(cavityRattle(middle, 1, 1), 0);
    const quiet = cavityRattle(middle, 0, 1);
    if (kind === 'void' || kind === 'dark') assert.ok(quiet > 0 && quiet < 0.32);
    else assert.equal(quiet, 0);
  }
});

test('wind opens into each thick deck and fades past both boundaries', () => {
  for (const { top, bot } of LAYERS.filter(layer => layer.kind === 'deck')) {
    for (const [h, inward] of [[top, -1], [bot, 1]]) {
      const outside = deckWind(h - 5 * inward, 3);
      const edge = deckWind(h, 3);
      const inside = deckWind(h + 4 * inward, 3);
      assert.ok(outside.open < edge.open && edge.open < inside.open);
      assert.ok(edge.level > 3 * outside.level && edge.level > inside.level);
      assert.equal(deckWind(h, 0).level, 0);
      assert.deepEqual(edge, deckWind(h, -3));
    }
  }
  assert.ok(deckWind(-25, 4).level < 0.001);
});

test('load peaks through cloud and shear even as the dive slows', () => {
  const clear = airLoad(-25, 5);
  for (const h of [22, 12, -58, -63, -110, -118.7, -129, -136.4, -244, -470]) {
    assert.equal(airLoad(h, 0), 0);
    assert.ok(airLoad(h, 2.4) > clear * 2);
    assert.equal(airLoad(h, -2.4), airLoad(h, 2.4));
  }
  assert.ok(airLoad(-124, 5) < airLoad(-129, 2.4) / 2);
  assert.ok(airLoad(-58, 5) > airLoad(-53, 5) * 3);
});

test('the pane collects rain only from Brown through Water', () => {
  for (let h = ALT_TOP; h >= ALT_DEEP; h--) {
    if (h >= BROWN_TOP || h <= WATER_BASE) assert.equal(paneRain(h), 0);
    else assert.ok(paneRain(h) > 0 && paneRain(h) <= 1);
  }
  assert.ok(paneRain(-95) > paneRain(-63));
});

test('the cyclone slows at the wall and clears the throat in the original passage time', () => {
  let duration = 0;
  for (let h = -262; h > -470; h--) duration += 1 / diveSpeed(h, 5);
  assert.ok(duration > 67 && duration < 72, 'about 70 seconds at 1×');
  assert.ok(diveSpeed(-370, 5) < diveSpeed(-290, 5));
  assert.ok(diveSpeed(-435, 5) > diveSpeed(-290, 5));
});

test('the capsule approaches from outside the rim and spirals into the open throat', () => {
  const radius = h => Math.hypot(...cycloneTrack(h).centre);
  const stop = DEPTH_STOPS.find(s => s.name === 'Ultra-cyclone');
  assert.ok(radius(stop.alt) > 560 && radius(stop.alt) < 690, 'the nearer pit still fits in the first view');
  assert.ok(radius(-320) > 280 && radius(-350) < 280, 'cross the lip from above');
  assert.ok(radius(-270) - radius(-280) < radius(-310) - radius(-320), 'inflow accelerates');
  let arc = 0, straight = 0, approach = 0, coast = 0, rideAngle = 0;
  for (let h = -262; h > -470; h--) {
    const [x, z] = cycloneTrack(h).centre;
    const [u, v] = cycloneTrack(h - 1).centre;
    assert.ok(radius(h - 1) <= radius(h) + 1e-6);
    const turn = Math.atan2(x*v - z*u, x*u + z*v);
    arc += turn;
    const seconds = 1 / diveSpeed(h, 5);
    const track = cycloneTrack(h - 1);
    if (track.heading === cycloneTrack(-262).heading) {
      assert.ok(Math.abs(track.bearing - track.heading) < 0.04, 'crosswinds keep the eye ahead');
      assert.equal(track.drift, 0, 'the sweep waits for capture');
      straight += seconds;
    }
    if (radius(h) > 280) approach += seconds;
    else if (radius(h) > 100) { coast += seconds; rideAngle += turn; }
  }
  assert.ok(straight > 13 && straight < 16, 'hold the mean course until the feeder');
  assert.ok(radius(-262) - radius(-302) > 90, 'close the distance before turning');
  assert.ok(approach > 26 && approach < 31, 'cross the lip after about 28 seconds');
  assert.ok(coast > 20 && Math.abs(rideAngle) > 0.7, 'ride the wall before entering the throat');
  assert.ok(Math.abs(arc) > Math.PI / 2 && Math.abs(arc) < Math.PI, 'one lateral sweep');
  assert.ok(Math.abs(radius(-470) - 40) < 1e-6);
});

test('the shield leaves soot through the coast, then the ammonia deck washes it off', () => {
  assert.ok(diveSpeed(155, 10) < diveSpeed(240, 10));
  const burnt = entryChar(0, 155, 1, 6);
  assert.equal(burnt, 1);
  assert.equal(entryChar(burnt, 42, 0, 5), burnt);
  const washed = entryChar(burnt, 10, 0, 1);
  assert.ok(washed > 0 && washed < burnt);
  assert.equal(entryChar(washed, 25, 0, 1), washed);
  assert.equal(entryChar(washed, 0, 0, 1), 0);
});

test('the hull leans into the turn through three dry fog crossings', () => {
  for (const h of [-282, -307, -334]) {
    assert.ok(cycloneFlow(h).mist > 0.9);
    assert.equal(cycloneFlow(h-10).mist, 0);
    assert.equal(paneRain(h), 0);
  }
  assert.ok(diveSpeed(-282, 5) < diveSpeed(-282, 5, true));
  assert.ok(diveSpeed(-307, 5) > diveSpeed(-307, 5, true));
  for (const fps of [20, 60, 120]) {
    const hull = levelHull();
    for (let i = 0; i < 25*fps; i++) {
      stepHull(hull, -262 - 3*i/fps, 3, 1/fps, false);
      assert.ok(hull.bank >= 0 && hull.bank < 7, 'no slalom on approach');
    }
    assert.ok(hull.bank > 3 && hull.yaw < -1 && hull.pitch < 0);
    for (let i = 0; i < 6*fps; i++) stepHull(hull, -337, 0, 1/fps, false);
    assert.ok(Object.values(hull).every(x => Math.abs(x) < 0.01), 'the seat settles');
    stepHull(hull, -286, 3, 1/fps, true);
    assert.deepEqual(hull, levelHull(), 'reduced motion levels the hull');
  }
});

test('the upper void keeps both close funnels live when the second drifts past 60 km', () => {
  const positions = new Float32Array(TW_MAX * 4);
  const axis = new Float32Array(positions.length);
  const bounds = new Float32Array(positions.length);
  twisterUniforms(165, positions, axis, bounds, BROWN_TOP);
  assert.ok(Math.hypot(positions[4], positions[5]) > 60);
  assert.equal(nearCount(60), 2);
  assert.equal(nearCount(0), 0);
  assert.equal(nearCount(110), 3);
  assert.equal(nearCount(1000), TW_MAX);
});

test('lowering the floor extends each funnel without moving its ceiling or widening its wall cloud', () => {
  const columns = floor => {
    const arrays = Array.from({ length: 3 }, () => new Float32Array(TW_MAX * 4));
    twisterUniforms(0, ...arrays, floor);
    return arrays;
  };
  const [, oldAxis, oldBounds] = columns(-40);
  const [, axis, bounds] = columns(LAYERS.find(l => l.id === 'upper void').bot);
  for (let i = 0; i < axis.length; i += 4) {
    assert.ok(axis[i] < BROWN_TOP && axis[i + 1] > oldAxis[i + 1]);
    assert.equal(axis[i] + axis[i + 1], oldAxis[i] + oldAxis[i + 1]);
    assert.equal(bounds[i + 2], oldBounds[i + 2]);
  }
});

test('each Depth notch reaches an interior view and the free dive passes through it', () => {
  assert.equal(DEPTH_STOPS.length, LAYERS.length + 2);
  assert.equal(DEPTH_STOPS[0].alt, ALT_TOP);
  assert.equal(DEPTH_STOPS.at(-1).alt, ALT_DEEP);
  for (const [i, layer] of LAYERS.entries()) {
    const { alt } = DEPTH_STOPS[i + 1];
    assert.ok(alt < layer.top && alt > layer.bot, layer.id);
    assert.equal(trackPosition(alt), i + 1);
    assert.equal(trackPosition(layer.top), i + 0.5);
  }
});

test('Depth increases continuously across thin decks, voids and the final descent', () => {
  assert.equal(trackPosition(ALT_TOP), 0);
  assert.equal(trackPosition(ALT_DEEP), DEPTH_STOPS.length - 1);
  for (const { top } of LAYERS) {
    const before = trackPosition(top + 0.001);
    const after = trackPosition(top - 0.001);
    assert.ok(after > before && after - before < 0.001, `${top} km`);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { direct, descent } from './cuts.mjs';
import { aperture, remaster } from './remaster.mjs';
import { base, duration, locate, orders, original, reframe, remap, runs, scenes, sequence, stretch } from './reel.mjs';

test('Review trims and titles cannot change the originals or saved order', () => {
  const source = { CUTS:[{id:'dot',secs:6,from:{zoom:1},to:{zoom:2}}], WORDS:[{cut:'dot',from:0,lines:['Original']}] };
  const saved = { orders:{Film:['dot','missing','sent@now']}, trims:{dot:[1,5]},
    words:{dot:[{from:2,lines:['My text']}]}, texts:{Film:{}} };
  const before = structuredClone({source,saved});
  const list = orders(saved)['Saved: Film'];
  assert.deepEqual(list,['dot','sent@now']);
  list.reverse();
  assert.deepEqual(original(source,saved,'Saved: Film','dot').lines,[]);
  const edit = original(source,saved,'All cuts','dot');
  assert.equal(edit.lines[0].lines[0],'My text');
  edit.lines[0].lines[0] = 'Revision';
  stretch(edit,12);
  reframe(edit,'zoom',1.5);
  assert.deepEqual([edit.in,edit.out,edit.lines[0].from,edit.cut.to.zoom],[2,10,4,3]);
  const other = direct('dot');
  assert.equal(remap(6,edit,other),4.2);
  assert.equal(remap(0,other,edit),2);
  assert.deepEqual({source,saved},before);
});

test('Reel seek, soundtrack and cuts share the trimmed clock', () => {
  const take = (id,side) => ({in:1,out:side === 'astra' ? 5 : 9,lines:id === 'near' ? [{from:3}] : []});
  const ids = ['splash-planet','dot@now','chip','near'];
  const decisions = { dot:{pick:'astra'}, chip:{keep:'drop'}, near:{later:true} };
  const film = sequence(ids,decisions,null,take);
  assert.deepEqual(film.marks,[0,4,12]);
  assert.equal(film.echo,4.6);
  assert.deepEqual(locate(film,0),{id:'dot@now',side:'astra',t:1});
  assert.deepEqual(locate(film,1/3),{id:'near',side:'claude',t:1});
  assert.equal(locate(film,1).t,8.999);
  assert.equal(sequence(ids,decisions,'astra',take).time,8);
  assert.equal(sequence(ids,decisions,'claude',take).time,16);
  assert.equal(locate(sequence(['chip'],decisions,null,take),0),null);
});

test('Every available scene has an independent take with a usable clock', () => {
  const takes = new Map();
  for (const {id} of scenes) {
    const take = direct(id);
    assert.notEqual(take.cut.id,id);
    assert.ok(duration(take)>0);
    for (const line of take.lines) assert.ok(line.from >= 0 && line.from < take.out);
    takes.set(id,take);
  }
  assert.equal(takes.size,45);
  for (const order of Object.values(runs)) for (const id of order) assert.ok(takes.has(base(id)));
  const {time} = sequence(runs['Astra order'],{},'astra',id => takes.get(id));
  assert.ok(time >= 165 && time <= 195);
  assert.deepEqual(descent('fall',1),descent('storm',0));
  const a = direct('near');
  a.lines[0].at[0]=0;
  assert.notEqual(direct('near').lines[0].at[0],0);
});

test('Remaster joins the fall to the closing eye and preserves the source', () => {
  const from = {x:-.3,y:.2,zoom:.7,range:9000,lit:195};
  const source = {CUTS:['fall','storm'].map(id => ({id,secs:6,from,to:{}})),WORDS:[]};
  const before = structuredClone(source);
  const fall = remaster(source,'fall'), storm = remaster(source,'storm');
  assert.deepEqual({...fall.cut.from,...fall.cut.to},storm.cut.from);
  assert.equal(fall.cut.spin[1],storm.cut.spin[0]);
  assert.equal(fall.opening,storm.opening);
  assert.ok(aperture(0,storm.opening) < 0);
  assert.equal(aperture(1,storm.opening),1);
  assert.equal(aperture(2.3,storm.opening),2.3);
  const [a,b] = storm.cut.shuts;
  assert.ok(a > 0 && b > a && b < storm.out);
  stretch(storm,storm.out / 2);
  assert.deepEqual(storm.cut.shuts,[a/2,b/2]);
  reframe(fall,'zoom',2);
  assert.deepEqual(source,before);
  assert.equal(remaster(source,'storm').cut.from.zoom,storm.cut.from.zoom);
});

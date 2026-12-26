import test from 'node:test';
import assert from 'node:assert/strict';
import { direct } from './cuts.mjs';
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
  const other = direct(source.CUTS[0],'dot');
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
    const probes = Array.from({length:26},(_,i) => ({year:2064+i,from:{}}));
    const source = {id,from:{},to:{},probes};
    const take = direct(source,id);
    assert.notEqual(take.cut.id,id);
    assert.ok(duration(take)>0);
    for (const line of take.lines) assert.ok(line.from >= 0 && line.from < take.out);
    takes.set(id,take);
  }
  assert.equal(takes.size,45);
  for (const order of Object.values(runs)) for (const id of order) assert.ok(takes.has(base(id)));
  const {time} = sequence(runs['Astra order'],{},'astra',id => takes.get(id));
  assert.ok(time >= 165 && time <= 195);
  const approach = takes.get('fall').cut, storm = takes.get('storm').cut;
  assert.deepEqual({...approach.from,...approach.to},storm.from);
  assert.equal(approach.spin[1],storm.spin[0]);
  assert.equal(approach.gain,storm.gain);
});

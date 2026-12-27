import { byID, byTag, base, scenes, orders, original, clamp, duration, remap, sequence, stretch, rounded, locate, reframe } from './reel.mjs';
import { direct, proofTime } from './cuts.mjs';
import { remaster, remasterProof } from './remaster.mjs';
import { ring, ringProof } from './ring.mjs';
import { connect, watchPlanet } from './projector.mjs';

const $ = selector => document.querySelector(selector);
const make = (tag, text = '') => Object.assign(document.createElement(tag), {textContent: text});
const button = (text, act) => Object.assign(make('button', text), {onclick: act, className:'sg-btn'});
const pressed = (el, on) => el.setAttribute('aria-pressed', String(!!on));
const query = new URLSearchParams(location.search);
const solo = query.has('solo');
const master = !solo && query.has('remaster');
const second = master && query.get('remaster') === 'x';
const proofAt = second ? ringProof : master ? remasterProof : proofTime;
const sides = solo ? ['astra'] : ['claude', 'astra'];
const others = side => side === 'astra' ? 'claude' : 'astra';
const author = s => s === 'astra' ? 'Astra' : 'Claude';
const clock = s => {
  const tenths = Math.round(s * 10);
  return `${Math.floor(tenths / 600)}:${((tenths % 600) / 10).toFixed(1).padStart(4, '0')}`;
};
const read = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
const origin = query.get('store') || 'gasgiant-cuts';
const key = `s4417b:astra:${second ? 'ring' : master ? 'remaster' : '2'}:${solo?'solo:':''}${origin}`;
const saved = solo ? {} : read(origin);
const library = orders(saved);
if (master) library['Storm study'] = ['azure','voyage','crew','rim','fall','storm'];
const state = {
  order: library[`Saved: ${saved.name}`] ? `Saved: ${saved.name}` : 'All cuts',
  edits: {}, decisions: {}, history: {}, lists: {}, ...read(key)
};
if (Object.hasOwn(library, query.get('order'))) state.order = query.get('order');
if (!Object.hasOwn(library, state.order)) state.order = 'All cuts';
let id = byTag[query.get('cut')]?.id ?? state.id ?? 'dot';
let side = !solo && query.get('take') === 'claude' ? 'claude' : 'astra';
let run = false, compare = false, blind = false, assembly = false, filter = '';
let engine, reel, take, t, last, frame, notification, selectedLine = null, generating = false;
const rolls = new Map(), index = new Map(), proofs = new Map();
const votes = key => state.decisions[base(key)] ?? {};
const sequenceIDs = () => state.lists[state.order] ?? library[state.order];
const slot = (id, side) => side === 'astra' ? `astra/${base(id)}` :
  `claude/${state.order.startsWith('Saved: ') ? state.order : 'default'}/${id}`;
const label = (s, name = id) => blind ? `Take ${rolls.get(base(name)) === s ? 1 : 2}` : author(s);
const variants = name => blind && rolls.get(base(name)) === 'astra' ? [...sides].reverse() : sides;
function toast(text) {
  const o = $('output');
  o.textContent = text;
  o.hidden = false;
  clearTimeout(notification);
  notification = setTimeout(() => o.hidden = true, 2500);
}
function save() {
  state.id = id;
  if (!blind) state.version = $('#version').value;
  try { localStorage.setItem(key, JSON.stringify(state)); }
  catch { toast('Storage full. Export your review before leaving.'); }
}
function fresh(id, side) {
  if (side === 'claude') return original(engine.source,saved,state.order,id);
  return master ? (second ? ring : remaster)(engine.source,base(id)) : direct(base(id));
}
function get(id, side) {
  const k = slot(id, side);
  if (!index.has(k)) {
    const take = fresh(id, side);
    const edit = state.edits[k];
    if (edit) {
      const { secs, how, framing, ...data } = edit;
      stretch(take,secs);
      Object.assign(take, structuredClone(data));
      for (const [key, value] of Object.entries(framing ?? {})) reframe(take,key,value);
      if (take.cut.pages) take.cut.how = how;
    }
    index.set(k, take);
  }
  return index.get(k);
}
function snapshot(take) {
  const {cut, lines, note, fave, haze} = take;
  const {x,y,zoom} = cut.from;
  return structuredClone({lines, note, fave, haze, in:take.in, out:take.out,
    secs:cut.secs, how:cut.how, framing:{x,y,zoom}});
}
function edit(mutator, redraw = true, coalesce = '') {
  const k = slot(id, side);
  const past = state.history[k] ??= [];
  const previous = past.at(-1);
  if (!coalesce || previous?.field !== coalesce || Date.now() - previous.at > 1400) {
    past.push({at:Date.now(), field:coalesce, data:snapshot(take)});
    if (past.length > 16) past.shift();
  }
  mutator(take);
  state.edits[k] = snapshot(take);
  changed(redraw);
}
function changed(redraw) {
  if (redraw) selectedLine = null;
  proofs.delete(slot(id, side));
  save();
  stop();
  t = clamp(t, take.in, take.out - 0.001);
  updateReel();
  load();
  if (redraw) refresh();
  else {
    paint();
    $('#undo').disabled = false;
  }
}
function vote(name, values) {
  if (assembly) stop();
  if (!solo && values.pick && $('#version').value) $('#version').value = '';
  state.decisions[base(name)] = { ...votes(name), ...values };
  save();
  updateReel();
  if ($('#proofs').open) {
    contact();
    rail();
    return;
  }
  refresh();
}
function updateReel() {
  reel = sequence(sequenceIDs(), state.decisions, $('#version').value || null, get);
  if (state.order.startsWith('Saved: ') && saved.texts?.[state.order.slice(7)]) reel.echo = 0;
  engine.music(reel);
  $('#assemble').disabled = !reel.entries.length;
  $('#total').textContent = `${clock(reel.time)}${reel.time > 210 ? ' > 3:30' : ''}`;
  $('#total').style.color = reel.time > 210 ? 'var(--gold)' : '';
  $('#total').title = 'Excludes the title and dropped scenes.' + (blind ? '' : ' Unchosen scenes play Claude by default.');
}
function filtered() {
  return sequenceIDs().filter(name => {
    const d = votes(name);
    if (!filter) return true;
    if (filter === 'open') return !d.pick && !d.later;
    if (filter === 'revisit') return d.later;
    if (filter === 'faves') return saved.faves?.includes(base(name)) || sides.some(s => get(name, s).fave);
    return d.pick === filter || d.keep === filter;
  });
}
function project(id, side) {
  const take = get(id, side);
  if (take.cut.scene) {
    engine.load(take);
    return take;
  }
  // Keep font fitting independent for the two reels.
  const track = scenes.flatMap(s => {
    const v = get(s.id, side);
    return v.lines.map(w => ({...w, cut: v.cut.id}));
  });
  if (id.endsWith('@now') && side === 'claude') {
    for (const ref of library['Plays now']) {
      track.push(...get(ref, side).lines.map(w => ({ ...w, cut: ref })));
    }
  }
  engine.load(take, track);
  return take;
}
function load() { take = project(id,side); }
function go(name, choice = votes(name).pick ?? (blind ? variants(name)[0] : side), start = null) {
  selectedLine = null;
  id = name;
  side = choice;
  load();
  t = start ?? take.in;
  last = performance.now();
  refresh();
  save();
}
function flip(s) {
  if (solo) return;
  assembly = false;
  const dest = get(id, s);
  go(id, s, remap(t, take, dest));
  $('#view').focus({preventScroll:true});
}
function next(dir) {
  const list = assembly ? reel.entries.map(e => e.id) : filtered();
  if (!list.length) return;
  const i = list.indexOf(id);
  let n = (i + dir + list.length) % list.length;
  // A decision can remove the current shot from the filtered list.
  if (i < 0) {
    const order = sequenceIDs(), current = order.indexOf(id);
    n = dir === 1 ? list.findIndex(name => order.indexOf(name) > current) :
      list.findLastIndex(name => order.indexOf(name) < current);
    if (n < 0) n = dir === 1 ? 0 : list.length - 1;
  }
  go(list[n], assembly ? reel.entries[n].side : undefined);
}
function paint() {
  const entry = reel.entries.find(e => e.id === id);
  const at = (entry?.start ?? 0) + (id === 'splash-planet' ? 0 : t - take.in);
  engine.show(t, run ? at : -1, selectedLine);
  const whole = assembly && reel.time > 0;
  const position = whole ? at : t - take.in, length = whole ? reel.time : duration(take);
  $('#position').textContent = clock(position);
  $('#length').textContent = clock(length);
  const k = position / length;
  $('#seek').value = k;
  $('#seek').style.setProperty('--played', `${100 * k}%`);
}
function play(on) {
  if (on) selectedLine = null;
  if (on && t >= take.out - 0.002) t = take.in;
  run = on;
  $('#play').setAttribute('aria-label', run ? 'Pause' : 'Play');
  $('#play path').setAttribute('d', run ? 'M6 4h4v16H6ZM14 4h4v16h-4Z' : 'M6 4v16l13-8Z');
  cancelAnimationFrame(frame);
  last = performance.now();
  if (run) frame = requestAnimationFrame(tick);
  paint();
}
function stop() {
  assembly = compare = false;
  play(false);
  pressed($('#compare'), false);
  $('#assemble').textContent = 'Play reel';
}
function tick(ms) {
  t += Math.max(0, (ms - last) / 1000);
  last = ms;
  if (t >= take.out) {
    const over = t - take.out;
    if (compare) go(id, others(side));
    else if (assembly && id !== reel.entries.at(-1).id) next(1);
    else { t = take.out - 0.001; stop(); return; }
    t = Math.min(take.out - 0.001, t + over);
  }
  paint();
  frame = requestAnimationFrame(tick);
}
function still(name, s) {
  const proof = proofs.get(slot(name, s));
  if (proof) {
    const copy = proof.cloneNode();
    copy.getContext('2d').drawImage(proof, 0, 0);
    return copy;
  }
  const img = new Image();
  img.alt = '';
  if (base(name) !== 'symbol') img.src = `../cuts/thumbs/${base(name)}.jpg`;
  return img;
}
function move(name, dest) {
  const list = [...sequenceIDs()];
  const i = list.indexOf(name);
  if (dest < 0 || dest >= list.length || i < 0 || i === dest) return;
  list.splice(i, 1);
  list.splice(dest, 0, name);
  state.lists[state.order] = list;
  stop();
  save();
  updateReel();
  refresh();
}
function arrange() {
  const list = sequenceIDs(), i = list.indexOf(id);
  const missing = scenes.filter(scene => !list.some(key => base(key) === scene.id));
  $('#ordering b').textContent = `${byID[base(id)].tag} · ${byID[base(id)].title} (${i+1}/${list.length})`;
  $('#missing').replaceChildren(...missing.map(s => new Option(`${s.tag} · ${s.title}`,s.id)));
  $('#missing').parentElement.hidden = !missing.length;
  $('#earlier').disabled = i < 1;
  $('#laterCut').disabled = i === list.length - 1;
  $('#restore').disabled = !state.lists[state.order];
}
function rail() {
  const bar = $('#rail'), list = filtered();
  const buttons = list.map(name => {
    const {tag, title} = byID[base(name)], d = votes(name);
    const b = button(tag, () => { stop(); go(name); $('#view').focus(); });
    b.title = `${tag} · ${title}${d.later ? ' · Revisit' : d.pick ? ` · ${label(d.pick, name)}` : ''}`;
    b.classList.toggle('current', id === name);
    b.classList.toggle('dropped', d.keep === 'drop');
    b.draggable = true;
    b.ondragstart = e => e.dataTransfer.setData('text/plain', name);
    b.ondragover = e => e.preventDefault();
    b.ondrop = e => { e.preventDefault(); move(e.dataTransfer.getData('text/plain'), sequenceIDs().indexOf(name)); };
    const img = still(name, id === name ? side : d.pick ?? (blind ? variants(name)[0] : $('#version').value || 'claude'));
    img.draggable = false;
    const badge = d.pick ? (blind ? label(d.pick, name).at(-1) : author(d.pick)[0]) : d.later ? '?' : '';
    b.append(img, make('span', (d.keep === 'keep' ? '+ ' : '') + badge));
    return b;
  });
  bar.replaceChildren(...buttons);
  if (!buttons.length) bar.append(make('span','No cuts match. Change the filter below.'));
  const current = bar.querySelector('.current');
  current?.scrollIntoView({ block:'nearest', inline:'nearest' });
  $('#count').textContent = `${sequenceIDs().filter(n => votes(n).pick).length}/${sequenceIDs().length} chosen`;
}
function refresh() {
  const scene = byID[base(id)], d = votes(id);
  $('#tag').textContent = scene.tag;
  $('#title').textContent = scene.title;
  for (const [i, el] of (solo ? [$('#one')] : [$('#one'), $('#two')]).entries()) {
    const s = variants(id)[i];
    el.textContent = `${i + 1}  ${label(s)}`;
    el.title = `Preview ${label(s)}`;
    pressed(el, side === s);
  }
  const picked = side === d.pick;
  $('#choose').textContent = `${picked ? 'Chosen' : 'Choose'} ${label(side)}`;
  $('#choose').classList.toggle('picked', picked);
  $('#choose').title = d.pick ? `${label(d.pick)} chosen. ${picked ? 'Click to clear' : 'Click to replace'}.` : 'Choose this take (Enter)';
  $('#keep').value = d.keep ?? '';
  pressed($('#later'), d.later);
  pressed($('#compare'), compare);
  $('#assemble').textContent = assembly ? 'Stop reel' : 'Play reel';
  rail();
  if (!$('#details').hidden) details();
  paint();
}

function details() {
  const box = $('#details');
  const row = (...nodes) => { const d = make('div'); d.className = 'row'; d.append(...nodes); return d; };
  const stack = (...nodes) => { const d = make('div'); d.className = 'stack'; d.append(...nodes); return d; };
  function field(title, value, apply, min = 0, max = 120) {
    const label = make('label', title), input = make('input');
    Object.assign(input, {type:'number', min, max, step:0.01, value:rounded(value)});
    input.onchange = () => edit(v => apply(v, clamp(+input.value, min, max)));
    label.append(input);
    return label;
  }
  function text(title, value, apply) {
    const label = make('label', title), a = make('textarea');
    a.value = value;
    a.oninput = () => edit(v => apply(v, a.value), false, title);
    label.append(a);
    return label;
  }
  const k = slot(id, side);
  const undo = button('Undo edit', () => {
    state.edits[k] = state.history[k].pop().data;
    index.delete(k);
    take = get(id,side);
    changed(true);
  });
  undo.id = 'undo';
  undo.disabled = !state.history[k]?.length;
  const reset = button('Reset take', () => edit(v => {
    delete v.fave; delete v.note;
    Object.assign(v, fresh(id, side));
  }));
  const fave = button('Favourite', () => edit(v => v.fave = !v.fave));
  pressed(fave, take.fave);
  const choices = stack(fave, undo, reset);
  const add = button('Add text', () => edit(v => {
    v.lines.push({from:t, at:[-0.72,-0.42], slim:[-0.8,-0.4], lines:['New text']});
    v.lines.sort((a,b) => a.from-b.from);
  }));
  const haze = button('Haze', () => edit(v => v.haze = !v.haze));
  pressed(haze, take.haze);
  const options = stack(row(add,haze));
  if (take.cut.pages) {
    const paper = make('select');
    paper.ariaLabel = 'Paper framing';
    ['Full screen','Lamp',null,'Film reader','Move in','Move across','Negative'].forEach((title,i) => {
      if (title) paper.add(new Option(title, i));
    });
    paper.value = take.cut.how;
    paper.onchange = () => edit(v => v.cut.how = +paper.value);
    options.append(paper);
  }
  const trims = row(field('Full (s)',take.cut.secs,stretch,0.5),
    field('In',take.in,(v,n) => { v.in = t = n; },0,take.out-0.1),
    field('Out',take.out,(v,n) => { v.out = n; t = n-0.01; },take.in+0.1,take.cut.secs));
  const captions = take.lines.map((w,i) => {
    const fields = row(field('At',w.from,(v,n) => {
      v.lines[i].from = t = n;
      v.lines.sort((a,b) => a.from-b.from);
    },0,take.cut.secs-0.01), ...['X','Y'].map((a,j) =>
      field(a,w.at[j],(v,n) => v.lines[i].at[j] = n,-0.96,0.96)),
    button('Remove', () => edit(v => v.lines.splice(i,1))));
    const title = text(`Title ${i+1}`,w.lines.join('\n'),(v,x) => v.lines[i].lines = (x || ' ').split('\n'));
    title.querySelector('textarea').onfocus = () => {
      selectedLine = i;
      play(false);
    };
    return stack(title,fields);
  });
  const framing = [];
  if (!take.cut.pages && !take.cut.photo && !take.cut.film && base(id) !== 'symbol') {
    const fields = ['x','y','zoom'].map(key => field(key === 'zoom' ? 'Zoom' : `Frame ${key.toUpperCase()}`,
      take.cut.from[key], (v,n) => reframe(v,key,n), key === 'zoom' ? 0.01 : -2, key === 'zoom' ? 50 : 2));
    framing.push(stack(row(...fields)));
  }
  box.replaceChildren(choices,stack(trims,options),
    text('Take note',take.note ?? '',(v,x) => v.note=x),...captions,...framing);
  const note = saved.notes?.[base(id)];
  if (note) box.append(make('p',`Original note: ${note}`));
}

function wire() {
  if (master) {
    $('.room').textContent = second ? 'Remaster X' : 'Remaster';
    document.title = `S 4417 b · ${$('.room').textContent}`;
  }
  for (const el of document.querySelectorAll('button:not(#choose,#assemble)')) el.classList.add('sg-btn');
  $('#play').onclick = $('#view').onclick = () => play(!run);
  $('#replay').onclick = () => { t = take.in; play(true); };
  $('#prev').onclick = () => next(-1);
  $('#next').onclick = () => next(1);
  $('#seek').oninput = e => {
    const k = +e.target.value;
    selectedLine = null;
    play(false);
    if (assembly && reel.time > 0) {
      const hit = locate(reel,k);
      if (hit.id !== id) return go(hit.id, hit.side, hit.t);
      t = hit.t;
      paint();
      return;
    }
    t = take.in + k * (duration(take) - 0.001);
    paint();
  };
  $('#one').onclick = () => flip(variants(id)[0]);
  $('#two').onclick = () => flip(variants(id)[1]);
  $('#compare').onclick = () => {
    if (compare) return stop();
    assembly = false; compare = true; t = take.in; refresh(); play(true);
  };
  $('#choose').onclick = () => vote(id, {pick: votes(id).pick === side ? null : side, later:false});
  $('#later').onclick = () => vote(id, {later: !votes(id).later, pick:null});
  $('#keep').onchange = e => { stop(); vote(id, {keep:e.target.value}); $('#view').focus(); };
  $('#edit').onclick = () => {
    selectedLine = null;
    stop();
    const box = $('#details');
    box.hidden = !box.hidden;
    $('#edit').setAttribute('aria-expanded', !box.hidden);
    if (!box.hidden) details();
  };
  $('#sound').onclick = () => {
    engine.sound.set(!engine.sound.on);
    paint();
    pressed($('#sound'),engine.sound.on);
    $('#sound').textContent = engine.sound.on ? 'Sound on' : 'Sound off';
  };
  $('#blind').onclick = () => {
    blind = !blind;
    if (blind) {
      for (const s of scenes) rolls.set(s.id, Math.random() < 0.5 ? 'astra' : 'claude');
      $('#version').value = '';
      $('#version').disabled = true;
      if (!$('#details').hidden) $('#edit').click();
    } else $('#version').disabled = false;
    $('#edit').disabled = $('#export').disabled = blind;
    pressed($('#blind'),blind);
    stop();
    filters();
    updateReel();
    go(id, variants(id)[0]);
  };
  $('#version').onchange = () => { stop(); updateReel(); save(); rail(); };
  $('#assemble').onclick = () => {
    if (assembly) return stop();
    filter = $('#filter').value = '';
    assembly = true; compare = false;
    const entry = reel.entries[0];
    go(entry.id,entry.side);
    play(true);
  };
  for (const name of Object.keys(library)) $('#order').add(new Option(name,name));
  $('#order').value = state.order;
  const defaultVersion = () => solo ? 'astra' : blind ? '' : ['Astra order','Storm study'].includes(state.order) ? 'astra' :
    ['Plays now', 'Claude’s 18', 'Proposed order', 'First order'].includes(state.order) ? 'claude' : '';
  $('#version').value = query.has('order') ? defaultVersion() : state.version ?? defaultVersion();
  if (solo) {
    for (const key of ['two','sound','blind','compare','version']) $('#'+key).hidden=true;
    $('#view').ariaLabel='Film viewer. Space plays. Enter chooses.';
  }
  $('#order').onchange = e => {
    stop();
    state.order = e.target.value;
    $('#version').value = defaultVersion();
    filter = $('#filter').value = '';
    updateReel();
    go(sequenceIDs()[0], $('#version').value || undefined);
    $('#view').focus();
  };
  $('#arrange').onclick = () => { stop(); arrange(); $('#ordering').showModal(); };
  $('#earlier').onclick = () => { move(id,sequenceIDs().indexOf(id)-1); arrange(); };
  $('#laterCut').onclick = () => { move(id,sequenceIDs().indexOf(id)+1); arrange(); };
  $('#add').onclick = () => {
    const list = [...sequenceIDs()], added = $('#missing').value;
    list.splice(list.indexOf(id)+1,0,added);
    state.lists[state.order] = list;
    filter = $('#filter').value = '';
    $('#ordering').close();
    updateReel();
    go(added);
  };
  $('#restore').onclick = () => {
    delete state.lists[state.order];
    updateReel();
    go(sequenceIDs().includes(id) ? id : sequenceIDs()[0]);
    arrange();
  };
  function filters() {
    filter = '';
    const items = { '':'All scenes', open:'Unchosen', revisit:'Revisit', keep:'Kept', drop:'Dropped', faves:'Favourites' };
    if (!blind && !solo) Object.assign(items, { claude:'Claude picks', astra:'Astra picks' });
    $('#filter').replaceChildren(...Object.entries(items).map(([value,text]) => new Option(text,value)));
  }
  filters();
  $('#filter').onchange = e => {
    stop();
    filter = e.target.value;
    const next = filtered()[0];
    if (next) { go(next); $('#view').focus(); } else rail();
  };
  const full = () => { document.body.classList.toggle('cinema'); $('#view').focus(); };
  $('#full').onclick = $('#exit').onclick = full;
  document.addEventListener('visibilitychange', () => { if (document.hidden) play(false); });
  document.addEventListener('keydown', e => {
    if ($('dialog[open]') || e.target.matches('textarea,select,input') || e.metaKey || e.ctrlKey) return;
    const steps = {ArrowLeft:-1,ArrowRight:1};
    if (steps[e.key]) {
      if (e.altKey) move(id,sequenceIDs().indexOf(id)+steps[e.key]);
      else next(steps[e.key]);
    } else if (e.key === '1' || e.key === '2') flip(variants(id)[+e.key-1]);
    else if (!solo && e.key === 'Tab' && e.target === $('#view') && !e.shiftKey && !e.ctrlKey) flip(others(side));
    else if (e.key === 'Enter' && !e.target.matches('button')) vote(id,{pick:side,later:false});
    else if (e.key === ' ' && !e.target.matches('button')) play(!run);
    else if (e.key === 'f' || (e.key === 'Escape' && document.body.classList.contains('cinema'))) full();
    else if (e.key === 'Escape' && e.target === $('#view')) $('#play').focus();
    else return;
    e.preventDefault();
  });
  $('#sheet').onclick = () => { stop(); contact(); $('#proofs').showModal(); expose(false); };
  $('#proofs').onclose = () => { load(); refresh(); };
  $('#export').onclick = exportReview;
  for (const el of document.querySelectorAll('[data-close]')) el.onclick = () => el.closest('dialog').close();
}

function exportReview() {
  stop();
  const name = $('#version').value;
  const rows = sequenceIDs().map(id => {
    const scene = byID[base(id)], d = votes(id);
    const chosen = name || d.pick || 'claude';
    return { ...scene, id, decision:d, originalNote:saved.notes?.[base(id)], playing: chosen,
      versions: Object.fromEntries(sides.map(s => [s,get(id,s)])) };
  });
  const total = clock(reel.time);
  const summary = `${state.order} · ${reel.entries.length} scenes · ${total} excluding title`;
  const list = [summary,...rows.map(r => {
    const v = r.versions[r.playing], d = r.decision;
    return `${r.tag} · ${r.title}   ${d.keep || 'Undecided'}   ${d.later ? 'Revisit' : d.pick ? author(d.pick) : 'Unchosen'}\n` +
      `    ${author(r.playing)} ${rounded(v.in)}–${rounded(v.out)} s\n` +
      v.lines.map(w => `    ${rounded(w.from)} s: ${w.lines.join(' / ')}`).join('\n') +
      sides.map(s => r.versions[s].note ? `\n    ${author(s)}: ${r.versions[s].note}` : '').join('');
  })].join('\n\n');
  $('#summary').textContent = summary;
  $('#handoff textarea').value = list;
  $('#copy').textContent = 'Copy list';
  $('#copy').onclick = async () => {
    try { await navigator.clipboard.writeText(list); $('#copy').textContent = 'Copied'; }
    catch { $('#handoff textarea').select(); $('#copy').textContent = 'Select and copy'; }
  };
  $('#download').onclick = () => {
    const data = { format:'s4417b/2', remaster:master, edition:second ? 'x' : undefined, order:state.order, override:name, seconds:rounded(reel.time), rows, review:state };
    const a = make('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    a.download = second ? 's4417b-remaster-x.json' : master ? 's4417b-remaster.json' : 's4417b-review.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  $('#handoff').showModal();
}

// Both reviews share the same Claude frames.
async function readProofs() {
  const sheet = new Image();
  sheet.src = 'proofs.webp';
  const print = master ? new Image() : sheet;
  if (master) print.src = second ? 'ring.webp' : 'remaster.webp';
  await Promise.allSettled([sheet.decode(), print.decode()]);
  for (const [i,scene] of scenes.entries()) {
    for (const s of sides) {
      const name = scene.id;
      const k = slot(name,s);
      if (state.edits[k] || (s === 'claude' && (saved.trims?.[name] || saved.secs?.[name] ||
        saved.words?.[name] || saved.frames?.[name] != null || (saved.frame ?? 3) !== 3 || state.order.startsWith('Saved: ')))) continue;
      const image = s === 'astra' ? print : sheet;
      if (!image.naturalWidth) continue;
      const c = make('canvas'), n = master && s === 'astra' ? i : i*2+(s==='astra'?1:0);
      const columns = image.naturalWidth / 320;
      c.width = 320;
      c.height = 180;
      c.getContext('2d').drawImage(image,n%columns*320,Math.floor(n/columns)*180,320,180,0,0,320,180);
      proofs.set(k,c);
    }
  }
}
function contact() {
  $('#grid').replaceChildren(...filtered().map(name => {
    const {tag,title} = byID[base(name)], item = make('article'), d = votes(name);
    const row = make('div'); row.className = 'row';
    const space = make('div'); space.className = 'spacer';
    row.append(button(`${tag} · ${title}`, () => { $('#proofs').close(); go(name); }), space,
      button(d.keep === 'drop' ? 'Restore' : 'Drop', () => vote(name,{keep:d.keep === 'drop' ? 'keep' : 'drop'})));
    item.append(row);
    for (const s of variants(name)) {
      const b = button(`${label(s,name)} · ${clock(duration(get(name,s)))}`, () => vote(name,{pick:d.pick === s ? null : s,later:false}));
      b.dataset.key = slot(name,s);
      pressed(b,d.pick === s);
      if (proofs.has(b.dataset.key)) b.prepend(still(name,s));
      else {
        const pending = make('span','Frame pending');
        pending.className = 'pending';
        b.prepend(pending);
      }
      item.append(b);
    }
    return item;
  }));
  if (!filtered().length) $('#grid').append(make('p','No scenes match this filter.'));
}

async function expose(force) {
  if (generating) return;
  // Run each projector once across the strip. Alternating for every frame
  // keeps the other WebGPU renderer awake for the entire refresh.
  const names = filtered();
  const list = sides.flatMap(s => names.map(name => [name,s])).filter(([name,s]) => force || !proofs.has(slot(name,s)));
  if (!list.length) return;
  generating = $('#render').disabled = true;
  try {
    for (const [i, pair] of list.entries()) {
      if (!$('#proofs').open) break;
      const [name,version] = pair;
      $('#progress').textContent = `${i+1} / ${list.length}`;
      const shot = project(name,version);
      const at = { dot:0.33, voyage:0.38, sent:0.7, crew:0.93, early:0.28, fall:0.41, dome:0.38 };
      const fraction = version === 'astra' ? proofAt(base(name)) : at[base(name)] ?? 0.62;
      const time = shot.in + fraction * duration(shot);
      // Decode the first video frame before seeking. Prints load on demand.
      const media = shot.cut.film || shot.cut.pages?.some(n => [18,19,24,25,26].includes(n));
      if (media) {
        engine.show(shot.cut.film ? 0 : time);
        await new Promise(r => setTimeout(r, 500));
        if (!$('#proofs').open) break;
        if (shot.cut.film) {
          engine.show(time);
          await new Promise(r => setTimeout(r, 450));
          if (!$('#proofs').open) break;
          project(name,version);
        }
      }
      engine.show(time);
      if (shot.cut.scene) await new Promise(requestAnimationFrame);
      else await new Promise(r => setTimeout(r, media ? 520 : 210));
      if (!$('#proofs').open) break;
      const key = slot(name,version);
      const proof = await engine.capture();
      proofs.set(key,proof);
      $(`[data-key="${CSS.escape(key)}"] :is(span,canvas)`)?.replaceWith(proof);
    }
  } finally {
    generating = $('#render').disabled = false;
    $('#progress').textContent = '';
    load();
    refresh();
  }
}
async function refreshPlanet() {
  if (generating || document.querySelector('dialog[open]')) return false;
  const playing = run;
  play(false);
  $('header').inert = $('footer').inert = true;
  const status = $('#loading');
  status.hidden = false;
  status.textContent = 'Updating planet…';
  try {
    engine = await connect($('iframe'),status,false,true);
    updateReel();
    load();
    play(playing);
    $('header').inert = $('footer').inert = false;
    status.hidden = true;
    return true;
  } catch (error) {
    status.replaceChildren(error.message,button('Retry',refreshPlanet));
    return false;
  }
}

async function init() {
  $('header').inert = true;
  try {
    [engine] = await Promise.all([connect($('iframe'), $('#loading'),solo,master), readProofs()]);
    if (byTag[query.get('cut')] && !sequenceIDs().includes(id)) state.order = 'All cuts';
    if (!sequenceIDs().includes(id)) id = sequenceIDs()[0];
    wire();
    $('#render').onclick = () => expose(true);
    updateReel();
    if (!query.has('take')) side = votes(id).pick ?? ($('#version').value || side);
    const initial = get(id,side);
    const position = master && side === 'astra' ? proofAt(base(id)) : ({ dot:0.35, near:0.55 }[base(id)] ?? 0.65);
    const at = query.has('at') ? Number(query.get('at')) : NaN;
    go(id, side, Number.isFinite(at) ? clamp(at,initial.in,initial.out-.001) : initial.in + duration(initial) * position);
    $('header').inert = $('footer').inert = false;
    $('#loading').hidden = true;
    $('#view').focus({preventScroll:true});
    if (second) watchPlanet(refreshPlanet);
  } catch (e) {
    console.error(e);
    $('#loading').replaceChildren(e.message, button('Retry', () => location.reload()));
  }
}
init();

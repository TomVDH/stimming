// The letter follows the scene through every ordering.
export const scenes = `Splash splash-planet Title
A1 sun The star
A2 eclipse Occultation
B far Departure
AO cast Release
AB star Transit
AN shade Shadow on the clouds
C survey Six glass plates
D log Observer’s log
E news Local news
AE field The field
G notice Circular
F print Registration
H path Empty focus
I dome Night watch
AQ abroad Six countries
AM rooms The observatory
J chip Four exposures
AA paper Clock check
Z mag Exclusions
K dot First sight
L ones The numbers
AG white White light
M dates Dates
N bread Predictions
AJ seal Sealed copy
AD sleep Sleep study
O sent The machines
AH early Before construction
P heat Thermal scan
Q violet Violet
R azure Azure
S symbol Earlier records
T voyage Last contact
U lines Forty-one descents
V crew Reopening
AI faces Four bearings
W list Passenger list
AK cargo Manifest
AL home Home
AF port Through the glass
X near The forward ring
AC rim The limb
AP fall Six trajectories
Y storm The answer`.split('\n').map(row => {
  const [tag, id, ...words] = row.split(' ');
  return { tag, id, title: words.join(' ') };
});

export const byTag = Object.fromEntries(scenes.map(s => [s.tag, s]));
export const byID = Object.fromEntries(scenes.map(s => [s.id, s]));
export const base = id => id.replace(/@now$/, '');
export const runs = {
  'All cuts': scenes.map(s => s.id),
  'Benchmarks': 'K X C O Y',
  'Astra order': 'Splash B C D G H I J AA K L M O Q R T U V W AK X AC AP Y',
  'Proposed order': 'Splash B C E D G I AQ K AG L M O AH Q R T V AK AB X AC AP Y',
  'First order': 'Splash A1 A2 B C D F G J K L M N O Q R S T U V W X AC Y',
  'Claude’s 18': 'Splash B C G AM J K L M O Q R T V W X AC Y',
  'Plays now': 'B C D E F G H I J AA K O P Q R T X AC Y'
};
for (const [key, order] of Object.entries(runs)) {
  if (typeof order === 'string') runs[key] = order.split(' ').map(tag => byTag[tag].id + (key === 'Plays now' ? '@now' : ''));
}

export function orders(saved) {
  const available = {...runs};
  for (const [name, order] of Object.entries(saved.orders ?? {})) {
    if (!Array.isArray(order)) continue;
    const valid = order.filter(id => typeof id === 'string' &&
      (Object.hasOwn(byID, id) || runs['Plays now'].includes(id)));
    if (valid.length) available[`Saved: ${name}`] = [...new Set(valid)];
  }
  return available;
}

export const duration = take => take.out - take.in;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rounded = n => Math.round(n * 1000) / 1000;
export function remap(t, a, b) {
  const k = clamp((t - a.in) / duration(a), 0, 1);
  return Math.min(b.out - 0.001, b.in + k * duration(b));
}

// A saved private text track starts empty, including omitted scenes.
export function original(gg, saved, order, id) {
  const source = id === 'splash-planet' ? 'splash' : id;
  const cut = structuredClone(gg.CUTS.find(c => c.id === source));
  const own = order.startsWith('Saved: ') && saved.texts?.[order.slice(7)];
  const book = own || saved.words;
  const lines = book?.[id] ?? (own && source !== 'splash' ? [] : gg.WORDS.filter(w => w.cut === source));
  if (saved.secs?.[id] >= 0.5) cut.secs = saved.secs[id];
  if (cut.pages) cut.how ??= saved.frames?.[id] ?? saved.frame ?? 3;
  if (cut.how === 2) cut.how = 0;
  const [a, b] = saved.trims?.[id] ?? [];
  const valid = a >= 0 && a < cut.secs && b > a;
  return { cut, lines: structuredClone(lines), in: valid ? a : 0,
    out: valid ? Math.min(b, cut.secs) : cut.secs, haze: saved.haze ?? true };
}

export function stretch(take, seconds) {
  const k = seconds / take.cut.secs;
  take.in *= k;
  take.out *= k;
  for (const line of take.lines) line.from *= k;
  if (take.cut.shuts) take.cut.shuts = take.cut.shuts.map(t => t * k);
  take.cut.secs = seconds;
}

// Move both endpoints and any probe that overrides the camera.
export function reframe(take, key, value) {
  const { cut } = take;
  const before = cut.from[key];
  const frames = [cut.from, cut.to, ...(cut.probes ?? []).map(p => p.from)];
  for (const frame of frames) {
    if (frame?.[key] == null) continue;
    frame[key] = key === 'zoom' ? frame[key] * value / before : frame[key] + value - before;
  }
}

// In reel mode the playhead follows film time, excluding the title.
export function locate(reel, fraction) {
  const time = clamp(fraction, 0, 1) * reel.time;
  const entry = reel.entries.findLast(e => e.start <= time && e.id !== 'splash-planet') ?? reel.entries[0];
  if (!entry) return null;
  const { id, side, take, start } = entry;
  return { id, side, t: Math.min(take.out - 0.001, take.in + time - start) };
}

// Unresolved scenes play the original until Tom picks a take.
export function sequence(ids, decisions, override, resolve) {
  let time = 0;
  const entries = [];
  const marks = [0];
  let firstText;
  for (const id of ids) {
    const vote = decisions[base(id)] ?? {};
    if (vote.keep === 'drop') continue;
    const side = override ?? vote.pick ?? 'claude';
    const take = resolve(id, side);
    entries.push({ id, side, start: time, take });
    if (id === 'splash-planet') continue;
    const line = take.lines.find(w => w.from < take.out);
    if (line) firstText ??= time + Math.max(0, line.from - take.in);
    time += duration(take);
    marks.push(time);
  }
  return { entries, time, marks, echo: Math.max(0, (firstText ?? 0) - 1.4) };
}

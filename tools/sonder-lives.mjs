// Sonder: takes filled batches into the lives table, then writes the toy's texts.
// node tools/sonder-lives.mjs [batch.csv ...]
// Without a batch it only writes sonder/lives-text.js from the table.
import { readFileSync, writeFileSync } from 'node:fs';

const TABLE = new URL('../docs/toys/sonder-lives/lives.csv', import.meta.url), OUT = new URL('../sonder/lives-text.js', import.meta.url);
const TEXT = ['a_name', 'a_age', 'b_name', 'b_age', 'c_name', 'c_age', 'light_on', 'light_off', 'a_more', 'b_more', 'c_more'];
const LONGEST = { light_on: 55, light_off: 55, a_more: 110, b_more: 110, c_more: 110 };
// Past this many characters over, a line breaks the label's shape.
const SLACK = 10;
/** What a window shows, as `FOLK` numbers (shared/megacity/near/folk.js). */
// No figure rides an exercise bike, so those rows fit any window.
const SEE = {
  'a birthday cake with candles': [31], 'a party': [12], 'someone on the phone': [1], 'someone with a guitar': [18], 'someone doing yoga': [19],
  'a cat': [20, 21, 22], 'a dog': [23], 'moving boxes': [30], 'someone playing sax, harp, drums or cello': [32, 33, 34, 37],
  'someone painting at an easel': [38], 'someone with a telescope': [39], 'someone playing a video game': [36], 'someone reading': [27],
  'someone on the sofa': [26], 'someone dancing': [6], 'someone smoking': [7], 'two people embracing': [8, 9], 'two people arguing': [11],
  'a proposal, one person kneeling': [16], 'someone bent over, crying': [13], 'a parent with a baby': [17], 'a child standing alone': [5],
  'dinner for two': [15], 'a lit Christmas tree': [40],
};

/** @param {string} s @returns {Record<string, string>[]} */
function parse(s) {
  const rows = [[]];
  let cell = '', quoted = false;
  s = s.replace(/^﻿/, '').replace(/\r\n?/g, '\n').trim();
  for (let i = 0; i <= s.length; i++) {
    const c = s[i];
    if (quoted) { if (c !== '"') cell += c ?? ''; else if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; continue; }
    if (c === '"') quoted = true;
    else if (c === ',' || c === '\n' || c === undefined) { rows.at(-1).push(cell.trim()); cell = ''; if (c === '\n') rows.push([]); }
    else cell += c;
  }
  const [head, ...body] = rows;
  return body.filter(r => r.length > 1).map(r => {
    if (r.length !== head.length) throw new Error(`row ${r[0]} has ${r.length} cells, not ${head.length}`);
    return Object.fromEntries(head.map((k, i) => [k, r[i]]));
  });
}
const cellOf = v => /[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v;

const table = parse(readFileSync(TABLE, 'utf8')), head = Object.keys(table[0]), byId = new Map(table.map(r => [r.id, r]));
let bad = 0;
for (const file of process.argv.slice(2)) for (const row of parse(readFileSync(file, 'utf8'))) {
  const own = byId.get(row.id), wrong = [];
  if (!own) { console.log(`${row.id}: not in the table`); bad++; continue; }
  for (const k of head) if (!TEXT.includes(k) && row[k] !== own[k]) wrong.push(`${k} changed`);
  for (const p of 'abc') for (const k of ['name', 'age', 'more']) if ((!row[`${p}_${k}`] || row[`${p}_${k}`] === '-') === own.household.includes(p)) wrong.push(`${p}_${k} is ${own.household.includes(p) ? 'empty' : 'filled'}`);
  for (const k of ['light_on', 'light_off']) if (!row[k]) wrong.push(`${k} is empty`);
  for (const [k, n] of Object.entries(LONGEST)) if (row[k].length > n + SLACK) wrong.push(`${k} is ${row[k].length} long`);
  for (const k of TEXT) if (/[—!]/.test(row[k])) wrong.push(`${k} has a dash or an exclamation mark`);
  if (wrong.length) { console.log(`${row.id}: ${wrong.join(', ')}`); bad++; continue; }
  for (const k of TEXT) own[k] = row[k];
}
writeFileSync(TABLE, [head, ...table.map(r => head.map(k => r[k]))].map(r => r.map(cellOf).join(',')).join('\n') + '\n');

const full = table.filter(r => r.light_on);
const story = r => JSON.stringify({ home: r.household, ...(SEE[r.window_shows] ? { see: SEE[r.window_shows] } : {}), lit: r.light_on, dark: r.light_off, people: [...r.household].map(p => [r[`${p}_name`], r[`${p}_age`], r[`${p}_more`]]) });
writeFileSync(OUT, `// @ts-check
// Sonder: the people in the windows, and their stories.
// Written by tools/sonder-lives.mjs from docs/toys/sonder-lives/lives.csv. Edit the table.

/**
 * @typedef {object} Story
 * @property {string} home Who lives there: a and b are adults, c is a child.
 * @property {number[]} [see] Only where this figure stands (\`FOLK\` in near/folk.js).
 * @property {string} lit The line while the light is on.
 * @property {string} dark The line while it is off.
 * @property {string[][]} people Each person's name, age and own line.
 */

/** @type {Story[]} */
export const STORIES = [
${full.map(r => `  ${story(r)},`).join('\n')}
];
`);
console.log(`${full.length} households in the toy, ${table.length - full.length} still empty${bad ? `, ${bad} rows refused` : ''}`);
process.exitCode = bad ? 1 : 0;

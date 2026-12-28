// Writes rooms-tsl-fns.js and folk-tsl-fns.js: the GLSL of rooms.js and folk.js as TSL functions.
// Run it after a change to the GLSL: node shared/megacity/near/rooms-tsl.gen.mjs
// The GLSL stays the one source. Never edit the generated files.
import { createRequire } from 'node:module';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
// The functions a material calls.
const ENTRIES = ['rmWetAt', 'rmWindow', 'rmGlass', 'rmFetch', 'rmHash', 'rmTint'];
// Each use of a room has its own program; '' is the whole shader.
const USES = ['living', 'bedroom', 'street', 'office', ''];

/* ---------- tokens ---------- */
const TOKEN = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|(\d+\.\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?|\d+e[+-]?\d+|\d+)|([A-Za-z_]\w*)|(\+\+|--|&&|\|\||\^\^|[<>=!+\-*/%]=|[-+*/%<>=!?:;,.(){}[\]])/gy;
function tokens(src) {
  const out = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < src.length) {
    const at = TOKEN.lastIndex, m = TOKEN.exec(src);
    if (!m) throw new Error('token: ' + src.slice(at, at + 60));
    if (m[1]) out.push({ k: 'num', v: m[1] });
    else if (m[2]) out.push({ k: 'id', v: m[2] });
    else if (m[3]) out.push({ k: 'op', v: m[3] });
  }
  return out;
}
/** Resolves #define and #ifdef; no flag is set. */
function preprocess(src) {
  const defs = new Map(), off = [];
  return src.split('\n').map(line => {
    const m = /^\s*#(\w+)\s*(\w*)\s*(.*)$/.exec(line);
    if (!m) return off.length ? '' : line.replace(/\b[A-Z]\w*\b/g, w => defs.get(w) ?? w);
    if (m[1] === 'ifdef') off.push(1);
    else if (m[1] === 'endif') off.pop();
    else if (m[1] === 'define' && !off.length) defs.set(m[2], m[3].trim());
    else if (!off.length) throw new Error('directive: ' + line);
    return '';
  }).join('\n');
}

/* ---------- the parser ---------- */
const TYPES = new Set(['void', 'float', 'int', 'bool', 'vec2', 'vec3', 'vec4', 'ivec2', 'ivec3', 'ivec4', 'bvec2', 'bvec3', 'bvec4', 'mat2', 'mat3', 'mat4', 'sampler2D', 'samplerCube']);
const LEVEL = { '||': 1, '^^': 2, '&&': 3, '==': 4, '!=': 4, '<': 5, '>': 5, '<=': 5, '>=': 5, '+': 6, '-': 6, '*': 7, '/': 7, '%': 7 };
function parse(src) {
  const t = tokens(preprocess(src));
  let i = 0;
  const is = v => t[i]?.v === v && t[i].k !== 'num', eat = v => is(v) && !!++i;
  const want = v => { if (!eat(v)) throw new Error(`want ${v} at: ${t.slice(Math.max(0, i - 8), i + 8).map(x => x.v).join(' ')}`); };
  const id = () => { const x = t[i++]; if (x?.k !== 'id') throw new Error('want a name, not ' + x?.v); return x.v; };
  const args = end => { const out = []; if (eat(end)) return out; do out.push(assign()); while (eat(',')); want(end); return out; };
  function primary() {
    const x = t[i++];
    if (x.k === 'num') return { k: 'num', v: x.v, int: /^\d+$/.test(x.v) };
    if (x.v === '(') { const e = assign(); want(')'); return e; }
    if (x.k !== 'id') throw new Error(`primary: ${x.v} at ${t.slice(i - 8, i + 8).map(y => y.v).join(' ')}`);
    if (x.v === 'true' || x.v === 'false') return { k: 'bool', v: x.v };
    if (TYPES.has(x.v) && eat('[')) { while (!eat(']')) i++; want('('); return { k: 'list', t: x.v, a: args(')') }; }
    return eat('(') ? { k: 'call', f: x.v, a: args(')') } : { k: 'id', v: x.v };
  }
  function postfix() {
    let e = primary();
    for (;;) {
      if (eat('.')) e = { k: 'dot', e, f: id() };
      else if (eat('[')) { const n = assign(); want(']'); e = { k: 'at', e, i: n }; }
      else if (is('++') || is('--')) e = { k: 'set', op: t[i++].v[0] + '=', l: e, r: { k: 'num', v: '1', int: true } };
      else return e;
    }
  }
  function unary() {
    if (eat('-')) return { k: 'neg', e: unary() };
    if (eat('+')) return unary();
    if (eat('!')) return { k: 'not', e: unary() };
    return postfix();
  }
  function binary(min) {
    let l = unary();
    while (t[i]?.k === 'op' && LEVEL[t[i].v] >= min) { const op = t[i++].v; l = { k: 'bin', op, l, r: binary(LEVEL[op] + 1) }; }
    return l;
  }
  function assign() {
    const l = binary(1);
    if (eat('?')) { const a = assign(); want(':'); return { k: 'if', c: l, a, b: assign() }; }
    if (t[i]?.k === 'op' && /^[-+*/%]?=$/.test(t[i].v)) { const op = t[i++].v; return { k: 'set', op, l, r: assign() }; }
    return l;
  }
  function decl(type) {
    const vars = [];
    do {
      const v = { n: id(), t: type, size: 0, e: null };
      if (eat('[')) { v.size = Number(t[i++].v); want(']'); }
      if (eat('=')) v.e = assign();
      vars.push(v);
    } while (eat(','));
    want(';');
    return { k: 'decl', vars };
  }
  function block() { if (!eat('{')) return [stmt()]; const out = []; while (!eat('}')) out.push(stmt()); return out; }
  function stmt() {
    if (is('{')) return { k: 'block', b: block() };
    if (eat(';')) return { k: 'block', b: [] };
    if (eat('if')) { want('('); const c = assign(); want(')'); const a = block(); return { k: 'when', c, a, b: eat('else') ? block() : null }; }
    if (eat('for')) {
      want('('); want('int');
      const n = id(); want('=');
      const from = assign(); want(';');
      const c = assign(); want(';');
      assign(); want(')');
      if (c.k !== 'bin' || c.l.v !== n) throw new Error('for: odd condition');
      return { k: 'for', n, from, op: c.op, to: c.r, b: block() };
    }
    if (eat('return')) { if (eat(';')) return { k: 'return', e: null }; const e = assign(); want(';'); return { k: 'return', e }; }
    if (eat('break')) { want(';'); return { k: 'break' }; }
    if (eat('continue')) { want(';'); return { k: 'continue' }; }
    const c = is('const') && !!++i;
    if (c || TYPES.has(t[i].v) && t[i + 1]?.k === 'id') return decl(id());
    const e = assign(); want(';');
    return { k: 'do', e };
  }
  const out = { fns: new Map(), globals: [], uniforms: [], varyings: [], consts: [] };
  // Functions that share a name differ in the count of their inputs.
  const over = new Map();
  while (i < t.length) {
    const q = ['uniform', 'varying', 'const'].find(v => eat(v)), type = id();
    if (!q && t[i + 1]?.v === '(') {
      const n = id(), ps = [];
      want('(');
      if (!eat(')')) { do { const way = ['inout', 'out', 'in'].find(v => eat(v)); ps.push({ t: id(), n: id(), way: way === 'in' ? undefined : way }); } while (eat(',')); want(')'); }
      if (eat(';')) continue;
      const as = out.fns.has(n) ? `${n}${ps.length}` : n;
      if (out.fns.has(as)) throw new Error('two of ' + as);
      over.set(`${n}/${ps.length}`, as);
      out.fns.set(as, { n: as, t: type, ps, b: block() });
    } else out[q === 'uniform' ? 'uniforms' : q === 'varying' ? 'varyings' : q === 'const' ? 'consts' : 'globals'].push(...decl(type).vars);
  }
  for (const f of out.fns.values()) f.b = prune(f.b, over);
  return out;
}
/** Names each overload, and drops code that never runs: shaderFor leaves `true` and `false`. */
function prune(list, over) {
  const is = (e, v) => e.k === 'bool' && e.v === v;
  const walk = x => {
    if (!x || typeof x !== 'object') return x;
    if (Array.isArray(x)) {
      const out = x.map(walk), end = out.findIndex(ends);
      return end < 0 ? out : out.slice(0, end + 1);
    }
    for (const k of Object.keys(x)) x[k] = walk(x[k]);
    if (x.k === 'call') x.f = over.get(`${x.f}/${x.a.length}`) ?? x.f;
    if (x.k === 'not' && x.e.k === 'bool') return { k: 'bool', v: String(x.e.v === 'false') };
    if (x.k === 'bin' && (x.op === '&&' || x.op === '||')) {
      const stop = String(x.op === '||'), on = String(x.op === '&&');
      if (is(x.l, stop) || is(x.r, stop)) return { k: 'bool', v: stop };
      if (is(x.l, on)) return x.r;
      if (is(x.r, on)) return x.l;
    }
    if ((x.k === 'if' || x.k === 'when') && x.c.k === 'bool') {
      const side = is(x.c, 'true') ? x.a : x.b;
      return x.k === 'if' ? side : { k: 'block', b: side ?? [] };
    }
    return x;
  };
  // Nothing runs after a return.
  const ends = s => s?.k === 'return' || s?.k === 'block' && s.b.some(ends);
  return walk(list);
}

/* ---------- the encoder ---------- */
const OPS = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '%': 'mod', '<': 'lessThan', '>': 'greaterThan', '<=': 'lessThanEqual', '>=': 'greaterThanEqual', '==': 'equal', '!=': 'notEqual', '&&': 'and', '||': 'or' };
const SAME = new Set(['abs', 'acos', 'asin', 'atan', 'clamp', 'cos', 'exp', 'exp2', 'floor', 'fract', 'fwidth', 'inversesqrt', 'log2', 'max', 'min', 'mix', 'mod', 'normalize', 'pow', 'reflect', 'sign', 'sin', 'smoothstep', 'sqrt', 'step']);
const size = t => /\d$/.test(t) ? Number(t.slice(-1)) : 1;
const base = t => t[0] === 'i' ? 'int' : t[0] === 'b' ? 'bool' : 'float';
const vecOf = (b, n) => n === 1 ? b : ({ int: 'ivec', bool: 'bvec', float: 'vec' })[b] + n;
const WORDS = new Set('in new with case class default delete do enum export function let null package super switch this typeof var void yield T G R F ret pick'.split(' '));

/** Encodes one parsed shader. */
function encoder(prog) {
  const top = new Map();
  for (const [list, pre] of [[prog.globals, 'G.'], [prog.varyings, 'G.'], [prog.uniforms, 'R.']]) for (const v of list) top.set(v.n, { t: v.t, js: pre + v.n, size: v.size });
  for (const v of prog.consts) top.set(v.n, { t: v.t, js: `${v.n}()`, size: v.size });
  // An out parameter travels in a global of its own.
  const slot = (f, p) => `${f.n}_${p.n}`, extra = new Map();
  const used = new Set();
  let scopes = [], pre = null, fn = null;
  const find = n => { for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(n)) return scopes[i].get(n); const g = top.get(n); if (!g) throw new Error(`no name ${n} in ${fn?.n}`); return g; };
  // A name that is in sight takes a number, so no const reads itself.
  const name = (n, t, sz = 0) => {
    let js = n, k = 2;
    while (WORDS.has(js) || prog.fns.has(js) || scopes.some(s => [...s.values()].some(v => v.js === js))) js = `${n}_${k++}`;
    const v = { t, js, size: sz };
    scopes.at(-1).set(n, v);
    return v;
  };
  // True for a branch that calls a function or reads a map.
  const heavy = e => !!e && typeof e === 'object' && (e.k === 'call' && (prog.fns.has(e.f) || /^tex/.test(e.f)) || Object.values(e).some(heavy));
  const num = e => e.k === 'num' || e.k === 'neg' && num(e.e);
  // `bare`: a float may stay a JavaScript number here.
  const node = (x, t) => x.raw ? `T.${t ?? x.t}(${x.js})` : x.js;
  function expr(e) {
    switch (e.k) {
      case 'num': return e.int ? { t: 'int', js: `T.int(${e.v})` } : { t: 'float', js: String(Number(e.v)), raw: true };
      case 'bool': return { t: 'bool', js: `T.bool(${e.v})` };
      case 'id': { const v = find(e.v); return { t: v.t, js: v.js, size: v.size }; }
      case 'neg': { const x = expr(e.e); return x.raw ? { ...x, js: `-${x.js}` } : { t: x.t, js: `${x.js}.negate()` }; }
      case 'not': return { t: 'bool', js: `${expr(e.e).js}.not()` };
      case 'dot': {
        const x = expr(e.e), f = e.f.replace(/[rgba]/g, c => 'xyzw'['rgba'.indexOf(c)]);
        return { t: vecOf(base(x.t), f.length), js: `${node(x)}.${f}` };
      }
      case 'at': { const x = expr(e.e), n = expr(e.i); return { t: x.size ? x.t : base(x.t), js: `${x.js}.element(${n.js})` }; }
      case 'list': return { t: e.t, size: e.a.length, js: `T.array([${e.a.map(a => node(expr(a))).join(', ')}])` };
      case 'bin': {
        const l = expr(e.l), r = expr(e.r);
        if (l.raw && r.raw) return { t: 'float', js: `(${l.js} ${e.op} ${r.js})`, raw: true };
        const m = l.t.startsWith('mat') || r.t.startsWith('mat');
        const t = LEVEL[e.op] < 6 ? 'bool' : m ? [l.t, r.t].find(x => x.startsWith('vec')) ?? l.t : size(l.t) >= size(r.t) ? l.t : r.t;
        if (e.op === '^^') return { t, js: `${l.js}.notEqual(${r.js})` };
        return { t, js: `${node(l)}.${OPS[e.op]}(${r.js})` };
      }
      case 'if': {
        const c = expr(e.c), was = pre;
        // A branch cannot hoist a call out of itself.
        pre = null;
        const a = expr(e.a), b = expr(e.b);
        pre = was;
        return { t: a.t, js: `pick(${c.js}, ${node(a)}, ${node(b)}, '${a.t}'${heavy(e.a) || heavy(e.b) ? ', true' : ''})` };
      }
      case 'call': return call(e);
      case 'set': throw new Error(`a set inside an expression in ${fn.n}`);
    }
    throw new Error('expr ' + e.k);
  }
  function call(e) {
    const f = prog.fns.get(e.f);
    if (f) {
      used.add(e.f);
      const outs = f.ps.map((p, i) => ({ p, e: e.a[i] })).filter(x => x.p.way);
      const list = f.ps.map((p, i) => p.way ? null : node(expr(e.a[i]), p.t)).filter(Boolean);
      const js = `${e.f}(${list.join(', ')})`;
      if (!outs.length) return { t: f.t, js, call: true };
      if (!pre) throw new Error(`${e.f}: an out call in a branch of ${fn.n}`);
      for (const o of outs) if (o.p.way === 'inout') pre.push(`G.${slot(f, o.p)}.assign(${expr(o.e).js});`);
      let v = null;
      if (f.t === 'void') pre.push(`${js};`);
      else { v = name(`${e.f}_r`, f.t); pre.push(`const ${v.js} = ${js}.toVar();`); }
      for (const o of outs) pre.push(`${expr(o.e).js}.assign(G.${slot(f, o.p)});`);
      return { t: f.t, js: v ? v.js : '', done: true };
    }
    const a = e.a.map(expr), js = a.map(x => x.js);
    if (TYPES.has(e.f)) {
      const one = a.length === 1 && a[0].t === e.f && !a[0].raw;
      return { t: e.f, js: one ? js[0] : `T.${e.f}(${js.join(', ')})` };
    }
    if (SAME.has(e.f)) {
      const t = a.reduce((m, x) => size(x.t) > size(m) ? x.t : m, a[0].t);
      // A call of numbers alone needs one node.
      if (a.every(x => x.raw)) js[0] = node(a[0]);
      return { t, js: `T.${e.f}(${js.join(', ')})` };
    }
    switch (e.f) {
      case 'length': case 'dot': return { t: 'float', js: `T.${e.f}(${js.join(', ')})` };
      case 'any': case 'all': return { t: 'bool', js: `T.${e.f}(${js[0]})` };
      case 'lessThan': case 'greaterThan': case 'greaterThanEqual': case 'lessThanEqual': case 'equal': case 'notEqual': return { t: vecOf('bool', size(a[0].t)), js: `${node(a[0])}.${e.f}(${js[1]})` };
      case 'transpose': return { t: a[0].t, js: `T.transpose(${js[0]})` };
      case 'texelFetch': return { t: 'vec4', js: `R.load(${js[0]}, ${js[1]})` };
      case 'textureLod': return { t: 'vec4', js: `R.lod(${js[0]}, ${js[1]}, ${node(a[2])})` };
      case 'texture': return { t: 'vec4', js: `R.tex(${js[0]}, ${js[1]})` };
      case 'textureSize': return { t: 'ivec2', js: `T.ivec2(T.textureSize(${js[0]}, T.int(0)))` };
    }
    throw new Error('no builtin ' + e.f);
  }
  function body(list, tab) {
    scopes.push(new Map());
    const out = list.flatMap(s => stmt(s, tab));
    scopes.pop();
    return out;
  }
  // Runs one statement; the calls it hoists go before it.
  function line(tab, make) {
    const was = pre;
    pre = [];
    const js = make(), out = [...pre, ...(js ? [js] : [])].map(x => tab + x);
    pre = was;
    return out;
  }
  function stmt(s, tab) {
    const inner = tab + '  ';
    switch (s.k) {
      case 'decl': return s.vars.flatMap(v => line(tab, () => {
        if (v.size) { const g = `${fn.n}_${v.n}`; extra.set(g, { t: v.t, size: v.size }); scopes.at(-1).set(v.n, { t: v.t, js: `G.${g}`, size: v.size }); return ''; }
        const x = v.e && expr(v.e), init = x ? x.raw || x.t !== v.t ? `T.${v.t}(${x.js})` : x.js : `T.${v.t}(${base(v.t) === 'int' ? 'T.int(0)' : base(v.t) === 'bool' ? 'false' : '0'})`;
        return `const ${name(v.n, v.t).js} = ${init}.toVar();`;
      }));
      case 'do': return line(tab, () => {
        const e = s.e;
        if (e.k !== 'set') { const x = expr(e); return x.done ? '' : x.t === 'void' ? `${x.js};` : `${x.js}.toVar();`; }
        const r = expr(e.r), l = expr(e.l);
        return `${l.js}.assign(${e.op === '=' ? node(r, l.t) : `${l.js}.${OPS[e.op[0]]}(${r.js})`});`;
      });
      case 'when': {
        const out = [];
        let js = '';
        for (let at = s, first = true; ; first = false) {
          let c = '';
          const lines = line(tab, () => { c = expr(at.c).js; return ''; });
          if (lines.length && !first) throw new Error(`a hoist in an else of ${fn.n}`);
          out.push(...lines);
          js += `${first ? 'T.If' : '.ElseIf'}(${c}, () => {\n${body(at.a, inner).join('\n')}\n${tab}})`;
          if (at.b?.length === 1 && at.b[0].k === 'when') { at = at.b[0]; continue; }
          if (at.b) js += `.Else(() => {\n${body(at.b, inner).join('\n')}\n${tab}})`;
          break;
        }
        return [...out, `${tab}${js};`];
      }
      case 'for': {
        const from = expr(s.from).js, to = expr(s.to).js;
        scopes.push(new Map());
        const v = name(s.n, 'int');
        const js = `${tab}T.Loop({ start: ${from}, end: ${to}, type: 'int', condition: '${s.op}', name: '${v.js}' }, ({ ${v.js} }) => {\n${body(s.b, inner).join('\n')}\n${tab}});`;
        scopes.pop();
        return [js];
      }
      case 'return': return line(tab, () => { if (!s.e) return 'ret();'; const x = expr(s.e); return `ret(${node(x, fn.t)}, '${fn.t}');`; });
      case 'break': return [`${tab}T.Break();`];
      case 'continue': return [`${tab}T.Continue();`];
      case 'block': return body(s.b, tab);
    }
    throw new Error('stmt ' + s.k);
  }
  // The names a function sets.
  function sets(list, out = new Set()) {
    const walk = x => {
      if (!x || typeof x !== 'object') return;
      if (Array.isArray(x)) return x.forEach(walk);
      if (x.k === 'set') { let l = x.l; while (l.e) l = l.e; out.add(l.v); }
      if (x.k === 'call') prog.fns.get(x.f)?.ps.forEach((p, i) => { if (p.way) { let l = x.a[i]; while (l.e) l = l.e; out.add(l.v); } });
      Object.values(x).forEach(walk);
    };
    walk(list);
    return out;
  }
  function encode(n, as = n, mesh = false) {
    const f = fn = prog.fns.get(n);
    scopes = [new Map()];
    const set = sets(f.b), head = [], ins = f.ps.filter(p => !p.way);
    for (const p of f.ps) if (p.way) { extra.set(slot(f, p), { t: p.t, size: 0 }); scopes[0].set(p.n, { t: p.t, js: `G.${slot(f, p)}`, size: 0 }); }
    const names = ins.map(p => {
      const v = name(p.n, p.t);
      if (!set.has(p.n)) return v.js;
      head.push(`    const ${v.js} = ${v.js}_in.toVar();`);
      return `${v.js}_in`;
    });
    const b = body(f.b, '    ');
    if (mesh) meshInput(b);
    // The last return ends the function as a plain value.
    const last = b.at(-1);
    if (/^ {4}ret\(/.test(last) && f.t !== 'void') b[b.length - 1] = last.replace(/^ {4}ret\((.*), '\w+'\);$/s, '    return $1;');
    return `  const ${as} = F('${n}', '${f.t}', [${ins.map(p => `['${p.t}', '${p.n}']`).join(', ')}], (${ins.length ? `[${names.join(', ')}]` : ''}) => {\n${[...head, ...b].join('\n')}\n  });`;
  }
  return { encode, used, extra, constant: v => { fn = null; scopes = [new Map()]; return `  const ${v.n} = () => ${expr(v.e).js};`; } };
}

// Choose the intersection source while building the graph, outside the shader.
// Only the general rmRoom accepts mesh hits.
function meshInput(lines) {
  const index = prefix => {
    const matches = lines.flatMap((s, i) => s.startsWith('    ' + prefix) ? [i] : []);
    if (matches.length !== 1) throw Error(`Check rmRoom: ${prefix}`);
    return matches[0];
  };
  const first = index('rmPlace();'), last = index('const tf =');
  if (last <= first) throw Error('Check rmRoom placement');
  const original = lines.slice(first, last).join('\n').replace(/^/gm, '  ');
  lines.splice(first, last - first, `    if (mesh) {\n      mesh.contacts({ G, wi });\n    } else {\n${original}\n    }`);
  // The mesh covers a prefix of the box list. The rest (e.g. clear
  // objects) can still meet the ray in front of its nearest opaque hit.
  const loop = index('T.Loop({ start: T.int(0), end: R.uRmLNB,');
  lines[loop] = lines[loop].replace('start: T.int(0)', 'start: mesh ? mesh.hit({ G, p, d, tf, mf, nf, hit, seed, paintProfile }) : T.int(0)');
  // Only the unmodified room seed is guaranteed nonnegative here.
  for (let i = 0; i < lines.length; i++) {
    lines[i] = lines[i].replaceAll('rmHash(T.vec2(seed, ', 'rmSeedHash(T.vec2(seed, ');
  }
}

// Mesh hits change how WebGPU folds the seed into the sine phase.
// abs preserves the positive product and separates it from the addition.
function meshSeedHash(js) {
  const product = /p\.x\.mul\([\d.]+\)/;
  if (!product.test(js)) throw Error('Check rmHash seed product');
  const seed = js.replace("const rmHash = F('rmHash'", "const rmSeedHash = mesh?.webgpu ? F('rmSeedHash'")
    .replace(product, 'T.abs($&)').replace(/\);$/, ') : rmHash;');
  return `${js}\n${seed}`;
}

// Both intersection sources feed the same finish. This is a JS helper:
// the normal path still emits the original inline TSL operations.
function profilePaint(js) {
  const at = js.indexOf('    const m = own.x.toVar();');
  const end = js.indexOf('    return best;', at);
  if (at < 0 || end < 0) throw Error('Check rmTurned material boundaries');
  const args = '{ own, hq, nn, hR, H, hs, seed, d }';
  return `  const paintProfile = (${args}) => {\n${js.slice(at, end)}  };\n${js.slice(0, at)}    paintProfile(${args});\n${js.slice(end)}`;
}

// WGSL gives each vec3 array element a 16-byte stride. Keep the material
// in the fourth lane of the lower corner, saving one private array per pixel.
function packBoxes(src) {
  const packed = src
    .replace('vec3 rmB0[RM_NB];', 'vec4 rmBoxMin[RM_NB];')
    .replace('float rmBM[RM_NB];', '')
    .replace('rmB0[rmNB] = a;', 'rmBoxMin[rmNB] = vec4(a, m);')
    .replace('rmBM[rmNB] = m;', '')
    .replace(/\brmB0\[(\w+)\]/g, 'rmBoxMin[$1].xyz')
    .replace(/\brmBM\[(\w+)\]/g, 'rmBoxMin[$1].w');
  if (/\brmB[0M]\b/.test(packed) || !packed.includes('rmBoxMin[rmNB] = vec4(a, m);')) throw new Error('Check the room box layout');
  return packed;
}

/**
 * @param {Record<string, string>} full The shader for each use. @param {string} lite
 * @returns {string} The module's text.
 */
export function generate(full, lite) {
  /** @type {Map<string, Map<string, string[]>>} */
  const done = new Map(), encs = [];
  for (const use of USES) {
    const enc = encoder(parse(packBoxes(full[use]))), seen = new Set();
    encs.push(enc);
    const visit = n => {
      if (seen.has(n)) return;
      seen.add(n);
      enc.used.clear();
      const js = enc.encode(n, 'AS', n === 'rmRoom' && use === ''), uses = [...enc.used];
      uses.forEach(visit);
      // Uses with the same text share one function.
      const texts = done.get(n) ?? new Map();
      texts.set(js, [...texts.get(js) ?? [], use]);
      done.set(n, texts);
    };
    ENTRIES.forEach(visit);
  }
  const prog = parse(packBoxes(full[''])), enc = encs.at(-1), encL = encoder(parse(lite));
  const roomL = encL.encode('rmRoom', 'rmRoomLite');
  for (const n of encL.used) if (!done.get(n) || ![...done.get(n).values()].flat().includes('')) throw new Error('lite: no ' + n);
  const globals = [...prog.globals, ...prog.varyings].map(v => [v.n, v.t, v.size]);
  for (const [n, v] of [...encs.flatMap(e => [...e.extra]), ...encL.extra]) if (!globals.some(g => g[0] === n)) globals.push([n, v.t, v.size]);
  const fns = [...done].map(([n, texts]) => {
    // The commonest text goes last, with no test.
    const list = [...texts].sort((a, b) => a[1].length - b[1].length), head = `  const ${n} = `;
    const js = head + list.map(([text, uses], i) => (i < list.length - 1 ? `${uses.map(u => `use === '${u}'`).join(' || ')} ? ` : '') + text.replace('  const AS = ', '').replace(/;$/, '')).join('\n    : ') + ';';
    if (n === 'rmHash') return meshSeedHash(js);
    if (n === 'rmTurned') return profilePaint(js);
    return n === 'rmRoom' ? `${roomL}\n${js.replace(head, `${head}lite ? rmRoomLite : `)}` : js;
  });
  return `// Generated by rooms-tsl.gen.mjs from the GLSL in rooms.js. Do not edit.
// The room shader as TSL functions, for WebGPU and WebGL2.

/** The shader's global variables: name, type, and length for an array. */
export const GLOBALS = [
${globals.map(([n, t, s]) => `  ['${n}', '${t}'${s ? `, ${s}` : ''}],`).join('\n')}
];
/** The uniforms and textures that the functions read. */
export const UNIFORMS = { ${prog.uniforms.map(v => `${v.n}: '${v.t}'`).join(', ')} };

/**
 * Makes the functions. Call it once in each material build.
 * @param {any} T three/tsl
 * @param {Record<string, any>} R The uniform and texture nodes, by name, with load, lod and tex.
 * @param {Record<string, any>} G The global variables, by name.
 * @param {(name: string, type: string, inputs: string[][], f: any) => any} F Makes one function.
 * @param {(v?: any, type?: string) => any} ret An early return.
 * @param {(test: any, yes: any, no: any, type: string, heavy?: boolean) => any} pick A choice of two values.
 * @param {boolean} lite
 * @param {string} [use] The use of the rooms, from uses.js; '' holds them all.
 * @param {{contacts: Function, hit: Function, webgpu?: boolean}} [mesh] Full rooms only. contacts sets the box and sill ranges for window wi.
 * webgpu keeps the room seed product separate on that backend.
 * hit writes the nearest opaque hit in room space, leaves tf at wall depth on a miss and returns the first box still to trace.
 */
export function roomFns(T, R, G, F, ret, pick, lite, use = '', mesh) {
  if (mesh && (lite || use)) throw Error('Mesh hits need the full room shader');
${prog.consts.map(enc.constant).join('\n')}
${fns.join('\n')}
  return { ${ENTRIES.join(', ')} };
}
`;
}

/**
 * Writes one function and all that it calls.
 * @param {string} src The GLSL. @param {string} entry The function's name.
 * @returns {string} The module's text.
 */
export function generateOne(src, entry) {
  const prog = parse(src), enc = encoder(prog), done = new Map();
  const visit = n => { if (done.has(n)) return; enc.used.clear(); const js = enc.encode(n), uses = [...enc.used]; uses.forEach(visit); done.set(n, js); };
  visit(entry);
  const globals = [...[...prog.globals, ...prog.varyings].map(v => [v.n, v.t, v.size]), ...[...enc.extra].map(([n, v]) => [n, v.t, v.size])];
  return `// Generated by rooms-tsl.gen.mjs from the GLSL in folk.js. Do not edit.
// The figures' shader as TSL functions, for WebGPU and WebGL2.

/** The shader's global variables: name, type, and length for an array. */
export const GLOBALS = [
${globals.map(([n, t, s]) => `  ['${n}', '${t}'${s ? `, ${s}` : ''}],`).join('\n')}
];

/** Makes the functions, as roomFns does. @param {any} T @param {any} R @param {any} G @param {any} F @param {any} ret @param {any} pick */
export function folkFns(T, R, G, F, ret, pick) {
${prog.consts.map(enc.constant).join('\n')}
${[...done.values()].join('\n')}
  return { ${entry} };
}
`;
}

async function main() {
  const esbuild = createRequire(import.meta.url)('esbuild');
  // Some imports of rooms.js exist only as TypeScript until a build.
  const ts = { name: 'ts', setup(b) { b.onResolve({ filter: /^\..*\.js$/ }, a => { const p = resolve(a.resolveDir, a.path), q = p.replace(/js$/, 'ts'); return !existsSync(p) && existsSync(q) ? { path: q } : undefined; }); } };
  const { outputFiles } = await esbuild.build({ stdin: { contents: "export * from './rooms.js'; export { shaderFor } from './uses.js'; export { makeFolk } from './folk.js';", resolveDir: HERE }, bundle: true, write: false, format: 'esm', alias: { three: createRequire(import.meta.url).resolve('three').replace(/three\.cjs$/, 'three.module.js') }, plugins: [ts] });
  const { ROOM_FS, ROOM_FS_LITE, roomPatch, makeFolk, shaderFor } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
  // The rain on the pane is in the patch alone.
  const mat = {}, shader = { uniforms: {}, vertexShader: '', fragmentShader: 'void main() {' };
  roomPatch(mat, {});
  mat.onBeforeCompile(shader);
  const wet = shader.fragmentShader.slice(shader.fragmentShader.indexOf('uniform sampler2D tWet;'), shader.fragmentShader.lastIndexOf('void main() {'));
  const text = generate(Object.fromEntries(USES.map(u => [u, `${u ? shaderFor(ROOM_FS, u) : ROOM_FS}\n${wet}`])), ROOM_FS_LITE);
  writeFileSync(resolve(HERE, 'rooms-tsl-fns.js'), text);
  console.log(`rooms-tsl-fns.js: ${text.split('\n').length} lines, ${(text.length / 1024).toFixed(0)} KB`);
  // The figures' shader shows itself to a renderer that draws nothing.
  let fs = '';
  makeFolk(/** @type {any} */ ({ getRenderTarget() {}, setRenderTarget() {}, render(scene) { fs = scene.children[0].material.fragmentShader; } }));
  const folk = generateOne(fs.replace('void main() {', 'vec4 folkAt() {').replace('gl_FragColor =', 'return'), 'folkAt');
  writeFileSync(resolve(HERE, 'folk-tsl-fns.js'), folk);
  console.log(`folk-tsl-fns.js: ${folk.split('\n').length} lines, ${(folk.length / 1024).toFixed(0)} KB`);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();

// Offline only. Ship WGSL, never a shader compiler.
// Run from the repo root after changing a pass or shared chunk. See docs/toys/gasgiant.md.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const bundle = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './gasgiant/src/clouds.ts';
    export * from './gasgiant/src/ammonia.ts';
    export * from './gasgiant/src/shelves.ts';
    export * from './gasgiant/src/map.ts';
    export * from './gasgiant/src/orbit.ts';
    export * from './gasgiant/src/cabin.ts';
    export * from './gasgiant/src/port.ts';
    export * from './gasgiant/src/post.ts';
    export * from './gasgiant/twisters.js';
    export * from './shared/glsl-prune.js';
    export { DOWN, UP } from './shared/glow.js';` },
  plugins: [{
    name: 'bloom-passes',
    setup(builder) {
      builder.onLoad({ filter: /\/shared\/glow\.js$/ }, ({ path }) => ({
        contents: readFileSync(path, 'utf8') + '\nexport { DOWN, UP };',
      }));
    },
  }],
  bundle: true, write: false, format: 'esm',
});
const src = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const sources = {
  bake: src.BAKE_FS, funnel: src.FUNNEL_FS, swirl: src.SWIRL_FS, wall: src.WALL_FS, belts: src.BELTS_FS,
  bank: src.BANK_FS, shelf: src.SHELF_FS, map: src.MAP_FS, hist: src.HIST_FS, comp: src.COMPOSITE_FS, bok: src.BOKEH_FS,
  down: src.DOWN, up: src.UP, port: src.PORT_FS, light: src.LIGHT_FS, cabin: src.CABIN_FS, fin: src.FINAL_FS, cards: src.CARD_BAKE_FS,
  ...Object.fromEntries(Object.keys(src.ZONES).map(zone => [zone, src.marchFS(zone)])),
};

// Give each value a vec4 slot. Matrices occupy three padded columns.
function compile(name, shader, dir) {
  const slots = {}, textures = {};
  let size = 0, binding = 1;
  const globals = ['#define texture(s,uv) textureLod(s,uv,0.0)'];
  let body = src.pruneGLSL(shader)
    // The TSL wet pane has north at row zero, unlike the GL pane.
    .replace('texture(uPane,st)', 'texture(uPane,vec2(st.x,1.0-st.y))')
    // The guard's second test already catches NaNs.
    .replace('any(isnan(c)) || ', '')
    .replace(/^#version.*|^precision.*;/gm, '')
    .replace(/^in vec2 vUv;/m, 'layout(location=0) in vec2 vUv;')
    .replace(/^out vec4 o;/m, 'layout(location=0) out vec4 o;')
    .replace(/uniform\s+(?:(?:mediump|highp) )?(\w+)\s+([^;]+);/g, (_, type, list) => {
      for (const spec of list.split(',')) {
        const [, id, count] = /^(\w+)(?:\[(\d+)\])?$/.exec(spec.trim());
        if (type.startsWith('sampler')) {
          textures[id] = binding;
          globals.push(`layout(binding=${binding++}) uniform texture${type.slice(7)} ${id}Tex;`,
            `layout(binding=${binding++}) uniform sampler ${id}Sampler;`,
            `#define ${id} ${type}(${id}Tex,${id}Sampler)`);
        } else {
          const idx = size;
          slots[id] = idx * 4;
          size += count ? Number(count) : type === 'mat3' ? 3 : 1;
          if (count) {
            if (type !== 'vec4') throw Error(type);
            globals.push(`#define ${id}_AT(i) params[${idx} + (i)]`);
          } else {
            const value = type === 'mat3' ? `mat3(params[${idx}].xyz,params[${idx+1}].xyz,params[${idx+2}].xyz)`
              : type === 'int' ? `int(params[${idx}].x)` : `params[${idx}].${{ float:'x', vec2:'xy', vec3:'xyz', vec4:'xyzw' }[type]}`;
            globals.push(`#define ${id} ${value}`);
          }
        }
      }
      return '';
    })
    .replace(/\b(uTw[ABC]|uFlash|uBandBolt|uPilots|uWakes|uWakeBounds|uBlade)\[([^\]]+)\]/g, '$1_AT($2)');
  // Vulkan separates samplers. These helpers each have one caller.
  for (const [fn, tex] of [['gwUp', 'uSrc'], ['bokeh', 'uScene']]) {
    body = body.replace(`${fn}(sampler2D t,`, `${fn}(`).replace(`${fn}(${tex},`, `${fn}(`);
    if (body.includes(`${fn}(`)) body = body.replaceAll('texture(t,', `texture(${tex},`);
  }
  const input = join(dir, name + '.frag'), spv = input + '.spv', out = input + '.wgsl';
  const block = size ? `layout(std140,binding=0) uniform Data { vec4 params[${size}]; };` : '';
  writeFileSync(input, ['#version 450', block, ...globals, body].join('\n'));
  execFileSync('glslangValidator', ['-V', input, '-o', spv], { stdio: 'inherit' });
  // Fold local loads without inlining the density function into each shadow tap.
  execFileSync('spirv-opt', ['--eliminate-local-single-block', '--eliminate-local-single-store',
    '--simplify-instructions', '--eliminate-dead-code-aggressive', '--eliminate-dead-functions',
    spv, '-o', spv], { stdio: 'inherit' });
  execFileSync('naga', ['--compact', spv, out], { stdio: 'inherit' });
  let code = readFileSync(out, 'utf8');
  for (const [key, b] of Object.entries(textures)) {
    if (!code.includes(`@binding(${b})`)) delete textures[key];
  }
  // Three supplies the bindings and fragment entry. Its outputStruct reads
  // the cloud's second output (oD) immediately after the colour function.
  code = code
    .replace(/struct FragmentOutput \{[^}]+\}/, '')
    .replace(/return FragmentOutput\((\w+), \w+\);/, 'return $1;')
    .replace(/@group\(0\) @binding\(\d+\)\s+var \w+: [^;]+;/g, '')
    .replace(/@group\(0\) @binding\(0\)\s+var<uniform>/, 'var<private>')
    .replace(/@fragment\s+fn main\([^{]+{/, 'fn divePass(vUv: vec2f, gl_FragCoord: vec4f) -> vec4f {\n// THREE_UNIFORMS');
  if (!code.includes('// THREE_UNIFORMS') || /@binding|FragmentOutput/.test(code) ||
      (size && !code.includes('var<private> unnamed: Data;')) ||
      (name in src.ZONES && !code.includes('var<private> oD: vec4<f32>;'))) {
    throw Error(`Unexpected WGSL layout for ${name}`);
  }
  for (const key of Object.keys(textures)) {
    if (!code.includes(key + 'Tex') || !code.includes(key + 'Sampler')) throw Error(`Missing ${key} in ${name}`);
  }
  return { size, slots, textures, code };
}

const dir = mkdtempSync(join(tmpdir(), 'gg-'));
mkdirSync('gasgiant/gpu', { recursive: true });
try {
  for (const [name, shader] of Object.entries(sources)) {
    const pass = compile(name, shader, dir);
    writeFileSync(`gasgiant/gpu/${name}.json`, JSON.stringify(pass) + '\n');
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}

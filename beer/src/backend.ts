// Which backend the renderer takes: the cauldron's rule.
// Firefox's WebGPU froze Zen on Windows (Tom, 2026-11-29); Firefox takes WebGL2.
// ?gl forces WebGL2 anywhere; ?gpu forces WebGPU anywhere.
export function forceGL(search: string, ua: string): boolean {
  const q = new URLSearchParams(search);
  if (q.has('gpu')) return false;
  if (q.has('gl')) return true;
  return /\bFirefox\//.test(ua);
}

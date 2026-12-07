// ?bench: the page reads and writes no stored setting, so every run starts from the defaults.
// It must load before the shell: main.js imports it first.
if (new URLSearchParams(location.search).has('bench')) {
  const mem = new Map<string, string>(), P = Storage.prototype;
  const own = (k: string) => String(k).startsWith('stimming.');
  const get = P.getItem, set = P.setItem, del = P.removeItem;
  P.getItem = function (k) { return own(k) ? (mem.has(k) ? mem.get(k) as string : null) : get.call(this, k); };
  P.setItem = function (k, v) { if (own(k)) mem.set(k, String(v)); else set.call(this, k, v); };
  P.removeItem = function (k) { if (own(k)) mem.delete(k); else del.call(this, k); };
}

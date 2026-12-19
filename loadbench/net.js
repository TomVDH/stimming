// Fetch rules for the bench page. Pure: the caller passes fetch in.

const pause = ms => new Promise(r => setTimeout(r, ms));

// Only a 404 means no page. Any other failure keeps the toy in scope.
export async function pageExists(fetcher, url, { tries = 3, wait = 200 } = {}) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetcher(url, { method: 'HEAD' });
      if (r.ok) return true;
      if (r.status === 404) return false;
    } catch { /* retry */ }
    if (i < tries - 1) await pause(wait);
  }
  return true;
}

// Returns the body of a good response. Throws when every try fails.
export async function fetchText(fetcher, url, { tries = 3, wait = 200 } = {}) {
  let last = null;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetcher(url);
      if (r.ok) return await r.text();
      last = new Error(`${url}: status ${r.status}`);
    } catch (e) { last = e; }
    if (i < tries - 1) await pause(wait);
  }
  throw last;
}

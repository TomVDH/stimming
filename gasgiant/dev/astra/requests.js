// Bound simultaneous module requests on the local, single-threaded server.
// Only documents under dev/astra use this queue. Nothing is cached.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
const lanes = [Promise.resolve(), Promise.resolve(), Promise.resolve()];
let next = 0;
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const lane = next++ % lanes.length;
  const work = lanes[lane].then(async () => {
    for (let i = 0; ; i++) {
      try { return await fetch(req); }
      catch (error) { if (i === 2 || req.signal.aborted) throw error; }
    }
  });
  lanes[lane] = work.catch(() => {});
  event.respondWith(work);
});

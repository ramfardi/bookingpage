/*
 * Offline support for the groomer's Today screen ONLY (/today/{siteId}).
 * Registered with scope "/today/", so it never touches the website, the
 * editor or anything else.
 *
 * - Saves the Today page itself and its scripts/styles so it opens without
 *   signal (network first for the page, so a new version always wins).
 * - NEVER saves /api/ responses: the day's client data is stored by the
 *   page itself, encrypted with the groomer's PIN.
 */
const CACHE = "sbm-today-v1";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("sbm-today-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return; // client data: never cached

  // The Today page: network first, saved copy when offline.
  if (req.mode === "navigate") {
    if (!url.pathname.startsWith("/today/")) return;
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(url.pathname, copy));
          }
          return res;
        })
        .catch(() => caches.match(url.pathname).then((hit) => hit || Response.error()))
    );
    return;
  }

  // Scripts, styles, fonts and icons (file names change with each release).
  if (url.pathname.startsWith("/_next/static/") || /^\/(favicon[^/]*|logo\.png)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          })
      )
    );
  }
});

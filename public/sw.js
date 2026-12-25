// Keeps the lessons a student has opened readable without a connection. Nothing else about a person is stored:
// no marks, no attendance, no teacher or parent pages. Signing out, or being sent to the sign-in page, clears them.
const LESSONS = "lessons-v2"; // also named in components/app/install.tsx and offline.html
const FILES = "files-v1";
const OFFLINE = "/offline.html";
const ALWAYS = [OFFLINE, "/brand/logo-ar.svg", "/brand/logo-en.svg"];
const MAX_LESSONS = 40;
const MAX_FILES = 300;
const isLesson = (path) => /^(\/ar)?\/s\/lessons\/[^/]+$/.test(path);
const isLogin = (path) => /^(\/ar)?\/login$/.test(path);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(FILES).then((c) => c.addAll(ALWAYS.map((path) => new Request(path, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name !== LESSONS && name !== FILES) await caches.delete(name);
    await self.clients.claim();
  })());
});

async function trim(name, max) {
  const cache = await caches.open(name);
  const keys = (await cache.keys()).filter((r) => !ALWAYS.includes(new URL(r.url).pathname));
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => cache.delete(k)));
}

/** Saves the page and the scripts and fonts it names, so it opens whole. */
async function keepLesson(path, response) {
  const lessons = await caches.open(LESSONS);
  await lessons.delete(path); // put it last, so the oldest opened lesson is dropped first
  await lessons.put(path, response.clone());
  await trim(LESSONS, MAX_LESSONS);
  const html = await response.text();
  const files = await caches.open(FILES);
  const names = new Set(html.match(/\/_next\/static\/[^"'\\)\s<>]+/g) ?? []);
  await Promise.all([...names].map(async (name) => {
    if (!(await files.match(name))) await files.add(name).catch(() => {}); // one missing file must not lose the page
  }));
  await trim(FILES, MAX_FILES);
}

// The app moves between pages without loading HTML, so an opened lesson asks to be saved.
self.addEventListener("message", (event) => {
  if (event.data?.type !== "keep") return;
  const url = new URL(event.data.url, self.location.origin);
  if (url.origin !== self.location.origin || !isLesson(url.pathname)) return;
  event.waitUntil(fetch(url.pathname, { credentials: "same-origin", headers: { accept: "text/html" } })
    .then((res) => (res.ok && !res.redirected ? keepLesson(url.pathname, res) : undefined)).catch(() => {}));
});

async function openPage(event, url) {
  try {
    const response = await fetch(event.request);
    // The sign-in page itself means nobody is signed in. A signed-in person is redirected from it, and keeps the lessons.
    if (isLogin(url.pathname) && response.ok && !response.redirected) event.waitUntil(caches.delete(LESSONS));
    return response;
  } catch {
    const saved = isLesson(url.pathname) ? await (await caches.open(LESSONS)).match(url.pathname) : undefined;
    return saved ?? (await caches.match(OFFLINE)) ?? Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (event.request.mode === "navigate") return event.respondWith(openPage(event, url));
  // The logo can change, so the saved copy is only for when there is no connection.
  if (ALWAYS.includes(url.pathname))
    return event.respondWith(fetch(event.request).catch(async () => (await caches.match(url.pathname)) ?? Response.error()));
  // These files never change under the same name.
  if (url.pathname.startsWith("/_next/static/"))
    event.respondWith(caches.match(event.request).then((hit) => hit ?? fetch(event.request)));
});

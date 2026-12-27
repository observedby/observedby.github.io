// Keeps a copy of this website on the device, so that it opens without the internet. scripts/site.mjs writes this file.
// It loads the files of this website and no others. It never receives the text of a user.
const STORE = 'observed-by-08b3e5774dd1';
const FILES = [
  "./",
  "method.html",
  "the-line.html",
  "privacy-and-misuse.html",
  "about.html",
  "examples.html",
  "seoul.html",
  "templates.html",
  "draft-shared-home.html",
  "draft-club.html",
  "draft-group-money.html",
  "draft-meetings.html",
  "draft-shared-space.html",
  "draft-online-group.html",
  "draft-ai-at-work.html",
  "draft-personal-data.html",
  "draft-public-promise.html",
  "lines.html",
  "style.css",
  "pages.js",
  "inter-400.woff2",
  "inter-500.woff2",
  "inter-600.woff2",
  "space-grotesk-500.woff2",
  "space-grotesk-600.woff2",
  "icon.svg",
  "seoul-picture.png"
];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(STORE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('observed-by-') && k !== STORE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  const web = fetch(e.request), late = new Promise((_, stop) => setTimeout(stop, 5000));
  const copy = () => caches.open(STORE).then((c) => c.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? c.match('./') : undefined)));
  // No connection, or no reply after five seconds: the copy opens. Without a copy, the page waits for the web.
  e.respondWith(Promise.race([web, late]).catch(() => copy().then((r) => r || web)));
});

const CACHE = "dromos-trainer-v124";
const APP_SHELL = [
  "./", "./index.html", "./manifest.webmanifest", "./css/styles.css?v=124", "./css/fonts.css?v=116",
  "./assets/fonts/inter-var-latin.woff2", "./assets/fonts/inter-var-latin-ext.woff2", "./assets/fonts/inter-var-greek.woff2", "./assets/fonts/inter-var-greek-ext.woff2", "./assets/fonts/gfs-didot-400-greek.woff2",
  "./js/tuning.js?v=118", "./js/profiles.js?v=118", "./js/theory.js?v=95", "./js/harmony-journey.js?v=15", "./js/modes.js?v=119", "./js/scale-library.js?v=122", "./js/chord-map.js?v=119", "./js/chord-path.js?v=119", "./js/melody-harmony.js?v=27", "./js/pitch-lab.js?v=23", "./js/ear-drills.js?v=53", "./js/styles.js?v=95", "./js/analysis.js?v=124", "./js/studies.js?v=14", "./js/musicxml.js?v=14", "./js/resources.js?v=124", "./js/video.js?v=95", "./js/coach.js?v=118", "./js/practice.js?v=116", "./js/bouzouki-knowledge.js?v=114", "./js/picking-lab.js?v=116", "./js/picking-view.js?v=115", "./js/neck-hdr.js?v=116", "./js/practice-engine.js?v=88", "./js/onset-listener.js?v=91", "./js/take-recorder.js?v=100", "./js/toolkit.js?v=95", "./js/songs.js?v=95", "./js/tactical-examples.js?v=95",
  "./js/triads.js?v=116", "./js/fretboard.js?v=116", "./js/guitar-voicings.js?v=14", "./js/audio.js?v=116", "./js/page-guides.js?v=124", "./js/neck-explorer.js?v=122", "./js/explorer.js?v=124", "./js/chord-shapes.js?v=119", "./js/chord-practice.js?v=119", "./js/scale-chords.js?v=119", "./js/chords-page.js?v=124", "./js/scale-families.js?v=123", "./js/scale-progressions.js?v=121", "./js/progressions-view.js?v=121", "./js/scale-picker.js?v=123", "./js/teaching-notes.js?v=123", "./js/my-notes.js?v=124", "./js/note-research.js?v=124", "./js/scale-sheet.js?v=124", "./js/app.js?v=124",
  "./assets/icons/icon-192.png",
  "./assets/icons/apple-touch-icon.png",
  "./assets/audio/salamander/C2.mp3", "./assets/audio/salamander/Ds2.mp3", "./assets/audio/salamander/Fs2.mp3", "./assets/audio/salamander/A2.mp3",
  "./assets/audio/salamander/C3.mp3", "./assets/audio/salamander/Ds3.mp3", "./assets/audio/salamander/Fs3.mp3", "./assets/audio/salamander/A3.mp3",
  "./assets/audio/salamander/C4.mp3", "./assets/audio/salamander/Ds4.mp3", "./assets/audio/salamander/Fs4.mp3", "./assets/audio/salamander/A4.mp3",
  "./assets/audio/salamander/C5.mp3", "./assets/audio/salamander/Ds5.mp3", "./assets/audio/salamander/Fs5.mp3", "./assets/audio/salamander/A5.mp3",
  "./assets/audio/salamander/C6.mp3"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))
  )));
  self.clients.claim();
});

// Two rules.
// 1. The page itself always comes from the network, so an online session
//    sees the current deployment. The cached copy is the fallback when the
//    network fails, or has not answered in a few seconds on a weak signal.
// 2. A file whose address carries its version (js/app.js?v=124), and the
//    fonts and samples under assets/, is served from the cache at once: the
//    page names the versions, so a new deployment asks for new addresses.
//    Every release opens a new cache and fills it from the network.
const NAVIGATION_TIMEOUT_MS = 3000;

function store(request, response) {
  if (!response || !response.ok) return Promise.resolve();
  const copy = response.clone();
  return caches.open(CACHE).then((cache) => cache.put(request, copy));
}

function cacheFirst(event) {
  return caches.open(CACHE).then((cache) => cache.match(event.request)).then((cached) => {
    if (cached) return cached;
    return fetch(event.request).then((response) => {
      event.waitUntil(store(event.request, response));
      return response;
    });
  });
}

function networkFirst(event) {
  const fallback = () => caches.match(event.request).then((cached) =>
    cached || (event.request.mode === "navigate" ? caches.match("./index.html") : undefined));
  const fromNetwork = fetch(event.request).then((response) => {
    event.waitUntil(store(event.request, response));
    return response;
  });
  if (event.request.mode !== "navigate") {
    return fromNetwork.catch(() => fallback().then((cached) => cached || Response.error()));
  }
  // A page load on a weak signal: after the timeout the cached page answers,
  // if there is one. The network answer, when it comes, still refreshes the cache.
  let timer;
  const slow = new Promise((resolve) => { timer = setTimeout(resolve, NAVIGATION_TIMEOUT_MS); })
    .then(fallback).then((cached) => cached || fromNetwork);
  return Promise.race([
    fromNetwork.then((response) => { clearTimeout(timer); return response; }),
    slow
  ]).catch(() => fallback().then((cached) => cached || Response.error()));
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  const versioned = url.searchParams.has("v") || url.pathname.indexOf("/assets/") >= 0;
  event.respondWith(versioned && event.request.mode !== "navigate" ? cacheFirst(event) : networkFirst(event));
});

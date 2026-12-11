const CACHE = "dromos-trainer-v118";
const APP_SHELL = [
  "./", "./index.html", "./manifest.webmanifest", "./css/styles.css?v=118", "./css/fonts.css?v=116",
  "./assets/fonts/inter-var-latin.woff2", "./assets/fonts/inter-var-latin-ext.woff2", "./assets/fonts/inter-var-greek.woff2", "./assets/fonts/inter-var-greek-ext.woff2", "./assets/fonts/gfs-didot-400-greek.woff2",
  "./js/tuning.js?v=118", "./js/profiles.js?v=118", "./js/theory.js?v=95", "./js/harmony-journey.js?v=15", "./js/modes.js?v=95", "./js/scale-library.js?v=118", "./js/chord-map.js?v=17", "./js/chord-path.js?v=25", "./js/melody-harmony.js?v=27", "./js/pitch-lab.js?v=23", "./js/ear-drills.js?v=53", "./js/styles.js?v=95", "./js/analysis.js?v=95", "./js/studies.js?v=14", "./js/musicxml.js?v=14", "./js/resources.js?v=95", "./js/video.js?v=95", "./js/coach.js?v=118", "./js/practice.js?v=116", "./js/bouzouki-knowledge.js?v=114", "./js/picking-lab.js?v=116", "./js/picking-view.js?v=115", "./js/neck-hdr.js?v=116", "./js/practice-engine.js?v=88", "./js/onset-listener.js?v=91", "./js/take-recorder.js?v=100", "./js/toolkit.js?v=95", "./js/songs.js?v=95", "./js/tactical-examples.js?v=95",
  "./js/triads.js?v=116", "./js/fretboard.js?v=116", "./js/guitar-voicings.js?v=14", "./js/audio.js?v=116", "./js/page-guides.js?v=118", "./js/neck-explorer.js?v=116", "./js/explorer.js?v=118", "./js/chord-shapes.js?v=118", "./js/chord-practice.js?v=118", "./js/scale-chords.js?v=118", "./js/chords-page.js?v=118", "./js/app.js?v=118",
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

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  // Online sessions must see the current curriculum and interface. The cache
  // is an offline fallback, not a reason to keep serving an old deployment.
  event.respondWith(fetch(event.request).then((response) => {
    if (response && response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)));
    }
    return response;
  }).catch(() => caches.match(event.request).then((cached) =>
    cached || (event.request.mode === "navigate" ? caches.match("./index.html") : Response.error())
  )));
});

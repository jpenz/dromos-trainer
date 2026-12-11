import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(path.join(root, "sw.js"), "utf8");
const ORIGIN = "https://app.test";

// A small stand-in for the service worker globals: one cache, a scripted network.
function boot({ cached = {}, network }) {
  const store = new Map(Object.entries(cached));
  const handlers = {};
  const calls = [];
  const response = (body, ok = true) => ({ ok, body, clone() { return response(body, ok); } });
  const cache = {
    match: (req) => Promise.resolve(store.get(key(req))),
    put: (req, res) => { store.set(key(req), res); return Promise.resolve(); },
    addAll: () => Promise.resolve()
  };
  const key = (req) => (typeof req === "string" ? new URL(req, ORIGIN + "/").href : req.url);
  const context = vm.createContext({
    URL, Promise, setTimeout, clearTimeout,
    Response: { error: () => response("network error", false) },
    caches: { open: () => Promise.resolve(cache), match: (req) => cache.match(req), keys: () => Promise.resolve([]), delete: () => Promise.resolve() },
    fetch: (req) => { calls.push(req.url); return network(req, response); },
    self: { location: { origin: ORIGIN }, addEventListener: (name, fn) => { handlers[name] = fn; }, skipWaiting() {}, clients: { claim() {} } }
  });
  vm.runInContext(source, context);
  const get = (pathname, mode = "no-cors") => {
    let answer;
    const pending = [];
    handlers.fetch({
      request: { method: "GET", url: ORIGIN + pathname, mode },
      respondWith: (p) => { answer = p; },
      waitUntil: (p) => { pending.push(p); }
    });
    return answer ? answer.then((res) => Promise.all(pending).then(() => res)) : Promise.resolve(null);
  };
  return { get, calls, store, response };
}

test("a versioned file comes from the cache without touching the network", async () => {
  const sw = boot({
    cached: { [ORIGIN + "/js/app.js?v=119"]: { ok: true, body: "cached app" } },
    network: () => Promise.reject(new Error("offline"))
  });
  const res = await sw.get("/js/app.js?v=119");
  assert.equal(res.body, "cached app");
  assert.deepEqual(sw.calls, []);
});

test("a new version is not in the cache: it is fetched once, then stored", async () => {
  const sw = boot({
    cached: { [ORIGIN + "/js/app.js?v=119"]: { ok: true, body: "old app" } },
    network: (req, response) => Promise.resolve(response("new app"))
  });
  assert.equal((await sw.get("/js/app.js?v=120")).body, "new app");
  assert.equal((await sw.get("/js/app.js?v=120")).body, "new app");
  assert.deepEqual(sw.calls, [ORIGIN + "/js/app.js?v=120"], "the second request is served from the cache");
  assert.equal((await sw.get("/js/app.js?v=119")).body, "old app");
});

test("a failed fetch of a versioned file is not stored", async () => {
  const sw = boot({ network: (req, response) => Promise.resolve(response("not found", false)) });
  assert.equal((await sw.get("/js/app.js?v=120")).ok, false);
  assert.equal(sw.store.size, 0);
});

test("the page comes from the network when the network answers", async () => {
  const sw = boot({
    cached: { [ORIGIN + "/index.html"]: { ok: true, body: "old page" } },
    network: (req, response) => Promise.resolve(response("new page"))
  });
  const res = await sw.get("/", "navigate");
  assert.equal(res.body, "new page");
  assert.equal(sw.store.get(ORIGIN + "/").body, "new page", "and the cache is refreshed");
});

test("the page falls back to the cached copy when the network fails", async () => {
  const sw = boot({
    cached: { [ORIGIN + "/index.html"]: { ok: true, body: "cached page" } },
    network: () => Promise.reject(new Error("offline"))
  });
  assert.equal((await sw.get("/", "navigate")).body, "cached page");
  // A page address with a version in it is still a page: never cache-first.
  assert.equal((await sw.get("/?v=1", "navigate")).body, "cached page");
  assert.equal(sw.calls.length, 2);
});

test("with no cached page and no network the answer is an error, not a hang", async () => {
  const sw = boot({ network: () => Promise.reject(new Error("offline")) });
  assert.equal((await sw.get("/", "navigate")).ok, false);
});

test("the API and other origins are left alone", async () => {
  const sw = boot({ network: () => Promise.reject(new Error("should not be called")) });
  assert.equal(await sw.get("/api/release?cb=1"), null);
  assert.deepEqual(sw.calls, []);
});

test("an unversioned file stays network-first, with the cache as fallback", async () => {
  let online = true;
  const sw = boot({ network: (req, response) => (online ? Promise.resolve(response("fresh manifest")) : Promise.reject(new Error("offline"))) });
  assert.equal((await sw.get("/manifest.webmanifest")).body, "fresh manifest");
  online = false;
  assert.equal((await sw.get("/manifest.webmanifest")).body, "fresh manifest");
  assert.equal(sw.calls.length, 2, "it asked the network both times");
});

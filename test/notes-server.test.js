import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { EventEmitter } from "node:events";
import { createHmac } from "node:crypto";
import { activeAdapter, cleanUrl, clearAdapters, normaliseResult, plainText, registerAdapter, researchAvailable, researchInput, researchNote, sourceKind, LIMITS } from "../api/_lib/research.js";
import { addressHash, createHandler, dailyCap, DAILY_CAP, PER_ADDRESS_DAY, PER_DAY, PER_HOUR } from "../api/_lib/notes-handler.js";
import { createSession } from "../api/_lib/session.js";

const SECRET = "this-is-a-test-secret-with-more-than-thirty-two-characters";
const PROFILE = "ec3e9c93-ca45-44e8-91e1-62f483840f6a";
const NOTE = "SECRET-NOTE: slide into the 3rd on the kalamatiano";

function withSecret(fn) {
  return async () => {
    const prior = process.env.COACH_SESSION_SECRET;
    process.env.COACH_SESSION_SECRET = SECRET;
    try { await fn(); } finally { if (prior == null) delete process.env.COACH_SESSION_SECRET; else process.env.COACH_SESSION_SECRET = prior; }
  };
}
// A response that is also an event emitter, as Node's is.
function emitterResponse() {
  const r = Object.assign(new EventEmitter(), { statusCode: 0, headers: {}, body: "", writableFinished: false });
  r.status = (x) => { r.statusCode = x; return r; };
  r.setHeader = (k, v) => { r.headers[k] = v; return r; };
  r.end = (b) => { r.body = b || ""; r.writableFinished = true; return r; };
  r.json = () => JSON.parse(r.body || "{}");
  return r;
}
function response() {
  const r = { statusCode: 0, headers: {}, body: "" };
  r.status = (s) => { r.statusCode = s; return r; };
  r.setHeader = (k, v) => { r.headers[k] = v; return r; };
  r.end = (b) => { r.body = b || ""; return r; };
  r.json = () => JSON.parse(r.body || "{}");
  return r;
}
function request(method, body, token, ip) {
  const headers = { "x-real-ip": ip || "203.0.113.7" };
  if (token) headers.authorization = "Bearer " + token;
  return { method, headers, body };
}
// A database stand-in for claimResearchRun: it counts and inserts in one step, as the
// conditional INSERT does, after a delay like a network round trip. `pre` seeds rows.
function fakeDb(opts) {
  const o = opts || {};
  const calls = [];
  const runs = (o.pre || []).slice();
  const now = () => Date.now();
  return {
    calls, runs,
    async claimResearchRun(arg) {
      calls.push(JSON.parse(JSON.stringify(arg)));
      if (o.delay) await new Promise((r) => setTimeout(r, Math.random() * o.delay));
      if (o.fail) throw new Error("db down " + o.fail);
      const { profileId, ipHash, limits } = arg;
      const day = runs.filter((r) => r.t > now() - 86400000);
      const c = {
        service: day.length, day: day.filter((r) => r.p === profileId).length, address: day.filter((r) => r.ip === ipHash).length,
        hour: day.filter((r) => r.p === profileId && r.t > now() - 3600000).length
      };
      if (c.service < limits.service && c.day < limits.day && c.hour < limits.hour && c.address < limits.address) { runs.push({ p: profileId, ip: ipHash, t: now() }); return { ok: true }; }
      return { ok: false, reason: c.service >= limits.service ? "service" : c.day >= limits.day ? "day" : c.address >= limits.address ? "address" : "hour" };
    }
  };
}
const P2 = "0b3f6a1e-5d2c-4c7b-9a51-3e2f1c0d9b88";
const GOOD = {
  blocks: [{ text: "Nikriz has a raised 4th that leans up to the 5th.", sources: [0] }, { text: "Players often open with a slide.", sources: [1, 0] }],
  sources: [{ url: "https://example.org/nikriz", title: "Nikriz notes" }, { url: "https://www.youtube.com/watch?v=x", title: "A taximi" }],
  model: "stand-in-1"
};
const adapterOf = (result, seen) => ({ name: "fake", keyEnv: "FAKE_KEY", async research(input, ctx) { if (seen) seen.push({ input, ctx }); if (result instanceof Error) throw result; return typeof result === "function" ? result(input, ctx) : result; } });
// Every console method spied: nothing the note says may reach a log.
function spyConsole() {
  const lines = [];
  const saved = {};
  for (const k of ["log", "info", "warn", "error", "debug"]) { saved[k] = console[k]; console[k] = (...a) => lines.push(a.map(String).join(" ")); }
  return { lines, restore() { Object.assign(console, saved); } };
}

test("research ships with no adapter: not available in production today", () => {
  clearAdapters();
  assert.equal(researchAvailable({ ANY_KEY: "x" }), false);
  assert.equal(researchAvailable(process.env), false);
  const src = fs.readFileSync(new URL("../api/_lib/research.js", import.meta.url), "utf8");
  assert.doesNotMatch(src.replace(/\/\*[\s\S]*?\*\//, ""), /registerAdapter\(\{/, "no adapter registered in the shipped file");
  // Registered but no key: still not available.
  registerAdapter(adapterOf(GOOD));
  assert.equal(researchAvailable({}), false);
  assert.equal(researchAvailable({ FAKE_KEY: "  " }), false);
  assert.equal(researchAvailable({ FAKE_KEY: "k" }), true);
  assert.equal(activeAdapter({ FAKE_KEY: "k" }).name, "fake");
  clearAdapters();
});

test("normalising: http and https only, social sites dropped, kinds from the host", () => {
  const out = normaliseResult({
    blocks: [{ text: "a", sources: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16] }],
    sources: [
      { url: "javascript:alert(1)", title: "x" }, { url: "ftp://a.org/x", title: "x" }, { url: "data:text/html,x", title: "x" },
      { url: "https://www.facebook.com/x", title: "fb" }, { url: "https://m.facebook.com/x", title: "fb" }, { url: "https://fb.com/x", title: "fb" },
      { url: "https://linkedin.com/in/x", title: "li" }, { url: "https://www.instagram.com/x", title: "ig" }, { url: "https://tiktok.com/@x", title: "tt" },
      { url: "https://x.com/x", title: "x" }, { url: "https://twitter.com/x", title: "tw" },
      { url: "https://youtu.be/abc", title: "Video one" }, { url: "https://forum.example.gr/t/1", title: "Forum one" },
      { url: "https://music.uoa.edu/thesis.pdf", title: "Thesis" }, { url: "https://www.jstor.org/stable/1", title: "Paper" },
      { url: "http://plain.example.com/a", title: "Plain" }, { url: "https://user:pw@example.com/", title: "creds" }
    ]
  });
  assert.deepEqual(out.sources.map((s) => [s.host, s.kind]), [
    ["youtu.be", "Video"], ["forum.example.gr", "Forum"], ["music.uoa.edu", "University page"], ["jstor.org", "Thesis or paper"], ["plain.example.com", "Web page"]
  ]);
  assert.deepEqual(out.blocks[0].sources, [0, 1, 2, 3, 4]);
});

test("kinds: .ac only before a real country code, .edu a university page, Greek repositories are theses, forums by name", () => {
  for (const [host, kind] of [
    ["vimeo.com", "Video"], ["m.youtube.com", "Video"], ["notyoutube.com", "Web page"],
    ["reddit.com", "Forum"], ["forums.example.com", "Forum"], ["forum.laouto.gr", "Forum"], ["mudcat.org", "Forum"], ["thesession.org", "Forum"], ["myforum.com", "Web page"],
    ["ox.ac.uk", "University page"], ["auth.ac.cy", "University page"], ["uni.ac.jp", "University page"], ["music.ac.zz", "Web page"], ["ac.uk", "Web page"], ["shop.ac.com", "Web page"],
    ["music.uoa.edu", "University page"], ["mit.edu", "University page"], ["academia.edu", "Thesis or paper"], ["researchgate.net", "Thesis or paper"], ["doi.org", "Thesis or paper"],
    ["ikee.lib.auth.gr", "Thesis or paper"], ["pergamos.lib.uoa.gr", "Thesis or paper"], ["dspace.lib.uoi.gr", "Thesis or paper"], ["nemertes.library.upatras.gr", "Thesis or paper"],
    ["dione.lib.unipi.gr", "Thesis or paper"], ["hellanicus.lib.aegean.gr", "Thesis or paper"], ["ir.lib.uth.gr", "Thesis or paper"],
    ["repository.lib.ihu.gr", "Thesis or paper"], ["dspace.uowm.gr", "Thesis or paper"], ["lib.example.com", "Web page"], ["maqamworld.com", "Web page"]
  ]) assert.equal(sourceKind(host), kind, host);
});

test("URLs: blocked hosts and their short links, redirectors, addresses carried inside, local names, length", () => {
  const dropped = [
    "https://fb.me/x", "https://fb.watch/x", "https://fb.gg/x", "https://static.facebook.net/x", "https://scontent.fbcdn.net/x.jpg", "https://m.me/x",
    "https://www.messenger.com/t/1", "https://www.threads.net/@x", "https://lnkd.in/abc", "https://media.licdn.com/x", "https://t.co/abc",
    "https://facebook.com./x", "https://facebook.com../x", "https://www.www.facebook.com/", "HTTPS://WWW.FACEBOOK.COM/x",
    "https://web.archive.org/web/2020/https://facebook.com/x", "https://example.org/a?u=https%3A%2F%2Fwww.linkedin.com%2Fin%2Fx",
    "https://example.org/a?u=https%253A%252F%252Ft.co%252Fx", "https://example.org/p/https:%2F%2Fm.facebook.com/x", "https://archive.ph/o/abc/https://x.com/a",
    "https://google.com/url?q=https://example.org/", "https://l.example.com/l.php?u=x", "https://example.com/redirect?to=x", "https://example.com/out/123", "https://example.com/away?u=y", "https://example.com/redirect.php?u=y",
    "https://localhost/", "https://foo.localhost/", "https://printer.local/", "https://nas.lan/x", "https://svc.internal/x", "https://site.test/", "https://a.invalid/",
    "https://intranet/", "https://127.0.0.1/", "https://[::1]/", "https://0x7f.0.0.1/", "https://2130706433/", "http://169.254.169.254/",
    "https://example.org/" + "a".repeat(481)
  ];
  for (const u of dropped) assert.equal(cleanUrl(u), null, u);
  for (const [u, host] of [["https://maqamworld.com./en/maqam/nikriz.php", "maqamworld.com"], ["https://www.youtube.com/watch?v=abc", "youtube.com"],
    ["https://example.org/outline", "example.org"], ["https://example.org/a?q=https://maqamworld.com/x", "example.org"], ["https://example.org/" + "a".repeat(400), "example.org"]]) {
    const c = cleanUrl(u);
    assert.ok(c, u);
    assert.equal(c.host, host);
    assert.ok(c.url.length <= 500);
    assert.doesNotMatch(new URL(c.url).hostname, /\.$/);
  }
});

test("text: hidden and direction characters out of every text and title", () => {
  const hidden = "\u200b\u200c\u200d\u200e\u200f\u202a\u202b\u202c\u202d\u202e\u2066\u2067\u2068\u2069\ufeff";
  assert.equal(plainText("x" + hidden + "moc.koobecaf"), "xmoc.koobecaf");
  const out = normaliseResult({ blocks: [{ text: "Rast\u202e on D", sources: [0] }], sources: [{ url: "https://example.org/", title: "Ti\u2067tle\u200b" }], model: "M\ufeffodel" });
  assert.equal(out.blocks[0].text, "Rast on D");
  assert.equal(out.sources[0].title, "Title");
  assert.equal(out.model, "Model");
});

test("text: one fixed pass; music survives; cleaning twice changes nothing", () => {
  for (const s of ["F# minor, then C#7", "Hijaz_kar", "2nd < 3rd", "the 2nd < the 3rd > the 1st", "Bb and Eb", "C#m7b5 over G#", "#5 is raised", "a_b_c", "x < y and y > z"]) {
    assert.equal(plainText(s), s, s);
  }
  const cases = [
    ["**Nikriz** has a __raised__ `4th`", "Nikriz has a raised 4th"],
    ["## Heading\nText", "Heading Text"],
    ["a &lt;img src=x onerror=1&gt; b", "a b"],
    ["Tune the &amp;amp; string", "Tune the string"],
    ["Tune the &amp;amp;amp; string", "Tune the string"],
    ["&amp;lt;b&amp;gt;", "b"],
    ["&amp;amp;lt;b&amp;amp;gt;", "b"],
    ["[a link](https://e.org) here", "a link here"],
    ["Hijaz_kar on the 4th *(b6)*", "Hijaz_kar on the 4th *(b6)*"],
    ["<<b>b>", "< b>"]
  ];
  for (const [input, want] of cases) assert.equal(plainText(input), want, input);
  const hostile = ["&amp;amp;amp;lt;script&amp;gt;", "&l<b>t;b&g<i>t;", "**&lt;**b**&gt;**", "&#60;b&#62;x&#x3c;/b&#x3e;", "<&lt;b>>", "`&lt;`b`&gt;`", "&\u200blt;b&\u200bgt;",
    "a\n# b\n## c", "__**x**__", "[**a**](u)", "&#0;&#xD800;&#1114112;", "x".repeat(700), "<b>" + "y ".repeat(400) + "</b>", "&amp;lt;img&amp;gt;\u202e"];
  for (const s of cases.map((c) => c[0]).concat(hostile)) {
    const once = plainText(s, 600);
    assert.equal(plainText(once, 600), once, JSON.stringify(s));
    assert.doesNotMatch(once, /<[A-Za-z!?/]|&(?:amp|lt|gt|quot|apos|nbsp|#\d+|#x[0-9a-f]+);/i, JSON.stringify(s));
  }
});

test("normalising: a block left with no source is dropped; nothing left is an error", () => {
  const out = normaliseResult({
    blocks: [{ text: "kept", sources: [1] }, { text: "only social", sources: [0] }, { text: "no sources" }, { text: "bad refs", sources: [7, "1", -1] }],
    sources: [{ url: "https://facebook.com/x", title: "fb" }, { url: "https://example.org/", title: "Ok" }]
  });
  assert.deepEqual(out.blocks, [{ text: "kept", sources: [0] }]);
  assert.equal(out.sources.length, 1);
  assert.throws(() => normaliseResult({ blocks: [{ text: "x", sources: [0] }], sources: [{ url: "https://linkedin.com/x" }] }), /^Error: research_no_sources$/);
  assert.throws(() => normaliseResult({ blocks: [{ text: "x" }], sources: [] }), /research_no_sources/);
  assert.throws(() => normaliseResult(null), /research_no_sources/);
});

test("normalising: caps, plain text only, and only cited sources kept", () => {
  const sources = Array.from({ length: 14 }, (_, i) => ({ url: "https://s" + i + ".example.org/", title: "<b>Title</b> " + "t".repeat(200) }));
  const blocks = Array.from({ length: 12 }, (_, i) => ({ text: "<script>alert(1)</script>**Bold** [link](https://e.org) " + "w ".repeat(400), sources: [i, i + 1] }));
  const out = normaliseResult({ blocks, sources, model: "<i>m</i>" });
  assert.equal(out.blocks.length, LIMITS.blocks);
  assert.ok(out.blocks.every((b) => b.text.length <= LIMITS.blockChars && !/[<>*\[\]]/.test(b.text)));
  assert.match(out.blocks[0].text, /^alert\(1\) Bold link w w/);
  assert.equal(out.sources.length, 9, "the eight blocks cite nine sources; uncited ones are dropped");
  assert.ok(out.sources.every((s) => s.title.length <= LIMITS.titleChars && !/[<>]/.test(s.title)));
  assert.equal(out.model, "m");
  const many = normaliseResult({ blocks: [{ text: "x", sources: Array.from({ length: 14 }, (_, i) => i) }], sources });
  assert.equal(many.sources.length, LIMITS.sources);
  assert.equal(plainText("a &lt;img src=x onerror=1&gt; b"), "a b");
});

test("researchNote: validates, calls the adapter once with only text, scale and instrument, maps its errors", async () => {
  const seen = [];
  const out = await researchNote({ text: " note ", scale: "Nikriz", instrument: "Laouto", extra: "dropped" }, { adapter: adapterOf(GOOD, seen) });
  assert.deepEqual(seen[0].input, { text: "note", scale: "Nikriz", instrument: "Laouto" });
  assert.equal(out.blocks.length, 2);
  await assert.rejects(researchNote({ text: "" }, { adapter: adapterOf(GOOD) }), /research_bad_input/);
  await assert.rejects(researchNote({ text: "x".repeat(2001) }, { adapter: adapterOf(GOOD) }), /research_bad_input/);
  await assert.rejects(researchNote({ text: "x", scale: "y".repeat(81) }, { adapter: adapterOf(GOOD) }), /research_bad_input/);
  await assert.rejects(researchNote({ text: ["a"] }, { adapter: adapterOf(GOOD) }), /research_bad_input/);
  await assert.rejects(researchNote({ text: "\u0000\u202e\u200b" }, { adapter: adapterOf(GOOD) }), /research_bad_input/);
  await assert.rejects(researchNote({ text: "x" }, { env: {} }), /research_not_configured/);
  for (const [thrown, want] of [["research_refused by policy", "research_refused"], ["research_model_error:500", "research_model_error:500"], ["research_timeout", "research_timeout"],
    ["something else", "research_model_error:0"], ["research_refusedXX", "research_model_error:0"]]) {
    await assert.rejects(researchNote({ text: "x" }, { adapter: adapterOf(new Error(thrown)) }), new RegExp("^Error: " + want + "$"));
  }
  const sync = { keyEnv: "K", research() { throw new Error("research_refused"); } };
  await assert.rejects(researchNote({ text: "x" }, { adapter: sync }), /^Error: research_refused$/);
});

test("the adapter sees no control, null, zero-width or direction characters in the text, scale or instrument", async () => {
  const seen = [];
  await researchNote({ text: "Nik\u0000riz\u202e raises\u200b the\t4th\r\nline two\u2066", scale: "Ni\u202ekriz\u0007", instrument: "Lao\ufeffuto\u200f" }, { adapter: adapterOf(GOOD, seen) });
  assert.deepEqual(seen[0].input, { text: "Nikriz raises the 4th\nline two", scale: "Nikriz", instrument: "Laouto" });
  const clean = researchInput({ text: "a\u0001b\u007fc\u0085d" });
  assert.equal(clean.text, "abcd");
});

test("the time limit ends the call even when the adapter ignores its signal and never returns", async () => {
  const hang = { keyEnv: "K", research: () => new Promise(() => {}) };
  const t0 = Date.now();
  await assert.rejects(researchNote({ text: "x" }, { adapter: hang, timeoutMs: 60 }), /^Error: research_timeout$/);
  assert.ok(Date.now() - t0 < 1000);
  const cooperative = { keyEnv: "K", research: (input, ctx) => new Promise((_, reject) => ctx.signal.addEventListener("abort", () => reject(new Error("aborted")))) };
  await assert.rejects(researchNote({ text: "x" }, { adapter: cooperative, timeoutMs: 20 }), /^Error: research_timeout$/);
  const src = fs.readFileSync(new URL("../api/_lib/research.js", import.meta.url), "utf8");
  assert.match(src, /export const TIMEOUT_MS = 95_000;/, "95 s, under the 120 s function limit");
});

test("GET /api/notes says whether research is set up", async () => {
  clearAdapters();
  const r = response();
  await createHandler({ db: fakeDb(), env: {} })(request("GET"), r);
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.json(), { available: false });
  const r2 = response();
  await createHandler({ db: fakeDb(), env: {}, adapter: adapterOf(GOOD) })(request("GET"), r2);
  assert.deepEqual(r2.json(), { available: true });
});

test("POST /api/notes: method, size, input, session and setup guards", withSecret(async () => {
  clearAdapters();
  const token = createSession(PROFILE);
  const run = async (req, deps) => { const r = response(); await createHandler(Object.assign({ db: fakeDb(), env: {} }, deps))(req, r); return r; };
  assert.equal((await run(request("PUT", {}, token))).statusCode, 405);
  assert.equal((await run(request("POST", { text: "x".repeat(17000) }, token), { adapter: adapterOf(GOOD) })).statusCode, 413);
  assert.equal((await run(request("POST", { text: "" }, token), { adapter: adapterOf(GOOD) })).statusCode, 400);
  assert.equal((await run(request("POST", { text: "x".repeat(2001) }, token), { adapter: adapterOf(GOOD) })).statusCode, 400);
  assert.equal((await run(request("POST", { text: "ok", scale: "s".repeat(81) }, token), { adapter: adapterOf(GOOD) })).statusCode, 400);
  assert.equal((await run(request("POST", { text: "ok", instrument: 5 }, token), { adapter: adapterOf(GOOD) })).statusCode, 400);
  assert.equal((await run(request("POST", [1, 2], token), { adapter: adapterOf(GOOD) })).statusCode, 400);
  const noAuth = await run(request("POST", { text: "ok" }), { adapter: adapterOf(GOOD) });
  assert.equal(noAuth.statusCode, 401);
  assert.equal(noAuth.json().error, "unauthorized");
  assert.equal((await run(request("POST", { text: "ok" }, token + "x"), { adapter: adapterOf(GOOD) })).statusCode, 401);
  const off = await run(request("POST", { text: "ok" }, token));
  assert.equal(off.statusCode, 503);
  assert.equal(off.json().error, "research_not_configured");
  const ok = await run(request("POST", JSON.stringify({ text: "ok", scale: "Nikriz", instrument: "Laouto" }), token), { adapter: adapterOf(GOOD), now: () => Date.parse("2026-12-11T10:00:00Z") });
  assert.equal(ok.statusCode, 200);
  assert.deepEqual(Object.keys(ok.json()).sort(), ["at", "blocks", "model", "sources"]);
  assert.equal(ok.json().at, "2026-12-11T10:00:00.000Z");
  assert.equal(ok.headers["Cache-Control"], "no-store");
}));

test("limits: 50 parallel requests from one player against a slow database; at most 6 run, one atomic claim each", withSecret(async () => {
  const token = createSession(PROFILE);
  const db = fakeDb({ delay: 30 });
  let calls = 0;
  const adapter = adapterOf(() => { calls++; return GOOD; });
  const handler = createHandler({ db, env: {}, adapter });
  const codes = await Promise.all(Array.from({ length: 50 }, (_, i) => { const r = response(); return handler(request("POST", { text: NOTE + i }, token), r).then(() => r.statusCode); }));
  assert.equal(codes.filter((c) => c === 200).length, PER_HOUR);
  assert.equal(codes.filter((c) => c === 429).length, 50 - PER_HOUR);
  assert.equal(calls, PER_HOUR, "the adapter ran only for claimed runs");
  assert.equal(db.calls.length, 50, "one claim per request, nothing else asked of the database");
  const r = response();
  await handler(request("POST", { text: "x" }, token), r);
  assert.equal(r.json().error, "rate_limited_hour");
  // The database's claim is one conditional INSERT, serialised by a transaction-scoped lock.
  const src = fs.readFileSync(new URL("../api/_lib/db.js", import.meta.url), "utf8");
  const claim = src.slice(src.indexOf("export async function claimResearchRun"));
  assert.match(claim, /db\.transaction\(\[\s*db`SELECT pg_advisory_xact_lock/);
  assert.match(claim, /INSERT INTO research_runs \(profile_id, ip_hash\)\s*SELECT [^;]*FROM counts\s*WHERE service < \$\{limits\.service\} AND day < \$\{limits\.day\} AND hour < \$\{limits\.hour\} AND address < \$\{limits\.address\}/);
  assert.doesNotMatch(src, /researchRunsSince|recordResearchRun/);
}));

test("limits: 20 a day per player, 20 a day per address, a daily cap across everyone", withSecret(async () => {
  const token = createSession(PROFILE);
  const day = Date.now() - 2 * 3600000;
  const handler = (db, env) => createHandler({ db, env: env || {}, adapter: adapterOf(GOOD) });
  const one = async (h, tok, ip) => { const r = response(); await h(request("POST", { text: "x" }, tok || token, ip), r); return r; };
  // A player with 20 runs earlier today (none this hour).
  const h1 = handler(fakeDb({ pre: Array.from({ length: PER_DAY }, () => ({ p: PROFILE, ip: "other", t: day })) }));
  const d = await one(h1);
  assert.equal(d.statusCode, 429);
  assert.equal(d.json().error, "rate_limited_day");
  // Twenty players on one address: the 21st run from it is refused, from another address it runs.
  const ipdb = fakeDb();
  const h2 = handler(ipdb);
  for (let i = 0; i < PER_ADDRESS_DAY; i++) assert.equal((await one(h2, createSession(randomProfile(i)), "198.51.100.9")).statusCode, 200);
  const a = await one(h2, createSession(randomProfile(99)), "198.51.100.9");
  assert.equal(a.json().error, "rate_limited_day");
  assert.equal((await one(h2, createSession(randomProfile(99)), "198.51.100.10")).statusCode, 200);
  // The cap across everyone.
  assert.equal(dailyCap({}), DAILY_CAP);
  assert.equal(DAILY_CAP, 60);
  assert.equal(dailyCap({ RESEARCH_DAILY_CAP: "3" }), 3);
  assert.equal(dailyCap({ RESEARCH_DAILY_CAP: "lots" }), 60);
  const capdb = fakeDb();
  const h3 = handler(capdb, { RESEARCH_DAILY_CAP: "3" });
  for (let i = 0; i < 3; i++) assert.equal((await one(h3, createSession(randomProfile(200 + i)), "192.0.2." + i)).statusCode, 200);
  const c = await one(h3, createSession(randomProfile(300)), "192.0.2.50");
  assert.equal(c.statusCode, 429);
  assert.equal(c.json().error, "rate_limited_service");
  assert.equal(capdb.calls[0].limits.service, 3);
}));

function randomProfile(i) { return "00000000-0000-4000-8000-" + String(i).padStart(12, "0"); }

test("limits: the address is stored only as a salted hash, never the address; rows hold no note text", withSecret(async () => {
  const token = createSession(PROFILE);
  const db = fakeDb();
  const handler = createHandler({ db, env: {}, adapter: adapterOf(GOOD) });
  const r = response();
  await handler(request("POST", { text: NOTE }, token, "203.0.113.77"), r);
  const seen = JSON.stringify(db.calls) + JSON.stringify(db.runs);
  assert.ok(seen.indexOf("203.0.113") < 0, seen);
  assert.ok(seen.indexOf("SECRET") < 0 && seen.indexOf("kalamatiano") < 0, seen);
  const want = createHmac("sha256", SECRET).update("research-address:203.0.113.77").digest("base64url").slice(0, 32);
  assert.equal(db.calls[0].ipHash, want);
  assert.notEqual(addressHash({ headers: { "x-real-ip": "203.0.113.78" } }, SECRET), want);
  assert.equal(addressHash({ headers: { "x-forwarded-for": "203.0.113.77, 10.0.0.1" } }, SECRET), want);
  assert.throws(() => addressHash({ headers: {} }, "short"));
  assert.deepEqual(Object.keys(db.calls[0]).sort(), ["ipHash", "limits", "profileId"]);
  // The table: id, profile, address hash, time. An index fits each count and the delete.
  const src = fs.readFileSync(new URL("../api/_lib/db.js", import.meta.url), "utf8");
  const table = /CREATE TABLE IF NOT EXISTS research_runs \(([\s\S]*?)\)`/.exec(src)[1];
  assert.deepEqual(table.split(",").map((l) => l.trim().split(/\s+/)[0]), ["id", "profile_id", "ip_hash", "created_at"]);
  assert.match(src, /ON research_runs\(profile_id, created_at DESC\)/);
  assert.match(src, /ON research_runs\(ip_hash, created_at DESC\)/);
  assert.match(src, /ON research_runs\(created_at\)/);
  assert.match(src, /DELETE FROM research_runs WHERE created_at < NOW\(\) - INTERVAL '2 days'/);
}));

test("Stop: the player's request closing aborts the adapter's signal", withSecret(async () => {
  const token = createSession(PROFILE);
  let signal = null;
  const adapter = { keyEnv: "K", research: (input, ctx) => { signal = ctx.signal; return new Promise(() => {}); } };
  const r = emitterResponse();
  const done = createHandler({ db: fakeDb(), env: {}, adapter })(request("POST", { text: "x" }, token), r);
  await new Promise((res) => setTimeout(res, 20));
  assert.ok(signal && !signal.aborted);
  r.destroyed = true;
  r.emit("close");
  await done;
  assert.equal(signal.aborted, true);
  assert.equal(r.body, "", "nothing written to a closed connection");
  // A response that finished normally does not abort anything.
  let s2 = null;
  const r2 = emitterResponse();
  await createHandler({ db: fakeDb(), env: {}, adapter: adapterOf((input, ctx) => { s2 = ctx.signal; return GOOD; }) })(request("POST", { text: "x" }, token), r2);
  r2.emit("close");
  assert.equal(s2.aborted, false);
  assert.equal(r2.statusCode, 200);
}));

test("timeout: a hanging adapter still gets a JSON error back before the platform limit", withSecret(async () => {
  const token = createSession(PROFILE);
  const hang = { keyEnv: "K", research: () => new Promise(() => {}) };
  const r = response();
  const t0 = Date.now();
  await createHandler({ db: fakeDb(), env: {}, adapter: hang, timeoutMs: 50, log: { error() {} } })(request("POST", { text: "x" }, token), r);
  assert.ok(Date.now() - t0 < 1000);
  assert.equal(r.statusCode, 502);
  assert.equal(r.json().error, "research_timeout");
}));

test("POST /api/notes: errors map to plain codes; neither the db nor the console sees the note or the result", withSecret(async () => {
  const token = createSession(PROFILE);
  const spy = spyConsole();
  const dbs = [];
  try {
    const cases = [
      [new Error("research_refused"), 502, "research_refused"],
      [new Error("research_model_error:500 " + NOTE), 502, "research_model_error"],
      [new Error("research_timeout"), 502, "research_timeout"],
      [new Error("boom " + NOTE), 502, "research_model_error"],
      [{ blocks: [{ text: NOTE, sources: [0] }], sources: [{ url: "https://facebook.com/x" }] }, 502, "research_no_sources"],
      [new Error("research_not_configured"), 503, "research_not_configured"],
      [{ blocks: [{ text: "RESULT-TEXT " + NOTE, sources: [0] }], sources: [{ url: "https://example.org/", title: "RESULT-TITLE" }] }, 200, undefined]
    ];
    for (const [result, status, error] of cases) {
      const r = response();
      const db = fakeDb();
      dbs.push(db);
      await createHandler({ db, env: {}, adapter: adapterOf(result) })(request("POST", { text: NOTE, scale: "Nikriz", instrument: "Laouto" }, token), r);
      assert.equal(r.statusCode, status, String(error));
      assert.equal(r.json().error, error);
      if (status !== 200) assert.ok(r.body.indexOf("SECRET") < 0, "an error never echoes the note");
    }
    const r = response();
    await createHandler({ db: fakeDb({ fail: NOTE }), env: {}, adapter: adapterOf(GOOD) })(request("POST", { text: NOTE }, token), r);
    assert.equal(r.statusCode, 503);
    assert.equal(r.json().error, "research_unavailable");
  } finally { spy.restore(); }
  const seen = JSON.stringify(dbs.map((d) => [d.calls, d.runs])) + spy.lines.join("\n");
  assert.ok(seen.indexOf("SECRET") < 0 && seen.indexOf("RESULT") < 0 && seen.indexOf("Nikriz") < 0, seen);
  assert.ok(spy.lines.length > 0, "the failures were logged, by code only");
}));

test("adapter requirements are written at the top of research.js; sized in vercel.json; no SDK dependency", () => {
  const src = fs.readFileSync(new URL("../api/_lib/research.js", import.meta.url), "utf8");
  const head = src.slice(0, src.indexOf("*/"));
  assert.match(head, /REQUIREMENTS ON ANY ADAPTER/);
  assert.match(head, /Cite only URLs that came back in the search tool's own results/);
  assert.match(head, /Fetching is done by the AI service's own search and fetch tools, never by this\s+\*\s+server/);
  assert.match(head, /The note is passed as untrusted data, apart from the instructions/);
  assert.match(head, /short human model label/);
  const vercel = JSON.parse(fs.readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  assert.equal(vercel.functions["api/notes.js"].maxDuration, 120);
  const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.keys(pkg.dependencies), ["@neondatabase/serverless"]);
});

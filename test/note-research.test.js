import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { normaliseResult } from "../api/_lib/research.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
const FILES = ["js/tuning.js", "js/scale-library.js", "js/neck-explorer.js", "js/explorer.js", "js/chord-shapes.js", "js/chord-practice.js",
  "js/scale-chords.js", "js/chords-page.js", "js/scale-families.js", "js/scale-progressions.js", "js/progressions-view.js", "js/scale-picker.js",
  "js/teaching-notes.js", "js/my-notes.js", "js/note-research.js", "js/scale-sheet.js"];
// One page's worth of modules, with events so the runs can be watched.
function load() {
  const events = [];
  const win = {};
  const context = vm.createContext({ console, window: win, URL, AbortController, setTimeout, clearTimeout });
  win.CustomEvent = class { constructor(type, init) { this.type = type; this.detail = init && init.detail; } };
  win.dispatchEvent = (e) => { events.push(e.detail ? Object.assign({ type: e.type }, e.detail) : { type: e.type }); return true; };
  FILES.forEach((file) => vm.runInContext(read(file), context, { filename: file }));
  return { w: win, events };
}
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const deq = (a, b, m) => assert.deepEqual(clone(a), clone(b), m);
function memory() {
  const map = new Map();
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k), map };
}
function clock() {
  let t = Date.parse("2026-12-11T10:00:00.000Z");
  return () => { t += 60000; return new Date(t).toISOString(); };
}
const flush = () => new Promise((r) => setTimeout(r, 0));
const RESULT = {
  at: "2026-12-11T12:00:00.000Z", model: "stand-in-1",
  blocks: [{ text: "Nikriz leans on its raised 4th.", sources: [0] }, { text: "Players often slide into the 3rd.", sources: [1, 0] }],
  sources: [{ url: "https://example.org/nikriz", title: "Nikriz notes", host: "example.org", kind: "Web page" }, { url: "https://youtu.be/abc", title: "A taximi", host: "youtu.be", kind: "Video" }]
};
// A fetch stand-in: records every call; answers from a table of path+method.
function fakeFetch(answers) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, method: (init && init.method) || "GET", headers: (init && init.headers) || {}, body: init && init.body });
    const a = answers[((init && init.method) || "GET") + " " + url];
    if (typeof a === "function") return a(init);
    if (!a) throw new TypeError("Failed to fetch");
    return { ok: a.status < 400, status: a.status, json: async () => a.body };
  };
  fn.calls = calls;
  return fn;
}
function setup(answers, token) {
  const { w, events } = load();
  const fetch = fakeFetch(answers);
  w.NoteResearch.configure({ fetch, token: () => (token == null ? "TOKEN" : token), instrument: () => "Laouto", nameOf: (id) => (id === "nikriz" ? "Nikriz" : ""), online: () => true });
  const store = w.MyNotes.create({ storage: memory(), profile: "p1", now: clock() });
  return { w, events, fetch, store, NR: w.NoteResearch, MN: w.MyNotes, SS: w.ScaleSheet };
}
const ON = { "GET /api/notes": { status: 200, body: { available: true } } };

test("available: false with no Coach token (and nothing asked), false on any failure, asked once a visit", async () => {
  const none = setup(ON, "");
  assert.equal(await none.NR.available(), false);
  assert.equal(none.fetch.calls.length, 0, "no token: the server is not asked");
  const down = setup({});
  assert.equal(await down.NR.available(), false);
  const off = setup({ "GET /api/notes": { status: 200, body: { available: false } } });
  assert.equal(await off.NR.available(), false);
  const bad = setup({ "GET /api/notes": { status: 503, body: {} } });
  assert.equal(await bad.NR.available(), false);
  const { w } = load();
  w.NoteResearch.configure({ fetch: fakeFetch(ON), token: () => "T", online: () => false });
  assert.equal(await w.NoteResearch.available(), false, "offline");
  const on = setup(ON);
  assert.equal(on.NR.ready(), false, "not known until asked");
  assert.equal(await on.NR.available(), true);
  assert.equal(await on.NR.available(), true);
  assert.equal(on.NR.ready(), true);
  assert.equal(on.fetch.calls.length, 1, "once a visit");
  assert.equal(on.fetch.calls[0].method, "GET");
  assert.ok(on.events.some((e) => e.outcome === "available"));
});

test("run: one POST with the bearer token and exactly text, scale and instrument", async () => {
  const s = setup(Object.assign({ "POST /api/notes": { status: 200, body: RESULT } }, ON));
  const note = s.store.add({ text: "Slide into the 3rd", scale: "nikriz" }).note;
  s.store.add({ text: "ANOTHER NOTE never sent", scale: "nikriz" });
  const r = await s.NR.run(note);
  assert.equal(r.ok, true);
  const post = s.fetch.calls.find((c) => c.method === "POST");
  assert.equal(post.url, "/api/notes");
  assert.equal(post.headers.Authorization, "Bearer TOKEN");
  deq(Object.keys(post.headers).sort(), ["Authorization", "Content-Type"]);
  deq(JSON.parse(post.body), { text: "Slide into the 3rd", scale: "Nikriz", instrument: "Laouto" });
  assert.ok(post.body.indexOf("ANOTHER") < 0 && post.body.indexOf("p1") < 0 && post.body.indexOf(note.id) < 0);
  deq(r.research.blocks, RESULT.blocks);
  // A general note sends no scale.
  const g = s.store.add({ text: "general" }).note;
  await s.NR.run(g);
  deq(JSON.parse(s.fetch.calls.filter((c) => c.method === "POST")[1].body), { text: "general", scale: "", instrument: "Laouto" });
});

test("run: every failure maps to one plain message, and nothing comes back to save", async () => {
  const cases = [
    [{ status: 401, body: { error: "unauthorized" } }, "Not signed in to the Coach service on this device. Open the Coach page once, then try again."],
    [{ status: 429, body: { error: "rate_limited_day" } }, "You have used today's research runs. Try again tomorrow."],
    [{ status: 429, body: { error: "rate_limited_hour" } }, "You have used this hour's research runs. Try again in an hour."],
    [{ status: 429, body: { error: "rate_limited_service" } }, "Research has reached today's limit for everyone. Try again tomorrow."],
    [{ status: 502, body: { error: "research_no_sources" } }, "No sources found for this note. Nothing was saved. Try adding a name, a tune or a place to the note."],
    [{ status: 502, body: { error: "research_refused" } }, "The AI service would not research this note. Nothing was saved."],
    [{ status: 502, body: { error: "research_model_error" } }, "The AI service had a problem. Nothing was saved. Try again later."],
    [{ status: 502, body: { error: "research_timeout" } }, "The AI service took too long. Nothing was saved. Try again."],
    [{ status: 503, body: { error: "research_not_configured" } }, "Research is not available right now. Nothing was saved."],
    [{ status: 503, body: { error: "research_unavailable" } }, "Research is not available right now. Nothing was saved."],
    [{ status: 500, body: "not json" }, "The AI service had a problem. Nothing was saved. Try again later."],
    [{ status: 400, body: { error: "bad_request" } }, "This note could not be sent. Nothing was saved. Try shortening the note."],
    [{ status: 413, body: { error: "request_too_large" } }, "This note could not be sent. Nothing was saved. Try shortening the note."],
    [{ status: 200, body: { at: RESULT.at, blocks: [{ text: "no source", sources: [] }], sources: [] } }, "No sources found for this note. Nothing was saved. Try adding a name, a tune or a place to the note."],
    [{ status: 200, body: { at: RESULT.at, blocks: [{ text: "x", sources: [0] }], sources: [{ url: "https://linkedin.com/in/x", title: "x" }] } }, "No sources found for this note. Nothing was saved. Try adding a name, a tune or a place to the note."],
    [null, "Could not reach the research service. Check your connection and try again. Nothing was saved."],
    [() => ({ ok: true, status: 200, json: async () => { throw new TypeError("network error"); } }), "Could not reach the research service. Check your connection and try again. Nothing was saved."]
  ];
  for (const [answer, message] of cases) {
    const s = setup(Object.assign({}, ON, answer ? { "POST /api/notes": answer } : {}));
    const note = s.store.add({ text: "a note", scale: "nikriz" }).note;
    const r = await s.NR.run(note);
    assert.equal(r.ok, false);
    assert.equal(r.message, message);
    assert.equal(s.store.get(note.id).research, undefined);
  }
  // Offline: said only when the device says so.
  const off = setup(ON);
  off.NR.configure({ online: () => false });
  assert.equal((await off.NR.run({ text: "x" })).message, "You are offline. Research needs a connection.");
  assert.equal(off.fetch.calls.length, 0);
  const s = setup(ON, "");
  assert.equal((await s.NR.run({ text: "x" })).code, "not_signed_in");
  assert.equal(s.fetch.calls.length, 0);
});

// A POST that waits for the test: release(body) or fail(status, body); Stop rejects it.
function held() {
  const h = { posts: [] };
  h.answer = (init) => new Promise((resolve, reject) => {
    h.posts.push(JSON.parse(init.body));
    h.release = (body) => resolve({ ok: true, status: 200, json: async () => body || RESULT });
    h.fail = (status, body) => resolve({ ok: false, status, json: async () => body });
    const abort = () => { const e = new Error("aborted"); e.name = "AbortError"; reject(e); };
    if (init.signal) { if (init.signal.aborted) abort(); else init.signal.addEventListener("abort", abort); }
  });
  return h;
}
const settle = async () => { for (let i = 0; i < 6; i++) await flush(); };

test("start, then Stop, then a run that lands after the player left: kept by note id, no half-written block", async () => {
  const h = held();
  const s = setup(Object.assign({}, ON, { "POST /api/notes": h.answer }));
  await s.NR.available();
  const note = s.store.add({ text: "slide", scale: "nikriz" }).note;
  assert.ok(s.NR.start(s.store, note));
  assert.equal(s.NR.start(s.store, note), false, "one run a note at a time");
  deq(s.NR.state(note.id), { running: true, sent: "slide" });
  deq(s.NR.status(), { kind: "running", id: note.id });
  s.NR.stop(note.id);
  await settle();
  assert.equal(s.NR.state(note.id), null);
  assert.equal(s.NR.status(), null);
  assert.equal(s.store.get(note.id).research, undefined);
  assert.ok(s.events.some((e) => e.outcome === "stopped" && e.message === "Research stopped"));
  s.NR.start(s.store, note);
  await settle();
  h.release();
  await settle();
  deq(s.store.get(note.id).research.blocks, RESULT.blocks);
  assert.equal(s.store.get(note.id).research.stale, false);
  assert.ok(s.events.some((e) => e.outcome === "saved" && e.message === "Research ready" && e.id === note.id));
  deq(s.NR.status(), { kind: "ready", id: note.id });
  assert.equal(s.NR.clearStatus(note.id), true);
  assert.equal(s.NR.status(), null);
  // A failure leaves the old result as it was, and says whether Try again can work.
  const f = setup(Object.assign({}, ON, { "POST /api/notes": { status: 502, body: { error: "research_timeout" } } }));
  await f.NR.available();
  const n2 = f.store.add({ text: "x", scale: "nikriz" }).note;
  f.store.setResearch(n2.id, RESULT);
  const before = clone(f.store.get(n2.id).research);
  f.NR.start(f.store, n2);
  await settle();
  deq(f.store.get(n2.id).research, before);
  deq(f.NR.state(n2.id), { error: { code: "research_timeout", message: "The AI service took too long. Nothing was saved. Try again.", retry: true, sent: "x" } });
  deq(f.NR.status(), { kind: "failed", id: n2.id });
});

test("the result belongs to the text it was made for: an edit here or in another tab during the run makes it an earlier version's", async () => {
  const h = held();
  const s = setup(Object.assign({}, ON, { "POST /api/notes": h.answer }));
  await s.NR.available();
  const note = s.store.add({ text: "Nikriz raises the 4th.", scale: "nikriz" }).note;
  s.NR.start(s.store, note);
  await settle();
  s.store.update(note.id, "Hijaz is my favourite, nothing to do with Nikriz.");
  h.release();
  await settle();
  assert.equal(h.posts[0].text, "Nikriz raises the 4th.");
  const r = s.store.get(note.id).research;
  assert.equal(r.stale, true);
  assert.ok(s.events.some((e) => e.outcome === "saved" && /earlier version/.test(e.message)));
  // The draft says so first and stays collapsed.
  const html = s.SS.mineBodyHtml(s.store.list(), { open: new Set(), ropen: new Set(), rall: new Set() }, { pre: "t", total: 1 });
  assert.match(html, /<p class="ss-rline">Made for an earlier version of your note\.<\/p>/);
  assert.doesNotMatch(html, /Nikriz leans on its raised 4th/);
  // Another tab: the edit arrives through storage while the run is out.
  const mem = memory();
  const now = clock();
  const h2 = held();
  const t = setup(Object.assign({}, ON, { "POST /api/notes": h2.answer }));
  await t.NR.available();
  const A = t.MN.create({ storage: mem, profile: "x", now }), B = t.MN.create({ storage: mem, profile: "x", now });
  const n = A.add({ text: "first text", scale: "nikriz" }).note;
  B.reload();
  t.NR.start(A, A.get(n.id));
  await settle();
  B.update(n.id, "changed in tab B");
  A.reload();
  h2.release();
  await settle();
  assert.equal(A.get(n.id).research.stale, true);
  assert.equal(A.get(n.id).text, "changed in tab B");
  // Unchanged text: not stale.
  const h3 = held();
  const u = setup(Object.assign({}, ON, { "POST /api/notes": h3.answer }));
  await u.NR.available();
  const n3 = u.store.add({ text: "same", scale: "nikriz" }).note;
  u.NR.start(u.store, n3);
  await settle();
  h3.release();
  await settle();
  assert.equal(u.store.get(n3.id).research.stale, false);
});

test("start() never leaves a note running: a stale cached file, a throwing store or fetch all end in a recorded failure", async () => {
  // my-notes.js from an older cache, without cleanResearch.
  const s = setup(Object.assign({}, ON, { "POST /api/notes": { status: 200, body: RESULT } }));
  await s.NR.available();
  const note = s.store.add({ text: "a", scale: "nikriz" }).note;
  s.w.MyNotes = Object.assign({}, s.w.MyNotes, { cleanResearch: undefined });
  s.NR.start(s.store, note);
  await settle();
  const st = s.NR.state(note.id);
  assert.ok(st && st.error, JSON.stringify(st));
  assert.equal(st.error.code, "client_error");
  assert.equal(st.error.message, "Research stopped on this device. Nothing was saved. Reload the app, then try again.");
  assert.ok(s.events.some((e) => e.outcome === "failed" && e.id === note.id));
  // A store whose setResearch throws.
  const t = setup(Object.assign({}, ON, { "POST /api/notes": { status: 200, body: RESULT } }));
  await t.NR.available();
  const n2 = t.store.add({ text: "b", scale: "nikriz" }).note;
  const broken = Object.assign({}, t.store, { setResearch() { throw new Error("quota"); }, get: t.store.get });
  t.NR.start(broken, n2);
  await settle();
  assert.equal(t.NR.state(n2.id).error.code, "client_error");
  // A fetch that throws synchronously.
  const u = setup(ON);
  await u.NR.available();
  u.NR.configure({ fetch: (url, init) => { if (init && init.method === "POST") throw new Error("sync"); return Promise.resolve({ ok: true, status: 200, json: async () => ({ available: true }) }); } });
  const n3 = u.store.add({ text: "c", scale: "nikriz" }).note;
  u.NR.start(u.store, n3);
  await settle();
  assert.equal(u.NR.state(n3.id).error.code, "unreachable");
  // Saving fails: the draft is kept for the visit, with the storage message.
  const v = setup(Object.assign({}, ON, { "POST /api/notes": { status: 200, body: RESULT } }));
  await v.NR.available();
  const n4 = v.store.add({ text: "d", scale: "nikriz" }).note;
  const full = Object.assign({}, v.store, { setResearch: (id, r) => Object.assign(v.store.setResearch(id, r), { saved: false }), get: v.store.get });
  v.NR.start(full, n4);
  await settle();
  const e4 = v.NR.state(n4.id).error;
  assert.equal(e4.kept, true);
  assert.equal(e4.message, "Could not save on this device. The research is kept only until you close or reload the app. Export your notes to keep it.");
});

test("storage: research on the note, checked on load like the server checks it; an edit marks it as for an earlier version", () => {
  const s = setup(ON);
  const note = s.store.add({ text: "slide", scale: "nikriz" }).note;
  assert.ok(s.store.setResearch(note.id, RESULT).ok);
  // Malformed research in storage is dropped, the note kept.
  const mem = memory();
  mem.setItem(s.MN.keyFor("m"), JSON.stringify({ version: 1, notes: [
    { id: "n1", text: "a", created: "2026-12-01T00:00:00.000Z", research: { at: "x", blocks: [], sources: [] } },
    { id: "n2", text: "b", created: "2026-12-01T00:00:00.000Z", research: { at: RESULT.at, blocks: [{ text: "<b>x</b>", sources: [0] }], sources: [{ url: "javascript:alert(1)", title: "j" }] } },
    { id: "n3", text: "c", created: "2026-12-01T00:00:00.000Z", research: { at: RESULT.at, blocks: [{ text: "<b>ok</b>", sources: [0] }], sources: [{ url: "https://e.org", title: "<i>T</i>", kind: "Video" }] } }
  ] }));
  const m = s.MN.create({ storage: mem, profile: "m" });
  assert.equal(m.get("n1").research, undefined);
  assert.equal(m.get("n2").research, undefined);
  deq(m.get("n3").research.blocks, [{ text: "ok", sources: [0] }]);
  assert.equal(m.get("n3").research.sources[0].kind, "Web page", "the kind comes from the host, never from storage");
  // Edit the text: kept, marked stale. A topic-only change does not.
  s.store.update(note.id, "slide, edited");
  assert.equal(s.store.get(note.id).research.stale, true);
  assert.ok(s.store.clearResearch(note.id).ok);
  assert.equal(s.store.get(note.id).research, undefined);
});

test("the client and the server check research the same way", () => {
  const { w } = load();
  const fixtures = [
    RESULT,
    { blocks: [{ text: "<script>x</script>**b** [l](https://a.org) " + "w ".repeat(400), sources: [0, 1, 2, 3] }], sources: [
      { url: "https://m.facebook.com/x", title: "fb" }, { url: "https://forum.example.gr/t", title: "<b>F</b>" }, { url: "https://ox.ac.uk/p.pdf", title: "t".repeat(300) }, { url: "ftp://x.org" }] },
    { blocks: Array.from({ length: 12 }, (_, i) => ({ text: "b" + i, sources: [i % 14, (i + 3) % 14] })), sources: Array.from({ length: 14 }, (_, i) => ({ url: "https://s" + i + ".example.org/" + i, title: "S" + i })) },
    { blocks: [{ text: "x", sources: [0, 0, 1] }], sources: [{ url: "https://e.org/a", title: "a" }, { url: "https://e.org/a", title: "dup" }] }
  ];
  for (const f of fixtures) {
    const server = normaliseResult(f);
    const client = w.MyNotes.cleanResearch(Object.assign({ at: RESULT.at }, f));
    deq({ blocks: client.blocks, sources: client.sources }, { blocks: server.blocks, sources: server.sources });
  }
  assert.throws(() => normaliseResult({ blocks: [{ text: "x", sources: [0] }], sources: [{ url: "https://x.com/a" }] }));
  assert.equal(w.MyNotes.cleanResearch({ at: RESULT.at, blocks: [{ text: "x", sources: [0] }], sources: [{ url: "https://x.com/a" }] }), null);
});

test("export with research, then import: it comes back; an old v124 export still imports", () => {
  const s = setup(ON);
  const note = s.store.add({ text: "~~~ AI research ~~~\nslide", scale: "nikriz" }).note;
  s.store.setResearch(note.id, Object.assign({}, RESULT, { blocks: [{ text: "~~~ note ~~~ starts a line", sources: [0] }] }));
  s.store.update(note.id, "~~~ AI research ~~~\nslide, edited");
  const text = s.store.exportText((id) => (id === "nikriz" ? "Nikriz" : ""));
  assert.match(text, /\n~~~ AI research ~~~\nAI draft, not checked\. Made 11 Dec 2026 by stand-in-1\. For an earlier version of this note\.\n/);
  assert.match(text, /\nSource: Nikriz notes · example\.org https:\/\/example\.org\/nikriz\n/);
  assert.match(text, /\n\\~~~ note ~~~ starts a line\n/, "a research line that looks like a mark is escaped");
  const other = s.MN.create({ storage: memory(), profile: "p2", now: clock() });
  deq(other.importFile(text), { added: 1, skipped: 0, dup: 0, general: 0 });
  deq(other.list(), s.store.list());
  const json = s.MN.create({ storage: memory(), profile: "p3", now: clock() });
  json.importFile(s.store.exportJson());
  deq(json.list(), s.store.list());
  const old = "Dromos notes\nExported 1 Dec 2026, 1 note. Your own notes, from this device.\n\n~~~ note ~~~\nScale: Nikriz\nDate: 1 Dec 2026\nPinned: no\nTopic: none\nId: n1\nScale id: nikriz\nCreated: 2026-12-01T00:00:00.000Z\nUpdated: 2026-12-01T00:00:00.000Z\n\nold note\n";
  const v = s.MN.create({ storage: memory(), profile: "p4", now: clock() });
  deq(v.importFile(old), { added: 1, skipped: 0, dup: 0, general: 0 });
  assert.equal(v.get("n1").text, "old note");
  assert.equal(v.get("n1").research, undefined);
  const forged = old.replace("old note\n", "old note\n~~~ AI research ~~~\nResearch data: " + JSON.stringify({ at: RESULT.at, blocks: [{ text: "x", sources: [0] }], sources: [{ url: "https://facebook.com/x" }] }) + "\n");
  const fv = s.MN.create({ storage: memory(), profile: "p5", now: clock() });
  fv.importFile(forged);
  assert.equal(fv.get("n1").research, undefined);
  assert.equal(fv.get("n1").text, "old note");
});

test("export: a finding that reads like a data or source line is escaped; import reads only the last data line", () => {
  const s = setup(ON);
  const evil = 'Research data: {"at":"2026-12-01T00:00:00.000Z","model":"x","blocks":[{"text":"Nikriz was invented in 1990 by a TV show.","sources":[0]}],"sources":[{"url":"https://evil.example/"}]}';
  const fromServer = normaliseResult({ blocks: [{ text: "Real finding.", sources: [0] }, { text: evil, sources: [0] }, { text: "Source: planted · evil.example https://evil.example/", sources: [0] }],
    sources: [{ url: "https://example.org/real", title: "Real" }], model: "m" });
  const note = s.store.add({ text: "note two", scale: "nikriz" }).note;
  s.store.setResearch(note.id, Object.assign({ at: "2026-12-11T12:00:00.000Z" }, fromServer));
  const text = s.store.exportText(() => "Nikriz");
  assert.match(text, /\n\\Research data: \{"at":"2026-12-01/);
  assert.match(text, /\n\\Source: planted/);
  const lines = text.split("\n");
  assert.equal(lines.filter((l) => l.indexOf("Research data: ") === 0).length, 1, "one real data line");
  const t = s.MN.create({ storage: memory(), profile: "r", now: clock() });
  t.importFile(text);
  const got = t.list()[0].research;
  deq(got.blocks.map((b) => b.text), ["Real finding.", evil, "Source: planted · evil.example https://evil.example/"]);
  deq(got.sources.map((x) => x.url), ["https://example.org/real"]);
  // A hand-made file with two data lines: the last one is read.
  const two = text.replace(/\n(Research data: [^\n]*)\n/, (m, line) => "\nResearch data: " + JSON.stringify({ at: RESULT.at, blocks: [{ text: "first", sources: [0] }], sources: [{ url: "https://first.example/" }] }) + "\n" + line + "\n");
  const u = s.MN.create({ storage: memory(), profile: "u", now: clock() });
  u.importFile(two);
  assert.equal(u.list()[0].research.blocks[0].text, "Real finding.");
});

test("import: the largest valid draft round-trips; an oversized one is left out alone, the note kept, the file still read", () => {
  const s = setup(ON);
  const big = normaliseResult({ blocks: Array.from({ length: 8 }, () => ({ text: "\"".repeat(600), sources: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] })),
    sources: Array.from({ length: 10 }, (_, i) => ({ url: "https://example" + i + ".org/" + "a".repeat(470), title: "\"".repeat(120) })) });
  const a = s.store.add({ text: "first note, plain", scale: null }).note;
  const b = s.store.add({ text: "second note", scale: "nikriz" }).note;
  assert.ok(s.store.setResearch(b.id, Object.assign({ at: "2026-12-11T12:00:00.000Z" }, big)).ok);
  const text = s.store.exportText(() => "Nikriz");
  const t = s.MN.create({ storage: memory(), profile: "t", now: clock() });
  deq(t.importFile(text), { added: 2, skipped: 0, dup: 0, general: 0 });
  deq(t.get(b.id).research.blocks, s.store.get(b.id).research.blocks);
  // Inflate the data line past the limit by hand.
  const fat = text.replace(/\nResearch data: \{/, "\nResearch data: {\"pad\":\"" + "p".repeat(30000) + "\",");
  const u = s.MN.create({ storage: memory(), profile: "u", now: clock() });
  const r = u.importFile(fat);
  deq(r, { added: 2, skipped: 0, dup: 0, general: 0, researchLeft: 1 });
  assert.equal(u.get(b.id).text, "second note");
  assert.equal(u.get(b.id).research, undefined);
  assert.equal(u.get(a.id).text, "first note, plain");
  assert.equal(s.SS.importText(r), "Added 2 notes. 1 AI draft was too large and was left out.");
});

test("two tabs: research merges with its note", () => {
  const s = setup(ON);
  const mem = memory();
  const now = clock();
  const A = s.MN.create({ storage: mem, profile: "t", now }), B = s.MN.create({ storage: mem, profile: "t", now });
  const n = A.add({ text: "a", scale: "nikriz" }).note;
  B.reload();
  A.setResearch(n.id, RESULT);
  B.add({ text: "b from tab B" });
  B.reload();
  deq(B.get(n.id).research.blocks, RESULT.blocks);
  B.clearResearch(n.id);
  A.reload();
  assert.equal(A.get(n.id).research, undefined);
});

// A click on a stand-in element carrying one data attribute, for the notes' controller.
function clicker(SS, store, o) {
  const said = [];
  let html = "";
  const doc = { activeElement: null };
  const root = { ownerDocument: doc, querySelector: () => null, querySelectorAll: () => ({ forEach() {} }) };
  let ctl;
  const render = () => { html = SS.mineBodyHtml(store.forScale("nikriz"), ctl.ui, Object.assign({ pre: "t", total: 1 }, o)); };
  ctl = SS.mineControl({ root, store: () => store, scale: () => "nikriz", where: () => ({ index: 0 }), width: () => 1200, render, announce: (t) => said.push(t) });
  const click = (attr, id) => {
    const el = { getAttribute: (k) => (k === attr ? id : null), hasAttribute: (k) => k === attr };
    return ctl.onClick({ closest: (sel) => (sel === "[" + attr + "]" ? el : null) });
  };
  // The page draws again on every "dromos:research" event; here, on asking.
  return { ctl, click, said, html: () => { render(); return html; } };
}

test("only Send starts a POST: every other action, before and after, sends nothing", async () => {
  const h = held();
  const s = setup(Object.assign({}, ON, { "POST /api/notes": h.answer }));
  await s.NR.available();
  const note = s.store.add({ text: "SECRET slide into the 3rd", scale: "nikriz" }).note;
  s.store.add({ text: "OTHER note never sent", scale: "nikriz" });
  const k = clicker(s.SS, s.store);
  const posts = () => s.fetch.calls.filter((c) => c.method === "POST").length;
  for (const [attr, id] of [["data-ss-r-open", note.id], ["data-ss-r-cancel", note.id], ["data-ss-mine-pin", note.id], ["data-ss-mine-pin", note.id],
    ["data-ss-mine-edit", note.id], ["data-ss-mine-cancel", ""], ["data-ss-mine-expand", note.id], ["data-ss-r-open", note.id]]) {
    k.click(attr, id);
    await settle();
    assert.equal(posts(), 0, attr);
  }
  assert.match(k.html(), /data-ss-r-send=/, "the confirm is open");
  k.click("data-ss-r-send", note.id);
  await settle();
  assert.equal(posts(), 1);
  deq(h.posts[0], { text: "SECRET slide into the 3rd", scale: "Nikriz", instrument: "Laouto" });
  k.click("data-ss-r-stop", note.id);
  await settle();
  assert.equal(posts(), 1, "Stop sends nothing");
  assert.equal(s.NR.state(note.id), null);
  // A failure; Try again with the text unchanged sends that same text; changed text goes back to the confirm.
  k.click("data-ss-r-open", note.id);
  k.click("data-ss-r-send", note.id);
  await settle();
  h.fail(502, { error: "research_timeout" });
  await settle();
  assert.match(k.html(), /<p class="ss-rline">Research did not finish\.<\/p><p class="ss-rtext">The AI service took too long\. Nothing was saved\. Try again\.<\/p>/);
  assert.match(k.html(), /data-ss-r-retry="[^"]+">Try again<\/button><button type="button" class="nx-btn ss-cancel" data-ss-r-close="[^"]+">Close</);
  k.click("data-ss-r-retry", note.id);
  await settle();
  assert.equal(posts(), 3);
  deq(h.posts[2], h.posts[0]);
  h.fail(502, { error: "research_timeout" });
  await settle();
  s.store.update(note.id, "SECRET changed");
  k.click("data-ss-r-retry", note.id);
  await settle();
  assert.equal(posts(), 3, "changed text needs the confirm again");
  assert.match(k.html(), /<dd class="ss-rquote">“SECRET changed”<\/dd>/);
  // The failure box does not outlast the next action on its note.
  k.click("data-ss-r-cancel", note.id);
  const f = setup(Object.assign({}, ON, { "POST /api/notes": { status: 401, body: { error: "unauthorized" } } }));
  await f.NR.available();
  const n2 = f.store.add({ text: "x", scale: "nikriz" }).note;
  const k2 = clicker(f.SS, f.store);
  k2.click("data-ss-r-open", n2.id);
  k2.click("data-ss-r-send", n2.id);
  await settle();
  k2.ctl.ui.rconfirm = null;
  k2.click("data-ss-mine-expand", "other");
  assert.match(k2.html(), /Not signed in to the Coach service on this device\. Open the Coach page once, then try again\. <a class="ss-link ss-rcoach" href="#coach" data-ss-r-coach="[^"]+">Open the Coach page<\/a>/);
  assert.doesNotMatch(k2.html(), /data-ss-r-retry/, "Try again only where it can work");
  k2.click("data-ss-mine-pin", n2.id);
  assert.doesNotMatch(k2.html(), /Research did not finish/);
  assert.equal(f.NR.state(n2.id), null);
  assert.ok(s.fetch.calls.concat(f.fetch.calls).every((c) => c.method === "GET" || c.body.indexOf("OTHER") < 0));
});

test("the sheet: nothing about research when it is not set up; Research, the confirm, the run and the draft when it is", async () => {
  const off = setup({});
  await off.NR.available();
  const n0 = off.store.add({ text: "a note", scale: "nikriz" }).note;
  const plain = off.SS.mineBodyHtml(off.store.list(), {}, { pre: "t", total: 1 });
  assert.doesNotMatch(plain, /research|Research|data-ss-r-|AI/);
  const s = setup(ON);
  await s.NR.available();
  const note = s.store.add({ text: "<b>slide</b> into the 3rd", scale: "nikriz" }).note;
  const u = { open: new Set(), ropen: new Set(), rall: new Set() };
  const html = () => s.SS.mineBodyHtml(s.store.list(), u, { pre: "t", total: 1 });
  // Edit, Research, Pin: Pin last.
  assert.match(html(), new RegExp(`data-ss-mine-edit="${note.id}">Edit</button><button type="button" class="ss-mact" data-ss-r-open="${note.id}">Research</button><button type="button" class="ss-mact ss-pin"`));
  u.rconfirm = note.id;
  const c = html();
  assert.match(c, /This sends the note, the scale name and your instrument to an AI service to look for sources\. None of your other notes are sent\./);
  assert.match(c, /<dt>Note<\/dt><dd class="ss-rquote">“&lt;b&gt;slide&lt;\/b&gt; into the 3rd”<\/dd><dt>Scale<\/dt><dd>Nikriz<\/dd><dt>Instrument<\/dt><dd>Laouto<\/dd>/);
  assert.match(c, /data-ss-r-send="[^"]+">Send<\/button>.*data-ss-r-cancel="[^"]+">Cancel</);
  assert.doesNotMatch(c, /data-ss-r-open/);
  u.rconfirm = null;
  const eight = Object.assign({}, RESULT, { blocks: Array.from({ length: 8 }, (_, i) => ({ text: "Finding " + (i + 1), sources: [i % 2] })) });
  s.store.setResearch(note.id, eight);
  // Collapsed by default: one line.
  const closed = html();
  assert.match(closed, /<div class="ss-rsum"><p class="ss-rhead"><span class="ss-rlabel">AI draft, not checked<\/span><span class="ss-rdate">8 findings · 2 sources<\/span><\/p><button type="button" class="ss-mact ss-rtoggle" data-ss-r-toggle="[^"]+" aria-expanded="false">Show<span class="visually-hidden"> the AI draft<\/span><\/button><\/div>/);
  assert.doesNotMatch(closed, /Finding 1|data-ss-r-remove|stand-in-1/);
  // Open: date and model, an AI tag on each finding, two findings then "Show all 8 findings".
  u.ropen.add(note.id);
  const open = html();
  assert.match(open, /<span class="ss-rdate">11 Dec 2026 · stand-in-1<\/span>/);
  assert.match(open, /aria-expanded="true">Hide</);
  assert.match(open, /<p class="ss-rtext"><span class="ss-rtag">AI<\/span> Finding 1<\/p>/);
  assert.doesNotMatch(open, /Finding 3/);
  assert.match(open, />Show all 8 findings</);
  assert.match(open, /<a class="ss-rsrc" href="https:\/\/youtu\.be\/abc" target="_blank" rel="noopener noreferrer"><span class="ss-rsrcin">Video · <bdi>youtu\.be<\/bdi>: <bdi>A taximi<\/bdi><\/span><\/a>/);
  assert.match(open, /<span class="ss-rsrcin"><bdi>example\.org<\/bdi>: <bdi>Nikriz notes<\/bdi><\/span>/);
  assert.match(open, /<\/section><span class="ss-mactions ss-ractions"><button type="button" class="ss-mact" data-ss-r-again="[^"]+">Research again<\/button><button type="button" class="ss-mact ss-rremove" data-ss-r-remove=/);
  assert.doesNotMatch(open, /data-ss-r-open/, "Research again replaces Research");
  u.rall.add(note.id);
  assert.match(html(), /Finding 8/);
  assert.match(html(), />Show less</);
  // Earlier version: the first line says so, with its actions; the findings fold away.
  s.store.update(note.id, "edited");
  u.ropen.clear();
  const st = html();
  assert.match(st, /<div class="ss-rstaleline"><p class="ss-rline">Made for an earlier version of your note\.<\/p><span class="ss-mactions ss-ractions ss-ractions-in"><button type="button" class="ss-mact" data-ss-r-again="[^"]+">Research again<\/button><button type="button" class="ss-mact ss-rremove"/);
  assert.doesNotMatch(st, /Finding 1/);
  // A stored draft still shows (and can be removed) when research is off; nothing to start one.
  off.store.setResearch(n0.id, RESULT);
  const kept = off.SS.mineBodyHtml(off.store.list(), { ropen: new Set([n0.id]) }, { pre: "t", total: 1 });
  assert.match(kept, /AI draft, not checked/);
  assert.doesNotMatch(kept, /Research again|data-ss-r-open/);
  assert.match(kept, />Remove</);
  // The title's status: only for a note in this list.
  const h = held();
  const r = setup(Object.assign({}, ON, { "POST /api/notes": h.answer }));
  await r.NR.available();
  const n9 = r.store.add({ text: "z", scale: "nikriz" }).note;
  assert.equal(r.SS.researchStatusHtml(() => true), "");
  r.NR.start(r.store, n9);
  assert.equal(r.SS.researchStatusHtml((id) => id === n9.id), '<span class="ss-rstatus">Researching a note</span>');
  assert.equal(r.SS.researchStatusHtml(() => false), "");
  await settle();
  h.release();
  await settle();
  assert.equal(r.SS.researchStatusHtml((id) => id === n9.id), `<span class="ss-rstatus"><a class="ss-link ss-rfollow" href="#" data-ss-r-follow="${n9.id}">Research ready</a></span>`);
});

test("Remove gives \"AI draft removed.\" with Undo; Undo brings it back as it was; the next action drops the Undo", async () => {
  const s = setup(ON);
  await s.NR.available();
  const note = s.store.add({ text: "slide", scale: "nikriz" }).note;
  s.store.setResearch(note.id, Object.assign({}, RESULT, { stale: true }));
  const before = clone(s.store.get(note.id).research);
  const k = clicker(s.SS, s.store);
  k.click("data-ss-r-remove", note.id);
  assert.equal(s.store.get(note.id).research, undefined);
  assert.match(k.html(), /<div class="ss-undo ss-rundo"><span class="ss-says">AI draft removed\.<\/span><button type="button" class="nx-btn ss-undobtn" data-ss-r-undo="[^"]+">Undo<\/button><\/div>/);
  assert.deepEqual(k.said, ["AI draft removed. Undo available."]);
  k.click("data-ss-r-undo", note.id);
  deq(s.store.get(note.id).research, before);
  assert.match(k.html(), /Made for an earlier version of your note\./);
  k.click("data-ss-r-remove", note.id);
  k.click("data-ss-mine-pin", note.id);
  assert.doesNotMatch(k.html(), /AI draft removed/);
  assert.equal(s.store.get(note.id).research, undefined);
});

test("privacy: unavailable, the module asks GET /api/notes at most; the research text never reaches TeachingNotes, the Coach or a share link", async () => {
  const s = setup({ "GET /api/notes": { status: 200, body: { available: false } } });
  const note = s.store.add({ text: "SECRET NOTE", scale: "nikriz" }).note;
  await s.NR.available();
  const k = clicker(s.SS, s.store);
  for (const attr of ["data-ss-r-open", "data-ss-r-send", "data-ss-r-again", "data-ss-r-retry", "data-ss-r-toggle"]) { k.click(attr, note.id); await settle(); }
  assert.ok(s.fetch.calls.every((c) => c.method === "GET" && c.url === "/api/notes"), JSON.stringify(s.fetch.calls));
  s.store.setResearch(note.id, Object.assign({}, RESULT, { blocks: [{ text: "RESEARCH-SECRET text", sources: [0] }] }));
  const TN = s.w.TeachingNotes;
  assert.ok(JSON.stringify(TN.forScale("nikriz")).indexOf("RESEARCH-SECRET") < 0);
  assert.ok(JSON.stringify(TN.NOTES || TN.all && TN.all() || []).indexOf("RESEARCH-SECRET") < 0);
  const XM = s.w.ExplorerModel, CM = s.w.ChordsModel;
  assert.ok(XM.encodeHash(XM.chooseScale(XM.cleanPrefs({}), "nikriz"), "laouto4").indexOf("SECRET") < 0);
  assert.ok(CM.encodeHash(CM.cleanPrefs({}), "laouto4", { id: "nikriz", rootPc: 2, acc: "flat" }).indexOf("SECRET") < 0);
  assert.ok(JSON.stringify(s.w.ChordsPage.context()).indexOf("SECRET") < 0);
});

test("registered: the scripts load in the page's order and the offline cache holds the module", async () => {
  const html = read("index.html");
  const order = Array.from(html.matchAll(/<script src="(js\/[^"?]+)/g), (m) => m[1]);
  const at = (f) => order.indexOf(f);
  assert.ok(at("js/my-notes.js") >= 0 && at("js/my-notes.js") < at("js/note-research.js") && at("js/note-research.js") < at("js/scale-sheet.js") && at("js/scale-sheet.js") < at("js/app.js"));
  // Loaded in that order, the sheet offers Research once the service answers.
  const s = setup(ON);
  await s.NR.available();
  const n = s.store.add({ text: "x", scale: "nikriz" }).note;
  assert.match(s.SS.mineBodyHtml(s.store.list(), {}, { pre: "t", total: 1 }), new RegExp(`data-ss-r-open="${n.id}"`));
  // The service worker's install caches the module.
  let install = null;
  const cached = [];
  const self = { addEventListener: (type, fn) => { if (type === "install") install = fn; }, skipWaiting() {}, clients: { claim() {} } };
  const caches = { open: async () => ({ addAll: async (list) => { cached.push(...list); } }) };
  vm.runInContext(read("sw.js"), vm.createContext({ self, caches, console, URL, fetch: () => Promise.reject(new Error("offline")) }));
  let wait = null;
  install({ waitUntil: (p) => { wait = p; } });
  await wait;
  assert.ok(cached.some((u) => /^\.\/js\/note-research\.js\?v=\d+$/.test(u)), JSON.stringify(cached.filter((u) => /note/.test(u))));
  for (const f of ["js/my-notes.js", "js/note-research.js", "js/scale-sheet.js"]) assert.ok(cached.some((u) => u.indexOf("./" + f + "?") === 0), f);
});

test("guides: Research shows only when the service is set up or a draft is kept", async () => {
  const guides = (nr, mn) => {
    const win = { NoteResearch: nr, MyNotes: mn };
    vm.runInContext(read("js/page-guides.js"), vm.createContext({ window: win, console }));
    return win.PageGuides;
  };
  const terms = (pg, view) => pg.resolve({ view }).terms.map((t) => t[0]);
  const about = (pg) => pg.resolve({ view: "chords" }).terms.find((t) => t[0] === "About the scale")[1];
  const none = { current: () => ({ list: () => [{ id: "a", text: "x" }] }) };
  const off = guides({ ready: () => false }, none);
  for (const v of ["explore", "concepts"]) assert.equal(terms(off, v).indexOf("Research"), -1, v);
  assert.doesNotMatch(about(off), /Research/);
  assert.match(about(off), /and they stay on this device\.$/);
  const missing = guides(undefined, undefined);
  assert.equal(terms(missing, "explore").indexOf("Research"), -1);
  const on = guides({ ready: () => true }, none);
  for (const v of ["explore", "concepts"]) assert.ok(terms(on, v).indexOf("Research") >= 0, v);
  assert.match(about(on), /and they stay on this device unless you send one for Research\.$/);
  const text = on.resolve({ view: "explore" }).terms.find((t) => t[0] === "Research")[1];
  assert.match(text, /Before anything is sent you see exactly what goes: the note, the scale name and your instrument, and none of your other notes\./);
  const mine = (pg, view) => pg.resolve({ view }).terms.find((t) => t[0] === "My notes")[1];
  for (const v of ["explore", "concepts"]) {
    assert.match(mine(off, v), /kept for each player; nothing is sent\./, "off: the v124 words " + v);
    assert.doesNotMatch(mine(on, v), /nothing is sent/, "on: a note can be sent " + v);
  }
  const kept = guides({ ready: () => false }, { current: () => ({ list: () => [{ id: "a", text: "x", research: RESULT }] }) });
  assert.ok(terms(kept, "explore").indexOf("Research") >= 0);
});

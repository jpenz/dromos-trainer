import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
const FILES = ["js/tuning.js", "js/scale-library.js", "js/neck-explorer.js", "js/explorer.js", "js/chord-shapes.js", "js/chord-practice.js",
  "js/scale-chords.js", "js/chords-page.js", "js/scale-families.js", "js/scale-progressions.js", "js/progressions-view.js", "js/scale-picker.js",
  "js/teaching-notes.js", "js/my-notes.js", "js/scale-sheet.js"];
function load() {
  const context = vm.createContext({ console, window: {} });
  FILES.forEach((file) => vm.runInContext(read(file), context, { filename: file }));
  return context.window;
}
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const deq = (a, b, m) => assert.deepEqual(clone(a), clone(b), m);
const w = load();
const MN = w.MyNotes, SS = w.ScaleSheet, SL = w.ScaleLibrary, TN = w.TeachingNotes;

// A stand-in for localStorage; fail: true makes every write throw, as a full or private store does.
function memory(seed) {
  const map = new Map(Object.entries(seed || {}));
  const s = {
    fail: false, writes: 0,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { if (s.fail) { const e = new Error("QuotaExceededError"); e.name = "QuotaExceededError"; throw e; } s.writes++; map.set(k, String(v)); },
    removeItem: (k) => map.delete(k),
    map
  };
  return s;
}
// A clock that moves one minute a call, from a fixed day.
function clock() {
  let t = Date.parse("2026-12-11T10:00:00.000Z");
  return () => { t += 60000; return new Date(t).toISOString(); };
}
const make = (storage, profile) => MN.create({ storage, profile: profile || "p1", now: clock() });
// Library scales from the data: one with teacher notes, one with none.
const withNotes = SL.SCALES.find((s) => TN.forScale(s.id).length).id;
const withoutNotes = SL.SCALES.find((s) => !TN.forScale(s.id).length).id;
const re = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// One function's source, for running it as it is.
const body = (src, name) => {
  const at = src.indexOf("function " + name + "(");
  assert.ok(at >= 0, name);
  let depth = 0;
  for (let j = src.indexOf("{", at); j < src.length; j++) {
    if (src[j] === "{") depth++;
    else if (src[j] === "}" && --depth === 0) return src.slice(at, j + 1);
  }
  return src.slice(at);
};
const scale = (id, rootPc) => ({ id, rootPc, acc: "flat", name: SL.get(id).name, offsets: Array.from(SL.get(id).offsets) });

test("add: trimmed, line breaks kept, 1 to 2,000 characters", () => {
  const s = make(memory());
  deq(s.add({ text: "   " }), { ok: false, error: "empty" });
  deq(s.add({ text: "" }), { ok: false, error: "empty" });
  assert.equal(s.add({ text: "x".repeat(MN.LIMIT + 1) }).error, "long");
  const full = s.add({ text: "y".repeat(MN.LIMIT) });
  assert.ok(full.ok && full.note.text.length === MN.LIMIT);
  const r = s.add({ text: "  first line\r\nsecond line \n\n ", scale: withNotes, topic: TN.TOPICS[0].id });
  assert.ok(r.ok && r.saved);
  assert.equal(r.note.text, "first line\nsecond line");
  assert.equal(r.note.scale, withNotes);
  assert.equal(r.note.topic, TN.TOPICS[0].id);
  assert.equal(r.note.pinned, false);
  assert.equal(r.note.created, r.note.updated);
  // A topic that is not one of the teachers' topics is dropped.
  assert.equal(s.add({ text: "z", topic: "nope" }).note.topic, null);
  assert.equal(s.list().length, 3);
});

test("order: pinned first, then newest first; an edit marks the note edited", () => {
  const s = make(memory());
  const a = s.add({ text: "a" }).note, b = s.add({ text: "b" }).note, c = s.add({ text: "c" }).note;
  deq(s.list().map((n) => n.text), ["c", "b", "a"]);
  s.pin(a.id);
  deq(s.list().map((n) => n.text), ["a", "c", "b"]);
  assert.equal(s.pin(a.id).note.pinned, false, "pin toggles");
  deq(s.list().map((n) => n.text), ["c", "b", "a"]);
  assert.equal(MN.edited(s.get(b.id)), false);
  const u = s.update(b.id, " b, changed ");
  assert.equal(u.note.text, "b, changed");
  assert.ok(MN.edited(s.get(b.id)));
  assert.equal(s.get(b.id).created, b.created, "an edit keeps the date it was written");
  assert.equal(s.update(c.id, "  ").error, "empty");
  assert.equal(s.get(c.id).text, "c");
  assert.match(MN.dateText("2026-12-11T12:00:00.000Z"), /^1[01] Dec 2026$/);
});

test("remove, then restore: the note comes back with its id, dates and pin", () => {
  const s = make(memory());
  const a = s.add({ text: "keep me", scale: withNotes }).note;
  s.pin(a.id);
  s.update(a.id, "keep me, edited");
  const before = s.get(a.id);
  const gone = s.remove(a.id);
  assert.equal(s.list().length, 0);
  assert.equal(s.remove(a.id), null);
  const r = s.restore(gone);
  assert.ok(r.ok);
  deq(s.get(a.id), before);
  assert.equal(s.restore(gone).ok, false, "never twice");
});

test("each player has their own notes, under their own key", () => {
  const store = memory();
  const p1 = make(store, "p1"), p2 = make(store, "p2");
  p1.add({ text: "one's", scale: withNotes });
  p2.add({ text: "two's", scale: withNotes });
  assert.notEqual(p1.key, p2.key);
  deq(make(store, "p1").list().map((n) => n.text), ["one's"]);
  deq(make(store, "p2").list().map((n) => n.text), ["two's"]);
  // The app's current player.
  const a = MN.use("p1", store), b = MN.use("p2", store);
  assert.equal(MN.current(), b);
  assert.equal(MN.use("p2", store), b, "the same player keeps the same store");
  deq(a.list().map((n) => n.text), ["one's"]);
});

test("a lossy load is backed up before the first save; two backups kept; player removal clears them", () => {
  const key = MN.keyFor("p1");
  const store = memory({ [key]: "{not json" });
  const now = clock();
  const s = MN.create({ storage: store, profile: "p1", now });
  deq(s.list(), []);
  const backups = () => Array.from(store.map.keys()).filter((k) => k.indexOf(key + ":backup:") === 0);
  assert.equal(backups().length, 0, "nothing written by a load");
  assert.equal(store.getItem(key), "{not json", "the raw value is still there until a save");
  s.add({ text: "first after the bad load" });
  assert.equal(backups().length, 1);
  assert.equal(store.getItem(backups()[0]), "{not json");
  // A stored list with a note that fails validation: the good ones load, the raw value is kept on the next save.
  const partial = JSON.stringify({ version: 1, notes: [{ id: "n1", text: "good", created: "2026-12-01T00:00:00.000Z" }, { id: "<x>", text: "bad id" }] });
  store.map.set(key, partial);
  const t = MN.create({ storage: store, profile: "p1", now });
  deq(t.list().map((n) => n.text), ["good"]);
  t.pin("n1");
  assert.equal(backups().length, 2);
  assert.ok(backups().some((k) => store.getItem(k) === partial));
  // A third corruption, from somewhere else, between loads: backed up, the oldest backup goes.
  store.map.set(key, "also bad");
  t.add({ text: "after a second corruption" });
  assert.equal(backups().length, 2);
  assert.ok(backups().some((k) => store.getItem(k) === "also bad"));
  assert.ok(!backups().some((k) => store.getItem(k) === "{not json"), "two most recent only");
  deq(t.list().map((n) => n.text).sort(), ["after a second corruption", "good"], "nothing of ours lost");
  MN.removeAll("p1", store);
  assert.equal(Array.from(store.map.keys()).filter((k) => k.indexOf(key) === 0).length, 0, "the player's notes and backups gone");
});

test("a full or blocked store never throws; the note stays for the visit", () => {
  const full = memory();
  full.fail = true;
  const f = make(full);
  let r;
  assert.doesNotThrow(() => { r = f.add({ text: "on screen only" }); });
  assert.ok(r.ok && r.saved === false && f.failed());
  assert.equal(f.list().length, 1);
  assert.doesNotThrow(() => f.pin(r.note.id));
  full.fail = false;
  assert.ok(f.add({ text: "now it saves" }).saved);
  assert.equal(f.failed(), false);
  const none = MN.create({ storage: { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); } }, profile: "x" });
  assert.equal(none.add({ text: "still here" }).saved, false);
  assert.match(SS.mineBodyHtml([], {}, { pre: "t", total: 0, failed: true }), /Could not save on this device\. The note is kept only until you close or reload the app\./);
});

test("two tabs on one player: every save merges by id; a deletion stays; Undo brings it back", () => {
  // Two tabs share the wall clock.
  const store = memory();
  const now = clock();
  const A = MN.create({ storage: store, profile: "p", now }), B = MN.create({ storage: store, profile: "p", now });
  const old = A.add({ text: "old note in both tabs" }).note;
  assert.ok(B.reload(), "B takes in what A wrote");
  A.add({ text: "written in tab A" });
  // B is stale and only pins: A's new note survives.
  B.pin(old.id);
  const stored = () => JSON.parse(store.getItem(MN.keyFor("p"))).notes.map((n) => n.text + (n.pinned ? " (pinned)" : "")).sort();
  deq(stored(), ["old note in both tabs (pinned)", "written in tab A"]);
  // The switch's choice is a save too.
  B.add({ text: "written in tab B" });
  A.setPref("concepts", "mine");
  deq(stored(), ["old note in both tabs (pinned)", "written in tab A", "written in tab B"]);
  // A deletes; B, still holding the note, saves: it stays deleted.
  const gone = A.remove(old.id);
  B.add({ text: "another from B" });
  assert.ok(!stored().some((t) => /old note/.test(t)), "a deleted note does not come back");
  B.reload();
  assert.equal(B.get(old.id), null);
  // A undoes: the note is back, and B's next save keeps it.
  assert.ok(A.restore(gone).ok);
  B.pin(B.list()[0].id);
  assert.ok(stored().some((t) => /old note in both tabs \(pinned\)/.test(t)), "restored, pin and all");
  // The newest edit wins.
  B.reload();
  A.update(old.id, "edited in A");
  B.reload();
  assert.equal(B.get(old.id).text, "edited in A");
  // The preference: the later choice wins.
  B.setPref("concepts", "teachers");
  A.reload();
  assert.equal(A.getPref("concepts"), "teachers");
});

test("drafts: kept for the visit per player, by scale or note; Save or Clear drops them", () => {
  const s = make(memory());
  const t = make(memory(), "p2");
  s.setDraft("new:" + withNotes, { text: "half a thought" });
  deq(s.draft("new:" + withNotes), { text: "half a thought", topic: "" });
  assert.equal(t.draft("new:" + withNotes), null, "another player's drafts are their own");
  assert.equal(s.draft("new:" + withoutNotes), null, "another scale's draft is its own");
  s.setDraft("new:" + withNotes, { text: "" });
  assert.equal(s.draft("new:" + withNotes), null, "an empty draft is no draft");
  const n = s.add({ text: "saved", scale: withNotes }).note;
  s.setDraft("edit:" + n.id, { text: "saved, and more" });
  s.clearDraft("edit:" + n.id);
  assert.equal(s.draft("edit:" + n.id), null);
  s.setDraft("edit:" + n.id, { text: "saved, and more" });
  s.remove(n.id);
  assert.equal(s.draft("edit:" + n.id), null, "a deleted note's draft goes with it");
  // The editor shows "Draft restored." and Clear when a draft came back.
  const html = SS.mineBodyHtml([], { editing: "new", restored: true }, { pre: "t", total: 0, scaleName: "X" });
  assert.match(html, /<span class="ss-drafttext">Draft restored\.<\/span><button type="button" class="ss-mact" data-ss-mine-clear>Clear<\/button>/);
});

test("search: two letters or more, case and accents folded, the text only", () => {
  const s = make(memory());
  s.add({ text: "Slide into the 3rd on the καλαματιανό" });
  s.add({ text: "Drone on the low string", topic: TN.TOPICS[0].id });
  assert.equal(s.search("s").length, 2, "one letter: every note");
  deq(s.search("SLIDE").map((n) => n.text.slice(0, 5)), ["Slide"]);
  deq(s.search("καλαματιανο").map((n) => n.text.slice(0, 5)), ["Slide"]);
  // An edit is searched as edited (the folded text is cached by the time of the edit).
  const d = s.list().find((n) => /Drone/.test(n.text));
  s.update(d.id, "Pedal tone on the low string");
  assert.equal(s.search("drone").length, 0);
  assert.equal(s.search("pedal").length, 1);
  const v = SS.mineView(s, "zz");
  assert.equal(v.message, "No notes match.");
  assert.equal(v.clear, true);
  assert.equal(SS.conceptsView("zzqqzz").message, "No notes match.", "the same words in both views");
  assert.equal(SS.mineView(s, "d").message, "Type two letters to search.");
});

test("export as text, then import into another player: nothing lost; again: all already here", () => {
  const store = memory();
  const s = make(store, "p1");
  const tricky = "~~~ note ~~~\n\\ starts with a backslash\n\nScale: General\n  indented line\nmid-line ~~~ note ~~~ mark";
  const trickyNote = s.add({ text: tricky, scale: withNotes }).note;
  const general = s.add({ text: "general, with a topic", topic: TN.TOPICS[1].id }).note;
  const boardNote = s.add({ text: "on a saved board", scale: "my:abc123" }).note;
  s.pin(trickyNote.id);
  s.update(general.id, "general, with a topic, edited");
  const name = (id) => (id === withNotes ? SS.scaleName(id) : "");
  const text = s.exportText(name);
  assert.match(text, /^Dromos notes\n/);
  assert.ok(text.indexOf("Scale: " + SS.scaleName(withNotes)) > 0, "each block names its scale");
  const other = make(store, "p2");
  const r = other.importFile(text);
  deq(r, { added: 3, skipped: 0, dup: 0, general: 0 });
  deq(other.list(), s.list(), "every field comes back");
  const again = other.importFile(text);
  deq(again, { added: 0, skipped: 3, dup: 3, general: 0 });
  assert.equal(SS.importText(again), "These notes are already here. Nothing added.");
  const third = make(store, "p3");
  deq(third.importFile(s.exportJson()), { added: 3, skipped: 0, dup: 0, general: 0 });
  deq(third.list(), s.list());
  // A scale this app does not know comes in as General, and the message says so.
  const fourth = make(memory(), "p4");
  fourth.add({ text: "here before" });
  const known = (id) => id === withNotes;
  const k = fourth.importFile(text, known);
  deq(k, { added: 3, skipped: 0, dup: 0, general: 1 });
  assert.equal(fourth.get(boardNote.id).scale, null);
  assert.equal(SS.importText({ added: 2, skipped: 6, dup: 6, general: 0 }), "Added 2 notes. 6 were already here.");
  assert.equal(SS.importText({ added: 1, skipped: 0, dup: 0, general: 0 }), "Added 1 note.");
  assert.equal(SS.importText({ added: 5, skipped: 0, dup: 0, general: 3 }), "Added 5 notes. 3 had a scale this app does not know and were added as General.");
  assert.equal(SS.exportName(new Date(2026, 11, 1)), "dromos-notes-2026-12-01.txt");
});

test("import: a hostile or hand-edited file", () => {
  const s = make(memory());
  const head = "Dromos notes\nExported 1 Dec 2026, 1 note.\n\n";
  const block = (body, blank) => head + "~~~ note ~~~\nId: abc\nCreated: 2026-01-01T00:00:00.000Z\nUpdated: 2026-01-01T00:00:00.000Z\n" + (blank == null ? "" : blank) + "\n" + body + "\n";
  // 200,000 spaces, then text: refused or read, fast either way.
  const t0 = Date.now();
  const r = MN.parseFile(block(" ".repeat(200000) + "text"));
  assert.ok(Date.now() - t0 < 100, "under 100 ms: " + (Date.now() - t0));
  assert.ok(r.error || r.notes.every((n) => n === null || n.text.length <= MN.LIMIT));
  const t1 = Date.now();
  MN.parseFile(block("text" + " ".repeat(200000)));
  assert.ok(Date.now() - t1 < 100, "trailing spaces under 100 ms");
  assert.equal(MN.parseFile("x".repeat(MN.FILE_MAX + 1)).error, "bad", "over 2 MB: refused unread");
  // A space on the header's blank line keeps the first paragraph.
  const ws = MN.parseFile(block("first para\n\nsecond para", " "));
  assert.equal(ws.notes[0].text, "first para\n\nsecond para");
  // Only known field lines are a header: another line starts the text.
  const odd = MN.parseFile(head + "~~~ note ~~~\nId: abc\nCreated: 2026-01-01T00:00:00.000Z\nMy own line\n\nmore");
  assert.equal(odd.notes[0].text, "My own line\n\nmore");
  // Markup in a file is text.
  const x = make(memory(), "x");
  x.importFile(block("<img src=x onerror=alert(1)>"));
  assert.match(SS.mineBodyHtml(x.list(), {}, { pre: "t", total: 1 }), /&lt;img src=x onerror=alert\(1\)&gt;/);
});

test("a bad file changes nothing and gives one plain error", () => {
  const s = make(memory());
  s.add({ text: "already here" });
  const before = clone(s.list());
  for (const bad of ["", "hello", "{", JSON.stringify({ notes: [] }), JSON.stringify({ format: "dromos-notes", notes: "x" }),
    "Dromos notes\nno blocks", JSON.stringify({ format: "dromos-notes", version: 1, notes: [{ id: "a" }] })]) {
    deq(s.importFile(bad), { error: "bad" }, bad);
    deq(s.list(), before);
  }
  deq(s.importFile(make(memory(), "empty").exportText()), { added: 0, skipped: 0, dup: 0, general: 0 });
  assert.equal(SS.importText({ error: "bad" }), "This file is not a Dromos notes export. Nothing changed.");
});

test("500 notes at most, with a plain message at the cap", () => {
  const s = make(memory());
  for (let i = 0; i < MN.CAP; i++) assert.ok(s.add({ text: "n" + i }).ok);
  assert.ok(s.full());
  deq(s.add({ text: "one more" }), { ok: false, error: "cap" });
  const json = make(memory(), "x");
  json.add({ text: "from elsewhere" });
  assert.equal(s.importFile(json.exportJson()).added, 0);
  const html = SS.mineBodyHtml([], {}, { pre: "t", total: MN.CAP, full: true });
  assert.match(html, /You have 500 notes, the most this device keeps\. Delete one to add another\./);
  assert.doesNotMatch(html, /data-ss-mine-add/);
});

test("the sheet: Scale notes, then My notes, in any key and on a saved board", () => {
  const s = make(memory());
  s.add({ text: "on the scale", scale: withNotes });
  s.add({ text: "elsewhere", scale: withoutNotes });
  s.add({ text: "general" });
  for (const pc of [2, 7, 11]) {
    const m = SS.sheetModel(scale(withNotes, pc), { mine: s });
    deq(m.sections.slice(0, 2).map((x) => x.id + ":" + x.label), ["notes:Scale notes", "mine:My notes"]);
    const ids = m.sections.map((x) => x.id);
    const want = ["notes", "mine", "family", "moves", "tunes", "teachers", "sources"].filter((id) => ids.indexOf(id) >= 0);
    deq(ids, want, "the order");
    deq(m.sections[1].notes.map((n) => n.text), ["on the scale"]);
  }
  const bare = SS.sheetModel(scale(withoutNotes, 0), { mine: make(memory(), "e") }).sections.find((x) => x.id === "mine");
  deq(bare.notes, []);
  assert.match(SS.mineBodyHtml(bare.notes, {}, { pre: "t", total: 0, scaleName: bare.scaleName }),
    new RegExp("No notes on " + re(SS.scaleName(withoutNotes)) + " yet\\. They show in every key\\."));
  assert.match(SS.mineBodyHtml([], { editing: "new" }, { pre: "t", total: 0, scaleName: bare.scaleName }), new RegExp(">New note on " + re(SS.scaleName(withoutNotes)) + "<"));
  // A saved board: its own notes, by its own id.
  s.add({ text: "on my board", scale: "my:abc" });
  const board = { id: "", noteScale: "my:abc", rootPc: 0, acc: "flat", name: "My board", offsets: [0, 3, 7] };
  const bm = SS.sheetModel(board, { mine: s }).sections.find((x) => x.id === "mine");
  deq(bm.notes.map((n) => n.text), ["on my board"]);
  assert.match(SS.mineBodyHtml([], {}, { pre: "t", total: 0, board: true }), /No notes on this board yet\./);
  assert.equal(SS.sheetModel(Object.assign({}, board, { noteScale: "" }), { mine: s }).sections.some((x) => x.id === "mine"), false);
  assert.equal(SS.sheetModel(scale(withNotes, 2)).sections.some((x) => x.id === "mine"), false, "the hosts pass nothing");
  assert.equal(SS.countText(2), "My notes (2)");
});

test("the Chords page passes a saved board's id as noteScale, as the Fretboard page does", () => {
  for (const file of ["js/chords-page.js", "js/explorer.js"]) {
    const src = read(file);
    const fn = body(src, "sheetScale");
    assert.match(fn, /noteScale:/, file);
  }
  // The host's scale for a saved board carries "my:..." as its id; the sheet's scale for notes follows it.
  const cx = read("js/chords-page.js");
  const make2 = new Function("st", "scaleNow", "return (" + body(cx, "sheetScale").replace(/^function sheetScale\(\)/, "function ()") + ")();");
  const cur = make2({}, () => ({ base: "", id: "my:abc", rootPc: 0, acc: "flat", name: "My board", offsets: [0, 3, 7] }));
  assert.equal(SS.mineScale(cur), "my:abc");
  const lib = make2({}, () => ({ base: withNotes, id: withNotes, rootPc: 2, acc: "flat", name: "x", offsets: [0, 1] }));
  assert.equal(SS.mineScale(lib), withNotes);
});

test("a note is the player's: no speaker, no citation, escaped, Greek marked, line breaks kept", () => {
  const s = make(memory());
  const note = s.add({ text: "<img src=x onerror=alert(1)> on the καλαματιανό\nsecond line", scale: withNotes }).note;
  const html = SS.mineBodyHtml(s.list(), {}, { pre: "t", total: 1 });
  assert.ok(html.indexOf("<img") < 0, "no raw tag");
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /<span lang="el">καλαματιανό<\/span>/);
  assert.match(html, /<li class="ss-note ss-note-mine"><span class="ss-says">/, "no speaker label");
  assert.doesNotMatch(html, /ss-who|ss-src|data-ss-scale/);
  assert.match(html, new RegExp(`data-ss-mine-pin="${note.id}" aria-pressed="false">Pin<`));
  assert.doesNotMatch(html, /data-ss-mine-del/, "Delete is in the editor");
  s.pin(note.id);
  assert.match(SS.mineBodyHtml(s.list(), {}, { pre: "t", total: 1 }), /aria-pressed="true">Pinned</);
  // The editor of an existing note has Delete note; a new note's has none.
  const ed = SS.mineBodyHtml(s.list(), { editing: note.id }, { pre: "t", total: 1 });
  assert.match(ed, new RegExp(`<button type="button" class="ss-mact ss-delete" data-ss-mine-del="${note.id}">Delete note</button>`));
  assert.match(ed, /class="ss-hint">(Ctrl|Cmd)\+Enter saves\. Esc closes\.</);
  assert.doesNotMatch(SS.mineBodyHtml([], { editing: "new" }, { pre: "t", total: 0 }), /data-ss-mine-del/);
  // Five notes: three, then "Show 2 more".
  const five = make(memory(), "f");
  for (let i = 0; i < 5; i++) five.add({ text: "n" + i, scale: withNotes });
  const h5 = SS.mineBodyHtml(five.list(), {}, { pre: "t", total: 5 });
  assert.equal((h5.match(/class="ss-note ss-note-mine"/g) || []).length, SS.VISIBLE_NOTES);
  assert.match(h5, />Show 2 more</);
  const u = SS.mineBodyHtml(five.list().slice(1), { undo: { note: five.list()[0], index: 0 } }, { pre: "t", total: 4 });
  assert.match(u, /<ul class="ss-list ss-notes ss-mnotes"><li class="ss-note ss-note-mine ss-undo"><span class="ss-says">Note deleted\.<\/span><button type="button" class="nx-btn ss-undobtn" data-ss-mine-undo>Undo<\/button>/);
});

test("a long note is clamped to six lines with Show all", () => {
  assert.equal(SS.longNote("a\nb\nc\nd\ne\nf"), false);
  assert.equal(SS.longNote("a\nb\nc\nd\ne\nf\ng"), true);
  assert.equal(SS.longNote("x".repeat(400)), true);
  const s = make(memory());
  const n = s.add({ text: "x ".repeat(300), scale: withNotes }).note;
  const closed = SS.mineBodyHtml(s.list(), {}, { pre: "t", total: 1 });
  assert.match(closed, /class="ss-says ss-clamp"/);
  assert.match(closed, new RegExp(`data-ss-mine-expand="${n.id}" aria-expanded="false">Show all<`));
  const open = SS.mineBodyHtml(s.list(), { open: new Set([n.id]) }, { pre: "t", total: 1 });
  assert.doesNotMatch(open, /ss-clamp/);
  assert.match(open, />Show less</);
});

test("Concepts: grouped by scale, newest group first, pinned first inside, a chip row to filter", () => {
  const s = MN.create({ storage: memory(), profile: "g", now: clock() });
  const a = s.add({ text: "a1", scale: withNotes }).note;
  s.add({ text: "general one", topic: TN.TOPICS[0].id });
  s.add({ text: "orphan", scale: "my:gone" });
  const a2 = s.add({ text: "a2", scale: withNotes }).note;
  s.add({ text: "b1", scale: withoutNotes });
  s.pin(a.id);
  const nameOf = (id) => (/^my:/.test(id) ? "" : SS.scaleName(id));
  const groups = SS.mineGroups(s.list(), nameOf);
  deq(groups.map((g) => g.name), [SS.scaleName(withoutNotes), SS.scaleName(withNotes), "From a board you deleted", "General"]);
  deq(groups[1].notes.map((n) => n.text), ["a1", "a2"], "pinned first, then newest");
  assert.equal(a2.scale, withNotes);
  const html = SS.conceptsMineHtml({ groups, group: "all", shown: 50 }, {}, { pre: "c", concept: true, nameOf, topics: SS.topics(), total: 5 });
  assert.match(html, /<h3 class="ss-mgh" id="cG-general">General<\/h3>/);
  assert.match(html, new RegExp(re(`<span class="ss-mplace">General · ${TN.TOPICS[0].label}</span>`)));
  assert.match(html, /From a board you deleted/);
  const chips = SS.chipsHtml(groups, "all");
  assert.match(chips, /^<button type="button" class="sp-lens ss-topic" data-ss-group="all" aria-pressed="true">All<\/button>/);
  assert.equal((chips.match(/data-ss-group=/g) || []).length, 5);
  assert.equal(SS.chipsHtml(groups.slice(0, 1), "all"), "", "one group: no chips");
  const only = SS.conceptsMineHtml({ groups, group: "general", shown: 50 }, {}, { pre: "c", concept: true, nameOf, topics: SS.topics(), total: 5 });
  assert.equal((only.match(/class="ss-mgroup"/g) || []).length, 1);
  // At most 50 drawn, then "Show 50 more".
  const big = MN.create({ storage: memory(), profile: "b", now: clock() });
  for (let i = 0; i < 120; i++) big.add({ text: "n" + i, scale: withNotes });
  const bg = SS.mineGroups(big.list(), nameOf);
  const bh = SS.conceptsMineHtml({ groups: bg, group: "all", shown: 50 }, {}, { pre: "c", concept: true, nameOf, total: 120 });
  assert.equal((bh.match(/class="ss-note ss-note-mine"/g) || []).length, 50);
  assert.match(bh, /data-ss-mine-page>Show 50 more</);
});

// The privacy rule: a note never leaves the device.
test("privacy: the notes module and the sheet have no network call", () => {
  assert.doesNotMatch(read("js/my-notes.js"), /fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|import\(/);
  assert.doesNotMatch(read("js/scale-sheet.js"), /fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
});
test("privacy: the share links, built with notes present, carry no note text", () => {
  const SECRET = "SECRET-NOTE-TEXT-42";
  const s = MN.use("privacy", memory());
  s.add({ text: SECRET, scale: withNotes });
  s.add({ text: SECRET + " general" });
  const XM = w.ExplorerModel, CM = w.ChordsModel;
  const board = XM.chooseScale(XM.cleanPrefs({}), withNotes);
  for (const t of ["laouto4", "bouzouki4"]) {
    assert.ok(XM.encodeHash(board, t).indexOf("SECRET") < 0);
    assert.ok(CM.encodeHash(CM.cleanPrefs({}), t, { id: withNotes, rootPc: 2, acc: "flat" }).indexOf("SECRET") < 0);
  }
});
test("privacy: the Coach context, built with notes present and the sheet on the page, carries no note text", () => {
  const SECRET = "SECRET-NOTE-TEXT-43";
  MN.use("privacy2", memory()).add({ text: SECRET, scale: withNotes });
  // js/app.js's builder, run as it is with the page's pieces stubbed; the
  // stubbed page holds the note's text in every element it could read.
  const src = body(read("js/app.js"), "coachContext");
  const page = { value: SECRET, textContent: SECRET, innerHTML: SECRET };
  const run = new Function("state", "$", "window", "CX", src + "; return coachContext();");
  const state = { view: "chords", tonic: "D", modeId: "major", progId: "x", progStep: 0, solo: { section: "a" }, styles: { styleId: "s" }, analysis: { studyId: "a" }, bpm: 80 };
  const ctx = run(state, (id) => (/analysis/.test(id) ? { value: "" } : page), { Tuning: { currentId: () => "laouto4" } }, { context: w.ChordsPage.context });
  assert.ok(JSON.stringify(ctx).indexOf("SECRET") < 0, JSON.stringify(ctx));
  assert.doesNotMatch(read("js/coach.js"), /MyNotes|dromos-my-notes/);
});

test("registered like the scale sheet: page, offline cache, check", () => {
  const html = read("index.html");
  assert.ok(html.indexOf('src="js/my-notes.js') > 0 && html.indexOf('src="js/my-notes.js') < html.indexOf('src="js/scale-sheet.js'));
  assert.match(read("sw.js"), /"\.\/js\/my-notes\.js\?v=\d+"/);
  assert.match(read("package.json"), /node --check js\/my-notes\.js/);
  const app = read("js/app.js");
  assert.match(body(app, "applyPlayerProfile"), /MyNotes\.use\(profile\.id\)/);
  assert.match(app, /MyNotes\.removeAll\(gone\)/);
});

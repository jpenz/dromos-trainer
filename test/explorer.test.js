import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");

function load(extra) {
  const context = vm.createContext({ console, window: {} });
  ["js/tuning.js", "js/scale-library.js", "js/neck-explorer.js", "js/explorer.js"].concat(extra || [])
    .forEach((file) => vm.runInContext(read(file), context, { filename: file }));
  return context.window;
}

// Results come from another vm realm: clone to plain objects before deep comparisons.
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const w = load();
const M = w.ExplorerModel;
const NX = w.NeckExplorer;
const tuningOf = (id) => w.Tuning.TUNINGS.find((t) => t.id === id);
const BOUZOUKI = tuningOf("bouzouki4");
const LAOUTO = tuningOf("laouto4");
const cellsKey = (items) => clone(items).map((i) => i.s + ":" + i.f).sort();
const state = (patch) => Object.assign(M.cleanPrefs(null), patch || {});

test("tapping one note lights that pitch class on every string at every fret (bouzouki)", () => {
  const start = state({ offsets: [], base: "", from: 0, to: 12 });
  const { state: next, change } = M.toggle(start, 9);   // A on an empty board becomes the root
  assert.equal(change, "root");
  assert.equal(next.root, 9);
  assert.deepEqual(clone(next.offsets), [0]);
  const items = M.markers(next, BOUZOUKI, null);
  // C F A D: A sits at fret 9, 4, 0 and 12, and 7.
  assert.deepEqual(cellsKey(items), ["0:9", "1:4", "2:0", "2:12", "3:7"].sort());
  assert.deepEqual([...new Set(items.map((i) => i.s))].sort(), [0, 1, 2, 3], "every course shows the note");
  assert.ok(items.every((i) => i.role === "root" && i.kind === "on"));
  assert.deepEqual(cellsKey(clone(NX.positions(BOUZOUKI.open, 0, 12, [9]))), cellsKey(items), "the neck maths agrees");
});

test("tapping one note lights it on every course of the re-entrant laouto", () => {
  const next = M.toggle(state({ offsets: [], base: "" }), 9).state;
  // C G D A (4th course first): A at fret 9 on C, 2 on G, 7 on D, 0 and 12 on A.
  assert.deepEqual(cellsKey(M.markers(next, LAOUTO, null)), ["0:9", "1:2", "2:7", "3:0", "3:12"].sort());
  // Adding a second note puts it on all four courses too, and the A stays.
  const more = M.toggle(next, 0).state;   // C
  const cs = M.markers(more, LAOUTO, null).filter((i) => i.pc === 0);
  assert.deepEqual(cellsKey(cs), ["0:0", "0:12", "1:5", "2:10", "3:3"].sort());
  assert.equal(M.markers(more, LAOUTO, null).filter((i) => i.pc === 9).length, 5);
});

test("toggling inside a scale adds and removes everywhere; the root stays while other notes are on", () => {
  const rast = state({ root: 2, base: "rast", offsets: [0, 2, 4, 5, 7, 9, 11] });
  const added = M.toggle(rast, 3);   // E♭
  assert.equal(added.change, "added");
  assert.deepEqual(clone(added.state.offsets), [0, 1, 2, 4, 5, 7, 9, 11]);
  assert.equal(M.markers(added.state, BOUZOUKI, null).filter((i) => i.pc === 3).length,
    NX.positions(BOUZOUKI.open, 0, 12, [3]).length);
  const removed = M.toggle(added.state, 3);
  assert.equal(removed.change, "removed");
  assert.equal(M.markers(removed.state, BOUZOUKI, null).filter((i) => i.pc === 3).length, 0);
  const kept = M.toggle(rast, 2);
  assert.equal(kept.change, "kept-root");
  assert.equal(kept.state, rast, "the root cannot be switched off while other notes are on");
  const alone = state({ root: 2, offsets: [0], base: "" });
  assert.equal(M.toggle(alone, 2).change, "cleared");
});

test("set as root keeps every lit note; a new key moves the set", () => {
  const cMajor = state({ root: 0, base: "ionian", offsets: [0, 2, 4, 5, 7, 9, 11] });
  const onE = M.setRoot(cMajor, 4);
  assert.equal(onE.root, 4);
  assert.deepEqual(clone(onE.offsets), [0, 1, 3, 5, 7, 8, 10]);
  assert.deepEqual(clone(M.pcsOf(onE)).sort((a, b) => a - b), clone(M.pcsOf(cMajor)).sort((a, b) => a - b));
  assert.equal(M.describe(onE).name, "Phrygian", "a Western base names its Western match first");
  const fromRast = M.setRoot(Object.assign({}, cMajor, { base: "rast" }), 4);
  assert.equal(M.describe(fromRast).name, "Ousak", "a dromos base names the dromos match first");
  assert.ok(M.describe(fromRast).same.includes("Phrygian"));
  const outside = M.setRoot(cMajor, 1);   // C♯ was off: it joins the set as the root
  assert.equal(outside.root, 1);
  assert.equal(outside.offsets.length, 8);
  const moved = M.setKey(cMajor, 7);
  assert.equal(moved.root, 7);
  assert.deepEqual(clone(moved.offsets), clone(cMajor.offsets));
});

test("a set equal to a library scale is named; anything else is Custom (from ...) and can be saved", () => {
  const hijaz = M.chooseScale(state({ root: 2 }), "hijaz");
  let d = M.describe(hijaz);
  assert.equal(d.name, "Hijaz");
  assert.equal(d.custom, false);
  assert.equal(d.canSave, false);
  // Raise the 7th: the set becomes Hijazkar.
  const kar = M.toggle(M.toggle(hijaz, 1).state, 0).state;   // C♯ (pc 1) added, C (pc 0) removed on D
  d = M.describe(kar);
  assert.equal(d.name, "Hijazkar");
  assert.equal(d.matched, true);
  assert.equal(d.custom, false);
  const odd = M.toggle(hijaz, 4).state;   // add E natural beside E♭
  d = M.describe(odd);
  assert.equal(d.custom, true);
  assert.equal(d.name, "Custom (from Hijaz)");
  assert.equal(d.canSave, true);
  const disputed = M.describe(M.chooseScale(state(), "kiourdi_bouzouki"));
  assert.equal(disputed.entry.disputed, true, "disputed entries carry their flag to the page");
  assert.ok(disputed.entry.note.length > 0);
});

test("saved scales round-trip through the profile store and stay with their profile", () => {
  const ids = ["a1", "b2", "c3"];
  let list = [];
  const first = M.addSaved(list, "  My  hijaz ", [0, 1, 4, 5, 7, 8, 10, 11], () => ids.shift());
  assert.equal(first.item.name, "My hijaz");
  list = first.list;
  assert.equal(M.addSaved(list, "my hijaz", [0, 2, 4], () => "x").error, "You already have a scale with that name.");
  assert.match(M.addSaved(list, "Two", [0, 4], () => "x").error, /at least 3 notes/);
  assert.match(M.addSaved(list, "", [0, 4, 7], () => "x").error, /name/);
  list = M.addSaved(list, "Second", [0, 3, 7], () => ids.shift()).list;
  list = M.renameSaved(list, "b2", "Minor triad").list;
  assert.deepEqual(clone(list.map((i) => i.name)), ["My hijaz", "Minor triad"]);
  assert.deepEqual(clone(M.removeSaved(list, "a1").map((i) => i.id)), ["b2"]);

  // Through js/profiles.js, which uses the explorer's cleaner for the stored shape.
  const win = load(["js/profiles.js"]);
  const memory = new Map();
  const storage = { getItem: (k) => memory.get(k) || null, setItem: (k, v) => memory.set(k, v) };
  let n = 0;
  const store = win.PlayerProfiles.createStore(storage, { id: () => "p" + (++n), now: () => "2026-12-08T00:00:00.000Z" });
  store.bootstrap();
  const explore = Object.assign(win.ExplorerModel.cleanPrefs(null), { saved: list, base: "my:a1", offsets: [0, 1, 4, 5, 7, 8, 10, 11], labels: "notes", from: 3, to: 15, lefty: true });
  store.updatePreferences({ explore });
  store.updatePreferences({ bpm: 90 });   // an ordinary settings write keeps the explorer state
  const other = store.create("Alex");
  assert.equal(other.preferences.explore, null, "a new profile starts with no saved scales");
  const reloaded = win.PlayerProfiles.createStore(storage, { id: () => "q" + (++n) });
  reloaded.bootstrap();
  const dre = reloaded.list().find((p) => p.id === "p1");
  assert.deepEqual(clone(dre.preferences.explore.saved), clone(list));
  assert.equal(dre.preferences.explore.base, "my:a1");
  assert.equal(dre.preferences.explore.labels, "notes");
  assert.equal(dre.preferences.explore.from, 3);
  assert.equal(dre.preferences.explore.to, 15);
  assert.equal(dre.preferences.explore.lefty, true);
  assert.equal(reloaded.list().find((p) => p.displayName === "Alex").preferences.explore, null);
  // Junk in storage is dropped item by item, never thrown.
  const junk = M.cleanPrefs({ saved: [{ id: "ok", name: "Fine", offsets: [0, 4, 7] }, { id: "bad id!", name: "x", offsets: [0, 4, 7] }, { id: "z", name: "Low", offsets: [2, 4, 7] }, "nope"], offsets: [3, 1], labels: "loud", from: 30, to: -2, root: 14 });
  assert.deepEqual(clone(junk.saved.map((i) => i.id)), ["ok"]);
  assert.deepEqual(clone(junk.offsets), [0, 2, 4, 5, 7, 9, 11]);
  assert.equal(junk.labels, "degrees");
  assert.equal(junk.from, 0);
  assert.equal(junk.to, 12);
  assert.equal(junk.root, 2);
});

test("a share link encodes the board and bad links fall back to defaults without throwing", () => {
  const tunings = w.Tuning.TUNINGS.map((t) => t.id);
  const board = state({ root: 9, acc: "sharp", base: "hijaz", offsets: [0, 1, 4, 5, 7, 8, 10, 11], labels: "intervals", from: 2, to: 17, lefty: false });
  const hash = M.encodeHash(board, "laouto4");
  assert.match(hash, /^#fretboard\?/);
  const decoded = M.decodeHash(hash, tunings);
  assert.equal(decoded.tuningId, "laouto4");
  const mine = state({ lefty: true, ghosts: true, saved: [{ id: "k", name: "Keep", offsets: [0, 3, 7] }] });
  const opened = M.applyShared(mine, decoded);
  ["root", "acc", "base", "labels", "from", "to"].forEach((key) => assert.equal(opened[key], board[key], key));
  assert.deepEqual(clone(opened.offsets), clone(board.offsets));
  assert.equal(opened.lefty, true, "personal options stay the player's");
  assert.equal(opened.saved.length, 1);
  // A saved scale's private id is not put in the link.
  assert.doesNotMatch(M.encodeHash(state({ base: "my:k" }), "guitar"), /my%3A|my:/);

  assert.equal(M.decodeHash("", tunings), null);
  assert.equal(M.decodeHash(null, tunings), null);
  assert.equal(M.decodeHash("#songs", tunings), null);
  const bad = M.decodeHash("#fretboard?i=banjo&r=99&a=q&n=3.1.x&l=loud&f=9-3&b=nope&zz=1", tunings);
  assert.deepEqual(clone(bad), { tuningId: null, patch: {} });
  const defaults = M.applyShared(state(), bad);
  assert.equal(defaults.base, "rast");
  assert.equal(defaults.root, 2);
  assert.doesNotThrow(() => M.decodeHash("#fretboard?n=%E0%A4%A&r=%", tunings));
  assert.doesNotThrow(() => M.decodeHash("#fretboard?" + "n=0.".repeat(500), tunings));
  assert.deepEqual(clone(M.decodeHash("#fretboard?n=2.4.7", tunings).patch), {}, "offsets must start at the root");
  assert.deepEqual(clone(M.decodeHash("#fretboard?b=hijaz", tunings).patch), { base: "hijaz" });
  assert.deepEqual(clone(M.applyShared(state(), M.decodeHash("#fretboard?b=hijaz", tunings)).offsets), [0, 1, 4, 5, 7, 8, 10]);
});

test("the fret range is clamped to each instrument", () => {
  const c = (a, b, max) => clone(NX.clampRange(a, b, max));
  assert.deepEqual(c(0, 24, LAOUTO.frets), { from: 0, to: 20 }, "the laouto has 20 frets");
  assert.deepEqual(c(0, 24, BOUZOUKI.frets), { from: 0, to: 24 });
  assert.deepEqual(c(25, 30, 20), { from: 19, to: 20 });
  assert.deepEqual(c(5, 5, 24), { from: 5, to: 6 });
  assert.deepEqual(c(9, 3, 24), { from: 9, to: 10 });
  assert.deepEqual(c(-3, "x", 24), { from: 0, to: 12 });
  assert.deepEqual(c(2.6, 7.2, 24), { from: 3, to: 7 });
});

test("the neck fills the width with equal frets, keeps course order, and turns vertical on phones", () => {
  const g = NX.geometry({ strings: 4, from: 0, to: 12, width: 1000, vertical: false, coarse: false });
  assert.equal(g.width, 1000);
  assert.ok(Math.abs(g.lead + g.along * 13 + 12 - 1000) < 1e-9, "the chosen range stretches to the width");
  const widths = [0, 1, 5, 12].map((f) => g.cell(0, f).w);
  assert.ok(widths.every((x) => Math.abs(x - widths[0]) < 1e-9), "equal fret spacing");
  assert.ok(g.cell(0, 5).y > g.cell(3, 5).y, "course index 0 (laouto C, guitar low E) is the bottom row");
  assert.ok(g.frets.some((line) => line.nut && line.k === 1), "from fret 0 the nut sits after the open cell");
  assert.ok(g.numbers.every((num) => num.y > g.crossEnd), "fret numbers sit under the neck");
  const lefty = NX.geometry({ strings: 4, from: 0, to: 12, width: 1000, lefty: true });
  assert.ok(Math.abs(lefty.cell(0, 0).cx - (1000 - g.cell(0, 0).cx)) < 1e-9, "left-handed mirrors the neck");
  const v = NX.geometry({ strings: 6, from: 0, to: 12, width: 366, vertical: true, coarse: true });
  assert.equal(v.cell(0, 3).h, 44, "vertical rows stay 44 px tall on touch");
  assert.ok(v.cell(0, 3).x < v.cell(5, 3).x, "strings run left to right");
  assert.ok(v.cell(0, 1).y < v.cell(0, 2).y, "the nut is at the top");
  assert.ok(v.cell(5, 3).x + v.cell(5, 3).w <= 366, "no sideways overflow");
  const midRange = NX.geometry({ strings: 4, from: 5, to: 9, width: 800 });
  assert.ok(!midRange.frets.some((line) => line.nut), "no nut when the range starts up the neck");
});

test("roles follow the scale's root, or the selected chord's root", () => {
  assert.deepEqual(clone(M.scaleRoles([0, 1, 4, 5, 7, 8, 10])), ["root", "other", "third", "other", "fifth", "other", "seventh"]);
  assert.deepEqual(clone(M.scaleRoles([0, 3, 5, 6, 7, 10])), ["root", "third", "other", "other", "fifth", "seventh"], "the natural 5th wins over ♭5");
  assert.deepEqual(clone(M.scaleRoles([0, 2, 5, 7, 9])), ["root", "other", "other", "fifth", "other"], "no 3rd in the Epirotic pentatonic");

  const dHijaz = state({ root: 2, base: "hijaz", offsets: [0, 1, 4, 5, 7, 8, 10], labels: "degrees" });
  const scaleView = M.markers(dHijaz, BOUZOUKI, null);
  const roleOf = (items, pc) => [...new Set(items.filter((i) => i.pc === pc).map((i) => i.role + "/" + i.kind + "/" + i.label))];
  assert.deepEqual(roleOf(scaleView, 2), ["root/on/1"]);
  assert.deepEqual(roleOf(scaleView, 6), ["third/on/3"]);   // F♯
  assert.deepEqual(roleOf(scaleView, 9), ["fifth/on/5"]);
  assert.deepEqual(roleOf(scaleView, 0), ["seventh/on/♭7"]);
  assert.deepEqual(roleOf(scaleView, 3), ["other/on/♭2"]);

  const chords = M.chordsFor(dHijaz);
  assert.equal(chords.mode, "stacked");
  const gMinor = chords.triads[3];
  assert.equal(gMinor.name, "G minor");
  const chordView = M.markers(dHijaz, BOUZOUKI, gMinor);
  assert.deepEqual(roleOf(chordView, 7), ["root/on/1"]);
  assert.deepEqual(roleOf(chordView, 10), ["third/on/♭3"]);
  assert.deepEqual(roleOf(chordView, 2), ["fifth/on/5"], "the scale root is the chord's 5th now");
  assert.deepEqual(roleOf(chordView, 6), ["other/dim/"], "other scale tones are dimmed");
  assert.equal(chordView.filter((i) => i.pc === 4).length, 0, "notes outside the set stay off");
  const seventh = chords.sevenths[3];
  const withSeventh = M.markers(Object.assign({}, dHijaz, { labels: "intervals" }), BOUZOUKI, seventh);
  assert.deepEqual(roleOf(withSeventh, 6), ["seventh/on/M7"]);
  assert.deepEqual(clone(M.legend(dHijaz, gMinor)), [{ role: "root", name: "G" }, { role: "third", name: "B♭" }, { role: "fifth", name: "D" }]);
  // Ghost names only when asked for.
  assert.equal(M.markers(Object.assign({}, dHijaz, { ghosts: true }), BOUZOUKI, null).filter((i) => i.kind === "ghost" && i.pc === 4).length,
    NX.positions(BOUZOUKI.open, 0, 12, [4]).length);
  // Five-note sets list subset chords; under three notes there are none.
  assert.equal(M.chordsFor(state({ root: 2, offsets: [0, 3, 5, 7, 10] })).mode, "subset");
  assert.equal(M.chordsFor(state({ root: 2, offsets: [0, 7] })), null);
});

test("laouto note names at spot frets follow the re-entrant C G D A tuning", () => {
  assert.deepEqual(Array.from(LAOUTO.names), ["C", "G", "D", "A"]);
  const at = (s, f) => NX.cells(LAOUTO.open, 0, 20).find((c) => c.s === s && c.f === f);
  const name = (s, f) => M.rootName(at(s, f).pc, "sharp");
  assert.equal(name(0, 0), "C");
  assert.equal(name(0, 2), "D");
  assert.equal(name(1, 0), "G");
  assert.equal(name(1, 5), "C");
  assert.equal(name(2, 7), "A");
  assert.equal(name(3, 3), "C");
  assert.equal(name(3, 20), "F");
  assert.equal(at(1, 0).midi, 43, "the G course is the lowest note on the instrument");
  assert.ok(at(1, 0).midi < at(0, 0).midi);
  assert.deepEqual(clone(NX.pitchRanks(LAOUTO.open)), [1, 0, 2, 3], "string gauge follows pitch, not course index");
});

test("sound on tap sends one note with its course to the AudioEngine", () => {
  const calls = [];
  const audio = { playSequence: (notes, spacing) => calls.push({ notes: clone(notes), spacing }) };
  const notes = M.playTap(audio, LAOUTO, 1, 5);   // G course, fret 5 = C3
  assert.equal(calls.length, 1);
  assert.equal(calls[0].spacing, 0.3);
  assert.equal(calls[0].notes.length, 1);
  const note = calls[0].notes[0];
  assert.equal(note.midi, 48);
  assert.equal(note.stringIndex, 1);
  assert.equal(note.fret, 5);
  assert.ok(Math.abs(note.freq - 130.8128) < 0.001);
  assert.equal(M.playTap(null, LAOUTO, 1, 5), null);
  // The engine sounds both strings of that octave course.
  const engine = load(["js/theory.js", "js/audio.js"]);
  engine.Tuning.set("laouto4");
  assert.equal(engine.AudioEngine.courseLayers(notes[0], "laouto").length, 2);
  assert.equal(engine.AudioEngine.courseLayers(M.tapNotes(LAOUTO, 3, 0)[0], "laouto").length, 1, "the A course is a unison pair");
});

test("search finds scales by name, Greek name or degrees", () => {
  const all = w.ScaleLibrary.SCALES;
  const ids = (q) => M.searchScales(all, q).map((s) => s.id);
  assert.ok(ids("hijaz").includes("hijazkar"));
  assert.ok(ids("Χιτζ").includes("hijaz"));
  assert.ok(ids("b2 3").includes("hijaz"));
  assert.ok(!ids("b2 3").includes("rast"));
  assert.equal(ids("").length, all.length);
});

test("the Fretboard view is registered everywhere a view is", () => {
  const html = read("index.html");
  const app = read("js/app.js");
  const neck = html.slice(html.indexOf('id="navGroup-neck"'), html.indexOf("</div>", html.indexOf('id="navGroup-neck"')));
  assert.match(neck, /^[^]*?<button data-nav="explore">Fretboard<\/button>\s*<button data-nav="chords">Chords<\/button>\s*<button data-nav="matrix">/, "Fretboard is first under Learn the neck, Chords second");
  assert.match(html, /id="panelExplore"/);
  assert.match(app, /NAV_DEFAULT_VIEW = \{[^}]*explore: "explore"/);
  assert.match(app, /VIEW_NAV = \{[^}]*explore: "explore"/);
  assert.match(app, /explore: "Fretboard"/);
  assert.match(app, /explore: \{\s*transport: false/);
  assert.match(app, /"panelExplore"/);
  const win = load(["js/profiles.js", "js/page-guides.js"]);
  assert.ok(win.PlayerProfiles.VIEWS.includes("explore"));
  assert.equal(win.PlayerProfiles.cleanPreferences({ view: "explore" }).view, "explore");
  assert.equal(win.PageGuides.resolve({ view: "explore" }).key, "explore");
  ["js/neck-explorer.js", "js/explorer.js"].forEach((file) => {
    assert.match(html, new RegExp(`<script src="${file}\\?v=\\d+"></script>`));
    assert.match(read("sw.js"), new RegExp(`"\\./${file}\\?v=\\d+"`));
    assert.match(read("package.json"), new RegExp(`node --check ${file}`));
  });
  assert.doesNotMatch(read("js/explorer.js") + read("js/neck-explorer.js"), /#[0-9a-fA-F]{6}\b|rgba?\(/, "the page draws with CSS classes, not colours in JS");
  assert.doesNotMatch(read("js/explorer.js"), /—/, "no em dashes in player copy");
});

test("links and stored state naming Object.prototype keys fall back without throwing", () => {
  for (const b of ["__proto__", "constructor", "toString"]) {
    const d = M.decodeHash("#fretboard?b=" + b, ["bouzouki4"]);
    assert.ok(d, b);
    assert.equal(d.patch.base, undefined, b + " is not a scale");
    const next = M.applyShared(state(), d);
    assert.ok(Array.isArray(next.offsets) && next.offsets.length > 0);
    assert.ok(!/undefined/.test(M.describe(next).name));
    const cleaned = M.cleanPrefs({ base: b });
    assert.deepEqual(clone(cleaned.offsets), clone(M.BOARD_DEFAULTS.offsets));
  }
  assert.doesNotThrow(() => M.cleanPrefs({ base: "__proto__", offsets: "bad" }));
});

test("a black-key root takes the spelling with fewer double accidentals", () => {
  const ousak = M.chooseScale(state({ root: 8, acc: "flat" }), "ousak");
  assert.equal(M.autoSpell(ousak).acc, "sharp", "A♭ Ousak reads as G♯ Ousak");
  const rast = M.chooseScale(state({ root: 8, acc: "flat" }), "rast");
  assert.equal(M.autoSpell(rast).acc, "flat", "A♭ Rast is clean in flats");
  const natural = M.chooseScale(state({ root: 5, acc: "flat" }), "sabah");
  assert.equal(M.autoSpell(natural).acc, "flat", "a natural root keeps the switch");
});

test("controller ordering: profile switch, shared links and the neck's steady position", () => {
  const ex = read("js/explorer.js");
  const app = read("js/app.js");
  const html = read("index.html");
  const css = read("css/styles.css");
  // The outgoing player's board is saved before the profile changes, and
  // saves only ever go to the profile the board was loaded from.
  const sw = app.slice(app.indexOf("function switchPlayer"), app.indexOf("function switchPlayer") + 400);
  assert.ok(sw.indexOf("EX.hide()") > 0 && sw.indexOf("EX.hide()") < sw.indexOf("PP.switchTo"));
  assert.match(ex, /host\.profileId\(\) !== owner\) return;/);
  assert.match(app, /profileId: \(\) => \(PP \? PP\.active\(\)\.id : null\)/);
  // A shared link sets the key before the instrument (whose change re-renders the app).
  const show = ex.slice(ex.indexOf("function show()"), ex.indexOf("function refresh()"));
  assert.ok(show.indexOf("host.setTonicPc(st.root)") < show.indexOf("host.setTuning(decoded.tuningId)"));
  assert.match(ex.slice(ex.indexOf("function refresh()")), /if \(applying\) return;/);
  // Nothing above the neck changes height with the board.
  assert.ok(html.indexOf('id="exploreSame"') > html.indexOf('id="exploreNeckWrap"'), "Same notes as sits below the neck");
  assert.match(css, /\.nx-status \{ height: 20px;[^}]*white-space: nowrap;/);
  assert.match(css, /\.nx-title \{[^}]*white-space: nowrap;/);
  // Left-handed on this page is the app-wide setting.
  assert.match(app, /setLefty: \(on\) =>/);
});

test("shared neck and quiet-page fixes stay in place", () => {
  const fb = read("js/fretboard.js");
  const css = read("css/styles.css");
  const html = read("index.html");
  // Open-string markers get their own column, apart from the string names.
  assert.match(fb, /const OPEN_X = GEO\.nameW \+ GEO\.openW \/ 2;/);
  assert.ok(!/fret === 0 \? GEO\.padL/.test(fb), "no open marker on the nut");
  assert.match(fb, /--fb-inv/);
  // Comp: one primary (the dock Play), no opacity mute on information.
  assert.ok(!/\.comp-slot\.space \{ opacity/.test(css));
  assert.ok(!/id="btnTriadNext" class="[^"]*primary-mini/.test(html));
  // Picking: the hand window and finger numbers are neutral.
  assert.ok(!/\.pv-hand \{[^}]*--accent/.test(css));
  assert.ok(!/\.pv-hand-label \{[^}]*--accent/.test(css));
});

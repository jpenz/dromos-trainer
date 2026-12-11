import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { VIEWS as SERVER_VIEWS, action } from "../api/_lib/validation.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
const BASE = ["js/tuning.js", "js/scale-library.js", "js/neck-explorer.js", "js/explorer.js", "js/chord-shapes.js", "js/chord-practice.js", "js/scale-chords.js", "js/chords-page.js"];

function load(extra, before) {
  const context = vm.createContext({ console, window: {} });
  BASE.concat(extra || []).forEach((file) => {
    vm.runInContext(read(file), context, { filename: file });
    if (before && file === "js/chord-practice.js") before(context.window);
  });
  return context.window;
}
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const w = load();
const M = w.ChordsModel;
const T = (id) => w.Tuning.TUNINGS.find((t) => t.id === id);
const LAOUTO = T("laouto4");
const GUITAR = T("guitar");
const BOUZOUKI = T("bouzouki4");

function setup(tuning, rootPc, type, extra) {
  const st = M.cleanPrefs(Object.assign({ root: rootPc, type }, extra || {}));
  const info = Object.assign(M.chordInfo(st), { rootPc });
  const list = M.gripsFor(tuning, st);
  return { st, info, list, grip: (id) => list.find((g) => g.id === id) };
}

test("stored state is cleaned field by field and never throws", () => {
  const d = M.cleanPrefs(null);
  assert.deepEqual(clone(d), { v: 1, root: 2, acc: "sharp", type: "maj", grip: "", barre: false, reach: "all", labels: "tones", sound: true,
    mode: "scale", depth: "chord", degree: "s0", big: "numbers", grid: "chord", bass: "any" });
  const junk = M.cleanPrefs({ root: 14, acc: "x", type: "banjo", grip: "2-2-<b>", barre: "yes", reach: "far", labels: "loud", sound: "no",
    mode: "both", depth: "deep", degree: "s99x", big: "huge", grid: "all", bass: "__proto__" });
  assert.deepEqual([junk.mode, junk.depth, junk.degree, junk.big, junk.grid, junk.bass], ["scale", "chord", "s0", "numbers", "chord", "any"]);
  assert.equal(junk.root, 2);
  assert.equal(junk.acc, "sharp");
  assert.equal(junk.type, "maj");
  assert.equal(junk.grip, "");
  assert.equal(junk.barre, false);
  assert.equal(junk.reach, "all");
  assert.equal(junk.labels, "tones");
  assert.equal(junk.sound, true, "only an explicit false turns sound off");
  const good = M.cleanPrefs({ root: 9, acc: "flat", type: "m7b5", grip: "x-2-2-4", barre: true, reach: "easy", labels: "fingers", sound: false,
    mode: "chord", depth: "root", degree: "x1", big: "names", grid: "family", bass: "third" });
  assert.deepEqual(clone(good), { v: 1, root: 9, acc: "flat", type: "m7b5", grip: "x-2-2-4", barre: true, reach: "easy", labels: "fingers", sound: false,
    mode: "chord", depth: "root", degree: "x1", big: "names", grid: "family", bass: "third" });
  assert.equal(M.cleanPrefs({ type: "root" }).type, "root", "the root alone is a chord type");
  for (const bad of ["__proto__", "constructor", "toString"]) assert.equal(M.cleanPrefs({ type: bad }).type, "maj");
  assert.doesNotThrow(() => M.cleanPrefs([1, 2]));
});

test("the share link round-trips and bad links fall back without throwing", () => {
  const ids = w.Tuning.TUNINGS.map((t) => t.id);
  const st = M.cleanPrefs({ root: 10, acc: "flat", type: "min", grip: "1-3-3-x", sound: false, barre: true,
    mode: "scale", depth: "five", degree: "s6", grid: "family", bass: "fifth" });
  const hash = M.encodeHash(st, "laouto4", { id: "hijaz", rootPc: 2 });
  assert.equal(hash, "#chords?i=laouto4&r=10&a=f&t=min&g=1-3-3-x&m=s&d=f&n=s6&f=f&b=5&s=hijaz&k=2&y=s");
  const decoded = M.decodeHash(hash, ids);
  assert.equal(decoded.tuningId, "laouto4");
  assert.deepEqual(clone(decoded.scale), { id: "hijaz", key: 2, acc: "sharp" });
  const back = M.applyShared(M.defaults(), decoded);
  ["mode", "depth", "degree", "grid", "bass"].forEach((k) => assert.equal(back[k], st[k], k));
  // A player's own saved scale never travels in a link.
  assert.doesNotMatch(M.encodeHash(st, "laouto4", { id: "my:s1", rootPc: 2 }), /&s=/);
  // A link made before the page had modes opens the chord it names.
  assert.equal(M.applyShared(M.defaults(), M.decodeHash("#chords?i=laouto4&r=10&a=f&t=min", ids)).mode, "chord");
  assert.equal(M.decodeHash("#chords?s=no_such_scale&k=2", ids).scale, null);
  const mine = M.cleanPrefs({ sound: false, barre: true, labels: "notes" });
  const opened = M.applyShared(mine, decoded);
  ["root", "acc", "type", "grip"].forEach((k) => assert.equal(opened[k], st[k], k));
  assert.equal(opened.sound, false, "personal options stay the player's");
  assert.equal(opened.labels, "notes");
  assert.equal(M.decodeHash("#fretboard?r=2", ids), null);
  assert.equal(M.decodeHash("", ids), null);
  // The bare page address is not a share link: it must not reset the chord or the mode.
  assert.equal(M.decodeHash("#chords", ids), null);
  assert.equal(M.decodeHash("#chords?", ids), null);
  assert.notEqual(M.decodeHash("#chords?r=2", ids), null);
  const bad = M.decodeHash("#chords?i=banjo&r=99&a=q&t=__proto__&g=2-<-4&zz=1", ids);
  assert.deepEqual(clone(bad), { tuningId: null, patch: {}, scale: null });
  assert.doesNotThrow(() => M.decodeHash("#chords?g=%E0%A4%A&r=%", ids));
  assert.doesNotThrow(() => M.decodeHash("#chords?" + "g=0-".repeat(400), ids));
});

test("the matrix: rows are bass notes, columns parts of the neck, the best grip first", () => {
  const { list } = setup(LAOUTO, 2, "maj");
  const rows = M.matrix(list, "maj");
  assert.deepEqual(clone(rows.map((r) => r.label)), ["Root in the bass", "3rd in the bass", "5th in the bass"]);
  assert.deepEqual(clone(rows[0].cells.map((c) => c.label)), ["Open", "Hand at frets 1 to 4", "Hand at frets 5 to 8", "Hand at fret 9 and up"]);
  // Each cell's first grip is the engine's own best grip for that bass and zone.
  const core = w.ChordShapes.core(list);
  core.forEach((g) => {
    const cell = rows[g.inversion].cells.find((c) => c.zone === g.zone);
    assert.equal(cell.grips[0].id, g.id, g.zone + ":" + g.inversion);
  });
  // A cell offers its best few grips; no grip appears twice.
  const ids = [];
  rows.forEach((r) => r.cells.forEach((c) => { assert.ok(c.grips.length <= M.CELL_MAX); c.grips.forEach((g) => ids.push(g.id)); }));
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.length <= list.length);
  // A grip a shared link points at stays in its cell even when it ranks below the cut.
  const gtr = setup(GUITAR, 2, "dom7").list;
  const full = M.rowsFor("dom7").map((row) => M.ZONES.map((z) => gtr.filter((g) => g.zone === z.id && g.inversion === row.inversion).sort((a, b) => a.score - b.score)));
  const deep = full.flat().find((cell) => cell.length > M.CELL_MAX);
  assert.ok(deep, "guitar D7 has a cell with more grips than a cell shows");
  const last = deep[deep.length - 1];
  assert.equal(M.findCell(M.matrix(gtr, "dom7"), last.id), null);
  assert.ok(M.findCell(M.matrix(gtr, "dom7", null, last.id), last.id));
  assert.equal(rows[2].cells[0].grips[0].id, "2-2-4-0", "open D with A in the bass sits in the 5th row");
  assert.equal(rows[1].cells[0].grips.length, 0, "an empty cell stays empty");
  rows.forEach((r) => r.cells.forEach((c) => c.grips.forEach((g, k) => {
    if (k) assert.ok(c.grips[k - 1].score <= g.score, "score order");
  })));
  // Four-note and two-note types.
  assert.deepEqual(clone(M.rowsFor("dom7").map((r) => r.label)), ["Root in the bass", "3rd in the bass", "5th in the bass", "7th in the bass"]);
  assert.deepEqual(clone(M.rowsFor("six").map((r) => r.label).slice(-1)), ["6th in the bass"]);
  assert.deepEqual(clone(M.rowsFor("five").map((r) => r.label)), ["Root in the bass", "5th in the bass"]);
  assert.deepEqual(clone(M.rowsFor("sus4").map((r) => r.label)), ["Root in the bass", "4th in the bass", "5th in the bass"]);
});

test("a printed grip comes first in its cell, and only on the laouto", () => {
  assert.equal(M.printedSource("laouto4", 2, "maj", "2-2-4-0"), "kithara2003");
  assert.equal(M.printedSource("laouto4", 9, "maj", "x-2-2-4"), "kithara2003");
  assert.equal(M.printedSource("laouto4", 0, "min", "3-5-5-3"), "kithara2003");
  assert.equal(M.printedSource("guitar", 2, "maj", "2-2-4-0"), null);
  const { list } = setup(LAOUTO, 9, "maj");
  const isPrinted = (g) => !!M.printedSource("laouto4", 9, "maj", g.id);
  const rows = M.matrix(list, "maj", isPrinted);
  const at = M.findCell(rows, "x-2-2-4");
  assert.ok(at, "the printed A major grip is in the matrix");
  assert.equal(at.index, 0, "it is shown first in its cell");
  assert.equal(M.defaultGrip(M.matrix(setup(LAOUTO, 2, "maj").list, "maj", (g) => !!M.printedSource("laouto4", 2, "maj", g.id)),
    (g) => !!M.printedSource("laouto4", 2, "maj", g.id)).id, "2-2-4-0", "the page opens on the printed grip");
  // The tag carries the source's citation.
  assert.match(w.ChordPractice.SOURCES.kithara2003.cite, /\S/);
});

test("arrow keys step grips in neck order and change the bass row", () => {
  const { list } = setup(LAOUTO, 2, "maj");
  const rows = M.matrix(list, "maj");
  const second = M.stepGrip(list, list[0].id, 1);
  assert.equal(second.id, list[1].id);
  assert.equal(M.stepGrip(list, list[0].id, -1).id, list[0].id, "the first grip stays first");
  const up = M.stepRow(rows, "2-2-4-0", -1);   // 5th row, open -> 3rd row is empty in the open zone, take the nearest
  assert.ok(up);
  assert.equal(up.inversion, 1);
  assert.equal(M.stepRow(rows, rows[0].cells[1].grips[0].id, -1), null, "nothing above the root row");
});

test("the sentence names the true lowest note (laouto A, D and G; guitar C)", () => {
  const d = setup(LAOUTO, 2, "maj");
  assert.equal(M.sentence(LAOUTO, d.grip("2-2-4-0"), d.info, { octaves: true }),
    "Lowest note A, the 5th, on the G course. Strum all four courses. The C, G and D courses also sound an octave higher.");
  assert.equal(M.sentence(LAOUTO, d.grip("2-2-4-0"), d.info), "Lowest note A, the 5th, on the G course. Strum all four courses.");
  const a = setup(LAOUTO, 9, "maj");
  assert.equal(M.sentence(LAOUTO, a.grip("1-2-2-0"), a.info), "Lowest note A, the root, on the G course. Strum all four courses.");
  assert.equal(M.sentence(LAOUTO, a.grip("x-2-2-4"), a.info), "Lowest note A, the root, on the G course. Strum the G, D and A courses.");
  const g = setup(LAOUTO, 7, "maj");
  assert.equal(M.sentence(LAOUTO, g.grip("2-0-0-2"), g.info), "Lowest note G, the root, on the G course. Strum all four courses.");
  const c = setup(LAOUTO, 0, "maj");
  const openC = c.list.find((x) => x.frets[0] === 0 && x.frets[1] === 0);
  if (openC) assert.match(M.sentence(LAOUTO, openC, c.info), /^Lowest note G, the 5th, on the G course\./, "open C has G in the bass");
  const gc = setup(GUITAR, 0, "maj");
  assert.equal(M.sentence(GUITAR, gc.grip("x-3-2-0-1-0"), gc.info), "Lowest note C, the root, on the A string. Strum the five strings from A to high E.");
  // A stretch says its reach; a tuning with no octave pairs never claims one.
  const wide = d.list.find((x) => x.effort === "stretch");
  assert.match(M.sentence(LAOUTO, wide, d.info), new RegExp("Wide reach: " + wide.mm + " mm\\.$"));
  const bz = setup(BOUZOUKI, 2, "maj");
  assert.doesNotMatch(M.sentence(BOUZOUKI, bz.list[0], bz.info, { octaves: true }), /octave/);
});

test("the grip spelled out, course by course, in course order", () => {
  const d = setup(LAOUTO, 2, "maj");
  const rows = M.spelled(LAOUTO, d.grip("2-2-4-0"), d.info);
  assert.deepEqual(clone(rows.map((r) => r.text)), [
    "C · fret 2 · finger " + d.grip("2-2-4-0").notes.find((n) => n.course === 0).finger + " · D · root",
    "G · fret 2 · finger " + d.grip("2-2-4-0").notes.find((n) => n.course === 1).finger + " · A · 5th",
    "D · fret 4 · finger " + d.grip("2-2-4-0").notes.find((n) => n.course === 2).finger + " · F♯ · major 3rd",
    "A · open · A · 5th"
  ]);
  assert.equal(M.courseName(GUITAR, 0), "low E");
  assert.equal(M.courseName(GUITAR, 5), "high E");
  assert.equal(M.courseName(LAOUTO, 1), "G");
});

test("ScaleLibrary qualities map onto grip types; chords with no type are skipped", () => {
  assert.deepEqual(clone(M.QUALITY_TO_TYPE), { maj: "maj", min: "min", dim: "dim", aug: "aug", maj7: "maj7", dom7: "dom7", m7: "min7", m7b5: "m7b5", dim7: "dim7" });
  ["mMaj7", "maj7sharp5", "dom7sharp5", "dom7flat5", null, "__proto__"].forEach((q) => assert.equal(M.typeForQuality(q), null, String(q)));
  Object.values(M.QUALITY_TO_TYPE).forEach((id) => assert.ok(w.ChordShapes.type(id), id + " is a ChordShapes type"));
  const rast = M.scaleChips({ rootPc: 2, acc: "sharp", offsets: [0, 2, 4, 5, 7, 9, 11], name: "Rast" });
  assert.deepEqual(clone(rast.triads.map((c) => c.label)), ["I D", "ii Em", "iii F♯m", "IV G", "V A", "vi Bm", "vii° C♯°"]);
  assert.deepEqual(clone(rast.triads.map((c) => c.type)), ["maj", "min", "min", "maj", "maj", "min", "dim"]);
  assert.equal(rast.sevenths[1].type, "min7");
  assert.equal(rast.triads[2].acc, "sharp");
  // Harmonic minor's i(maj7) has no grip type here: skipped, not mislabelled.
  const hm = M.scaleChips({ rootPc: 9, acc: "sharp", offsets: [0, 2, 3, 5, 7, 8, 11], name: "Harmonic minor" });
  assert.ok(!hm.sevenths.some((c) => /^i/.test(c.roman) && c.roman.indexOf("maj7") >= 0 && c.rootPc === 9));
  assert.deepEqual(clone(M.scaleChips(null)), { triads: [], sevenths: [] });
});

test("teacher lines render from the data shape and stay empty when there is none", () => {
  assert.deepEqual(clone(M.teacherLines("no_such_scale", 2, "sharp")), [], "an empty set renders nothing");
  const fx = load([], (win) => {
    const cp = win.ChordPractice;
    win.ChordPractice = Object.assign({}, cp, {
      forScale: (id) => (id === "kiourdi" ? [{ teacher: "zotos", source: "sarakatsianos2011",
        chords: [{ semis: 0, type: "min" }, { semis: 10, type: "maj" }, { semis: 5, type: "min", alt: "five" }],
        cadence: [{ semis: 8, type: "min" }, { semis: 10, type: "maj" }], note: "One chord a bar." }] : [])
    });
  });
  const lines = fx.ChordsModel.teacherLines("kiourdi", 2, "flat");
  assert.equal(lines.length, 1);
  assert.equal(lines[0].teacher, "Christos Zotos");
  assert.deepEqual(clone(lines[0].chords.map((c) => c.label)), ["Dm", "C", "Gm"]);
  assert.equal(lines[0].chords[2].alt.label, "G5");
  assert.equal(lines[0].cadence, "Cadence: B♭m to C");
  assert.equal(lines[0].source, "sarakatsianos2011");
  assert.equal(lines[0].note, "One chord a bar.");
  // Chord roots are named from the scale degree, as the theses print them.
  assert.equal(M.degreeName(0, "sharp", 1), "D♭", "the flat 2nd of C");
  assert.equal(M.degreeName(0, "sharp", 10), "B♭");
  assert.equal(M.degreeName(2, "sharp", 1), "E♭");
  assert.equal(M.degreeName(2, "flat", 11), "C♯", "the leading note of D");
  assert.equal(M.degreeName(2, "flat", 6), "G♯", "the raised 4th of D");
  assert.equal(M.degreeName(9, "sharp", 3), "C");
  assert.match(M.degreeName(6, "sharp", 11), /^[A-G][♯♭]?$/, "never a double sharp or flat");
});

test("the neck window, the markers and the chord box", () => {
  const d = setup(LAOUTO, 2, "maj");
  assert.deepEqual(clone(M.fretWindow(LAOUTO, d.grip("2-2-4-0"))), { from: 0, to: 12 });
  // Narrow screens: seven frets around the hand, the nut kept for open courses.
  assert.deepEqual(clone(M.fretWindow(LAOUTO, d.grip("2-2-4-0"), true)), { from: 0, to: 6 });
  assert.deepEqual(clone(M.fretWindow(LAOUTO, { lowFret: 9, highFret: 12, opens: 0 }, true)), { from: 8, to: 14 });
  assert.deepEqual(clone(M.fretWindow(LAOUTO, { lowFret: 9, highFret: 11, opens: 2 }, true)), { from: 0, to: 11 });
  assert.deepEqual(clone(M.fretWindow(LAOUTO, null, true)), { from: 0, to: 6 });
  const high = d.list.find((g) => g.highFret > 12 && g.opens === 0);
  if (high) {
    const win = M.fretWindow(LAOUTO, high);
    assert.ok(win.from <= high.lowFret && win.to >= high.highFret && win.to <= LAOUTO.frets);
  }
  const marks = M.neckMarks(LAOUTO, d.grip("x-2-4-5") || d.grip("2-2-4-5"), d.info, "tones", 0, 12);
  const on = marks.items.filter((i) => i.kind !== "dim");
  assert.ok(on.every((i) => ["root", "third", "fifth"].includes(i.role)));
  assert.ok(marks.items.some((i) => i.kind === "dim"), "the chord's other places are faint dots");
  const open = M.neckMarks(LAOUTO, d.grip("2-2-4-0"), d.info, "notes", 0, 12).items.find((i) => i.f === 0 && i.kind === "open");
  assert.equal(open.label, "A", "an open course is its own marker, labelled");
  const muted = M.neckMarks(LAOUTO, d.grip("x-7-4-0"), d.info, "tones", 0, 12);
  assert.deepEqual(clone(muted.mutes), [{ s: 0, f: 0 }], "a course that is not played gets × at the nut");
  const svg = M.boxSvg(LAOUTO, d.grip("2-2-4-0"), {});
  assert.match(svg, /class="cx-box-nut"/, "a grip at the nut draws the nut");
  assert.equal((svg.match(/class="cx-dot"/g) || []).length, 3, "three fretted notes");
  assert.equal((svg.match(/class="cx-box-open"/g) || []).length, 1, "one open course");
  const up = d.list.find((g) => g.lowFret >= 6 && g.opens === 0);
  assert.match(M.boxSvg(LAOUTO, up, {}), new RegExp('class="cx-box-num"[^>]*>' + up.lowFret + "<"), "up the neck the first fret is numbered");
  const barred = setup(LAOUTO, 0, "min").grip("3-5-5-3");
  if (barred && barred.barre) assert.match(M.boxSvg(LAOUTO, barred, {}), /class="cx-box-barre"/);
  assert.doesNotMatch(svg, /#[0-9a-fA-F]{3,8}\b|rgba?\(/, "the box draws with classes");
});

test("strum goes in course order; arpeggiate starts on the lowest sounding note", () => {
  const d = setup(LAOUTO, 2, "maj");
  const grip = d.grip("2-2-4-0");
  assert.deepEqual(clone(M.strumNotes(grip).map((n) => n.stringIndex)), [0, 1, 2, 3]);
  const arp = M.arpNotes(grip);
  assert.equal(arp[0].stringIndex, 1, "the G course sounds lowest");
  assert.ok(arp.every((n, i) => !i || arp[i - 1].midi <= n.midi));
  const calls = [];
  const audio = { playChord: (notes, style) => calls.push({ kind: "chord", style, n: notes.length }), playSequence: (notes, sp) => calls.push({ kind: "seq", sp, first: notes[0].midi }) };
  M.play(audio, grip, "strum");
  M.play(audio, grip, "arp");
  assert.deepEqual(clone(calls), [{ kind: "chord", style: "strum", n: 4 }, { kind: "seq", sp: 0.22, first: 45 }]);
  assert.equal(M.play(null, grip, "strum"), null);
  // Through the real engine the laouto octave courses sound both strings,
  // so the octave sentence is true on Strum and Arpeggiate alike.
  const engine = load(["js/theory.js", "js/audio.js"]);
  engine.Tuning.set("laouto4");
  const notes = engine.ChordsModel.strumNotes(engine.ChordsModel.gripsFor(engine.Tuning.current(), engine.ChordsModel.cleanPrefs({ root: 2 })).find((g) => g.id === "2-2-4-0"));
  assert.deepEqual(clone(notes.map((n) => engine.AudioEngine.courseLayers(n, "laouto").length)), [2, 2, 2, 1]);
});

test("the stored chord state round-trips through the profile store", () => {
  const win = load(["js/profiles.js"]);
  const memory = new Map();
  const storage = { getItem: (k) => memory.get(k) || null, setItem: (k, v) => memory.set(k, v) };
  let n = 0;
  const store = win.PlayerProfiles.createStore(storage, { id: () => "p" + (++n), now: () => "2026-12-09T00:00:00.000Z" });
  store.bootstrap();
  store.updatePreferences({ chords: { root: 9, acc: "sharp", type: "dom7", grip: "x-2-5-4", labels: "notes", sound: false, junk: 1 } });
  store.updatePreferences({ bpm: 90 });
  const again = win.PlayerProfiles.createStore(storage, { id: () => "q" + (++n) });
  again.bootstrap();
  const saved = again.list().find((p) => p.id === "p1").preferences.chords;
  assert.equal(saved.type, "dom7");
  assert.equal(saved.grip, "x-2-5-4");
  assert.equal(saved.labels, "notes");
  assert.equal(saved.sound, false);
  assert.equal(saved.junk, undefined, "unknown fields are dropped");
  assert.equal(again.create("Alex").preferences.chords, null);
  assert.equal(win.PlayerProfiles.cleanPreferences({ chords: { type: "banjo" } }).chords.type, "maj");
});

test("the Chords view is registered everywhere a view is", () => {
  const html = read("index.html");
  const app = read("js/app.js");
  const neck = html.slice(html.indexOf('id="navGroup-neck"'), html.indexOf("</div>", html.indexOf('id="navGroup-neck"')));
  assert.match(neck, /<button data-nav="explore">Fretboard<\/button>\s*<button data-nav="chords">Chords<\/button>/, "Chords is second under Learn the neck");
  assert.match(html, /id="panelChords"/);
  assert.match(app, /NAV_DEFAULT_VIEW = \{[^}]*chords: "chords"/);
  assert.match(app, /VIEW_NAV = \{[^}]*chords: "chords"/);
  assert.match(app, /chords: "Chords"/);
  assert.match(app, /chords: \{\s*transport: false/);
  assert.match(app, /"panelChords"/);
  assert.match(app, /\/\^#chords\/\.test\(location\.hash\)/, "a Chords link opens the page");
  const win = load(["js/profiles.js", "js/page-guides.js"]);
  assert.ok(win.PlayerProfiles.VIEWS.includes("chords"));
  assert.equal(win.PlayerProfiles.cleanPreferences({ view: "chords" }).view, "chords");
  const guide = win.PageGuides.resolve({ view: "chords" });
  assert.equal(guide.key, "chords");
  assert.equal(guide.steps.length, 3);
  assert.ok(guide.notes.some((n) => /Zotos/.test(n) && /Grigoriadis/.test(n)), "the disagreement about the 3rd names the teachers");
  assert.ok(guide.terms.some(([term, text]) => term === "Bass note" && /G course/.test(text)));
  assert.equal(win.PageGuides.selfTest().ok, true);
  // Coach: both pages can be a destination, in the browser and on the server.
  const coach = read("js/coach.js");
  assert.match(coach, /const VIEWS = \[[^\]]*"explore", "chords"/);
  assert.ok(SERVER_VIEWS.includes("explore") && SERVER_VIEWS.includes("chords"));
  assert.deepEqual(action({ kind: "navigate", view: "chords" }), { kind: "navigate", view: "chords" });
  assert.deepEqual(action({ kind: "navigate", view: "explore" }), { kind: "navigate", view: "explore" });
  ["js/chord-shapes.js", "js/chord-practice.js", "js/chords-page.js"].forEach((file) => {
    assert.match(html, new RegExp(`<script src="${file}\\?v=\\d+"></script>`));
    assert.match(read("sw.js"), new RegExp(`"\\./${file}\\?v=\\d+"`));
    assert.match(read("package.json"), new RegExp(`node --check ${file}`));
  });
  assert.ok(html.indexOf('src="js/chords-page.js') > html.indexOf('src="js/explorer.js') && html.indexOf('src="js/chords-page.js') < html.indexOf('src="js/app.js'));
  // The current chord tile under the Fretboard neck opens this page, in the
  // scale, on that degree, through the host ("Grips and inversions").
  assert.match(read("js/explorer.js"), /data-pg-grips/);
  assert.match(read("js/explorer.js"), /host\.openChords\(\{ mode: "scale", degree:/);
});

test("no colour literals and no em dashes in the new page", () => {
  const src = read("js/chords-page.js");
  assert.doesNotMatch(src, /#[0-9a-fA-F]{6}\b|rgba?\(/, "the page draws with CSS classes");
  assert.doesNotMatch(src, /—/, "no em dashes in player copy");
  const guide = read("js/page-guides.js");
  const chordsGuide = guide.slice(guide.indexOf("    chords: {"), guide.indexOf("    cycle: {"));
  assert.ok(chordsGuide.length > 100);
  assert.doesNotMatch(chordsGuide, /—/);
  const css = read("css/styles.css");
  const block = css.slice(css.indexOf("Chords page (view \"chords\")"), css.indexOf("Quieter pages (package D)"));
  assert.ok(block.length > 100);
  assert.doesNotMatch(block, /#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  assert.match(block, /\.cx-cell-on \{ background: var\(--accent-subtle\); \}/, "the selected cell uses the accent's subtle fill");
});

// ---- Chords by number (second pass) --------------------------------------------
const SL = w.ScaleLibrary;
const eq = (a, b, m) => assert.deepEqual(clone(a), b, m);
const scaleOf = (id, rootPc, acc) => ({ rootPc, acc, offsets: Array.from(SL.get(id).offsets), name: SL.get(id).name, base: id, id });
const tilesOf = (id, rootPc, acc, depth, lao = true) => M.tiles(M.ladderFor(scaleOf(id, rootPc, acc), lao), depth);

test("laouto D Hijaz at Chord depth: Zotos's row, his main chords, the cadence and Mystakidis's extra", () => {
  const list = tilesOf("hijaz", 2, "flat", "chord");
  const steps = list.filter((t) => !t.extra);
  eq(steps.map((t) => t.roman), ["I", "♭ii°7", "iii°", "iv", "v°", "♭VI+", "♭vii"]);
  assert.ok(steps.every((t) => t.from === "teacher" && t.who === "zotos" && !/Zotos/.test(t.line)), "the lead teacher is not repeated on tiles");
  assert.equal(M.leadLine(M.ladderFor(scaleOf("hijaz", 2, "flat"), true)), "Chords: Christos Zotos");
  eq(steps.filter((t) => t.main).map((t) => t.roman), ["I", "♭ii°7", "iv", "♭vii"]);
  const extra = list.find((t) => t.extra);
  assert.equal(extra.symbol, "E♭");
  assert.equal(extra.line, "Mystakidis");
  assert.equal(M.cadenceLine(M.ladderFor(scaleOf("hijaz", 2, "flat"), true)), "Cadence: ♭vii to I (Cm to D)");
  assert.equal(M.tileFor(list, "x0"), extra);
  assert.equal(M.tileFor(list, "s99"), list[0], "an unknown key falls back to the first degree");
});

test("C minor pentatonic: Zotos on the laouto under either name, the scale's own notes on guitar", () => {
  for (const id of ["epirus_penta_minor", "minor_pentatonic"]) {
    const list = tilesOf(id, 0, "flat", "chord");
    const steps = list.filter((t) => !t.extra);
    eq(steps.map((t) => t.symbol), ["Cm7", "E♭", "Fm", "Gm", "B♭"], id);
    eq(steps.filter((t) => t.main).map((t) => t.symbol), ["Cm7", "B♭"], id);
    assert.match(steps[2].line, /adds A♭$/);
    assert.match(steps[3].line, /adds D$/);
    assert.match(steps[4].line, /adds D$/);
    assert.ok(list.some((t) => t.extra && t.symbol === "G" && t.who === "zotos" && t.why === "cadence"), id);
  }
  const gtr = tilesOf("minor_pentatonic", 0, "flat", "chord", false);
  eq(gtr.map((t) => t.symbol + (t.type === "root" ? " root" : "")), ["Cm", "E♭", "F5", "G root", "B♭5"]);
  assert.ok(gtr.every((t) => !t.who && !t.extra), "no teacher named off the laouto");
  assert.equal(gtr[3].line, "Root only", "a degree with no chord says so");
  assert.equal(M.cadenceLine(M.ladderFor(scaleOf("minor_pentatonic", 0, "flat"), false)), "");
});

test("the miroloi: Root depth offered and cited, the tonic Main, Parakalamos's chord an extra", () => {
  const list = tilesOf("miroloi", 0, "sharp", "root");
  assert.ok(list[0].main && list[0].type === "root");
  const extra = list.find((t) => t.extra);
  assert.equal(extra.symbol, "B♭");
  assert.match(extra.line, /^Parakalamos · /, "short enough for a phone tile");
  // At Chord depth the sources give C, D5, F5, G5 and A only.
  eq(tilesOf("miroloi", 0, "sharp", "chord").filter((t) => !t.extra).map((t) => t.symbol), ["C", "D5", "F5", "G5", "A"]);
  const offer = M.depthOffer("chord", "miroloi", true);
  assert.equal(offer.depth, "root");
  assert.equal(M.depthOffer("root", "miroloi", true), null);
  assert.equal(M.depthOffer("chord", "miroloi", false), null, "no teaching offer off the laouto");
  const atRoot = M.depthLine("root", "miroloi", true);
  assert.equal(atRoot.source, "papageorgiou2020");
  assert.equal(M.shortCite(atRoot.source), "Papageorgiou 2020");
});

test("the depth line: one source on the laouto, a plain description elsewhere", () => {
  assert.equal(M.depthLine("root", "rast", true).who, "Older players");
  assert.equal(M.depthLine("five", "rast", true).who, "Dimitris Mystakidis");
  assert.equal(M.depthLine("chord", "rast", true).who, "Christos Zotos");
  M.DEPTHS.forEach((d) => {
    const plain = M.depthLine(d, "rast", false);
    assert.equal(plain.source, null);
    assert.equal(plain.who, "");
    assert.doesNotMatch(plain.says, /Zotos|Mystakidis|teach/);
  });
  assert.equal(M.shortCite("sarakatsianos2011"), "Sarakatsianos 2011");
  assert.equal(M.shortCite("nope"), "");
  assert.equal(M.teacherShort("zotos"), "Zotos");
  assert.equal(M.teacherShort("ison"), "Older players");
});

test("A Neveser: Am and E main, cadence E to Am", () => {
  const L = M.ladderFor(scaleOf("neveser", 9, "sharp"), true);
  const list = M.tiles(L, "chord");
  eq(list.filter((t) => t.main).map((t) => t.symbol), ["Am", "E"]);
  assert.equal(M.cadenceLine(L), "Cadence: V to i (E to Am)");
});

test("tile lines say where each chord comes from at every depth", () => {
  const rast = tilesOf("rast", 2, "sharp", "seventh", false);
  assert.ok(rast.every((t) => t.line === "" || /^adds/.test(t.line)), "no source line off the laouto");
  assert.equal(M.leadLine(M.ladderFor(scaleOf("rast", 2, "sharp"), false)), "Chords from the scale's notes");
  assert.equal(M.leadLine(null), "");
  assert.ok(tilesOf("rast", 2, "sharp", "root").every((t) => t.line === "Root only"));
  const five = tilesOf("rast", 2, "sharp", "five");
  assert.equal(five[6].line, "Root and 5th · G♯ is not in the scale", "a 5th outside the scale is named");
  assert.match(tilesOf("epirus_penta_minor", 0, "flat", "chord")[2].line, /adds A♭$/, "at Chord depth a note outside the scale is added");
  const nikriz = tilesOf("nikriz", 2, "sharp", "chord");
  assert.equal(nikriz.find((t) => t.roman === "vi°7").line, "Same notes as ♭iii°7");
  const moustaar = tilesOf("moustaar", 2, "sharp", "chord");
  const written = moustaar.find((t) => t.roman === "♯ii°7");
  assert.equal(written.symbol, "D°7", "a chord written from another root keeps its own symbol");
  assert.equal(moustaar.find((t) => t.roman === "♯iv°7").line, "Same notes as ♯ii°7");
  assert.equal(M.taughtLine(M.ladderFor(scaleOf("minor_pentatonic", 0, "flat"), true), "minor_pentatonic"), "Zotos teaches these notes as " + SL.get("epirus_penta_minor").name + ".");
  assert.equal(M.taughtLine(M.ladderFor(scaleOf("hijaz", 2, "flat"), true), "hijaz"), "");
  const fell = tilesOf("natural_minor", 9, "sharp", "seventh")[3];
  assert.equal(fell.line, "No 7th · adds F♯", "Zotos's major IV in A minor keeps its F♯");
  eq(M.tiles(null, "chord"), []);
});

test("the family grid: main chords first, best grip per part of the neck, bass filter", () => {
  const list = tilesOf("rast", 2, "sharp", "chord");
  eq(M.familyOrder(list).map((t) => t.roman), ["I", "ii", "IV", "V", "iii", "vi", "vii°"]);
  const rows = M.familyGrid(LAOUTO, list, { barre: false, reach: "all", bass: "any" });
  assert.equal(rows.length, 7);
  for (const row of rows.slice(0, 4)) {
    eq(clone(row.cells.map((c) => c.zone)), ["open", "low", "mid", "upper"]);
    row.cells.forEach((c) => assert.ok(c.grip, row.tile.roman + " has a grip in " + c.zone));
  }
  const rooted = M.familyGrid(LAOUTO, list, { bass: "root" });
  rooted.forEach((row) => row.cells.forEach((c) => { if (c.grip) assert.equal(c.grip.bass.role, "R"); }));
  const thirds = M.familyGrid(LAOUTO, list, { bass: "third" });
  thirds.forEach((row) => row.cells.forEach((c) => { if (c.grip) assert.equal(w.ChordShapes.ROLE[c.grip.bass.role].degree, 3); }));
  // A printed grip wins its cell.
  const printed = M.familyGrid(LAOUTO, list, {}, (tile, g) => !!M.printedSource("laouto4", tile.rootPc, tile.type, g.id));
  assert.equal(printed[0].cells[0].grip.id, "2-2-4-0", "the printed open D");
  // Arrow keys: across a row, then down to the nearest part of the neck with a grip.
  eq(clone(M.stepFamily(rows, 0, 0, 0, 1)), { r: 0, c: 1 });
  eq(clone(M.stepFamily(rows, 0, 0, 1, 0)), { r: 1, c: 0 });
  assert.equal(M.stepFamily(rows, 0, 0, -1, 0), null);
  assert.ok(M.bassFits({ bass: { role: "5" } }, "fifth") && !M.bassFits({ bass: { role: "R" } }, "third"));
});

test("the root alone: the lowest sounding place, and the sentence says which course to hit", () => {
  const d = setup(LAOUTO, 7, "root");
  const low = M.lowestGrip(d.list);
  assert.equal(low.id, "x-0-x-x", "open G course is the lowest G");
  assert.equal(M.sentence(LAOUTO, low, d.info, { lowest: low }), "Hit the G course open: G, the lowest G in reach.");
  const other = d.list.find((g) => g.id !== low.id && g.notes.length === 1);
  assert.match(M.sentence(LAOUTO, other, d.info, { lowest: low }), /^Hit the .+: G\. The lowest G in reach is the G course open\.$/);
  assert.equal(M.lowestGrip([]), null);
});

test("the scale button label, the scale list as groups and the related-scale slot", () => {
  assert.equal(M.scaleLabel(scaleOf("hijaz", 2, "flat")), "Hijaz · 1 ♭2 3 4 5 ♭6 ♭7");
  assert.equal(M.scaleLabel(null), "No scale");
  const groups = M.scaleGroups(SL.SCALES, [{ id: "s1", name: "Mine", offsets: [0, 2, 4] }]);
  eq(groups.map((g) => g.label), ["Greek dromoi", "Epirus", "Western", "My scales"]);
  assert.ok(groups.every((g) => typeof g.id === "string" && typeof g.hint === "string" && g.scales.length));
  assert.equal(groups[3].scales[0].id, "my:s1");
  assert.equal(M.scaleGroups(SL.SCALES, []).length, 3);
  eq(M.relatedScales("hijaz"), []);
});

test("scale search folds accents and reads formulas", () => {
  const X = w.ExplorerModel;
  const ids = (q) => X.searchScales(SL.SCALES, q).map((s) => s.id);
  ["miroloi", "Μοιρολόι", "μοιρολοι", "ΜΟΙΡΟΛΟΙ", "1 2 4 5 6"].forEach((q) => assert.ok(ids(q).includes("miroloi"), q));
  assert.ok(ids("1 b3 4 5 b7").includes("minor_pentatonic"));
  assert.ok(ids("1 b3 4 5 b7").includes("epirus_penta_minor"));
});

test("the default grip is low on the neck whatever its bass, a printed grip first", () => {
  const open = (tuning, rootPc, type) => {
    const d = setup(tuning, rootPc, type);
    return M.bestGrip(d.list, (g) => !!M.printedSource(tuning.id, rootPc, type, g.id));
  };
  // D Rast ii, D Hijaz ♭ii°7, C Pogoni i7: the low grips the review found.
  assert.equal(open(LAOUTO, 4, "min").id, "4-0-2-2", "Em");
  assert.equal(open(LAOUTO, 3, "dim7").id, "3-5-4-0", "E♭°7");
  const cm7 = open(LAOUTO, 0, "min7");
  assert.ok(cm7.highFret <= 5 && cm7.id !== "0-8-8-10", "Cm7 opens low, at " + cm7.id);
  // A Rast V: E major low on the neck, not 8-9-9-7.
  const e = open(LAOUTO, 4, "maj");
  assert.ok(e.highFret <= 4, "E major opens at " + e.id);
  // Guitar keeps the root-in-the-bass default.
  const gc = setup(GUITAR, 0, "maj");
  assert.equal(M.defaultGrip(M.matrix(gc.list, "maj", () => false)).id, "x-3-2-0-1-0", "guitar C");
  assert.ok(open(BOUZOUKI, 2, "maj").highFret <= 4, "bouzouki D low");
  assert.equal(M.bestGrip([]), null);
});

test("a chord saved before modes keeps its chord; nothing saved opens on the scale", () => {
  const old = M.cleanPrefs({ v: 1, root: 4, type: "min", acc: "flat", grip: "0-2-2-x" });
  eq([old.mode, old.root, old.type, old.acc, old.grip], ["chord", 4, "min", "flat", "0-2-2-x"]);
  assert.equal(M.cleanPrefs(null).mode, "scale");
  assert.equal(M.cleanPrefs({}).mode, "scale");
  assert.equal(M.cleanPrefs({ mode: "scale", root: 4 }).mode, "scale");
});

test("only a scale-mode link with a library scale moves the key and scale", () => {
  const ids = w.Tuning.TUNINGS.map((t) => t.id);
  const calls = [];
  const spy = { setKey: (k) => calls.push(["key", k]), setScale: (id) => calls.push(["scale", id]), setScaleAcc: (a) => calls.push(["acc", a]) };
  // An Any chord link, even one that names a scale, touches nothing.
  const c = M.decodeHash("#chords?i=laouto4&r=2&t=maj&m=c&s=hijaz&k=2", ids);
  assert.equal(c.scale, null);
  assert.equal(M.applyLinkScale(c, spy), false);
  assert.equal(calls.length, 0);
  // Library scale: round trip, key and scale applied.
  const st = M.cleanPrefs({ mode: "scale", root: 2, type: "maj", degree: "s0" });
  const lib = M.decodeHash(M.encodeHash(st, "laouto4", { id: "hijaz", rootPc: 2, acc: "sharp" }), ids);
  assert.equal(M.applyLinkScale(lib, spy), true);
  eq(calls, [["key", 2], ["scale", "hijaz"], ["acc", "sharp"]]);
  // A saved scale: the link becomes a chord link with the chord's own root, type and grip.
  const mine = M.cleanPrefs({ mode: "scale", root: 9, type: "min", grip: "2-2-0-0", degree: "s3" });
  const hash = M.encodeHash(mine, "laouto4", null);
  assert.match(hash, /&m=c&/);
  assert.doesNotMatch(hash, /&s=|&k=/);
  const opened = M.applyShared(M.defaults(), M.decodeHash(hash, ids));
  eq([opened.mode, opened.root, opened.type, opened.grip], ["chord", 9, "min", "2-2-0-0"]);
  // G flat stays G flat.
  const gb = M.decodeHash(M.encodeHash(st, "laouto4", { id: "hijaz", rootPc: 6, acc: "flat" }), ids);
  eq(gb.scale, { id: "hijaz", key: 6, acc: "flat" });
});

test("tiles have spoken names a screen reader can say", () => {
  assert.equal(M.numeralWords("♭ii°7", "dim7"), "flat 2, diminished 7th");
  assert.equal(M.numeralWords("♭VI+", "aug"), "flat 6, augmented");
  assert.equal(M.numeralWords("♯iv°7", "dim7"), "sharp 4, diminished 7th");
  assert.equal(M.numeralWords("V5", "five"), "5, root and 5th");
  assert.equal(M.numeralWords("I", "maj"), "1, major");
  const hijaz = tilesOf("hijaz", 2, "flat", "chord").map(M.tileSpoken);
  hijaz.forEach((name) => { assert.doesNotMatch(name, /[♭♯°+]| ,|^ |  /, name); });
  assert.match(hijaz[0], /^1, major, D major, main chord$/);
  assert.match(hijaz[1], /^flat 2, diminished 7th, /);
  assert.match(hijaz[5], /^flat 6, augmented, /);
  const miroloi = tilesOf("miroloi", 0, "flat", "chord").map(M.tileSpoken);
  miroloi.forEach((name) => assert.doesNotMatch(name, /[♭♯°+·]| ,|  /, name));
  assert.match(miroloi[1], /^2, root and 5th, /);
  assert.equal(miroloi[5], "flat 7, major, B flat major, Parakalamos, adds B flat");
});

test("grip search is cached by what it reads, and bounded", () => {
  M.clearGripCache();
  const st = M.cleanPrefs({ root: 2, type: "maj" });
  const a = M.gripsFor(LAOUTO, st);
  assert.equal(M.gripsFor(LAOUTO, M.cleanPrefs({ root: 2, type: "maj", grid: "family", depth: "root" })), a, "same search, same list");
  assert.notEqual(M.gripsFor(LAOUTO, M.cleanPrefs({ root: 2, type: "maj", barre: true })), a, "barre is part of the key");
  assert.notEqual(M.gripsFor(GUITAR, st), a, "the instrument is part of the key");
  for (let r = 0; r < 12; r++) for (const type of ["maj", "min", "dim", "aug", "dom7", "min7", "maj7", "five", "root", "sus4", "sus2", "six", "min6", "m7b5", "dim7", "aug"]) {
    M.gripsFor(BOUZOUKI, M.cleanPrefs({ root: r, type }));
    M.gripsFor(GUITAR, M.cleanPrefs({ root: r, type }));
  }
  assert.ok(M.gripCacheSize() <= M.GRIP_CACHE_MAX);
  M.clearGripCache();
  assert.equal(M.gripCacheSize(), 0);
});

test("the Bass control has short labels for a very narrow page, full names spoken", () => {
  const src = read("js/chords-page.js");
  assert.match(src, /BASS_BRIEF = \{ any: "Any", root: "Root", third: "3rd", fifth: "5th" \}/);
  assert.match(src, /aria-label="\$\{esc\(labels\[v\]\)\}"><span class="cx-long">/);
  const css = read("css/styles.css");
  assert.match(css, /@container cxpage \(max-width: 360px\) \{\s*\.cx-bass \.cx-long \{ display: none; \}/);
  assert.doesNotMatch(css, /\.cx-tiles \{ grid-template-columns: repeat\(auto-fill, minmax\(76px, 1fr\)\); \}/, "the dead phone rule is gone");
});

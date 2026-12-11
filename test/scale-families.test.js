import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");

function load(files) {
  const window = {};
  const context = vm.createContext({ console, window });
  for (const file of files) vm.runInContext(read(file), context, { filename: file });
  return window;
}
const win = load(["js/tuning.js", "js/scale-library.js", "js/chord-shapes.js", "js/chord-practice.js", "js/scale-families.js"]);
const SF = win.ScaleFamilies;
const SL = win.ScaleLibrary;
const CP = win.ChordPractice;
const notes = (id) => Array.from(SL.get(id).offsets).join(" ");
const flows = (id) => Array.from(SF.flowsFrom(id));

test("the dromoi as Zotos names them point at library scales with his notes", () => {
  const expected = {
    tsargiah: "0 2 4 5 7 9 11", rast: "0 2 4 5 7 9 11", segiah: "0 3 4 5 7 9 11", houzam: "0 3 4 5 7 8 11",
    moustaar: "0 3 4 6 7 9 11", hijaz: "0 1 4 5 7 8 10", hijazkar: "0 1 4 5 7 8 11", evic: "0 1 4 6 7 8 11",
    ousak: "0 2 3 5 7 9 10", kiourdi: "0 1 3 5 7 8 10", katsigiar: "0 2 3 5 6 9 10",
    niavent: "0 2 3 5 7 8 11", neveser: "0 2 3 6 7 8 11", sabah: "0 2 3 4 7 8 10"
  };
  assert.deepEqual(Object.keys(SF.ZOTOS).sort(), Object.keys(expected).concat("nikriz").sort());
  const seen = new Set();
  for (const name of Object.keys(SF.ZOTOS)) {
    for (const id of SF.ZOTOS[name].ids) {
      assert.ok(SL.get(id), id + " is a library scale");
      assert.ok(!seen.has(id), id + " carries one name");
      seen.add(id);
      if (expected[name]) assert.equal(notes(id), expected[name], name + " as " + id);
      assert.equal(SF.zotosName(id), name);
    }
  }
  // His Nikriz rises with a natural 7th and comes down with a flat one. The
  // library keeps the flat 7th and shows the natural one as an extra note.
  assert.equal(notes("nikriz"), "0 2 3 6 7 9 10");
  assert.equal(SF.zotosName("dorian"), null, "a Western name for the same notes carries no dromos");
  assert.equal(SF.zotosName("__proto__"), null);
  assert.equal(SF.zotosName(7), null);
});

test("Zotos's five families hold every dromos he teaches once; Sabah stands alone", () => {
  assert.deepEqual(Array.from(SF.FAMILIES, (x) => x.id), ["rast", "segiah", "hijaz", "ousak", "nikriz"]);
  const members = Array.from(SF.FAMILIES).flatMap((x) => Array.from(x.members));
  assert.equal(new Set(members).size, members.length);
  assert.deepEqual(members.concat("sabah").sort(), Object.keys(SF.ZOTOS).sort());
  for (const x of SF.FAMILIES) {
    assert.ok(CP.SOURCES[x.src], x.id + " cites a listed source");
    assert.match(x.page, /^\d/);
    for (const text of [x.says, x.kept]) {
      assert.ok(text.length > 0 && text.length <= 200, x.id);
      assert.doesNotMatch(text, /—/);
    }
  }
  assert.equal(SF.familyOf("neveser").id, "nikriz");
  assert.equal(SF.familyOf("niavent_neveser").id, "nikriz");
  assert.equal(SF.familyOf("harmonic_minor").id, "nikriz");
  assert.equal(SF.familyOf("matzore").id, "rast");
  assert.equal(SF.familyOf("sabah"), null);
  assert.equal(SF.familyOf("ionian"), null);
  assert.match(SF.alone("sabah").says, /alone/);
  assert.match(SF.alone("miroloi").says, /outside the families/);
  assert.equal(SF.alone("rast"), null);
  assert.deepEqual(Array.from(SF.siblings("nikriz"), (s) => s.id), ["niavent_minor", "neveser"]);
  assert.deepEqual(Array.from(SF.siblings("ionian")), []);
});

test("the stated differences inside a family are what the notes show", () => {
  const moved = (a, b) => Array.from(SF.changes(SL.get(a), SL.get(b)), (c) => c.from + ">" + c.to);
  // Niavent and Neveser differ only on the 4th.
  assert.deepEqual(moved("niavent_minor", "neveser"), ["5>6"]);
  assert.deepEqual(moved("neveser", "niavent_minor"), ["6>5"]);
  // Nikriz and Neveser: the 6th, and the 7th as Nikriz comes down.
  assert.deepEqual(moved("nikriz", "neveser"), ["9>8", "10>11"]);
  // Nikriz and Niavent: the 4th and the 6th, and the 7th coming down.
  assert.deepEqual(moved("nikriz", "niavent_minor"), ["6>5", "9>8", "10>11"]);
  // Hijaz and Hijazkar: the 7th. Hijazkar and Evic: the 4th.
  assert.deepEqual(moved("hijaz", "hijazkar"), ["10>11"]);
  assert.deepEqual(moved("hijazkar", "evic"), ["5>6"]);
  // Segiah and Houzam: the 6th. Segiah and Moustaar: the 4th.
  assert.deepEqual(moved("segiah_forum", "houzam_forum"), ["9>8"]);
  assert.deepEqual(moved("segiah_forum", "moustaar"), ["5>6"]);
  // Tsargiah and Rast: no note differs on a fretted instrument.
  assert.deepEqual(moved("matzore", "rast"), []);
  // Ousak and Kiourdi: the 2nd and the 6th.
  assert.deepEqual(moved("ousak_zotos", "ousak"), ["2>1", "9>8"]);
});

test("every flow joins two of his dromoi, lands on a note of the first, and names its page", () => {
  assert.ok(SF.FLOWS.length >= 40);
  const key = new Set();
  for (const x of SF.FLOWS) {
    assert.ok(SF.ZOTOS[x.from] && SF.ZOTOS[x.to], x.from + " to " + x.to);
    assert.ok(Number.isInteger(x.at) && x.at >= 0 && x.at < 12);
    assert.ok(["whole", "tetrachord", "pentachord"].includes(x.part));
    assert.ok(["taximi", "rule", "tune"].includes(x.seen));
    assert.ok(CP.SOURCES[x.src]);
    assert.match(x.page, /^\d+(-\d+)?(, \d+(-\d+)?)*$/);
    assert.ok(x.where.length > 0 && x.where.length <= 90, x.where);
    assert.doesNotMatch(x.where, /—/);
    assert.ok(!(x.from === x.to && x.at === 0), "a flow goes somewhere");
    const k = [x.from, x.to, x.at, x.seen].join("|");
    assert.ok(!key.has(k), "listed once: " + k);
    key.add(k);
    // The new tonic is a note the first dromos plays, going up or coming down.
    const here = SL.get(SF.ZOTOS[x.from].ids[0]);
    // A move marked `altered` is the other case: he changes a note to make room for it.
    assert.equal(SF.tones(here).has(x.at), !x.altered, `${x.from} has a note ${x.at} semitones up for ${x.to}`);
  }
});

test("Nikriz, Neveser and Niavent: the moves his taximia make, and the one they never make", () => {
  const same = (id) => flows(id).filter((x) => x.at === 0).map((x) => x.zotos).sort();
  assert.deepEqual(same("nikriz"), ["neveser", "niavent"]);
  assert.deepEqual(same("neveser"), ["niavent", "nikriz"]);
  // His Niavent taximi reaches Nikriz and never Neveser. Niavent to Neveser
  // is heard only inside the Neveser taximi, on the way home.
  assert.deepEqual(same("niavent_minor"), ["neveser", "nikriz"]);
  const home = flows("niavent_minor").find((x) => x.zotos === "neveser");
  assert.match(home.where, /^Neveser taximi/);
  assert.match(SF.FAMILIES.find((x) => x.id === "nikriz").kept, /Niavent taximi never reaches Neveser/);
  // Pestegiar: Segiah on the raised 4th of Sabah, and back.
  const pest = flows("sabah").find((x) => x.zotos === "segiah");
  assert.equal(pest.at, 5);
  assert.equal(pest.altered, true);
  assert.equal(Array.from(SF.flowsBack("sabah", pest.to, 5)).length, 1);
  const toNeveser = flows("nikriz").find((x) => x.zotos === "neveser");
  assert.equal(toNeveser.to, "neveser");
  assert.equal(toNeveser.relation, "on the same tonic");
  assert.equal(toNeveser.inFamily, true);
  assert.equal(toNeveser.seenLabel, "In his taximi");
  assert.deepEqual(Array.from(toNeveser.changes, (c) => c.from + ">" + c.to), ["9>8", "10>11"]);
  // And back.
  const back = Array.from(SF.flowsBack("nikriz", "neveser", 0));
  assert.equal(back.length, 1);
  assert.equal(back[0].to, "nikriz");
  // Under Mystakidis's name for the same notes the flows are the same.
  assert.deepEqual(flows("niavent_neveser").map((x) => x.to), flows("neveser").map((x) => x.to));
});

test("flows to another tonic say where it sits and how much of the dromos is heard", () => {
  const rast = flows("rast");
  const ousak = rast.find((x) => x.zotos === "ousak" && x.seen === "rule");
  assert.equal(ousak.at, 2);
  assert.equal(ousak.relation, "on the 2nd");
  assert.equal(ousak.to, "ousak_zotos");
  assert.deepEqual(Array.from(ousak.changes), [], "only same-tonic flows list changed notes");
  const hijaz = rast.find((x) => x.zotos === "hijaz");
  assert.equal(hijaz.partLabel, "its lower four notes");
  // From D Ousak the way back to C Rast: Rast is heard a tone below.
  const home = Array.from(SF.flowsBack("rast", "ousak_zotos", 2));
  assert.equal(home.length, 1);
  assert.equal(home[0].relation, "a tone below the tonic");
  assert.deepEqual(Array.from(SF.flowsBack("rast", "ousak_zotos", 7)), []);
  assert.deepEqual(flows("ionian"), []);
  assert.deepEqual(flows("nope"), []);
  assert.deepEqual(flows("miroloi"), [], "the pentatonics have no flows");
});

test("the lenses place every scale: once by family, once by colour", () => {
  assert.deepEqual(Array.from(SF.LENSES, (l) => l.id), ["family", "colour", "use"]);
  const all = Array.from(SL.SCALES, (s) => s.id).sort();
  for (const l of SF.LENSES) {
    const groups = Array.from(SF.lens(l.id));
    assert.ok(groups.length >= 4 && groups.length <= 10, l.id);
    const placed = groups.flatMap((g) => Array.from(g.scales));
    // By family and by colour a scale has one home; by use it may have several.
    if (l.id === "use") assert.deepEqual(Array.from(new Set(placed)).sort(), all, "use places every scale");
    else assert.deepEqual(placed.slice().sort(), all, l.id + " places every scale exactly once");
    for (const g of groups) if (g.src) assert.ok(CP.SOURCES[g.src], g.id + " cites a listed source");
    for (const g of groups) {
      assert.ok(g.label.length > 0 && g.label.length <= 40);
      assert.ok(g.hint.length <= 200);
      assert.doesNotMatch(g.label + g.hint, /—/);
      assert.ok(g.scales.length > 0);
    }
  }
  const family = Array.from(SF.lens("family"));
  assert.deepEqual(family.slice(0, 6).map((g) => g.label),
    ["Rast family", "Segiah family", "Hijaz family", "Ousak family", "Nikriz family", "Sabah"]);
  assert.deepEqual(Array.from(family[4].scales), ["nikriz", "niavent_minor", "harmonic_minor", "neveser", "niavent_neveser"]);
  assert.deepEqual(Array.from(SF.lens("nope")), []);
});

test("colour follows Zotos for his dromoi and the notes for the rest", () => {
  const c = (id) => SF.colour(id);
  // He lists these with the major dromoi although Segiah also has a minor 3rd above the tonic.
  for (const id of ["matzore", "rast", "segiah_forum", "houzam_forum", "moustaar", "hijaz", "hijazkar", "evic"]) assert.equal(c(id), "major", id);
  for (const id of ["ousak_zotos", "ousak", "karsigar", "nikriz", "niavent_minor", "neveser", "sabah"]) assert.equal(c(id), "minor", id);
  assert.equal(c("ionian"), "major");
  assert.equal(c("phrygian"), "minor");
  assert.equal(c("epirus_penta_minor"), "minor");
  assert.equal(c("miroloi"), "open");
  assert.equal(c("epirus_penta_major"), "open");
  assert.equal(c("whole_tone"), "other");
  assert.equal(c("diminished_hw"), "other");
  assert.equal(c("nope"), null);
  const groups = Array.from(SF.groupsOf("hijaz"), (g) => g.label);
  assert.deepEqual(groups, ["Hijaz family", "Major with a flat 2nd", "Mainland folk song", "Rebetiko and laiko"]);
});

test("where it is played: Epirus, the tunes Zotos names, and Tsitsanis's dromoi", () => {
  const use = Object.fromEntries(Array.from(SF.lens("use"), (g) => [g.id, Array.from(g.scales)]));
  assert.deepEqual(use["use-epirus"], ["epirus_penta_major", "miroloi", "epirus_penta_minor", "epirus_penta_minor_sharp4"]);
  // Mainland folk song is exactly the scales he names tunes for.
  for (const id of use["use-folk"]) assert.ok(CP.tunes(id).length > 0, id);
  assert.ok(use["use-folk"].includes("neveser") && use["use-folk"].includes("epirus_penta_minor"));
  assert.ok(!use["use-folk"].includes("minor_pentatonic"), "the Western name stays with the Western scales");
  assert.equal(use["use-rebetiko"][0], "natural_minor");
  assert.ok(use["use-rebetiko"].includes("hijaz") && use["use-folk"].includes("hijaz"), "a scale can sit in two groups");
  assert.deepEqual(use["use-other"], ["piraeotikos", "tabahaniotikos", "poimenikos"]);
});

test("the same notes under another name are linked, not merged", () => {
  const same = (id) => Array.from(SF.sameNotes(id));
  assert.deepEqual(same("nikriz"), ["poimenikos"]);
  assert.deepEqual(same("neveser"), ["niavent_neveser"]);
  assert.deepEqual(same("souzinak"), ["tabahaniotikos"]);
  assert.deepEqual(same("rast"), ["matzore", "ionian"]);
  assert.deepEqual(same("hijaz"), []);
  assert.deepEqual(same("nope"), []);
});

test("no sentence shown on its own starts from an unnamed he or his", () => {
  const SL = win.ScaleLibrary;
  const named = (text, where) => {
    const first = String(text).search(/\b(he|his)\b/i);
    const name = String(text).search(/Zotos|Mystakidis|Grigoriadis|Hatzopoulos|The thesis/);
    if (first >= 0) assert.ok(name >= 0 && name < first, where + ": " + text);
  };
  for (const lens of SF.LENSES) for (const g of SF.lens(lens.id)) named(g.hint || "", "hint " + g.id);
  for (const s of SL.SCALES) {
    for (const x of SL.extras(s.id)) named(x.says, "extra " + s.id);
    const f = SF.familyOf(s.id);
    if (f) { named(f.says, "family " + f.id); named(f.kept, "kept " + f.id); }
    for (const flow of SF.flowsFrom(s.id)) {
      assert.ok(flow.seenText && flow.seenText.includes(flow.where), s.id + " to " + flow.to);
      if (flow.seen !== "tune") assert.match(flow.seenText, /^Zotos/, s.id + " to " + flow.to);
    }
  }
});

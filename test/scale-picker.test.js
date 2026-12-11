import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
const FILES = ["js/tuning.js", "js/scale-library.js", "js/neck-explorer.js", "js/explorer.js", "js/chord-shapes.js", "js/chord-practice.js",
  "js/scale-chords.js", "js/chords-page.js", "js/scale-families.js", "js/scale-progressions.js", "js/progressions-view.js", "js/scale-picker.js"];
function load() {
  const context = vm.createContext({ console, window: {} });
  FILES.forEach((file) => vm.runInContext(read(file), context, { filename: file }));
  return context.window;
}
// Results come from another vm realm: clone to plain values before deep comparisons.
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const w = load();
const SP = w.ScalePicker;
const SF = w.ScaleFamilies;
const SL = w.ScaleLibrary;
const XM = w.ExplorerModel;
const ids = (list) => Array.from(list, (e) => e.id);
const labelsHolding = (lens, id) => Array.from(SP.groups(lens, {}), (g) => g).filter((g) => ids(g.scales).includes(id)).map((g) => g.label);

test("the lenses are the families module's three, then Mine", () => {
  const lenses = clone(SP.lenses());
  assert.deepEqual(lenses.map((l) => l.id), Array.from(SF.LENSES, (l) => l.id).concat("mine"));
  assert.deepEqual(lenses.map((l) => l.label), Array.from(SF.LENSES, (l) => l.label).concat("Mine"));
});

test("every lens groups the whole library, in the families module's own groups and order", () => {
  for (const lens of ["family", "colour", "use"]) {
    const groups = Array.from(SP.groups(lens, {}));
    const source = Array.from(SF.lens(lens));
    assert.deepEqual(groups.map((g) => g.label), source.map((g) => g.label), lens + ": the module's groups");
    groups.forEach((g, i) => assert.deepEqual(ids(g.scales), Array.from(source[i].scales), lens + " " + g.label));
    const seen = new Set(groups.flatMap((g) => ids(g.scales)));
    SL.SCALES.forEach((s) => assert.ok(seen.has(s.id), lens + " shows " + s.id));
    groups.forEach((g) => g.scales.forEach((e) => {
      assert.equal(e.formula, Array.from(SL.degreeLabels(SL.get(e.id).offsets)).join(" "));
      assert.equal(e.disputed, !!SL.get(e.id).disputed);
    }));
  }
  // Nikriz: in its family, among the minor kinds, and under both places it is played.
  assert.deepEqual(labelsHolding("family", "nikriz"), ["Nikriz family"]);
  assert.deepEqual(labelsHolding("colour", "nikriz"), ["Minor kinds"]);
  assert.deepEqual(labelsHolding("use", "nikriz"), ["Mainland folk song", "Rebetiko and laiko"]);
  assert.ok(labelsHolding("use", "hijaz").length >= 2, "a scale may sit under two headers in Where it is played");
});

test("recents lead every lens; Mine holds the recents, the board when it is the player's own, and the saved scales", () => {
  const saved = [{ id: "s1", name: "My Hijaz", offsets: [0, 1, 4, 5, 7, 8, 10] }];
  const recent = ["nikriz", "my:s1", "gone_scale"];
  for (const lens of ["family", "colour", "use", "mine"]) {
    const g = Array.from(SP.groups(lens, { saved, recent }));
    assert.equal(g[0].label, "Recent", lens);
    assert.deepEqual(ids(g[0].scales), ["nikriz", "my:s1"], "an unknown recent is dropped");
  }
  const mine = Array.from(SP.groups("mine", { saved, recent: [], custom: { name: "Custom (from Rast)", offsets: [0, 2, 4] } }));
  assert.deepEqual(mine.map((g) => g.label), ["On the board", "My scales"]);
  assert.equal(mine[0].scales[0].id, "", "choosing the board keeps it");
  assert.deepEqual(ids(mine[1].scales), ["my:s1"]);
  assert.equal(mine[1].scales[0].formula, "1 ♭2 3 4 5 ♭6 ♭7");
  assert.deepEqual(clone(SP.groups("mine", {})), [], "nothing of the player's own yet");
});

test("recents: the last five, newest first, no repeats; stored choices are cleaned", () => {
  let list = [];
  ["rast", "hijaz", "nikriz", "rast", "sabah", "ousak", "evic", "miroloi"].forEach((id) => { list = Array.from(SP.pushRecent(list, id)); });
  assert.deepEqual(list, ["miroloi", "evic", "ousak", "sabah", "rast"]);
  assert.equal(list.length, SP.MAX_RECENT);
  assert.deepEqual(Array.from(SP.pushRecent(["rast"], "<b>")), ["rast"], "a bad id is not stored");
  assert.deepEqual(clone(SP.cleanPrefs(null)), { lens: "family", recent: [] });
  assert.deepEqual(clone(SP.cleanPrefs({ lens: "use", recent: ["a", "a", 3, "my:x1", "b", "c", "d", "e", "f"] })), { lens: "use", recent: ["a", "my:x1", "b", "c", "d"] });
  assert.equal(SP.cleanPrefs({ lens: "__proto__" }).lens, "family");
  assert.equal(SP.cleanPrefs({ lens: "mine" }).lens, "mine");
});

test("search: name, Greek name with or without accents, alias, and a degree formula", () => {
  const all = Array.from(SL.SCALES, (s) => SP.entryOf(s.id, []));
  const found = (q) => ids(SP.search(all, q));
  assert.ok(found("nikriz").includes("nikriz"));
  assert.ok(found("NIKRIZ").includes("nikriz"));
  ["Νικρίζ", "νικριζ", "ΝΙΚΡΙΖ", "Μοιρολόι", "μοιρολοι"].forEach((q) => assert.ok(found(q).length >= 1, q));
  assert.ok(found("μοιρολοι").includes("miroloi"));
  assert.ok(found("Katsigiar").includes("karsigar"), "Zotos's name finds the library scale");
  assert.ok(found("kiourdi").includes("ousak"), "Kiourdi is Zotos's name for these notes");
  assert.ok(found("tsargiah").includes("matzore"));
  const minor = found("1 b3 4 5 b7");
  assert.ok(minor.includes("minor_pentatonic") && minor.includes("epirus_penta_minor"));
  assert.ok(!minor.includes("dorian"), "a formula is a run of degrees, not loose notes");
  assert.ok(found("b2 3").includes("hijaz") && !found("b2 3").includes("rast"));
  assert.ok(found("1 2 4 5 6").includes("miroloi"));
  assert.equal(found("").length, all.length);
  assert.deepEqual(found("zzzz"), []);
  assert.equal(SP.formulaQuery("1 b3, 4"), "1 ♭3 4");
  assert.equal(SP.formulaQuery("hijaz"), null);
  // Typing hides empty groups.
  const groups = clone(SP.filterGroups(SP.groups("family", {}), "neveser"));
  assert.ok(groups.length >= 1 && groups.every((g) => g.scales.length));
  assert.ok(groups.some((g) => g.label === "Nikriz family"));
});

test("keyboard model: down and up move and wrap, Home and End jump, nothing to move in an empty list", () => {
  assert.equal(SP.nextIndex(5, -1, "ArrowDown"), 0, "down from the search box goes to the first row");
  assert.equal(SP.nextIndex(5, 0, "ArrowDown"), 1);
  assert.equal(SP.nextIndex(5, 4, "ArrowDown"), 0, "down from the last row wraps");
  assert.equal(SP.nextIndex(5, 0, "ArrowUp"), 4, "up from the first row wraps");
  assert.equal(SP.nextIndex(5, -1, "ArrowUp"), 4);
  assert.equal(SP.nextIndex(5, 3, "Home"), 0);
  assert.equal(SP.nextIndex(5, 1, "End"), 4);
  assert.equal(SP.nextIndex(20, 2, "PageDown"), 10);
  assert.equal(SP.nextIndex(20, 2, "PageUp"), 0);
  assert.equal(SP.nextIndex(0, 0, "ArrowDown"), -1);
  assert.equal(SP.nextIndex(5, 2, "x"), 2);
});

test("flow chips: family members first, named as the title will read, the place only when the tonic moves", () => {
  const short = (id) => SL.get(id).name.split(" / ")[0];
  const nik = Array.from(SP.flowChips("nikriz"));
  const nikFlows = Array.from(SF.flowsFrom("nikriz"));
  assert.deepEqual(nik.map((c) => c.flow.to).sort(), nikFlows.map((f) => f.to).sort());
  assert.deepEqual(nik.map((c) => c.text), nik.map((c) => short(c.flow.to)), "same tonic: the name alone");
  assert.ok(nik.some((c) => c.text === "Niavent (Zotos)"), "the title's name, not the family word");
  assert.deepEqual(nik.map((c) => c.name), nik.map((c) => "Move to " + short(c.flow.to) + ", same tonic"));
  const rast = Array.from(SP.flowChips("rast"));
  const raw = Array.from(SF.flowsFrom("rast"));
  assert.equal(rast.length, raw.length, "every flow becomes a chip; none is invented");
  const firstOut = rast.findIndex((c) => !c.flow.inFamily);
  assert.ok(firstOut < 0 || rast.slice(firstOut).every((c) => !c.flow.inFamily), "family members first");
  rast.forEach((c) => {
    assert.ok(c.text.startsWith(short(c.flow.to)), c.text);
    if (c.flow.at) assert.ok(c.text.endsWith(" " + c.flow.relation), c.text);
    assert.doesNotMatch(c.text, /lower|·/, "the part goes to the explanation line");
    assert.notEqual(c.text, "Rast", "never the scale you are on");
  });
  // Zotos's own name joins when its word differs from the library's.
  assert.equal(SP.flowName("ousak"), SL.get("ousak").name + " (" + SF.ZOTOS[SF.zotosName("ousak")].name + ")");
  assert.equal(SP.flowName("ousak"), "Ousak (Kiourdi)");
  assert.equal(SP.flowName("nikriz"), "Nikriz");
  assert.equal(SP.zotosOther("ousak_zotos"), "", "same word, nothing added");
  assert.deepEqual(clone(SP.flowChips("ionian")), []);
  assert.deepEqual(clone(SP.flowChips("miroloi")), []);
});

test("the explanation line: a move's changes, place, what was seen and the source; a chip in focus says where it goes", () => {
  const flow = Array.from(SF.flowsFrom("nikriz")).find((f) => f.to === "neveser");
  assert.equal(SP.changesText("nikriz", flow.changes), "the 6th drops, the 7th rises");
  const toNiavent = Array.from(SF.flowsFrom("nikriz")).find((f) => f.to === "niavent_minor");
  assert.equal(SP.changesText("nikriz", toNiavent.changes), "the 4th drops, the 6th drops, the 7th rises");
  const line = SP.moveLine(flow, "nikriz", { rootPc: 2, acc: "flat", name: "Nikriz" });
  assert.deepEqual(Array.from(line.parts), ["The 6th drops, the 7th rises", flow.seenText]);
  assert.equal(line.source.text, "Sarakatsianos 2011, page " + flow.page);
  assert.match(line.source.url, /^https:/);
  assert.equal(SP.lineText(line), "The 6th drops, the 7th rises. " + flow.seenText + ". Sarakatsianos 2011, page " + flow.page);
  // Another tonic: no changes, the place and part, then what was seen.
  const toOusak = Array.from(SF.flowsFrom("rast")).find((f) => f.at === 2);
  const ou = SP.moveLine(toOusak, "rast", { rootPc: 0, acc: "flat", name: "Rast" });
  assert.deepEqual(Array.from(ou.parts), ["On the 2nd, " + toOusak.partLabel, toOusak.seenText]);
  // Altered: the new tonic is not in the old dromos, said first.
  const altered = Array.from(SF.flowsFrom("sabah")).find((f) => f.altered && f.to === "niavent_minor");
  const al = SP.moveLine(altered, "sabah", { rootPc: 2, acc: "flat", name: "Sabah" });
  assert.equal(al.parts[0], "G is not in D Sabah");
  assert.equal(new Set(Array.from(SL.get("sabah").offsets, (o) => (o + 2) % 12)).has(7), false, "and that is true of the notes");
  // Focus: where it goes, and what was seen; no source.
  const fl = SP.focusLine(toOusak, { rootPc: 0, acc: "flat" });
  assert.equal(SP.lineText(fl), "To D " + SP.flowName("ousak_zotos") + ", on the 2nd, " + toOusak.partLabel + ". " + toOusak.seenText + ".");
  // An extra note's line, from the library's own words.
  const x = Array.from(SL.extras("nikriz")).find((e) => e.role === "up");
  assert.equal(SP.lineText(SP.extraLine(x)), "(" + x.degree + ") going up: " + x.says.replace(/\.$/, "") + ". Sarakatsianos 2011, page " + x.page);
  assert.equal(SP.sameText("ionian"), "Same notes as " + Array.from(SF.sameNotes("ionian"), (id) => SL.get(id).name).join(", "));
  assert.equal(SP.sameText("miroloi") === "", Array.from(SF.sameNotes("miroloi")).length === 0);
});

test("the row and the slot keep their height by scale id: moves, landing places, extra notes, same notes", () => {
  assert.ok(SP.hasBand("nikriz") && SP.hasBand("rast"));
  assert.ok(!SP.hasBand("ionian") && !SP.hasBand("miroloi") && !SP.hasBand(""));
  // A scale moves land on but which has no moves of its own keeps the row, for Back.
  const landOnly = SL.SCALES.map((s) => s.id).filter((id) => SP.isFlowTarget(id) && !SF.flowsFrom(id).length);
  landOnly.forEach((id) => assert.ok(SP.hasBand(id), id));
  // hasBand reads the id only: the same answer whatever was asked before.
  assert.equal(SP.hasBand("nikriz"), SP.hasBand("nikriz"));
  const src = read("js/scale-picker.js");
  const render = src.slice(src.indexOf("    function render() {\n      const cur = here();"), src.indexOf("    // A fade at a clipped end"));
  assert.match(render, /const showBand = !!cur && hasBand\(cur\.id\);/);
  assert.match(render, /const showSlot = !!cur && \(showBand \|\| !!sameText\(cur\.id\) \|\| \(!!o\.extras && L && typeof L\.extras === "function" && L\.extras\(cur\.id\)\.length > 0\)\);/);
  // The slot's height: the tallest line that scale's slot can hold, measured once per scale and width.
  assert.match(src, /const k = id \+ "\|" \+ w;/);
  // More starts closed on every new scale.
  assert.match(render, /if \(id !== idNow\) \{ idNow = id; more = false;/);
});

test("the flow trail: push, back one step at a time, at most eight, and it holds only where the last move landed", () => {
  const step = (n) => ({ from: { id: "s" + n, rootPc: n, acc: "flat", name: "S" + n }, to: { id: "s" + (n + 1), rootPc: n + 1 }, flow: {} });
  let steps = [];
  for (let n = 0; n < 10; n++) steps = Array.from(SP.trailPush(steps, step(n)));
  assert.equal(steps.length, SP.MAX_TRAIL);
  assert.equal(steps[0].from.id, "s2", "the oldest steps fall off");
  const back = SP.trailBack(steps);
  assert.equal(back.step.from.id, "s9");
  assert.equal(back.steps.length, 7);
  assert.equal(SP.trailBack([]).step, null);
  assert.ok(SP.trailHolds(steps, { id: "s10", rootPc: 10 }));
  assert.ok(!SP.trailHolds(steps, { id: "s10", rootPc: 3 }), "another key: the trail goes");
  assert.ok(!SP.trailHolds(steps, { id: "other", rootPc: 10 }), "another scale: the trail goes");
  assert.ok(!SP.trailHolds([], { id: "s10", rootPc: 10 }));
  assert.equal(SP.backText({ from: { rootPc: 2, acc: "flat", name: "Nikriz" } }), "Back to D Nikriz");
  // A move to where the last step came from is Back; its chip is hidden.
  const nikNev = [{ from: { id: "nikriz", rootPc: 2, acc: "flat", name: "Nikriz" }, to: { id: "neveser", rootPc: 2 }, flow: {} }];
  assert.ok(SP.isBackTarget(nikNev, { id: "nikriz", rootPc: 14 }));
  assert.ok(!SP.isBackTarget(nikNev, { id: "nikriz", rootPc: 7 }));
  assert.ok(!SP.isBackTarget([], { id: "nikriz", rootPc: 2 }));
  const fsrc = read("js/scale-picker.js");
  assert.match(fsrc, /if \(isBackTarget\(trail\.steps, to\)\) \{ goBack\(\); return; \}/);
  assert.match(fsrc, /filter\(\(\{ c \}\) => !\(back && cur && isBackTarget\(steps,/);
  // A new player starts with no trail; a choice from the picker clears it.
  SP.trail.steps = [step(1)];
  SP.setProfile("p1");
  assert.equal(SP.trail.steps.length, 0);
  SP.trail.steps = [step(1)];
  SP.clearTrail();
  assert.equal(SP.trail.steps.length, 0);
  const src = read("js/scale-picker.js");
  const choose = src.slice(src.indexOf("function choose(id)"), src.indexOf("btn.addEventListener"));
  assert.match(choose, /clearTrail\(\)/, "choosing from the picker clears the trail");
});

test("extra notes: named by degree, grouped by role in the formula line, drawn small and only with the plain scale", () => {
  const board = (id, root) => Object.assign(XM.cleanPrefs(null), { root, base: id, offsets: Array.from(SL.get(id).offsets) });
  assert.equal(XM.formulaText(board("rast", 0)), "1 2 3 4 5 6 7 · also (♭7) coming down");
  assert.equal(XM.formulaText(board("nikriz", 2)), "1 2 ♭3 ♯4 5 6 ♭7 · also (7) going up, (♭2) (4) in passing");
  assert.equal(XM.formulaText(board("miroloi", 0)), "1 2 4 5 6 · also (♭3) (♭7) in passing");
  assert.equal(XM.formulaText(board("ionian", 0)), "1 2 3 4 5 6 7");
  const custom = Object.assign(board("rast", 0), { offsets: [0, 2, 4, 6] });
  assert.equal(XM.extrasFor(custom).length, 0, "a custom board has no extras");
  // Each extra's degree is the library's own.
  const deg = (id) => Array.from(XM.extrasFor(board(id, 0)), (x) => x.degree);
  assert.deepEqual(deg("hijazkar"), ["♯4"]);
  assert.deepEqual(deg("ousak_zotos"), ["♭2", "♭5", "♭6"]);
  assert.deepEqual(deg("niavent_minor"), ["♯4"]);
  assert.deepEqual(deg("sabah"), ["♭2", "7"]);
  const nik = Array.from(XM.extrasFor(board("nikriz", 2)));
  assert.deepEqual(nik.map((x) => x.name), ["E♭", "G", "C♯"]);
  assert.ok(nik.every((x) => x.says && x.source && x.page), "every Nikriz extra carries its line, source and page");
  assert.deepEqual(clone(XM.formulaLine(board("nikriz", 2)).groups.map((g) => g.label)), ["going up", "in passing"]);
  // On the neck: kind "extra", never on a scale tone, none with a chord selected.
  const LAOUTO = w.Tuning.TUNINGS.find((t) => t.id === "laouto4");
  const st = Object.assign(board("nikriz", 2), { labels: "degrees" });
  const items = Array.from(XM.markers(st, LAOUTO, null, XM.extrasFor(st)));
  const extra = items.filter((i) => i.kind === "extra");
  assert.ok(extra.length > 0);
  assert.deepEqual([...new Set(extra.map((i) => i.pc))].sort((a, b) => a - b), [1, 3, 7]);
  assert.ok(extra.every((i) => i.role === null), "never a role colour");
  assert.deepEqual([...new Set(extra.map((i) => i.label))].sort(), ["4", "7", "♭2"]);
  assert.equal(Array.from(XM.markers(st, LAOUTO, null)).filter((i) => i.kind === "extra").length, 0, "drawn only when asked");
  // Parentheses only where the cell has room.
  assert.ok(w.NeckExplorer.extraFits("♭7", 60));
  assert.ok(!w.NeckExplorer.extraFits("♭7", 20));
});

test("the extra-notes switch is on by default and stored; the picker's lens and recents are stored with the board", () => {
  assert.equal(XM.cleanPrefs(null).extras, true);
  assert.equal(XM.cleanPrefs({ extras: false }).extras, false);
  assert.equal(XM.cleanPrefs({ extras: "no" }).extras, true);
  const p = XM.cleanPrefs({ lens: "use", recent: ["nikriz", "rast"] });
  assert.equal(p.lens, "use");
  assert.deepEqual(Array.from(p.recent), ["nikriz", "rast"]);
  assert.equal(XM.cleanPrefs({ lens: "nope" }).lens, "family");
});

test("search ignores the lens, ranks name starts first, and finds saved scales", () => {
  const all = Array.from(SL.SCALES, (s) => SP.entryOf(s.id, []));
  assert.equal(SP.search(all, "ous")[0].id, "ousak", "Ousak first for ous");
  const ranks = Array.from(SP.search(all, "ous"), (e) => SP.rank(e, "ous"));
  assert.deepEqual(ranks, ranks.slice().sort((a, b) => a - b), "best first");
  const saved = [{ id: "z1", name: "Zorba drone", offsets: [0, 2, 4, 7, 9] }];
  const found = Array.from(SP.searchAll("zorba", saved));
  assert.deepEqual(found.map((g) => g.label), ["My scales"]);
  assert.equal(found[0].scales[0].id, "my:z1");
  assert.ok(Array.from(SP.searchAll("drone", saved)).some((g) => g.scales.some((e) => e.id === "my:z1")), "a word inside the name");
  assert.deepEqual(clone(SP.searchAll("zzzz", saved)), []);
  // The picker searches with searchAll whatever the lens; an empty query brings the lens and its own message back.
  const src = read("js/scale-picker.js");
  const filter = src.slice(src.indexOf("    function filter(toCurrent) {"), src.indexOf("    function setActive("));
  assert.match(filter, /const found = searchAll\(q, saved\(\)\);/);
  assert.match(filter, /if \(!q\) \{[\s\S]*empty\.textContent = lensEmpty;/);
  assert.match(SP.MINE_EMPTY, /Save/, "the empty Mine lens names the real control");
  // Recents that no longer open a scale drop.
  assert.deepEqual(Array.from(SP.liveRecent(["nikriz", "gone_scale", "my:z1", "my:nope"], saved)), ["nikriz", "my:z1"]);
});

test("the popover sits under the field, left edges together, or right edges together when it would run past the window", () => {
  assert.deepEqual(clone(SP.placement({ left: 100, right: 400 }, 1440)), { side: "left", width: 440 });
  assert.deepEqual(clone(SP.placement({ left: 999, right: 1392 }, 1440)), { side: "right", width: 440 });
  assert.deepEqual(clone(SP.placement({ left: 900, right: 1240 }, 1280)), { side: "right", width: 440 });
  const p = SP.placement({ left: 20, right: 600 }, 1280);
  assert.deepEqual(clone(p), { side: "left", width: 580 }, "never narrower than the field");
  for (const [l, r, vw] of [[999, 1392, 1440], [900, 1240, 1280], [10, 300, 360], [300, 340, 360]]) {
    const q = SP.placement({ left: l, right: r }, vw);
    const left = q.side === "left" ? l : r - q.width;
    assert.ok(left >= 0 && left + q.width <= vw, "inside the window " + [l, r, vw]);
  }
});

test("the scale button: a short label on the Fretboard page, a spoken name without symbols", () => {
  const sc = { rootPc: 2, acc: "flat", name: "Hijaz", offsets: Array.from(SL.get("hijaz").offsets) };
  assert.equal(SP.label(sc, true), "D · Hijaz");
  assert.equal(SP.buttonName(sc), "Scale: D Hijaz. Choose a scale");
  assert.equal(SP.buttonName(Object.assign({}, sc, { rootPc: 1 })), "Scale: D flat Hijaz. Choose a scale");
  assert.doesNotMatch(SP.buttonName(sc), /[·♭♯]/);
});

test("Set root takes a tap on an extra note; extra notes leave the status line alone", () => {
  const ex = read("js/explorer.js");
  const tap = ex.slice(ex.indexOf("  function tapCell(s, f) {"), ex.indexOf("  function rootAt("));
  assert.ok(tap.indexOf("if (ui.arm) { notePressed(pc); return; }") > 0);
  assert.ok(tap.indexOf("if (ui.arm) { notePressed(pc); return; }") < tap.indexOf("extraAt(s, f)"), "Set root before the extra note");
  const show = ex.slice(ex.indexOf("  function showExtra(x)"), ex.indexOf("  function showExtra(x)") + 120);
  assert.doesNotMatch(show, /exploreStatus/);
});

test("the picker and the flows are wired into both pages and registered everywhere a module is", () => {
  const html = read("index.html");
  const sw = read("sw.js");
  const pkg = read("package.json");
  assert.match(html, /<script src="js\/scale-picker\.js\?v=\d+"><\/script>/);
  assert.ok(html.indexOf("src=\"js/scale-picker.js") > html.indexOf("src=\"js/progressions-view.js"));
  assert.match(sw, /"\.\/js\/scale-picker\.js\?v=\d+"/);
  assert.match(pkg, /node --check js\/scale-picker\.js/);
  const ex = read("js/explorer.js");
  const cx = read("js/chords-page.js");
  for (const src of [ex, cx]) {
    assert.match(src, /ScalePicker\.create\(/);
    assert.match(src, /ScalePicker\.flows\(/);
    assert.doesNotMatch(src, /function (renderPicker|onPickerKey|openPicker|closePicker)\(/, "no page keeps a picker of its own");
  }
  assert.match(cx, /root: \$\("chordsRelated"\)/);
  // On the Chords page the moves sit under the scale and key, above the depth control.
  const build = cx.slice(cx.indexOf('id="chordsScaleWork"'), cx.indexOf('id="chordsTiles"'));
  assert.ok(build.indexOf('id="chordsRelated"') >= 0 && build.indexOf('id="chordsRelated"') < build.indexOf("cx-depthrow"));
  // The combobox with a listbox popup.
  const pk = read("js/scale-picker.js");
  assert.match(pk, /role="combobox"/);
  assert.match(pk, /role="listbox"/);
  assert.match(pk, /role="group" aria-labelledby=/);
  assert.match(pk, /role="option"/);
  assert.match(pk, /aria-activedescendant/);
  assert.match(pk, /placeholder="Search name or degrees"/);
  // One polite line; chips carry no aria-describedby.
  assert.match(pk, /class="sp-explain" id="\$\{pre\}Explain" aria-live="polite"/);
  assert.doesNotMatch(pk, /aria-describedby/);
  // A click whose target a re-render took away never closes the popover.
  assert.match(pk, /if \(!t \|\| !t\.isConnected\) return;/);
  // The sheet on a phone or a short window; the page does not scroll under it.
  assert.match(pk, /mq\("\(max-width: 600px\)"\) \|\| mq\("\(max-height: 500px\)"\)/);
  const css = read("css/styles.css");
  assert.match(css, /html\.sp-locked, html\.sp-locked body \{ overflow: hidden;/);
  // The Fretboard page: the formula, the row and the slot over the neck; no same-notes block under it.
  assert.ok(html.indexOf('id="exploreFormula"') < html.indexOf('id="exploreNeckWrap"'));
  assert.ok(html.indexOf('id="exploreFlows"') < html.indexOf('id="exploreNeckWrap"'));
  assert.ok(html.indexOf('id="exploreSame"') < 0);
  // Extra notes: bare quiet text on a neck-coloured patch, never a role colour or the accent.
  assert.match(css, /\.nx-marker\[data-kind="extra"\] \.nx-label \{ fill: var\(--text-3\); font-size: var\(--fs-label\); font-weight: 400; \}/);
  assert.match(css, /\.nx-marker\[data-kind="extra"\] \.nx-dot \{ fill: none; stroke: var\(--border-strong\); stroke-width: 1; \}/);
  assert.doesNotMatch(css.match(/\[data-kind="extra"\][^}]*\}/g).join(" "), /--role-|--accent/);
});

test("an extra note shows (C♯), else C♯, else a dot, by the room in its cell", () => {
  const NX = w.NeckExplorer;
  assert.equal(NX.extraText("♭7", 60), "(♭7)");
  assert.equal(NX.extraText("C♯", 30), "C♯");
  assert.equal(NX.extraText("C♯", 16), null);
  assert.equal(NX.extraText("", 60), null, "labels off: the dot");
});

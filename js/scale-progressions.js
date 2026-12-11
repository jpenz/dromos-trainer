/* Progressions and target notes.
 *
 * For a scale in a key: the chord orders worth practising, and on each chord
 * the notes to aim for.
 *
 * Where the orders come from, and nothing else:
 *   cadence  the cadence a teacher gives for the dromos (ChordPractice.SETS)
 *   phrase   a chord phrase Zotos plays in a written-out tune (PHRASES below,
 *            read bar by bar from Sarakatsianos 2011)
 *   loop     a practice loop built from a teacher's main chords: the tonic,
 *            each main chord in turn, home again. The chords are the
 *            teacher's; the order is ours, and the entry says so.
 *   bank     the Harmony matrix bank (Modes.PROGRESSIONS): rebetiko and laiko
 *            practice on bouzouki and guitar, for scales with the same notes
 *   scale    last resort, for a scale with nothing above: home and away on
 *            the scale's own chords. Ours, and the entry says so.
 *
 * Target notes are the notes of the chord. Zotos keeps his bridges and fills
 * inside the chord (Sarakatsianos 2011, PDF 116 to 122). On a change, the
 * notes that stay and the notes that move by a step are worked out here.
 *
 * Needs ScaleLibrary, ChordShapes, ChordPractice and ScaleChords; uses
 * ScaleFamilies for the tune phrases when it is loaded.
 */
(function (global) {
  "use strict";

  const mod12 = (n) => ((n % 12) + 12) % 12;
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const SRC = "sarakatsianos2011";

  // Chord phrases from written-out tunes, keyed by the dromos as Zotos names
  // it. Each: { tune, where, metre, steps: [[semis, type, bars]], page }.
  // Filled only from bars that were read and checked; empty until then.
  const PHRASES = Object.freeze({});

  // Harmony matrix chord kinds, in ChordShapes names.
  const BANK_TYPE = Object.freeze({ maj: "maj", min: "min", dim: "dim", aug: "aug", maj7: "maj7", m7: "min7", dom7: "dom7", m7b5: "m7b5", dim7: "dim7", m6: "min6" });
  const TRIADS = Object.freeze({ maj: true, min: true, dim: true });

  const step = (chord, bars) => (chord ? Object.assign({}, chord, { bars: bars || 1 }) : null);

  // One ladder per scale, key and spelling: targets() and moves() are called
  // for every box of every progression on a page.
  let lastKey = "", lastLadder = null;
  function ladderOf(scale) {
    const SC = global.ScaleChords;
    if (!SC || !scale) return null;
    const key = [scale.id || "", mod12(Number(scale.rootPc) || 0), scale.acc || "", (scale.offsets || []).join(","), scale.laouto === false ? 0 : 1].join("|");
    if (key !== lastKey) { lastLadder = SC.ladder(scale); lastKey = key; }
    return lastLadder;
  }

  function sameChord(a, b) { return !!a && !!b && a.rootPc === b.rootPc && a.type === b.type; }

  // The progressions for a scale in a key.
  // scale = { id, rootPc, acc, offsets }. Returns [] when there is nothing sourced.
  // A progression: { id, kind, label, who, src, page, ours, says, steps: [chord + bars], romans }.
  function forScale(scale) {
    const SC = global.ScaleChords, CP = global.ChordPractice;
    if (!SC || !CP || !scale) return [];
    const L = ladderOf(scale);
    if (!L) return [];
    const out = [];
    const teacherName = (id) => (has(CP.TEACHERS, id) ? CP.TEACHERS[id] : "");
    const chords = (list) => (list || []).map((c) => L.chordAt(c.semis, c.type)).filter(Boolean);
    const add = (p) => {
      p.steps = p.steps.filter(Boolean);
      if (p.steps.length < 2) return;
      p.romans = p.steps.map((s) => s.roman);
      // The same chords in the same order are listed once.
      const key = p.steps.map((s) => s.rootPc + ":" + s.type).join(" ");
      if (out.some((o) => o.key === key)) return;
      p.key = key;
      out.push(p);
    };

    (L.sets || []).forEach((set, n) => {
      const who = teacherName(set.teacher);
      const main = chords(set.chords).filter((c) => c.type !== "root" || set.chords.length === 1);
      const cadence = chords(set.cadence);
      const tonic = main.find((c) => c.semis === 0) || L.chordAt(0, (set.chords.find((c) => c.semis === 0) || {}).type || "root");

      // 1. The teacher's cadence, started from the tonic so that it can loop.
      if (cadence.length >= 2) {
        const last = cadence[cadence.length - 1];
        const lead = sameChord(cadence[0], last) ? [] : [step(last, 2)];
        add({
          id: "cadence-" + set.teacher + "-" + n, kind: "cadence", label: "Cadence", who, src: set.source, page: "", ours: false,
          says: who + " gives this cadence for the dromos.",
          steps: lead.concat(cadence.map((c, i) => step(c, i === cadence.length - 1 ? 2 : 1)))
        });
      }
      // 2. Home and away through the main chords.
      const others = main.filter((c) => c.semis !== 0);
      if (tonic && others.length >= 1) {
        const steps = [];
        others.forEach((c) => { steps.push(step(tonic, 2)); steps.push(step(c, 2)); });
        steps.push(step(tonic, 2));
        add({
          id: "loop-" + set.teacher + "-" + n, kind: "loop", label: "Main chords, home and away", who, src: set.source, page: "", ours: true,
          says: "The chords are the ones " + who + " names as main. The order is a practice order, not his.",
          steps
        });
      }
      // 3. The main chords in a row, closed by the cadence.
      if (tonic && others.length >= 2 && cadence.length >= 2) {
        const steps = [step(tonic, 2)].concat(others.map((c) => step(c, 1)));
        cadence.forEach((c, i) => { if (!sameChord(steps[steps.length - 1], c)) steps.push(step(c, i === cadence.length - 1 ? 2 : 1)); });
        add({
          id: "round-" + set.teacher + "-" + n, kind: "loop", label: "Main chords, then the cadence", who, src: set.source, page: "", ours: true,
          says: "The chords and the cadence are the ones " + who + " names. The order is a practice order, not his.",
          steps
        });
      }
    });

    // 4. Phrases from written-out tunes.
    const families = global.ScaleFamilies;
    const name = families && typeof scale.id === "string" ? families.zotosName(scale.id) : null;
    if (name && has(PHRASES, name)) {
      PHRASES[name].forEach((ph, n) => {
        add({
          id: "phrase-" + name + "-" + n, kind: "phrase", label: ph.tune, who: teacherName("zotos"), src: SRC, page: ph.page, ours: false,
          says: "As Zotos plays it in " + ph.tune + (ph.where ? ", " + ph.where : "") + (ph.metre ? " (" + ph.metre + ")" : "") + ".",
          steps: ph.steps.map((s) => step(L.chordAt(s[0], s[1]), s[2]))
        });
      });
    }
    // 5. The Harmony matrix bank, for a scale with the same notes as one of its modes.
    const M = global.Modes;
    const mine = (scale.offsets || []).map(mod12).join(",");
    if (M && M.MODES && M.PROGRESSIONS) {
      Object.keys(M.PROGRESSIONS).forEach((modeId) => {
        const mode = M.MODES[modeId];
        const notes = mode && (mode.scale || mode.offsets);
        if (!notes || Array.from(notes).map(mod12).join(",") !== mine) return;
        Array.from(M.PROGRESSIONS[modeId]).forEach((p) => {
          const list = Array.from(p.chords, (c) => (has(BANK_TYPE, c[1]) ? L.chordAt(c[0], BANK_TYPE[c[1]]) : null));
          if (list.some((c) => !c)) return;
          add({
            id: "bank-" + modeId + "-" + p.id, kind: "bank", label: p.group || "Progression", who: "Harmony matrix",
            src: p.source || "", page: "", ours: false, tier: p.tier || "",
            says: p.why || "",
            steps: list.map((c, i) => step(c, i === list.length - 1 ? 2 : 1))
          });
        });
      });
    }
    // 6. Nothing on file: home and away on the scale's own chords.
    if (!out.length) {
      const own = L.steps.map((s) => {
        const c = global.ScaleChords.pick(s, "chord");
        return c && TRIADS[c.type] ? L.chordAt(s.semis, c.type) : null;
      }).filter(Boolean);
      const tonic = own.find((c) => c.semis === 0);
      const order = [5, 7, 10, 2, 3, 8, 9, 1, 4, 6, 11];
      const others = order.map((s) => own.find((c) => c.semis === s)).filter(Boolean).slice(0, 2);
      if (tonic && others.length) {
        const steps = [];
        others.forEach((c) => { steps.push(step(tonic, 2)); steps.push(step(c, 2)); });
        steps.push(step(tonic, 2));
        add({
          id: "scale-own", kind: "scale", label: "The scale's own chords, home and away", who: "", src: "", page: "", ours: true,
          says: "Built from the chords this scale makes. No teacher's order is on file for it.",
          steps
        });
      }
    }
    // Sourced orders first, practice loops after.
    const rank = { phrase: 0, cadence: 1, loop: 2, bank: 3, scale: 4 };
    out.sort((a, b) => rank[a.kind] - rank[b.kind]);
    out.forEach((p) => { delete p.key; });
    return out;
  }

  // The notes to aim for on a chord: its own notes, the one that names the
  // chord first. Each: { pc, name, role, long, group, inScale, degree, lead }.
  function targets(scale, chord) {
    const CS = global.ChordShapes, SC = global.ScaleChords;
    if (!CS || !SC || !scale || !chord) return [];
    const t = CS.type(chord.type);
    const L = ladderOf(scale);
    if (!t || !L) return [];
    const set = (scale.offsets || []).map(mod12);
    const rootName = String(chord.symbol || "").slice(0, String(chord.symbol || "").length - t.symbol.length) || L.noteName(chord.rootPc);
    const spelled = CS.spell(rootName, chord.type);
    const list = t.iv.map((iv, k) => {
      const pc = mod12(chord.rootPc + iv);
      const semis = mod12(pc - mod12(Number(scale.rootPc) || 0));
      const role = CS.ROLE[t.roles[k]];
      return {
        pc, name: spelled[k] || L.noteName(pc), role: role.label, long: role.long, group: role.group,
        inScale: set.indexOf(semis) >= 0, degree: L.degreeOf(semis), lead: false
      };
    });
    // The 3rd says whether the chord is major or minor; with no 3rd, the root leads.
    const lead = list.find((n) => n.group === "third") || list[0];
    if (lead) lead.lead = true;
    return list;
  }

  // What happens between two chords: the notes that stay, and for each new
  // note the nearest note of the chord before, when it is a step away.
  // Returns { held: [names], steps: [{ from, to, by }], leaps: [names] }; by is in semitones, signed.
  function moves(scale, from, to) {
    const a = targets(scale, from), b = targets(scale, to);
    if (!a.length || !b.length) return { held: [], steps: [], leaps: [] };
    const held = b.filter((n) => a.some((m) => m.pc === n.pc));
    const fresh = b.filter((n) => !a.some((m) => m.pc === n.pc));
    const steps = [], leaps = [];
    fresh.forEach((n) => {
      let best = null;
      a.forEach((m) => {
        let by = mod12(n.pc - m.pc);
        if (by > 6) by -= 12;
        if (Math.abs(by) <= 2 && by !== 0 && (!best || Math.abs(by) < Math.abs(best.by))) best = { from: m.name, to: n.name, by };
      });
      if (best) steps.push(best); else leaps.push(n.name);
    });
    return { held: held.map((n) => n.name), steps, leaps };
  }

  // One plain sentence for a change, for the line under the neck.
  function movesText(scale, from, to) {
    const m = moves(scale, from, to);
    const parts = [];
    if (m.held.length) parts.push("Hold " + m.held.join(" and "));
    m.steps.forEach((s) => parts.push(s.from + (s.by > 0 ? " up to " : " down to ") + s.to));
    if (m.leaps.length) parts.push("new: " + m.leaps.join(", "));
    return parts.join(". ") + (parts.length ? "." : "");
  }

  global.ScaleProgressions = Object.freeze({ PHRASES, forScale, targets, moves, movesText });
})(typeof window !== "undefined" ? window : globalThis);

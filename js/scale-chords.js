/* scale-chords.js: the chords of a scale by number.
 * Pure logic, no DOM. Exposes window.ScaleChords.
 *
 * For any scale it answers: on each degree, what does an accompanist play?
 * The answer has four depths, because players do not always play the whole
 * chord: the root alone, the root and 5th, the chord, the chord with its 7th.
 *
 * Which chord sits on a degree comes from three places, in this order:
 *   1. a named teacher's printed chord for that degree (js/chord-practice.js),
 *   2. thirds stacked inside the scale, when the scale has seven notes,
 *   3. the fullest chord whose notes all belong to the scale.
 * Every chord says where it came from and which of its notes, if any, are not
 * in the scale, so the page never passes a teacher's choice off as arithmetic.
 */
(function () {
  "use strict";

  const mod12 = (n) => ((n % 12) + 12) % 12;
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];
  const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
  const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
  // Letter steps above the tonic for each semitone (6 is a raised 4th).
  const DEGREE_STEP = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];

  const DEPTHS = Object.freeze([
    Object.freeze({ id: "root", label: "Root", long: "Root only" }),
    Object.freeze({ id: "five", label: "Root + 5th", long: "Root and 5th, no 3rd" }),
    Object.freeze({ id: "chord", label: "Chord", long: "The chord" }),
    Object.freeze({ id: "seventh", label: "7th", long: "The chord with its 7th" })
  ]);
  const DEPTH_IDS = DEPTHS.map((d) => d.id);

  // Chord types tried on a degree when the scale does not stack in thirds
  // (five or six notes). Only chords built in thirds: where none fits, the
  // degree takes a root and 5th, or the root alone, which is what a folk
  // accompanist plays there.
  // Chords the ladder builds itself are major, minor or diminished. An
  // augmented chord appears only where a teacher prints one.
  const TRIAD_ORDER = ["maj", "min", "dim"];
  // A chord root is never written F flat, C flat, E sharp or B sharp.
  const ROOT_PLAIN = Object.freeze({ "F♭": "E", "C♭": "B", "E♯": "F", "B♯": "C" });
  const SEVENTH_ORDER = ["dom7", "min7", "maj7", "m7b5", "dim7"];
  const SEVENTH_TYPES = new Set(SEVENTH_ORDER.concat(["six", "min6"]));
  // The triad under each 7th chord.
  const UNDER = Object.freeze({ dom7: "maj", maj7: "maj", six: "maj", min7: "min", min6: "min", m7b5: "dim", dim7: "dim" });
  const LOWER = new Set(["min", "dim", "min7", "m7b5", "dim7", "min6"]);
  const SUFFIX = {
    root: "", maj: "", min: "", five: "5", sus4: "sus4", sus2: "sus2", dim: "°", aug: "+",
    dom7: "7", min7: "7", maj7: "maj7", m7b5: "ø7", dim7: "°7", six: "6", min6: "6"
  };
  // Scale-library chord qualities and the grip engine's type ids.
  const QUALITY_TO_TYPE = Object.freeze({
    maj: "maj", min: "min", dim: "dim", aug: "aug",
    maj7: "maj7", dom7: "dom7", m7: "min7", m7b5: "m7b5", dim7: "dim7"
  });

  const CS = () => window.ChordShapes;
  const CP = () => window.ChordPractice;
  const SL = () => window.ScaleLibrary;

  function cleanOffsets(list) {
    if (!Array.isArray(list)) return [];
    const set = Array.from(new Set(list.filter((v) => Number.isInteger(v)).map(mod12))).sort((a, b) => a - b);
    return set[0] === 0 ? set : [];
  }

  // "♭7" -> { acc: "♭", num: 7 }.
  function readDegree(label) {
    const m = /^([♭♯]*)(\d)$/.exec(String(label || ""));
    return m ? { acc: m[1], num: Number(m[2]) } : null;
  }
  // The numeral of a chord on a degree: ♭VII, iv, ii°, V7.
  function numeral(degreeLabel, typeId) {
    const d = readDegree(degreeLabel);
    if (!d || d.num < 1 || d.num > 7) return "";
    const base = ROMAN[d.num - 1];
    return d.acc + (LOWER.has(typeId) ? base.toLowerCase() : base) + (has(SUFFIX, typeId) ? SUFFIX[typeId] : "");
  }

  // A degree label for a root that is not a note of the scale (a borrowed
  // chord), measured against the major scale: 10 semitones is ♭7.
  const OUTSIDE_LABEL = ["1", "♭2", "2", "♭3", "3", "4", "♯4", "5", "♭6", "6", "♭7", "7"];

  /* One chord on one degree.
   * from: "teacher" | "stacked" | "fits" | "plain". who: teacher id or "".
   * outside: names of chord notes that are not notes of the scale. */
  function chordOn(ctx, semis, degreeLabel, typeId, from, who, extra) {
    const shapes = CS();
    const t = shapes && shapes.type(typeId);
    if (!t) return null;
    const pc = mod12(ctx.rootPc + semis);
    const name = ctx.nameOf(semis);
    // Notes of the chord that are not notes of the scale, named as the chord
    // spells them: G minor's 3rd is B♭ whatever the page's sharp or flat setting.
    const spelled = shapes.spell(name, typeId);
    const outside = [];
    t.iv.forEach((iv, k) => {
      const s = mod12(semis + iv);
      if (ctx.set.indexOf(s) < 0) {
        // A doubled accidental (the 7th of a diminished chord) reads worse than the plain note.
        const n = spelled[k];
        outside.push(n && !/♭♭|♯♯|𝄫|𝄪|bb|##/.test(n) ? n : ctx.plainName(mod12(ctx.rootPc + s)));
      }
    });
    return Object.assign({
      rootPc: pc,
      acc: /♭/.test(name) ? "flat" : /♯/.test(name) ? "sharp" : ctx.acc,
      type: typeId,
      symbol: shapes.symbolOf(name, typeId),
      name: shapes.nameOf(name, typeId),
      roman: numeral(degreeLabel, typeId),
      from, who: who || "",
      fits: outside.length === 0,
      outside
    }, extra || {});
  }

  function fitsScale(ctx, semis, typeId) {
    const t = CS().type(typeId);
    return !!t && t.iv.every((iv) => ctx.set.indexOf(mod12(semis + iv)) >= 0);
  }

  /* The ladder: one step per note of the scale.
   * scale = { rootPc, acc: "sharp" | "flat", offsets, id }.
   * opts.teacher: whose printed chords win a degree (default "zotos").
   * Returns { steps, extras, teacher, sets, depths } or null for no scale.
   *
   * step = { index, semis, degree, noteName, rootPc, main, cadence,
   *          chords: { root, five, chord, seventh } (five/chord/seventh may be null),
   *          alt: a second chord the teacher allows on this degree, or null }
   * extras = chords a teacher uses that the ladder does not already show:
   *          a root outside the scale, or another kind of chord on a degree. */
  function ladder(scale, opts) {
    const lib = SL();
    const shapes = CS();
    if (!lib || !shapes || !scale) return null;
    const set = cleanOffsets(scale.offsets);
    if (set.length < 2) return null;
    const acc = scale.acc === "flat" ? "flat" : "sharp";
    const rootPc = mod12(Number(scale.rootPc) || 0);
    const tonic = (acc === "flat" ? FLAT : SHARP)[rootPc];
    const names = lib.spell(tonic, set, { prefer: acc });
    const labels = lib.degreeLabels(set);
    const plainName = (pc) => (acc === "flat" ? FLAT : SHARP)[mod12(pc)];
    // A root that is not a note of the scale is named from its degree, as the
    // theses print it: the chord a tone below C is B♭, never A♯.
    const byDegree = (semis) => {
      const m = /^([A-G])/.exec(tonic);
      const li = (LETTERS.indexOf(m[1]) + DEGREE_STEP[mod12(semis)]) % 7;
      let diff = mod12(rootPc + semis - LETTER_PC[li]);
      if (diff > 6) diff -= 12;
      return diff >= -1 && diff <= 1 ? LETTERS[li] + (diff === 1 ? "♯" : diff === -1 ? "♭" : "") : plainName(rootPc + semis);
    };
    const ctx = {
      set, acc, rootPc, plainName,
      nameOf: (semis) => {
        const i = set.indexOf(mod12(semis));
        const n = i >= 0 ? names[i] : byDegree(semis);
        if (has(ROOT_PLAIN, n)) return ROOT_PLAIN[n];
        return /♭♭|♯♯|𝄫|𝄪/.test(n) ? plainName(rootPc + semis) : n;
      }
    };

    const practice = CP();
    const wanted = (opts && opts.teacher) || "zotos";
    const id = typeof scale.id === "string" ? scale.id : "";
    let sets = [];
    let row = null;
    if (practice && id) {
      try { sets = practice.forScale(id) || []; } catch (error) { sets = []; }
      try { row = typeof practice.row === "function" ? practice.row(id) : null; } catch (error) { row = null; }
    }
    // The wanted teacher's set leads; where he has none, the first one listed.
    const lead = sets.find((s) => s.teacher === wanted) || sets[0] || null;
    const who = lead ? lead.teacher : "";
    const rowWho = row ? row.teacher : "";
    // Where the sources give the laouto only a held tonic (the miroloi), the
    // ladder builds no chords of its own on the other degrees.
    const droneOnly = !!(lead && (lead.chords || []).some((c) => c && c.type === "root"));
    const bySemis = (list, semis) => (Array.isArray(list) ? list.find((c) => c && mod12(c.semis) === semis && shapes.type(c.type)) : null) || null;

    // Thirds stacked inside a seven-note scale.
    let stackedTriads = [];
    let stackedSevenths = [];
    if (set.length === 7) {
      const c = lib.chords(tonic, set, { sevenths: true, prefer: acc });
      if (c && c.mode === "stacked") { stackedTriads = c.triads || []; stackedSevenths = c.sevenths || []; }
    }
    const stackedType = (list, i) => {
      const ch = list[i];
      return ch && ch.standard && has(QUALITY_TO_TYPE, ch.quality) ? QUALITY_TO_TYPE[ch.quality] : null;
    };

    const steps = set.map((semis, i) => {
      const label = labels[i];
      const make = (typeId, from, w, extra) => chordOn(ctx, semis, label, typeId, from, w, extra);
      const mainHit = lead ? bySemis(lead.chords, semis) : null;
      const rowHit = row ? bySemis(row.chords, semis) : null;
      const taught = mainHit || rowHit;                 // the teacher's chord here
      const taughtWho = mainHit ? who : rowHit ? rowWho : "";

      // The chord.
      let chord = null;
      let seventh = null;
      // The teacher's chord is the chord here, whatever its size: Zotos's
      // four-note diminished chord on the flat 2nd of Hijaz stands in for the
      // major triad that stacking thirds would give.
      if (taught) {
        // The teacher may write the chord from another root: the same notes.
        const at = typeof taught.as === "number" ? mod12(taught.as) : semis;
        chord = chordOn(ctx, at, label, taught.type, "teacher", taughtWho, at !== semis ? { writtenFrom: at } : null);
        if (chord && SEVENTH_TYPES.has(taught.type)) seventh = chord;
      }
      if (!chord && !droneOnly) {
        const st = stackedType(stackedTriads, i);
        if (st && TRIAD_ORDER.indexOf(st) >= 0) chord = make(st, "stacked", "");
      }
      // Scales that are not seven notes long have no thirds to stack: there
      // the fullest plain triad inside the scale stands. A seven-note scale
      // whose stacked thirds give no plain triad gets no chord on that degree.
      if (!chord && !droneOnly && set.length !== 7) {
        const fit = TRIAD_ORDER.find((typeId) => fitsScale(ctx, semis, typeId));
        if (fit) chord = make(fit, "fits", "");
      }
      const altHit = taught && taught.alt && shapes.type(taught.alt) ? make(taught.alt, "teacher", taughtWho) : null;
      // The 7th. On a degree where a teacher gives a plain chord there is a
      // 7th only if he names one: Zotos wants no 7th on the 5th of Rast. On
      // the other degrees a 7th has to sit on the same triad as the chord.
      if (!seventh && altHit && SEVENTH_TYPES.has(altHit.type)) seventh = altHit;
      const agrees = (typeId) => !!chord && chord.from !== "teacher" && UNDER[typeId] === chord.type;
      if (!seventh) {
        const st = stackedType(stackedSevenths, i);
        if (st && agrees(st)) seventh = make(st, "stacked", "");
      }
      if (!seventh) {
        const fit = SEVENTH_ORDER.find((typeId) => agrees(typeId) && fitsScale(ctx, semis, typeId));
        if (fit) seventh = make(fit, "fits", "");
      }
      const five = make("five", fitsScale(ctx, semis, "five") ? "fits" : "plain", "");
      const root = make("root", "plain", "");

      return {
        index: i, semis, degree: label, noteName: names[i], rootPc: mod12(rootPc + semis),
        main: !!mainHit,
        cadence: !!(lead && bySemis(lead.cadence, semis)),
        bracket: !!(rowHit && rowHit.bracket),
        chords: { root, five, chord, seventh },
        alt: altHit
      };
    });

    // Chords with the very same notes on different degrees (the four names of
    // one diminished 7th): each later one says which it repeats.
    const pcsKey = (ch) => shapes.type(ch.type).iv.map((iv) => mod12(ch.rootPc + iv)).sort((a, b) => a - b).join(",");
    const firstWith = {};
    steps.forEach((s) => {
      const ch = s.chords.chord;
      if (!ch || shapes.type(ch.type).iv.length < 3) return;
      const key = pcsKey(ch);
      if (has(firstWith, key)) ch.twin = firstWith[key];
      else firstWith[key] = ch.roman;
    });

    // Teacher chords the steps do not already show.
    const extras = [];
    const shown = (semis, typeId) => {
      const step = steps.find((s) => s.semis === semis);
      if (!step) return false;
      const c = step.chords;
      // A 7th chord on the step already covers its own triad.
      return [c.chord, c.seventh, step.alt].some((x) => x && (x.type === typeId || UNDER[x.type] === typeId));
    };
    sets.forEach((s) => {
      const list = (s.chords || []).map((c) => ({ c, why: "main" })).concat((s.cadence || []).map((c) => ({ c, why: "cadence" })));
      list.forEach(({ c, why }) => {
        // The root alone is a depth of every degree, never an extra chord.
        if (!c || !shapes.type(c.type) || c.type === "root") return;
        const semis = mod12(c.semis);
        [c.type, c.alt].forEach((typeId) => {
          if (!typeId || !shapes.type(typeId) || shown(semis, typeId)) return;
          if (extras.some((e) => e.semis === semis && e.type === typeId)) return;
          const i = set.indexOf(semis);
          const label = i >= 0 ? labels[i] : OUTSIDE_LABEL[semis];
          const made = chordOn(ctx, semis, label, typeId, "teacher", s.teacher, { semis, why, degree: label });
          if (made) extras.push(made);
        });
      });
    });

    // Any chord in this key, named the way the ladder names it: a chord of a
    // progression that the steps and extras may or may not show.
    const chordAt = (semis, typeId) => {
      const s = mod12(Number(semis) || 0);
      if (!shapes.type(typeId)) return null;
      const i = set.indexOf(s);
      const label = i >= 0 ? labels[i] : OUTSIDE_LABEL[s];
      return chordOn(ctx, s, label, typeId, "plain", "", { semis: s, degree: label });
    };
    const degreeOf = (semis) => { const i = set.indexOf(mod12(semis)); return i >= 0 ? labels[i] : ""; };

    return { steps, extras, teacher: who, sets, row, depths: DEPTHS, chordAt, degreeOf, noteName: plainName };
  }

  // The chord a step gives at a depth. When the step has nothing at that
  // depth the next shallower one is returned and `fellBack` says so.
  function pick(step, depth) {
    if (!step) return null;
    const order = DEPTH_IDS.slice(0, Math.max(1, DEPTH_IDS.indexOf(depth) + 1)).reverse();
    for (let k = 0; k < order.length; k++) {
      const key = order[k];
      const c = step.chords[key];
      // A root-and-5th whose 5th is not in the scale is not offered by default.
      if (!c) continue;
      if (key === "five" && depth !== "five" && !c.fits) continue;
      return Object.assign({}, c, { depth: key, fellBack: key !== depth });
    }
    return Object.assign({}, step.chords.root, { depth: "root", fellBack: depth !== "root" });
  }

  window.ScaleChords = { DEPTHS, QUALITY_TO_TYPE, ladder, pick, numeral };
})();

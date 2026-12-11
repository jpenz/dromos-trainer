/* chord-shapes.js: every playable grip of a chord on a fretted instrument.
 * Pure logic, no DOM. Exposes window.ChordShapes.
 *
 * A grip is one fret (or "not played") per course. The search walks the
 * courses in physical order and keeps a grip when:
 *   - the played courses are neighbours (no dead course inside a strum),
 *   - every tone the chord needs is there (a plain 5th may be left out of a
 *     four-note chord; nothing else may),
 *   - the fretted notes fit one hand: the distance in millimetres between
 *     the lowest and highest fretted fret is inside the reach limit for the
 *     instrument's scale length, and four fingers (one of them may barre)
 *     cover it.
 * Reach is measured on the real neck, not in frets: three frets at the nut
 * of a 71 cm laouto are wider than four frets at the nut of a guitar.
 *
 * The bass of a grip is its lowest SOUNDING note, never its lowest course:
 * on the steriano laouto (C3 G2 D3 A3) the G course sounds below the C
 * course. The thick string of an octave course is the one that counts.
 */
(function () {
  "use strict";

  const mod12 = (n) => ((n % 12) + 12) % 12;

  // role -> colour family (DESIGN.md note roles) and scale-degree number.
  const ROLE = {
    R:   { label: "R",   long: "root",           group: "root",    degree: 1 },
    2:   { label: "2",   long: "2nd",            group: "other",   degree: 2 },
    b3:  { label: "♭3",  long: "minor 3rd",      group: "third",   degree: 3 },
    3:   { label: "3",   long: "major 3rd",      group: "third",   degree: 3 },
    4:   { label: "4",   long: "4th",            group: "other",   degree: 4 },
    b5:  { label: "♭5",  long: "flat 5th",       group: "fifth",   degree: 5 },
    5:   { label: "5",   long: "5th",            group: "fifth",   degree: 5 },
    "#5":{ label: "♯5",  long: "sharp 5th",      group: "fifth",   degree: 5 },
    6:   { label: "6",   long: "6th",            group: "seventh", degree: 6 },
    bb7: { label: "♭♭7", long: "diminished 7th", group: "seventh", degree: 7 },
    b7:  { label: "♭7",  long: "minor 7th",      group: "seventh", degree: 7 },
    7:   { label: "7",   long: "major 7th",      group: "seventh", degree: 7 }
  };

  // iv: semitones above the root. roles: one per tone. optional: tones a grip
  // may leave out (only ever the plain 5th of a four-note chord).
  function T(id, name, symbol, iv, roles, optional, family) {
    return Object.freeze({
      id, name, symbol,
      iv: Object.freeze(iv), roles: Object.freeze(roles),
      optional: Object.freeze(optional || []), family,
      formula: roles.map((r) => (r === "R" ? "1" : ROLE[r].label)).join(" ")
    });
  }
  const TYPES = Object.freeze([
    T("maj",  "major",              "",      [0, 4, 7],     ["R", "3", "5"], [], "triad"),
    T("min",  "minor",              "m",     [0, 3, 7],     ["R", "b3", "5"], [], "triad"),
    // The root alone: one note, or the same note on several courses.
    T("root", "root only",          "",      [0],           ["R"], [], "triad"),
    T("five", "open fifth",         "5",     [0, 7],        ["R", "5"], [], "triad"),
    T("sus4", "suspended 4th",      "sus4",  [0, 5, 7],     ["R", "4", "5"], [], "triad"),
    T("sus2", "suspended 2nd",      "sus2",  [0, 2, 7],     ["R", "2", "5"], [], "triad"),
    T("dim",  "diminished",         "°",     [0, 3, 6],     ["R", "b3", "b5"], [], "triad"),
    T("aug",  "augmented",          "+",     [0, 4, 8],     ["R", "3", "#5"], [], "triad"),
    T("dom7", "dominant 7th",       "7",     [0, 4, 7, 10], ["R", "3", "5", "b7"], [7], "seventh"),
    T("min7", "minor 7th",          "m7",    [0, 3, 7, 10], ["R", "b3", "5", "b7"], [7], "seventh"),
    T("maj7", "major 7th",          "maj7",  [0, 4, 7, 11], ["R", "3", "5", "7"], [7], "seventh"),
    T("six",  "major 6th",          "6",     [0, 4, 7, 9],  ["R", "3", "5", "6"], [7], "seventh"),
    T("min6", "minor 6th",          "m6",    [0, 3, 7, 9],  ["R", "b3", "5", "6"], [7], "seventh"),
    T("m7b5", "half-diminished",    "m7♭5",  [0, 3, 6, 10], ["R", "b3", "b5", "b7"], [], "seventh"),
    T("dim7", "diminished 7th",     "°7",    [0, 3, 6, 9],  ["R", "b3", "b5", "bb7"], [], "seventh")
  ]);
  const TYPE_BY_ID = {};
  TYPES.forEach((t) => { TYPE_BY_ID[t.id] = t; });
  function type(id) { return Object.prototype.hasOwnProperty.call(TYPE_BY_ID, id) ? TYPE_BY_ID[id] : null; }

  // ---- the neck in millimetres ---------------------------------------------
  // Distance from the nut to fret f on an equal-tempered neck.
  function fretMm(scale, f) { return scale * (1 - Math.pow(2, -f / 12)); }
  // How far apart two fretting fingers are when one stops fret lo and the
  // other fret hi. Each sits just behind its fret, so the fret-to-fret
  // distance is the measure.
  function spanMm(scale, lo, hi) { return fretMm(scale, hi) - fretMm(scale, lo); }

  // Reach limits. Calibrated on the guitar (65 cm): frets 1 to 4 are 98 mm,
  // the hand's ordinary position; frets 1 to 5 are 127 mm, the widest stretch
  // a chord book prints. The same hand on a longer neck gets fewer frets.
  const REACH = Object.freeze({ easy: 105, max: 127 });
  const DEFAULT_SCALE = 650;
  function scaleOf(tuning) {
    const s = tuning && Number(tuning.scale);
    return Number.isFinite(s) && s > 300 ? s : DEFAULT_SCALE;
  }
  // Widest fret span inside `limit` mm with the first finger at fret `lo`.
  function reachFrets(scale, lo, limit) {
    let n = 0;
    while (n < 12 && spanMm(scale, lo, lo + n + 1) <= (limit == null ? REACH.max : limit)) n++;
    return n;
  }

  // ---- spelling ------------------------------------------------------------
  const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
  const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
  function parseRoot(name) {
    const text = String(name == null ? "" : name).trim();
    const li = LETTERS.indexOf(text.charAt(0).toUpperCase());
    if (li < 0) return null;
    let acc = 0;
    for (const ch of text.slice(1)) {
      if (ch === "♯" || ch === "#") acc++;
      else if (ch === "♭" || ch === "b") acc--;
    }
    return { letter: li, acc, pc: mod12(LETTER_PC[li] + acc) };
  }
  function accidental(n) { return n > 0 ? "♯".repeat(n) : "♭".repeat(-n); }
  // Note names of a chord, one letter per chord degree: D major is D F♯ A,
  // never D G♭ A. Returns [] for a root it cannot read.
  const PLAIN_SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const PLAIN_FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
  function spell(rootName, typeId) {
    const root = parseRoot(rootName);
    const t = type(typeId);
    if (!root || !t) return [];
    // Diminished chords are written with plain notes, as the laouto theses
    // print them: D flat diminished 7th is D flat, E, G, B flat, not F flat,
    // A double flat, C double flat.
    const plain = typeId === "dim" || typeId === "dim7";
    const sharpRoot = /♯|#/.test(String(rootName));
    return t.iv.map((semis, k) => {
      const li = (root.letter + ROLE[t.roles[k]].degree - 1) % 7;
      const pc = mod12(root.pc + semis);
      let dev = pc - LETTER_PC[li];
      if (dev > 6) dev -= 12;
      if (dev < -6) dev += 12;
      const awkward = Math.abs(dev) > 1 || (dev === -1 && (li === 0 || li === 3)) || (dev === 1 && (li === 2 || li === 6));
      if (plain && k > 0 && awkward) return (sharpRoot ? PLAIN_SHARP : PLAIN_FLAT)[pc];
      return LETTERS[li] + accidental(dev);
    });
  }
  function symbolOf(rootName, typeId) { const t = type(typeId); return t ? String(rootName) + t.symbol : ""; }
  function nameOf(rootName, typeId) { const t = type(typeId); return t ? String(rootName) + " " + t.name : ""; }

  // ---- the search ----------------------------------------------------------
  const INVERSION_NAME = ["Root position", "1st inversion", "2nd inversion", "3rd inversion"];

  // Fingers for the fretted notes of a grip, the way a printed chord chart
  // numbers them. Returns { fingers: {course: 1..4}, barre: null | {fret,
  // from, to}, count } or null when four fingers cannot hold it.
  //
  // The notes are taken from the lowest fret up (the course nearer the 4th
  // first on a shared fret). Each takes the next finger; a gap of two or
  // more frets skips fingers, so the hand opens instead of crowding: laouto
  // D is 2-2-4-0 with fingers 1 2 4, A7 is x-2-5-4 with 1 4 3. One exception,
  // as charts print it: a lone low note with two notes together two frets up
  // is 1 2 3 (F minor 0-1-3-3), the index reaching back.
  //
  // The index bars the lowest fret when it has to: more than four fretted
  // notes, or two notes on the lowest fret with two or more fretted courses
  // between them (C minor 3-5-5-3). One course between is still separate
  // fingers: guitar D, x-x-0-2-3-2, is 1 3 2. `wantBarre` also bars any two or
  // more notes that share the lowest fret (the Mystakidis way).
  function fingering(frets, wantBarre) {
    const fretted = [];
    frets.forEach((f, course) => { if (f != null && f > 0) fretted.push({ course, fret: f }); });
    if (!fretted.length) return { fingers: {}, barre: null, count: 0 };
    fretted.sort((a, b) => a.fret - b.fret || a.course - b.course);
    const lo = fretted[0].fret;
    const group = fretted.filter((n) => n.fret === lo);
    // A barre lies across every course between its ends, so none of them may
    // be an open course (the barre would stop it).
    let barreOk = group.length >= 2;
    let inside = 0;
    if (barreOk) {
      const from = group[0].course;
      const to = group[group.length - 1].course;
      for (let c = from; c <= to; c++) {
        if (frets[c] === 0) barreOk = false;
        else if (frets[c] != null && frets[c] > lo) inside++;
      }
    }
    const between = inside >= 2;
    const useBarre = barreOk && (fretted.length > 4 || between || (wantBarre && fretted.length >= 3));
    const list = useBarre ? fretted.filter((n) => n.fret !== lo) : fretted;
    const start = useBarre ? 1 : 0;
    if (start + list.length > 4) return null;
    const given = [];
    let prev = start;
    let prevFret = lo;
    for (let i = 0; i < list.length; i++) {
      const left = list.length - 1 - i;
      const step = prev === 0 ? 1 : Math.max(1, list[i].fret - prevFret);
      const finger = Math.min(prev + step, 4 - left);
      if (finger <= prev) return null;
      given.push(finger);
      prev = finger;
      prevFret = list[i].fret;
    }
    if (!useBarre && list.length === 3 && list[1].fret === list[2].fret
      && list[1].fret - list[0].fret === 2) { given[1] = 2; given[2] = 3; }
    const fingers = {};
    if (useBarre) group.forEach((n) => { fingers[n.course] = 1; });
    list.forEach((n, i) => { fingers[n.course] = given[i]; });
    return {
      fingers,
      barre: useBarre ? { fret: lo, from: group[0].course, to: group[group.length - 1].course } : null,
      count: start + list.length
    };
  }

  function build(tuning, rootPc, t, frets, scale, opts) {
    const open = tuning.open;
    const partner = Array.isArray(tuning.octaves) ? tuning.octaves : [];
    const notes = [];
    let lo = Infinity, hi = -Infinity, opens = 0;
    frets.forEach((f, course) => {
      if (f == null) return;
      const midi = open[course] + f;
      const k = t.iv.indexOf(mod12(midi - rootPc));
      const role = t.roles[k];
      notes.push({
        course, fret: f, midi, pc: mod12(midi), role,
        roleLabel: ROLE[role].label, group: ROLE[role].group,
        octaveMidi: partner[course] != null ? partner[course] + f : null,
        finger: 0
      });
      if (f === 0) opens++; else { if (f < lo) lo = f; if (f > hi) hi = f; }
    });
    const fretted = notes.length - opens;
    const mm = fretted > 1 ? spanMm(scale, lo, hi) : 0;
    const hand = fingering(frets, !!(opts && opts.barre));
    if (!hand) return null;
    notes.forEach((n) => { if (n.fret > 0) n.finger = hand.fingers[n.course]; });

    const bass = notes.reduce((a, b) => (b.midi < a.midi ? b : a));
    const present = new Set(notes.map((n) => n.role));
    const missing = t.roles.filter((r) => !present.has(r));
    const counts = {};
    notes.forEach((n) => { counts[n.role] = (counts[n.role] || 0) + 1; });
    const doubled = t.roles.filter((r) => counts[r] > 1);
    const inversion = t.roles.indexOf(bass.role);
    // The course that carries the lowest root: grips with the root on the
    // same course are one family and move up the neck as one shape.
    const roots = notes.filter((n) => n.role === "R");
    const rootCourse = roots.length ? roots.reduce((a, b) => (b.midi < a.midi ? b : a)).course : null;
    const thick = notes.map((n) => n.midi);
    const range = Math.max.apply(null, thick) - Math.min.apply(null, thick);
    const lowFret = fretted ? lo : 0;
    const highFret = fretted ? hi : 0;
    const effort = mm <= 75 && hand.count <= 3 && !hand.barre ? "easy" : mm <= REACH.easy ? "medium" : "stretch";
    let zone;
    if (!fretted || (opens && highFret <= 5)) zone = "open";
    else if (lowFret <= 4) zone = "low";
    else if (lowFret <= 8) zone = "mid";
    else zone = "upper";

    // Lower is better. A fuller strum outweighs a slightly wider hand; a
    // doubled 3rd and a non-root bass cost a little.
    const score = mm / 40 + hand.count * 0.5 + (hand.barre ? 0.6 : 0) + lowFret * 0.12
      - notes.length * 0.9 - (missing.length ? 0 : 1.2)
      + (counts["3"] > 1 || counts.b3 > 1 ? 0.5 : 0) + (inversion > 0 ? 0.25 : 0)
      + (opens && highFret > 7 ? 0.8 : 0) - (notes.length === open.length ? 1 : 0);

    return {
      id: frets.map((f) => (f == null ? "x" : String(f))).join("-"),
      frets: frets.slice(),
      notes,
      bass: { course: bass.course, fret: bass.fret, midi: bass.midi, pc: bass.pc, role: bass.role, roleLabel: bass.roleLabel },
      inversion,
      inversionName: t.roles.length === 1 ? "Root only" : t.roles.length === 2
        ? (inversion === 0 ? "Root in the bass" : "5th in the bass")
        : (INVERSION_NAME[inversion] || "Root position"),
      rootCourse, movable: opens === 0,
      complete: missing.length === 0, missing, doubled,
      lowFret, highFret, fretSpan: fretted > 1 ? hi - lo : 0,
      mm: Math.round(mm), effort,
      fingerCount: hand.count, barre: hand.barre,
      opens, courses: notes.length, allCourses: notes.length === open.length,
      voicing: range <= 11 ? "close" : "spread", rangeSemitones: range,
      zone, score: Math.round(score * 1000) / 1000
    };
  }

  /* Every grip of the chord. tuning = { open, octaves?, frets, scale? }.
   * opts: { maxFret (default 15), maxMm (default REACH.max), barre (prefer a
   * first-finger barre when two or more notes share the lowest fret),
   * minCourses }. Sorted by position up the neck, then by score. */
  function shapes(tuning, rootPc, typeId, opts) {
    const t = type(typeId);
    if (!t || !tuning || !Array.isArray(tuning.open) || !tuning.open.length) return [];
    const o = opts || {};
    const open = tuning.open;
    const n = open.length;
    const scale = scaleOf(tuning);
    const top = Math.min(Number.isFinite(o.maxFret) ? o.maxFret : 15, tuning.frets || 24);
    const limit = Number.isFinite(o.maxMm) ? o.maxMm : REACH.max;
    const root = mod12(rootPc);
    const tones = new Set(t.iv.map((s) => mod12(root + s)));
    // Tones a grip must hold. With fewer courses than tones (a four-note
    // chord on the three-course bouzouki) one more tone has to go: the 5th of
    // any kind first, then the root. The 3rd and the 7th name the chord.
    let need = t.iv.filter((s) => t.optional.indexOf(s) < 0);
    while (need.length > n) {
      const fifth = need.find((s) => ROLE[t.roles[t.iv.indexOf(s)]].group === "fifth");
      need = need.filter((s) => s !== (fifth != null ? fifth : 0));
    }
    const needed = need.map((s) => mod12(root + s));
    const minCourses = Number.isFinite(o.minCourses) ? o.minCourses : Math.min(n, needed.length);

    const options = open.map((midi) => {
      const list = [null];
      for (let f = 0; f <= top; f++) if (tones.has(mod12(midi + f))) list.push(f);
      return list;
    });

    const out = [];
    const frets = new Array(n).fill(null);
    // state: 0 = nothing played yet, 1 = inside the played block, 2 = after it
    (function walk(course, state, lo, hi) {
      if (course === n) {
        let played = 0;
        const have = new Set();
        for (let c = 0; c < n; c++) if (frets[c] != null) { played++; have.add(mod12(open[c] + frets[c])); }
        if (played < minCourses) return;
        for (const pc of needed) if (!have.has(pc)) return;
        const shape = build(tuning, root, t, frets, scale, o);
        if (shape) out.push(shape);
        return;
      }
      for (const f of options[course]) {
        if (f == null) {
          frets[course] = null;
          walk(course + 1, state === 1 ? 2 : state, lo, hi);
          continue;
        }
        if (state === 2) continue;                       // a dead course inside the strum
        let nlo = lo, nhi = hi;
        if (f > 0) {
          nlo = Math.min(lo, f); nhi = Math.max(hi, f);
          if (nhi > nlo && spanMm(scale, nlo, nhi) > limit) continue;
        }
        frets[course] = f;
        walk(course + 1, 1, nlo, nhi);
      }
      frets[course] = null;
    })(0, 0, Infinity, -Infinity);

    // A grip that is another grip with a course left out is noise unless
    // leaving it out changes something a player cares about: the bass note,
    // how many fingers it takes, or whether the index has to bar.
    const kept = out.filter((b) => !out.some((a) => a !== b && a.courses > b.courses
      && b.frets.every((f, c) => f == null || f === a.frets[c])
      && a.bass.role === b.bass.role && a.fingerCount === b.fingerCount && a.mm === b.mm
      && (!a.barre || !!b.barre)
      && a.complete >= b.complete));

    const zoneRank = { open: 0, low: 1, mid: 2, upper: 3 };
    return kept.sort((a, b) => zoneRank[a.zone] - zoneRank[b.zone] || a.lowFret - b.lowFret || a.score - b.score);
  }

  // The short list a player meets first: the best grip for each bass note in
  // each part of the neck. `per` grips per cell (default 1).
  function core(list, per) {
    const take = Math.max(1, per || 1);
    const seen = {};
    return list.slice().sort((a, b) => a.score - b.score).filter((s) => {
      const key = s.zone + ":" + s.inversion;
      seen[key] = (seen[key] || 0) + 1;
      return seen[key] <= take;
    }).sort((a, b) => a.lowFret - b.lowFret || a.inversion - b.inversion || a.score - b.score);
  }

  // Read a grip back: which chords, if any, do these frets spell? frets has
  // one entry per course (null = not played). Returns [{rootPc, typeId,
  // bassRole}] with the root-in-bass reading first.
  function identify(tuning, frets) {
    if (!tuning || !Array.isArray(frets)) return [];
    const pitches = [];
    frets.forEach((f, c) => { if (f != null && c < tuning.open.length) pitches.push(tuning.open[c] + f); });
    if (pitches.length < 2) return [];
    const pcs = Array.from(new Set(pitches.map(mod12)));
    const bassPc = mod12(Math.min.apply(null, pitches));
    const found = [];
    for (let root = 0; root < 12; root++) {
      TYPES.forEach((t) => {
        const tonePcs = t.iv.map((s) => mod12(root + s));
        if (!pcs.every((pc) => tonePcs.indexOf(pc) >= 0)) return;
        const need = t.iv.filter((s) => t.optional.indexOf(s) < 0).map((s) => mod12(root + s));
        if (!need.every((pc) => pcs.indexOf(pc) >= 0)) return;
        found.push({ rootPc: root, typeId: t.id, bassRole: t.roles[tonePcs.indexOf(bassPc)], exact: pcs.length === t.iv.length });
      });
    }
    return found.sort((a, b) => (b.exact - a.exact) || ((a.bassRole === "R" ? 0 : 1) - (b.bassRole === "R" ? 0 : 1))
      || (type(a.typeId).iv.length - type(b.typeId).iv.length));
  }

  window.ChordShapes = {
    TYPES, ROLE, REACH, INVERSION_NAME,
    type, spell, symbolOf, nameOf, parseRoot,
    fretMm, spanMm, reachFrets, scaleOf,
    shapes, core, fingering, identify
  };
})();

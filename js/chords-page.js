/* chords-page.js: the Chords page. Two ways in. "In a scale": pick a key and
 * a scale, read the chord on every degree by number (I, ♭II, iv, V, ♭VII) at
 * the depth a player actually uses (the root alone, root and 5th, the chord,
 * the chord with its 7th), and see the whole family in one part of the neck.
 * "Any chord": pick a root and a type. Either way, see every way to hold the
 * chord in every part of the neck, pick one, hear it.
 *
 * window.ChordsModel is pure logic (no DOM): the stored state and its
 * cleaner, the share link, the number row, the family grid, the
 * inversion-by-position matrix, the chord box drawing, the plain-word
 * sentences and the chips from the scale and from laouto teachers.
 * window.ChordsPage is the controller. Like js/explorer.js it reaches the app
 * only through the host object app.js passes to mount().
 *
 * The grips come from js/chord-shapes.js (window.ChordShapes); the chords of
 * a scale by number from js/scale-chords.js (window.ScaleChords); teaching
 * data from js/chord-practice.js (window.ChordPractice). The bass of a grip
 * is its lowest SOUNDING note: on the laouto (C3 G2 D3 A3) that is usually
 * the G course, never simply course index 0.
 */
(function () {
  "use strict";

  const mod12 = (n) => ((n % 12) + 12) % 12;
  const SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
  const CS = () => window.ChordShapes;
  const CP = () => window.ChordPractice;
  const SC = () => window.ScaleChords;
  const has = (obj, key) => !!obj && Object.prototype.hasOwnProperty.call(obj, key);

  const MAIN_TYPES = ["maj", "min", "root", "five", "dom7", "min7", "maj7"];
  const MORE_TYPES = ["sus4", "sus2", "dim", "aug", "six", "min6", "m7b5", "dim7"];
  const TYPE_LABEL = {
    maj: "Major", min: "Minor", root: "Root", five: "5", dom7: "7", min7: "m7", maj7: "maj7",
    sus4: "sus4", sus2: "sus2", dim: "dim", aug: "aug", six: "6", min6: "m6", m7b5: "m7♭5", dim7: "°7"
  };
  const TYPE_TITLE = { root: "The root alone", five: "Root and 5th, no 3rd" };
  const LABEL_MODES = ["tones", "notes", "fingers"];
  const MODES = ["scale", "chord"];
  const DEPTHS = ["root", "five", "chord", "seventh"];
  const DEPTH_LABEL = { root: "Root", five: "Root + 5th", chord: "Chord", seventh: "7th" };
  // What a depth is, for instruments with no teacher data. No teaching claim.
  const DEPTH_PLAIN = {
    root: "The root of each degree, alone.",
    five: "The root and 5th of each degree, no 3rd.",
    chord: "The whole chord on each degree, with its 3rd.",
    seventh: "The chord with its 7th, where one fits."
  };
  const BIG = ["numbers", "names"];
  const GRIDS = ["chord", "family"];
  const BASSES = ["any", "root", "third", "fifth"];
  const BASS_LABEL = { any: "Any (best grip)", root: "Root in the bass", third: "3rd", fifth: "5th" };
  const BASS_BRIEF = { any: "Any", root: "Root", third: "3rd", fifth: "5th" };
  const ZONES = Object.freeze([
    Object.freeze({ id: "open", label: "Open", short: "Open" }),
    Object.freeze({ id: "low", label: "Hand at frets 1 to 4", short: "Frets 1 to 4" }),
    Object.freeze({ id: "mid", label: "Hand at frets 5 to 8", short: "Frets 5 to 8" }),
    Object.freeze({ id: "upper", label: "Hand at fret 9 and up", short: "Fret 9 and up" })
  ]);
  const ZONE_IDS = ZONES.map((z) => z.id);
  const zoneShort = (label) => { const z = ZONES.find((x) => x.label === label); return z ? z.short : label; };
  // A cell offers its best few grips, not every fingering the search finds.
  const CELL_MAX = 6;
  const DEFAULTS = Object.freeze({
    root: 2, acc: "sharp", type: "maj", grip: "", barre: false, reach: "all", labels: "tones", sound: true,
    mode: "scale", depth: "chord", degree: "s0", big: "numbers", grid: "chord", bass: "any"
  });
  const GRIP_RE = /^(x|\d{1,2})(-(x|\d{1,2})){0,11}$/;
  const TILE_RE = /^[sx]\d{1,2}$/;
  const SCALE_ID_RE = /^[a-z][a-z0-9_]{0,40}$/;
  const NUMBER_WORD = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
  const ORDINAL = { 2: "2nd", 3: "3rd", 4: "4th", 5: "5th", 6: "6th", 7: "7th" };

  // ScaleLibrary chord quality ids -> ChordShapes type ids. Qualities with no
  // entry (minor major 7th and the altered sevenths) have no grip type here.
  const QUALITY_TO_TYPE = Object.freeze({
    maj: "maj", min: "min", dim: "dim", aug: "aug",
    maj7: "maj7", dom7: "dom7", m7: "min7", m7b5: "m7b5", dim7: "dim7"
  });
  function typeForQuality(quality) { return has(QUALITY_TO_TYPE, quality) ? QUALITY_TO_TYPE[quality] : null; }

  // ---- names ----------------------------------------------------------------
  function rootName(pc, acc) {
    const EM = window.ExplorerModel;
    if (EM && typeof EM.rootName === "function") return EM.rootName(pc, acc);
    return (acc === "sharp" ? SHARP : FLAT)[mod12(pc)];
  }
  function words(name) {
    return String(name == null ? "" : name)
      .replace(/♭♭/g, " double flat").replace(/♯♯/g, " double sharp")
      .replace(/♭/g, " flat").replace(/♯/g, " sharp").replace(/°/g, " diminished ").replace(/ø/g, " half diminished ");
  }
  // A numeral for a screen reader: "♭ii°7" with type dim7 is "flat 2,
  // diminished 7th"; "V5" with type five is "5, root and 5th".
  const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7 };
  const TYPE_SPOKEN = { root: "root", five: "root and 5th" };
  function numeralWords(roman, typeId) {
    const m = /^([♭♯]*)([ivIV]+)/.exec(String(roman || ""));
    if (!m) return words(roman);
    const acc = m[1].replace(/♭/g, "flat ").replace(/♯/g, "sharp ");
    const n = ROMAN[m[2].toLowerCase()];
    const t = CS() && CS().type(typeId);
    const kind = has(TYPE_SPOKEN, typeId) ? TYPE_SPOKEN[typeId] : t ? t.name : "";
    return (acc + (n || m[2])) + (kind ? ", " + kind : "");
  }
  function isType(id) { return !!(CS() && CS().type(id)); }
  function listWords(items) {
    if (items.length <= 1) return items.join("");
    return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
  }
  // The short name of whoever a chord is reported from: a teacher's surname,
  // or the whole name of a practice ("Older players").
  function teacherShort(who) {
    const practice = CP();
    const full = practice && has(practice.TEACHERS, who) ? practice.TEACHERS[who] : "";
    if (!full) return "";
    // "Parakalamos players today" fits a tile as "Parakalamos".
    if (/ players today$/.test(full)) return full.replace(/ players today$/, "");
    return /players/.test(full) ? full : full.split(" ").pop();
  }
  function teacherFull(who) {
    const practice = CP();
    return practice && has(practice.TEACHERS, who) ? practice.TEACHERS[who] : "";
  }
  // "Sarakatsianos 2011" from the source's full citation.
  function shortCite(sourceId) {
    const practice = CP();
    const s = practice && has(practice.SOURCES, sourceId) ? practice.SOURCES[sourceId] : null;
    if (!s) return "";
    const author = /^(?:[A-Z]\.\s)?([^,]+)/.exec(s.cite);
    const year = /(\d{4})(?!.*\d{4})/.exec(s.cite);
    return (author ? author[1] : s.cite) + (year ? " " + year[1] : "");
  }

  // ---- stored state (also used by js/profiles.js) ----------------------------
  function cleanPrefs(raw) {
    const r = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    // Saved before the page had modes (v118): the player was on a chord, so
    // keep it. Nothing saved at all opens on the scale.
    const legacy = Object.keys(r).length > 0 && !has(r, "mode");
    const one = (value, list, fallback) => (typeof value === "string" && list.indexOf(value) >= 0 ? value : fallback);
    return {
      v: 1,
      root: Number.isInteger(r.root) && r.root >= 0 && r.root < 12 ? r.root : DEFAULTS.root,
      acc: r.acc === "flat" ? "flat" : r.acc === "sharp" ? "sharp" : DEFAULTS.acc,
      type: one(r.type, MAIN_TYPES.concat(MORE_TYPES), DEFAULTS.type),
      grip: typeof r.grip === "string" && GRIP_RE.test(r.grip) ? r.grip : "",
      barre: r.barre === true,
      reach: r.reach === "easy" ? "easy" : "all",
      labels: one(r.labels, LABEL_MODES, DEFAULTS.labels),
      sound: r.sound !== false,
      mode: legacy ? "chord" : one(r.mode, MODES, DEFAULTS.mode),
      depth: one(r.depth, DEPTHS, DEFAULTS.depth),
      degree: typeof r.degree === "string" && TILE_RE.test(r.degree) ? r.degree : DEFAULTS.degree,
      big: one(r.big, BIG, DEFAULTS.big),
      grid: one(r.grid, GRIDS, DEFAULTS.grid),
      bass: one(r.bass, BASSES, DEFAULTS.bass)
    };
  }
  const defaults = () => cleanPrefs(null);

  // ---- share link -------------------------------------------------------------
  const DEPTH_CODE = { root: "r", five: "f", chord: "c", seventh: "7" };
  const BASS_CODE = { any: "a", root: "r", third: "3", fifth: "5" };
  const decodeMap = (map) => Object.keys(map).reduce((o, k) => { o[map[k]] = k; return o; }, {});
  const DEPTH_FROM = decodeMap(DEPTH_CODE);
  const BASS_FROM = decodeMap(BASS_CODE);
  // scale = { id, rootPc } (the app's key and the Fretboard page's scale);
  // only a library scale travels, never a player's own saved one.
  // A scale-mode link needs a library scale; with none (a saved scale, a
  // custom board) the link opens the chord itself, in Any chord mode.
  function linkScale(st, scale) {
    return st.mode !== "chord" && scale && typeof scale.id === "string" && SCALE_ID_RE.test(scale.id) && Number.isInteger(scale.rootPc);
  }
  function encodeHash(st, tuningId, scale) {
    const withScale = linkScale(st, scale);
    const parts = [["i", tuningId], ["r", st.root], ["a", st.acc === "flat" ? "f" : "s"], ["t", st.type]];
    if (st.grip) parts.push(["g", st.grip]);
    parts.push(["m", withScale ? "s" : "c"], ["d", DEPTH_CODE[st.depth] || "c"], ["n", st.degree], ["f", st.grid === "family" ? "f" : "c"], ["b", BASS_CODE[st.bass] || "a"]);
    // The key's spelling travels too, so G flat does not open as F sharp.
    if (withScale) parts.push(["s", scale.id], ["k", mod12(scale.rootPc)], ["y", scale.acc === "flat" ? "f" : "s"]);
    return "#chords?" + parts.map(([k, v]) => k + "=" + encodeURIComponent(String(v))).join("&");
  }
  // Null unless the hash is a Chords link. Each field is checked on its own.
  function decodeHash(hash, tuningIds) {
    try {
      const m = /^#?chords(?:\?(.*))?$/.exec(String(hash == null ? "" : hash));
      if (!m) return null;
      // "#chords" alone is the page's address, not a shared chord: it opens
      // the page as the player left it.
      if (!m[1]) return null;
      const q = {};
      String(m[1] || "").slice(0, 400).split("&").forEach((pair) => {
        const i = pair.indexOf("=");
        if (i !== 1) return;
        let v;
        try { v = decodeURIComponent(pair.slice(i + 1)); } catch (error) { return; }
        if (v.length <= 60) q[pair.charAt(0)] = v;
      });
      const ids = Array.isArray(tuningIds) ? tuningIds : [];
      const patch = {};
      const own = (o, k) => typeof k === "string" && has(o, k);
      if (/^\d{1,2}$/.test(q.r || "") && Number(q.r) < 12) patch.root = Number(q.r);
      if (q.a === "s" || q.a === "f") patch.acc = q.a === "s" ? "sharp" : "flat";
      if (typeof q.t === "string" && MAIN_TYPES.concat(MORE_TYPES).indexOf(q.t) >= 0) patch.type = q.t;
      if (typeof q.g === "string" && GRIP_RE.test(q.g)) patch.grip = q.g;
      if (q.m === "s" || q.m === "c") patch.mode = q.m === "c" ? "chord" : "scale";
      if (own(DEPTH_FROM, q.d)) patch.depth = DEPTH_FROM[q.d];
      if (typeof q.n === "string" && TILE_RE.test(q.n)) patch.degree = q.n;
      if (q.f === "c" || q.f === "f") patch.grid = q.f === "f" ? "family" : "chord";
      if (own(BASS_FROM, q.b)) patch.bass = BASS_FROM[q.b];
      let scale = null;
      const lib = window.ScaleLibrary;
      // Only a scale-mode link moves the player's key and scale.
      if (patch.mode === "scale" && typeof q.s === "string" && SCALE_ID_RE.test(q.s) && /^\d{1,2}$/.test(q.k || "") && Number(q.k) < 12 && (!lib || lib.get(q.s))) {
        scale = { id: q.s, key: Number(q.k) };
        if (q.y === "s" || q.y === "f") scale.acc = q.y === "f" ? "flat" : "sharp";
      }
      return { tuningId: ids.indexOf(q.i) >= 0 ? q.i : null, patch, scale };
    } catch (error) {
      return null;
    }
  }
  // What a decoded link does to the app's key and scale: nothing unless it is
  // a scale-mode link with a library scale.
  function applyLinkScale(decoded, h) {
    const sc0 = decoded && decoded.scale;
    if (!sc0 || !decoded.patch || decoded.patch.mode !== "scale" || !h) return false;
    if (h.setKey) h.setKey(sc0.key);
    if (h.setScale) h.setScale(sc0.id);
    if (sc0.acc && h.setScaleAcc) h.setScaleAcc(sc0.acc);
    return true;
  }
  // The chord a link describes over the player's own options. A link with no
  // mode (made before the page had one) opens the chord it names.
  function applyShared(st, decoded) {
    if (!decoded) return st;
    const p = decoded.patch || {};
    return cleanPrefs(Object.assign({}, st, {
      root: DEFAULTS.root, acc: DEFAULTS.acc, type: DEFAULTS.type, grip: "",
      mode: "chord", depth: DEFAULTS.depth, degree: DEFAULTS.degree, grid: DEFAULTS.grid, bass: DEFAULTS.bass
    }, p));
  }

  // ---- the chord ----------------------------------------------------------------
  // name: the root's spelling when the scale gives one (E♯ in C♯), else the
  // page's sharp or flat setting.
  function chordInfo(st, name) {
    const t = CS().type(st.type);
    const rn = typeof name === "string" && name ? name : rootName(st.root, st.acc);
    return {
      rootName: rn,
      type: t,
      title: CS().nameOf(rn, st.type),
      symbol: CS().symbolOf(rn, st.type),
      notes: CS().spell(rn, st.type),
      formula: t ? t.formula : ""
    };
  }
  // Grip search is the slow part (the family grid runs it once per degree),
  // so results are kept by everything the search reads: the instrument and
  // its open notes, root, type, barre and reach. Left-handed only mirrors the
  // drawing. Bounded: the oldest entry goes past GRIP_CACHE_MAX. Callers copy
  // before sorting, so a cached list is never changed.
  const GRIP_CACHE_MAX = 200;
  const gripCache = new Map();
  function gripsFor(tuning, st) {
    const key = [tuning.id, (tuning.open || []).join(","), st.root, st.type, st.barre ? 1 : 0, st.reach === "easy" ? "e" : "a"].join("|");
    if (gripCache.has(key)) return gripCache.get(key);
    const opts = { barre: !!st.barre };
    if (st.reach === "easy") opts.maxMm = CS().REACH.easy;
    const list = CS().shapes(tuning, st.root, st.type, opts);
    if (gripCache.size >= GRIP_CACHE_MAX) gripCache.delete(gripCache.keys().next().value);
    gripCache.set(key, list);
    return list;
  }
  function clearGripCache() { gripCache.clear(); }
  function printedSource(tuningId, rootPc, typeId, gripId) {
    const practice = CP();
    if (!practice || typeof practice.printed !== "function") return null;
    const id = practice.printed(tuningId, rootPc, typeId, gripId);
    return id && has(practice.SOURCES, id) ? id : null;
  }
  // The lowest sounding grip of a list: for the root alone, the place to hit.
  function lowestGrip(list) {
    if (!Array.isArray(list) || !list.length) return null;
    return list.slice().sort((a, b) => a.bass.midi - b.bass.midi || a.notes.length - b.notes.length || a.score - b.score)[0];
  }

  // ---- the matrix: rows are the bass note, columns the part of the neck ---------
  function rowLabel(role) {
    if (role === "R") return "Root in the bass";
    const r = CS().ROLE[role];
    return (r && ORDINAL[r.degree] ? ORDINAL[r.degree] : String(role)) + " in the bass";
  }
  function rowsFor(typeId) {
    const t = CS().type(typeId);
    if (!t) return [];
    return t.roles.map((role, k) => ({ inversion: k, role, label: rowLabel(role) }));
  }
  const byRank = (printed) => (a, b) => (printed(b) ? 1 : 0) - (printed(a) ? 1 : 0) || a.score - b.score;
  // Every cell's grips in score order, a printed grip first.
  // isPrinted(grip) -> truthy when the grip is in a published chart.
  // `keepId` is a grip that must stay in its cell whatever its rank (the one a
  // shared link or a saved state points at).
  function matrix(list, typeId, isPrinted, keepId) {
    const printed = typeof isPrinted === "function" ? isPrinted : () => false;
    return rowsFor(typeId).map((row) => ({
      inversion: row.inversion, role: row.role, label: row.label,
      cells: ZONES.map((zone) => {
        const all = list.filter((g) => g.zone === zone.id && g.inversion === row.inversion).sort(byRank(printed));
        const grips = all.slice(0, CELL_MAX);
        const kept = keepId ? all.find((g) => g.id === keepId) : null;
        if (kept && grips.indexOf(kept) < 0) grips[grips.length - 1] = kept;
        return { zone: zone.id, label: zone.label, inversion: row.inversion, grips };
      })
    }));
  }
  function findCell(rows, gripId) {
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[r].cells.length; c++) {
        const k = rows[r].cells[c].grips.findIndex((g) => g.id === gripId);
        if (k >= 0) return { row: r, col: c, index: k };
      }
    }
    return null;
  }
  // The grip the page opens on: a grip printed in a published chart when there
  // is one (the grip players meet first), else root in the bass in the lowest
  // part of the neck that has one, else the first cell with anything in it.
  function defaultGrip(rows, isPrinted) {
    if (typeof isPrinted === "function") {
      for (const zone of ZONES.map((z, c) => c)) {
        for (const row of rows) { const g = row.cells[zone].grips[0]; if (g && isPrinted(g)) return g; }
      }
    }
    const first = (row) => { for (const cell of row.cells) if (cell.grips.length) return cell.grips[0]; return null; };
    if (rows.length) { const g = first(rows[0]); if (g) return g; }
    for (const row of rows) { const g = first(row); if (g) return g; }
    return null;
  }
  // The grip a chord opens on, whatever its bass: a printed grip first (the
  // lowest one), else the best-ranked grip in the lowest part of the neck that
  // has one, open courses preferred on a tie. On the laouto the G course is the
  // lowest, so asking for the root in the bass pushed D, E and F chords up the
  // neck; the player still taps any cell for another bass.
  function bestGrip(list, isPrinted) {
    const printed = typeof isPrinted === "function" ? isPrinted : () => false;
    const opens = (g) => g.frets.filter((f) => f === 0).length;
    // Four courses or fewer are strummed whole, so a grip that sounds every
    // course, lowest hand first; a guitar keeps its ranking (x32010 for C).
    const few = (g) => g.frets.length <= 4;
    const mutes = (g) => (few(g) ? g.frets.filter((f) => f == null).length : 0);
    const high = (g) => (few(g) ? g.highFret : 0);
    const rank = (a, b) => mutes(a) - mutes(b) || high(a) - high(b) || a.score - b.score || a.highFret - b.highFret || opens(b) - opens(a);
    for (const pass of [(g) => printed(g), () => true]) {
      for (const zone of ZONES) {
        const pool = list.filter((g) => g.zone === zone.id && pass(g)).sort(rank);
        if (pool.length) return pool[0];
      }
    }
    return null;
  }
  // The grip a chord opens on, the one rule for this page and for the small
  // chord charts under the Fretboard page's neck: the root alone on its
  // lowest sounding place; on four courses or fewer the lowest good grip,
  // any bass; else root in the bass in the lowest part of the neck.
  // rows: the chord's matrix when the caller already has it.
  function openingGrip(tuning, list, typeId, isPrinted, rows) {
    if (!Array.isArray(list) || !list.length) return null;
    if (typeId === "root") return lowestGrip(list);
    return (tuning.open.length <= 4 ? bestGrip(list, isPrinted) : null) ||
      defaultGrip(rows || matrix(list, typeId, isPrinted, ""), isPrinted);
  }
  // The first grip of one chord: prefs = { barre, reach } (this page's options).
  function firstGrip(tuning, rootPc, typeId, prefs) {
    if (!tuning || !isType(typeId)) return null;
    const p = prefs || {};
    const root = mod12(rootPc);
    const list = gripsFor(tuning, { root, type: typeId, barre: !!p.barre, reach: p.reach === "easy" ? "easy" : "all" });
    return openingGrip(tuning, list, typeId, (g) => !!printedSource(tuning.id, root, typeId, g.id));
  }
  // Left and right walk the grips in neck order.
  function stepGrip(list, gripId, dir) {
    if (!list.length) return null;
    const at = list.findIndex((g) => g.id === gripId);
    if (at < 0) return list[0];
    return list[Math.max(0, Math.min(list.length - 1, at + (dir < 0 ? -1 : 1)))];
  }
  // Up and down change the bass row, staying in the same part of the neck when
  // it has a grip, else the nearest part that does.
  function stepRow(rows, gripId, dir) {
    const at = findCell(rows, gripId);
    if (!at) return null;
    for (let r = at.row + (dir < 0 ? -1 : 1); r >= 0 && r < rows.length; r += (dir < 0 ? -1 : 1)) {
      const cells = rows[r].cells;
      for (let d = 0; d < cells.length; d++) {
        for (const c of [at.col - d, at.col + d]) if (c >= 0 && c < cells.length && cells[c].grips.length) return cells[c].grips[0];
      }
    }
    return null;
  }

  // ---- the number row: the chord on every degree of a scale ------------------------
  // The ladder of js/scale-chords.js. Teachers' chords only on the laouto:
  // their teaching is for the laouto, so other instruments get the chords
  // the scale's own notes make, with no name attached.
  function ladderFor(scale, laouto) {
    const S = SC();
    if (!S || !scale || !Array.isArray(scale.offsets)) return null;
    return S.ladder({ rootPc: scale.rootPc, acc: scale.acc, offsets: scale.offsets, id: laouto && scale.base ? scale.base : "" });
  }
  // A degree that falls back says what it holds: short flags, the useful part.
  // "No 7th" covers both a 7th the scale lacks and a teacher's plain chord.
  const FELL = { root: "Root only", five: "Root and 5th", chord: "No 7th" };
  // The one small line under a tile: who plays it, or that the scale gives it,
  // or what is missing, and any note the scale does not have.
  // The teacher who leads the row is named once, beside the row (leadLine),
  // so a tile names a teacher only when it is someone else's chord.
  function tileLine(c, lead) {
    const bits = [];
    if (c.fellBack && has(FELL, c.depth)) bits.push(FELL[c.depth]);
    // The same four notes as an earlier degree (one diminished 7th, two names).
    else if (c.twin) bits.push("Same notes as " + c.twin);
    else if (c.from === "teacher" && c.who) { if (c.who !== lead) bits.push(teacherShort(c.who)); }
    else if (c.depth === "root" || c.type === "root") bits.push("Root only");
    else if (c.from === "plain") bits.push("Root and 5th");
    const out = c.outside ? Array.from(c.outside) : [];
    // Root and 5th: the 5th is the scale's problem, not a note the chord adds.
    if (out.length && c.depth === "five") bits.push(listWords(out) + (out.length > 1 ? " are" : " is") + " not in the scale");
    else if (out.length) bits.push("adds " + listWords(out));
    return bits.join(" · ");
  }
  function makeTile(key, c, meta, lead) {
    return {
      key, index: meta.index, extra: !!meta.extra, main: !!meta.main, degree: meta.degree, why: meta.why || "",
      roman: c.roman, symbol: c.symbol, name: c.name, rootPc: c.rootPc, acc: c.acc, type: c.type,
      rootName: (/^[A-G][♯♭]*/.exec(c.symbol) || [rootName(c.rootPc, c.acc)])[0],
      from: c.from, who: c.who || "", outside: Array.from(c.outside || []), fits: !!c.fits,
      depth: c.depth || "chord", fellBack: !!c.fellBack,
      line: tileLine(c, lead)
    };
  }
  // One tile per degree in scale order, then the teachers' extra chords.
  function tiles(ladder, depth) {
    const S = SC();
    if (!S || !ladder) return [];
    const d = DEPTHS.indexOf(depth) >= 0 ? depth : "chord";
    const lead = ladder.teacher || "";
    const out = ladder.steps.map((step, i) => makeTile("s" + i, S.pick(step, d), { index: i, main: step.main, degree: step.degree }, lead));
    ladder.extras.forEach((e, i) => out.push(makeTile("x" + i, Object.assign({}, e, { depth: "chord", fellBack: false }), { index: i, extra: true, degree: e.degree, why: e.why }, lead)));
    return out;
  }
  // "Zotos teaches these notes as Pogonisio minor pentatonic." when the lead
  // teacher's chords come from another library scale with the same notes.
  function taughtLine(ladder, scaleId) {
    const practice = CP(), lib = window.ScaleLibrary;
    if (!ladder || !ladder.teacher || !scaleId || !practice || typeof practice.taughtAs !== "function" || !lib) return "";
    const id = practice.taughtAs(scaleId);
    const entry = id ? lib.get(id) : null;
    const who = teacherShort(ladder.teacher);
    return entry && who ? who + " teaches these notes as " + entry.name + "." : "";
  }
  // Who the row comes from, said once: "Chords: Christos Zotos", or that the
  // scale's own notes make them.
  function leadLine(ladder) {
    if (!ladder) return "";
    const who = ladder.teacher ? teacherFull(ladder.teacher) : "";
    return who ? "Chords: " + who : "Chords from the scale's notes";
  }
  // The tile's accessible name: "flat 2, diminished 7th, E flat diminished 7th, main chord, ...".
  function tileSpoken(tile) {
    const clean = (x) => words(x).replace(/ · /g, ", ").replace(/\s+/g, " ").replace(/ ,/g, ",").trim();
    return [numeralWords(tile.roman, tile.type), clean(tile.name), tile.main ? "main chord" : "", clean(tile.line)].filter(Boolean).join(", ");
  }
  function tileFor(list, key) { return list.find((t) => t.key === key) || list[0] || null; }
  // "Cadence: ♭vii to I (Cm to D)" from the leading teacher's set, or "".
  function cadenceLine(ladder) {
    const S = SC();
    if (!S || !ladder || !ladder.teacher) return "";
    const lead = ladder.sets.find((s) => s.teacher === ladder.teacher);
    if (!lead || !Array.isArray(lead.cadence) || !lead.cadence.length) return "";
    const parts = lead.cadence.map((c) => {
      const step = ladder.steps.find((s) => s.semis === mod12(c.semis));
      if (step && isType(c.type)) return { roman: S.numeral(step.degree, c.type), symbol: CS().symbolOf(step.noteName, c.type) };
      const e = ladder.extras.find((x) => x.semis === mod12(c.semis) && x.type === c.type);
      return e ? { roman: e.roman, symbol: e.symbol } : null;
    });
    if (parts.some((p) => !p)) return "";
    return "Cadence: " + parts.map((p) => p.roman).join(" to ") + " (" + parts.map((p) => p.symbol).join(" to ") + ")";
  }
  // The line under the depth control: one source's words on the laouto, or
  // a plain description elsewhere. A scale with a depth hint (the miroloi)
  // cites the hint at that depth.
  function depthLine(depth, scaleId, laouto) {
    const d = DEPTHS.indexOf(depth) >= 0 ? depth : "chord";
    const practice = CP();
    if (!laouto || !practice) return { who: "", says: DEPTH_PLAIN[d], source: null };
    const hint = scaleId && typeof practice.hint === "function" ? practice.hint(scaleId) : null;
    if (hint && hint.depth === d) return { who: "", says: hint.says, source: hint.source };
    const list = typeof practice.usage === "function" ? practice.usage(d) : [];
    const u = list && list[0];
    return u ? { who: u.who, says: u.says, source: u.source } : { who: "", says: DEPTH_PLAIN[d], source: null };
  }
  // The depth a source offers for this scale when the player is elsewhere.
  function depthOffer(depth, scaleId, laouto) {
    const practice = CP();
    if (!laouto || !practice || !scaleId || typeof practice.hint !== "function") return null;
    const hint = practice.hint(scaleId);
    return hint && hint.depth !== depth && DEPTHS.indexOf(hint.depth) >= 0 ? hint : null;
  }
  // The scale list as groups: [{ id, label, hint, scales }]. The list renders
  // whatever this returns, so groups can be regrouped as data (a scale may sit
  // in more than one group). Today: the library's families, then My scales.
  // entries: library scale entries; saved: the player's [{ id, name, offsets }].
  function scaleGroups(entries, saved) {
    const list = Array.isArray(entries) ? entries : [];
    const lib = window.ScaleLibrary;
    const fams = lib && typeof lib.families === "function" ? lib.families() : [];
    const ids = fams.map((f) => f.id);
    list.forEach((e) => { if (e && e.family && ids.indexOf(e.family) < 0) { ids.push(e.family); fams.push({ id: e.family, label: e.family }); } });
    const groups = fams.map((f) => ({ id: f.id, label: f.label, hint: "", scales: list.filter((e) => e && e.family === f.id) }))
      .filter((g) => g.scales.length);
    const mine = (Array.isArray(saved) ? saved : []).filter((s) => s && s.id && Array.isArray(s.offsets))
      .map((s) => ({ id: "my:" + s.id, name: s.name, greek: "", family: "mine", offsets: s.offsets, mine: true }));
    if (mine.length) groups.push({ id: "mine", label: "My scales", hint: "", scales: mine });
    return groups;
  }
  // Scales this one leads into, for the chips under the number row:
  // [{ label: "Moves to", scales: [{ id, name }] }]. No data yet.
  function relatedScales(scaleId) { return scaleId ? [] : []; }
  // "Hijaz · 1 ♭2 3 4 5 ♭6 ♭7".
  function scaleLabel(scale) {
    const lib = window.ScaleLibrary;
    if (!scale) return "No scale";
    const formula = lib && Array.isArray(scale.offsets) && scale.offsets.length ? lib.degreeLabels(scale.offsets).join(" ") : "";
    return scale.name + (formula ? " · " + formula : "");
  }

  // ---- the family: every degree's chord in each part of the neck -------------------
  // Rows: the main chords of the dromos first, then the other degrees, then
  // the teachers' extra chords.
  function familyOrder(list) {
    const steps = list.filter((t) => !t.extra);
    return steps.filter((t) => t.main).concat(steps.filter((t) => !t.main), list.filter((t) => t.extra));
  }
  function bassFits(grip, bass) {
    if (!bass || bass === "any") return true;
    const role = grip.bass.role;
    if (bass === "root") return role === "R";
    const r = CS().ROLE[role];
    return !!r && role !== "R" && r.degree === (bass === "third" ? 3 : 5);
  }
  // prefs = { barre, reach, bass }. isPrinted(tile, grip) -> truthy when the
  // grip is in a published chart. Each cell is the best grip of that chord in
  // that part of the neck, or null.
  function familyGrid(tuning, list, prefs, isPrinted) {
    const p = prefs || {};
    const printedFor = typeof isPrinted === "function" ? isPrinted : () => false;
    return familyOrder(list).map((tile) => {
      const grips = gripsFor(tuning, { root: tile.rootPc, type: tile.type, barre: !!p.barre, reach: p.reach }).filter((g) => bassFits(g, p.bass));
      const printed = (g) => !!printedFor(tile, g);
      return {
        tile,
        cells: ZONES.map((zone) => {
          const pool = grips.filter((g) => g.zone === zone.id).sort(byRank(printed));
          return { zone: zone.id, label: zone.label, grip: pool[0] || null };
        })
      };
    });
  }
  // Arrow keys in the family grid: the next row or part of the neck that has a grip.
  function stepFamily(rows, r, c, dr, dc) {
    if (dc) {
      for (let k = c + dc; k >= 0 && k < ZONES.length; k += dc) if (rows[r] && rows[r].cells[k].grip) return { r, c: k };
      return null;
    }
    for (let k = r + dr; k >= 0 && k < rows.length; k += dr) {
      for (let d = 0; d < ZONES.length; d++) {
        for (const cc of [c - d, c + d]) if (cc >= 0 && cc < ZONES.length && rows[k].cells[cc].grip) return { r: k, c: cc };
      }
    }
    return null;
  }

  // ---- courses and words ----------------------------------------------------------
  function unit(tuning) { return /^guitar/.test(String(tuning && tuning.id)) ? "string" : "course"; }
  // "G", or "low E" / "high E" where a name repeats on the instrument.
  function courseName(tuning, course) {
    const name = tuning.names[course];
    const same = tuning.names.map((n, i) => i).filter((i) => tuning.names[i] === name);
    if (same.length < 2) return name;
    const lowest = same.reduce((a, b) => (tuning.open[b] < tuning.open[a] ? b : a));
    return (course === lowest ? "low " : "high ") + name;
  }
  function noteNameOf(info, role) {
    const k = info.type ? info.type.roles.indexOf(role) : -1;
    return k >= 0 && info.notes[k] ? info.notes[k] : "";
  }
  function roleWords(role) {
    const r = CS().ROLE[role];
    return r ? (role === "R" ? "the root" : "the " + r.long) : "";
  }
  function octaveCourses(tuning) {
    const oct = Array.isArray(tuning.octaves) ? tuning.octaves : [];
    return tuning.names.filter((n, s) => oct[s] != null);
  }
  function placeWords(tuning, note) {
    return "the " + courseName(tuning, note.course) + " " + unit(tuning) + (note.fret === 0 ? " open" : " at fret " + note.fret);
  }

  // One plain sentence under the neck. opts.octaves adds the octave-pair line;
  // opts.lowest (the lowest sounding grip of the root alone) says where the
  // bass is when the root alone is shown somewhere else.
  function sentence(tuning, grip, info, opts) {
    if (!grip) return "";
    const o = opts || {};
    const u = unit(tuning);
    const parts = [];
    if (info.type && info.type.id === "root") {
      const name = info.notes[0] || info.rootName;
      const notes = grip.notes.slice().sort((a, b) => a.course - b.course);
      const lowest = o.lowest || null;
      if (!lowest || lowest.id === grip.id) parts.push("Hit " + listWords(notes.map((n) => placeWords(tuning, n))) + ": " + name + ", the lowest " + name + " in reach.");
      else {
        parts.push("Hit " + listWords(notes.map((n) => placeWords(tuning, n))) + ": " + name + ".");
        const low = lowest.notes.find((n) => n.midi === lowest.bass.midi) || lowest.notes[0];
        parts.push("The lowest " + name + " in reach is " + placeWords(tuning, low) + ".");
      }
    } else {
      parts.push("Lowest note " + noteNameOf(info, grip.bass.role) + ", " + roleWords(grip.bass.role) + ", on the " + courseName(tuning, grip.bass.course) + " " + u + ".");
      const played = grip.notes.map((n) => n.course).sort((a, b) => a - b);
      const n = tuning.open.length;
      if (played.length === n) parts.push("Strum all " + NUMBER_WORD[n] + " " + u + "s.");
      else if (played.length <= 4) parts.push("Strum the " + listWords(played.map((c) => courseName(tuning, c))) + " " + u + "s.");
      else parts.push("Strum the " + NUMBER_WORD[played.length] + " " + u + "s from " + courseName(tuning, played[0]) + " to " + courseName(tuning, played[played.length - 1]) + ".");
    }
    if (grip.effort === "stretch") parts.push("Wide reach: " + grip.mm + " mm.");
    if (o.octaves) {
      const paired = octaveCourses(tuning);
      if (paired.length) parts.push("The " + listWords(paired) + " " + (paired.length === 1 ? u : u + "s") + " also sound" + (paired.length === 1 ? "s" : "") + " an octave higher.");
    }
    return parts.join(" ");
  }

  // One row per played course, in course order: "C · fret 2 · finger 1 · D · root".
  function spelled(tuning, grip, info) {
    if (!grip) return [];
    return grip.notes.slice().sort((a, b) => a.course - b.course).map((n) => ({
      course: n.course,
      courseName: courseName(tuning, n.course),
      fret: n.fret,
      finger: n.finger,
      note: noteNameOf(info, n.role),
      tone: CS().ROLE[n.role].long,
      group: n.group,
      text: [courseName(tuning, n.course), n.fret === 0 ? "open" : "fret " + n.fret]
        .concat(n.fret === 0 ? [] : ["finger " + n.finger]).concat([noteNameOf(info, n.role), CS().ROLE[n.role].long]).join(" · ")
    }));
  }

  function pattern(grip) { return grip ? grip.frets.map((f) => (f == null ? "x" : String(f))).join(" ") : ""; }

  // ---- the big neck ----------------------------------------------------------------
  // Frets 0 to 12, or shifted so a high grip sits inside the window. A grip
  // with open courses keeps the nut in view.
  // On a narrow screen the window is seven frets around the hand, so the neck
  // stays lying down and short and the chord boxes are one thumb-scroll away.
  function fretWindow(tuning, grip, narrow) {
    const max = Math.max(1, tuning.frets || 12);
    const hi = grip ? grip.highFret : 0;
    if (narrow) {
      const lo = grip ? grip.lowFret : 0;
      const from = !grip || grip.opens > 0 || lo <= 3 ? 0 : lo - 1;
      return { from, to: Math.min(max, Math.max(from + 6, hi)) };
    }
    if (hi <= 12) return { from: 0, to: Math.min(12, max) };
    const to = Math.min(max, hi + 1);
    const opens = grip && grip.opens > 0;
    return { from: opens ? 0 : Math.max(0, to - 12), to };
  }
  // Marker items for NeckExplorer.drawMarkers, plus the courses to mark ×.
  function neckMarks(tuning, grip, info, labels, from, to) {
    const items = [];
    const mutes = [];
    const at = new Set();
    if (grip) {
      grip.notes.forEach((n) => {
        at.add(n.course + ":" + n.fret);
        const label = labels === "notes" ? noteNameOf(info, n.role) : labels === "fingers" ? (n.fret > 0 ? String(n.finger) : "") : n.roleLabel;
        items.push({ s: n.course, f: n.fret, role: n.group, label, kind: n.fret === 0 ? "open" : "on" });
      });
      grip.frets.forEach((f, s) => { if (f == null) mutes.push({ s, f: from }); });
    }
    const muted = new Set(mutes.map((m) => m.s + ":" + m.f));
    const tones = info.type ? info.type.iv.map((iv) => mod12(info.rootPc + iv)) : [];
    const NX = window.NeckExplorer;
    if (NX && tones.length) {
      NX.positions(tuning.open, from, to, tones).forEach((cell) => {
        const key = cell.s + ":" + cell.f;
        if (at.has(key) || muted.has(key)) return;
        const k = tones.indexOf(cell.pc);
        const role = info.type.roles[k];
        const group = CS().ROLE[role].group;
        // The root alone: every other place the note lives is a root ring.
        const place = info.type.id === "root" && group === "root";
        items.push({ s: cell.s, f: cell.f, role: group, label: place ? "R" : "", kind: place ? "place" : "dim" });
      });
    }
    // Faint dots first, so the grip draws on top.
    const under = (k) => (k === "dim" || k === "place" ? 0 : 1);
    items.sort((a, b) => under(a.kind) - under(b.kind));
    return { items, mutes };
  }

  // ---- chord box -------------------------------------------------------------------
  const esc = (value) => String(value == null ? "" : value).replace(/[&<>'"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
  // A small SVG: courses left to right in physical order (mirrored when
  // left-handed), four or more frets tall, nut or starting fret, dots in role
  // colour with the finger inside, × and ○ above the nut, one bar for a barre.
  // Lines sit on half-pixel coordinates of an integer grid so a 1 px line
  // covers one device pixel; the CSS keeps them 1 px at any size.
  function boxGeometry(tuning, grip) {
    const n = tuning.open.length;
    const fretted = grip.notes.some((x) => x.fret > 0);
    const nut = !fretted || grip.highFret <= 4;
    const start = nut ? 1 : grip.lowFret;
    const rows = Math.max(4, (fretted ? grip.highFret : 1) - start + 1);
    const gap = n > 4 ? 20 : 24;
    const padL = 32, padR = 12, top = 22, h = 24;
    return { n, nut, start, rows, gap, padL, padR, top, h, width: padL + (n - 1) * gap + padR, height: top + rows * h + 6 };
  }
  function boxSvg(tuning, grip, opts) {
    const o = opts || {};
    const g = boxGeometry(tuning, grip);
    const x = (c) => g.padL + (o.lefty ? g.n - 1 - c : c) * g.gap + 0.5;
    const y = (f) => g.top + (f - g.start + 0.5) * g.h;
    const r = g.n > 4 ? 8 : 9;
    const out = [];
    // No pixel size: the CSS sizes the box from the page width and its
    // viewBox width (--cx-vb), so grips grow on big screens.
    out.push(`<svg class="cx-box" viewBox="0 0 ${g.width} ${g.height}" style="--cx-vb: ${g.width}" aria-hidden="true" focusable="false">`);
    const x0 = g.padL + 0.5, x1 = g.padL + (g.n - 1) * g.gap + 0.5;
    for (let k = 0; k <= g.rows; k++) out.push(`<line class="cx-box-fret" x1="${x0}" y1="${g.top + k * g.h + 0.5}" x2="${x1}" y2="${g.top + k * g.h + 0.5}"/>`);
    if (g.nut) out.push(`<rect class="cx-box-nut" x="${x0 - 0.5}" y="${g.top - 3}" width="${x1 - x0 + 1}" height="4"/>`);
    else out.push(`<text class="cx-box-num" x="${g.padL - r - 5}" y="${y(g.start)}" text-anchor="end" dominant-baseline="central">${g.start}</text>`);
    for (let c = 0; c < g.n; c++) out.push(`<line class="cx-box-string" x1="${x(c)}" y1="${g.top}" x2="${x(c)}" y2="${g.top + g.rows * g.h + 1}"/>`);
    if (grip.barre) {
      const a = x(grip.barre.from), b = x(grip.barre.to);
      out.push(`<rect class="cx-box-barre" x="${Math.min(a, b) - r}" y="${y(grip.barre.fret) - r}" width="${Math.abs(b - a) + 2 * r}" height="${2 * r}" rx="${r}"/>`);
    }
    grip.frets.forEach((f, c) => {
      if (f == null) out.push(`<path class="cx-box-mute" d="M${x(c) - 4} ${g.top - 15}l8 8m0 -8l-8 8"/>`);
      else if (f === 0) out.push(`<circle class="cx-box-open" cx="${x(c)}" cy="${g.top - 11}" r="5"/>`);
    });
    grip.notes.forEach((note) => {
      if (note.fret === 0) return;
      out.push(`<g class="cx-dot" data-role="${note.group}"><circle cx="${x(note.course)}" cy="${y(note.fret)}" r="${r}"/>` +
        `<text x="${x(note.course)}" y="${y(note.fret)}" text-anchor="middle" dominant-baseline="central">${note.finger || ""}</text></g>`);
    });
    out.push("</svg>");
    return out.join("");
  }

  // ---- chords from the Fretboard page's scale -----------------------------------------
  // scale = { rootPc, acc, offsets, name }. Returns { triads, sevenths } of
  // chips { roman, symbol, label, rootPc, acc, type }; chords with no standard
  // name, or with a quality the grip engine has no type for, are skipped.
  function scaleChips(scale) {
    const lib = window.ScaleLibrary;
    const empty = { triads: [], sevenths: [] };
    if (!lib || !scale || !Array.isArray(scale.offsets) || scale.offsets.length < 3) return empty;
    const acc = scale.acc === "flat" ? "flat" : "sharp";
    const c = lib.chords(rootName(scale.rootPc, acc), scale.offsets, { sevenths: true, prefer: acc });
    const map = (list, seventh) => list.filter((ch) => ch.standard && typeForQuality(ch.quality)).map((ch) => ({
      roman: ch.roman, symbol: ch.symbol,
      // A seventh's numeral drops its quality: the chord symbol beside it says it.
      label: (seventh ? (/^[♭♯]?[ivIV]+/.exec(ch.roman) || [ch.roman])[0] : ch.roman) + " " + ch.symbol,
      rootPc: ch.pcs[0],
      acc: /♭/.test(ch.rootName) ? "flat" : /♯/.test(ch.rootName) ? "sharp" : acc,
      type: typeForQuality(ch.quality)
    }));
    return { triads: map(c.triads || [], false), sevenths: map(c.sevenths || [], true) };
  }

  // ---- what laouto teachers play in this dromos ------------------------------------------
  // A chord root named from its scale degree, as the theses print it: the flat
  // 2nd of C is D flat and the 7th of D Hijazkar is C sharp, whatever the
  // page's sharp or flat setting. Falls back to the plain name when the degree
  // spelling would need a double sharp or flat.
  const DEGREE_STEP = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];
  const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
  const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
  function degreeName(tonicPc, acc, semis) {
    const pc = mod12(tonicPc + semis);
    const tonic = /^([A-G])/.exec(rootName(tonicPc, acc));
    if (!tonic) return rootName(pc, acc);
    const li = (LETTERS.indexOf(tonic[1]) + DEGREE_STEP[mod12(semis)]) % 7;
    let diff = mod12(pc - LETTER_PC[li]);
    if (diff > 6) diff -= 12;
    if (diff < -1 || diff > 1) return rootName(pc, acc);
    return LETTERS[li] + (diff === 1 ? "♯" : diff === -1 ? "♭" : "");
  }
  // Memoised: the teacher block and the sources list both ask on every render.
  let teacherMemo = { key: "", lines: [] };
  function teacherLines(scaleId, tonicPc, acc) {
    const key = [scaleId, tonicPc, acc].join("|");
    if (teacherMemo.key === key) return teacherMemo.lines;
    const lines = teacherLinesNow(scaleId, tonicPc, acc);
    teacherMemo = { key, lines };
    return lines;
  }
  function teacherLinesNow(scaleId, tonicPc, acc) {
    const practice = CP();
    if (!practice || typeof practice.forScale !== "function") return [];
    let sets;
    try { sets = practice.forScale(scaleId); } catch (error) { return []; }
    if (!Array.isArray(sets) || !sets.length) return [];
    const chip = (semis, type) => {
      const pc = mod12(tonicPc + semis);
      const name = degreeName(tonicPc, acc, semis);
      return { rootPc: pc, acc: /♭/.test(name) ? "flat" : /♯/.test(name) ? "sharp" : acc, type, label: CS().symbolOf(name, type) };
    };
    return sets.filter((s) => s && Array.isArray(s.chords) && s.chords.length).map((s) => ({
      teacher: has(practice.TEACHERS, s.teacher) ? practice.TEACHERS[s.teacher] : String(s.teacher || ""),
      source: has(practice.SOURCES, s.source) ? s.source : null,
      chords: s.chords.filter((c) => isType(c.type)).map((c) => {
        const main = chip(c.semis, c.type);
        if (c.alt && isType(c.alt)) main.alt = chip(c.semis, c.alt);
        return main;
      }),
      cadence: Array.isArray(s.cadence) && s.cadence.length
        ? "Cadence: " + s.cadence.filter((c) => isType(c.type)).map((c) => chip(c.semis, c.type).label).join(" to ") : "",
      note: typeof s.note === "string" ? s.note : ""
    }));
  }

  // ---- sound ----------------------------------------------------------------------------
  const freqOf = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
  // Strum: the grip's notes in course order. stringIndex lets the engine sound
  // both strings of a laouto octave course.
  function strumNotes(grip) {
    if (!grip) return [];
    return grip.notes.slice().sort((a, b) => a.course - b.course)
      .map((n) => ({ freq: freqOf(n.midi), midi: n.midi, stringIndex: n.course, fret: n.fret }));
  }
  // Arpeggiate: one note after another, the lowest sounding note first.
  function arpNotes(grip) { return strumNotes(grip).sort((a, b) => a.midi - b.midi || a.stringIndex - b.stringIndex); }
  function play(audio, grip, how) {
    if (!audio || !grip) return null;
    if (how === "arp") {
      if (typeof audio.playSequence !== "function") return null;
      const notes = arpNotes(grip);
      audio.playSequence(notes, 0.22);
      return notes;
    }
    if (typeof audio.playChord !== "function") return null;
    const notes = strumNotes(grip);
    audio.playChord(notes, "strum");
    return notes;
  }

  const Model = {
    MAIN_TYPES, MORE_TYPES, TYPE_LABEL, LABEL_MODES, ZONES, CELL_MAX, DEFAULTS, QUALITY_TO_TYPE,
    MODES, DEPTHS, DEPTH_LABEL, BIG, GRIDS, BASSES, BASS_LABEL,
    rootName, words, cleanPrefs, defaults, encodeHash, decodeHash, applyShared,
    typeForQuality, chordInfo, gripsFor, printedSource, lowestGrip, rowLabel, rowsFor, matrix, findCell, defaultGrip,
    stepGrip, stepRow, unit, courseName, sentence, spelled, pattern, fretWindow, neckMarks, degreeName,
    boxGeometry, boxSvg, scaleChips, teacherLines, strumNotes, arpNotes, play,
    teacherShort, shortCite, ladderFor, tileLine, tiles, leadLine, taughtLine, tileFor, cadenceLine, depthLine, depthOffer, scaleLabel,
    scaleGroups, relatedScales, bestGrip, openingGrip, firstGrip, clearGripCache, gripCacheSize: () => gripCache.size, GRIP_CACHE_MAX, numeralWords, tileSpoken, applyLinkScale, linkScale,
    familyOrder, bassFits, familyGrid, stepFamily
  };

  // =========================== page controller ===============================
  let host = null;
  let panel = null;
  let st = null;
  let mounted = false;
  let visible = false;
  let owner = null;
  let applying = false;
  let keyNav = false;   // a click that came from the arrow keys: no sound
  let saveTimer = 0;
  let frame = 0;
  let geom = null;
  let geomKey = "";
  // ui.stepChord: a progression's chord that the number row does not show at
  // this depth (E♭° where the row has E♭°7); it is the chord on the page while set.
  const ui = { sevenths: false, octaveSaid: false, octaveGrip: "", octaveTuning: "", shown: {}, status: "", query: "", zone: "", usageOpen: false, stepChord: null };
  let cache = null;   // { key, list, rows, grip, info }
  let sc = null;      // { key, scale, ladder, tiles }
  let fam = null;     // { key, rows }
  let prog = null;    // the Progressions block under the number row (js/progressions-view.js)

  const $ = (id) => document.getElementById(id);
  const tuning = () => host.tuning();
  const laouto = () => /^laouto/.test(String(tuning().id));
  const coarse = () => typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  const lefty = () => !!(host && host.lefty && host.lefty());
  const inScale = () => st.mode === "scale";

  function status(message) {
    const node = $("chordsStatus");
    if (node) node.textContent = message || "";
  }

  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 200);
    if (typeof location !== "undefined" && /^#chords/.test(location.hash) && typeof history !== "undefined" && history.replaceState) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }
  function saveNow() {
    if (!host || !st) return;
    if (host.profileId && owner != null && host.profileId() !== owner) return;
    host.save(cleanPrefs(st));
  }

  // ---- the scale and its number row ------------------------------------------------
  function scaleNow() { return host && host.scale ? host.scale() : null; }
  function scaleData() {
    const scale = scaleNow();
    const lao = laouto();
    const key = scale ? [scale.rootPc, scale.acc, scale.offsets.join(","), scale.base, scale.id, lao, st.depth].join("|") : "none|" + st.depth;
    if (!sc || sc.key !== key) {
      const ladder = scale ? ladderFor(scale, lao) : null;
      sc = { key, scale, ladder, tiles: tiles(ladder, st.depth) };
    }
    return sc;
  }
  function currentTile() {
    if (!inScale()) return null;
    const d = scaleData();
    return d.tiles.length ? tileFor(d.tiles, st.degree) : null;
  }
  // In a scale, the chord on the page is the selected tile's chord.
  function syncScaleChord() {
    if (!inScale()) return;
    const tile = currentTile();
    if (!tile) return;
    if (st.degree !== tile.key) st.degree = tile.key;
    const src = ui.stepChord && isType(ui.stepChord.type) ? ui.stepChord : tile;
    if (st.root !== src.rootPc || st.type !== src.type || st.acc !== src.acc) {
      const same = st.root === src.rootPc && st.type === src.type;
      st.root = src.rootPc; st.type = src.type; st.acc = src.acc;
      if (!same) { st.grip = ""; ui.shown = {}; }
      cache = null;
    }
  }
  function chordName() {
    const ext = inScale() ? ui.stepChord : null;
    if (ext && ext.rootPc === st.root && ext.type === st.type) return (/^[A-G][♯♭]*/.exec(ext.symbol || "") || [""])[0];
    const tile = currentTile();
    return tile && tile.rootPc === st.root && tile.type === st.type ? tile.rootName : "";
  }
  // The progression's chord on the page: its tile when the number row has
  // it at this depth, else the chord itself. No sound: stepping is silent.
  function fromProg(cur) {
    const d = scaleData();
    const chord = cur ? cur.chord : null;
    const tile = chord ? d.tiles.find((x) => x.rootPc === chord.rootPc && x.type === chord.type) : null;
    if (tile) { ui.stepChord = null; st.degree = tile.key; }
    else ui.stepChord = chord ? { rootPc: chord.rootPc, type: chord.type, acc: chord.acc === "flat" ? "flat" : "sharp", symbol: chord.symbol, roman: chord.roman } : null;
    syncScaleChord();
  }
  // While a progression is open, the sentence and the grips above it keep
  // the height of the tallest chord in the row, so stepping never moves the
  // page or Previous and Next under the finger. Measured once per row (and
  // per grip options): each chord of the row is laid out in turn, then the
  // current one is put back.
  let reserveKey = "";
  function reserveFor(cur) {
    const sentence = $("chordsSentence");
    const work = panel.querySelector(".cx-work");
    if (!sentence || !work) return;
    const key = cur && cur.row ? [cur.row.id, tuning().id, st.barre, st.reach, st.depth, st.labels, lefty(), panel.clientWidth].join("|") : "";
    if (key === reserveKey) return;
    reserveKey = key;
    sentence.style.minHeight = ""; work.style.minHeight = "";
    if (!key) return;
    const saved = Object.assign({}, st);
    const savedStep = ui.stepChord;
    let hs = 0, hw = 0;
    const seen = new Set();
    for (const chord of cur.row.steps) {
      const k = chord.rootPc + ":" + chord.type;
      if (seen.has(k) || !isType(chord.type)) continue;
      seen.add(k);
      st.root = mod12(chord.rootPc); st.type = chord.type; st.acc = chord.acc === "sharp" ? "sharp" : "flat"; st.grip = "";
      const d = data();
      renderSentence(d);
      if (!(familyOn() && markFamily())) renderMatrix(d);
      renderSpelled(d);
      hs = Math.max(hs, sentence.offsetHeight);
      hw = Math.max(hw, work.offsetHeight);
    }
    Object.assign(st, saved);
    ui.stepChord = savedStep;
    sentence.style.minHeight = hs + "px";
    work.style.minHeight = hw + "px";
  }
  function progScale() {
    const scale = scaleNow();
    if (!scale || !Array.isArray(scale.offsets) || scale.offsets.length < 3) return null;
    // The library id on every instrument: the progressions and their targets
    // are the teachers' on any neck; only the number row keeps the laouto's chords.
    return { id: scale.base || "", base: scale.base || "", rootPc: scale.rootPc, acc: scale.acc, offsets: scale.offsets.slice() };
  }
  // The small chart beside Previous and Next: the grip this page opens on.
  function progChart(chord) {
    const t = tuning();
    if (!chord || !t || !isType(chord.type)) return "";
    const grip = firstGrip(t, chord.rootPc, chord.type, { barre: st.barre, reach: st.reach });
    return grip ? boxSvg(t, grip, { lefty: lefty() }) : "";
  }

  // The grips, the matrix and the selected grip for the current state.
  function data() {
    const t = tuning();
    const name = chordName();
    const key = [t.id, st.root, st.acc, st.type, st.barre, st.reach, name].join("|");
    if (!cache || cache.key !== key) {
      const list = gripsFor(t, st);
      const isPrinted = (g) => !!printedSource(t.id, st.root, st.type, g.id);
      const info = Object.assign(chordInfo(st, name), { rootPc: st.root });
      cache = { key, list, rows: null, shown: null, info, isPrinted, lowest: st.type === "root" ? lowestGrip(list) : null };
    }
    let grip = cache.list.find((g) => g.id === st.grip) || null;
    if (!cache.rows || (grip && !findCell(cache.rows, grip.id))) {
      cache.rows = matrix(cache.list, st.type, cache.isPrinted, grip ? grip.id : "");
      // The grips on the page, in neck order, for the arrow keys.
      const on = new Set();
      cache.rows.forEach((row) => row.cells.forEach((cell) => cell.grips.forEach((g) => on.add(g.id))));
      cache.shown = cache.list.filter((g) => on.has(g.id));
    }
    if (!grip) {
      // The root alone opens on its lowest sounding place: the bass.
      // Laouto and bouzouki: the lowest good grip, any bass. Guitar keeps the
      // root-in-the-bass default (x32010 for C), which is already low.
      grip = openingGrip(t, cache.list, st.type, cache.isPrinted, cache.rows);
      st.grip = grip ? grip.id : "";
      if (grip && !findCell(cache.rows, grip.id)) {
        cache.rows = matrix(cache.list, st.type, cache.isPrinted, grip.id);
        const on = new Set();
        cache.rows.forEach((row) => row.cells.forEach((cell) => cell.grips.forEach((g) => on.add(g.id))));
        cache.shown = cache.list.filter((g) => on.has(g.id));
      }
    }
    return { list: cache.list, shown: cache.shown, rows: cache.rows, info: cache.info, grip, lowest: cache.lowest };
  }

  function familyData() {
    const t = tuning();
    const d = scaleData();
    // Keyed on the chords themselves, not the depth: a depth change that
    // leaves the chords alone keeps the grid; rows then point at this depth's tiles.
    const chords = d.tiles.map((x) => x.key + ":" + x.rootPc + ":" + x.type).join(",");
    const key = [t.id, (t.open || []).join(","), chords, st.barre, st.reach, st.bass].join("|");
    if (!fam || fam.key !== key) {
      fam = { key, rows: familyGrid(t, d.tiles, st, (tile, g) => printedSource(t.id, tile.rootPc, tile.type, g.id)), for: null, view: null };
    }
    if (fam.for !== d) {
      const byKey = {};
      d.tiles.forEach((x) => { byKey[x.key] = x; });
      fam.view = fam.rows.map((row) => ({ tile: byKey[row.tile.key] || row.tile, cells: row.cells }));
      fam.for = d;
    }
    return fam.view;
  }
  const familyOn = () => inScale() && st.grid === "family" && scaleData().tiles.length > 0;

  // ---- static parts -------------------------------------------------------------
  // brief: optional shorter labels for a very narrow page; the full label
  // stays the accessible name.
  function seg(attr, values, labels, groupLabel, extraClass, brief) {
    return `<div class="nx-seg${extraClass ? " " + extraClass : ""}" role="group" aria-label="${esc(groupLabel)}" data-cx-rove>` +
      values.map((v) => brief && brief[v] && brief[v] !== labels[v]
        ? `<button type="button" data-${attr}="${v}" aria-pressed="false" aria-label="${esc(labels[v])}"><span class="cx-long">${esc(labels[v])}</span><span class="cx-brief" aria-hidden="true">${esc(brief[v])}</span></button>`
        : `<button type="button" data-${attr}="${v}" aria-pressed="false">${esc(labels[v])}</button>`).join("") + "</div>";
  }
  function build() {
    $("chordsActions").innerHTML =
      '<button type="button" id="chordsStrum" class="cx-primary">Strum</button>' +
      '<button type="button" id="chordsArp" class="nx-btn">Arpeggiate</button>' +
      '<button type="button" id="chordsShare" class="nx-btn">Share</button>';
    $("chordsPickers").innerHTML =
      '<div class="cx-moderow">' +
        seg("cx-mode", MODES, { scale: "In a scale", chord: "Any chord" }, "How to choose the chord", "cx-mode") +
        '<div id="chordsScaleField" class="nx-scale cx-scalefield">' +
          '<button type="button" id="chordsScaleBtn" class="nx-select cx-scalebtn" aria-haspopup="dialog" aria-expanded="false" aria-controls="chordsScalePop"><span class="visually-hidden">Scale: </span><span id="chordsScaleName" class="nx-scale-name"></span></button>' +
          '<div id="chordsScalePop" class="nx-pop" role="dialog" aria-label="Choose a scale" hidden>' +
            '<label for="chordsScaleSearch" class="visually-hidden">Search scales by name, Greek name or degrees</label>' +
            '<input type="search" id="chordsScaleSearch" placeholder="Name, Greek name or degrees, like 1 2 4 5 6" autocomplete="off" />' +
            '<div id="chordsScaleList" class="nx-list"></div>' +
          '</div></div>' +
        '<button type="button" id="chordsOptionsBtn" class="nx-btn cx-options-btn" aria-expanded="false" aria-controls="chordsOptions">Options</button>' +
      '</div>' +
      '<div id="chordsKeyRow" class="cx-pickrow cx-keyrow"><span id="chordsRootLabel" class="visually-hidden">Root</span><div class="nx-keyrow">' +
        '<div id="chordsRoots" class="nx-keys nx-seg" role="group" aria-labelledby="chordsRootLabel" data-cx-rove>' +
          SHARP.map((n, pc) => `<button type="button" class="nx-key" data-cx-root="${pc}" aria-pressed="false"></button>`).join("") +
        '</div>' +
        '<div class="nx-seg nx-acc" role="group" aria-label="Spell black keys as" data-cx-rove>' +
          '<button type="button" data-cx-acc="sharp" aria-pressed="false" aria-label="Sharp names">♯</button>' +
          '<button type="button" data-cx-acc="flat" aria-pressed="false" aria-label="Flat names">♭</button>' +
        '</div></div></div>' +
      '<div id="chordsTypeRow" class="cx-pickrow cx-typerow">' +
        '<div class="cx-pills" role="group" aria-label="Chord type" data-cx-rove>' +
        MAIN_TYPES.map((id) => `<button type="button" class="cx-pill" data-cx-type="${id}" aria-pressed="false"${TYPE_TITLE[id] ? ` title="${esc(TYPE_TITLE[id])}"` : ""}>${esc(TYPE_LABEL[id])}</button>`).join("") +
        '</div>' +
        '<label class="visually-hidden" for="chordsMore">More chord types</label>' +
        '<select id="chordsMore" class="cx-more"><option value="">More</option>' +
          MORE_TYPES.map((id) => `<option value="${id}">${esc(TYPE_LABEL[id])}</option>`).join("") +
        '</select>' +
      '</div>' +
      '<div id="chordsScaleWork" class="cx-scalework">' +
        '<div class="cx-depthrow">' +
          '<span id="chordsDepthLabel" class="cx-label">How much of the chord</span>' +
          seg("cx-depth", DEPTHS, DEPTH_LABEL, "How much of the chord", "cx-depth") +
          seg("cx-big", BIG, { numbers: "Numbers", names: "Names" }, "Show large", "cx-big") +
        '</div>' +
        '<div class="cx-usagewrap"><p id="chordsUsage" class="cx-usage"></p>' +
          '<button type="button" id="chordsUsageMore" class="cx-link cx-usage-more" aria-expanded="false" aria-controls="chordsUsage" hidden>More</button></div>' +
        '<div id="chordsTiles" class="cx-tiles" role="toolbar" aria-label="Chords of the scale, one per degree"></div>' +
        '<div id="chordsRelated" class="cx-related" hidden></div>' +
        '<p id="chordsCadence" class="cx-cadence-line"></p>' +
        '<p id="chordsTaught" class="cx-tunes"></p>' +
        '<p id="chordsTunes" class="cx-tunes"></p>' +
      '</div>' +
      '<div id="chordsOptions" class="cx-options" hidden>' +
        '<div class="nx-field"><span id="chordsFingersLabel">Fingers</span><div class="nx-seg" role="group" aria-labelledby="chordsFingersLabel" data-cx-rove>' +
          '<button type="button" data-cx-barre="0" aria-pressed="false"></button><button type="button" data-cx-barre="1" aria-pressed="false"></button></div></div>' +
        '<div class="nx-field"><span id="chordsReachLabel">Reach</span><div class="nx-seg" role="group" aria-labelledby="chordsReachLabel" data-cx-rove>' +
          '<button type="button" data-cx-reach="easy" aria-pressed="false">Comfortable only</button><button type="button" data-cx-reach="all" aria-pressed="false">Include stretches</button></div></div>' +
        '<div class="nx-field"><span id="chordsLabelsLabel">Labels on the neck</span><div class="nx-seg" role="group" aria-labelledby="chordsLabelsLabel" data-cx-rove>' +
          '<button type="button" data-cx-labels="tones" aria-pressed="false">Tones</button><button type="button" data-cx-labels="notes" aria-pressed="false">Notes</button><button type="button" data-cx-labels="fingers" aria-pressed="false">Fingers</button></div></div>' +
        '<div class="nx-more-body cx-checks">' +
          '<label><input type="checkbox" id="chordsSound" /> Sound on select</label>' +
          '<label><input type="checkbox" id="chordsLefty" /> Left-handed</label>' +
        '</div>' +
      '</div>';
    $("chordsGridBar").innerHTML =
      seg("cx-grid", GRIDS, { chord: "This chord", family: "The family" }, "What the table shows", "cx-gridseg") +
      '<div id="chordsBassField" class="cx-bassfield"><span id="chordsBassLabel" class="cx-label">Bass</span>' +
        seg("cx-bass", BASSES, BASS_LABEL, "Note in the bass", "cx-bass", BASS_BRIEF) + '</div>' +
      '<div id="chordsZoneField" class="cx-zonefield">' +
        seg("cx-zone", ZONE_IDS, ZONES.reduce((o, z) => { o[z.id] = z.short; return o; }, {}), "Part of the neck", "cx-zones") + '</div>';
  }

  function wire() {
    panel.addEventListener("click", onClick);
    panel.addEventListener("keydown", onKey);
    // With nothing focused the keys still drive the page.
    document.addEventListener("keydown", (event) => { if (visible && st && event.target === document.body) onKey(event); });
    $("chordsMore").addEventListener("change", (event) => {
      const v = event.target.value;
      if (v) setChord({ type: v });
    });
    $("chordsSound").addEventListener("change", (event) => {
      st.sound = event.target.checked;
      if (st.sound && host.audio && host.audio.ensure) host.audio.ensure();
      persist();
    });
    $("chordsLefty").addEventListener("change", (event) => {
      if (host.setLefty) host.setLefty(event.target.checked);
      render(true);
    });
    $("chordsScaleSearch").addEventListener("input", (event) => { ui.query = event.target.value; renderPicker(); });
    $("chordsScalePop").addEventListener("keydown", onPickerKey);
    const leave = (event) => {
      const next = event.relatedTarget;
      if ($("chordsScalePop").hidden || !next || !next.closest) return;
      if (!next.closest("#chordsScalePop, #chordsScaleBtn")) closePicker(false);
    };
    $("chordsScalePop").addEventListener("focusout", leave);
    $("chordsScaleBtn").addEventListener("focusout", leave);
    document.addEventListener("click", (event) => {
      const pop = $("chordsScalePop");
      if (pop && !pop.hidden && !event.target.closest("#chordsScalePop, #chordsScaleBtn")) closePicker(false);
    });
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => {
        if (!visible) return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => { if (visible && st) renderNeck(false); });
      }).observe($("chordsNeckWrap"));
      // Only a change of layout bucket (compact or not, short or not) matters.
      let bucket = "";
      new ResizeObserver((entries) => {
        if (!visible || !st) return;
        const w0 = entries[0] && entries[0].contentRect ? Math.round(entries[0].contentRect.width) : 0;
        const next = (w0 <= 600 ? "c" : "w") + (window.innerHeight <= 480 ? "s" : "");
        if (next === bucket) return;
        bucket = next;
        layout(w0);
        settle();
      }).observe(panel);
    }
  }

  // ---- input -------------------------------------------------------------------
  // Focus never falls to the page body: when a click re-renders the control
  // that had focus, the same control in the new markup takes it (a depth
  // link inside the usage line hands it to that depth's button).
  function onClick(event) {
    const ctl = event.target && event.target.closest ? event.target.closest("button, a, input, select") : null;
    const had = !!ctl && document.activeElement === ctl;
    handleClick(event);
    if (had) restoreFocus(ctl);
  }
  function focusTarget(ctl) {
    const attr = Array.from(ctl.attributes).map((a) => a.name).find((n) => /^data-cx-/.test(n));
    if (ctl.id && $(ctl.id) && $(ctl.id) !== ctl) return $(ctl.id);
    if (!attr) return null;
    const value = ctl.getAttribute(attr);
    const sel = `[${attr}="${typeof CSS !== "undefined" && CSS.escape ? CSS.escape(value) : value}"]`;
    if (attr === "data-cx-depth") return panel.querySelector(".cx-depth " + sel);
    return panel.querySelector(sel);
  }
  function restoreFocus(ctl) {
    const active = document.activeElement;
    if (ctl.isConnected && active === ctl) return;
    if (active && active !== document.body && active.isConnected && active !== ctl) return;
    const next = focusTarget(ctl);
    if (next && next.offsetParent !== null) next.focus();
  }
  function handleClick(event) {
    const t = event.target;
    const viaKey = keyNav;
    keyNav = false;
    const mode = t.closest("[data-cx-mode]");
    if (mode) { setMode(mode.getAttribute("data-cx-mode")); return; }
    const tile = t.closest("[data-cx-tile]");
    if (tile) { selectTile(tile.getAttribute("data-cx-tile"), { sound: !viaKey, focus: true }); return; }
    const depth = t.closest("[data-cx-depth]");
    if (depth) { setDepth(depth.getAttribute("data-cx-depth")); return; }
    const big = t.closest("[data-cx-big]");
    if (big) { st.big = big.getAttribute("data-cx-big") === "names" ? "names" : "numbers"; persist(); renderScaleWork(); return; }
    const grid = t.closest("[data-cx-grid]");
    if (grid) { st.grid = grid.getAttribute("data-cx-grid") === "family" ? "family" : "chord"; persist(); renderSelection(false); settle(); return; }
    const bass = t.closest("[data-cx-bass]");
    if (bass) { st.bass = BASSES.indexOf(bass.getAttribute("data-cx-bass")) >= 0 ? bass.getAttribute("data-cx-bass") : "any"; persist(); renderGridBar(); renderMatrix(data()); settle(); return; }
    const zone = t.closest("[data-cx-zone]");
    if (zone) { ui.zone = zone.getAttribute("data-cx-zone"); renderGridBar(); renderMatrix(data()); settle(); return; }
    const famCell = t.closest("[data-cx-fam]");
    if (famCell) { selectFamily(famCell.getAttribute("data-cx-fam"), { sound: !viaKey, focus: true }); return; }
    const related = t.closest("[data-cx-related]");
    if (related) { chooseScale(related.getAttribute("data-cx-related"), false); return; }
    const scaleOpt = t.closest("[data-cx-scale]");
    if (scaleOpt) { chooseScale(scaleOpt.getAttribute("data-cx-scale")); return; }
    const root = t.closest("[data-cx-root]");
    if (root) {
      const pc = +root.getAttribute("data-cx-root");
      if (inScale()) setKey(pc); else setChord({ root: pc });
      return;
    }
    const acc = t.closest("[data-cx-acc]");
    if (acc) {
      const a = acc.getAttribute("data-cx-acc") === "flat" ? "flat" : "sharp";
      if (inScale() && host.setScaleAcc) { host.setScaleAcc(a); sc = null; fam = null; }
      else st.acc = a;
      cache = null; persist(); render(false); return;
    }
    const type = t.closest("[data-cx-type]");
    if (type) { setChord({ type: type.getAttribute("data-cx-type") }); return; }
    const box = t.closest("[data-cx-grip]");
    if (box) { select(box.getAttribute("data-cx-grip"), { sound: !viaKey, focus: true }); return; }
    const stepper = t.closest("[data-cx-step]");
    if (stepper) { stepCell(stepper.getAttribute("data-cx-step")); return; }
    const chip = t.closest("[data-cx-chord]");
    if (chip) {
      const [pc, a, ty] = chip.getAttribute("data-cx-chord").split(":");
      chipChord({ root: +pc, acc: a === "flat" ? "flat" : "sharp", type: ty }, chip.getAttribute("data-cx-chord"));
      return;
    }
    const set = t.closest("[data-cx-set]");
    if (set) { ui.sevenths = set.getAttribute("data-cx-set") === "7"; renderScale(); return; }
    const barre = t.closest("[data-cx-barre]");
    if (barre) { st.barre = barre.getAttribute("data-cx-barre") === "1"; cache = null; fam = null; keepGripShape(); return; }
    const reach = t.closest("[data-cx-reach]");
    if (reach) { st.reach = reach.getAttribute("data-cx-reach") === "easy" ? "easy" : "all"; cache = null; fam = null; keepGripShape(); return; }
    const labels = t.closest("[data-cx-labels]");
    if (labels) { st.labels = labels.getAttribute("data-cx-labels"); persist(); renderOptions(); renderNeck(false); return; }
    const id = t.closest("button") && t.closest("button").id;
    if (id === "chordsStrum") { sound("strum"); return; }
    if (id === "chordsArp") { sound("arp"); return; }
    if (id === "chordsShare") { share(); return; }
    if (id === "chordsScaleBtn") { $("chordsScalePop").hidden ? openPicker() : closePicker(true); return; }
    if (id === "chordsUsageMore") { ui.usageOpen = !ui.usageOpen; usageFit(); return; }
    if (id === "chordsOptionsBtn") {
      const box2 = $("chordsOptions");
      box2.hidden = !box2.hidden;
      $("chordsOptionsBtn").setAttribute("aria-expanded", String(!box2.hidden));
      return;
    }
    if (id === "chordsChangeScale") { setMode("scale"); openPicker(); return; }
  }

  // A fingering or reach change keeps the selected grip when it still exists.
  function keepGripShape() { persist(); render(false); }

  // Arrow keys inside a group of buttons: one tab stop, the arrows move and
  // select, Home and End jump (the WAI-ARIA toolbar pattern).
  function roveKey(event) {
    const group = event.target.closest && event.target.closest("[data-cx-rove]");
    if (!group) return false;
    const k = event.key;
    if (["ArrowLeft", "ArrowRight", "Home", "End"].indexOf(k) < 0) return k === "ArrowUp" || k === "ArrowDown";
    const items = Array.from(group.querySelectorAll("button")).filter((b) => !b.disabled && b.offsetParent !== null);
    const at = items.indexOf(event.target.closest("button"));
    if (at < 0 || !items.length) return true;
    let next = at;
    if (k === "Home") next = 0;
    else if (k === "End") next = items.length - 1;
    else next = Math.max(0, Math.min(items.length - 1, at + (k === "ArrowLeft" ? -1 : 1)));
    event.preventDefault();
    if (next === at) return true;
    items.forEach((b, i) => { b.tabIndex = i === next ? 0 : -1; });
    items[next].focus();
    keyNav = true;
    items[next].click();
    keyNav = false;
    return true;
  }
  // One tab stop per group: the pressed button, else the first.
  function rove(root) {
    (root || panel).querySelectorAll("[data-cx-rove]").forEach((group) => {
      const items = Array.from(group.querySelectorAll("button"));
      const on = items.find((b) => b.getAttribute("aria-pressed") === "true") || items[0];
      items.forEach((b) => { b.tabIndex = b === on ? 0 : -1; });
    });
  }

  function onKey(event) {
    const tag = event.target && event.target.tagName;
    if (tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA" || tag === "SUMMARY") return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    // Number keys pick a degree of the scale.
    if (inScale() && /^[1-9]$/.test(event.key)) {
      const d = scaleData();
      const tile = d.tiles.find((x) => x.key === "s" + (Number(event.key) - 1));
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      if (tile) selectTile(tile.key, { sound: false, focus: !!(event.target.closest && event.target.closest("#chordsTiles")) });
      return;
    }
    if (roveKey(event)) return;
    if (familyOn() && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].indexOf(event.key) >= 0) {
      familyKey(event);
      return;
    }
    const d = data();
    const inMatrix = !!(event.target.closest && event.target.closest("#chordsMatrix"));
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const next = stepGrip(d.shown, st.grip, event.key === "ArrowLeft" ? -1 : 1);
      event.preventDefault();
      if (next && next.id !== st.grip) select(next.id, { sound: false, focus: inMatrix });
      return;
    }
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      const next = stepRow(d.rows, st.grip, event.key === "ArrowUp" ? -1 : 1);
      event.preventDefault();
      if (next) select(next.id, { sound: false, focus: inMatrix });
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      const button = event.target.closest && event.target.closest("button");
      const box = event.target.closest && event.target.closest("[data-cx-grip], [data-cx-fam]");
      if (box) {
        event.preventDefault();
        if (box.hasAttribute("data-cx-fam")) selectFamily(box.getAttribute("data-cx-fam"), { sound: false, focus: true });
        else select(box.getAttribute("data-cx-grip"), { sound: false, focus: true });
        sound("strum");
        return;
      }
      if (button) return;   // every other button keeps its own Enter and Space
      event.preventDefault();
      sound("strum");
    }
  }

  function familyKey(event) {
    const rows = familyData();
    const inGrid = !!(event.target.closest && event.target.closest("#chordsMatrix"));
    let r = rows.findIndex((row) => row.tile.key === st.degree);
    let c = r >= 0 ? rows[r].cells.findIndex((cell) => cell.grip && cell.grip.id === st.grip) : -1;
    if (r < 0) r = 0;
    if (c < 0) c = Math.max(0, ZONE_IDS.indexOf(ui.zone));
    const k = event.key;
    const next = stepFamily(rows, r, c, k === "ArrowUp" ? -1 : k === "ArrowDown" ? 1 : 0, k === "ArrowLeft" ? -1 : k === "ArrowRight" ? 1 : 0);
    event.preventDefault();
    if (!next) return;
    const cell = rows[next.r].cells[next.c];
    ui.zone = cell.zone;
    selectFamily(rows[next.r].tile.key + ":" + cell.grip.id, { sound: false, focus: inGrid });
  }

  function setMode(mode) {
    const next = mode === "chord" ? "chord" : "scale";
    if (next === st.mode) return;
    st.mode = next;
    if (next === "scale") { sc = null; syncScaleChord(); }
    persist();
    render(false);
    const again = panel.querySelector(`[data-cx-mode="${next}"]`);
    if (again && document.activeElement && document.activeElement.closest && document.activeElement.closest(".cx-mode")) again.focus();
  }

  function setDepth(depth) {
    if (DEPTHS.indexOf(depth) < 0) return;
    st.depth = depth;
    sc = null;
    syncScaleChord();
    persist();
    render(false);
  }

  function setKey(pc) {
    if (host.setKey) host.setKey(mod12(pc));
    sc = null; fam = null;
    syncScaleChord();
    persist();
    render(false);
  }

  function chooseScale(id, fromPicker) {
    if (host.setScale) host.setScale(id);
    sc = null; fam = null;
    st.degree = "s0";
    syncScaleChord();
    closePicker(fromPicker !== false);
    persist();
    render(false);
  }

  // A tile tap: the tiles' pressed state, the head, the neck, the table and
  // the grip panel. The teachers, the scale strip and the depth line stay.
  function selectTile(key, opts) {
    const o = opts || {};
    st.degree = TILE_RE.test(key) ? key : "s0";
    ui.stepChord = null;
    if (prog && !o.fromProg) { const tile = currentTile(); if (tile) prog.follow(tile); }
    syncScaleChord();
    persist();
    if (!markTiles()) render(false);
    else updateChord();
    if (o.focus) { const node = panel.querySelector(`[data-cx-tile="${st.degree}"]`); if (node) node.focus(); }
    if (o.sound && st.sound) sound("strum");
  }

  function selectFamily(spec, opts) {
    const o = opts || {};
    const i = spec.indexOf(":");
    const key = spec.slice(0, i);
    const gripId = spec.slice(i + 1);
    st.degree = TILE_RE.test(key) ? key : "s0";
    syncScaleChord();
    if (GRIP_RE.test(gripId)) st.grip = gripId;
    const rows = familyData();
    const row = rows.find((x) => x.tile.key === st.degree);
    const cell = row && row.cells.find((x) => x.grip && x.grip.id === st.grip);
    if (cell) ui.zone = cell.zone;
    persist();
    if (!markTiles()) render(false);
    else updateChord();
    if (o.focus) { const node = panel.querySelector(`[data-cx-fam="${st.degree}:${st.grip}"]`); if (node) node.focus(); }
    if (o.sound && st.sound) sound("strum");
  }

  // A chip from the teachers' lines or the scale strip: in a scale, the tile
  // that plays it; otherwise (or when no tile does) the chord itself.
  function chipChord(patch, focusChip) {
    if (inScale()) {
      const d = scaleData();
      const tile = d.tiles.find((x) => x.rootPc === patch.root && x.type === patch.type);
      if (tile) { selectTile(tile.key, { sound: st.sound }); refocus(focusChip); return; }
      st.mode = "chord";
      status("Any chord: this chord is not on the number row at this depth.");
    }
    setChord(patch, focusChip);
  }
  function refocus(chipId) {
    if (!chipId) return;
    const again = panel.querySelector(`[data-cx-chord="${chipId}"]`);
    if (again) again.focus();
  }

  function setChord(patch, focusChip) {
    const next = Object.assign({}, st, patch);
    if (!isType(next.type)) return;
    st = cleanPrefs(Object.assign(next, { grip: "" }));
    cache = null;
    ui.shown = {};
    persist();
    render(false);
    const d = data();
    if (!d.grip) status("No grip of this chord fits the hand. Try Include stretches.");
    refocus(focusChip);
  }

  function select(gripId, opts) {
    const o = opts || {};
    const d = data();
    const grip = d.list.find((g) => g.id === gripId);
    if (!grip) return;
    st.grip = grip.id;
    const at = findCell(d.rows, grip.id);
    if (at) ui.shown[at.row + ":" + at.col] = at.index;
    persist();
    // A grip select: the neck, the selected cell and the grip panel.
    if (markMatrix()) {
      const d2 = data();
      renderHead(d2);
      renderNeck(false);
      renderSentence(d2);
      renderSpelled(d2);
      settle();
    } else {
      renderSelection();
      settle();
    }
    if (o.focus) focusGrip(grip.id);
    if (o.sound && st.sound) sound("strum");
  }

  function stepCell(spec) {
    const [r, c, dir] = spec.split(":").map(Number);
    const d = data();
    const cell = d.rows[r] && d.rows[r].cells[c];
    if (!cell || cell.grips.length < 2) return;
    const key = r + ":" + c;
    const now = shownIndex(d, r, c);
    const next = (now + (dir < 0 ? -1 : 1) + cell.grips.length) % cell.grips.length;
    ui.shown[key] = next;
    st.grip = cell.grips[next].id;
    persist();
    renderSelection();
    settle();
    const again = panel.querySelector(`[data-cx-step="${r}:${c}:${dir < 0 ? -1 : 1}"]`);
    if (again) again.focus();
  }

  function focusGrip(id) {
    const node = panel.querySelector(`[data-cx-grip="${id}"]`);
    if (node) node.focus();
  }

  function sound(how) {
    const d = data();
    if (!d.grip || !host.audio) return;
    play(host.audio, d.grip, how);
  }

  function share() {
    const scale = scaleNow();
    const base = scale && scale.base ? { id: scale.base, rootPc: scale.rootPc, acc: scale.acc } : null;
    const hash = encodeHash(st, tuning().id, base);
    const asScale = linkScale(st, base);
    const url = location.origin + location.pathname + location.search + hash;
    if (history.replaceState) history.replaceState(null, "", hash);
    const done = () => status(asScale ? "Link copied. It opens this scale, depth and chord." : "Link copied. It opens this chord.");
    const fallback = () => status("Copy the link from the address bar.");
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback);
    else fallback();
  }

  // ---- scale picker ---------------------------------------------------------------
  function openPicker() {
    ui.query = "";
    $("chordsScaleSearch").value = "";
    renderPicker();
    $("chordsScalePop").hidden = false;
    $("chordsScaleBtn").setAttribute("aria-expanded", "true");
    $("chordsScaleSearch").focus();
  }
  function closePicker(returnFocus) {
    const pop = $("chordsScalePop");
    if (!pop) return;
    pop.hidden = true;
    $("chordsScaleBtn").setAttribute("aria-expanded", "false");
    if (returnFocus) $("chordsScaleBtn").focus();
  }
  function onPickerKey(event) {
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closePicker(true); return; }
    if (event.key === "Enter" && event.target === $("chordsScaleSearch")) {
      const first = $("chordsScaleList").querySelector("[data-cx-scale]");
      if (first) { event.preventDefault(); first.click(); }
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.stopPropagation();
    const items = [$("chordsScaleSearch")].concat(Array.from($("chordsScaleList").querySelectorAll("[data-cx-scale]")));
    const at = items.indexOf(document.activeElement);
    const next = items[Math.max(0, Math.min(items.length - 1, at + (event.key === "ArrowDown" ? 1 : -1)))];
    if (next) { event.preventDefault(); next.focus(); }
  }
  function renderPicker() {
    const lib = window.ScaleLibrary;
    const EM = window.ExplorerModel;
    if (!lib) return;
    const search = EM && EM.searchScales ? EM.searchScales : (items) => items;
    const groups = scaleGroups(lib.SCALES, host.savedScales ? host.savedScales() : []);
    const scale = scaleNow();
    const currentId = scale ? scale.id : "";
    let shown = 0;
    const html = groups.map((group) => {
      const items = search(group.scales, ui.query);
      if (!items.length) return "";
      shown += items.length;
      return `<div class="nx-group cx-group" role="group" aria-label="${esc(group.label)}"><div class="cx-group-head" aria-hidden="true"><p class="nx-group-label">${esc(group.label)}</p>${group.hint ? `<p class="cx-group-hint">${esc(group.hint)}</p>` : ""}</div>${items.map((item) =>
        `<button type="button" class="nx-option" data-cx-scale="${esc(item.id)}" aria-pressed="${item.id === currentId}"><span class="nx-opt-name">${esc(item.name)}</span>${item.greek ? `<span class="nx-opt-greek" lang="el">${esc(item.greek)}</span>` : ""}<span class="nx-opt-degrees">${esc(lib.degreeLabels(item.offsets).join(" "))}</span></button>`).join("")}</div>`;
    }).join("");
    $("chordsScaleList").innerHTML = shown ? html : `<p class="nx-quiet">No scale matches “${esc(ui.query)}”.</p>`;
  }

  // ---- rendering ---------------------------------------------------------------
  function render(forceNeck) {
    if (!visible || !st) return;
    syncScaleChord();
    // Read phase: sizes before any write (the page is clean here).
    const neckWidth = Math.floor($("chordsNeckWrap").clientWidth);
    layout();
    renderPickers();
    renderOptions();
    renderScaleWork();
    renderSelection(forceNeck, neckWidth);
    renderScale();
    renderTeachers();
    rove();
    settle();
  }

  // The tiles' pressed state in place; false when the row is not on screen.
  function markTiles() {
    const row = $("chordsTiles");
    const buttons = row ? row.querySelectorAll("[data-cx-tile]") : [];
    let found = false;
    buttons.forEach((b) => {
      const on = !ui.stepChord && b.getAttribute("data-cx-tile") === st.degree;
      b.setAttribute("aria-pressed", String(on));
      b.tabIndex = on ? 0 : -1;
      if (on) found = true;
    });
    if (ui.stepChord && buttons.length) { buttons[0].tabIndex = 0; return true; }
    return found;
  }
  // The selected cell in place, in either table; false when the table must be redrawn.
  function clearCells(box) {
    box.querySelectorAll(".cx-cell-on").forEach((c) => c.classList.remove("cx-cell-on"));
    box.querySelectorAll('.cx-boxbtn[aria-pressed="true"]').forEach((b) => { b.setAttribute("aria-pressed", "false"); b.tabIndex = -1; });
  }
  function pressCell(button) {
    button.setAttribute("aria-pressed", "true");
    button.tabIndex = 0;
    const cell = button.closest(".cx-cell");
    if (cell) cell.classList.add("cx-cell-on");
  }
  function markMatrix() {
    const box = $("chordsMatrix");
    if (!box || box.classList.contains("cx-fam") || !st.grip) return false;
    const next = box.querySelector(`[data-cx-grip="${st.grip}"]`);
    if (!next) return false;
    clearCells(box);
    pressCell(next);
    return true;
  }
  function markFamily() {
    const box = $("chordsMatrix");
    if (!box || !box.classList.contains("cx-fam")) return false;
    clearCells(box);
    box.setAttribute("data-zone", ui.zone || "open");
    box.querySelectorAll(".cx-frow").forEach((r) => r.classList.toggle("cx-frow-on", r.getAttribute("data-cx-row") === st.degree));
    const next = st.grip ? box.querySelector(`[data-cx-fam="${st.degree}:${st.grip}"]`) : null;
    if (next) pressCell(next);
    else {
      const buttons = Array.from(box.querySelectorAll(".cx-boxbtn"));
      const one = buttons.find((b) => b.closest(".cx-cell").getAttribute("data-zone") === ui.zone) || buttons[0];
      if (one) one.tabIndex = 0;
    }
    return true;
  }
  // After the chord changed inside a scale: what follows the chord.
  function updateChord() {
    renderPickers();
    const d = data();
    renderHead(d);
    renderNeck(false);
    renderSentence(d);
    if (!(familyOn() && markFamily())) renderMatrix(d);
    renderSpelled(d);
    renderSources(d);
    settle();
  }

  // Everything that follows the selected grip.
  function renderSelection(forceNeck, neckWidth) {
    const d = data();
    renderHead(d);
    renderNeck(!!forceNeck, neckWidth);
    renderSentence(d);
    renderGridBar();
    renderMatrix(d);
    renderSpelled(d);
    renderSources(d);
    rove($("chordsGridBar"));
  }

  function renderHead(d) {
    const tile = currentTile();
    const ext = inScale() ? ui.stepChord : null;
    const num = ext ? ext.roman || "" : tile && tile.rootPc === st.root && tile.type === st.type ? tile.roman : "";
    $("chordsTitle").innerHTML = (num ? `<span class="cx-head-num">${esc(num)}</span><span class="cx-head-sep" aria-hidden="true"> · </span>` : "") + esc(d.info.title);
    $("chordsNotes").textContent = d.info.notes.join(" ");
    $("chordsFormula").textContent = d.info.formula;
    $("chordsStrum").disabled = !d.grip;
    $("chordsArp").disabled = !d.grip;
  }

  function renderPickers() {
    const scale = scaleNow();
    const keyMode = inScale();
    const keyPc = keyMode && scale ? scale.rootPc : st.root;
    const keyAcc = keyMode && scale ? scale.acc : st.acc;
    panel.querySelectorAll("[data-cx-mode]").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.getAttribute("data-cx-mode") === st.mode)));
    $("chordsRootLabel").textContent = keyMode ? "Key" : "Root";
    panel.querySelectorAll("[data-cx-root]").forEach((button) => {
      const pc = +button.getAttribute("data-cx-root");
      const name = rootName(pc, keyAcc);
      button.textContent = name;
      button.setAttribute("aria-label", (keyMode ? "Key " : "Root ") + words(name));
      button.setAttribute("aria-pressed", String(pc === keyPc));
    });
    panel.querySelectorAll("[data-cx-acc]").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.getAttribute("data-cx-acc") === keyAcc)));
    panel.querySelectorAll("[data-cx-type]").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.getAttribute("data-cx-type") === st.type)));
    const more = $("chordsMore");
    more.value = MORE_TYPES.indexOf(st.type) >= 0 ? st.type : "";
    more.classList.toggle("cx-more-on", MORE_TYPES.indexOf(st.type) >= 0);
    $("chordsTypeRow").hidden = keyMode;
    $("chordsScaleField").hidden = !keyMode;
    // The key leads the button: on a phone the key row lives inside the list.
    $("chordsScaleName").textContent = (scale ? rootName(scale.rootPc, scale.acc) + " · " : "") + scaleLabel(scale);
    $("chordsScaleBtn").title = scale && scale.greek ? scale.greek : "";
  }

  function renderOptions() {
    const labels = laouto() ? ["One finger per note (Zotos)", "Index barre (Mystakidis)"] : ["One finger per note", "Index barre"];
    panel.querySelectorAll("[data-cx-barre]").forEach((button) => {
      const on = button.getAttribute("data-cx-barre") === "1";
      button.textContent = labels[on ? 1 : 0];
      button.setAttribute("aria-pressed", String(on === st.barre));
    });
    panel.querySelectorAll("[data-cx-reach]").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.getAttribute("data-cx-reach") === st.reach)));
    panel.querySelectorAll("[data-cx-labels]").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.getAttribute("data-cx-labels") === st.labels)));
    $("chordsSound").checked = st.sound;
    $("chordsLefty").checked = lefty();
  }

  // The depth control, its line, the number row, the cadence and the tunes.
  function renderScaleWork() {
    const box = $("chordsScaleWork");
    box.hidden = !inScale();
    const progBox = $("chordsProg");
    if (!inScale()) { if (progBox) progBox.hidden = true; return; }
    const d = scaleData();
    const scale = d.scale;
    const lao = laouto();
    const scaleId = scale ? scale.base : "";
    // The progressions first: an open row decides the chord on the page.
    if (prog) { prog.update(progScale()); prog.redrawChart(); fromProg(prog.current()); reserveFor(prog.current()); if (progBox) progBox.hidden = !prog.rows().length; }
    panel.querySelectorAll(".cx-depth [data-cx-depth]").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.getAttribute("data-cx-depth") === st.depth)));
    panel.querySelectorAll("[data-cx-big]").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.getAttribute("data-cx-big") === st.big)));
    const offer = depthOffer(st.depth, scaleId, lao);
    const line = offer ? { who: "", says: offer.says, source: offer.source } : depthLine(st.depth, scaleId, lao);
    const cite = line.source ? shortCite(line.source) : "";
    $("chordsUsage").innerHTML = (line.who ? `<b>${esc(line.who)}:</b> ` : "") + esc(line.says) +
      (cite ? ` <span class="cx-cite">${esc(cite)}</span>` : "") +
      (offer ? ` <button type="button" class="cx-link" data-cx-depth="${esc(offer.depth)}">Show ${esc(DEPTH_LABEL[offer.depth])}</button>` : "");
    const row = $("chordsTiles");
    if (!d.tiles.length) {
      row.innerHTML = `<p class="nx-quiet">${scale ? "This scale has too few notes for chords." : "Choose a scale to see its chords."}</p>`;
    } else {
      const names = st.big === "names";
      const sel = tileFor(d.tiles, st.degree);
      row.innerHTML = d.tiles.map((tile) => {
        const on = tile === sel && !ui.stepChord;
        return `<button type="button" class="cx-tile${tile.extra ? " cx-tile-extra" : ""}${tile.fellBack ? " cx-tile-fell" : ""}" data-cx-tile="${tile.key}" aria-pressed="${on}" tabindex="${on ? 0 : -1}" aria-label="${esc(tileSpoken(tile))}">` +
          `<span class="cx-tile-top"><span class="cx-tile-big">${esc(names ? tile.symbol : tile.roman)}</span>${tile.main ? '<span class="cx-main">Main</span>' : ""}</span>` +
          `<span class="cx-tile-sub">${esc(names ? tile.roman : tile.symbol)}</span>` +
          `<span class="cx-tile-line">${esc(tile.line)}</span></button>`;
      }).join("");
    }
    row.setAttribute("data-cx-rove", "");
    const related = relatedScales(scaleId);
    const relBox = $("chordsRelated");
    relBox.innerHTML = related.filter((g) => g && Array.isArray(g.scales) && g.scales.length).map((g) =>
      `<div class="cx-related-line"><span class="cx-label">${esc(g.label)}</span><div class="cx-chips">${g.scales.map((s) =>
        `<button type="button" class="cx-chip" data-cx-related="${esc(s.id)}">${esc(s.name)}</button>`).join("")}</div></div>`).join("");
    relBox.hidden = !relBox.innerHTML;
    const cadence = lao ? cadenceLine(d.ladder) : "";
    const lead = d.tiles.length ? leadLine(d.ladder) : "";
    $("chordsCadence").innerHTML = (lead ? `<span class="cx-lead">${esc(lead)}</span>` : "") +
      (lead && cadence ? '<span class="cx-lead" aria-hidden="true"> · </span>' : "") + (cadence ? `<span>${esc(cadence)}</span>` : "");
    $("chordsCadence").hidden = !lead && !cadence;
    const taught = lao ? taughtLine(d.ladder, scaleId) : "";
    $("chordsTaught").textContent = taught;
    $("chordsTaught").hidden = !taught;
    const practice = CP();
    const tunes = lao && scaleId && practice && typeof practice.tunes === "function" ? practice.tunes(scaleId) : [];
    $("chordsTunes").innerHTML = tunes.length ? `<span class="cx-label">Tunes Zotos names</span> <span lang="el">${esc(tunes.join(", "))}</span>` : "";
    $("chordsTunes").hidden = !tunes.length;
  }

  // ---- compact layout (phones, and short landscape screens) ------------------
  // On a narrow page the key row moves to the top of the scale list (the
  // scale button names the key), and Share, Numbers/Names and Options go
  // into one More panel beside Strum, so the number row and the neck fit on
  // the first screen. Desktop and iPad keep everything on the page.
  // width: from a ResizeObserver entry, so the observer never forces a layout.
  function layout(knownWidth) {
    if (!panel) return;
    const width = knownWidth || panel.clientWidth;
    if (!width) return;
    const short = window.innerHeight <= 480;
    const compact = width <= 600 || short;
    panel.classList.toggle("cx-compact", compact);
    panel.classList.toggle("cx-short", short);
    const keyRow = $("chordsKeyRow"), pop = $("chordsScalePop"), typeRow = $("chordsTypeRow");
    if (compact && inScale()) { if (keyRow.parentNode !== pop) pop.insertBefore(keyRow, pop.firstChild); }
    else if (keyRow.nextSibling !== typeRow) typeRow.parentNode.insertBefore(keyRow, typeRow);
    const opts = $("chordsOptions"), share = $("chordsShare"), btn = $("chordsOptionsBtn"), big = panel.querySelector(".cx-big");
    const actions = $("chordsActions"), depthRow = panel.querySelector(".cx-depthrow"), modeRow = panel.querySelector(".cx-moderow"), pickers = $("chordsPickers");
    if (compact) {
      if (btn.parentNode !== actions) actions.appendChild(btn);
      if (share.parentNode !== opts) opts.insertBefore(share, opts.firstChild);
      if (big && big.parentNode !== opts) opts.insertBefore(big, share.nextSibling);
      if (pickers.firstChild !== opts) pickers.insertBefore(opts, pickers.firstChild);
      btn.textContent = "More";
    } else {
      if (btn.parentNode !== modeRow) modeRow.appendChild(btn);
      if (share.parentNode !== actions) actions.appendChild(share);
      if (big && big.parentNode !== depthRow) depthRow.appendChild(big);
      if (pickers.lastChild !== opts) pickers.appendChild(opts);
      btn.textContent = "Options";
    }
  }
  // Reads that need the finished layout run once, after every write of a
  // render: the usage line's More, the tile row's scroll, the matrix strips'.
  let afterWrites = [];
  function settle() {
    usageFit();
    tilesIntoView();
    const jobs = afterWrites;
    afterWrites = [];
    jobs.forEach((job) => job());
  }
  // On a compact page the line under the depth control is one line with More.
  function usageFit() {
    const p = $("chordsUsage"), more = $("chordsUsageMore");
    if (!p || !more) return;
    const compact = panel.classList.contains("cx-compact");
    p.classList.toggle("cx-usage-open", !compact || ui.usageOpen);
    more.hidden = !compact || (!ui.usageOpen && p.scrollHeight <= p.clientHeight + 1);
    more.setAttribute("aria-expanded", String(!!ui.usageOpen));
    more.textContent = ui.usageOpen ? "Less" : "More";
  }
  // The number row scrolls sideways on a phone: keep the selected tile in view
  // without moving the page.
  function tilesIntoView() {
    const row = $("chordsTiles");
    if (!row || row.scrollWidth <= row.clientWidth + 1) return;
    const sel = row.querySelector('[aria-pressed="true"]');
    if (!sel) return;
    const r = row.getBoundingClientRect(), b = sel.getBoundingClientRect();
    if (b.left < r.left) row.scrollLeft += b.left - r.left - 8;
    else if (b.right > r.right) row.scrollLeft += b.right - r.right + 8;
  }

  function renderNeck(force, knownWidth) {
    const wrap = $("chordsNeckWrap");
    const svg = $("chordsNeck");
    // A width read before the render's writes; a resize redraws anyway.
    const width = knownWidth || Math.floor(wrap.clientWidth);
    if (!width || !st) return;
    const d = data();
    const t = tuning();
    const NX = window.NeckExplorer;
    const win = fretWindow(t, d.grip, window.innerWidth < 600);
    const isCoarse = coarse();
    let vertical = false;
    if (window.innerWidth < 600) {
      const flat = NX.geometry({ strings: t.open.length, from: win.from, to: win.to, width, vertical: false, coarse: isCoarse });
      vertical = flat.along < 44;
    }
    const key = [t.id, win.from, win.to, width, vertical, lefty(), isCoarse].join("|");
    if (force || key !== geomKey || !geom) {
      geom = NX.geometry({ strings: t.open.length, from: win.from, to: win.to, width, vertical, lefty: lefty(), coarse: isCoarse });
      NX.draw(svg, geom, t);
      geomKey = key;
      wrap.classList.toggle("nx-vertical", vertical);
    }
    const marks = neckMarks(t, d.grip, d.info, st.labels, win.from, win.to);
    NX.drawMarkers(svg, geom, marks.items);
    const layer = svg.querySelector(".nx-markers");
    if (layer) {
      marks.mutes.forEach((m) => {
        const box = geom.cell(m.s, m.f);
        const node = document.createElementNS("http://www.w3.org/2000/svg", "text");
        node.setAttribute("x", box.cx); node.setAttribute("y", box.cy);
        node.setAttribute("class", "cx-mute"); node.setAttribute("text-anchor", "middle"); node.setAttribute("dominant-baseline", "central");
        node.textContent = "×";
        layer.appendChild(node);
      });
    }
    svg.setAttribute("aria-label", d.grip
      ? words(d.info.title) + ", grip " + pattern(d.grip) + " on " + t.name + "."
      : words(d.info.title) + " on " + t.name + ". No grip shown.");
  }

  function renderSentence(d) {
    const t = tuning();
    // The octave-pair line is said once per visit, with the first grip shown.
    // A new instrument in the same visit gets its own first mention.
    if (d.grip && (!ui.octaveSaid || ui.octaveTuning !== t.id)) { ui.octaveSaid = true; ui.octaveTuning = t.id; ui.octaveGrip = d.grip.id; }
    const withOctaves = !!d.grip && d.grip.id === ui.octaveGrip && ui.octaveTuning === t.id;
    $("chordsSentence").textContent = d.grip ? sentence(t, d.grip, d.info, { octaves: withOctaves, lowest: d.lowest }) : "No grip of this chord fits in reach on this instrument.";
  }

  function shownIndex(d, r, c) {
    const cell = d.rows[r].cells[c];
    const k = cell.grips.findIndex((g) => g.id === st.grip);
    if (k >= 0) return k;
    const kept = ui.shown[r + ":" + c];
    return Number.isInteger(kept) && kept < cell.grips.length ? kept : 0;
  }

  // chord = { root, type } the grip belongs to; attr = the button's data attribute.
  function boxButton(t, grip, selected, chord, attr) {
    const printed = printedSource(t.id, chord.root, chord.type, grip.id);
    const practice = CP();
    const cite = printed ? practice.SOURCES[printed].cite : "";
    const label = (chord.name ? chord.name + ", " : "") + "Grip " + pattern(grip).replace(/x/g, "not played") + ", " + rowLabel(grip.bass.role) + (grip.effort === "stretch" ? ", stretch" : "") + (printed ? ", in print" : "");
    return `<button type="button" class="cx-boxbtn" ${attr} tabindex="${selected ? 0 : -1}" aria-pressed="${selected}" aria-label="${esc(words(label))}">` +
      boxSvg(t, grip, { lefty: lefty() }) +
      `<span class="cx-pattern">${esc(pattern(grip))}</span>` +
      (grip.effort === "stretch" || printed ? `<span class="cx-tags">${grip.effort === "stretch" ? '<span class="nx-tag">Stretch</span>' : ""}${printed ? `<span class="nx-tag" title="${esc(cite)}">In print</span>` : ""}</span>` : "") +
      "</button>";
  }

  function renderGridBar() {
    const bar = $("chordsGridBar");
    const can = inScale() && scaleData().tiles.length > 0;
    bar.hidden = !can;
    const on = familyOn();
    panel.querySelectorAll("[data-cx-grid]").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.getAttribute("data-cx-grid") === (on ? "family" : "chord"))));
    $("chordsBassField").hidden = !on;
    $("chordsZoneField").hidden = !on;
    if (!ui.zone) {
      const d = data();
      ui.zone = d.grip ? d.grip.zone : "open";
    }
    panel.querySelectorAll("[data-cx-bass]").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.getAttribute("data-cx-bass") === st.bass)));
    panel.querySelectorAll("[data-cx-zone]").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.getAttribute("data-cx-zone") === ui.zone)));
  }

  function renderMatrix(d) {
    const box = $("chordsMatrix");
    if (familyOn()) { renderFamily(box); return; }
    box.classList.remove("cx-fam");
    box.setAttribute("aria-label", "Inversions by position");
    const t = tuning();
    const chord = { root: st.root, type: st.type, name: "" };
    const head = '<div class="cx-mhead" aria-hidden="true"><span></span>' + ZONES.map((z) => `<span>${esc(z.label)}</span>`).join("") + "</div>";
    const rows = d.rows.map((row, r) => {
      const cells = row.cells.map((cell, c) => {
        if (!cell.grips.length) return `<div class="cx-cell cx-empty"><span class="cx-zone">${esc(zoneShort(cell.label))}</span><span class="cx-none">None in reach</span></div>`;
        const k = shownIndex(d, r, c);
        const grip = cell.grips[k];
        const selected = grip.id === st.grip;
        const stepper = cell.grips.length > 1
          ? `<div class="cx-stepper"><button type="button" class="cx-step" tabindex="-1" data-cx-step="${r}:${c}:-1" aria-label="Previous grip, ${esc(row.label)}, ${esc(cell.label)}">‹</button>` +
            `<span class="cx-count" aria-live="polite">${k + 1} of ${cell.grips.length}</span>` +
            `<button type="button" class="cx-step" tabindex="-1" data-cx-step="${r}:${c}:1" aria-label="Next grip, ${esc(row.label)}, ${esc(cell.label)}">›</button></div>`
          : "";
        return `<div class="cx-cell${selected ? " cx-cell-on" : ""}"><span class="cx-zone">${esc(zoneShort(cell.label))}</span>${boxButton(t, grip, selected, chord, `data-cx-grip="${esc(grip.id)}"`)}${stepper}</div>`;
      }).join("");
      const none = row.cells.every((cell) => !cell.grips.length);
      return `<div class="cx-mrow${none ? " cx-mrow-empty" : ""}" role="group" aria-label="${esc(row.label)}"><p class="cx-rowlabel">${esc(row.label)}</p><div class="cx-cells">${cells}</div></div>`;
    }).join("");
    // Redrawing must not throw a sideways strip (phones) back to its start.
    // Strips only scroll on a compact page; elsewhere nothing is read.
    const compact = panel.classList.contains("cx-compact");
    const was = compact ? Array.from(box.querySelectorAll(".cx-cells"), (strip) => strip.scrollLeft) : [];
    box.innerHTML = d.list.length ? head + rows : '<p class="nx-quiet">No grip of this chord fits the hand on this instrument. Try Include stretches under Options.</p>';
    if (was.length) box.querySelectorAll(".cx-cells").forEach((strip, k) => { if (was[k]) strip.scrollLeft = was[k]; });
    // One tab stop for the table; the arrow keys move inside it.
    if (!box.querySelector('.cx-boxbtn[tabindex="0"]')) { const first = box.querySelector(".cx-boxbtn"); if (first) first.tabIndex = 0; }
    if (compact) afterWrites.push(stripIntoView);
  }
  // The selected grip is always in view inside its strip.
  function stripIntoView() {
    const on = $("chordsMatrix").querySelector(".cx-cell-on");
    const strip = on && on.parentElement;
    if (strip && strip.scrollWidth > strip.clientWidth + 1) {
      const a = on.getBoundingClientRect();
      const b = strip.getBoundingClientRect();
      if (a.left < b.left) strip.scrollLeft -= b.left - a.left;
      else if (a.right > b.right) strip.scrollLeft += a.right - b.right;
    }
  }

  // The family: rows are the degrees, columns the parts of the neck. On a
  // narrow page one part of the neck at a time, picked with the pills above.
  function renderFamily(box) {
    const t = tuning();
    const rows = familyData();
    box.classList.add("cx-fam");
    box.setAttribute("data-zone", ui.zone || "open");
    box.setAttribute("aria-label", "The chords of the scale in each part of the neck");
    const head = '<div class="cx-mhead" aria-hidden="true"><span></span>' + ZONES.map((z) => `<span>${esc(z.label)}</span>`).join("") + "</div>";
    const body = rows.map((row) => {
      const tile = row.tile;
      const chord = { root: tile.rootPc, type: tile.type, name: tile.roman + " " + tile.name };
      const cells = row.cells.map((cell) => {
        if (!cell.grip) return `<div class="cx-cell cx-empty" data-zone="${cell.zone}"><span class="cx-none">None in reach</span></div>`;
        const selected = tile.key === st.degree && cell.grip.id === st.grip;
        return `<div class="cx-cell${selected ? " cx-cell-on" : ""}" data-zone="${cell.zone}">${boxButton(t, cell.grip, selected, chord, `data-cx-fam="${tile.key}:${esc(cell.grip.id)}"`)}</div>`;
      }).join("");
      const on = tile.key === st.degree;
      return `<div class="cx-mrow cx-frow${on ? " cx-frow-on" : ""}" data-cx-row="${tile.key}" role="group" aria-label="${esc(words(tile.roman + ", " + tile.name))}">` +
        `<p class="cx-rowhead"><b>${esc(st.big === "names" ? tile.symbol : tile.roman)}</b><span>${esc(st.big === "names" ? tile.roman : tile.symbol)}</span>${tile.main ? '<span class="cx-main">Main</span>' : ""}${tile.extra ? `<span class="cx-rowwho">${esc(tile.line)}</span>` : ""}</p>` +
        `<div class="cx-cells">${cells}</div></div>`;
    }).join("");
    box.innerHTML = head + body;
    const buttons = Array.from(box.querySelectorAll(".cx-boxbtn"));
    if (!buttons.some((b) => b.tabIndex === 0) && buttons.length) {
      const visibleOne = buttons.find((b) => b.closest(".cx-cell").getAttribute("data-zone") === ui.zone) || buttons[0];
      visibleOne.tabIndex = 0;
    }
  }

  function renderSpelled(d) {
    const t = tuning();
    const rows = spelled(t, d.grip, d.info);
    $("chordsSpelled").innerHTML = rows.length
      ? `<h3 class="cx-h">Grip ${esc(pattern(d.grip))}</h3><p class="cx-inv">${esc(d.info.title)} · ${esc(rowLabel(d.grip.bass.role))}</p><ol class="cx-spell">${rows.map((row) =>
          `<li data-role="${row.group}"><i aria-hidden="true"></i><b>${esc(row.courseName)}</b><span>${esc(row.text.slice(row.courseName.length + 3))}</span></li>`).join("")}</ol>`
      : "";
  }

  // "Chords in D Rast": in Any chord, a way back to the scale's chords.
  function renderScale() {
    const box = $("chordsScale");
    const scale = scaleNow();
    const chips = inScale() ? { triads: [], sevenths: [] } : scaleChips(scale);
    const list = ui.sevenths ? chips.sevenths : chips.triads;
    if (!scale || (!chips.triads.length && !chips.sevenths.length)) { box.hidden = true; box.innerHTML = ""; return; }
    box.hidden = false;
    const name = rootName(scale.rootPc, scale.acc) + " " + scale.name;
    box.innerHTML =
      `<div class="cx-strip-head"><h3 class="cx-h">Chords in ${esc(name)}</h3>` +
      '<div class="nx-seg" role="group" aria-label="Chord size" data-cx-rove>' +
        `<button type="button" data-cx-set="3" aria-pressed="${!ui.sevenths}">Triads</button><button type="button" data-cx-set="7" aria-pressed="${ui.sevenths}">7ths</button></div>` +
      '<button type="button" id="chordsChangeScale" class="cx-link">Change scale</button></div>' +
      `<div class="cx-chips">${list.map((c) => chipButton(c, c.label)).join("") || '<p class="nx-quiet">No chord here has a grip type.</p>'}</div>`;
  }

  function chipButton(c, label) {
    const on = c.rootPc === st.root && c.type === st.type;
    return `<button type="button" class="cx-chip" data-cx-chord="${c.rootPc}:${c.acc}:${c.type}" aria-pressed="${on}">${esc(label)}</button>`;
  }

  function renderTeachers() {
    const box = $("chordsTeachers");
    const t = tuning();
    const scale = scaleNow();
    const lines = /^laouto/.test(t.id) && scale && scale.base ? teacherLines(scale.base, scale.rootPc, scale.acc) : [];
    if (!lines.length) { box.hidden = true; box.innerHTML = ""; box.removeAttribute("data-cx-key"); return; }
    box.hidden = false;
    // Rebuilt only when what it shows changes (the scale, or the way in).
    const tkey = [t.id, scale.base, scale.rootPc, scale.acc, inScale() ? "s" : "c", inScale() ? "" : st.root + ":" + st.type].join("|");
    if (box.getAttribute("data-cx-key") === tkey) return;
    box.setAttribute("data-cx-key", tkey);
    // In a scale the number row already shows the chords and the cadence, so
    // the block keeps only who says what; Any chord keeps the chips.
    const chips = !inScale();
    box.innerHTML = '<h3 class="cx-h">What laouto teachers play in this dromos</h3>' + lines.map((line) =>
      `<div class="cx-teacher"><b>${esc(line.teacher)}${line.source ? ` <span class="cx-cite">${esc(shortCite(line.source))}</span>` : ""}</b>` +
      (chips ? `<div class="cx-chips">${line.chords.map((c) =>
        chipButton(c, c.label) + (c.alt ? '<span class="cx-or">or</span>' + chipButton(c.alt, c.alt.label) : "")).join("")}</div>` : "") +
      (chips && line.cadence ? `<span class="cx-cadence">${esc(line.cadence)}</span>` : "") +
      (line.note ? `<p class="nx-quiet">${esc(line.note)}</p>` : "") + "</div>").join("");
  }

  // Every source the page cites: the teachers' sets, Zotos's chord row, the
  // line under the depth control and the "In print" tags.
  function renderSources(d) {
    const box = $("chordsSources");
    const practice = CP();
    const t = tuning();
    const ids = [];
    const add = (id) => { if (id && practice && has(practice.SOURCES, id) && ids.indexOf(id) < 0) ids.push(id); };
    const scale = scaleNow();
    const lao = /^laouto/.test(t.id);
    if (lao && scale && scale.base) teacherLines(scale.base, scale.rootPc, scale.acc).forEach((line) => add(line.source));
    if (inScale() && lao) {
      const sd = scaleData();
      if (sd.ladder && sd.ladder.row) add(sd.ladder.row.source);
      const scaleId = scale ? scale.base : "";
      const offer = depthOffer(st.depth, scaleId, lao);
      add(offer ? offer.source : depthLine(st.depth, scaleId, lao).source);
    }
    // The printed sources of this chord's grips, once per chord.
    if (cache && !cache.printedIds) {
      const seen = [];
      d.list.forEach((g) => { const id = printedSource(t.id, st.root, st.type, g.id); if (id && seen.indexOf(id) < 0) seen.push(id); });
      cache.printedIds = seen;
    }
    (cache && cache.printedIds ? cache.printedIds : []).forEach(add);
    if (!ids.length) { box.hidden = true; box.innerHTML = ""; box.removeAttribute("data-cx-ids"); return; }
    box.hidden = false;
    // Same list as on screen: leave it (and its open state) alone.
    if (box.getAttribute("data-cx-ids") === ids.join(",")) return;
    box.setAttribute("data-cx-ids", ids.join(","));
    const open = box.querySelector("details") && box.querySelector("details").open;
    box.innerHTML = `<details class="page-more cx-more-sources"${open ? " open" : ""}><summary>Sources (${ids.length})</summary><ul class="cx-sources">${ids.map((id) => {
      const s = practice.SOURCES[id];
      return `<li>${esc(s.cite)}. <span class="cx-srctype">${esc(s.type)}</span>${s.url ? ` <a href="${esc(s.url)}" target="_blank" rel="noopener" aria-label="Open: ${esc(s.cite)}">Open</a>` : ""}</li>`;
    }).join("")}</ul></details>`;
  }

  // ---- lifecycle ---------------------------------------------------------------
  function mount(hostApi) {
    host = hostApi;
    panel = $("panelChords");
    if (!panel || mounted) return;
    build();
    wire();
    if (window.ProgressionsView) {
      prog = window.ProgressionsView.create({
        root: $("chordsProg"), id: "chordsPg", inlineLine: true, chart: progChart,
        onChange: (cur) => {
          fromProg(cur);
          reserveFor(cur);
          persist();
          markTiles();
          updateChord();
          tilesIntoView();
        }
      });
    }
    mounted = true;
  }

  function show() {
    if (!mounted) return;
    visible = true;
    owner = host.profileId ? host.profileId() : null;
    // The open progression belongs to the player: another profile starts closed.
    if (window.ProgressionsView) window.ProgressionsView.setProfile(owner);
    st = cleanPrefs(host.load());
    cache = null; sc = null; fam = null; geomKey = ""; ui.shown = {}; ui.octaveSaid = false; ui.octaveGrip = ""; ui.zone = ""; ui.stepChord = null;
    $("chordsOptions").hidden = true;
    $("chordsOptionsBtn").setAttribute("aria-expanded", "false");
    closePicker(false);
    const decoded = typeof location !== "undefined" ? decodeHash(location.hash, host.tunings().map((t) => t.id)) : null;
    if (decoded) {
      st = applyShared(st, decoded);
      applying = true;
      try {
        applyLinkScale(decoded, host);
        if (decoded.tuningId && decoded.tuningId !== tuning().id) host.setTuning(decoded.tuningId);
      } finally { applying = false; }
      if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
      cache = null; sc = null; fam = null;
      saveNow();
      status(st.mode === "scale" ? "Opened a shared scale." : "Opened a shared chord.");
    } else {
      status("");
    }
    render(true);
  }

  // Open the page on one chord (from the Fretboard page's Shapes action).
  function open(spec) {
    const s = spec || {};
    const base = cleanPrefs(host ? host.load() : null);
    const patch = { grip: "", mode: "chord" };
    // In a scale: the Fretboard page's scale and key, on one degree.
    if (s.mode === "scale") {
      patch.mode = "scale";
      if (typeof s.degree === "string" && TILE_RE.test(s.degree)) patch.degree = s.degree;
    }
    if (Number.isInteger(s.rootPc)) patch.root = mod12(s.rootPc);
    if (s.acc === "sharp" || s.acc === "flat") patch.acc = s.acc;
    if (isType(s.type)) patch.type = s.type;
    const next = cleanPrefs(Object.assign(base, patch));
    if (host) host.save(next);
    if (visible) { st = next; cache = null; sc = null; ui.shown = {}; ui.stepChord = null; render(false); }
    return next;
  }

  // The instrument, the key or the handedness changed elsewhere in the app.
  function refresh() {
    if (!mounted || !visible) return;
    if (!st) { show(); return; }
    if (applying) return;
    // A new instrument or tuning: the grip search starts again.
    const tk = tuning().id + "|" + (tuning().open || []).join(",");
    if (ui.tuningKey && ui.tuningKey !== tk) clearGripCache();
    ui.tuningKey = tk;
    cache = null; sc = null; fam = null;
    persist();
    render(true);
  }

  function hide() {
    visible = false;
    clearTimeout(saveTimer);
    if (mounted) closePicker(false);
    saveNow();
    st = null;
    owner = null;
  }

  // What the Coach is told about this page: the scale, depth and degree.
  function context() {
    if (!visible || !st) return null;
    const scale = scaleNow();
    const tile = currentTile();
    return {
      mode: st.mode,
      scale: scale ? (rootName(scale.rootPc, scale.acc) + " " + scale.name).slice(0, 60) : "",
      depth: st.depth,
      degree: tile ? (tile.roman + " " + tile.symbol).slice(0, 24) : ""
    };
  }

  window.ChordsModel = Model;
  window.ChordsPage = { mount, show, hide, refresh, open, context, Model };
})();

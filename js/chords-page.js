/* chords-page.js: the Chords page. Pick a chord, see every way to hold it in
 * every part of the neck, pick one, hear it.
 *
 * window.ChordsModel is pure logic (no DOM): the stored state and its
 * cleaner, the share link, the inversion-by-position matrix, the chord box
 * drawing, the plain-word sentences and the chips from the scale and from
 * laouto teachers. window.ChordsPage is the controller. Like js/explorer.js
 * it reaches the app only through the host object app.js passes to mount().
 *
 * The grips come from js/chord-shapes.js (window.ChordShapes); teaching data
 * from js/chord-practice.js (window.ChordPractice). The bass of a grip is its
 * lowest SOUNDING note: on the laouto (C3 G2 D3 A3) that is usually the G
 * course, never simply course index 0.
 */
(function () {
  "use strict";

  const mod12 = (n) => ((n % 12) + 12) % 12;
  const SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
  const CS = () => window.ChordShapes;
  const CP = () => window.ChordPractice;
  const has = (obj, key) => !!obj && Object.prototype.hasOwnProperty.call(obj, key);

  const MAIN_TYPES = ["maj", "min", "five", "dom7", "min7", "maj7"];
  const MORE_TYPES = ["sus4", "sus2", "dim", "aug", "six", "min6", "m7b5", "dim7"];
  const TYPE_LABEL = {
    maj: "Major", min: "Minor", five: "5", dom7: "7", min7: "m7", maj7: "maj7",
    sus4: "sus4", sus2: "sus2", dim: "dim", aug: "aug", six: "6", min6: "m6", m7b5: "m7♭5", dim7: "°7"
  };
  const TYPE_TITLE = { five: "Root and 5th, no 3rd" };
  const LABEL_MODES = ["tones", "notes", "fingers"];
  const ZONES = Object.freeze([
    Object.freeze({ id: "open", label: "Open" }),
    Object.freeze({ id: "low", label: "Hand at frets 1 to 4" }),
    Object.freeze({ id: "mid", label: "Hand at frets 5 to 8" }),
    Object.freeze({ id: "upper", label: "Hand at fret 9 and up" })
  ]);
  // A cell offers its best few grips, not every fingering the search finds.
  const CELL_MAX = 6;
  const DEFAULTS = Object.freeze({ root: 2, acc: "sharp", type: "maj", grip: "", barre: false, reach: "all", labels: "tones", sound: true });
  const GRIP_RE = /^(x|\d{1,2})(-(x|\d{1,2})){0,11}$/;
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
      .replace(/♭/g, " flat").replace(/♯/g, " sharp").replace(/°/g, " diminished ");
  }
  function isType(id) { return !!(CS() && CS().type(id)); }
  function listWords(items) {
    if (items.length <= 1) return items.join("");
    return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
  }

  // ---- stored state (also used by js/profiles.js) ----------------------------
  function cleanPrefs(raw) {
    const r = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    return {
      v: 1,
      root: Number.isInteger(r.root) && r.root >= 0 && r.root < 12 ? r.root : DEFAULTS.root,
      acc: r.acc === "flat" ? "flat" : r.acc === "sharp" ? "sharp" : DEFAULTS.acc,
      type: typeof r.type === "string" && MAIN_TYPES.concat(MORE_TYPES).indexOf(r.type) >= 0 ? r.type : DEFAULTS.type,
      grip: typeof r.grip === "string" && GRIP_RE.test(r.grip) ? r.grip : "",
      barre: r.barre === true,
      reach: r.reach === "easy" ? "easy" : "all",
      labels: LABEL_MODES.indexOf(r.labels) >= 0 ? r.labels : DEFAULTS.labels,
      sound: r.sound !== false
    };
  }
  const defaults = () => cleanPrefs(null);

  // ---- share link -------------------------------------------------------------
  function encodeHash(st, tuningId) {
    const parts = [["i", tuningId], ["r", st.root], ["a", st.acc === "flat" ? "f" : "s"], ["t", st.type]];
    if (st.grip) parts.push(["g", st.grip]);
    return "#chords?" + parts.map(([k, v]) => k + "=" + encodeURIComponent(String(v))).join("&");
  }
  // Null unless the hash is a Chords link. Each field is checked on its own.
  function decodeHash(hash, tuningIds) {
    try {
      const m = /^#?chords(?:\?(.*))?$/.exec(String(hash == null ? "" : hash));
      if (!m) return null;
      const q = {};
      String(m[1] || "").slice(0, 300).split("&").forEach((pair) => {
        const i = pair.indexOf("=");
        if (i !== 1) return;
        let v;
        try { v = decodeURIComponent(pair.slice(i + 1)); } catch (error) { return; }
        if (v.length <= 60) q[pair.charAt(0)] = v;
      });
      const ids = Array.isArray(tuningIds) ? tuningIds : [];
      const patch = {};
      if (/^\d{1,2}$/.test(q.r || "") && Number(q.r) < 12) patch.root = Number(q.r);
      if (q.a === "s" || q.a === "f") patch.acc = q.a === "s" ? "sharp" : "flat";
      if (typeof q.t === "string" && MAIN_TYPES.concat(MORE_TYPES).indexOf(q.t) >= 0) patch.type = q.t;
      if (typeof q.g === "string" && GRIP_RE.test(q.g)) patch.grip = q.g;
      return { tuningId: ids.indexOf(q.i) >= 0 ? q.i : null, patch };
    } catch (error) {
      return null;
    }
  }
  // The chord a link describes over the player's own options.
  function applyShared(st, decoded) {
    if (!decoded) return st;
    const p = decoded.patch || {};
    return cleanPrefs(Object.assign({}, st, { root: DEFAULTS.root, acc: DEFAULTS.acc, type: DEFAULTS.type, grip: "" }, p));
  }

  // ---- the chord ----------------------------------------------------------------
  function chordInfo(st) {
    const t = CS().type(st.type);
    const rn = rootName(st.root, st.acc);
    return {
      rootName: rn,
      type: t,
      title: CS().nameOf(rn, st.type),
      symbol: CS().symbolOf(rn, st.type),
      notes: CS().spell(rn, st.type),
      formula: t ? t.formula : ""
    };
  }
  function gripsFor(tuning, st) {
    const opts = { barre: !!st.barre };
    if (st.reach === "easy") opts.maxMm = CS().REACH.easy;
    return CS().shapes(tuning, st.root, st.type, opts);
  }
  function printedSource(tuningId, rootPc, typeId, gripId) {
    const practice = CP();
    if (!practice || typeof practice.printed !== "function") return null;
    const id = practice.printed(tuningId, rootPc, typeId, gripId);
    return id && has(practice.SOURCES, id) ? id : null;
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
  // Every cell's grips in score order, a printed grip first.
  // isPrinted(grip) -> truthy when the grip is in a published chart.
  // `keepId` is a grip that must stay in its cell whatever its rank (the one a
  // shared link or a saved state points at).
  function matrix(list, typeId, isPrinted, keepId) {
    const printed = typeof isPrinted === "function" ? isPrinted : () => false;
    return rowsFor(typeId).map((row) => ({
      inversion: row.inversion, role: row.role, label: row.label,
      cells: ZONES.map((zone) => {
        const all = list.filter((g) => g.zone === zone.id && g.inversion === row.inversion)
          .sort((a, b) => (printed(b) ? 1 : 0) - (printed(a) ? 1 : 0) || a.score - b.score);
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

  // One plain sentence under the neck. opts.octaves adds the octave-pair line.
  function sentence(tuning, grip, info, opts) {
    if (!grip) return "";
    const o = opts || {};
    const u = unit(tuning);
    const parts = [];
    parts.push("Lowest note " + noteNameOf(info, grip.bass.role) + ", " + roleWords(grip.bass.role) + ", on the " + courseName(tuning, grip.bass.course) + " " + u + ".");
    const played = grip.notes.map((n) => n.course).sort((a, b) => a - b);
    const n = tuning.open.length;
    if (played.length === n) parts.push("Strum all " + NUMBER_WORD[n] + " " + u + "s.");
    else if (played.length <= 4) parts.push("Strum the " + listWords(played.map((c) => courseName(tuning, c))) + " " + u + "s.");
    else parts.push("Strum the " + NUMBER_WORD[played.length] + " " + u + "s from " + courseName(tuning, played[0]) + " to " + courseName(tuning, played[played.length - 1]) + ".");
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
        items.push({ s: cell.s, f: cell.f, role: CS().ROLE[role].group, label: "", kind: "dim" });
      });
    }
    // Faint dots first, so the grip draws on top.
    items.sort((a, b) => (a.kind === "dim" ? 0 : 1) - (b.kind === "dim" ? 0 : 1));
    return { items, mutes };
  }

  // ---- chord box -------------------------------------------------------------------
  const esc = (value) => String(value == null ? "" : value).replace(/[&<>'"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
  // A small SVG: courses left to right in physical order (mirrored when
  // left-handed), four or more frets tall, nut or starting fret, dots in role
  // colour with the finger inside, × and ○ above the nut, one bar for a barre.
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
    const x = (c) => g.padL + (o.lefty ? g.n - 1 - c : c) * g.gap;
    const y = (f) => g.top + (f - g.start + 0.5) * g.h;
    const r = g.n > 4 ? 8 : 9;
    const out = [];
    out.push(`<svg class="cx-box" viewBox="0 0 ${g.width} ${g.height}" width="${g.width}" height="${g.height}" aria-hidden="true" focusable="false">`);
    const x0 = g.padL, x1 = g.padL + (g.n - 1) * g.gap;
    for (let k = 0; k <= g.rows; k++) out.push(`<rect class="cx-box-fret" x="${x0}" y="${g.top + k * g.h - 0.5}" width="${x1 - x0}" height="1"/>`);
    if (g.nut) out.push(`<rect class="cx-box-nut" x="${x0}" y="${g.top - 3}" width="${x1 - x0}" height="4"/>`);
    else out.push(`<text class="cx-box-num" x="${g.padL - r - 5}" y="${y(g.start)}" text-anchor="end" dominant-baseline="central">${g.start}</text>`);
    for (let c = 0; c < g.n; c++) out.push(`<rect class="cx-box-string" x="${x(c) - 0.5}" y="${g.top}" width="1" height="${g.rows * g.h}"/>`);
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
  function teacherLines(scaleId, tonicPc, acc) {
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
    rootName, words, cleanPrefs, defaults, encodeHash, decodeHash, applyShared,
    typeForQuality, chordInfo, gripsFor, printedSource, rowLabel, rowsFor, matrix, findCell, defaultGrip,
    stepGrip, stepRow, unit, courseName, sentence, spelled, pattern, fretWindow, neckMarks, degreeName,
    boxGeometry, boxSvg, scaleChips, teacherLines, strumNotes, arpNotes, play
  };

  // =========================== page controller ===============================
  let host = null;
  let panel = null;
  let st = null;
  let mounted = false;
  let visible = false;
  let owner = null;
  let applying = false;
  let saveTimer = 0;
  let frame = 0;
  let geom = null;
  let geomKey = "";
  const ui = { sevenths: false, octaveSaid: false, octaveGrip: "", octaveTuning: "", shown: {}, status: "" };
  let cache = null;   // { key, list, rows, grip, info }

  const $ = (id) => document.getElementById(id);
  const tuning = () => host.tuning();
  const coarse = () => typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  const lefty = () => !!(host && host.lefty && host.lefty());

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

  // The grips, the matrix and the selected grip for the current state.
  function data() {
    const t = tuning();
    const key = [t.id, st.root, st.acc, st.type, st.barre, st.reach].join("|");
    if (!cache || cache.key !== key) {
      const list = gripsFor(t, st);
      const isPrinted = (g) => !!printedSource(t.id, st.root, st.type, g.id);
      const info = Object.assign(chordInfo(st), { rootPc: st.root });
      cache = { key, list, rows: null, shown: null, info, isPrinted };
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
      grip = defaultGrip(cache.rows, cache.isPrinted);
      st.grip = grip ? grip.id : "";
    }
    return { list: cache.list, shown: cache.shown, rows: cache.rows, info: cache.info, grip };
  }

  // ---- static parts -------------------------------------------------------------
  function build() {
    $("chordsActions").innerHTML =
      '<button type="button" id="chordsStrum" class="cx-primary">Strum</button>' +
      '<button type="button" id="chordsArp" class="nx-btn">Arpeggiate</button>' +
      '<button type="button" id="chordsShare" class="nx-btn">Share</button>';
    $("chordsPickers").innerHTML =
      '<div class="cx-pickrow"><span id="chordsRootLabel" class="visually-hidden">Root</span><div class="nx-keyrow">' +
        '<div id="chordsRoots" class="nx-keys nx-seg" role="group" aria-labelledby="chordsRootLabel">' +
          SHARP.map((n, pc) => `<button type="button" class="nx-key" data-cx-root="${pc}" aria-pressed="false"></button>`).join("") +
        '</div>' +
        '<div class="nx-seg nx-acc" role="group" aria-label="Spell black keys as">' +
          '<button type="button" data-cx-acc="sharp" aria-pressed="false" aria-label="Sharp names">♯</button>' +
          '<button type="button" data-cx-acc="flat" aria-pressed="false" aria-label="Flat names">♭</button>' +
        '</div></div></div>' +
      '<div class="cx-pickrow cx-typerow" role="group" aria-label="Chord type">' +
        MAIN_TYPES.map((id) => `<button type="button" class="cx-pill" data-cx-type="${id}" aria-pressed="false"${TYPE_TITLE[id] ? ` title="${esc(TYPE_TITLE[id])}"` : ""}>${esc(TYPE_LABEL[id])}</button>`).join("") +
        '<label class="visually-hidden" for="chordsMore">More chord types</label>' +
        '<select id="chordsMore" class="cx-more"><option value="">More</option>' +
          MORE_TYPES.map((id) => `<option value="${id}">${esc(TYPE_LABEL[id])}</option>`).join("") +
        '</select>' +
        '<button type="button" id="chordsOptionsBtn" class="nx-btn cx-options-btn" aria-expanded="false" aria-controls="chordsOptions">Options</button>' +
      '</div>' +
      '<div id="chordsOptions" class="cx-options" hidden>' +
        '<div class="nx-field"><span id="chordsFingersLabel">Fingers</span><div class="nx-seg" role="group" aria-labelledby="chordsFingersLabel">' +
          '<button type="button" data-cx-barre="0" aria-pressed="false"></button><button type="button" data-cx-barre="1" aria-pressed="false"></button></div></div>' +
        '<div class="nx-field"><span id="chordsReachLabel">Reach</span><div class="nx-seg" role="group" aria-labelledby="chordsReachLabel">' +
          '<button type="button" data-cx-reach="easy" aria-pressed="false">Comfortable only</button><button type="button" data-cx-reach="all" aria-pressed="false">Include stretches</button></div></div>' +
        '<div class="nx-field"><span id="chordsLabelsLabel">Labels on the neck</span><div class="nx-seg" role="group" aria-labelledby="chordsLabelsLabel">' +
          '<button type="button" data-cx-labels="tones" aria-pressed="false">Tones</button><button type="button" data-cx-labels="notes" aria-pressed="false">Notes</button><button type="button" data-cx-labels="fingers" aria-pressed="false">Fingers</button></div></div>' +
        '<div class="nx-more-body cx-checks">' +
          '<label><input type="checkbox" id="chordsSound" /> Sound on select</label>' +
          '<label><input type="checkbox" id="chordsLefty" /> Left-handed</label>' +
        '</div>' +
      '</div>';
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
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => {
        if (!visible) return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => { if (visible && st) renderNeck(false); });
      }).observe($("chordsNeckWrap"));
    }
  }

  // ---- input -------------------------------------------------------------------
  function onClick(event) {
    const t = event.target;
    const root = t.closest("[data-cx-root]");
    if (root) { setChord({ root: +root.getAttribute("data-cx-root") }); return; }
    const acc = t.closest("[data-cx-acc]");
    if (acc) { st.acc = acc.getAttribute("data-cx-acc") === "flat" ? "flat" : "sharp"; cache = null; persist(); render(false); return; }
    const type = t.closest("[data-cx-type]");
    if (type) { setChord({ type: type.getAttribute("data-cx-type") }); return; }
    const box = t.closest("[data-cx-grip]");
    if (box) { select(box.getAttribute("data-cx-grip"), { sound: true, focus: true }); return; }
    const stepper = t.closest("[data-cx-step]");
    if (stepper) { stepCell(stepper.getAttribute("data-cx-step")); return; }
    const chip = t.closest("[data-cx-chord]");
    if (chip) {
      const [pc, a, ty] = chip.getAttribute("data-cx-chord").split(":");
      setChord({ root: +pc, acc: a === "flat" ? "flat" : "sharp", type: ty }, chip.getAttribute("data-cx-chord"));
      return;
    }
    const set = t.closest("[data-cx-set]");
    if (set) { ui.sevenths = set.getAttribute("data-cx-set") === "7"; renderScale(); return; }
    const barre = t.closest("[data-cx-barre]");
    if (barre) { st.barre = barre.getAttribute("data-cx-barre") === "1"; cache = null; keepGripShape(); return; }
    const reach = t.closest("[data-cx-reach]");
    if (reach) { st.reach = reach.getAttribute("data-cx-reach") === "easy" ? "easy" : "all"; cache = null; keepGripShape(); return; }
    const labels = t.closest("[data-cx-labels]");
    if (labels) { st.labels = labels.getAttribute("data-cx-labels"); persist(); renderOptions(); renderNeck(false); return; }
    const id = t.closest("button") && t.closest("button").id;
    if (id === "chordsStrum") { sound("strum"); return; }
    if (id === "chordsArp") { sound("arp"); return; }
    if (id === "chordsShare") { share(); return; }
    if (id === "chordsOptionsBtn") {
      const box2 = $("chordsOptions");
      box2.hidden = !box2.hidden;
      $("chordsOptionsBtn").setAttribute("aria-expanded", String(!box2.hidden));
      return;
    }
    if (id === "chordsChangeScale") { if (host.openFretboard) host.openFretboard(); return; }
  }

  // A fingering or reach change keeps the selected grip when it still exists.
  function keepGripShape() { persist(); render(false); }

  function onKey(event) {
    const tag = event.target && event.target.tagName;
    if (tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA" || tag === "SUMMARY") return;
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
      const box = event.target.closest && event.target.closest("[data-cx-grip]");
      if (box) { event.preventDefault(); select(box.getAttribute("data-cx-grip"), { sound: false, focus: true }); sound("strum"); return; }
      if (button) return;   // every other button keeps its own Enter and Space
      event.preventDefault();
      sound("strum");
    }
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
    status(d.grip ? "" : "No grip of this chord fits the hand. Try Include stretches.");
    if (focusChip) {
      const again = panel.querySelector(`[data-cx-chord="${focusChip}"]`);
      if (again) again.focus();
    }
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
    renderSelection();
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
    const hash = encodeHash(st, tuning().id);
    const url = location.origin + location.pathname + location.search + hash;
    if (history.replaceState) history.replaceState(null, "", hash);
    const done = () => status("Link copied. It opens this chord and grip.");
    const fallback = () => status("Copy the link from the address bar.");
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback);
    else fallback();
  }

  // ---- rendering ---------------------------------------------------------------
  function render(forceNeck) {
    if (!visible || !st) return;
    renderPickers();
    renderOptions();
    renderSelection(forceNeck);
    renderScale();
    renderTeachers();
  }

  // Everything that follows the selected grip.
  function renderSelection(forceNeck) {
    const d = data();
    renderHead(d);
    renderNeck(!!forceNeck);
    renderSentence(d);
    renderMatrix(d);
    renderSpelled(d);
    renderSources(d);
  }

  function renderHead(d) {
    $("chordsTitle").textContent = d.info.title;
    $("chordsNotes").textContent = d.info.notes.join(" ");
    $("chordsFormula").textContent = d.info.formula;
    $("chordsStrum").disabled = !d.grip;
    $("chordsArp").disabled = !d.grip;
  }

  function renderPickers() {
    panel.querySelectorAll("[data-cx-root]").forEach((button) => {
      const pc = +button.getAttribute("data-cx-root");
      const name = rootName(pc, st.acc);
      button.textContent = name;
      button.setAttribute("aria-label", words(name));
      button.setAttribute("aria-pressed", String(pc === st.root));
    });
    panel.querySelectorAll("[data-cx-acc]").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.getAttribute("data-cx-acc") === st.acc)));
    panel.querySelectorAll("[data-cx-type]").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.getAttribute("data-cx-type") === st.type)));
    const more = $("chordsMore");
    more.value = MORE_TYPES.indexOf(st.type) >= 0 ? st.type : "";
    more.classList.toggle("cx-more-on", MORE_TYPES.indexOf(st.type) >= 0);
  }

  function renderOptions() {
    const laouto = /^laouto/.test(tuning().id);
    const labels = laouto ? ["One finger per note (Zotos)", "Index barre (Mystakidis)"] : ["One finger per note", "Index barre"];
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

  function renderNeck(force) {
    const wrap = $("chordsNeckWrap");
    const svg = $("chordsNeck");
    const width = Math.floor(wrap.clientWidth);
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
    $("chordsSentence").textContent = d.grip ? sentence(t, d.grip, d.info, { octaves: withOctaves }) : "No grip of this chord fits in reach on this instrument.";
  }

  function shownIndex(d, r, c) {
    const cell = d.rows[r].cells[c];
    const k = cell.grips.findIndex((g) => g.id === st.grip);
    if (k >= 0) return k;
    const kept = ui.shown[r + ":" + c];
    return Number.isInteger(kept) && kept < cell.grips.length ? kept : 0;
  }

  function boxButton(t, grip, selected) {
    const printed = printedSource(t.id, st.root, st.type, grip.id);
    const practice = CP();
    const cite = printed ? practice.SOURCES[printed].cite : "";
    const label = "Grip " + pattern(grip).replace(/x/g, "not played") + ", " + rowLabel(grip.bass.role) + (grip.effort === "stretch" ? ", stretch" : "") + (printed ? ", in print" : "");
    return `<button type="button" class="cx-boxbtn" data-cx-grip="${esc(grip.id)}" tabindex="${selected ? 0 : -1}" aria-pressed="${selected}" aria-label="${esc(label)}">` +
      boxSvg(t, grip, { lefty: lefty() }) +
      `<span class="cx-pattern">${esc(pattern(grip))}</span>` +
      (grip.effort === "stretch" || printed ? `<span class="cx-tags">${grip.effort === "stretch" ? '<span class="nx-tag">Stretch</span>' : ""}${printed ? `<span class="nx-tag" title="${esc(cite)}">In print</span>` : ""}</span>` : "") +
      "</button>";
  }

  function renderMatrix(d) {
    const t = tuning();
    const head = '<div class="cx-mhead" aria-hidden="true"><span></span>' + ZONES.map((z) => `<span>${esc(z.label)}</span>`).join("") + "</div>";
    const rows = d.rows.map((row, r) => {
      const cells = row.cells.map((cell, c) => {
        if (!cell.grips.length) return `<div class="cx-cell cx-empty"><span class="cx-zone">${esc(cell.label)}</span><span class="cx-none">None in reach</span></div>`;
        const k = shownIndex(d, r, c);
        const grip = cell.grips[k];
        const selected = grip.id === st.grip;
        const stepper = cell.grips.length > 1
          ? `<div class="cx-stepper"><button type="button" class="cx-step" tabindex="-1" data-cx-step="${r}:${c}:-1" aria-label="Previous grip, ${esc(row.label)}, ${esc(cell.label)}">‹</button>` +
            `<span class="cx-count" aria-live="polite">${k + 1} of ${cell.grips.length}</span>` +
            `<button type="button" class="cx-step" tabindex="-1" data-cx-step="${r}:${c}:1" aria-label="Next grip, ${esc(row.label)}, ${esc(cell.label)}">›</button></div>`
          : "";
        return `<div class="cx-cell${selected ? " cx-cell-on" : ""}"><span class="cx-zone">${esc(cell.label)}</span>${boxButton(t, grip, selected)}${stepper}</div>`;
      }).join("");
      const none = row.cells.every((cell) => !cell.grips.length);
      return `<div class="cx-mrow${none ? " cx-mrow-empty" : ""}" role="group" aria-label="${esc(row.label)}"><p class="cx-rowlabel">${esc(row.label)}</p><div class="cx-cells">${cells}</div></div>`;
    }).join("");
    // Redrawing must not throw a sideways strip (phones) back to its start.
    const box = $("chordsMatrix");
    const was = Array.from(box.querySelectorAll(".cx-cells"), (strip) => strip.scrollLeft);
    box.innerHTML = d.list.length ? head + rows : '<p class="nx-quiet">No grip of this chord fits the hand on this instrument. Try Include stretches under Options.</p>';
    const strips = box.querySelectorAll(".cx-cells");
    strips.forEach((strip, k) => { if (was[k]) strip.scrollLeft = was[k]; });
    // One tab stop for the table; the arrow keys move inside it.
    if (!box.querySelector('.cx-boxbtn[tabindex="0"]')) { const first = box.querySelector(".cx-boxbtn"); if (first) first.tabIndex = 0; }
    // The selected grip is always in view inside its strip.
    const on = box.querySelector(".cx-cell-on");
    const strip = on && on.parentElement;
    if (strip && strip.scrollWidth > strip.clientWidth + 1) {
      const a = on.getBoundingClientRect();
      const b = strip.getBoundingClientRect();
      if (a.left < b.left) strip.scrollLeft -= b.left - a.left;
      else if (a.right > b.right) strip.scrollLeft += a.right - b.right;
    }
  }

  function renderSpelled(d) {
    const t = tuning();
    const rows = spelled(t, d.grip, d.info);
    $("chordsSpelled").innerHTML = rows.length
      ? `<h3 class="cx-h">Grip ${esc(pattern(d.grip))}</h3><p class="cx-inv">${esc(rowLabel(d.grip.bass.role))}</p><ol class="cx-spell">${rows.map((row) =>
          `<li data-role="${row.group}"><i aria-hidden="true"></i><b>${esc(row.courseName)}</b><span>${esc(row.text.slice(row.courseName.length + 3))}</span></li>`).join("")}</ol>`
      : "";
  }

  function scaleInfo() {
    return host.scale ? host.scale() : null;
  }

  function renderScale() {
    const box = $("chordsScale");
    const scale = scaleInfo();
    const chips = scaleChips(scale);
    const list = ui.sevenths ? chips.sevenths : chips.triads;
    if (!scale || (!chips.triads.length && !chips.sevenths.length)) { box.hidden = true; box.innerHTML = ""; return; }
    box.hidden = false;
    const name = rootName(scale.rootPc, scale.acc) + " " + scale.name;
    box.innerHTML =
      `<div class="cx-strip-head"><h3 class="cx-h">Chords in ${esc(name)}</h3>` +
      '<div class="nx-seg" role="group" aria-label="Chord size">' +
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
    const scale = scaleInfo();
    const lines = /^laouto/.test(t.id) && scale && scale.base ? teacherLines(scale.base, scale.rootPc, scale.acc) : [];
    if (!lines.length) { box.hidden = true; box.innerHTML = ""; return; }
    box.hidden = false;
    box.innerHTML = '<h3 class="cx-h">What laouto teachers play in this dromos</h3>' + lines.map((line) =>
      `<div class="cx-teacher"><b>${esc(line.teacher)}</b><div class="cx-chips">${line.chords.map((c) =>
        chipButton(c, c.label) + (c.alt ? '<span class="cx-or">or</span>' + chipButton(c.alt, c.alt.label) : "")).join("")}</div>` +
      (line.cadence ? `<span class="cx-cadence">${esc(line.cadence)}</span>` : "") +
      (line.note ? `<p class="nx-quiet">${esc(line.note)}</p>` : "") + "</div>").join("");
  }

  // Every source the page cites: the teachers' sets and the "In print" tags.
  function renderSources(d) {
    const box = $("chordsSources");
    const practice = CP();
    const t = tuning();
    const ids = [];
    const add = (id) => { if (id && practice && has(practice.SOURCES, id) && ids.indexOf(id) < 0) ids.push(id); };
    const scale = scaleInfo();
    if (/^laouto/.test(t.id) && scale && scale.base) teacherLines(scale.base, scale.rootPc, scale.acc).forEach((line) => add(line.source));
    d.list.forEach((g) => add(printedSource(t.id, st.root, st.type, g.id)));
    if (!ids.length) { box.hidden = true; box.innerHTML = ""; return; }
    box.hidden = false;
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
    mounted = true;
  }

  function show() {
    if (!mounted) return;
    visible = true;
    owner = host.profileId ? host.profileId() : null;
    st = cleanPrefs(host.load());
    cache = null; geomKey = ""; ui.shown = {}; ui.octaveSaid = false; ui.octaveGrip = "";
    $("chordsOptions").hidden = true;
    $("chordsOptionsBtn").setAttribute("aria-expanded", "false");
    const decoded = typeof location !== "undefined" ? decodeHash(location.hash, host.tunings().map((t) => t.id)) : null;
    if (decoded) {
      st = applyShared(st, decoded);
      applying = true;
      try { if (decoded.tuningId && decoded.tuningId !== tuning().id) host.setTuning(decoded.tuningId); } finally { applying = false; }
      if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
      cache = null;
      saveNow();
      status("Opened a shared chord.");
    } else {
      status("");
    }
    render(true);
  }

  // Open the page on one chord (from the Fretboard page's Shapes action).
  function open(spec) {
    const s = spec || {};
    const base = cleanPrefs(host ? host.load() : null);
    const patch = { grip: "" };
    if (Number.isInteger(s.rootPc)) patch.root = mod12(s.rootPc);
    if (s.acc === "sharp" || s.acc === "flat") patch.acc = s.acc;
    if (isType(s.type)) patch.type = s.type;
    const next = cleanPrefs(Object.assign(base, patch));
    if (host) host.save(next);
    if (visible) { st = next; cache = null; ui.shown = {}; render(false); }
    return next;
  }

  // The instrument or the handedness changed elsewhere in the app.
  function refresh() {
    if (!mounted || !visible) return;
    if (!st) { show(); return; }
    if (applying) return;
    cache = null;
    persist();
    render(true);
  }

  function hide() {
    visible = false;
    clearTimeout(saveTimer);
    saveNow();
    st = null;
    owner = null;
  }

  window.ChordsModel = Model;
  window.ChordsPage = { mount, show, hide, refresh, open, Model };
})();

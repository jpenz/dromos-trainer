/* explorer.js: the Fretboard page: pick an instrument, a key and a scale, or
 * tap notes to build one, see it on the whole neck, and read its chords.
 *
 * window.ExplorerModel is pure logic (no DOM): the root + pitch-class-set
 * model, roles and labels, saved scales, the share hash and the tap sound.
 * window.Explorer is the page controller. It talks to the rest of the app
 * only through the host object app.js passes to mount(), so it never reads
 * app.js state directly.
 *
 * The one model: a root pitch class and a set of offsets (0..11) above it.
 * Choosing a scale fills the set; tapping a note toggles its pitch class, so
 * it appears or disappears on every string at every fret at once.
 */
(function () {
  "use strict";

  const mod12 = (n) => ((n % 12) + 12) % 12;
  const SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
  const LABEL_MODES = ["notes", "degrees", "intervals", "none"];
  const MAX_SAVED = 50;
  const MAX_FRET = 24;
  const BOARD_DEFAULTS = Object.freeze({ root: 2, acc: "flat", base: "rast", offsets: Object.freeze([0, 2, 4, 5, 7, 9, 11]), labels: "degrees", from: 0, to: 12 });
  const lib = () => window.ScaleLibrary;

  // ---- names ----------------------------------------------------------------
  function rootName(pc, acc) { return (acc === "sharp" ? SHARP : FLAT)[mod12(pc)]; }
  // Spoken form for screen readers: "E♭" -> "E flat".
  function words(name) {
    return String(name == null ? "" : name)
      .replace(/♭♭/g, " double flat").replace(/♯♯/g, " double sharp")
      .replace(/♭/g, " flat").replace(/♯/g, " sharp");
  }

  // ---- cleaning (also used by js/profiles.js for the stored shape) ----------
  // Offsets: whole numbers 0..11, unique, rising, starting at 0, or empty.
  function cleanOffsets(value) {
    if (!Array.isArray(value) || value.length > 12) return null;
    const out = [];
    for (const v of value) {
      const n = Number(v);
      if (!Number.isInteger(n) || n < 0 || n > 11) return null;
      if (out.indexOf(n) < 0) out.push(n);
    }
    out.sort((a, b) => a - b);
    if (out.length && out[0] !== 0) return null;
    return out;
  }
  function sameSet(a, b) { return !!a && !!b && a.length === b.length && a.every((v, i) => v === b[i]); }
  function cleanName(value) {
    return String(value == null ? "" : value).replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
  }
  function cleanSaved(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    const ids = new Set();
    list.slice(0, MAX_SAVED).forEach((item) => {
      if (!item || typeof item !== "object") return;
      const id = typeof item.id === "string" && /^[\w-]{1,40}$/.test(item.id) ? item.id : null;
      const name = cleanName(item.name);
      const offsets = cleanOffsets(item.offsets);
      if (!id || ids.has(id) || !name || !offsets || offsets.length < 3) return;
      ids.add(id);
      out.push({ id, name, offsets });
    });
    return out;
  }
  // The explorer's stored state for one profile. Bad input falls back field by field.
  function cleanPrefs(raw) {
    const r = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    let offsets = cleanOffsets(r.offsets);
    let base = typeof r.base === "string" && (r.base === "" || /^(my:)?[\w-]{1,40}$/.test(r.base)) ? r.base : null;
    if (!offsets) {
      const entry = base && lib() && lib().get(base);
      const known = entry && cleanOffsets(entry.offsets);
      if (known) offsets = known;
      else { base = BOARD_DEFAULTS.base; offsets = BOARD_DEFAULTS.offsets.slice(); }
    }
    if (base == null) base = "";
    const from = Number.isInteger(r.from) && r.from >= 0 && r.from < MAX_FRET ? r.from : BOARD_DEFAULTS.from;
    let to = Number.isInteger(r.to) && r.to >= 1 && r.to <= MAX_FRET ? r.to : BOARD_DEFAULTS.to;
    if (to <= from) to = from + 1;
    return {
      v: 1,
      root: Number.isInteger(r.root) && r.root >= 0 && r.root < 12 ? r.root : BOARD_DEFAULTS.root,
      acc: r.acc === "sharp" ? "sharp" : "flat",
      base, offsets,
      labels: LABEL_MODES.indexOf(r.labels) >= 0 ? r.labels : BOARD_DEFAULTS.labels,
      from, to,
      lefty: r.lefty === true, ghosts: r.ghosts === true, sound: r.sound === true,
      // Extra notes on the neck: on unless the player turned them off.
      extras: r.extras !== false,
      saved: cleanSaved(r.saved),
      // The scale picker's chosen lens and recent scales (js/scale-picker.js).
      lens: picker(r).lens, recent: picker(r).recent,
      // The scale sheet open or closed, as the player left it; null: by the width (js/scale-sheet.js).
      sheet: r.sheet === true ? true : r.sheet === false ? false : null
    };
  }
  const defaults = () => cleanPrefs(null);
  function picker(r) {
    const SP = typeof window !== "undefined" ? window.ScalePicker : null;
    if (SP && typeof SP.cleanPrefs === "function") return SP.cleanPrefs({ lens: r.lens, recent: r.recent });
    const recent = Array.isArray(r.recent) ? r.recent.filter((id) => typeof id === "string" && /^(my:)?[\w-]{1,40}$/.test(id)).slice(0, 5) : [];
    return { lens: typeof r.lens === "string" && /^[a-z]{1,12}$/.test(r.lens) ? r.lens : "family", recent };
  }

  // ---- the pitch-class set ------------------------------------------------
  function pcsOf(st) { return st.offsets.map((o) => mod12(o + st.root)); }
  function has(st, pc) { return st.offsets.indexOf(mod12(pc - st.root)) >= 0; }

  // Toggle one pitch class. The root cannot go while other notes are on; the
  // first note added to an empty set becomes the root.
  function toggle(st, pc) {
    const p = mod12(pc);
    if (!st.offsets.length) return { state: Object.assign({}, st, { root: p, offsets: [0] }), change: "root" };
    const off = mod12(p - st.root);
    if (off === 0) {
      if (st.offsets.length > 1) return { state: st, change: "kept-root" };
      return { state: Object.assign({}, st, { offsets: [] }), change: "cleared" };
    }
    const on = st.offsets.indexOf(off) >= 0;
    const offsets = on ? st.offsets.filter((o) => o !== off) : st.offsets.concat(off).sort((a, b) => a - b);
    return { state: Object.assign({}, st, { offsets }), change: on ? "removed" : "added" };
  }

  // Make pc the root and keep every lit note where it is (adds pc if it was off).
  function setRoot(st, pc) {
    const p = mod12(pc);
    const abs = new Set(pcsOf(st));
    abs.add(p);
    const offsets = Array.from(abs, (q) => mod12(q - p)).sort((a, b) => a - b);
    return Object.assign({}, st, { root: p, offsets });
  }

  // A new key moves the whole set with it.
  function setKey(st, pc) { return Object.assign({}, st, { root: mod12(pc) }); }

  // Double accidentals in the board's spelling with a given switch setting.
  function doubles(st, acc) {
    if (st.offsets.length < 1) return 0;
    return lib().spell(rootName(st.root, acc), st.offsets, { prefer: acc }).filter((n) => /♭♭|♯♯/.test(n)).length;
  }
  // On a black-key root, take the spelling with fewer double accidentals
  // (A♭ Ousak reads as G♯ Ousak). The ♯/♭ switch still overrides it after.
  function autoSpell(st) {
    if (FLAT[st.root] === SHARP[st.root]) return st;
    const other = st.acc === "sharp" ? "flat" : "sharp";
    return doubles(st, other) < doubles(st, st.acc) ? Object.assign({}, st, { acc: other }) : st;
  }

  function entryFor(st, base) {
    if (!base) return null;
    if (base.indexOf("my:") === 0) {
      const mine = st.saved.find((item) => "my:" + item.id === base);
      return mine ? { id: base, name: mine.name, greek: "", family: "mine", offsets: mine.offsets, note: "", disputed: false, sources: [], mine: true } : null;
    }
    const entry = lib().get(base);
    return entry && Array.isArray(entry.offsets) ? Object.assign({ mine: false }, entry) : null;
  }

  function chooseScale(st, id) {
    const entry = entryFor(st, id);
    if (!entry) return st;
    return Object.assign({}, st, { base: id, offsets: entry.offsets.slice() });
  }

  // What the board is called. A set equal to its base scale keeps that name;
  // a set equal to a saved or library scale takes that name; anything else is
  // "Custom (from <base>)" and can be saved.
  function describe(st) {
    const base = entryFor(st, st.base);
    const empty = st.offsets.length === 0;
    const libMatches = empty ? [] : lib().match(pcsOf(st), st.root);
    const savedMatch = st.saved.find((item) => sameSet(item.offsets, st.offsets));
    let shown = null;
    if (base && sameSet(base.offsets, st.offsets)) shown = base;
    else if (savedMatch) shown = entryFor(st, "my:" + savedMatch.id);
    else if (libMatches.length) {
      const pick = (base && libMatches.find((m) => m.family === base.family)) || libMatches[0];
      shown = Object.assign({ mine: false }, pick);
    }
    const custom = !shown && !empty;
    const name = empty ? "No notes" : shown ? shown.name : base ? "Custom (from " + base.name + ")" : "Custom";
    return {
      name, greek: shown ? shown.greek || "" : "", entry: shown, base, custom, empty,
      matched: !!shown && shown !== base,
      same: libMatches.filter((m) => !shown || m.id !== shown.id).map((m) => m.name),
      canSave: custom && st.offsets.length >= 3
    };
  }

  // ---- degrees, roles and labels ---------------------------------------------
  function degreeInfo(label) {
    const m = /^([♭♯]*)(\d+)$/.exec(String(label));
    if (!m) return { num: 0, dev: 0 };
    let dev = 0;
    for (const ch of m[1]) dev += ch === "♭" ? -1 : 1;
    return { num: Number(m[2]), dev };
  }
  function intervalName(num, dev) {
    if (num === 1 && dev === 0) return "R";
    const perfect = [1, 4, 5].indexOf(num) >= 0;
    let q;
    if (perfect) q = dev === 0 ? "P" : dev > 0 ? "A".repeat(dev) : "d".repeat(-dev);
    else q = dev === 0 ? "M" : dev === -1 ? "m" : dev > 0 ? "A".repeat(dev) : "d".repeat(-dev - 1);
    return q + num;
  }

  // Role of each scale tone against the scale's own root: its 3rd, 5th and
  // 7th degree where the set has them (the natural one wins a tie).
  function scaleRoles(offsets) {
    const set = cleanOffsets(offsets) || [];
    const info = lib().degreeLabels(set).map(degreeInfo);
    const roles = set.map((o) => (o === 0 ? "root" : "other"));
    [[3, "third"], [5, "fifth"], [7, "seventh"]].forEach(([num, role]) => {
      const idx = set.map((o, i) => i).filter((i) => set[i] !== 0 && info[i].num === num);
      if (!idx.length) return;
      const natural = idx.find((i) => info[i].dev === 0);
      roles[natural != null ? natural : idx[0]] = role;
    });
    return roles;
  }

  function chordsFor(st) {
    if (st.offsets.length < 3) return null;
    return lib().chords(rootName(st.root, st.acc), st.offsets, { sevenths: true, prefer: st.acc });
  }

  // Per pitch class: the scale's spelled name, degree, interval and role.
  function toneTable(st) {
    const table = new Map();
    if (!st.offsets.length) return table;
    const names = lib().spell(rootName(st.root, st.acc), st.offsets, { prefer: st.acc });
    const degrees = lib().degreeLabels(st.offsets);
    const intervals = lib().intervalLabels(st.offsets);
    const roles = scaleRoles(st.offsets);
    st.offsets.forEach((off, i) => table.set(mod12(st.root + off), { off, name: names[i], degree: degrees[i], interval: intervals[i], role: roles[i] }));
    return table;
  }

  // The markers for the neck. With a chord selected, its tones take role
  // colours against the chord root and the other scale tones are dimmed.
  // extras: the extra notes to draw (extrasFor), only with no chord selected.
  function markers(st, tuning, chord, extras) {
    const NX = window.NeckExplorer;
    const tones = toneTable(st);
    const chordAt = new Map();
    if (chord) {
      const formula = chord.formula.split(" ");
      chord.pcs.forEach((pc, k) => {
        const d = degreeInfo(formula[k]);
        chordAt.set(pc, { role: chord.roles[k], name: chord.notes[k], degree: formula[k], interval: intervalName(d.num, d.dev) });
      });
    }
    const mode = st.labels;
    const pick = (info) => (mode === "notes" ? info.name : mode === "degrees" ? info.degree : mode === "intervals" ? info.interval : "");
    const out = [];
    const extra = new Map();
    if (!chord) (extras || []).forEach((x) => { if (!tones.has(x.pc)) extra.set(x.pc, x); });
    NX.cells(tuning.open, st.from, st.to).forEach((cell) => {
      const tone = tones.get(cell.pc);
      const x = extra.get(cell.pc);
      if (x) { out.push({ s: cell.s, f: cell.f, pc: cell.pc, role: null, label: pick(x), kind: "extra" }); return; }
      if (chord) {
        const hit = chordAt.get(cell.pc);
        if (hit) { out.push({ s: cell.s, f: cell.f, pc: cell.pc, role: hit.role, label: pick(hit), kind: "on" }); return; }
        if (tone) { out.push({ s: cell.s, f: cell.f, pc: cell.pc, role: "other", label: mode === "notes" ? tone.name : "", kind: "dim" }); return; }
      } else if (tone) {
        out.push({ s: cell.s, f: cell.f, pc: cell.pc, role: tone.role, label: pick(tone), kind: "on" });
        return;
      }
      if (st.ghosts) out.push({ s: cell.s, f: cell.f, pc: cell.pc, role: null, label: rootName(cell.pc, st.acc), kind: "ghost" });
    });
    return out;
  }

  // Target view: the current chord's notes (ScaleProgressions.targets) filled
  // in their role colours, roles counted from the chord, the lead note ringed;
  // a chord note outside the scale is still a target, drawn hollow ("open"). Every other scale note
  // stays, quiet, so the path between targets shows. Labels follow the page:
  // note names, the role in the chord, or none.
  // range = { from, to } when the neck shows other frets than the board's own.
  function targetMarkers(st, tuning, targets, range) {
    const NX = window.NeckExplorer;
    const tones = toneTable(st);
    const hits = new Map();
    (targets || []).forEach((t) => { if (!hits.has(mod12(t.pc))) hits.set(mod12(t.pc), t); });
    const from = range ? range.from : st.from;
    const to = range ? range.to : st.to;
    const mode = st.labels;
    const out = [];
    NX.cells(tuning.open, from, to).forEach((cell) => {
      const hit = hits.get(cell.pc);
      if (hit) {
        out.push({ s: cell.s, f: cell.f, pc: cell.pc, role: hit.group, label: mode === "notes" ? hit.name : mode === "none" ? "" : hit.role, kind: hit.inScale === false ? "open" : "on", ring: !!hit.lead });
        return;
      }
      const tone = tones.get(cell.pc);
      if (tone) { out.push({ s: cell.s, f: cell.f, pc: cell.pc, role: "other", label: mode === "notes" ? tone.name : "", kind: "dim" }); return; }
      if (st.ghosts) out.push({ s: cell.s, f: cell.f, pc: cell.pc, role: null, label: rootName(cell.pc, st.acc), kind: "ghost" });
    });
    return out;
  }
  // The frets the neck shows. On a phone the whole range stands upright;
  // in target view the neck lies down instead, seven frets from the board's
  // first, so it can stay in view above the chords and progressions.
  // fits(from, to) -> true when that range lies down with room for a finger.
  function shownRange(st, targetView, narrow, fits) {
    const all = { from: st.from, to: st.to, upright: false };
    if (!narrow) return all;
    if (fits(st.from, st.to)) return all;
    if (!targetView) return Object.assign(all, { upright: true });
    const to = Math.min(st.to, st.from + 6);
    return { from: st.from, to, upright: !fits(st.from, to) };
  }

  // ---- extra notes ---------------------------------------------------------------
  // The library scale the board shows, when its notes are that scale's own.
  function shownEntry(st) {
    const d = describe(st);
    return d.entry && !d.entry.mine && sameSet(d.entry.offsets, st.offsets) ? d.entry : null;
  }
  // An extra note's names: the degree is the library's own (x.degree); the
  // interval follows from it, and the note name is spelled on the letter that
  // degree counts to from the key ("♭5" of D is A♭, "♯4" is G♯).
  const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
  const NATURAL = [0, 2, 4, 5, 7, 9, 11];
  const ACCS = { 0: "", 1: "♯", 2: "𝄪", 11: "♭", 10: "𝄫" };
  function extraNames(x, rootPc, acc) {
    const degree = String(x.degree || "");
    const d = degreeInfo(degree);
    const pc = mod12(rootPc + x.semis);
    if (!d.num) return { degree, interval: "", name: rootName(pc, acc) };
    const li = (LETTERS.indexOf(rootName(rootPc, acc).charAt(0)) + d.num - 1) % 7;
    const shift = ACCS[mod12(pc - NATURAL[li])];
    return { degree, interval: intervalName(d.num, d.dev), name: shift == null ? rootName(pc, acc) : LETTERS[li] + shift };
  }
  // The board's extra notes: [{ semis, pc, role, roleLabel, degree, interval,
  // name, says, source, page }], lowest first; none for a custom or saved board.
  function extrasFor(st) {
    const entry = shownEntry(st);
    const L = lib();
    if (!entry || typeof L.extras !== "function") return [];
    const roles = {};
    Array.from(L.EXTRA_ROLES || []).forEach((r) => { roles[r.id] = r.label; });
    return Array.from(L.extras(entry.id), (x) => Object.assign({
      semis: x.semis, pc: mod12(st.root + x.semis), role: x.role, roleLabel: roles[x.role] || "",
      says: x.says, source: x.source ? { url: x.source.url, type: x.source.type } : null, page: x.page || ""
    }, extraNames(x, st.root, st.acc)));
  }
  // The formula line: "1 2 3 4 5 6 7 · also (♭7) coming down", the extra
  // notes grouped by role in the library's order of roles.
  function formulaLine(st) {
    if (!st.offsets.length) return { formula: "", groups: [] };
    const formula = lib().degreeLabels(st.offsets).join(" ");
    const list = extrasFor(st);
    const groups = Array.from(lib().EXTRA_ROLES || []).map((r) => ({
      role: r.id, label: r.label.charAt(0).toLowerCase() + r.label.slice(1), items: list.filter((x) => x.role === r.id)
    })).filter((g) => g.items.length);
    return { formula, groups };
  }
  function formulaText(st) {
    const f = formulaLine(st);
    return f.formula + (f.groups.length ? " · also " + f.groups.map((g) => g.items.map((x) => "(" + x.degree + ")").join(" ") + " " + g.label).join(", ") : "");
  }

  // The roles on the board in words, so colour is never the only signal.
  function legend(st, chord) {
    const order = ["root", "third", "fifth", "seventh"];
    if (chord) return order.map((role) => {
      const k = chord.roles.indexOf(role);
      return k >= 0 ? { role, name: chord.notes[k] } : null;
    }).filter(Boolean);
    const tones = Array.from(toneTable(st).values());
    return order.map((role) => {
      const tone = tones.find((t) => t.role === role);
      return tone ? { role, name: tone.name } : null;
    }).filter(Boolean);
  }

  // ---- saved scales ----------------------------------------------------------
  let idSeq = 0;
  function newId() { idSeq += 1; return "s" + Date.now().toString(36) + idSeq.toString(36); }
  function addSaved(list, name, offsets, makeId) {
    const nm = cleanName(name);
    const check = lib().validate({ name: nm, offsets });
    if (!check.ok) return { error: check.errors[0] };
    if (list.length >= MAX_SAVED) return { error: "You have " + MAX_SAVED + " saved scales. Delete one to save another." };
    if (list.some((item) => item.name.toLowerCase() === nm.toLowerCase())) return { error: "You already have a scale with that name." };
    const item = { id: (makeId || newId)(), name: nm, offsets: offsets.slice() };
    return { list: list.concat(item), item };
  }
  function renameSaved(list, id, name) {
    const nm = cleanName(name);
    if (!nm) return { error: "Give the scale a name." };
    if (!list.some((item) => item.id === id)) return { error: "That scale is no longer saved." };
    if (list.some((item) => item.id !== id && item.name.toLowerCase() === nm.toLowerCase())) return { error: "You already have a scale with that name." };
    return { list: list.map((item) => (item.id === id ? Object.assign({}, item, { name: nm }) : item)) };
  }
  function removeSaved(list, id) { return list.filter((item) => item.id !== id); }

  // ---- share link --------------------------------------------------------------
  function encodeHash(st, tuningId) {
    const parts = [["i", tuningId], ["r", st.root], ["a", st.acc === "sharp" ? "s" : "f"], ["n", st.offsets.join(".")],
      ["l", st.labels], ["f", st.from + "-" + st.to]];
    if (st.base && st.base.indexOf("my:") !== 0) parts.push(["b", st.base]);
    return "#fretboard?" + parts.map(([k, v]) => k + "=" + encodeURIComponent(String(v))).join("&");
  }

  // Null unless the hash is a Fretboard link. Every field is checked on its
  // own; a bad field is dropped, never thrown.
  function decodeHash(hash, tuningIds) {
    try {
      const m = /^#?fretboard(?:\?(.*))?$/.exec(String(hash == null ? "" : hash));
      if (!m) return null;
      const q = {};
      String(m[1] || "").slice(0, 400).split("&").forEach((pair) => {
        const i = pair.indexOf("=");
        if (i < 1 || i > 2) return;
        let v;
        try { v = decodeURIComponent(pair.slice(i + 1)); } catch (error) { return; }
        if (v.length <= 60) q[pair.slice(0, i)] = v;
      });
      const patch = {};
      const ids = Array.isArray(tuningIds) ? tuningIds : [];
      const tuningId = ids.indexOf(q.i) >= 0 ? q.i : null;
      if (/^\d{1,2}$/.test(q.r || "") && Number(q.r) < 12) patch.root = Number(q.r);
      if (q.a === "s" || q.a === "f") patch.acc = q.a === "s" ? "sharp" : "flat";
      if (typeof q.n === "string" && /^[\d.]{0,40}$/.test(q.n)) {
        const offsets = cleanOffsets(q.n === "" ? [] : q.n.split(".").map(Number));
        if (offsets) patch.offsets = offsets;
      }
      if (LABEL_MODES.indexOf(q.l) >= 0) patch.labels = q.l;
      const fr = /^(\d{1,2})-(\d{1,2})$/.exec(q.f || "");
      if (fr && Number(fr[1]) < Number(fr[2]) && Number(fr[2]) <= MAX_FRET) { patch.from = Number(fr[1]); patch.to = Number(fr[2]); }
      const named = /^[a-z0-9_]{1,40}$/.test(q.b || "") && lib() ? lib().get(q.b) : null;
      if (named && Array.isArray(named.offsets)) patch.base = q.b;
      return { tuningId, patch };
    } catch (error) {
      return null;
    }
  }

  // The board a link describes, over the player's own state. Personal
  // options (handedness, faint names, sound, saved scales) stay the player's.
  function applyShared(st, decoded) {
    if (!decoded) return st;
    const p = decoded.patch || {};
    const next = Object.assign({}, st, {
      root: BOARD_DEFAULTS.root, acc: BOARD_DEFAULTS.acc, base: BOARD_DEFAULTS.base,
      offsets: BOARD_DEFAULTS.offsets.slice(), labels: BOARD_DEFAULTS.labels, from: BOARD_DEFAULTS.from, to: BOARD_DEFAULTS.to
    }, p);
    if (p.offsets && !p.base) next.base = "";
    const named = p.base ? lib().get(p.base) : null;
    if (named && !p.offsets) next.offsets = named.offsets.slice();
    return cleanPrefs(next);
  }

  // ---- sound on tap ------------------------------------------------------------
  function tapNotes(tuning, s, f) {
    const midi = tuning.open[s] + f;
    return [{ freq: 440 * Math.pow(2, (midi - 69) / 12), midi, stringIndex: s, fret: f }];
  }
  // One note through the app's AudioEngine. stringIndex lets the engine sound
  // both strings of a laouto octave course.
  function playTap(audio, tuning, s, f) {
    if (!audio || typeof audio.playSequence !== "function") return null;
    const notes = tapNotes(tuning, s, f);
    audio.playSequence(notes, 0.3);
    return notes;
  }

  const Model = {
    SHARP, FLAT, LABEL_MODES, MAX_SAVED, BOARD_DEFAULTS,
    rootName, words, cleanOffsets, cleanSaved, cleanPrefs, defaults, sameSet,
    pcsOf, has, toggle, setRoot, setKey, autoSpell, chooseScale, entryFor, describe,
    degreeInfo, intervalName, scaleRoles, chordsFor, toneTable, markers, legend, targetMarkers, shownRange,
    extraNames, extrasFor, formulaLine, formulaText,
    addSaved, renameSaved, removeSaved, encodeHash, decodeHash, applyShared,
    tapNotes, playTap
  };

  // =========================== page controller ===============================
  const esc = (value) => String(value == null ? "" : value).replace(/[&<>'"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
  const LABEL_TEXT = { notes: "Notes", degrees: "Degrees", intervals: "Intervals", none: "None" };
  const ROLE_TEXT = { root: "Root", third: "3rd", fifth: "5th", seventh: "7th" };

  let host = null;
  let panel = null;
  let st = null;
  let mounted = false;
  let visible = false;
  // ui.tile: the chord tile chosen while no progression is open ({ key, chord }).
  const ui = { tile: null, arm: false, form: null };
  let geom = null;
  let geomKey = "";
  let saveTimer = 0;
  let frame = 0;
  let press = null;
  let prog = null;        // the Progressions block (js/progressions-view.js)
  let charts = [];        // the chord tiles with their first grips
  let chartsKey = "";
  let scaleKeyNow = "";
  let upright = false;    // the neck stands up (phones, plain scale)
  let owner = null;      // the profile id the board was loaded from
  let applying = false;  // a shared link is being applied
  let keysKey = "";
  let pairsKey = "";
  let pickerUi = null;   // the scale picker (js/scale-picker.js)
  let flowBox = null;    // the "Moves to" chips under the scale name
  let sheet = null;      // the scale sheet, the last block (js/scale-sheet.js)
  let formulaKey = "";

  const $ = (id) => document.getElementById(id);
  const tuning = () => host.tuning();
  const coarse = () => typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  const narrow = () => typeof window.matchMedia === "function" && window.matchMedia("(max-width: 600px)").matches;
  // On a phone the note toggles open Settings, after its Share row; wider, they sit over the neck.
  function placeNotes() {
    const row = $("exploreNoteRow"), controls = $("exploreControls");
    if (!row || !controls) return;
    const shareRow = controls.querySelector(".nx-sharerow");
    if (narrow()) { if (row.previousElementSibling !== shareRow || row.parentNode !== controls) controls.insertBefore(row, shareRow ? shareRow.nextSibling : controls.firstChild); }
    else if (row.previousElementSibling !== controls) controls.parentNode.insertBefore(row, controls.nextSibling);
  }

  function status(message) {
    const node = $("exploreStatus");
    if (!node) return;
    node.textContent = message || "";
    node.title = message || "";
  }

  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { saveNow(); }, 200);
    // A shared link stays in the address bar only until the board changes.
    if (typeof location !== "undefined" && /^#fretboard/.test(location.hash) && typeof history !== "undefined" && history.replaceState) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  // Writes only to the profile the board was loaded from, so a profile switch
  // can never hand one player's board or saved scales to another.
  function saveNow() {
    if (!host || !st) return;
    if (host.profileId && owner != null && host.profileId() !== owner) return;
    host.save(cleanPrefs(st));
  }

  function commit(next, opts) {
    const o = opts || {};
    const rootMoved = next.root !== st.root;
    st = next;
    if (rootMoved) host.setTonicPc(st.root);
    persist();
    render(!!o.neck);
  }


  // ---- under the scale board ---------------------------------------------------
  const laouto = () => /^laouto/.test(String(tuning().id));
  // The scale as the chord modules read it. The progressions and their
  // targets read the library id on every instrument; the tiles show the
  // teachers' chords only on the laouto (chartTiles is told so apart).
  function scaleForChords() {
    if (!st || st.offsets.length < 3) return null;
    const d = describe(st);
    const base = d.entry && !d.entry.mine ? d.entry.id : "";
    return { id: base, base, rootPc: st.root, acc: st.acc, offsets: st.offsets.slice() };
  }
  function chordPrefs() {
    const p = host && host.chordPrefs ? host.chordPrefs() : null;
    return { depth: p && p.depth ? p.depth : "chord", barre: !!(p && p.barre), reach: p && p.reach === "easy" ? "easy" : "all" };
  }
  // The chord on the neck: the open progression's step, else a chosen tile.
  function target() {
    const cur = prog ? prog.current() : null;
    if (cur) return { chord: cur.chord, prev: cur.prev, row: cur.row };
    return ui.tile ? { chord: ui.tile.chord, prev: null, row: null } : null;
  }
  function targetScale() { return prog && prog.scale() ? prog.scale() : scaleForChords(); }

  // ---- static parts, built once ---------------------------------------------
  // index.html holds the page's skeleton; the controls are drawn here once.
  function build() {
    $("exploreActions").innerHTML =
      '<button type="button" id="exploreSettings" class="nx-btn nx-settings-toggle" aria-expanded="false" aria-controls="exploreControls">Settings</button>' +
      '<button type="button" id="exploreRootPick" class="nx-btn nx-rootpick" aria-pressed="false">Set root</button>' +
      '<button type="button" id="exploreAbout" class="nx-btn" hidden>About</button>' +
      // Note: a new note on this scale, in the sheet's My notes. On a phone it takes Share's place.
      '<button type="button" id="exploreNote" class="nx-btn" hidden>Note</button>' +
      '<button type="button" id="exploreSave" class="nx-btn" hidden>Save</button>' +
      '<button type="button" id="exploreRename" class="nx-btn" hidden>Rename</button>' +
      '<button type="button" id="exploreDelete" class="nx-btn" hidden>Delete</button>' +
      '<button type="button" id="exploreShare" class="nx-btn nx-share">Share</button>';
    $("exploreSaveSlot").innerHTML =
      '<form id="exploreSaveForm" class="nx-save" hidden>' +
      '<label for="exploreSaveName" class="visually-hidden">Scale name</label>' +
      '<input id="exploreSaveName" maxlength="40" placeholder="Name this scale" autocomplete="off" />' +
      '<button type="submit" id="exploreSaveSubmit" class="nx-btn">Save</button>' +
      '<button type="button" id="exploreSaveCancel" class="nx-btn">Cancel</button></form>';
    $("exploreControls").innerHTML =
      // A phone: Share is the first row of the settings (the action row has Note in its place).
      '<div class="nx-row nx-sharerow"><button type="button" id="exploreShareAlt" class="nx-btn">Share</button></div>' +
      '<div class="nx-row">' +
        '<label class="nx-field nx-instrument" for="exploreInstrument"><span>Instrument</span><select id="exploreInstrument"></select></label>' +
        '<div class="nx-field nx-keyfield"><span id="exploreKeyLabel">Key</span><div class="nx-keyrow">' +
          '<div id="exploreKeys" class="nx-keys nx-seg" role="group" aria-labelledby="exploreKeyLabel">' +
            SHARP.map((n, pc) => `<button type="button" class="nx-key" data-nx-key="${pc}" aria-pressed="false"></button>`).join("") +
          '</div>' +
          '<div class="nx-seg nx-acc" role="group" aria-label="Spell black keys as">' +
            '<button type="button" data-nx-acc="sharp" aria-pressed="false" aria-label="Sharp names">♯</button>' +
            '<button type="button" data-nx-acc="flat" aria-pressed="false" aria-label="Flat names">♭</button>' +
          '</div></div></div>' +
        // The scale picker (js/scale-picker.js) puts its button and list here.
        '<div id="exploreScaleField" class="nx-field nx-scale"><span aria-hidden="true">Scale</span></div>' +
      '</div>' +
      '<div class="nx-row">' +
        '<div class="nx-field"><span id="exploreLabelsLabel">Labels</span><div class="nx-seg" role="group" aria-labelledby="exploreLabelsLabel">' +
          LABEL_MODES.map((mode) => `<button type="button" data-nx-labels="${mode}" aria-pressed="false">${LABEL_TEXT[mode]}</button>`).join("") +
        '</div></div>' +
        '<div class="nx-field nx-frets" role="group" aria-labelledby="exploreFretsLabel"><span id="exploreFretsLabel">Frets</span><div class="nx-range">' +
          '<button type="button" class="nx-step" data-nx-step="from:-1" aria-label="Start one fret lower">−</button>' +
          '<input type="number" id="exploreFrom" min="0" max="23" step="1" inputmode="numeric" aria-label="From fret" />' +
          '<button type="button" class="nx-step" data-nx-step="from:1" aria-label="Start one fret higher">+</button>' +
          '<span class="nx-to">to</span>' +
          '<button type="button" class="nx-step" data-nx-step="to:-1" aria-label="End one fret lower">−</button>' +
          '<input type="number" id="exploreTo" min="1" max="24" step="1" inputmode="numeric" aria-label="To fret" />' +
          '<button type="button" class="nx-step" data-nx-step="to:1" aria-label="End one fret higher">+</button>' +
        '</div></div>' +
        '<details id="exploreMore" class="nx-more"><summary>More</summary><div class="nx-more-body">' +
          '<label><input type="checkbox" id="exploreLefty" /> Left-handed</label>' +
          '<label><input type="checkbox" id="exploreGhosts" /> Show other note names faintly</label>' +
          '<label><input type="checkbox" id="exploreSound" /> Play the note when I tap the neck</label>' +
          '<label><input type="checkbox" id="exploreExtras" /> Extra notes</label>' +
        '</div></details>' +
      '</div>';
    // Under the neck, at the end of the legend: back to the plain scale.
    $("exploreLegendRow").insertAdjacentHTML("afterbegin", '<button type="button" id="exploreScaleOnly" class="nx-btn pg-scaleonly" hidden>Scale only</button>');
    $("exploreNoteRow").innerHTML =
      '<p id="exploreNotesLabel" class="nx-row-label nx-notes-label">Notes on the neck</p>' +
      '<div id="exploreNotes" class="nx-notes" role="group" aria-labelledby="exploreNotesLabel" aria-describedby="exploreNotesHelp">' +
        SHARP.map((n, pc) => `<button type="button" class="nx-chip" data-nx-chip="${pc}" aria-pressed="false"><b></b><small></small></button>`).join("") +
      '</div>' +
      '<span id="exploreNotesHelp" class="visually-hidden">Press a note to add or remove it on the whole neck.</span>';
  }

  function wire() {
    panel.addEventListener("click", onClick);
    $("exploreInstrument").addEventListener("change", (event) => { host.setTuning(event.target.value); });
    $("exploreFrom").addEventListener("change", (event) => setRange(Number(event.target.value), st.to));
    $("exploreTo").addEventListener("change", (event) => setRange(st.from, Number(event.target.value)));
    // Left-handed is the app-wide setting (Settings > Practice necks), shared with every neck.
    $("exploreLefty").addEventListener("change", (event) => {
      if (host.setLefty) host.setLefty(event.target.checked);
      commit(Object.assign({}, st, { lefty: event.target.checked }), { neck: true });
    });
    $("exploreGhosts").addEventListener("change", (event) => commit(Object.assign({}, st, { ghosts: event.target.checked })));
    $("exploreSound").addEventListener("change", (event) => {
      commit(Object.assign({}, st, { sound: event.target.checked }));
      if (event.target.checked && host.audio && host.audio.ensure) host.audio.ensure();
    });
    $("exploreExtras").addEventListener("change", (event) => commit(Object.assign({}, st, { extras: event.target.checked })));
    $("exploreSaveForm").addEventListener("submit", onSaveSubmit);
    panel.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (ui.arm) { event.stopPropagation(); ui.arm = false; status(""); renderChips(); return; }
      if (flowBox && flowBox.clearExtra()) event.stopPropagation();
    });
    const svg = $("exploreNeck");
    svg.addEventListener("pointerdown", onPointerDown);
    svg.addEventListener("pointermove", onPointerMove);
    svg.addEventListener("pointerup", onPointerUp);
    svg.addEventListener("pointercancel", cancelPress);
    svg.addEventListener("pointerleave", cancelPress);
    svg.addEventListener("contextmenu", (event) => {
      const hit = event.target.closest && event.target.closest(".nx-hit");
      if (!hit) return;
      event.preventDefault();
      cancelPress();
      rootAt(+hit.getAttribute("data-s"), +hit.getAttribute("data-f"));
    });
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => {
        if (!visible) return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => { if (visible) renderNeck(false); });
      }).observe($("exploreNeckWrap"));
    }
  }

  // ---- input -------------------------------------------------------------------
  function onClick(event) {
    const t = event.target;
    const key = t.closest("[data-nx-key]");
    if (key) { commit(autoSpell(setKey(st, +key.getAttribute("data-nx-key")))); status(""); return; }
    const acc = t.closest("[data-nx-acc]");
    if (acc) { commit(Object.assign({}, st, { acc: acc.getAttribute("data-nx-acc") === "sharp" ? "sharp" : "flat" })); return; }
    const labels = t.closest("[data-nx-labels]");
    if (labels) { commit(Object.assign({}, st, { labels: labels.getAttribute("data-nx-labels") })); return; }
    const step = t.closest("[data-nx-step]");
    if (step) {
      const [which, delta] = step.getAttribute("data-nx-step").split(":");
      if (which === "from") setRange(st.from + Number(delta), st.to);
      else setRange(st.from, st.to + Number(delta));
      return;
    }
    const chip = t.closest("[data-nx-chip]");
    if (chip) { notePressed(+chip.getAttribute("data-nx-chip")); return; }
    // "Grips and inversions": the Chords page on this scale, key and chord.
    const grips = t.closest("[data-pg-grips]");
    if (grips) {
      if (host.openChords) host.openChords({ mode: "scale", degree: grips.getAttribute("data-pg-grips") });
      return;
    }
    // "Open in Chords", at the right of the chords' heading: the Chords page on this scale and key.
    if (t.closest("[data-pg-tochords]")) {
      if (host.openChords) host.openChords({ mode: "scale" });
      return;
    }
    const tile = t.closest("[data-pg-tile]");
    if (tile) { chooseTile(tile.getAttribute("data-pg-tile"), tile); return; }
    const depth = t.closest("[data-pg-depth]");
    if (depth) { setDepth(depth.getAttribute("data-pg-depth")); return; }
    const extra = t.closest("[data-nx-extra]");
    if (extra) { const x = extrasNow().find((e) => String(e.semis) === extra.getAttribute("data-nx-extra")); if (x) showExtra(x); return; }
    const id = t.closest("button") && t.closest("button").id;
    if (id === "exploreSettings") {
      const open = !panel.classList.contains("nx-show-controls");
      panel.classList.toggle("nx-show-controls", open);
      $("exploreSettings").setAttribute("aria-expanded", String(open));
      return;
    }
    if (id === "exploreTitleBtn") { if (pickerUi) pickerUi.open(); return; }
    if (id === "exploreRootPick") {
      ui.arm = !ui.arm;
      status(ui.arm ? "Tap a note to make it the root." : "");
      renderChips();
      return;
    }
    // About: the scale sheet at the foot of the page opens and comes into view.
    if (id === "exploreAbout") { if (sheet) sheet.reveal(); return; }
    if (id === "exploreNote") { if (sheet) sheet.note(); return; }
    if (id === "exploreShareAlt") { share(); return; }
    if (id === "exploreSave") { openForm("save"); return; }
    if (id === "exploreRename") { openForm("rename"); return; }
    if (id === "exploreSaveCancel") { closeForm(); return; }
    if (id === "exploreDelete") { deleteCurrent(); return; }
    if (id === "exploreShare") { share(); return; }
    if (id === "exploreScaleOnly") { scaleOnly(); return; }
  }

  function setRange(from, to) {
    const r = window.NeckExplorer.clampRange(from, to, tuning().frets);
    commit(Object.assign({}, st, r));
  }

  function notePressed(pc) {
    if (ui.arm) { ui.arm = false; makeRoot(pc); return; }
    const result = toggle(st, pc);
    const name = (toneTable(st).get(pc) || {}).name || rootName(pc, st.acc);
    if (result.change === "kept-root") { status("The root stays on. Use Set root to move it."); return; }
    commit(result.state);
    const count = st.offsets.length;
    const message = {
      added: name + " added. " + count + " notes.",
      removed: name + " removed. " + count + (count === 1 ? " note." : " notes."),
      root: rootName(pc, st.acc) + " is the root.",
      cleared: "No notes on. Tap any note to start."
    }[result.change];
    status(message || "");
  }

  function makeRoot(pc) {
    commit(autoSpell(setRoot(st, pc)));
    status(rootName(pc, st.acc) + " is the root now.");
  }

  function hitAt(event) { return event.target && event.target.closest ? event.target.closest(".nx-hit") : null; }
  function onPointerDown(event) {
    const hit = hitAt(event);
    if (!hit || (event.button != null && event.button > 0)) return;
    const s = +hit.getAttribute("data-s");
    const f = +hit.getAttribute("data-f");
    press = { s, f, x: event.clientX, y: event.clientY, long: false, timer: 0 };
    if (event.pointerType !== "mouse") {
      press.timer = setTimeout(() => { if (press) { press.long = true; rootAt(s, f); } }, 520);
    }
  }
  function onPointerMove(event) {
    if (!press) return;
    if (Math.abs(event.clientX - press.x) > 10 || Math.abs(event.clientY - press.y) > 10) cancelPress();
  }
  function onPointerUp(event) {
    if (!press) return;
    const p = press;
    cancelPress();
    if (p.long) return;
    const hit = hitAt(event);
    if (!hit || +hit.getAttribute("data-s") !== p.s || +hit.getAttribute("data-f") !== p.f) return;
    tapCell(p.s, p.f);
  }
  function cancelPress() { if (press) clearTimeout(press.timer); press = null; }

  function tapCell(s, f) {
    const t = tuning();
    const pc = mod12(t.open[s] + f);
    if (st.sound) playTap(host.audio, t, s, f);
    // Set root takes the tap whatever is drawn there.
    if (ui.arm) { notePressed(pc); return; }
    // An extra note shows its line; the note row still adds it to the scale.
    const x = extraAt(s, f);
    if (x) { showExtra(x); return; }
    notePressed(pc);
  }
  function rootAt(s, f) {
    const t = tuning();
    makeRoot(mod12(t.open[s] + f));
  }

  // ---- extra notes on the neck --------------------------------------------------------
  // Drawn with the plain scale only: never in target view, never when switched off.
  function extrasNow() { return st && st.extras && !target() ? extrasFor(st) : []; }
  function extraAt(s, f) {
    const list = extrasNow();
    if (!list.length) return null;
    const pc = mod12(tuning().open[s] + f);
    if (toneTable(st).has(pc)) return null;
    return list.find((x) => x.pc === pc) || null;
  }
  // Its line goes in the explanation slot under the chips (js/scale-picker.js).
  function showExtra(x) { if (flowBox) flowBox.showExtra(x); }

  // ---- save, rename, delete, share ---------------------------------------------------
  function openForm(mode) {
    ui.form = mode;
    const d = describe(st);
    $("exploreSaveName").value = mode === "rename" && d.entry ? d.entry.name : "";
    $("exploreSaveSubmit").textContent = mode === "rename" ? "Rename" : "Save";
    $("exploreSaveForm").hidden = false;
    $("exploreSaveName").focus();
  }
  function closeForm() { ui.form = null; $("exploreSaveForm").hidden = true; }
  function onSaveSubmit(event) {
    event.preventDefault();
    const name = $("exploreSaveName").value;
    if (ui.form === "rename") {
      // The saved scale the board shows, which may differ from st.base when
      // the player toggled notes from a library scale into a saved one.
      const d = describe(st);
      const id = d.entry && d.entry.mine ? d.entry.id.replace(/^my:/, "") : String(st.base).replace(/^my:/, "");
      const result = renameSaved(st.saved, id, name);
      if (result.error) { status(result.error); return; }
      closeForm();
      commit(Object.assign({}, st, { saved: result.list }));
      status("Renamed.");
      $("exploreScaleBtn").focus();
      return;
    }
    const result = addSaved(st.saved, name, st.offsets);
    if (result.error) { status(result.error); return; }
    closeForm();
    commit(Object.assign({}, st, { saved: result.list, base: "my:" + result.item.id }));
    status("Saved under My scales on this device.");
    $("exploreScaleBtn").focus();
  }
  function deleteCurrent() {
    const d = describe(st);
    if (!d.entry || !d.entry.mine) return;
    const ask = typeof window.confirm === "function" ? window.confirm("Delete “" + d.entry.name + "” from My scales? This cannot be undone.") : true;
    if (!ask) return;
    const id = d.entry.id.replace(/^my:/, "");
    commit(Object.assign({}, st, { saved: removeSaved(st.saved, id), base: st.base === d.entry.id ? "" : st.base }));
    status("Deleted. The notes stay on the neck.");
    $("exploreScaleBtn").focus();
  }
  function share() {
    const hash = encodeHash(st, tuning().id);
    const url = location.origin + location.pathname + location.search + hash;
    if (history.replaceState) history.replaceState(null, "", hash);
    const done = () => status("Link copied. It opens this board.");
    const fallback = () => status("Copy the link from the address bar.");
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback);
    else fallback();
  }

  // ---- rendering ---------------------------------------------------------------
  function render(forceNeck) {
    if (!visible || !st) return;
    renderHead();
    renderControls();
    renderChips();
    renderBlocks();
    renderSheet();
    renderNeck(!!forceNeck);
    renderLegend();
  }

  // The scale sheet, the last block on the page; About shows when it has something to say.
  function renderSheet() {
    const m = sheet ? sheet.update() : null;
    $("exploreAbout").hidden = !(m && m.sections.length);
    $("exploreNote").hidden = !(sheet && sheet.hasNotes());
  }
  function sheetScale() {
    if (!st) return null;
    const d = describe(st);
    if (d.empty) return null;
    // noteScale: a saved board's own notes ("my:id"); a library scale's are its id.
    return { id: d.entry && !d.entry.mine ? d.entry.id : "", noteScale: d.entry && d.entry.mine ? d.entry.id : "", rootPc: st.root, acc: st.acc, name: d.name, offsets: st.offsets.slice() };
  }

  function renderHead() {
    const d = describe(st);
    const rn = rootName(st.root, st.acc);
    const title = d.empty ? "No notes on" : rn + " " + (window.ScalePicker ? window.ScalePicker.shortName(d.name) : d.name);
    // On a phone the title opens the scale picker (the Scale field sits in Settings).
    const titleNode = $("exploreTitle");
    if (narrow() && pickerUi) {
      const b = titleNode.querySelector("button");
      if (b) { if (b.textContent !== title) b.textContent = title; }
      else titleNode.innerHTML = `<button type="button" id="exploreTitleBtn" class="nx-title-btn" aria-haspopup="dialog">${esc(title)}</button>`;
      titleNode.querySelector("button").setAttribute("aria-label", words(title) + ". Choose a scale");
    } else if (titleNode.textContent !== title || titleNode.firstElementChild) titleNode.textContent = title;
    const greek = $("exploreTitleGreek");
    greek.textContent = d.greek;
    greek.hidden = !d.greek;
    const tags = [];
    if (d.entry && d.entry.disputed) tags.push("Sources differ");
    if (d.entry && d.entry.mine) tags.push("My scale");
    $("exploreTags").innerHTML = tags.map((tag) => `<span class="nx-tag">${esc(tag)}</span>`).join("");
    const t = tuning();
    $("exploreSummary").textContent = t.name + " · frets " + st.from + " to " + st.to;
    if (flowBox) flowBox.render();
    renderFormula();
    $("exploreSave").hidden = !d.canSave;
    $("exploreRename").hidden = !(d.entry && d.entry.mine);
    $("exploreDelete").hidden = !(d.entry && d.entry.mine);
    if (!d.canSave && ui.form === "save") closeForm();
    if (!(d.entry && d.entry.mine) && ui.form === "rename") closeForm();
    if (pickerUi) pickerUi.render();
  }

  // The formula under the scale name, with the extra notes as buttons that
  // say their line: "1 2 3 4 5 6 7 · also (♭7) coming down".
  function renderFormula() {
    const node = $("exploreFormula");
    const f = formulaLine(st);
    const key = f.formula + "|" + f.groups.map((g) => g.role + ":" + g.items.map((x) => x.semis + x.degree).join(",")).join(";");
    if (key !== formulaKey) {
      const had = document.activeElement && node.contains(document.activeElement) ? document.activeElement.getAttribute("data-nx-extra") : null;
      formulaKey = key;
      node.innerHTML = `<span class="nx-formula-degrees">${esc(f.formula)}</span>` + (f.groups.length ? '<span class="nx-formula-also"> · also ' +
        f.groups.map((g) => g.items.map((x) => `<button type="button" class="nx-extra" data-nx-extra="${x.semis}" aria-pressed="false" aria-label="${esc("Extra note " + words(x.degree) + ", " + g.label)}">(${esc(x.degree)})</button>`).join(" ") + " " + esc(g.label)).join(", ") + "</span>" : "");
      if (had != null) {
        const again = node.querySelector(`[data-nx-extra="${had}"]`);
        (again || $("exploreScaleBtn") || node).focus({ preventScroll: true });
      }
    }
    dimAlso();
    markExtras();
  }
  // In target view the extra notes are not drawn: the "also" part goes quiet.
  function dimAlso() {
    const also = document.querySelector("#exploreFormula .nx-formula-also");
    if (also) also.classList.toggle("nx-formula-off", !!target());
  }
  // The extra note whose line the slot shows is pressed.
  function markExtras() {
    const node = $("exploreFormula");
    if (!node) return;
    const k = flowBox ? flowBox.extraKey() : "";
    node.querySelectorAll("[data-nx-extra]").forEach((b) => {
      const on = String("extra:" + b.getAttribute("data-nx-extra") === k);
      if (b.getAttribute("aria-pressed") !== on) b.setAttribute("aria-pressed", on);
    });
  }

  function renderControls() {
    const t = tuning();
    const sel = $("exploreInstrument");
    if (sel.options.length !== host.tunings().length) {
      sel.innerHTML = host.tunings().map((item) => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join("");
    }
    sel.value = t.id;
    // The key row changes only with the key or the spelling.
    const kk = st.acc + "|" + st.root + "|" + (st.offsets.length > 0);
    if (kk !== keysKey) {
      keysKey = kk;
      $("exploreKeys").querySelectorAll("[data-nx-key]").forEach((button) => {
        const pc = +button.getAttribute("data-nx-key");
        const name = rootName(pc, st.acc);
        button.textContent = name;
        button.setAttribute("aria-label", words(name));
        button.setAttribute("aria-pressed", String(pc === st.root && st.offsets.length > 0));
      });
    }
    panel.querySelectorAll("[data-nx-acc]").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.getAttribute("data-nx-acc") === st.acc)));
    panel.querySelectorAll("[data-nx-labels]").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.getAttribute("data-nx-labels") === st.labels)));
    const from = $("exploreFrom"), to = $("exploreTo");
    from.max = String(t.frets - 1); to.max = String(t.frets);
    from.value = String(st.from); to.value = String(st.to);
    panel.querySelectorAll("[data-nx-step]").forEach((button) => {
      const [which, delta] = button.getAttribute("data-nx-step").split(":");
      const d = Number(delta);
      button.disabled = which === "from" ? (d < 0 ? st.from <= 0 : st.from >= t.frets - 1) : (d < 0 ? st.to <= st.from + 1 : st.to >= t.frets);
    });
    $("exploreLefty").checked = st.lefty;
    $("exploreGhosts").checked = st.ghosts;
    $("exploreSound").checked = st.sound;
    $("exploreExtras").checked = st.extras;
  }

  function renderChips() {
    const tones = toneTable(st);
    $("exploreNotes").querySelectorAll("[data-nx-chip]").forEach((button) => {
      const pc = +button.getAttribute("data-nx-chip");
      const tone = tones.get(pc);
      const name = tone ? tone.name : rootName(pc, st.acc);
      button.querySelector("b").textContent = name;
      button.querySelector("small").textContent = tone ? tone.degree : "";
      button.setAttribute("aria-pressed", String(!!tone));
      button.classList.toggle("nx-chip-root", !!tone && tone.off === 0);
      button.setAttribute("aria-label", words(name) + (tone && tone.off === 0 ? ", root" : ""));
    });
    const arm = $("exploreRootPick");
    arm.setAttribute("aria-pressed", String(ui.arm));
    panel.classList.toggle("nx-arming", ui.arm);
  }

  function renderNeck(force) {
    dimAlso();
    const wrap = $("exploreNeckWrap");
    const svg = $("exploreNeck");
    const width = Math.floor(wrap.clientWidth);
    if (!width) return;
    const t = tuning();
    const NX = window.NeckExplorer;
    const isCoarse = coarse();
    const on = target();
    const fits = (from, to) => NX.geometry({ strings: t.open.length, from, to, width, vertical: false, coarse: isCoarse }).along >= 44;
    const r = shownRange(st, !!on, window.innerWidth < 600, fits);
    const vertical = r.upright;
    upright = vertical;
    const key = [t.id, r.from, r.to, width, vertical, st.lefty, isCoarse].join("|");
    if (force || key !== geomKey || !geom) {
      geom = NX.geometry({ strings: t.open.length, from: r.from, to: r.to, width, vertical, lefty: st.lefty, coarse: isCoarse });
      NX.draw(svg, geom, t);
      geomKey = key;
      wrap.classList.toggle("nx-vertical", vertical);
    }
    const sc = on ? targetScale() : null;
    const targets = on && sc ? Array.from(window.ScaleProgressions.targets(sc, on.chord)) : null;
    NX.drawMarkers(svg, geom, targets ? targetMarkers(st, t, targets, r) : markers(st, t, null, extrasNow()));
    snapToPixels(svg);
    stick(!vertical);
    const d = describe(st);
    svg.setAttribute("aria-label", words(rootName(st.root, st.acc) + " " + d.name) + (on ? ", the notes of " + words(on.chord.symbol) + " marked" : "") +
      " on " + t.name + ", frets " + r.from + " to " + r.to + ".");
  }

  // The neck, its legend and the line stay under the top bar while the
  // blocks scroll, and the blocks keep clear of them when focus or a scroll
  // brings one into view. An upright neck (a phone) is too tall to stay.
  function stick(on) {
    const box = $("exploreStick");
    if (!box) return;
    if (box.classList.contains("pg-sticky") !== on) box.classList.toggle("pg-sticky", on);
    const v = (on ? Math.ceil(box.getBoundingClientRect().height) : 0) + "px";
    if (panel.style.getPropertyValue("--pg-stick-h") !== v) panel.style.setProperty("--pg-stick-h", v);
  }

  // The neck's lines are drawn on whole units; shift the SVG by the
  // fraction of a device pixel its page position leaves, so they stay crisp.
  function snapToPixels(svg) {
    svg.style.transform = "";
    const box = svg.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const dx = Math.round(box.left * dpr) / dpr - box.left;
    const dy = Math.round(box.top * dpr) / dpr - box.top;
    if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) svg.style.transform = "translate(" + dx.toFixed(3) + "px, " + dy.toFixed(3) + "px)";
  }

  // ---- block a: the chords by number, each with a small chord chart ---------
  function chartTile(tile, current, lefty) {
    const CMd = window.ChordsModel;
    const on = !!current && current.key === tile.key;
    const chart = tile.grip ? CMd.boxSvg(tuning(), tile.grip, { lefty }) : '<span class="pg-none">None in reach</span>';
    return `<div class="pg-cell" data-pg-cell="${tile.key}"><button type="button" class="cx-tile pg-tile${tile.extra ? " cx-tile-extra" : ""}${tile.fellBack ? " cx-tile-fell" : ""}" data-pg-tile="${tile.key}" aria-pressed="${on}" aria-label="${esc(CMd.tileSpoken(tile))}">` +
      `<span class="cx-tile-top"><span class="cx-tile-big">${esc(tile.roman)}</span>${tile.main ? '<span class="cx-main">Main</span>' : ""}</span>` +
      `<span class="cx-tile-sub">${esc(tile.symbol)}</span>${chart}` +
      (tile.line ? `<span class="cx-tile-line">${esc(tile.line)}</span>` : "") + "</button>" +
      gripsLink(tile, on) + "</div>";
  }
  // Every tile has the link; only the current tile's shows, so the row
  // keeps its height from chord to chord.
  function gripsLink(tile, on) {
    return `<button type="button" class="cx-link pg-grips${on ? "" : " pg-off"}" data-pg-grips="${tile.key}" aria-label="${esc("Grips and inversions, " + words(tile.name))}">Grips and inversions</button>`;
  }
  // The tile of the chord on the neck, if the number row has it.
  function currentTile() {
    const on = target();
    if (!on) return null;
    if (ui.tile && !on.row) return charts.find((x) => x.key === ui.tile.key) || null;
    return window.ProgressionsView.tileOf(charts, on.chord);
  }
  // The tiles' pressed state and the one "Grips and inversions" link, in place.
  function markTiles() {
    const box = $("exploreChords");
    const cur = currentTile();
    box.querySelectorAll("[data-pg-tile]").forEach((b) => b.setAttribute("aria-pressed", String(!!cur && b.getAttribute("data-pg-tile") === cur.key)));
    box.querySelectorAll("[data-pg-grips]").forEach((link) => {
      const on = !!cur && link.getAttribute("data-pg-grips") === cur.key;
      if (link.classList.contains("pg-off") !== on) return;
      // Focus on a link that goes away moves to its tile.
      if (!on && document.activeElement === link) {
        const b = box.querySelector(`[data-pg-tile="${link.getAttribute("data-pg-grips")}"]`);
        if (b) b.focus({ preventScroll: true });
      }
      link.classList.toggle("pg-off", !on);
    });
    tilesIntoView();
  }
  // A sideways row (phones): the current tile stays in view; the page does not move.
  function tilesIntoView() {
    const row = $("exploreChords").querySelector(".pg-tiles");
    const sel = row && row.querySelector('[aria-pressed="true"]');
    if (!sel || row.scrollWidth <= row.clientWidth + 1) return;
    const a = sel.getBoundingClientRect(), b = row.getBoundingClientRect();
    if (a.left < b.left) row.scrollLeft -= b.left - a.left + 8;
    else if (a.right > b.right) row.scrollLeft += a.right - b.right + 8;
  }

  // The two blocks under the neck. Drawn again only when what they show
  // changes (scale, key, instrument, depth, hand); a step or a tile tap
  // changes their state in place.
  function renderBlocks() {
    const box = $("exploreChords");
    const sc = scaleForChords();
    const sk = sc ? window.ProgressionsView.scaleKey(sc) + "|" + tuning().id : "";
    // A chosen tile goes with a new scale, key or instrument; a new
    // spelling of the same notes keeps it.
    const tileKey = sc ? window.ProgressionsView.scaleKey(Object.assign({}, sc, { acc: "flat" })) + "|" + tuning().id : "";
    if (tileKey !== scaleKeyNow) { scaleKeyNow = tileKey; ui.tile = null; }
    if (prog) prog.update(sc);
    const d = describe(st);
    const prefs = chordPrefs();
    const lefty = !!st.lefty;
    const key = [sk, prefs.depth, prefs.barre, prefs.reach, lefty, d.name].join("|");
    if (key === chartsKey) { markTiles(); return; }
    chartsKey = key;
    const had = focusIn(box);
    const title = `<h3 id="exploreChordsTitle" class="pg-h">Chords${d.empty ? "" : " in " + esc(rootName(st.root, st.acc) + " " + d.name)}</h3>`;
    if (!sc) {
      charts = [];
      box.innerHTML = title + '<p class="nx-quiet">Turn on at least three notes to see the chords they make.</p>';
      return;
    }
    charts = window.ProgressionsView.chartTiles(tuning(), sc, laouto(), prefs.depth, prefs);
    if (ui.tile) { const kept = charts.find((x) => x.key === ui.tile.key); ui.tile = kept ? { key: kept.key, chord: kept } : null; }
    const CMd = window.ChordsModel;
    const depthSeg = '<div class="nx-seg pg-depth" role="group" aria-label="How much of the chord">' +
      CMd.DEPTHS.map((v) => `<button type="button" data-pg-depth="${v}" aria-pressed="${v === prefs.depth}">${esc(CMd.DEPTH_LABEL[v])}</button>`).join("") + "</div>";
    const cur = currentTile();
    const toChords = host.openChords ? '<button type="button" class="cx-link pg-tochords" data-pg-tochords>Open in Chords</button>' : "";
    box.innerHTML = `<div class="pg-chartsbar">${title}<div class="pg-chartsend">${depthSeg}${toChords}</div></div>` +
      (charts.length ? `<div class="pg-tiles" role="group" aria-label="Chords of the scale, one per degree">${charts.map((tile) => chartTile(tile, cur, lefty)).join("")}</div>`
        : '<p class="nx-quiet">This scale has too few notes for chords.</p>');
    if (had) restoreFocus(box, had);
    tilesIntoView();
  }
  function focusIn(box) {
    const a = document.activeElement;
    if (!a || !box.contains(a)) return null;
    for (const attr of ["data-pg-tile", "data-pg-depth", "data-pg-grips", "data-pg-tochords"]) if (a.hasAttribute(attr)) return [attr, a.getAttribute(attr)];
    return ["data-pg-tile", ""];
  }
  function restoreFocus(box, k) {
    const next = box.querySelector(k[1] ? `[${k[0]}="${k[1]}"]` : `[${k[0]}]`) || box.querySelector('[data-pg-tile][aria-pressed="true"]') || box.querySelector("[data-pg-tile]");
    if (next) next.focus({ preventScroll: true });
  }

  // A tile: its chord on the neck. With a progression open, the row moves to
  // that chord when it plays it, else it closes.
  function chooseTile(key, el) {
    const tile = charts.find((x) => x.key === key);
    if (!tile) return;
    keepPlace(el, () => {
      const kept = prog ? prog.follow(tile) : false;
      ui.tile = kept ? null : { key: tile.key, chord: tile };
      targetChanged();
    });
  }
  function setDepth(depth) {
    if (window.ChordsModel.DEPTHS.indexOf(depth) < 0) return;
    if (host.setChordDepth) host.setChordDepth(depth);
    const keep = ui.tile ? ui.tile.key : "";
    render(false);
    // The same degree stays on the neck at its new depth.
    if (keep) {
      const tile = charts.find((x) => x.key === keep);
      ui.tile = tile ? { key: tile.key, chord: tile } : null;
      targetChanged();
    }
  }
  // Back to the plain scale. Focus goes to the tile row, never under the neck.
  function scaleOnly() {
    const box = $("exploreChords");
    const back = box.querySelector('[data-pg-tile][aria-pressed="true"]') || box.querySelector("[data-pg-tile]");
    keepPlace(back, () => {
      ui.tile = null;
      if (prog) prog.close({ silent: true });
      targetChanged();
    });
    if (back) back.focus({ preventScroll: true });
    status("Back to the scale.");
  }
  // The chord on the neck changed (a step, a tile, a row opened or closed):
  // the neck, its legend and line, and the tiles' state. Nothing else is drawn again.
  function targetChanged() {
    renderNeck(false);
    renderLegend();
    markTiles();
  }
  // Switching between the upright neck and the neck lying down (phones)
  // changes its height: the control the player touched stays where it was,
  // and clear of the neck.
  function keepPlace(el, fn) {
    const before = el && el.isConnected ? el.getBoundingClientRect().top : null;
    const tall = upright;
    fn();
    if (before == null || tall === upright || !el.isConnected) return;
    const after = el.getBoundingClientRect().top;
    const want = Math.max(before, 52 + stickHeight() + 8);
    if (Math.abs(after - want) > 1) window.scrollBy(0, after - want);
  }
  function stickHeight() {
    const box = $("exploreStick");
    return box && box.classList.contains("pg-sticky") ? box.getBoundingClientRect().height : 0;
  }
  // Opening a row: it comes into view under the neck when it is not.
  function keepInView(el) {
    const r = el.getBoundingClientRect();
    const top = 52 + stickHeight() + 8;
    const bottom = window.innerHeight - bottomBar() - 8;
    if (r.top < top) window.scrollBy(0, r.top - top);
    else if (r.bottom > bottom) window.scrollBy(0, Math.min(r.bottom - bottom, r.top - top));
  }
  // The phone and iPad tab bar at the foot of the screen, if any.
  function bottomBar() {
    const nav = document.querySelector(".app-nav");
    if (!nav) return 0;
    const r = nav.getBoundingClientRect();
    return r.top > window.innerHeight / 2 ? Math.max(0, window.innerHeight - r.top) : 0;
  }

  // ---- the legend and the line under the neck ---------------------------------------
  function renderLegend() {
    const on = target();
    const sc = on ? targetScale() : null;
    const targets = on && sc ? Array.from(window.ScaleProgressions.targets(sc, on.chord)) : null;
    const key = (item) => `<span class="nx-key-item" data-role="${item.role}"><i aria-hidden="true"></i>${ROLE_TEXT[item.role]} ${esc(item.name)}</span>`;
    let html = "";
    if (targets && targets.length) {
      // How the marks read: the ring, a hollow note (only when the chord has
      // one), the quiet rest of the scale (not on a phone, for room).
      html = `<b>${esc(on.chord.symbol)}</b>` + window.ProgressionsView.targetLegend(targets).map(key).join("") +
        '<span class="nx-key-item" data-role="lead"><i aria-hidden="true"></i>Ringed: aim here first</span>' +
        (targets.some((t) => t.inScale === false) ? '<span class="nx-key-item" data-role="hollow"><i aria-hidden="true"></i>Hollow: not in the scale</span>' : "") +
        '<span class="nx-key-item pg-key-quiet" data-role="dim"><i aria-hidden="true"></i>Other scale notes</span>';
    } else if (st.offsets.length) {
      const items = legend(st, null);
      const extras = extrasNow();
      html = items.map(key).join("") + (st.offsets.length > items.length ? '<span class="nx-key-item" data-role="other"><i aria-hidden="true"></i>Other scale notes</span>' : "") +
        (extras.length ? `<span class="nx-key-item" data-role="extra"><span class="nx-key-extra">${esc(extras.map((x) => "(" + x.degree + ")").join(" "))}</span> ${extras.length === 1 ? "extra note" : "extra notes"}</span>` : "");
    }
    $("exploreLegend").innerHTML = html;
    // The line of notes to aim for: a polite live region, said on every change.
    const line = targets && targets.length ? window.ProgressionsView.targetLine(sc, on.chord, on.prev) : null;
    const lineHtml = line ? esc(line.aim + (line.outside ? " " + line.outside : "")) + (line.from ? ` <span class="pg-from">${esc(line.from)}</span>` : "") : "";
    const node = $("exploreTargetLine");
    if (node.innerHTML !== lineHtml) node.innerHTML = lineHtml;
    $("exploreScaleOnly").hidden = !on;
    stick(!upright);
    const t = tuning();
    const pairs = $("explorePairs");
    if (pairsKey === t.id) return;
    pairsKey = t.id;
    const octaves = Array.isArray(t.octaves) ? t.octaves : [];
    const paired = t.names.filter((name, s) => octaves[s] != null);
    pairs.hidden = !paired.length;
    if (paired.length) {
      const order = t.open.map((m, s) => t.names[s]).join(" ");
      pairs.textContent = "Courses " + t.open.length + " to 1: " + order + ". " + paired.join(", ").replace(/, ([^,]*)$/, " and $1") +
        " are octave pairs, drawn as two strings; " + (paired.length === 1 ? "it sounds" : "each sounds") + " its note and the octave above.";
    }
  }

  // ---- lifecycle ---------------------------------------------------------------
  function mount(hostApi) {
    host = hostApi;
    panel = $("panelExplore");
    if (!panel || mounted) return;
    build();
    wire();
    if (window.ProgressionsView) {
      prog = window.ProgressionsView.create({
        root: $("exploreProg"), id: "explorePg",
        onChange: () => {
          const el = document.activeElement && panel.contains(document.activeElement) ? document.activeElement : null;
          keepPlace(el, () => { ui.tile = null; targetChanged(); });
        },
        keepInView: (el) => keepInView(el)
      });
    }
    if (window.ScalePicker) {
      pickerUi = window.ScalePicker.create({
        field: $("exploreScaleField"), id: "exploreScale", short: true,
        current: () => {
          if (!st) return null;
          const d = describe(st);
          if (d.empty) return null;
          return { id: d.entry ? d.entry.id : "", rootPc: st.root, acc: st.acc, name: d.name, offsets: st.offsets, greek: d.greek, custom: d.custom };
        },
        saved: () => (st ? st.saved : []),
        prefs: () => (st ? { lens: st.lens, recent: st.recent } : null),
        setPrefs: (p) => { if (!st) return; st = Object.assign({}, st, { lens: p.lens, recent: p.recent }); persist(); },
        choose: (id) => { commit(autoSpell(chooseScale(st, id))); status(""); }
      });
      flowBox = window.ScalePicker.flows({
        root: $("exploreFlows"), id: "exploreFlow", extras: true, onChange: markExtras,
        current: () => {
          if (!st) return null;
          const d = describe(st);
          return { id: d.entry && !d.entry.mine ? d.entry.id : "", rootPc: st.root, acc: st.acc, name: d.name };
        },
        // A move: the key and the scale together; Back also puts the spelling back.
        go: moveTo
      });
    }
    if (window.ScaleSheet && $("exploreSheet")) {
      sheet = window.ScaleSheet.create({
        root: $("exploreSheet"), id: "exploreSheet",
        current: sheetScale,
        stored: () => (st ? st.sheet : null),
        store: (open) => { if (!st) return; st = Object.assign({}, st, { sheet: !!open }); persist(); },
        go: moveTo,
        now: () => { const c = sheetScale(); return c ? { id: c.id, rootPc: c.rootPc } : null; },
        moved: () => { if (flowBox) flowBox.render(); }
      });
    }
    placeNotes();
    if (typeof window.matchMedia === "function") {
      const mq = window.matchMedia("(max-width: 600px)");
      const onMq = () => { placeNotes(); if (visible && st) renderHead(); };
      if (mq.addEventListener) mq.addEventListener("change", onMq); else if (mq.addListener) mq.addListener(onMq);
    }
    mounted = true;
  }

  function moveTo(to) {
    const next = chooseScale(setKey(st, to.rootPc), to.id);
    commit(to.acc ? Object.assign({}, next, { acc: to.acc }) : autoSpell(next));
    status("");
  }

  function syncRange() {
    const r = window.NeckExplorer.clampRange(st.from, st.to, tuning().frets);
    st.from = r.from; st.to = r.to;
  }

  function show() {
    if (!mounted) return;
    visible = true;
    owner = host.profileId ? host.profileId() : null;
    // The open progression belongs to the player: another profile starts closed.
    if (window.ProgressionsView) window.ProgressionsView.setProfile(owner);
    if (window.ScalePicker) window.ScalePicker.setProfile(owner);
    st = cleanPrefs(host.load());
    formulaKey = "";
    if (host.lefty) st.lefty = !!host.lefty();
    keysKey = ""; pairsKey = "";
    const tonic = host.tonicPc();
    if (Number.isInteger(tonic) && st.offsets.length) st.root = mod12(tonic);
    ui.tile = null; ui.arm = false;
    chartsKey = "";
    closeForm();
    const decoded = typeof location !== "undefined" ? decodeHash(location.hash, host.tunings().map((t) => t.id)) : null;
    if (decoded) {
      st = applyShared(st, decoded);
      // The link's key goes to the app first: changing the instrument
      // re-renders the app, and refresh() would otherwise re-key the board
      // to the old tonic.
      applying = true;
      try {
        host.setTonicPc(st.root);
        if (decoded.tuningId && decoded.tuningId !== tuning().id) host.setTuning(decoded.tuningId);
      } finally { applying = false; }
      if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
      syncRange();
      saveNow();
      status("Opened a shared board.");
    } else {
      syncRange();
      status("");
    }
    render(true);
  }

  // The instrument or the key changed elsewhere in the app.
  function refresh() {
    if (!mounted || !visible) return;
    if (!st) { show(); return; }
    if (applying) return;
    if (host.lefty) st.lefty = !!host.lefty();
    const tonic = host.tonicPc();
    if (Number.isInteger(tonic) && st.offsets.length && mod12(tonic) !== st.root) st = setKey(st, tonic);
    syncRange();
    persist();
    render(true);
  }

  function hide() {
    // An Undo in the sheet does not wait for the next visit.
    if (sheet && st) sheet.leave();
    visible = false;
    cancelPress();
    if (pickerUi) pickerUi.close(false);
    clearTimeout(saveTimer);
    saveNow();
    // The next show() reloads from whichever profile is active then.
    st = null;
    owner = null;
  }

  window.ExplorerModel = Model;
  window.Explorer = { mount, show, refresh, hide, Model };
})();

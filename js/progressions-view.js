/* progressions-view.js: under the scale board. The chords of the scale by
 * number with a small chord chart each, the progressions to practise, and on
 * each chord of a progression the notes to aim for.
 *
 * Pure parts (no DOM) build the rows, the boxes and the line under the neck
 * from js/scale-progressions.js; every sentence about music comes from that
 * module or from the chord data, never from here.
 *
 * create() is the Progressions block. The Fretboard page and the Chords page
 * each mount one; they share which progression is open and which chord is
 * current, so moving between the pages keeps the place.
 *
 * Needs ScaleProgressions (and through it ScaleChords, ChordShapes,
 * ChordPractice) and, for the chord charts, ChordsModel.
 */
(function (global) {
  "use strict";

  const mod12 = (n) => ((n % 12) + 12) % 12;
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const SP = () => global.ScaleProgressions;
  const CP = () => global.ChordPractice;
  const CM = () => global.ChordsModel;
  const VISIBLE_ROWS = 4;
  const UNIT_WORDS = Object.freeze({ bars: ["bar", "bars"], beats: ["beat", "beats"], eighths: ["eighth", "eighths"] });
  const ROLE_THE = Object.freeze({ root: "the root", third: "the 3rd", fifth: "the 5th", seventh: "the 7th" });
  const esc = (value) => String(value == null ? "" : value).replace(/[&<>'"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));

  // ---- pure ------------------------------------------------------------------
  function listWords(items) {
    const list = (items || []).filter(Boolean);
    if (list.length < 2) return list.join("");
    return list.slice(0, -1).join(", ") + " and " + list[list.length - 1];
  }
  // "2 bars", "1 beat", "5 eighths". Bars are counted only past one.
  function lengthLabel(len, unit) {
    const u = has(UNIT_WORDS, unit) ? unit : "bars";
    const n = Number.isInteger(Number(len)) && Number(len) > 0 ? Number(len) : 1;
    if (u === "bars" && n <= 1) return "";
    return n + " " + UNIT_WORDS[u][n === 1 ? 0 : 1];
  }
  function chordKey(c) { return c && Number.isInteger(c.rootPc) && c.type ? mod12(c.rootPc) + ":" + c.type : ""; }
  function sameChord(a, b) { return !!chordKey(a) && chordKey(a) === chordKey(b); }
  // What the list depends on: the scale's id (teachers' rows), key, spelling and notes.
  function scaleKey(scale) {
    if (!scale || !Array.isArray(scale.offsets)) return "";
    return [scale.id || "", mod12(Number(scale.rootPc) || 0), scale.acc === "sharp" ? "s" : "f", scale.offsets.join(".")].join("|");
  }
  function targetsOf(scale, chord) {
    const sp = SP();
    return sp && scale && chord ? Array.from(sp.targets(scale, chord)) : [];
  }

  // One box: numeral, chord name, the notes to aim for (lead first in weight),
  // and its length in the progression's unit.
  function boxModel(scale, step, unit) {
    return {
      roman: step.roman || "", symbol: step.symbol || "", name: step.name || step.symbol || "", rootPc: step.rootPc, type: step.type, len: step.len || 1,
      length: lengthLabel(step.len, unit),
      rootOnly: step.type === "root",
      notes: targetsOf(scale, step).map((n) => ({ name: n.name, lead: !!n.lead, inScale: n.inScale !== false, role: n.role, group: n.group }))
    };
  }
  // A note in a box: in parentheses when the scale does not have it, "(B)".
  function noteText(n) { return n.inScale ? n.name : "(" + n.name + ")"; }
  // The notes line of a box: "G (B) (D)", or "Root only" for a root-only chord.
  function notesText(box) { return box.rootOnly ? "Root only" : box.notes.map(noteText).join(" "); }
  // A box in words for a screen reader: "C minor, flat 7. Aim for E flat, then
  // C and G. 2 bars." with "not in the scale" after a note the scale lacks.
  function boxSpoken(box) {
    const cm = CM();
    const w = (x) => (cm && cm.words ? cm.words(x) : String(x)).replace(/\s+/g, " ").trim();
    // The degree only ("flat 7"): the chord's kind is in its name.
    const num = (cm && cm.numeralWords ? cm.numeralWords(box.roman, box.type) : w(box.roman)).split(",")[0];
    const say = (n) => w(n.name) + (n.inScale ? "" : ", not in the scale");
    const lead = box.notes.find((n) => n.lead) || box.notes[0];
    const rest = box.notes.filter((n) => n !== lead);
    const aim = box.rootOnly || !lead ? "" : " Aim for " + say(lead) + (rest.length ? ", then " + listWords(rest.map(say)) : "") + ".";
    return w(box.name) + ", " + num + "." + aim + (box.length ? " " + box.length + "." : "");
  }
  // "Sarakatsianos 2011, pages 135-136, 193", linked to the source.
  function sourceOf(p) {
    const practice = CP();
    if (!p || !p.src || !practice || !has(practice.SOURCES, p.src)) return null;
    const s = practice.SOURCES[p.src];
    const short = CM() && typeof CM().shortCite === "function" ? CM().shortCite(p.src) : s.cite;
    const page = String(p.page || "").trim();
    return { id: p.src, short, cite: s.cite, type: s.type, url: s.url || "", page, text: short + (page ? (/[,-]/.test(page) ? ", pages " : ", page ") + page : "") };
  }
  // One row of the list.
  function rowModel(scale, p) {
    const steps = Array.from((p && p.steps) || []);
    const unit = has(UNIT_WORDS, p.unit) ? p.unit : "bars";
    return {
      id: p.id, kind: p.kind, title: p.label || "", metre: p.metre || "", who: p.who || "",
      tag: p.ours ? "Practice order" : p.kind === "bank" && p.tier ? p.tier : "",
      ours: !!p.ours, says: p.ours ? p.says || "" : "", source: sourceOf(p), unit,
      steps, boxes: steps.map((s) => boxModel(scale, s, unit))
    };
  }
  function rowsFor(scale) {
    const sp = SP();
    if (!sp || !scale) return [];
    return Array.from(sp.forScale(scale)).map((p) => rowModel(scale, p));
  }
  // The row's head as one line: "Cadence · Christos Zotos",
  // "Mantili, bars 18 to 22 · 7/8, kalamatianos · Christos Zotos".
  function rowHead(row) { return [row.title, row.metre, row.who].filter(Boolean).join(" · "); }
  // "D, Cm, E♭°, D".
  function rowChords(row) { return row.boxes.map((b) => b.symbol).join(", "); }
  // A box as plain words: "Gm: G B♭ D", or "D: D F♯ A (2 bars)".
  function boxText(box) { return box.symbol + ": " + notesText(box) + (box.length ? ", " + box.length : ""); }

  // The line under the neck for a chord: what to aim for, any note the scale
  // does not have, and from the second chord on, what moves.
  // { aim, outside, from, text }.
  function targetLine(scale, chord, prev) {
    const t = targetsOf(scale, chord);
    if (!t.length) return { aim: "", outside: "", from: "", text: "" };
    const lead = t.find((n) => n.lead) || t[0];
    const others = t.filter((n) => n !== lead).map((n) => n.name);
    const aim = "On " + chord.symbol + " aim for " + lead.name + " (" + (ROLE_THE[lead.group] || "the " + String(lead.long || lead.role)) + ")" +
      (others.length ? ", then " + listWords(others) : "") + ".";
    const out = t.filter((n) => !n.inScale).map((n) => n.name);
    const outside = out.length ? listWords(out) + (out.length > 1 ? " are" : " is") + " not in the scale." : "";
    let from = "";
    const sp = SP();
    if (prev && sp) {
      const moves = String(sp.movesText(scale, prev, chord) || "");
      if (moves) from = "From " + prev.symbol + ": " + moves.replace(/^Hold /, "hold ");
    }
    return { aim, outside, from, text: [aim, outside, from].filter(Boolean).join(" ") };
  }
  // Roles of the chord for the neck legend, in role order: [{ role, name }].
  function targetLegend(targets) {
    const order = ["root", "third", "fifth", "seventh"];
    return order.map((role) => {
      const n = (targets || []).find((x) => x.group === role);
      return n ? { role, name: n.name } : null;
    }).filter(Boolean);
  }
  // After the list changed (a new key, scale or instrument): the open row
  // stays open when a row with its id is still there, else nothing is open.
  function keepOpen(rows, open) {
    if (!open || !Array.isArray(rows)) return null;
    const row = rows.find((r) => r.id === open.id);
    if (!row || !row.steps.length) return null;
    const step = Math.max(0, Math.min(row.steps.length - 1, Number.isInteger(open.step) ? open.step : 0));
    return { id: row.id, step };
  }
  // Previous and Next go round: past the last chord is the first.
  function wrapStep(count, at, dir) {
    if (!(count > 0)) return 0;
    return mod12Like(at + (dir < 0 ? -1 : 1), count);
  }
  function mod12Like(n, m) { return ((n % m) + m) % m; }
  // The step that plays a chord, searching on from `from` (the current step
  // counts first), or -1.
  function findStep(steps, chord, from) {
    const list = steps || [];
    const n = list.length;
    for (let k = 0; k < n; k++) {
      const i = mod12Like((from || 0) + k, n);
      if (sameChord(list[i], chord)) return i;
    }
    return -1;
  }
  // The chord at a step and the one before it ("From D") from the second on.
  function stepChords(row, step) {
    if (!row || !row.steps.length) return null;
    const i = Math.max(0, Math.min(row.steps.length - 1, step));
    return { chord: row.steps[i], prev: i > 0 ? row.steps[i - 1] : null, step: i };
  }

  // ---- chord charts (the Fretboard page's first block) ------------------------
  // The tiles of the Chords page's number row, each with the grip that page
  // would open on for this instrument. prefs = { barre, reach } from the Chords page.
  function chartTiles(tuning, scale, laouto, depth, prefs) {
    const cm = CM();
    if (!cm || !tuning || !scale) return [];
    const ladder = cm.ladderFor({ rootPc: scale.rootPc, acc: scale.acc, offsets: scale.offsets, base: scale.base || "" }, laouto);
    return cm.tiles(ladder, depth).map((tile) => Object.assign({}, tile, { grip: cm.firstGrip(tuning, tile.rootPc, tile.type, prefs), lead: ladder ? ladder.teacher : "" }));
  }
  // The tile that plays a chord: the same root and kind.
  function tileOf(tiles, chord) { return chord ? (tiles || []).find((t) => sameChord(t, chord)) || null : null; }

  // ---- shared place --------------------------------------------------------------
  // Which row is open and where, shared by every mounted block (one visible at a time).
  // Kept per player: another profile starts with nothing open.
  const memory = { profile: null, open: null, version: 0 };
  function remember(open) { memory.open = open ? { id: open.id, step: open.step } : null; memory.version += 1; }
  function setProfile(id) {
    const next = id == null ? null : String(id);
    if (next === memory.profile) return false;
    memory.profile = next;
    remember(null);
    return true;
  }

  // ---- the Progressions block ---------------------------------------------------------
  // opts = {
  //   root: the section element,
  //   id: a prefix for element ids,
  //   inlineLine: true to show the target line inside the open row (the Chords
  //     page; the Fretboard page shows it under its neck),
  //   onChange(current): the open row or its step changed by the player
  //     (current = { chord, prev, step, row } or null),
  //   keepInView(element): scroll the page so the element is in view (opening a row only),
  //   chart(chord): the small grip chart of a chord as HTML, shown beside
  //     Previous and Next ("" for none),
  // }
  function create(opts) {
    const o = opts || {};
    const root = o.root;
    const pre = o.id || "pg";
    let key = null;
    let seen = -1;
    let scale = null;
    let rows = [];
    let open = null;
    let more = false;

    function rowById(id) { return rows.find((r) => r.id === id) || null; }
    function current() {
      if (!open) return null;
      const row = rowById(open.id);
      const at = stepChords(row, open.step);
      return at ? Object.assign({ row }, at) : null;
    }
    function lineFor(cur) { return cur ? targetLine(scale, cur.chord, cur.prev) : { text: "" }; }

    // A new scale, key or instrument: a new list, the open row kept by id.
    // Returns true when the block was drawn again.
    function update(nextScale) {
      const k = scaleKey(nextScale);
      if (k === key && seen === memory.version) return false;
      if (k !== key) {
        key = k;
        scale = nextScale || null;
        rows = scale ? rowsFor(scale) : [];
        more = false;
      }
      open = keepOpen(rows, memory.open);
      if (!open && memory.open) remember(null);
      else if (open && (open.step !== memory.open.step)) remember(open);
      seen = memory.version;
      const at = open ? rows.findIndex((r) => r.id === open.id) : -1;
      if (at >= VISIBLE_ROWS) more = true;
      render();
      return true;
    }

    function boxHtml(row, box, i, isOpen) {
      const on = isOpen && open.step === i;
      const notes = box.rootOnly ? '<span class="pg-rootonly">Root only</span>'
        : box.notes.map((n) => (n.lead ? `<b>${esc(noteText(n))}</b>` : esc(noteText(n)))).join(" ");
      // The length line is kept in every box, so the boxes of a row match.
      const inner = `<span class="pg-num">${esc(box.roman)}</span><span class="pg-name">${esc(box.symbol)}</span>` +
        `<span class="pg-notes">${notes}</span><span class="pg-len">${box.length ? esc(box.length) : "\u00a0"}</span>`;
      if (!isOpen) return `<li><span class="pg-box">${inner}</span></li>`;
      return `<li><button type="button" class="pg-box" data-pg-step="${i}" tabindex="${on ? 0 : -1}"${on ? ' aria-current="step"' : ""} aria-label="${esc(boxSpoken(box))}">${inner}</button></li>`;
    }
    function chartHtml() {
      if (!o.chart) return "";
      const cur = current();
      return `<span class="pg-chart" aria-hidden="true">${cur ? o.chart(cur.chord) || "" : ""}</span>`;
    }
    function rowHtml(row, n) {
      const isOpen = !!open && open.id === row.id;
      const boxesId = pre + "Row" + n;
      const meta = [row.metre, row.who].filter(Boolean).join(" · ");
      const src = row.source;
      const saysId = pre + "Says" + n;
      return `<div class="pg-row${isOpen ? " pg-on" : ""}" data-pg-row="${esc(row.id)}">` +
        `<div class="pg-rowhead"><button type="button" class="pg-open" data-pg-open="${esc(row.id)}" aria-expanded="${isOpen}" aria-controls="${boxesId}"${row.says ? ` aria-describedby="${saysId}"` : ""}>` +
          `<span class="pg-title">${esc(row.title)}</span>${meta ? `<span class="pg-meta"> · ${esc(meta)}</span>` : ""}</button>` +
          (row.tag ? `<span class="pg-tag"${row.says ? ` title="${esc(row.says)}"` : ""}>${esc(row.tag)}</span>` : "") +
          (row.says ? `<span class="visually-hidden" id="${saysId}">${esc(row.tag ? row.tag + ". " : "")}${esc(row.says)}</span>` : "") +
          (src ? (src.url ? `<a class="pg-src" href="${esc(src.url)}" target="_blank" rel="noopener" title="${esc(src.cite)}">${esc(src.text)}</a>` : `<span class="pg-src" title="${esc(src.cite)}">${esc(src.text)}</span>`) : "") +
        `</div>` +
        `<ol class="pg-boxes" id="${boxesId}"${isOpen ? ` role="group" aria-label="${esc(row.title)}"` : ' aria-hidden="true"'}>${row.boxes.map((b, i) => boxHtml(row, b, i, isOpen)).join("")}</ol>` +
        (isOpen ? `<div class="pg-steps"><button type="button" class="nx-btn pg-move" data-pg-move="-1">Previous</button><button type="button" class="nx-btn pg-move" data-pg-move="1">Next</button>${chartHtml()}</div>` +
          (o.inlineLine ? `<p class="pg-line pg-inline" aria-live="polite">${esc(lineFor(current()).text)}</p>` : "") +
          (row.says ? `<p class="pg-says">${esc(row.says)}</p>` : "") : "") +
        `</div>`;
    }
    // The whole block: on a new list, or a row opened or closed.
    function render() {
      if (!root) return;
      const focusKey = focusedKey();
      if (!rows.length) {
        root.hidden = true;
        root.innerHTML = "";
        return;
      }
      root.hidden = false;
      const shown = more ? rows : rows.slice(0, VISIBLE_ROWS);
      root.innerHTML = `<h3 class="pg-h" id="${pre}Title">Progressions</h3>` +
        `<div class="pg-rows">${shown.map((r) => rowHtml(r, rows.indexOf(r))).join("")}</div>` +
        (rows.length > VISIBLE_ROWS ? `<button type="button" class="nx-btn pg-more" data-pg-more aria-expanded="${more}">${more ? "Show fewer" : "Show " + (rows.length - VISIBLE_ROWS) + " more"}</button>` : "");
      root.setAttribute("aria-labelledby", pre + "Title");
      restoreFocus(focusKey);
      boxIntoView();
      root.querySelectorAll(".pg-boxes").forEach(edges);
    }
    // A row wider than its box fades at the side that has more to scroll.
    function edges(strip) {
      const more = strip.scrollWidth > strip.clientWidth + 1;
      const left = more && strip.scrollLeft > 1;
      const right = more && strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1;
      if (strip.classList.contains("pg-fade-l") !== left) strip.classList.toggle("pg-fade-l", left);
      if (strip.classList.contains("pg-fade-r") !== right) strip.classList.toggle("pg-fade-r", right);
    }
    // Focus is never lost to a redraw: the same control takes it back.
    function focusedKey() {
      const a = typeof document !== "undefined" ? document.activeElement : null;
      if (!a || !root || !root.contains(a)) return null;
      for (const attr of ["data-pg-open", "data-pg-step", "data-pg-move", "data-pg-more"]) if (a.hasAttribute(attr)) return [attr, a.getAttribute(attr)];
      return null;
    }
    function restoreFocus(k) {
      if (!k) return;
      const sel = k[1] === "" ? `[${k[0]}]` : `[${k[0]}="${typeof CSS !== "undefined" && CSS.escape ? CSS.escape(k[1]) : k[1]}"]`;
      let next = root.querySelector(sel);
      if (!next && k[0] === "data-pg-step") next = root.querySelector('.pg-on [aria-current="step"]');
      if (!next && open) next = root.querySelector(`[data-pg-open="${open.id}"]`);
      if (!next) next = root.querySelector("[data-pg-open]");
      if (next) next.focus({ preventScroll: true });
    }
    // The current box stays in view inside its row; the page never moves.
    function boxIntoView() {
      const box = root ? root.querySelector('.pg-on [aria-current="step"]') : null;
      const strip = box && box.closest(".pg-boxes");
      if (!strip || strip.scrollWidth <= strip.clientWidth + 1) return;
      // Clear of the fade at either side.
      const pad = 24;
      const a = box.getBoundingClientRect(), b = strip.getBoundingClientRect();
      if (a.left < b.left + pad) strip.scrollLeft -= b.left + pad - a.left;
      else if (a.right > b.right - pad) strip.scrollLeft += a.right - (b.right - pad);
      edges(strip);
    }

    // A step: the boxes' state, the line, the page's neck. No redraw.
    function setStep(i, how) {
      if (!open) return;
      const row = rowById(open.id);
      if (!row) return;
      open = { id: open.id, step: Math.max(0, Math.min(row.steps.length - 1, i)) };
      remember(open);
      seen = memory.version;
      if (!root) { if (!(how && how.silent) && o.onChange) o.onChange(current()); return; }
      const boxes = root.querySelectorAll(".pg-on [data-pg-step]");
      boxes.forEach((b) => {
        const on = +b.getAttribute("data-pg-step") === open.step;
        b.tabIndex = on ? 0 : -1;
        if (on) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
      const line = root.querySelector(".pg-on .pg-inline");
      if (line) line.textContent = lineFor(current()).text;
      const chart = root.querySelector(".pg-on .pg-chart");
      if (chart) { const cur = current(); chart.innerHTML = cur && o.chart ? o.chart(cur.chord) || "" : ""; }
      if (how && how.focusBox) { const b = root.querySelector('.pg-on [aria-current="step"]'); if (b) b.focus({ preventScroll: true }); }
      boxIntoView();
      if (!(how && how.silent) && o.onChange) o.onChange(current());
    }
    function move(dir, how) {
      const row = open && rowById(open.id);
      if (!row) return;
      setStep(wrapStep(row.steps.length, open.step, dir), how);
    }
    function openRow(id, step, how) {
      const row = rowById(id);
      if (!row) return;
      open = { id, step: Math.max(0, Math.min(row.steps.length - 1, step || 0)) };
      remember(open);
      seen = memory.version;
      render();
      const el = root ? root.querySelector(".pg-on") : null;
      if (!(how && how.silent) && o.onChange) o.onChange(current());
      if (el && o.keepInView) o.keepInView(el);
    }
    function close(how) {
      if (!open) return;
      open = null;
      remember(null);
      seen = memory.version;
      render();
      if (!(how && how.silent) && o.onChange) o.onChange(null);
    }
    // A chord chosen elsewhere (a tile): the open row moves to it when it
    // plays it, else closes. Nothing is called back. True when the row kept it.
    function follow(chord) {
      const row = open && rowById(open.id);
      if (!row) return false;
      const i = findStep(row.steps, chord, open.step);
      if (i >= 0) { setStep(i, { silent: true }); return true; }
      close({ silent: true });
      return false;
    }

    function onClick(event) {
      const t = event.target;
      if (!t || !t.closest) return;
      const mv = t.closest("[data-pg-move]");
      if (mv) { move(+mv.getAttribute("data-pg-move")); return; }
      const box = t.closest("[data-pg-step]");
      if (box) { setStep(+box.getAttribute("data-pg-step")); return; }
      if (t.closest("[data-pg-more]")) { more = !more; render(); return; }
      if (t.closest("a")) return;
      const head = t.closest("[data-pg-open]");
      if (head) {
        const id = head.getAttribute("data-pg-open");
        if (open && open.id === id) close(); else openRow(id, 0);
        return;
      }
      // A tap anywhere on a closed row opens it, on the chord tapped.
      const row = t.closest("[data-pg-row]");
      if (row && !row.classList.contains("pg-on")) {
        const li = t.closest(".pg-box");
        const at = li ? Array.from(row.querySelectorAll(".pg-box")).indexOf(li) : 0;
        openRow(row.getAttribute("data-pg-row"), Math.max(0, at));
      }
    }
    function onKey(event) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const t = event.target;
      if (!t || !t.closest || !t.closest(".pg-on") || !t.closest("[data-pg-step], [data-pg-move]")) return;
      event.preventDefault();
      event.stopPropagation();
      move(event.key === "ArrowLeft" ? -1 : 1, { focusBox: !!t.closest("[data-pg-step]") });
    }
    if (root) {
      root.addEventListener("click", onClick);
      root.addEventListener("keydown", onKey);
      // scroll does not bubble: listen in the capture phase for the rows' strips.
      root.addEventListener("scroll", (event) => { const t = event.target; if (t && t.classList && t.classList.contains("pg-boxes")) edges(t); }, true);
    }
    return {
      update, current, close, follow, move, openRow,
      setStep: (i) => setStep(i),
      rows: () => rows.slice(),
      line: () => lineFor(current()),
      scale: () => scale,
      // The small chart beside Previous and Next, drawn again (new grip options).
      redrawChart: () => { const c = root ? root.querySelector(".pg-on .pg-chart") : null; const cur = current(); if (c) c.innerHTML = cur && o.chart ? o.chart(cur.chord) || "" : ""; }
    };
  }

  global.ProgressionsView = Object.freeze({
    VISIBLE_ROWS, listWords, lengthLabel, chordKey, sameChord, scaleKey, boxModel, sourceOf, rowModel, rowsFor,
    rowHead, rowChords, boxText, noteText, notesText, boxSpoken, targetLine, targetLegend, keepOpen, wrapStep, findStep, stepChords,
    chartTiles, tileOf, create, setProfile,
    _memory: memory
  });
})(typeof window !== "undefined" ? window : globalThis);

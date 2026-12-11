/* neck-explorer.js: the Fretboard page's own neck. Exposes window.NeckExplorer.
 *
 * Pure maths first (fret range clamping, the notes under every cell, the
 * geometry of a horizontal or vertical neck), then two DOM drawing calls:
 * draw() lays down the static neck, drawMarkers() redraws only the marker
 * layer, so toggling a note never rebuilds the strings and frets.
 *
 * No dependency on app.js state: callers pass the tuning in. Course order
 * follows js/fretboard.js: index 0 of `open` (the guitar's low E, the
 * laouto's 4th course C) is the bottom row of a horizontal neck and the
 * left column of a vertical one. `open` need not rise in pitch (the laouto
 * is re-entrant), so string gauge follows pitch, never the index.
 */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const INLAY = [3, 5, 7, 9, 15, 17, 19, 21];
  const DOUBLE_INLAY = [12, 24];
  const mod12 = (n) => ((n % 12) + 12) % 12;

  // ---- pure maths ---------------------------------------------------------

  // A fret range inside the instrument: whole numbers, 0 <= from < to <= max.
  function clampRange(from, to, maxFret) {
    const max = Math.max(1, Math.floor(Number(maxFret)) || 12);
    let a = Math.round(Number(from));
    let b = Math.round(Number(to));
    if (!Number.isFinite(a)) a = 0;
    if (!Number.isFinite(b)) b = Math.min(12, max);
    a = Math.max(0, Math.min(max - 1, a));
    b = Math.max(1, Math.min(max, b));
    if (b <= a) b = a + 1;
    return { from: a, to: b };
  }

  // Every cell of the neck in the range: string index, fret, MIDI and pitch class.
  function cells(open, from, to) {
    const out = [];
    (open || []).forEach((midi, s) => {
      for (let f = from; f <= to; f++) out.push({ s, f, midi: midi + f, pc: mod12(midi + f) });
    });
    return out;
  }

  // Cells whose pitch class is in `pcs` (any iterable of pitch classes).
  function positions(open, from, to, pcs) {
    const set = new Set(Array.from(pcs || [], mod12));
    return cells(open, from, to).filter((cell) => set.has(cell.pc));
  }

  // Rank of each course by sounding pitch, lowest 0 (the laouto's G course).
  function pitchRanks(open) {
    const ranks = [];
    open.map((midi, i) => i).sort((a, b) => open[a] - open[b] || a - b).forEach((s, rank) => { ranks[s] = rank; });
    return ranks;
  }

  // Layout of the neck in CSS pixels. o = { strings, from, to, width,
  // vertical, lefty, coarse }. Horizontal: the chosen range stretches to the
  // width, equal fret spacing, fret numbers under the neck, string names in a
  // gutter at the nut end. Vertical (phone portrait): nut at the top, courses
  // as columns, rows of fixed height so each tap cell stays tall enough.
  function geometry(o) {
    const n = Math.max(1, Math.floor(o.strings) || 1);
    const from = o.from;
    const to = o.to;
    const count = to - from + 1;
    const vertical = !!o.vertical;
    const lefty = !!o.lefty;
    const width = Math.max(160, Math.floor(o.width) || 0);
    const across = o.coarse ? 44 : 40;
    let along, gutter, lead, height, endPad;
    if (!vertical) {
      gutter = 32; endPad = 12; lead = gutter;
      along = (width - gutter - endPad) / count;
      height = 8 + n * across + 26;
    } else {
      gutter = 30; endPad = 8; lead = 30;
      along = across;
      height = lead + count * along + 12;
    }
    const acrossLen = vertical ? (width - gutter - endPad) / n : across;
    const crossStart = vertical ? gutter : 8;   // first string slot edge
    // Neck coordinates -> page: u runs along the strings, v across them.
    const mirror = (x, w) => (lefty ? width - x - (w || 0) : x);
    function slotOf(s) { return vertical ? s : n - 1 - s; }
    function cell(s, f) {
      const u = lead + (f - from) * along;
      const v = crossStart + slotOf(s) * acrossLen;
      const box = vertical
        ? { x: mirror(v, acrossLen), y: u, w: acrossLen, h: along }
        : { x: mirror(u, along), y: v, w: along, h: acrossLen };
      box.cx = box.x + box.w / 2;
      box.cy = box.y + box.h / 2;
      return box;
    }
    // Fret lines between cells: k = 0 .. count. The nut is the line before fret 1.
    const nutIndex = from === 0 ? 1 : from === 1 ? 0 : -1;
    const lineAt = (k) => lead + k * along;
    const crossEnd = crossStart + n * acrossLen;
    const frets = [];
    for (let k = 0; k <= count; k++) frets.push({ k, at: lineAt(k), nut: k === nutIndex, fret: from + k - (from === 0 ? 1 : 0) });
    const wellFrom = from === 0 ? lineAt(1) : lineAt(0);
    const strings = [];
    for (let s = 0; s < n; s++) {
      const c = crossStart + (slotOf(s) + 0.5) * acrossLen;
      strings.push({ s, at: vertical ? mirror(c) : c });
    }
    const centerAcross = (slot) => crossStart + slot * acrossLen;
    const inlays = [];
    for (let f = Math.max(1, from); f <= to; f++) {
      const mid = lead + (f - from + 0.5) * along;
      const put = (slotPos) => {
        const c = centerAcross(slotPos);
        inlays.push(vertical ? { f, x: mirror(c), y: mid } : { f, x: mirror(mid), y: c });
      };
      if (INLAY.indexOf(f) >= 0) put(n / 2);
      else if (DOUBLE_INLAY.indexOf(f) >= 0) { put(n / 2 - Math.min(1, n / 4)); put(n / 2 + Math.min(1, n / 4)); }
    }
    // Fret numbers: every fret when cells are wide enough, else the inlay frets and the ends.
    const numbers = [];
    for (let f = Math.max(1, from); f <= to; f++) {
      const show = along >= 22 || INLAY.indexOf(f) >= 0 || DOUBLE_INLAY.indexOf(f) >= 0 || f === Math.max(1, from) || f === to;
      if (!show) continue;
      const mid = lead + (f - from + 0.5) * along;
      numbers.push(vertical
        ? { f, x: mirror(gutter / 2), y: mid, inlay: INLAY.indexOf(f) >= 0 || DOUBLE_INLAY.indexOf(f) >= 0 }
        : { f, x: mirror(mid), y: crossEnd + 17, inlay: INLAY.indexOf(f) >= 0 || DOUBLE_INLAY.indexOf(f) >= 0 });
    }
    const names = [];
    for (let s = 0; s < n; s++) {
      const c = crossStart + (slotOf(s) + 0.5) * acrossLen;
      names.push(vertical ? { s, x: mirror(c), y: lead / 2 } : { s, x: mirror(gutter / 2), y: c });
    }
    const radius = Math.max(8, Math.min(15, Math.floor(Math.min(along, acrossLen) / 2) - 3));
    return {
      vertical, lefty, width: Math.ceil(width), height: Math.ceil(height), strings: n, from, to, count,
      along, across: acrossLen, lead, crossStart, crossEnd, wellFrom, wellTo: lineAt(count),
      frets, stringLines: strings, inlays, numbers, names, radius, compact: radius < 12,
      cell, mirror
    };
  }

  // ---- drawing ------------------------------------------------------------

  function el(tag, attrs, text) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach((key) => node.setAttribute(key, attrs[key]));
    if (text != null) node.textContent = text;
    return node;
  }

  // Whole CSS pixels keep strings and frets crisp at any device pixel ratio.
  const px = (v) => Math.round(v);

  // Static neck. tuning = { open, names, octaves? }. Returns the marker layer.
  function draw(svg, geom, tuning) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const g = geom;
    svg.setAttribute("viewBox", `0 0 ${g.width} ${g.height}`);
    svg.setAttribute("width", g.width);
    svg.setAttribute("height", g.height);
    svg.setAttribute("data-orientation", g.vertical ? "vertical" : "horizontal");
    svg.setAttribute("class", "nx-neck" + (g.compact ? " nx-compact" : ""));
    const open = tuning.open;
    const ranks = pitchRanks(open);
    const octaves = Array.isArray(tuning.octaves) ? tuning.octaves : [];
    const n = open.length;

    const base = el("g", { class: "nx-static" });
    svg.appendChild(base);
    // The wood: from the nut (or the first fret line) to the last fret line.
    const a = px(g.wellFrom), b = px(g.wellTo);
    const c0 = px(g.crossStart), c1 = px(g.crossEnd);
    if (g.vertical) base.appendChild(el("rect", { x: px(Math.min(g.mirror(c0), g.mirror(c1))), y: a, width: c1 - c0, height: b - a, class: "nx-well" }));
    else base.appendChild(el("rect", { x: px(Math.min(g.mirror(a), g.mirror(b))), y: c0, width: b - a, height: c1 - c0, class: "nx-well" }));

    // Inlay frets are marked by bold fret numbers, not dots inside the well:
    // a dot there hides under markers and reads like a scale tone.

    g.frets.forEach((line) => {
      const w = line.nut ? 4 : 2;
      const at = px(line.at) - w / 2;
      if (line.k === 0 && !line.nut && g.from === 0) return;   // the open cell has no line before it
      const cls = line.nut ? "nx-nut" : "nx-fret";
      if (g.vertical) base.appendChild(el("rect", { x: px(Math.min(g.mirror(c0), g.mirror(c1))), y: at, width: c1 - c0, height: w, class: cls }));
      else base.appendChild(el("rect", { x: g.lefty ? g.width - at - w : at, y: c0, width: w, height: c1 - c0, class: cls }));
    });

    // Strings: gauge follows sounding pitch; a course with an octave partner
    // is drawn as its two strings, thick and thin, side by side.
    const startU = px(g.lead), endU = px(g.wellTo);
    g.stringLines.forEach((line) => {
      const s = line.s;
      const gauge = Math.max(1, Math.round(1 + (n - 1 - ranks[s]) * 0.35));   // whole pixels only
      const paired = octaves[s] != null;
      const parts = paired ? [{ off: -2.5, w: gauge }, { off: 2, w: 1 }] : [{ off: 0, w: gauge }];
      parts.forEach((part) => {
        const c = Math.round(line.at + part.off - part.w / 2);
        const attrs = g.vertical
          ? { x: c, y: startU, width: part.w, height: endU - startU }
          : { x: Math.min(g.mirror(startU), g.mirror(endU)), y: c, width: endU - startU, height: part.w };
        attrs.class = "nx-string" + (paired ? " nx-paired" : "");
        base.appendChild(el("rect", attrs));
      });
    });

    g.numbers.forEach((num) => base.appendChild(el("text", {
      x: num.x, y: num.y, class: "nx-fretnum" + (num.inlay ? " nx-fretnum-inlay" : ""),
      "text-anchor": "middle", "dominant-baseline": "central"
    }, String(num.f))));
    g.names.forEach((name) => base.appendChild(el("text", {
      x: name.x, y: name.y, class: "nx-name", "text-anchor": "middle", "dominant-baseline": "central"
    }, tuning.names[name.s])));

    const markers = el("g", { class: "nx-markers" });
    svg.appendChild(markers);
    // Tap cells sit on top: the whole cell is the target, not just the dot.
    const hits = el("g", { class: "nx-hits" });
    for (let s = 0; s < n; s++) {
      for (let f = g.from; f <= g.to; f++) {
        const box = g.cell(s, f);
        hits.appendChild(el("rect", { x: box.x, y: box.y, width: box.w, height: box.h, class: "nx-hit", "data-s": s, "data-f": f }));
      }
    }
    svg.appendChild(hits);
    return markers;
  }

  // An extra note's text at the 12 px label size: about 7 px a character
  // ("♭" and "♯" count as one), with 2 px of backing either side.
  const textWidth = (text) => Array.from(String(text)).length * 7 + 4;
  // Does "label" fit in w pixels (the cell's own width between fret lines)?
  function extraFits(label, w) { return textWidth("(" + label + ")") <= w; }
  // What an extra note shows in a cell w pixels wide: "(C♯)", else "C♯", else
  // a small dot (text null). No label (labels mode None): the dot.
  function extraText(label, w) {
    const l = String(label || "");
    if (!l) return null;
    if (textWidth("(" + l + ")") <= w) return "(" + l + ")";
    if (textWidth(l) <= w) return l;
    return null;
  }

  // items: [{ s, f, role, label, kind, ring }] where kind is "on" (a scale or chord
  // tone, filled by role or a hollow ring), "dim" (a scale tone outside the
  // selected chord), "extra" (a note the scale also uses: small, hollow,
  // neutral, in parentheses), "open" (a chord note outside the scale) or
  // "ghost" (a faint name on a note outside the set), and ring marks the selected note.
  function drawMarkers(svg, geom, items) {
    let layer = svg.querySelector(".nx-markers");
    if (!layer) return;
    const fresh = el("g", { class: "nx-markers" });
    const r = geom.radius;
    (items || []).forEach((item) => {
      const box = geom.cell(item.s, item.f);
      if (item.kind === "ghost") {
        fresh.appendChild(el("text", { x: box.cx, y: box.cy, class: "nx-ghost", "text-anchor": "middle", "dominant-baseline": "central" }, item.label || ""));
        return;
      }
      // An extra note: bare text in parentheses, quiet, on a patch of the
      // neck's own colour so strings and fret lines do not cross it; a small
      // hollow dot when there is no label or no room for one.
      if (item.kind === "extra") {
        const room = (geom.vertical ? geom.across : geom.along) - 4;
        const text = extraText(item.label, room);
        const g2 = el("g", { class: "nx-marker", "data-role": "extra", "data-kind": "extra", "data-look": text ? "text" : "dot" });
        if (text) {
          const w = textWidth(text);
          g2.appendChild(el("rect", { x: box.cx - w / 2, y: box.cy - 8, width: w, height: 16, rx: 2, class: item.f === 0 && geom.from === 0 ? "nx-back nx-back-open" : "nx-back" }));
          g2.appendChild(el("text", { x: box.cx, y: box.cy, class: "nx-label", "text-anchor": "middle", "dominant-baseline": "central" }, text));
        } else {
          g2.appendChild(el("circle", { cx: box.cx, cy: box.cy, r: Math.max(3, Math.round(r / 3)), class: "nx-dot" }));
        }
        fresh.appendChild(g2);
        return;
      }
      const group = el("g", { class: "nx-marker", "data-role": item.role || "other", "data-kind": item.kind || "on" });
      if (item.role === "root" && item.kind !== "dim") group.appendChild(el("circle", { cx: box.cx, cy: box.cy, r: r + 3, class: "nx-ring" }));
      // ring: the note to aim for first. A second ring outside any root ring,
      // in the text colour: told by its shape, not its hue, in every theme.
      if (item.ring) group.appendChild(el("circle", { cx: box.cx, cy: box.cy, r: r + 6, class: "nx-sel" }));
      group.appendChild(el("circle", { cx: box.cx, cy: box.cy, r, class: "nx-body" }));
      if (item.label) group.appendChild(el("text", { x: box.cx, y: box.cy, class: "nx-label", "text-anchor": "middle", "dominant-baseline": "central" }, item.label));
      fresh.appendChild(group);
    });
    layer.replaceWith(fresh);
  }

  window.NeckExplorer = { clampRange, cells, positions, pitchRanks, geometry, draw, drawMarkers, extraFits, extraText, INLAY, DOUBLE_INLAY };
})();

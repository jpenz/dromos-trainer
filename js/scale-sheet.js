/* scale-sheet.js: what the sources say about the scale on the page, in one
 * place, and what the laouto teachers say by topic.
 *
 * window.ScaleSheet
 *   Pure parts (no DOM, tested under Node): the sheet's sections for a scale
 *   in a key (notes, family, moves, tunes, the teachers' notes, the sources,
 *   each empty one dropped), a teacher note as it is shown, the sources cited
 *   once each, whether the sheet opens by default, and the Concepts
 *   section's model (topics, search, the link's hash).
 *   create(opts): the sheet. One disclosure, "About D Nikriz", the last block
 *   on the Fretboard and Chords pages, in three bands: the scale, what the
 *   teachers say, the sources.
 *   teachers(opts): the Concepts page's "What the teachers say": the topics,
 *   a search box, the notes.
 *
 * Every sentence about music comes from the data modules (ScaleLibrary,
 * ScaleFamilies, TeachingNotes, ChordPractice, ScalePicker's lines); this
 * file only arranges them. No sound.
 */
(function (global) {
  "use strict";

  const mod12 = (n) => ((n % 12) + 12) % 12;
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const SL = () => global.ScaleLibrary;
  const SF = () => global.ScaleFamilies;
  const TN = () => global.TeachingNotes;
  const CP = () => global.ChordPractice;
  const PV = () => global.ProgressionsView;
  const SP = () => global.ScalePicker;
  const MN = () => global.MyNotes;
  const NR = () => global.NoteResearch;
  // The one polite live region of each component (the sheet's sits after it; Concepts has its status line).
  const LIVE = 'role="status" aria-live="polite"';
  const SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
  const rootName = (pc, acc) => (acc === "sharp" ? SHARP : FLAT)[mod12(pc)];
  const esc = (value) => String(value == null ? "" : value).replace(/[&<>'"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
  const cap = (text) => { const t = String(text || ""); return t.charAt(0).toUpperCase() + t.slice(1); };
  const stop = (text) => String(text || "").replace(/\s+$/, "").replace(/\.$/, "");
  // "A", "A and B", "A, B and C".
  const andList = (list) => (list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list[list.length - 1]);

  const VISIBLE_NOTES = 3;   // with more than SHOW_ALL_UPTO notes, the first three show
  const SHOW_ALL_UPTO = 4;
  const NARROW = 600;
  const TOPIC_RE = /^[a-z]{1,16}$/;
  const SEARCH_MIN = 2;
  // Greek letters (with their accents), and the spaces and marks between Greek words.
  const GREEK_RUN = /[Ͱ-Ͽἀ-῿]+(?:[\s'’,.\-]+[Ͱ-Ͽἀ-῿]+)*/g;

  // Escaped, with each run of Greek words marked as Greek for the screen reader's voice.
  function greekHtml(text) {
    const t = String(text == null ? "" : text);
    let out = "", at = 0, m;
    GREEK_RUN.lastIndex = 0;
    while ((m = GREEK_RUN.exec(t))) {
      out += esc(t.slice(at, m.index)) + `<span lang="el">${esc(m[0])}</span>`;
      at = m.index + m[0].length;
    }
    return out + esc(t.slice(at));
  }

  // ---- names -----------------------------------------------------------------
  function shortName(name) { return SP() ? SP().shortName(name) : String(name == null ? "" : name).split(" / ")[0]; }
  // "D Nikriz", as the page title reads.
  function scaleTitle(cur) {
    if (!cur || !cur.name || !Number.isInteger(cur.rootPc)) return "";
    return rootName(cur.rootPc, cur.acc) + " " + shortName(cur.name);
  }
  function title(cur) { const t = scaleTitle(cur); return t ? "About " + t : ""; }
  // A library scale's name as the chips and the title show it.
  function scaleName(id) {
    const sp = SP();
    if (sp && typeof sp.flowName === "function") return sp.flowName(id);
    const s = SL() ? SL().get(id) : null;
    return s ? shortName(s.name) : String(id);
  }

  // ---- sources -----------------------------------------------------------------
  // A source with its page, as the Progressions block cites it:
  // { id, short, cite, type, url, page, text }; null when it is not listed.
  function cited(src, page) {
    const pv = PV();
    return pv && typeof pv.sourceOf === "function" ? pv.sourceOf({ src, page }) : null;
  }
  // A library source ({ url, type }): the listed source with that address,
  // else the site's own address as its name.
  function libSource(s) {
    if (!s || !s.url) return null;
    const cp = CP();
    const id = cp && cp.SOURCES ? Object.keys(cp.SOURCES).find((k) => cp.SOURCES[k].url === s.url) : null;
    if (id) return cited(id, "") || { id, short: cp.SOURCES[id].cite, cite: cp.SOURCES[id].cite, type: cp.SOURCES[id].type, url: s.url, page: "", text: cp.SOURCES[id].cite };
    const host = (/^[a-z]+:\/\/(?:www\.)?([^/?#]+)/i.exec(s.url) || [])[1] || s.url;
    return { id: s.url, short: host, cite: host, type: String(s.type || ""), url: s.url, page: "", text: host };
  }
  // Every source the sheet cites, once each, in the order first cited:
  // [{ url, cite, type }].
  function sourceList(list) {
    const out = [];
    const seen = new Set();
    (list || []).forEach((s) => {
      if (!s) return;
      const k = s.url || s.cite;
      if (!k || seen.has(k)) return;
      seen.add(k);
      const cp = CP();
      const full = s.id && cp && has(cp.SOURCES, s.id) ? cp.SOURCES[s.id] : null;
      out.push({ url: s.url || "", cite: full ? full.cite : s.cite || s.text || "", type: full ? full.type : s.type || "" });
    });
    return out;
  }
  // Inside the sheet a citation is its page: "p. 58", "pp. 55, 59, 61".
  // The full source is in the Sources list.
  function pageLabel(page) {
    const p = String(page == null ? "" : page).trim();
    if (!p) return "";
    return (/[,\-–]/.test(p) ? "pp.\u00a0" : "p.\u00a0") + p;
  }
  const sameCite = (a, b) => !!a && !!b && (a.url || a.cite) === (b.url || b.cite) && String(a.page || "") === String(b.page || "");
  // Two lines in a row with the same source and pages: the citation once,
  // after the second. -> [true | false], one per line.
  // who (optional): the speaker of each line; lines merge only within one speaker.
  function showCites(sources, who) {
    const list = Array.from(sources || []);
    const by = who ? Array.from(who) : null;
    return list.map((s, i) => !!s && !(sameCite(s, list[i + 1]) && (!by || by[i] === by[i + 1])));
  }

  // ---- a teacher's note ----------------------------------------------------------
  // { id, kind, who, whoId, says, source, scales: [{ id, name }], thesis }. The
  // teacher is named before the text, so a note that starts from "he" still
  // says who speaks. A note about dromoi names each, as a way to the neck.
  // kind: "teacher" (TeachingNotes), "chords" (a teacher's chords, from
  // ChordPractice); a note by another author (the player) can use the same shape.
  function noteModel(x) {
    const tn = TN(), f = SF();
    const who = tn && has(tn.WHO, x.who) ? tn.WHO[x.who] : String(x.who || "");
    const scales = [];
    (x.dromos || []).forEach((name) => {
      const z = f && f.ZOTOS && has(f.ZOTOS, name) ? f.ZOTOS[name] : null;
      const id = z && z.ids && z.ids.length ? z.ids[0] : "";
      if (id && SL() && SL().get(id) && !scales.some((s) => s.id === id)) scales.push({ id, name: scaleName(id) });
    });
    return { id: x.id, kind: "teacher", who, whoId: x.who, says: String(x.says || ""), source: cited(x.src, x.page), scales, thesis: x.who === "thesis" };
  }
  // "Christos Zotos: The chord on the 5th ... Sarakatsianos 2011, page 58."
  function noteText(m) { return m.who + ": " + m.says + (m.source ? " " + m.source.text : ""); }
  // How many notes show before "Show N more": all of them up to four.
  function visibleCount(total, all) { return all || total <= SHOW_ALL_UPTO ? total : VISIBLE_NOTES; }

  // ---- the sheet's sections ---------------------------------------------------------
  // The extra notes as lines; two with the same line become one:
  // "(6) and (♭7) in passing: ...". -> [{ degrees, text, source }].
  function extraLines(id) {
    const L = SL(), sp = SP();
    if (!L || !id || typeof L.extras !== "function") return [];
    const rows = [];
    Array.from(L.extras(id)).forEach((x) => {
      const said = stop(x.says);
      const source = sp && typeof sp.extraLine === "function" ? sp.extraLine(x).source : null;
      const same = rows.find((r) => r.role === x.role && r.said === said && (!r.source || !source || (r.source.url || "") === (source.url || "")));
      if (same) {
        same.degrees.push(x.degree);
        if (!same.source) same.source = source;
        else if (source && String(source.page || "") !== String(same.source.page || "") && source.page) {
          const pages = String(same.source.page || "").split(/,\s*/).concat(String(source.page).split(/,\s*/)).filter((p, i, all) => p && all.indexOf(p) === i);
          same.source = Object.assign({}, same.source, { page: pages.join(", "), text: same.source.short + (pages.length > 1 || /-/.test(pages[0]) ? ", pages " : ", page ") + pages.join(", ") });
        }
        return;
      }
      rows.push({ role: x.role, said, degrees: [x.degree], source });
    });
    const roles = Array.from(L.EXTRA_ROLES || []);
    return rows.map((r) => {
      const role = roles.find((x) => x.id === r.role);
      const label = role ? " " + role.label.charAt(0).toLowerCase() + role.label.slice(1) : "";
      return { degrees: r.degrees, text: andList(r.degrees.map((d) => "(" + d + ")")) + label + ": " + r.said + ".", source: r.source };
    });
  }
  // cur = { id (a library id or ""), rootPc, acc, name, offsets }.
  function notesSection(cur) {
    const L = SL();
    if (!L || !cur || !Array.isArray(cur.offsets) || !cur.offsets.length) return null;
    const entry = cur.id ? L.get(cur.id) : null;
    const offsets = Array.from(cur.offsets);
    const key = rootName(cur.rootPc, cur.acc);
    return {
      id: "notes", label: "Scale notes",
      note: entry && entry.note ? entry.note : "",
      key,
      names: Array.from(L.spell(key, offsets, { prefer: cur.acc === "sharp" ? "sharp" : "flat" })),
      extras: entry ? extraLines(entry.id) : [],
      sources: entry ? Array.from(entry.sources || []).map(libSource).filter(Boolean) : []
    };
  }
  function said(who, text, src, page) {
    const tn = TN();
    const name = tn && has(tn.WHO, who) ? tn.WHO[who] : "";
    return { who: name, text: String(text || ""), source: cited(src, page) };
  }
  // "Family: Nikriz, with Niavent (Zotos) and Neveser"; "Family: none".
  function familySection(id) {
    const f = SF();
    if (!f || !id) return null;
    const fam = f.familyOf(id);
    if (fam) {
      const members = Array.from(f.siblings(id)).filter((m) => SL() && SL().get(m.id)).map((m) => scaleName(m.id));
      return {
        id: "family", label: "Family: " + scaleName(id) + (members.length ? ", with " + andList(members) : ""),
        members,
        says: said(fam.who, fam.says, fam.src, fam.page),
        // What the thesis found in his taximia, said by the thesis.
        kept: fam.kept ? said("thesis", fam.kept, fam.src, fam.page) : null
      };
    }
    const alone = f.alone(id);
    return alone ? { id: "family", label: "Family: none", members: [], says: said(alone.who, alone.says, alone.src, alone.page), kept: null } : null;
  }
  // Where a move was seen, as a sentence: "Seen in Zotos's Hijaz taximi.",
  // "Zotos's rule: ...", "Seen in Mantili, bar 49: G Rast to D Ousak."
  function seenSentence(flow) {
    if (!flow || !flow.where) return flow && flow.seenText ? stop(flow.seenText) + "." : "";
    if (flow.seen === "rule") return stop(flow.seenText || "Zotos's rule: " + flow.where) + ".";
    if (flow.seen === "taximi") return "Seen in Zotos's " + stop(flow.where) + ".";
    return "Seen in " + stop(flow.where) + ".";
  }
  // A move as sentences: a note on the new tonic when it is not in the old
  // dromos, the notes that change, where its lower notes sit, where it was seen.
  function moveSentences(flow, fromId, here) {
    const sp = SP();
    const out = [];
    if (flow.altered && here && Number.isInteger(here.rootPc)) {
      out.push(rootName(mod12(here.rootPc + flow.at), here.acc) + " is not in " + rootName(here.rootPc, here.acc) + " " + shortName(here.name) + ".");
    }
    const ch = sp && typeof sp.changesText === "function" ? sp.changesText(fromId, flow.changes) : "";
    if (ch) out.push(cap(stop(ch)) + ".");
    if (flow.at && flow.partLabel) out.push(cap(flow.partLabel) + " sit " + flow.relation + ".");
    const seen = seenSentence(flow);
    if (seen) out.push(seen);
    return out;
  }
  function movesSection(cur) {
    const sp = SP();
    if (!sp || !cur || !cur.id) return null;
    const rows = Array.from(sp.flowChips(cur.id)).map((c) => ({
      key: c.key, flow: c.flow, text: c.text, name: c.name,
      sentences: moveSentences(c.flow, cur.id, cur),
      source: cited(c.flow.src, c.flow.page)
    }));
    return rows.length ? { id: "moves", label: "Moves to", rows } : null;
  }
  function tunesSection(id) {
    const cp = CP();
    const list = cp && id && typeof cp.tunes === "function" ? Array.from(cp.tunes(id)) : [];
    return list.length ? { id: "tunes", label: "Tunes Zotos names", tunes: list } : null;
  }
  function teachersSection(id, extra, link) {
    const tn = TN();
    const list = Array.from(extra || []).concat(tn && id ? Array.from(tn.forScale(id)).map(noteModel) : []);
    return list.length || link ? { id: "teachers", label: "What the teachers say", notes: list, link: link || null } : null;
  }
  // Which band a section sits in: the scale, what the teachers say, the sources.
  function bandOf(id) { return id === "teachers" ? "teachers" : id === "sources" ? "sources" : "scale"; }
  // The player's notes on this scale (any key): a library id, a saved board's
  // "my:" id, or nothing for a board that is neither (it has no notes of its own).
  function mineScale(cur) {
    if (!cur) return null;
    if (typeof cur.noteScale === "string" && cur.noteScale) return cur.noteScale;
    return cur.id && SL() && SL().get(cur.id) ? cur.id : null;
  }
  // The section: the scale's notes, and the name the empty line and the editor use.
  function mineSection(scale, store) {
    if (!scale || !store || typeof store.forScale !== "function") return null;
    const board = /^my:/.test(scale);
    return { id: "mine", label: "My notes", scale, board, scaleName: board ? "" : scaleName(scale), notes: Array.from(store.forScale(scale)) };
  }

  // The whole sheet for a scale in a key.
  // opts = {
  //   tunes: false to leave the tunes out (the Chords page has its own line),
  //   notes: more teacher notes, first (the Chords page: each teacher's chords),
  //   sources: more sources the page cites ({ id, ... } from cited()),
  //   link: { topic, text }: a way to the teachers' notes on Concepts,
  //   mine: the player's notes (a MyNotes store): their notes on this scale,
  //     second, after the scale's notes (the sheet passes it; the hosts pass nothing),
  // }. A board with no library scale (a saved or changed one) has its notes only.
  // -> { title, sections: [{ id, label, band, ... }] } with the empty ones dropped.
  function sheetModel(cur, opts) {
    const o = opts || {};
    if (!cur || !Array.isArray(cur.offsets) || !cur.offsets.length) return { title: "", sections: [] };
    const lib = cur.id && SL() && SL().get(cur.id) ? cur.id : "";
    const here = Object.assign({}, cur, { id: lib });
    const sections = [notesSection(here)];
    // The player's notes come second, right under the scale's own notes.
    if (o.mine) sections.push(mineSection(mineScale(cur), o.mine));
    if (lib) {
      sections.push(familySection(lib), movesSection(here));
      if (o.tunes !== false) sections.push(tunesSection(lib));
    }
    sections.push(teachersSection(lib, o.notes, o.link));
    const kept = sections.filter(Boolean);
    const srcs = [];
    kept.forEach((s) => {
      if (s.id === "notes") { s.sources.forEach((x) => srcs.push(x)); s.extras.forEach((x) => srcs.push(x.source)); }
      if (s.id === "family") { srcs.push(s.says.source); if (s.kept) srcs.push(s.kept.source); }
      if (s.id === "moves") s.rows.forEach((r) => srcs.push(r.source));
      if (s.id === "teachers") s.notes.forEach((n) => srcs.push(n.source));
    });
    Array.from(o.sources || []).forEach((x) => srcs.push(x));
    const sources = sourceList(srcs);
    if (sources.length) kept.push({ id: "sources", label: "Sources", sources });
    kept.forEach((s) => { s.band = bandOf(s.id); });
    return { title: title(cur), sections: kept };
  }
  // Open or closed: the player's choice, else open above 600 px.
  function openNow(stored, width) {
    if (stored === true || stored === false) return stored;
    return !(Number(width) > 0 && Number(width) <= NARROW);
  }

  // ---- the Concepts section's model ------------------------------------------------
  function topics() { const tn = TN(); return tn ? Array.from(tn.TOPICS, (t) => ({ id: t.id, label: t.label })) : []; }
  function topicOr(id) { const list = topics(); return list.some((t) => t.id === id) ? id : (list[0] ? list[0].id : ""); }
  // What the section shows: the chosen topic's notes, or, while the query
  // holds two letters or more (what search reads), the notes that match.
  // -> { mode: "topic" | "search", topic, notes: [noteModel], message, clear }.
  function conceptsView(query, topic) {
    const tn = TN();
    const t = topicOr(topic);
    const q = String(query == null ? "" : query).trim();
    if (tn && q.length >= SEARCH_MIN) {
      const notes = Array.from(tn.search(q)).map(noteModel);
      return { mode: "search", topic: t, notes, message: notes.length ? "" : "No notes match.", clear: !notes.length };
    }
    return { mode: "topic", topic: t, notes: tn ? Array.from(tn.forTopic(t)).map(noteModel) : [], message: q.length ? "Type two letters to search." : "", clear: false };
  }
  // "#concepts?topic=chords" -> { topic: "chords", notes: "" }; "#concepts" -> { topic: "", notes: "" };
  // "#concepts?notes=mine" -> { topic: "", notes: "mine" };
  // null for any other hash. A broken address never throws.
  function parseHash(hash) {
    const m = /^#concepts(?:\?(.*))?$/.exec(String(hash || ""));
    if (!m) return null;
    const p = /(?:^|&)topic=([^&]*)/.exec(m[1] || "");
    let raw = "";
    if (p) { try { raw = decodeURIComponent(p[1]); } catch (error) { raw = ""; } }
    const mine = /(?:^|&)notes=mine(?:&|$)/.test(m[1] || "");
    return { topic: TOPIC_RE.test(raw) && topics().some((t) => t.id === raw) ? raw : "", notes: mine ? "mine" : "" };
  }
  function topicHash(topic) { return "#concepts?topic=" + encodeURIComponent(topicOr(topic)); }

  // ---- HTML pieces ------------------------------------------------------------------
  // A citation. how: "page" (inside the sheet: the page, the source in its
  // name) or "full" (Concepts: the source's short name and page).
  function citeHtml(s, how) {
    if (!s) return "";
    const page = how === "page" ? pageLabel(s.page) : "";
    const text = page || (how === "page" ? s.short || s.text : s.text);
    const name = page ? ` aria-label="${esc(s.text)}"` : "";
    return s.url ? `<a class="ss-src" href="${esc(s.url)}" target="_blank" rel="noopener"${name}>${esc(text)}</a>` : `<span class="ss-src"${name}>${esc(text)}</span>`;
  }
  // A note: who says it, the text, the citation; on Concepts, a way to the
  // neck for each dromos it names. m: a noteModel (any kind).
  // opts = { cite: "page" | "full", showCite: false to leave it to the next line, onNeck,
  //   chips(chords): the host's HTML for a note's chords (the Chords page's chips) }.
  function noteHtml(m, opts) {
    const o = opts || {};
    const chords = m.chords && m.chords.length && typeof o.chips === "function" ? o.chips(m.chords) : "";
    const cite = o.showCite === false ? "" : citeHtml(m.source, o.cite || "page");
    const links = o.onNeck && m.scales.length
      ? m.scales.map((s) => `<a class="ss-onneck" href="#fretboard" data-ss-scale="${esc(s.id)}">${esc(s.name + " on the neck")}</a>`).join("") : "";
    const inline = o.cite !== "full";
    // kind: "teacher" and "chords" are plain text with a speaker; "mine" (the
    // player's own) has no speaker and sits on its own surface. A third kind
    // (a research block under a note, with its own label and sources) can come
    // in through o.under without looking like either.
    return `<li class="ss-note ss-note-${esc(m.kind || "teacher")}">${m.who ? `<span class="ss-who">${esc(m.who)}</span>` : ""}` +
      chords + (m.cadence ? `<span class="ss-cadence">${esc(m.cadence)}</span>` : "") +
      `<span class="ss-says${o.clamp ? " ss-clamp" : ""}">${greekHtml(m.says)}</span>` +
      (inline ? (cite ? " " + cite : "") + (links ? `<span class="ss-foot">${links}</span>` : "")
        : (cite || links ? `<span class="ss-foot">${cite}${links}</span>` : "")) + (o.tail || "") + (o.under || "") + "</li>";
  }
  function saidHtml(x, show) {
    if (!x || !x.text) return "";
    return `<p class="ss-said">${x.who ? `<span class="ss-who">${esc(x.who)}</span>` : ""}<span class="ss-says">${greekHtml(x.text)}</span>${show && x.source ? " " + citeHtml(x.source, "page") : ""}</p>`;
  }
  function sectionHtml(s, pre, ui) {
    const h = `<h4 class="ss-h" id="${pre}H-${s.id}">${esc(s.label)}</h4>`;
    let body = "";
    if (s.id === "notes") {
      const show = showCites(s.extras.map((x) => x.source));
      body = (s.note ? `<p class="ss-text">${greekHtml(s.note)}</p>` : "") +
        `<p class="ss-text"><span class="ss-key">Notes in ${esc(s.key)}:</span> <span class="ss-num">${esc(s.names.join(" "))}</span></p>` +
        (s.extras.length ? `<ul class="ss-list">${s.extras.map((x, i) => `<li><span class="ss-says">${greekHtml(x.text)}</span>${show[i] ? " " + citeHtml(x.source, "page") : ""}</li>`).join("")}</ul>` : "");
    } else if (s.id === "family") {
      const show = showCites([s.says.source, s.kept ? s.kept.source : null]);
      body = saidHtml(s.says, show[0]) + saidHtml(s.kept, show[1]);
    } else if (s.id === "moves") {
      // Every move keeps its own page link.
      body = `<ul class="ss-list ss-moves">${s.rows.map((r, i) => `<li class="ss-move"><button type="button" class="sp-chip ss-chip" data-ss-flow="${i}" aria-label="${esc(r.name)}">${esc(r.text)}</button>` +
        `<span class="ss-moveline"><span class="ss-says">${greekHtml(r.sentences.join(" "))}</span>${r.source ? " " + citeHtml(r.source, "page") : ""}</span></li>`).join("")}</ul>`;
    } else if (s.id === "tunes") {
      body = `<p class="ss-text" lang="el">${esc(s.tunes.join(", "))}</p>`;
    } else if (s.id === "teachers") {
      const n = visibleCount(s.notes.length, !!ui.allNotes);
      const shown = s.notes.slice(0, n);
      // One teacher's consecutive notes from the same pages: the citation once, after the second.
      const show = showCites(shown.map((m) => m.source), shown.map((m) => m.who));
      const more = s.notes.length > SHOW_ALL_UPTO;
      body = (shown.length ? `<ul class="ss-list ss-notes">${shown.map((m, i) => noteHtml(m, { cite: "page", showCite: show[i], chips: ui.chips })).join("")}</ul>` : "") +
        (more ? `<button type="button" class="nx-btn ss-more" data-ss-more aria-expanded="${n === s.notes.length}">${n === s.notes.length ? "Show fewer" : "Show " + (s.notes.length - n) + " more"}</button>` : "") +
        (s.link ? `<a class="ss-link ss-topiclink" href="${esc(topicHash(s.link.topic))}" data-ss-topic-link="${esc(s.link.topic)}">${esc(s.link.text)}</a>` : "");
    } else if (s.id === "mine") {
      const st = ui.mineStore || null;
      body = mineBodyHtml(s.notes, ui.mine || {}, { pre, total: s.notes.length, scaleName: s.scaleName, board: s.board, full: !!(st && st.full()), failed: !!(st && st.failed()) });
    } else if (s.id === "sources") {
      body = `<ul class="ss-list ss-sources">${s.sources.map((x) => `<li>${x.url ? `<a class="ss-srclink" href="${esc(x.url)}" target="_blank" rel="noopener">${greekHtml(x.cite)}</a>` : greekHtml(x.cite)}${x.type ? ` <span class="ss-type">${esc(cap(x.type))}</span>` : ""}</li>`).join("")}</ul>`;
    }
    return `<section class="ss-sec ss-sec-${s.id}" aria-labelledby="${pre}H-${s.id}">${h}${body}</section>`;
  }
  // The sections in their bands: the scale, the teachers, the sources.
  function bodyHtml(model, pre, ui) {
    const bands = [];
    model.sections.forEach((s) => {
      const last = bands[bands.length - 1];
      if (last && last.id === s.band) last.html += sectionHtml(s, pre, ui);
      else bands.push({ id: s.band, html: sectionHtml(s, pre, ui) });
    });
    return bands.map((b) => `<div class="ss-band ss-band-${b.id}">${b.html}</div>`).join("");
  }

  // ============================ the player's notes ================================
  // The same list, editor and actions on the sheet and on Concepts. A note is
  // the player's own: no speaker label, no citation, its own quiet surface, and
  // its text escaped like any other. The words come from MyNotes; nothing is sent.
  const MINE_ATTRS = ["data-ss-mine-add", "data-ss-mine-edit", "data-ss-mine-pin", "data-ss-mine-del", "data-ss-mine-undo", "data-ss-mine-more",
    "data-ss-mine-save", "data-ss-mine-cancel", "data-ss-mine-clear", "data-ss-mine-expand", "data-ss-mine-text", "data-ss-mine-topic", "data-ss-group", "data-ss-mine-page",
    "data-ss-r-open", "data-ss-r-send", "data-ss-r-cancel", "data-ss-r-stop", "data-ss-r-again", "data-ss-r-remove", "data-ss-r-toggle", "data-ss-r-more",
    "data-ss-r-undo", "data-ss-r-retry", "data-ss-r-close", "data-ss-r-follow", "data-ss-r-box"];
  const COUNT_FROM = 200;   // the live count shows within 200 characters of the limit
  const CLAMP_LINES = 6;    // a longer note shows six lines and "Show all"
  const CLAMP_CHARS = 300;
  const CLAMP_SHOWN = 900;  // more than six lines hold at any width
  const PAGE = 50;          // Concepts draws 50 notes at a time
  const later = (fn, ms) => (typeof setTimeout === "function" ? setTimeout(fn, ms) : 0);
  const cancel = (id) => { if (id && typeof clearTimeout === "function") clearTimeout(id); };
  const num = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const ORPHAN = "From a board you deleted";
  const SAVE_FAILED = "Could not save on this device. The note is kept only until you close or reload the app.";
  // A note saved, pinned or deleted changes the sheet's height below the
  // reader's eye; the browser's scroll anchoring would then move the page to
  // keep what follows still. For that one redraw the page stays where it is.
  function holdScroll(doc) {
    const se = doc && (doc.scrollingElement || doc.documentElement);
    if (!se || !se.style) return;
    se.style.overflowAnchor = "none";
    later(() => { se.style.overflowAnchor = ""; }, 250);
  }
  // A note as noteHtml draws it: kind "mine", no speaker, no source.
  function mineModel(n) { return { id: n.id, kind: "mine", who: "", says: n.text, source: null, scales: [] }; }
  // A note long enough to clamp: more than six lines or more than about six lines of text.
  function longNote(text) {
    const t = String(text || "");
    return t.split("\n").length > CLAMP_LINES || t.length > CLAMP_CHARS;
  }
  // "My notes (2)" after the closed sheet's title on a phone.
  function countText(n) { return "My notes (" + n + ")"; }
  function mineDate(n) {
    const mn = MN();
    if (!mn) return "";
    return mn.dateText(n.created) + (mn.edited(n) ? " · edited" : "");
  }
  // Ctrl or Cmd: Apple devices say Cmd.
  function saveKeys() {
    const nav = global.navigator || {};
    const p = String((nav.userAgentData && nav.userAgentData.platform) || nav.platform || "");
    return (/mac|iphone|ipad|ipod/i.test(p) ? "Cmd" : "Ctrl") + "+Enter saves. Esc closes.";
  }
  // The import's result, in one or two plain sentences.
  function importText(r) {
    if (!r || r.error) return "This file is not a Dromos notes export. Nothing changed.";
    const out = [];
    const dup = r.dup == null ? r.skipped : r.dup;
    const other = Math.max(0, (r.skipped || 0) - (dup || 0));
    if (!r.added) out.push(dup ? "These notes are already here. Nothing added." : "This file has no notes to add. Nothing added.");
    else {
      out.push("Added " + (r.added === 1 ? "1 note." : r.added + " notes."));
      if (dup) out.push(dup === 1 ? "1 was already here." : dup + " were already here.");
    }
    if (r.general) out.push(r.general === 1 ? "1 had a scale this app does not know and was added as General." : r.general + " had a scale this app does not know and were added as General.");
    if (other) out.push(other === 1 ? "1 could not be read." : other + " could not be read.");
    if (r.researchLeft) out.push(r.researchLeft === 1 ? "1 AI draft was too large and was left out." : r.researchLeft + " AI drafts were too large and were left out.");
    return out.join(" ");
  }

  // ---- the Concepts list, grouped by scale ----
  // -> [{ key, name, scale, notes }], groups ordered by their newest note, pinned first inside.
  function mineGroups(notes, nameOf) {
    const map = new Map();
    Array.from(notes || []).forEach((n) => {
      const name = n.scale ? (typeof nameOf === "function" ? nameOf(n.scale) : "") : "General";
      const key = n.scale ? (name ? n.scale : "orphan") : "general";
      if (!map.has(key)) map.set(key, { key, name: name || ORPHAN, scale: key === "orphan" || key === "general" ? null : n.scale, notes: [] });
      map.get(key).notes.push(n);
    });
    const groups = Array.from(map.values());
    groups.forEach((g) => { g.notes = MN() ? Array.from(MN().order(g.notes)) : g.notes; g.newest = g.notes.reduce((a, n) => (n.created > a ? n.created : a), ""); });
    return groups.sort((a, b) => (a.newest < b.newest ? 1 : a.newest > b.newest ? -1 : (a.key < b.key ? -1 : 1)));
  }

  // u: { editing: null | "new" | id, draft, topic, restored, all, undo, open: Set }.
  // o: { pre, concept, nameOf(id), topics: [{ id, label }], full, failed, total, scaleName, board }.
  function mineEditorHtml(o, u, note) {
    const general = o.concept && (!note || !note.scale);
    const topic = u.topic || "";
    const label = note ? "Edit note" : o.concept ? "New note" : o.board ? "New note on this board" : "New note on " + (o.scaleName || "this scale");
    return `<div class="ss-editor" data-ss-mine-editor>` +
      `<label class="ss-elabel" for="${o.pre}MineText">${esc(label)}</label>` +
      `<textarea id="${o.pre}MineText" class="ss-textarea" rows="4" maxlength="${MN() ? MN().LIMIT : 2000}" data-ss-mine-text="${note ? esc(note.id) : "new"}"></textarea>` +
      (u.restored ? `<span class="ss-draftline"><span class="ss-drafttext">Draft restored.</span><button type="button" class="ss-mact" data-ss-mine-clear>Clear</button></span>` : "") +
      (general && o.topics && o.topics.length ? `<span class="ss-topicpick"><label class="ss-elabel" for="${o.pre}MineTopic">Topic</label>` +
        `<select id="${o.pre}MineTopic" class="ss-select" data-ss-mine-topic><option value="">No topic</option>${o.topics.map((t) =>
          `<option value="${esc(t.id)}"${t.id === topic ? " selected" : ""}>${esc(t.label)}</option>`).join("")}</select></span>` : "") +
      `<span class="ss-erow"><button type="button" class="ss-save" data-ss-mine-save>Save</button>` +
      `<button type="button" class="nx-btn ss-cancel" data-ss-mine-cancel>Cancel</button><span class="ss-count" hidden></span>` +
      (note ? `<button type="button" class="ss-mact ss-delete" data-ss-mine-del="${esc(note.id)}">Delete note</button>` : "") + `</span>` +
      `<span class="ss-hint">${esc(saveKeys())}</span></div>`;
  }
  function minePlace(n, o) {
    if (!o.concept) return "";
    const topic = n.topic && o.topics ? (o.topics.find((t) => t.id === n.topic) || {}).label : "";
    if (!n.scale) return `<span class="ss-mplace">${esc("General" + (topic ? " · " + topic : ""))}</span>`;
    const name = typeof o.nameOf === "function" ? o.nameOf(n.scale) : "";
    return (name ? `<a class="ss-onneck" href="#fretboard" data-ss-scale="${esc(n.scale)}">${esc(name + " on the neck")}</a>` : "") +
      (topic ? `<span class="ss-mplace">${esc(topic)}</span>` : "");
  }
  function mineItemHtml(n, u, o) {
    if (u.editing === n.id) return `<li class="ss-note ss-note-mine ss-note-editing">${mineEditorHtml(o, u, n)}</li>`;
    const id = esc(n.id);
    const long = longNote(n.text);
    const open = long && u.open && u.open.has(n.id);
    const tail = (long ? `<button type="button" class="ss-mact ss-expand" data-ss-mine-expand="${id}" aria-expanded="${!!open}">${open ? "Show less" : "Show all"}</button>` : "") +
      `<span class="ss-foot ss-mfoot"><span class="ss-mdate">${esc(mineDate(n))}</span>${minePlace(n, o)}</span>` +
      `<span class="ss-mactions"><button type="button" class="ss-mact" data-ss-mine-edit="${id}">Edit</button>` +
      (researchOffered(n, u) ? `<button type="button" class="ss-mact" data-ss-r-open="${id}">Research</button>` : "") +
      `<button type="button" class="ss-mact ss-pin" data-ss-mine-pin="${id}" aria-pressed="${n.pinned}">${n.pinned ? "Pinned" : "Pin"}</button></span>`;
    // A clamped note draws only what six lines can show: a long list stays light.
    const m = mineModel(n);
    if (long && !open) m.says = n.text.split("\n").slice(0, CLAMP_LINES + 1).join("\n").slice(0, CLAMP_SHOWN);
    return noteHtml(m, { showCite: false, clamp: long && !open, tail, under: researchHtml(n, u) });
  }

  // ---- research: an AI draft under one of the player's notes (js/note-research.js) ----
  // Nothing of it shows unless the service is set up, except a draft the
  // player already keeps (it can be removed). The draft is labelled, every
  // finding carries an "AI" tag and its sources, and it sits on its own quiet
  // fill behind a rule: it never looks like the player's words or a teacher's.
  // Collapsed to one line, except right after its run lands.
  const RESEARCH_SHOWN = 2;  // findings shown in an open draft before "Show all N findings"
  const researchOn = () => !!(NR() && NR().ready());
  const runOf = (id) => (NR() ? NR().state(id) : null);
  const plural = (n, one, many) => n + " " + (n === 1 ? one : many);
  function researchOffered(n, u) {
    const st = runOf(n.id);
    return researchOn() && !n.research && u.rconfirm !== n.id && !(st && (st.running || (st.error && !st.error.kept)));
  }
  function researchConfirmHtml(n) {
    const p = NR().payload(n);
    const id = esc(n.id);
    return `<div class="ss-rbox ss-rconfirm" data-ss-r-box="${id}">` +
      `<p class="ss-rtext">This sends the note, the scale name and your instrument to an AI service to look for sources. None of your other notes are sent.</p>` +
      `<dl class="ss-rsend"><dt>Note</dt><dd class="ss-rquote">\u201c${greekHtml(p.text)}\u201d</dd>` +
      `<dt>Scale</dt><dd>${p.scale ? greekHtml(p.scale) : "None, a general note"}</dd>` +
      `<dt>Instrument</dt><dd>${p.instrument ? esc(p.instrument) : "None"}</dd></dl>` +
      `<span class="ss-erow"><button type="button" class="ss-save" data-ss-r-send="${id}">Send</button>` +
      `<button type="button" class="nx-btn ss-cancel" data-ss-r-cancel="${id}">Cancel</button></span></div>`;
  }
  // "Video · youtube.com: Laouto lesson 14"; a plain web page "maqamworld.com: Maqam Nikriz".
  // The kind and the host are held together, so the host never starts a line alone.
  function researchSourceHtml(x) {
    const where = (x.kind !== "Web page" ? esc(x.kind) + "\u00a0·\u00a0" : "") + `<bdi>${esc(x.host)}</bdi>:`;
    return `<li><a class="ss-rsrc" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer"><span class="ss-rsrcin">${where} <bdi>${greekHtml(x.title)}</bdi></span></a></li>`;
  }
  function researchActions(n, id, stale) {
    const again = researchOn() && !(runOf(n.id) || {}).running ? `<button type="button" class="ss-mact" data-ss-r-again="${id}">Research again</button>` : "";
    return `<span class="ss-mactions ss-ractions${stale ? " ss-ractions-in" : ""}">${again}<button type="button" class="ss-mact ss-rremove" data-ss-r-remove="${id}">Remove</button></span>`;
  }
  function researchResultHtml(n, u) {
    const r = n.research;
    const id = esc(n.id);
    const mn = MN();
    const st = runOf(n.id);
    const open = !!(u.ropen && u.ropen.has(n.id));
    const all = !!(u.rall && u.rall.has(n.id));
    const blocks = open ? (all ? r.blocks : r.blocks.slice(0, RESEARCH_SHOWN)) : [];
    const when = (mn ? mn.dateText(r.at) : "") + (r.model ? " · " + r.model : "");
    const summary = plural(r.blocks.length, "finding", "findings") + " · " + plural(r.sources.length, "source", "sources");
    return `<section class="ss-research" aria-label="AI draft, not checked">` +
      (st && st.error && st.error.kept ? `<p class="ss-rline">${esc(st.error.message)}</p>` : "") +
      (r.stale ? `<div class="ss-rstaleline"><p class="ss-rline">Made for an earlier version of your note.</p>${researchActions(n, id, true)}</div>` : "") +
      `<div class="ss-rsum"><p class="ss-rhead"><span class="ss-rlabel">AI draft, not checked</span>` +
      `<span class="ss-rdate">${open ? esc(when) : esc(summary)}</span></p>` +
      `<button type="button" class="ss-mact ss-rtoggle" data-ss-r-toggle="${id}" aria-expanded="${open}">${open ? "Hide" : "Show"}<span class="visually-hidden"> the AI draft</span></button></div>` +
      blocks.map((b) => `<div class="ss-rblock"><p class="ss-rtext"><span class="ss-rtag">AI</span> ${greekHtml(b.text)}</p><ul class="ss-rsrcs">` +
        b.sources.map((i) => r.sources[i]).filter(Boolean).map(researchSourceHtml).join("") + `</ul></div>`).join("") +
      (open && r.blocks.length > RESEARCH_SHOWN ? `<button type="button" class="ss-mact ss-expand" data-ss-r-more="${id}" aria-expanded="${all}">${all ? "Show less" : "Show all " + r.blocks.length + " findings"}</button>` : "") +
      `</section>` + (open && !r.stale ? researchActions(n, id, false) : "");
  }
  function researchFailHtml(n, err) {
    const id = esc(n.id);
    const coach = err.code === "not_signed_in" ? ` <a class="ss-link ss-rcoach" href="#coach" data-ss-r-coach="${id}">Open the Coach page</a>` : "";
    return `<div class="ss-rbox ss-rfailbox" data-ss-r-box="${id}"><p class="ss-rline">Research did not finish.</p>` +
      `<p class="ss-rtext">${esc(err.message)}${coach}</p><span class="ss-erow">` +
      (err.retry && researchOn() ? `<button type="button" class="nx-btn ss-cancel" data-ss-r-retry="${id}">Try again</button>` : "") +
      `<button type="button" class="nx-btn ss-cancel" data-ss-r-close="${id}">Close</button></span></div>`;
  }
  function researchHtml(n, u) {
    const st = runOf(n.id);
    const id = esc(n.id);
    if (u.rundo && u.rundo.id === n.id && !n.research) {
      return `<div class="ss-undo ss-rundo"><span class="ss-says">AI draft removed.</span><button type="button" class="nx-btn ss-undobtn" data-ss-r-undo="${id}">Undo</button></div>`;
    }
    return (u.rconfirm === n.id && researchOn() ? researchConfirmHtml(n) : "") +
      (st && st.running ? `<div class="ss-rbox ss-rrun" data-ss-r-box="${id}"><p class="ss-rtext">Looking for sources. This can take a minute.</p>` +
        `<button type="button" class="nx-btn ss-cancel" data-ss-r-stop="${id}">Stop</button></div>` : "") +
      (st && st.error && !st.error.kept ? researchFailHtml(n, st.error) : "") +
      (n.research ? researchResultHtml(n, u) : "");
  }
  // Next to a sheet's title: how the latest run is doing, when its note is in this list.
  function researchStatusHtml(ids) {
    const s = NR() && typeof NR().status === "function" ? NR().status() : null;
    if (!s || !ids(s.id)) return "";
    if (s.kind === "running") return `<span class="ss-rstatus">Researching a note</span>`;
    return `<span class="ss-rstatus"><a class="ss-link ss-rfollow" href="#" data-ss-r-follow="${esc(s.id)}">${s.kind === "ready" ? "Research ready" : "Research did not finish"}</a></span>`;
  }
  const undoHtml = () => `<li class="ss-note ss-note-mine ss-undo"><span class="ss-says">Note deleted.</span><button type="button" class="nx-btn ss-undobtn" data-ss-mine-undo>Undo</button></li>`;
  function listHtml(items, u, o, undoAt) {
    const html = items.map((x) => mineItemHtml(x, u, o));
    if (u.undo && undoAt != null) html.splice(Math.min(undoAt, html.length), 0, undoHtml());
    return html.length ? `<ul class="ss-list ss-notes ss-mnotes">${html.join("")}</ul>` : "";
  }
  function addHtml(u, o) {
    return u.editing === "new" ? mineEditorHtml(o, u, null)
      : o.full ? `<p class="ss-text ss-mmsg">You have ${num(MN() ? MN().CAP : 500)} notes, the most this device keeps. Delete one to add another.</p>`
        : `<button type="button" class="nx-btn ss-madd" data-ss-mine-add>Add a note</button>`;
  }
  // The sheet's section: the notes on this scale (three, then "Show N more"), then Add a note.
  function mineBodyHtml(notes, u, o) {
    const all = Array.from(notes || []);
    const editingHidden = u.editing && u.editing !== "new" && all.findIndex((n) => n.id === u.editing) >= VISIBLE_NOTES;
    const n = visibleCount(all.length, !!u.all || editingHidden);
    const more = all.length > SHOW_ALL_UPTO;
    const empty = !all.length && !u.undo && u.editing !== "new";
    return (empty ? `<p class="ss-text ss-mempty">${esc(o.board ? "No notes on this board yet." : "No notes on " + (o.scaleName || "this scale") + " yet. They show in every key.")}</p>` : "") +
      listHtml(all.slice(0, n), u, o, u.undo ? u.undo.index : null) +
      (more ? `<button type="button" class="nx-btn ss-more" data-ss-mine-more aria-expanded="${n === all.length}">${n === all.length ? "Show fewer" : "Show " + (all.length - n) + " more"}</button>` : "") +
      addHtml(u, o) +
      (o.failed ? `<p class="ss-text ss-mmsg">${SAVE_FAILED}</p>` : "");
  }
  // Concepts: grouped under their scales, a chip row to filter, at most `shown` notes drawn.
  // v = { notes (after search), groups, group (the chip), shown }.
  function conceptsMineHtml(v, u, o) {
    let left = v.shown;
    const parts = [];
    v.groups.forEach((g) => {
      if (v.group !== "all" && g.key !== v.group) return;
      const undoHere = u.undo && u.undo.group === g.key;
      if (left <= 0 && !undoHere) return;
      const items = g.notes.slice(0, Math.max(0, left));
      left -= items.length;
      parts.push(`<section class="ss-mgroup" aria-labelledby="${o.pre}G-${esc(g.key)}"><h3 class="ss-mgh" id="${o.pre}G-${esc(g.key)}">${esc(g.name)}</h3>` +
        listHtml(items, u, o, undoHere ? u.undo.index : null) + `</section>`);
    });
    // An Undo whose group has no other note keeps its place under its heading.
    if (u.undo && !v.groups.some((g) => g.key === u.undo.group)) {
      parts.push(`<section class="ss-mgroup"><h3 class="ss-mgh">${esc(u.undo.name)}</h3><ul class="ss-list ss-notes ss-mnotes">${undoHtml()}</ul></section>`);
    }
    const total = v.groups.filter((g) => v.group === "all" || g.key === v.group).reduce((a, g) => a + g.notes.length, 0);
    const rest = total - v.shown;
    return parts.join("") +
      (rest > 0 ? `<button type="button" class="nx-btn ss-more" data-ss-mine-page>Show ${Math.min(PAGE, rest)} more</button>` : "");
  }
  function chipsHtml(groups, group) {
    if (groups.length < 2) return "";
    return [{ key: "all", name: "All" }].concat(groups).map((g) =>
      `<button type="button" class="sp-lens ss-topic" data-ss-group="${esc(g.key)}" aria-pressed="${g.key === group}">${esc(g.name)}</button>`).join("");
  }

  // The actions, for either list. c = {
  //   root, store(): the player's MyNotes store, scale(): the note's scale or null,
  //   where(id): { group, name, index } of a note in the list as drawn (Undo's place),
  //   render(): draw the list again, announce(text): the component's live region,
  //   width(): the page width (a phone scrolls the editor into view),
  // }
  function mineControl(c) {
    const u = { editing: null, draft: "", topic: "", restored: false, all: false, undo: null, open: new Set(), rconfirm: null, ropen: new Set(), rall: new Set(), rundo: null };
    const doc = c.root.ownerDocument;
    const q = (sel) => c.root.querySelector(sel);
    const sel = (attr, v) => (v == null ? `[${attr}]` : `[${attr}="${typeof CSS !== "undefined" && CSS.escape ? CSS.escape(v) : v}"]`);
    function focus(attr, v, into) {
      const el = q(sel(attr, v));
      if (el) {
        el.focus({ preventScroll: true });
        if (into && typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "nearest" });
      }
      return !!el;
    }
    // A draft belongs to the new note on a scale (or a general one) or to one note's edit.
    const keyOf = (what) => (what === "new" ? "new:" + (c.scale() || "general") : "edit:" + what);
    function reset() {
      u.editing = null; u.draft = ""; u.topic = ""; u.restored = false; u.all = false; u.undo = null; u.open = new Set();
      u.rconfirm = null; u.ropen = new Set(); u.rall = new Set(); u.rundo = null;
    }
    function dropUndo() { u.undo = null; u.rundo = null; }
    // The editor's text and count are set on the element, never in the HTML,
    // so a redraw from the page (a new key, a chord) never moves the caret.
    function afterRender() {
      const ta = q("[data-ss-mine-text]");
      if (ta) {
        if (ta.value !== u.draft) ta.value = u.draft;
        sync(ta);
      }
      // "Show all" only where the text is clamped in fact.
      if (typeof c.root.querySelectorAll === "function") c.root.querySelectorAll(".ss-clamp").forEach((says) => {
        const b = says.parentNode && says.parentNode.querySelector("[data-ss-mine-expand]");
        if (b) b.hidden = says.scrollHeight <= says.clientHeight + 1;
      });
    }
    function sync(ta) {
      const mn = MN();
      const limit = mn ? mn.LIMIT : 2000;
      const len = ta.value.length;
      const count = q(".ss-count");
      if (count) {
        const show = len >= limit - COUNT_FROM;
        const text = show ? num(len) + " of " + num(limit) + (len >= limit ? ", the most a note holds" : "") : "";
        if (count.hidden !== !show) count.hidden = !show;
        if (count.textContent !== text) count.textContent = text;
      }
      const save = q("[data-ss-mine-save]");
      const off = !ta.value.trim();
      if (save && save.disabled !== off) save.disabled = off;
    }
    function open(what) {
      const store = c.store();
      if (!store) return;
      dropUndo();
      const note = what === "new" ? null : store.get(what);
      if (what !== "new" && !note) return;
      u.editing = what === "new" ? "new" : note.id;
      const d = store.draft(keyOf(u.editing));
      u.restored = !!d;
      u.draft = d ? d.text : note ? note.text : "";
      u.topic = d ? d.topic : note ? note.topic || "" : "";
      c.render();
      const ta = q("[data-ss-mine-text]");
      if (ta) {
        ta.focus({ preventScroll: true });
        ta.setSelectionRange(ta.value.length, ta.value.length);
      }
    }
    // A phone: the keyboard and the dock take the lower half; the editor comes into view above them.
    function phoneScroll(ta) {
      if (!(c.width() > 0 && c.width() <= NARROW)) return;
      const go = () => { if (doc.activeElement === ta && typeof ta.scrollIntoView === "function") ta.closest(".ss-editor").scrollIntoView({ block: "center" }); };
      go();
      later(go, 350);
    }
    // Cancel and Escape close the editor; the draft stays for the visit.
    function close() {
      const was = u.editing;
      u.editing = null; u.draft = ""; u.topic = ""; u.restored = false;
      c.render();
      if (was && was !== "new" && focus("data-ss-mine-edit", was)) return;
      focus("data-ss-mine-add");
    }
    function clear() {
      const store = c.store();
      if (!store || !u.editing) return;
      store.clearDraft(keyOf(u.editing));
      const note = u.editing === "new" ? null : store.get(u.editing);
      u.draft = note ? note.text : "";
      u.topic = note ? note.topic || "" : "";
      u.restored = false;
      c.render();
      const ta = q("[data-ss-mine-text]");
      if (ta) ta.focus({ preventScroll: true });
    }
    function save() {
      const store = c.store();
      const ta = q("[data-ss-mine-text]");
      if (!store || !ta) return;
      const text = ta.value;
      if (!text.trim()) return;
      const topicEl = q("[data-ss-mine-topic]");
      const topic = topicEl ? topicEl.value || null : null;
      const was = u.editing;
      const r = was === "new" ? store.add({ text, scale: c.scale(), topic }) : store.update(was, text, topicEl ? { topic } : null);
      if (!r.ok) {
        if (r.error === "cap") { u.editing = null; u.draft = ""; c.render(); c.announce("You have the most notes this device keeps."); }
        return;
      }
      store.clearDraft(keyOf(was));
      // A draft made for the old text folds away under its "earlier version" line.
      if (r.note.research && r.note.research.stale) { u.ropen.delete(r.note.id); u.rall.delete(r.note.id); }
      const list = Array.from(c.scale() ? store.forScale(c.scale()) : store.list());
      if (list.findIndex((n) => n.id === r.note.id) >= VISIBLE_NOTES) u.all = true;
      u.editing = null; u.draft = ""; u.topic = ""; u.restored = false;
      c.render();
      if (was === "new") focus("data-ss-mine-add") || focus("data-ss-mine-edit", r.note.id);
      else focus("data-ss-mine-edit", r.note.id);
      c.announce(r.saved ? "Note saved" : SAVE_FAILED);
    }
    function del(id) {
      const store = c.store();
      if (!store) return;
      const at = c.where(id);
      const note = store.remove(id);
      if (!note) return;
      store.clearDraft("edit:" + id);
      u.editing = null; u.draft = ""; u.restored = false;
      u.undo = Object.assign({ note }, at);
      c.render();
      focus("data-ss-mine-undo");
      c.announce("Note deleted. Undo available.");
    }
    function undo() {
      const store = c.store();
      const was = u.undo;
      if (!store || !was) return;
      u.undo = null;
      const r = store.restore(was.note);
      c.render();
      if (r.ok) { focus("data-ss-mine-edit", r.note.id); c.announce(r.saved ? "Note restored" : SAVE_FAILED); }
      else focus("data-ss-mine-add");
    }
    function pin(id) {
      const store = c.store();
      dropUndo();
      const r = store ? store.pin(id) : null;
      if (!r || !r.ok) return;
      c.render();
      // The note moves; its Pin button keeps the focus and comes into view.
      focus("data-ss-mine-pin", id, true);
      c.announce(!r.saved ? SAVE_FAILED : r.note.pinned ? "Pinned" : "Unpinned");
    }
    // Research: the confirm, Send, Stop, the draft, Remove and Undo, a failure (js/note-research.js runs it).
    function researchFocus(id) {
      return focus("data-ss-r-open", id) || focus("data-ss-r-again", id) || focus("data-ss-mine-edit", id);
    }
    function send(id) {
      const nr = NR();
      const store = c.store();
      u.rconfirm = null;
      const note = store ? store.get(id) : null;
      if (nr) nr.clear(id);
      const started = !!(nr && note && nr.start(store, note));
      c.render();
      if (started) { focus("data-ss-r-stop", id); c.announce("Research started"); } else researchFocus(id);
    }
    function onResearch(hit) {
      const nr = NR();
      const store = c.store();
      let el;
      const idOf = (attr) => el.getAttribute(attr);
      if ((el = hit("data-ss-r-open") || hit("data-ss-r-again"))) {
        const id = idOf(el.hasAttribute("data-ss-r-open") ? "data-ss-r-open" : "data-ss-r-again");
        if (!nr || !nr.ready()) return true;
        dropUndo();
        nr.clear(id);
        u.rconfirm = id;
        c.render();
        focus("data-ss-r-send", id);
        return true;
      }
      if ((el = hit("data-ss-r-cancel"))) { const id = idOf("data-ss-r-cancel"); u.rconfirm = null; c.render(); researchFocus(id); return true; }
      if ((el = hit("data-ss-r-send"))) { send(idOf("data-ss-r-send")); return true; }
      if ((el = hit("data-ss-r-stop"))) { if (nr) nr.stop(idOf("data-ss-r-stop")); return true; }
      // Try again sends the same text straight away; a note changed since goes back through the confirm.
      if ((el = hit("data-ss-r-retry"))) {
        const id = idOf("data-ss-r-retry");
        const st = runOf(id);
        const note = store ? store.get(id) : null;
        dropUndo();
        if (note && st && st.error && st.error.sent === note.text) { send(id); return true; }
        if (nr) nr.clear(id);
        u.rconfirm = id;
        c.render();
        focus("data-ss-r-send", id);
        return true;
      }
      if ((el = hit("data-ss-r-close"))) { const id = idOf("data-ss-r-close"); if (nr) { nr.clear(id); nr.clearStatus(id); } c.render(); researchFocus(id); return true; }
      if ((el = hit("data-ss-r-remove"))) {
        const id = idOf("data-ss-r-remove");
        const before = store ? store.get(id) : null;
        dropUndo();
        const r = store ? store.clearResearch(id) : null;
        if (nr) { nr.clear(id); nr.clearStatus(id); }
        if (r && r.ok && before && before.research) u.rundo = { id, research: before.research };
        u.ropen.delete(id);
        c.render();
        if (!focus("data-ss-r-undo", id)) researchFocus(id);
        if (r && r.ok) c.announce(r.saved ? "AI draft removed. Undo available." : SAVE_FAILED);
        return true;
      }
      if ((el = hit("data-ss-r-undo"))) {
        const id = idOf("data-ss-r-undo");
        const was = u.rundo;
        u.rundo = null;
        const r = store && was && was.id === id ? store.setResearch(id, was.research) : null;
        c.render();
        if (r && r.ok) { focus("data-ss-r-toggle", id); c.announce(r.saved ? "AI draft restored" : SAVE_FAILED); } else researchFocus(id);
        return true;
      }
      if ((el = hit("data-ss-r-toggle"))) {
        const id = idOf("data-ss-r-toggle");
        if (u.ropen.has(id)) { u.ropen.delete(id); u.rall.delete(id); } else { u.ropen.add(id); if (nr) nr.clearStatus(id); }
        c.render();
        focus("data-ss-r-toggle", id);
        return true;
      }
      if ((el = hit("data-ss-r-more"))) {
        const id = idOf("data-ss-r-more");
        if (u.rall.has(id)) u.rall.delete(id); else u.rall.add(id);
        c.render();
        focus("data-ss-r-more", id);
        return true;
      }
      return false;
    }
    // The note an action belongs to: a failure box does not outlast the next action on its note.
    const NOTE_ACTIONS = ["data-ss-mine-edit", "data-ss-mine-pin", "data-ss-mine-del", "data-ss-mine-expand", "data-ss-r-open", "data-ss-r-again", "data-ss-r-remove", "data-ss-r-toggle", "data-ss-r-more"];
    function clearFailure(hit) {
      const nr = NR();
      if (!nr) return;
      for (const attr of NOTE_ACTIONS) {
        const el = hit(attr);
        if (!el) continue;
        const id = el.getAttribute(attr);
        const st = runOf(id);
        if (st && st.error && !st.error.kept) { nr.clear(id); nr.clearStatus(id); }
        return;
      }
    }
    // A run ended and the view was drawn again. When the focus was on its Stop
    // button: a draft takes it on its Hide or Show, a failure on Try again or Close.
    function landed(id, onStop) {
      if (!id || !onStop || q(sel("data-ss-r-stop", id))) return;
      focus("data-ss-r-retry", id) || focus("data-ss-r-close", id) || focus("data-ss-r-toggle", id) || researchFocus(id);
    }
    // The title's "Research ready": that note's draft opens and comes into view.
    function follow(id) {
      const nr = NR();
      const store = c.store();
      const note = store ? store.get(id) : null;
      if (nr) nr.clearStatus(id);
      if (!note) { c.render(); return false; }
      if (note.research) u.ropen.add(id);
      u.all = true;
      c.render();
      const target = q(sel("data-ss-r-retry", id)) || q(sel("data-ss-r-close", id)) || q(sel("data-ss-r-toggle", id)) || q(sel("data-ss-mine-edit", id));
      if (!target) return false;
      const li = target.closest("li") || target;
      if (typeof li.scrollIntoView === "function") li.scrollIntoView({ block: "start" });
      target.focus({ preventScroll: true });
      return true;
    }
    // -> true when the click was the notes'.
    function onClick(t) {
      const hit = (attr) => t.closest(`[${attr}]`);
      clearFailure(hit);
      if (onResearch(hit)) return true;
      let el;
      if (hit("data-ss-mine-add")) { open("new"); return true; }
      if ((el = hit("data-ss-mine-edit"))) { open(el.getAttribute("data-ss-mine-edit")); return true; }
      if ((el = hit("data-ss-mine-pin"))) { pin(el.getAttribute("data-ss-mine-pin")); return true; }
      if ((el = hit("data-ss-mine-del"))) { del(el.getAttribute("data-ss-mine-del")); return true; }
      if (hit("data-ss-mine-undo")) { undo(); return true; }
      if (hit("data-ss-mine-save")) { save(); return true; }
      if (hit("data-ss-mine-cancel")) { close(); return true; }
      if (hit("data-ss-mine-clear")) { clear(); return true; }
      if ((el = hit("data-ss-mine-expand"))) {
        const id = el.getAttribute("data-ss-mine-expand");
        if (u.open.has(id)) u.open.delete(id); else u.open.add(id);
        c.render();
        focus("data-ss-mine-expand", id);
        return true;
      }
      if (hit("data-ss-mine-more")) { u.all = !u.all; dropUndo(); c.render(); focus("data-ss-mine-more"); return true; }
      return false;
    }
    // Enter is a new line; Cmd or Ctrl with Enter saves; Escape closes. Not while an IME composes.
    function onKey(event) {
      const t = event.target;
      if (!t || !t.closest || !t.closest("[data-ss-mine-editor]")) return false;
      if (event.isComposing || event.keyCode === 229) return false;
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); return true; }
      if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); event.stopPropagation(); save(); return true; }
      return false;
    }
    function keep() {
      const store = c.store();
      if (!store || !u.editing) return;
      const note = u.editing === "new" ? null : store.get(u.editing);
      const same = note ? u.draft === note.text && (u.topic || "") === (note.topic || "") : !u.draft.trim();
      if (same) store.clearDraft(keyOf(u.editing));
      else store.setDraft(keyOf(u.editing), { text: u.draft, topic: u.topic });
    }
    function onInput(event) {
      const t = event.target;
      if (t && t.hasAttribute && t.hasAttribute("data-ss-mine-text")) { u.draft = t.value; sync(t); keep(); return true; }
      if (t && t.hasAttribute && t.hasAttribute("data-ss-mine-topic")) { u.topic = t.value; keep(); return true; }
      return false;
    }
    function onFocus(event) {
      const t = event.target;
      if (t && t.hasAttribute && t.hasAttribute("data-ss-mine-text")) phoneScroll(t);
    }
    return { ui: u, reset, dropUndo, afterRender, onClick, onKey, onInput, onFocus, open, landed, follow };
  }

  // The research links outside the notes' own actions: "Open the Coach page" in a
  // failure, and the title's "Research ready". -> true when the click was one of them.
  function researchLink(event, t, show, mine) {
    const coach = t.closest("[data-ss-r-coach]");
    if (coach) {
      event.preventDefault();
      const nav = coach.ownerDocument.querySelector('[data-nav="coach"]');
      if (nav) nav.click();
      return true;
    }
    const link = t.closest("[data-ss-r-follow]");
    if (!link) return false;
    event.preventDefault();
    const id = link.getAttribute("data-ss-r-follow");
    show(id);
    mine.follow(id);
    return true;
  }

  // ============================ the sheet (DOM) =================================
  // opts = {
  //   root: the section element (the last block on the page),
  //   id: prefix for element ids,
  //   current(): { id (library id or ""), rootPc, acc, name, offsets } or null,
  //   extra(): more for sheetModel ({ tunes, notes, sources, link }), or omit,
  //   stored(): the player's open or closed choice (true, false or null),
  //   store(open): keep it,
  //   go(to): move the page's key and scale (a move), now(): where the page is,
  //   moved(): the page draws its "Moves to" chips again after a move from here,
  //   openTopic(topic): Concepts on that topic (the link in the teachers' band),
  //   chordChips(chords): the host's HTML for a note's chords (the Chords page
  //     passes its own chips; their clicks are the page's, not the sheet's),
  // }
  function create(opts) {
    const o = opts || {};
    const root = o.root;
    const pre = o.id || "ss";
    const doc = root.ownerDocument;
    let html = null;
    let model = null;
    let scaleKey = "";
    // shown: opened by the page's About button, for this visit only.
    const ui = { allNotes: false, shown: false, chips: typeof o.chordChips === "function" ? o.chordChips : null, mine: null, mineStore: null };

    const width = () => (doc.documentElement && doc.documentElement.clientWidth) || global.innerWidth || 0;
    const isOpen = () => ui.shown || openNow(o.stored ? o.stored() : null, width());
    // The player's notes: the current player's store (js/app.js switches it with the player).
    const notesStore = () => (MN() && typeof MN().current === "function" ? MN().current() : null);
    let live = null;
    // The sheet's live region sits just after it, so a redraw never removes what it is saying.
    if (typeof root.insertAdjacentHTML === "function") {
      root.insertAdjacentHTML("afterend", `<p class="visually-hidden ss-live" ${LIVE}></p>`);
      live = root.nextElementSibling;
    }
    function announce(text) {
      if (!live) return;
      // The same words twice are still said twice.
      live.textContent = live.textContent === text ? text + "\u00a0" : text;
    }
    const mineNow = () => (model ? model.sections.find((s) => s.id === "mine") || null : null);
    const mine = mineControl({
      root, width,
      store: notesStore,
      scale: () => (mineNow() ? mineNow().scale : null),
      where: (id) => ({ index: Math.max(0, (mineNow() ? mineNow().notes : []).findIndex((n) => n.id === id)) }),
      render: () => { holdScroll(doc); html = null; update(); },
      announce
    });
    ui.mine = mine.ui;
    let mineKey = "";
    // Another tab changed the notes: draw again (an open editor keeps its draft).
    if (typeof global.addEventListener === "function") global.addEventListener("dromos:my-notes", () => { if (html) { html = null; if (root.offsetParent !== null) update(); } });
    // A research run changed (or the service answered): draw again; say how a run on a note here ended.
    // A draft that lands opens, until the sheet is drawn for another scale or the page is left.
    if (typeof global.addEventListener === "function") global.addEventListener("dromos:research", (event) => {
      const d = event.detail || {};
      if (!html) return;
      const here = !d.id || (mineNow() && mineNow().notes.some((n) => n.id === d.id));
      if (!here) return;
      const a = doc.activeElement;
      const wasIn = !!(a && root.contains(a) && a.hasAttribute("data-ss-r-stop"));
      if (d.outcome === "saved") {
        const store = notesStore();
        const n = store ? store.get(d.id) : null;
        if (n && n.research && !n.research.stale) mine.ui.ropen.add(d.id);
        else mine.ui.ropen.delete(d.id);
      }
      // The player waited at the note: the title's status has nothing to add.
      if (wasIn && NR()) NR().clearStatus(d.id);
      html = null;
      // A page not on screen draws when it is shown again.
      if (root.offsetParent === null) return;
      update();
      mine.landed(d.id, wasIn);
      if (d.message && root.offsetParent !== null && /^(saved|stopped|failed)$/.test(d.outcome)) announce(d.message);
    });

    // Drawn again only when what it shows changes.
    function update() {
      // Is research set up? Asked once a visit; the answer draws the sheet again.
      if (NR()) NR().available();
      const cur = o.current ? o.current() : null;
      const k = cur ? [cur.id || "", cur.rootPc, cur.acc, (cur.offsets || []).join(".")].join("|") : "";
      const store = notesStore();
      if (k !== scaleKey) { scaleKey = k; ui.allNotes = false; }
      // Another scale (not another key), another player: the notes' editor closes
      // (its draft waits in the store), Undo and Show more start again.
      const mk = (mineScale(cur) || "") + "|" + (store ? store.key : "");
      if (mk !== mineKey || store !== ui.mineStore) { mineKey = mk; ui.mineStore = store; mine.reset(); }
      model = sheetModel(cur, Object.assign({}, o.extra ? o.extra() : null, { mine: store }));
      const open = isOpen();
      if (!model.sections.length) {
        if (html !== "") { root.hidden = true; root.innerHTML = ""; html = ""; }
        return model;
      }
      // A phone, closed: the count of the player's notes after the title.
      const mineSec = model.sections.find((s) => s.id === "mine");
      const count = !open && mineSec && mineSec.notes.length && width() > 0 && width() <= NARROW ? " · " + countText(mineSec.notes.length) : "";
      // (the title reads "About D Nikriz · My notes (2)")
      const status = mineSec ? researchStatusHtml((id) => mineSec.notes.some((n) => n.id === id)) : "";
      const next = `<div class="ss-headrow"><h3 class="ss-head"><button type="button" class="ss-toggle" id="${pre}Toggle" data-ss-toggle aria-expanded="${open}" aria-controls="${pre}Body"><span class="ss-title">${esc(model.title + count)}</span></button></h3>${status}</div>` +
        `<div class="ss-body" id="${pre}Body"${open ? "" : " hidden"}>${open ? bodyHtml(model, pre, ui) : ""}</div>`;
      root.hidden = false;
      if (next === html) return model;
      const focus = focused();
      html = next;
      root.innerHTML = next;
      mine.afterRender();
      restore(focus);
      return model;
    }
    function focused() {
      const a = doc.activeElement;
      if (!a || !root.contains(a)) return null;
      for (const attr of ["data-ss-toggle", "data-ss-more", "data-ss-flow", "data-ss-topic-link"].concat(MINE_ATTRS)) if (a.hasAttribute(attr)) return [attr, a.getAttribute(attr)];
      // A host's control (the Chords page's chips): its first data attribute and value.
      const own = Array.from(a.attributes || []).find((x) => /^data-/.test(x.name));
      return own ? [own.name, own.value] : ["data-ss-toggle", ""];
    }
    function restore(k) {
      if (!k) return;
      const sel = k[1] ? `[${k[0]}="${typeof CSS !== "undefined" && CSS.escape ? CSS.escape(k[1]) : k[1]}"]` : `[${k[0]}]`;
      const next = root.querySelector(sel) || root.querySelector("[data-ss-toggle]");
      if (next) next.focus({ preventScroll: true });
    }
    // The sheet's own toggle: the player's choice, kept.
    function setOpen(open) {
      ui.shown = false;
      if (o.store) o.store(!!open);
      update();
    }
    // The page's About button: the sheet opens for this visit (the player's
    // choice stays as it was), comes into view, and its heading takes focus.
    function reveal() {
      if (!isOpen()) ui.shown = true;
      html = null;
      update();
      if (root.hidden) return;
      const toggle = root.querySelector("[data-ss-toggle]");
      if (typeof root.scrollIntoView === "function") root.scrollIntoView({ block: "start" });
      if (toggle) toggle.focus({ preventScroll: true });
    }
    // A move from inside the sheet: the sheet stays where it was on screen.
    function keepPlace(fn) {
      const before = root.getBoundingClientRect().top;
      fn();
      if (!root.isConnected || root.hidden) return;
      const after = root.getBoundingClientRect().top;
      if (Math.abs(after - before) > 1) global.scrollBy(0, after - before);
      const t = root.querySelector("[data-ss-toggle]");
      if (t) t.focus({ preventScroll: true });
    }
    root.addEventListener("click", (event) => {
      const t = event.target;
      if (!t || !t.closest) return;
      if (t.closest("[data-ss-toggle]")) { setOpen(!isOpen()); return; }
      if (researchLink(event, t, () => { if (!isOpen()) ui.shown = true; }, mine)) return;
      if (mine.onClick(t)) return;
      if (t.closest("[data-ss-more]")) { ui.allNotes = !ui.allNotes; html = null; update(); return; }
      const link = t.closest("[data-ss-topic-link]");
      if (link && o.openTopic) { event.preventDefault(); o.openTopic(link.getAttribute("data-ss-topic-link")); return; }
      const flow = t.closest("[data-ss-flow]");
      if (flow && model) {
        const moves = model.sections.find((s) => s.id === "moves");
        const row = moves ? moves.rows[Number(flow.getAttribute("data-ss-flow"))] : null;
        const cur = o.current ? o.current() : null;
        if (!row || !cur || !SP()) return;
        keepPlace(() => {
          SP().travel(row.flow, cur, o.go, o.now || o.current);
          if (o.moved) o.moved();
        });
      }
    });
    root.addEventListener("keydown", (event) => { mine.onKey(event); });
    root.addEventListener("input", (event) => { mine.onInput(event); });
    root.addEventListener("change", (event) => { mine.onInput(event); });
    root.addEventListener("focusin", (event) => { mine.onFocus(event); });
    // The page's Note button: the sheet opens for this visit (the choice is not
    // kept), My notes comes to the top of the view, and a new note's editor takes focus.
    function note() {
      if (!isOpen()) ui.shown = true;
      html = null;
      update();
      if (root.hidden || !mineNow()) return false;
      if (mine.ui.editing !== "new") mine.open("new");
      const sec = root.querySelector(".ss-sec-mine");
      if (sec && typeof sec.scrollIntoView === "function") sec.scrollIntoView({ block: "start" });
      const ta = root.querySelector("[data-ss-mine-text]");
      if (ta) ta.focus({ preventScroll: true });
      return true;
    }
    // The page is left: an Undo does not wait for the next visit, and open drafts close.
    function leave() {
      if (!mine.ui.undo && !mine.ui.rundo && !mine.ui.ropen.size) return;
      mine.dropUndo();
      mine.ui.ropen.clear();
      mine.ui.rall.clear();
      html = null;
      update();
    }
    return { update, reveal, note, leave, isOpen, setOpen, hasNotes: () => !!mineNow(), model: () => model };
  }

  // ======================= the Concepts section (DOM) ============================
  // opts = {
  //   root,
  //   openScale(id): the Fretboard on that scale (a library id or a saved board's), in the current key,
  //   nameOf(id): a note's scale as the player knows it ("Nikriz"), "" when it is gone,
  // }.
  // Two views behind one switch: the teachers' notes (topics, search) and the
  // player's own notes (grouped by scale, search, a general note, export, import).
  // What it holds (the view, the topic, the query) belongs to one player: setProfile clears it.
  const INTRO = {
    teachers: "What named teachers say, with the page it comes from. These are their words in summary, not the app's advice.",
    mine: "Your own notes. They stay on this device. Export them to keep a copy."
  };
  const SEARCH = {
    teachers: { label: "Search what the teachers say, by words, a teacher or a dromos", hint: "Search words, a teacher or a dromos" },
    mine: { label: "Search your notes", hint: "Search your notes" }
  };
  const FILE_MAX = 2 * 1024 * 1024;
  const SEARCH_WAIT = 120;
  // The player's notes as Concepts shows them: all, or those the search finds.
  // -> { notes, message, clear, total, searching }.
  function mineView(store, query) {
    const all = store ? Array.from(store.list()) : [];
    const q = String(query == null ? "" : query).trim();
    if (!store || q.length < SEARCH_MIN) return { notes: all, message: q.length && all.length ? "Type two letters to search." : "", clear: false, total: all.length, searching: false };
    const notes = Array.from(store.search(q));
    return { notes, message: notes.length ? "" : "No notes match.", clear: !notes.length, total: all.length, searching: true };
  }
  // "dromos-notes-2026-12-11.txt", the device's date.
  function exportName(date) {
    const d = date || new Date();
    const p = (n) => String(n).padStart(2, "0");
    return "dromos-notes-" + d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + ".txt";
  }
  function teachers(opts) {
    const o = opts || {};
    const root = o.root;
    const doc = root.ownerDocument;
    const state = { profile: null, topic: "", query: "", mode: "teachers", group: "all", shown: PAGE };
    let built = false;
    let listHtml = null;
    let mineHtml = null;
    let chipHtml = null;
    let wait = 0;
    let view = null;   // the My notes view as last drawn (groups, for Undo's place)
    // A message the notes' actions leave in the status line (an import's result), until the next search.
    let said = { text: "", shown: false };
    const notesStore = () => (MN() && typeof MN().current === "function" ? MN().current() : null);
    const nameOf = (id) => (typeof o.nameOf === "function" ? o.nameOf(id) : scaleName(id));
    const q = (sel) => root.querySelector(sel);

    function announce(text, shown) {
      said = { text, shown: !!shown };
      const status = q(".ss-status");
      if (!status) return;
      status.textContent = status.textContent === text ? text + " " : text;
      status.classList.toggle("visually-hidden", !shown);
    }
    const mine = mineControl({
      root,
      width: () => (doc.documentElement && doc.documentElement.clientWidth) || global.innerWidth || 0,
      store: notesStore,
      scale: () => null,
      where: (id) => {
        const g = view ? view.groups.find((x) => x.notes.some((n) => n.id === id)) : null;
        return g ? { group: g.key, name: g.name, index: g.notes.findIndex((n) => n.id === id) } : { group: "", name: "", index: 0 };
      },
      render: () => { holdScroll(doc); mineHtml = null; render(); },
      announce: (text) => announce(text, /^Could not|^You have/.test(text))
    });

    // A chip row scrolls sideways on a phone: a fade marks each clipped edge.
    function edges() {
      root.querySelectorAll(".ss-topics").forEach((row) => {
        if (row.hidden) return;
        const max = row.scrollWidth - row.clientWidth;
        const left = max > 1 && row.scrollLeft > 1, right = max > 1 && row.scrollLeft < max - 1;
        const v = (left ? "l" : "") + (right ? "r" : "");
        if (row.getAttribute("data-ss-fade") !== v) row.setAttribute("data-ss-fade", v);
      });
    }
    function build() {
      if (built) return;
      built = true;
      root.innerHTML = '<div class="ss-headrow ss-chrow"><h2 class="ss-ch" id="conceptTeachersTitle">What the teachers say</h2><span class="ss-rslot"></span></div>' +
        '<div class="nx-seg ss-switch" role="group" aria-label="Whose notes">' +
        '<button type="button" data-ss-mode="teachers" aria-pressed="true">Teachers</button>' +
        '<button type="button" data-ss-mode="mine" aria-pressed="false">My notes</button></div>' +
        `<p class="ss-intro">${esc(INTRO.teachers)}</p>` +
        `<label for="conceptTeachersSearch" class="visually-hidden">${esc(SEARCH.teachers.label)}</label>` +
        `<input type="search" id="conceptTeachersSearch" class="ss-search" autocomplete="off" spellcheck="false" placeholder="${esc(SEARCH.teachers.hint)}" />` +
        '<div class="ss-madd-slot" hidden></div>' +
        `<div class="ss-topics ss-tchips" role="group" aria-label="Topics" data-ss-fade="">${topics().map((t) =>
          `<button type="button" class="sp-lens ss-topic" data-ss-topic="${esc(t.id)}" aria-pressed="false">${esc(t.label)}</button>`).join("")}</div>` +
        '<div class="ss-topics ss-gchips" role="group" aria-label="Scales" data-ss-fade="" hidden></div>' +
        `<div class="ss-statusrow"><p class="ss-status" ${LIVE}></p><button type="button" class="nx-btn ss-clear" data-ss-clear hidden>Clear search</button></div>` +
        '<ul class="ss-list ss-notes ss-cnotes"></ul>' +
        '<div class="ss-mine" hidden><div class="ss-mbody"></div>' +
        '<div class="ss-io"><button type="button" class="nx-btn ss-iobtn" data-ss-export>Export my notes</button>' +
        '<button type="button" class="nx-btn ss-iobtn" data-ss-import>Import notes</button>' +
        '<input type="file" class="visually-hidden" data-ss-file accept=".txt,.json,text/plain,application/json" tabindex="-1" aria-hidden="true" /></div></div>';
      const input = q(".ss-search");
      input.addEventListener("input", (event) => {
        state.query = event.target.value;
        said = { text: "", shown: false };
        state.shown = PAGE;
        // My notes: one redraw when the typing pauses.
        if (state.mode === "mine") { cancel(wait); wait = later(render, SEARCH_WAIT); } else render();
      });
      root.querySelectorAll(".ss-topics").forEach((row) => row.addEventListener("scroll", edges, { passive: true }));
      if (typeof global.addEventListener === "function") {
        global.addEventListener("resize", edges, { passive: true });
        // Another tab changed the notes: draw again (an open editor keeps its draft).
        global.addEventListener("dromos:my-notes", () => { if (built && state.mode === "mine") { mineHtml = null; chipHtml = null; render(); } });
        global.addEventListener("dromos:research", (event) => {
          const d = event.detail || {};
          if (!built) return;
          const store = notesStore();
          if (d.id && !(store && store.get(d.id))) return;
          if (state.mode !== "mine") { renderStatus(); return; }
          const a = doc.activeElement;
          const wasIn = !!(a && root.contains(a) && a.hasAttribute("data-ss-r-stop"));
          if (d.outcome === "saved") {
            const n = store ? store.get(d.id) : null;
            if (n && n.research && !n.research.stale) mine.ui.ropen.add(d.id);
            else mine.ui.ropen.delete(d.id);
          }
          if (wasIn && NR()) NR().clearStatus(d.id);
          mineHtml = null;
          render();
          mine.landed(d.id, wasIn);
          if (d.message && root.offsetParent !== null && /^(saved|stopped|failed)$/.test(d.outcome)) announce(d.message, false);
        });
      }
      root.addEventListener("keydown", (event) => { mine.onKey(event); });
      root.addEventListener("input", (event) => { mine.onInput(event); });
      root.addEventListener("change", (event) => {
        if (mine.onInput(event)) return;
        if (event.target && event.target.hasAttribute && event.target.hasAttribute("data-ss-file")) readFile(event.target);
      });
      root.addEventListener("focusin", (event) => { mine.onFocus(event); });
      root.addEventListener("click", (event) => {
        const t = event.target;
        if (!t || !t.closest) return;
        const mode = t.closest("[data-ss-mode]");
        if (mode) { setMode(mode.getAttribute("data-ss-mode"), true); return; }
        if (researchLink(event, t, reach, mine)) return;
        if (state.mode === "mine" && mine.onClick(t)) return;
        const group = t.closest("[data-ss-group]");
        if (group) {
          state.group = group.getAttribute("data-ss-group");
          state.shown = PAGE;
          mine.dropUndo();
          mineHtml = null;
          render();
          const b = q(`[data-ss-group="${typeof CSS !== "undefined" && CSS.escape ? CSS.escape(state.group) : state.group}"]`);
          if (b) b.focus({ preventScroll: true });
          return;
        }
        if (t.closest("[data-ss-mine-page]")) { state.shown += PAGE; mineHtml = null; render(); return; }
        if (t.closest("[data-ss-export]")) { exportNotes(); return; }
        if (t.closest("[data-ss-import]")) { const f = q("[data-ss-file]"); if (f) { f.value = ""; f.click(); } return; }
        const topic = t.closest("[data-ss-topic]");
        if (topic) {
          state.topic = topic.getAttribute("data-ss-topic");
          // A topic replaces a search: the box empties.
          if (state.query) { state.query = ""; input.value = ""; }
          render();
          return;
        }
        if (t.closest("[data-ss-clear]")) {
          state.query = "";
          input.value = "";
          said = { text: "", shown: false };
          state.shown = PAGE;
          render();
          input.focus();
          return;
        }
        const scale = t.closest("[data-ss-scale]");
        if (scale) { event.preventDefault(); if (o.openScale) o.openScale(scale.getAttribute("data-ss-scale")); }
      });
    }
    // The switch: the player's choice is kept with their notes (keep = false: for this visit only).
    function setMode(mode, keep) {
      const next = mode === "mine" ? "mine" : "teachers";
      const store = notesStore();
      if (keep && store && store.getPref("concepts") !== next) store.setPref("concepts", next);
      if (next === state.mode) return;
      state.mode = next;
      state.query = "";
      state.group = "all";
      state.shown = PAGE;
      said = { text: "", shown: false };
      mine.reset();
      if (built) q(".ss-search").value = "";
      render();
    }
    function exportNotes() {
      const store = notesStore();
      if (!store || typeof Blob === "undefined" || !global.URL || !URL.createObjectURL) return;
      const text = store.exportText(nameOf);
      const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
      const a = doc.createElement("a");
      a.href = url;
      a.download = exportName(new Date());
      a.hidden = true;
      doc.body.appendChild(a);
      a.click();
      a.remove();
      later(() => URL.revokeObjectURL(url), 1000);
    }
    function readFile(input) {
      const file = input.files && input.files[0];
      const store = notesStore();
      if (!file || !store) return;
      const done = (text) => {
        // A scale this app does not have here comes in as General.
        const r = text == null ? { error: "bad" } : store.importFile(text, (id) => !!nameOf(id));
        mine.reset();
        mineHtml = null;
        chipHtml = null;
        render();
        announce(importText(r) + (r && !r.error && store.failed() ? " " + SAVE_FAILED : ""), true);
        const b = q("[data-ss-import]");
        if (b) b.focus({ preventScroll: true });
      };
      // Too big to be an export: refused before it is read.
      if (file.size > FILE_MAX) { done(null); return; }
      file.text().then(done, () => done(null));
    }
    function renderMine() {
      const store = notesStore();
      const v = mineView(store, state.query);
      const groups = mineGroups(v.notes, nameOf);
      const all = mineGroups(store ? store.list() : [], nameOf);
      if (state.group !== "all" && !all.some((g) => g.key === state.group)) state.group = "all";
      view = { groups };
      const o2 = { pre: "concept", concept: true, nameOf, topics: topics(), total: v.total, full: !!(store && store.full()), failed: !!(store && store.failed()) };
      // Add a note sits under the search box; the editor opens in its place.
      const add = addHtml(mine.ui, o2) + (o2.failed ? `<p class="ss-text ss-mmsg">${SAVE_FAILED}</p>` : "");
      const slot = q(".ss-madd-slot");
      const empty = !v.total && !mine.ui.undo && mine.ui.editing !== "new" ? `<p class="ss-text ss-mempty">No notes yet. Add one here or on any scale's sheet.</p>` : "";
      const next = add + "\u0000" + empty + conceptsMineHtml({ groups, group: state.group, shown: state.shown }, mine.ui, o2);
      if (next !== mineHtml) {
        mineHtml = next;
        slot.innerHTML = add;
        q(".ss-mbody").innerHTML = empty + conceptsMineHtml({ groups, group: state.group, shown: state.shown }, mine.ui, o2);
        mine.afterRender();
      }
      const chips = chipsHtml(all, state.group);
      const row = q(".ss-gchips");
      if (chips !== chipHtml) { chipHtml = chips; row.innerHTML = chips; }
      row.hidden = !chips;
      // Export and Import wait while a search is on.
      q(".ss-io").hidden = !!state.query.trim();
      return v;
    }
    // "Research ready" was followed: My notes, all scales, no search, and enough shown to reach the note.
    function reach(id) {
      if (state.mode !== "mine") setMode("mine", false);
      state.group = "all";
      if (state.query) { state.query = ""; q(".ss-search").value = ""; }
      const store = notesStore();
      let i = 0, at = -1;
      mineGroups(store ? store.list() : [], nameOf).forEach((g) => g.notes.forEach((n) => { if (n.id === id) at = i; i++; }));
      state.shown = Math.max(state.shown, Math.ceil((at + 1) / PAGE) * PAGE);
      mineHtml = null;
    }
    // Next to the title: the latest run's status, when its note is one of the player's.
    let statusHtml = null;
    function renderStatus() {
      const store = notesStore();
      const next = researchStatusHtml((id) => !!(store && store.get(id)));
      if (next === statusHtml) return;
      statusHtml = next;
      q(".ss-rslot").innerHTML = next;
    }
    function render() {
      build();
      cancel(wait);
      if (NR()) NR().available();
      renderStatus();
      const isMine = state.mode === "mine";
      const store = notesStore();
      const n = store ? store.count() : 0;
      const title = q(".ss-ch");
      const t = isMine ? "My notes" + (n ? " (" + n + ")" : "") : "What the teachers say";
      if (title.textContent !== t) title.textContent = t;
      root.querySelectorAll("[data-ss-mode]").forEach((b) => {
        const on = String(b.getAttribute("data-ss-mode") === state.mode);
        if (b.getAttribute("aria-pressed") !== on) b.setAttribute("aria-pressed", on);
      });
      const intro = q(".ss-intro");
      if (intro.textContent !== INTRO[state.mode]) intro.textContent = INTRO[state.mode];
      const input = q(".ss-search");
      const label = q('label[for="conceptTeachersSearch"]');
      if (label.textContent !== SEARCH[state.mode].label) { label.textContent = SEARCH[state.mode].label; input.placeholder = SEARCH[state.mode].hint; }
      if (input.value !== state.query && doc.activeElement !== input) input.value = state.query;
      q(".ss-tchips").hidden = isMine;
      q(".ss-mine").hidden = !isMine;
      q(".ss-madd-slot").hidden = !isMine;
      if (!isMine) q(".ss-gchips").hidden = true;
      const list = q(".ss-cnotes");
      let v;
      if (isMine) {
        v = renderMine();
        list.hidden = true;
        // The search's folded text, made while the page is idle.
        if (store && typeof store.warm === "function") later(() => store.warm(), 200);
      } else {
        v = conceptsView(state.query, state.topic);
        state.topic = v.topic;
        root.querySelectorAll("[data-ss-topic]").forEach((b) => {
          const on = String(b.getAttribute("data-ss-topic") === v.topic && v.mode === "topic");
          if (b.getAttribute("aria-pressed") !== on) b.setAttribute("aria-pressed", on);
        });
        const next = v.notes.map((m) => noteHtml(m, { cite: "full", onNeck: true })).join("");
        if (next !== listHtml) { listHtml = next; list.innerHTML = next; }
        list.hidden = !v.notes.length;
      }
      // The live region is always there; it speaks the count while searching
      // (out of sight), shows the hint or the empty message, or an import's result.
      const status = q(".ss-status");
      const searching = isMine ? v.searching : v.mode === "search";
      let say = v.message || (searching ? v.notes.length + (v.notes.length === 1 ? " note matches" : " notes match") : "");
      let shown = !!v.message;
      if (!v.message && said.text && said.shown) { say = said.text; shown = true; }
      if (say && status.textContent.replace(/ $/, "") !== say) status.textContent = say;
      if (!say && !said.text && status.textContent) status.textContent = "";
      status.classList.toggle("visually-hidden", !shown);
      const clear = q(".ss-clear");
      if (clear.hidden !== !v.clear) clear.hidden = !v.clear;
      edges();
      return v;
    }
    function setProfile(id) {
      const next = id == null ? null : String(id);
      if (next === state.profile) return false;
      state.profile = next;
      state.topic = "";
      state.query = "";
      state.group = "all";
      state.shown = PAGE;
      said = { text: "", shown: false };
      mine.reset();
      mineHtml = null;
      chipHtml = null;
      const store = notesStore();
      state.mode = store && store.getPref("concepts") === "mine" ? "mine" : "teachers";
      if (built) q(".ss-search").value = "";
      return true;
    }
    // The page was left: an Undo does not wait for the next visit, and open drafts close.
    function leave() {
      if (!mine.ui.undo && !mine.ui.rundo && !mine.ui.ropen.size) return;
      mine.dropUndo();
      mine.ui.ropen.clear();
      mine.ui.rall.clear();
      mineHtml = null;
    }
    // A link opened the section on a topic: the teachers' view, that topic, in view.
    function showTopic(topic) {
      setMode("teachers", false);
      state.topic = topicOr(topic);
      state.query = "";
      if (built) q(".ss-search").value = "";
      render();
      if (typeof root.scrollIntoView === "function") root.scrollIntoView({ block: "start" });
      const b = q(`[data-ss-topic="${state.topic}"]`);
      if (b) {
        b.focus({ preventScroll: true });
        if (typeof b.scrollIntoView === "function") b.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    }
    // "#concepts?notes=mine": the player's notes, in view, and remembered as a click on the switch is.
    function showMine() {
      setMode("mine", true);
      render();
      if (typeof root.scrollIntoView === "function") root.scrollIntoView({ block: "start" });
      const b = q('[data-ss-mode="mine"]');
      if (b) b.focus({ preventScroll: true });
    }
    return { render, setProfile, leave, showTopic, showMine, setMode, state: () => Object.assign({}, state) };
  }

  global.ScaleSheet = Object.freeze({
    VISIBLE_NOTES, SHOW_ALL_UPTO, NARROW, SEARCH_MIN,
    scaleTitle, title, scaleName, cited, libSource, sourceList, pageLabel, showCites, greekHtml,
    noteModel, noteText, noteHtml, visibleCount,
    extraLines, notesSection, familySection, seenSentence, moveSentences, movesSection, tunesSection, teachersSection, sheetModel, openNow,
    topics, topicOr, conceptsView, parseHash, topicHash,
    mineScale, mineSection, mineModel, mineBodyHtml, mineView, mineGroups, conceptsMineHtml, chipsHtml, longNote, countText, exportName, importText, saveKeys,
    sheetHtml: (model, pre, ui) => bodyHtml(model, pre || "ss", ui || {}),
    mineControl, researchStatusHtml,
    create, teachers
  });
})(typeof window !== "undefined" ? window : globalThis);

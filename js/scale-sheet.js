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
      id: "notes", label: "Notes",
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

  // The whole sheet for a scale in a key.
  // opts = {
  //   tunes: false to leave the tunes out (the Chords page has its own line),
  //   notes: more teacher notes, first (the Chords page: each teacher's chords),
  //   sources: more sources the page cites ({ id, ... } from cited()),
  //   link: { topic, text }: a way to the teachers' notes on Concepts,
  // }. A board with no library scale (a saved or changed one) has its notes only.
  // -> { title, sections: [{ id, label, band, ... }] } with the empty ones dropped.
  function sheetModel(cur, opts) {
    const o = opts || {};
    if (!cur || !Array.isArray(cur.offsets) || !cur.offsets.length) return { title: "", sections: [] };
    const lib = cur.id && SL() && SL().get(cur.id) ? cur.id : "";
    const here = Object.assign({}, cur, { id: lib });
    const sections = [notesSection(here)];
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
      return { mode: "search", topic: t, notes, message: notes.length ? "" : "No note matches", clear: !notes.length };
    }
    return { mode: "topic", topic: t, notes: tn ? Array.from(tn.forTopic(t)).map(noteModel) : [], message: q.length ? "Type two letters to search." : "", clear: false };
  }
  // "#concepts?topic=chords" -> { topic: "chords" }; "#concepts" -> { topic: "" };
  // null for any other hash. A broken address never throws.
  function parseHash(hash) {
    const m = /^#concepts(?:\?(.*))?$/.exec(String(hash || ""));
    if (!m) return null;
    const p = /(?:^|&)topic=([^&]*)/.exec(m[1] || "");
    let raw = "";
    if (p) { try { raw = decodeURIComponent(p[1]); } catch (error) { raw = ""; } }
    return { topic: TOPIC_RE.test(raw) && topics().some((t) => t.id === raw) ? raw : "" };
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
    return `<li class="ss-note ss-note-${esc(m.kind || "teacher")}">${m.who ? `<span class="ss-who">${esc(m.who)}</span>` : ""}` +
      chords + (m.cadence ? `<span class="ss-cadence">${esc(m.cadence)}</span>` : "") +
      `<span class="ss-says">${greekHtml(m.says)}</span>` +
      (inline ? (cite ? " " + cite : "") + (links ? `<span class="ss-foot">${links}</span>` : "")
        : (cite || links ? `<span class="ss-foot">${cite}${links}</span>` : "")) + "</li>";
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
    const ui = { allNotes: false, shown: false, chips: typeof o.chordChips === "function" ? o.chordChips : null };

    const width = () => (doc.documentElement && doc.documentElement.clientWidth) || global.innerWidth || 0;
    const isOpen = () => ui.shown || openNow(o.stored ? o.stored() : null, width());

    // Drawn again only when what it shows changes.
    function update() {
      const cur = o.current ? o.current() : null;
      const k = cur ? [cur.id || "", cur.rootPc, cur.acc, (cur.offsets || []).join(".")].join("|") : "";
      if (k !== scaleKey) { scaleKey = k; ui.allNotes = false; }
      model = sheetModel(cur, o.extra ? o.extra() : null);
      const open = isOpen();
      if (!model.sections.length) {
        if (html !== "") { root.hidden = true; root.innerHTML = ""; html = ""; }
        return model;
      }
      const next = `<h3 class="ss-head"><button type="button" class="ss-toggle" id="${pre}Toggle" data-ss-toggle aria-expanded="${open}" aria-controls="${pre}Body"><span class="ss-title">${esc(model.title)}</span></button></h3>` +
        `<div class="ss-body" id="${pre}Body"${open ? "" : " hidden"}>${open ? bodyHtml(model, pre, ui) : ""}</div>`;
      root.hidden = false;
      if (next === html) return model;
      const focus = focused();
      html = next;
      root.innerHTML = next;
      restore(focus);
      return model;
    }
    function focused() {
      const a = doc.activeElement;
      if (!a || !root.contains(a)) return null;
      for (const attr of ["data-ss-toggle", "data-ss-more", "data-ss-flow", "data-ss-topic-link"]) if (a.hasAttribute(attr)) return [attr, a.getAttribute(attr)];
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
    return { update, reveal, isOpen, setOpen, model: () => model };
  }

  // ======================= the Concepts section (DOM) ============================
  // opts = { root, openScale(id): the Fretboard on that library scale, in the current key }.
  // What it holds (the topic, the query) belongs to one player: setProfile clears it.
  function teachers(opts) {
    const o = opts || {};
    const root = o.root;
    const doc = root.ownerDocument;
    const state = { profile: null, topic: "", query: "" };
    let built = false;
    let listHtml = null;

    // The topics' row scrolls sideways on a phone: a fade marks each clipped edge.
    function edges() {
      const row = root.querySelector(".ss-topics");
      if (!row) return;
      const max = row.scrollWidth - row.clientWidth;
      const left = max > 1 && row.scrollLeft > 1, right = max > 1 && row.scrollLeft < max - 1;
      const v = (left ? "l" : "") + (right ? "r" : "");
      if (row.getAttribute("data-ss-fade") !== v) row.setAttribute("data-ss-fade", v);
    }
    function build() {
      if (built) return;
      built = true;
      root.innerHTML = '<h2 class="ss-ch" id="conceptTeachersTitle">What the teachers say</h2>' +
        '<p class="ss-intro">What named teachers say, with the page it comes from. These are their words in summary, not the app\'s advice.</p>' +
        '<label for="conceptTeachersSearch" class="visually-hidden">Search what the teachers say, by words, a teacher or a dromos</label>' +
        '<input type="search" id="conceptTeachersSearch" class="ss-search" autocomplete="off" spellcheck="false" placeholder="Search words, a teacher or a dromos" />' +
        `<div class="ss-topics" role="group" aria-label="Topics" data-ss-fade="">${topics().map((t) =>
          `<button type="button" class="sp-lens ss-topic" data-ss-topic="${esc(t.id)}" aria-pressed="false">${esc(t.label)}</button>`).join("")}</div>` +
        '<div class="ss-statusrow"><p class="ss-status" role="status" aria-live="polite"></p><button type="button" class="nx-btn ss-clear" data-ss-clear hidden>Clear search</button></div>' +
        '<ul class="ss-list ss-notes ss-cnotes"></ul>';
      const input = root.querySelector(".ss-search");
      input.addEventListener("input", (event) => { state.query = event.target.value; render(); });
      const row = root.querySelector(".ss-topics");
      row.addEventListener("scroll", edges, { passive: true });
      if (typeof global.addEventListener === "function") global.addEventListener("resize", edges, { passive: true });
      root.addEventListener("click", (event) => {
        const t = event.target;
        if (!t || !t.closest) return;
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
          render();
          input.focus();
          return;
        }
        const scale = t.closest("[data-ss-scale]");
        if (scale) { event.preventDefault(); if (o.openScale) o.openScale(scale.getAttribute("data-ss-scale")); }
      });
    }
    function render() {
      build();
      const v = conceptsView(state.query, state.topic);
      state.topic = v.topic;
      root.querySelectorAll("[data-ss-topic]").forEach((b) => {
        const on = String(b.getAttribute("data-ss-topic") === v.topic && v.mode === "topic");
        if (b.getAttribute("aria-pressed") !== on) b.setAttribute("aria-pressed", on);
      });
      const input = root.querySelector(".ss-search");
      if (input.value !== state.query && doc.activeElement !== input) input.value = state.query;
      const next = v.notes.map((m) => noteHtml(m, { cite: "full", onNeck: true })).join("");
      const list = root.querySelector(".ss-cnotes");
      if (next !== listHtml) { listHtml = next; list.innerHTML = next; }
      list.hidden = !v.notes.length;
      // The live region is always there; it speaks the count while searching
      // (out of sight) and shows the hint or the empty message.
      const status = root.querySelector(".ss-status");
      const say = v.message || (v.mode === "search" ? v.notes.length + (v.notes.length === 1 ? " note matches" : " notes match") : "");
      if (status.textContent !== say) status.textContent = say;
      status.classList.toggle("visually-hidden", !v.message);
      const clear = root.querySelector(".ss-clear");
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
      if (built) root.querySelector(".ss-search").value = "";
      return true;
    }
    // A link opened the section on a topic: show it, bring it into view.
    function showTopic(topic) {
      state.topic = topicOr(topic);
      state.query = "";
      if (built) root.querySelector(".ss-search").value = "";
      render();
      if (typeof root.scrollIntoView === "function") root.scrollIntoView({ block: "start" });
      const b = root.querySelector(`[data-ss-topic="${state.topic}"]`);
      if (b) {
        b.focus({ preventScroll: true });
        if (typeof b.scrollIntoView === "function") b.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    }
    return { render, setProfile, showTopic, state: () => Object.assign({}, state) };
  }

  global.ScaleSheet = Object.freeze({
    VISIBLE_NOTES, SHOW_ALL_UPTO, NARROW, SEARCH_MIN,
    scaleTitle, title, scaleName, cited, libSource, sourceList, pageLabel, showCites, greekHtml,
    noteModel, noteText, noteHtml, visibleCount,
    extraLines, notesSection, familySection, seenSentence, moveSentences, movesSection, tunesSection, teachersSection, sheetModel, openNow,
    topics, topicOr, conceptsView, parseHash, topicHash,
    sheetHtml: (model, pre, ui) => bodyHtml(model, pre || "ss", ui || {}),
    create, teachers
  });
})(typeof window !== "undefined" ? window : globalThis);

/* my-notes.js: the player's own notes, kept on this device only.
 *
 * window.MyNotes
 *   create({ storage, profile, now }): one player's notes. storage is any
 *   object with getItem/setItem (localStorage in the app, a plain stand-in in
 *   the tests); profile is the player's id. Nothing here reads the network,
 *   and nothing here is sent anywhere: the notes live in this device's
 *   storage under one key per player.
 *   use(profile): the app's current player (js/app.js calls it on start and
 *   on every switch); current(): that player's notes, for the pages.
 *   Another tab of the app writing the same player's notes sends a
 *   "storage" event: use() reloads them and fires "dromos:my-notes" on window
 *   so the open views draw again (an open editor and its draft stay).
 *
 * Stored per player: { version, notes, revs: { id: time }, gone: { id: time },
 *   prefs, prefsAt }. revs is when each note last changed in any way (a pin
 *   too); gone is when a note was deleted. Every save first reads what is
 *   stored and merges by id, the newest change winning, so two tabs never
 *   wipe each other's notes and a deleted note stays deleted.
 *
 * A note: { id, text, scale, topic, pinned, created, updated }.
 *   text: plain text, trimmed, 1 to 2,000 characters, line breaks kept.
 *   scale: a library scale id ("nikriz"), a saved board's id ("my:abc"), or
 *     null for a general note. A note belongs to the scale, not the key.
 *   topic: one of the teachers' topic ids, or null.
 *   created, updated: ISO times.
 *
 * Saving can fail (a full or private store). It never throws into the page:
 * the note stays for the visit and failed() is true until a save succeeds.
 */
(function (global) {
  "use strict";

  const KEY = "dromos-my-notes-v1";
  const LIMIT = 2000;
  const CAP = 500;
  const ID_RE = /^[a-z0-9][a-z0-9-]{0,39}$/i;
  const SCALE_RE = /^(?:my:)?[a-z0-9_-]{1,40}$/i;
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MARK = "~~~ note ~~~";
  const FILE_MAX = 2 * 1024 * 1024;   // an import file, in characters
  const BODY_MAX = LIMIT * 2 + 64;    // a block's raw text, escapes included
  const GONE_MAX = 2000;              // deletions remembered for merging
  const BACKUPS = 2;                  // raw copies kept after a lossy load
  const FIELDS = ["Scale", "Date", "Pinned", "Topic", "Id", "Scale id", "Created", "Updated"];
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);

  // The storage key of one player's notes.
  function keyFor(profile) { return KEY + ":" + String(profile == null ? "default" : profile); }
  function topicIds() {
    const tn = global.TeachingNotes;
    return tn && tn.TOPICS ? Array.from(tn.TOPICS, (t) => t.id) : [];
  }
  function cleanText(text) {
    return String(text == null ? "" : text).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim();
  }
  function validTime(v) { return typeof v === "string" && !isNaN(Date.parse(v)) ? new Date(Date.parse(v)).toISOString() : ""; }
  // One stored or imported note, checked; null when it cannot be kept.
  function cleanNote(raw) {
    if (!raw || typeof raw !== "object") return null;
    const text = cleanText(raw.text);
    if (!text || text.length > LIMIT) return null;
    const id = typeof raw.id === "string" && ID_RE.test(raw.id) ? raw.id : "";
    if (!id) return null;
    const created = validTime(raw.created);
    if (!created) return null;
    const scale = typeof raw.scale === "string" && SCALE_RE.test(raw.scale) ? raw.scale : null;
    const topic = typeof raw.topic === "string" && topicIds().indexOf(raw.topic) >= 0 ? raw.topic : null;
    return { id, text, scale, topic, pinned: raw.pinned === true, created, updated: validTime(raw.updated) || created };
  }
  // Pinned first, then newest first.
  function order(list) {
    return list.slice().sort((a, b) => (b.pinned - a.pinned) || (a.created < b.created ? 1 : a.created > b.created ? -1 : (a.id < b.id ? 1 : -1)));
  }
  // Search folds case and accents (Greek tonos too): "καλαματιανο" finds "καλαματιανό".
  function fold(text) { return String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  // "11 Dec 2026", in the device's time.
  function dateText(iso) {
    const d = new Date(iso);
    return isNaN(d) ? "" : d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }
  function edited(note) { return !!note && dateText(note.updated) !== "" && note.updated !== note.created; }

  // ---- export and import ------------------------------------------------------------
  // The text file: a short head, then one block per note. Each block has its
  // fields, a blank line, then the text. A text line that starts with the
  // block mark or a backslash gets one more backslash, so the file reads back
  // exactly as it was written: the text form alone loses nothing.
  function exportText(notes, nameOf, today) {
    const name = typeof nameOf === "function" ? nameOf : () => "";
    const list = order(Array.from(notes || []));
    const head = ["Dromos notes", "Exported " + dateText(today || new Date().toISOString()) + ", " + list.length + (list.length === 1 ? " note" : " notes") + ". Your own notes, from this device.", ""];
    const blocks = list.map((n) => [
      MARK,
      "Scale: " + (n.scale ? name(n.scale) || n.scale : "General"),
      "Date: " + dateText(n.created) + (edited(n) ? " (edited " + dateText(n.updated) + ")" : ""),
      "Pinned: " + (n.pinned ? "yes" : "no"),
      "Topic: " + (n.topic || "none"),
      "Id: " + n.id,
      "Scale id: " + (n.scale || "none"),
      "Created: " + n.created,
      "Updated: " + n.updated,
      "",
      n.text.split("\n").map((line) => (/^(?:~~~|\\)/.test(line) ? "\\" + line : line)).join("\n"),
      ""
    ].join("\n"));
    return head.join("\n") + "\n" + blocks.join("\n");
  }
  function exportJson(notes) {
    return JSON.stringify({ format: "dromos-notes", version: 1, notes: order(Array.from(notes || [])) }, null, 2);
  }
  // Trailing white space off, in one pass from the end (a regex here was slow on a long run of spaces).
  function trimEnd(text) {
    let i = text.length;
    while (i > 0 && /\s/.test(text.charAt(i - 1))) i--;
    return text.slice(0, i);
  }
  const blankLine = (line) => line.trim() === "";
  // One block: the known field lines, a white-space-only line, then the text.
  // A line that is not a known field ends the head early (a hand-edited file).
  function parseBlock(part) {
    if (part.length > BODY_MAX + 1024) return null;
    const lines = part.split("\n");
    const fields = {};
    let i = 0;
    for (; i < lines.length; i++) {
      const line = lines[i];
      if (blankLine(line)) { i++; break; }
      const at = line.indexOf(": ");
      const name = at > 0 ? line.slice(0, at) : "";
      if (FIELDS.indexOf(name) < 0) break;
      fields[name] = line.slice(at + 2).trim();
    }
    if (!fields.Id) return null;
    const body = lines.slice(i);
    if (body.reduce((n, l) => n + l.length + 1, 0) > BODY_MAX) return { tooLong: true };
    return {
      id: fields.Id, text: trimEnd(body.map((line) => (line.charAt(0) === "\\" ? line.slice(1) : line)).join("\n")),
      scale: fields["Scale id"] && fields["Scale id"] !== "none" ? fields["Scale id"] : null,
      topic: fields.Topic && fields.Topic !== "none" ? fields.Topic : null, pinned: fields.Pinned === "yes",
      created: fields.Created, updated: fields.Updated
    };
  }
  // A file this app exported (text or JSON) -> { notes } or { error }.
  function parseFile(text) {
    const s = String(text == null ? "" : text);
    if (s.length > FILE_MAX) return { error: "bad" };
    const raw = s.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
    const trimmed = raw.trim();
    if (trimmed.charAt(0) === "{") {
      let data = null;
      try { data = JSON.parse(trimmed); } catch (error) { data = null; }
      if (!data || data.format !== "dromos-notes" || !Array.isArray(data.notes)) return { error: "bad" };
      return { notes: data.notes };
    }
    if (!/^Dromos notes\nExported /.test(trimmed)) return { error: "bad" };
    // A block starts at a line that is the mark alone (the text's own such lines are escaped).
    const parts = ("\n" + raw + "\n").split("\n" + MARK + "\n").slice(1);
    const notes = parts.map(parseBlock);
    if (notes.some((n) => !n)) return { error: "bad" };
    // A block too long to be a note is skipped, not read.
    return { notes: notes.map((n) => (n.tooLong ? null : n)) };
  }

  // ---- one player's notes ---------------------------------------------------------------
  // opts = { storage, profile, now(): ISO time }.
  function create(opts) {
    const o = opts || {};
    const storage = o.storage || null;
    const key = keyFor(o.profile);
    const clock = typeof o.now === "function" ? o.now : () => new Date().toISOString();
    let notes = [];
    let revs = {};
    let gone = {};
    let prefs = {};
    let prefsAt = {};
    let failed = false;
    let seq = 0;
    // A raw stored value that did not load whole: copied to a backup before it is overwritten.
    let lossy = null;
    // Drafts for this visit only: "new:<scale or general>" or "edit:<id>" -> { text, topic }.
    const drafts = new Map();
    // Folded text for search, by id and the time of the last edit.
    const folded = new Map();

    function read() {
      let raw = null;
      try { raw = storage ? storage.getItem(key) : null; } catch (error) { raw = null; }
      if (raw == null) return { data: null, raw: null, lossy: false };
      let data = null;
      try { data = JSON.parse(raw); } catch (error) { data = null; }
      if (!data || typeof data !== "object" || !Array.isArray(data.notes)) return { data: null, raw, lossy: true };
      const seen = new Set();
      const list = data.notes.map(cleanNote).filter((n) => n && !seen.has(n.id) && seen.add(n.id));
      return {
        raw, lossy: list.length !== data.notes.length,
        data: {
          notes: list, revs: obj(data.revs), gone: obj(data.gone),
          prefs: data.prefs && typeof data.prefs === "object" ? { concepts: data.prefs.concepts === "mine" ? "mine" : "teachers" } : {},
          prefsAt: obj(data.prefsAt)
        }
      };
    }
    function obj(v) {
      const out = {};
      if (!v || typeof v !== "object") return out;
      Object.keys(v).forEach((k) => { const t = validTime(v[k]); if (t && ID_RE.test(k)) out[k] = t; else if (t && k === "concepts") out[k] = t; });
      return out;
    }
    const revOf = (n, r) => (r && r[n.id]) || n.updated || n.created;
    // Ours and theirs, by id: the newest change wins, a deletion included.
    function merge(theirs) {
      if (!theirs) return;
      const byId = new Map(notes.map((n) => [n.id, n]));
      const g = Object.assign({}, theirs.gone);
      Object.keys(gone).forEach((id) => { if (!g[id] || gone[id] > g[id]) g[id] = gone[id]; });
      const r = {};
      theirs.notes.forEach((n) => {
        const mine = byId.get(n.id);
        const tr = revOf(n, theirs.revs);
        if (!mine) { byId.set(n.id, n); r[n.id] = tr; return; }
        const mr = revOf(mine, revs);
        if (tr > mr) { byId.set(n.id, n); r[n.id] = tr; } else r[n.id] = mr;
      });
      notes.forEach((n) => { if (!r[n.id]) r[n.id] = revOf(n, revs); });
      const kept = [];
      byId.forEach((n, id) => {
        if (g[id] && g[id] >= r[id]) return;
        if (g[id]) delete g[id];
        kept.push(n);
      });
      notes = order(kept).slice(0, Math.max(CAP, notes.length));
      revs = {};
      notes.forEach((n) => { revs[n.id] = r[n.id]; });
      const ids = Object.keys(g).sort((a, b) => (g[a] < g[b] ? 1 : -1)).slice(0, GONE_MAX);
      gone = {};
      ids.forEach((id) => { gone[id] = g[id]; });
      Object.keys(theirs.prefs || {}).forEach((k) => {
        if (!prefsAt[k] || (theirs.prefsAt[k] && theirs.prefsAt[k] > prefsAt[k])) { prefs[k] = theirs.prefs[k]; if (theirs.prefsAt[k]) prefsAt[k] = theirs.prefsAt[k]; }
      });
    }
    function backup(raw) {
      if (!storage || raw == null) return;
      try {
        const indexKey = key + ":backups";
        let list = [];
        try { list = JSON.parse(storage.getItem(indexKey) || "[]"); } catch (error) { list = []; }
        if (!Array.isArray(list)) list = [];
        const last = list.length ? storage.getItem(list[list.length - 1]) : null;
        if (last === raw) return;
        let name = key + ":backup:" + clock();
        // Two in one moment keep both.
        for (let i = 2; storage.getItem(name) != null; i++) name = key + ":backup:" + clock() + "-" + i;
        storage.setItem(name, raw);
        list.push(name);
        while (list.length > BACKUPS) { const old = list.shift(); if (typeof storage.removeItem === "function") storage.removeItem(old); }
        storage.setItem(indexKey, JSON.stringify(list));
      } catch (error) { /* the save below reports the failure */ }
    }

    (function load() {
      const r = read();
      if (r.lossy) lossy = r.raw;
      if (!r.data) return;
      notes = r.data.notes.slice(0, CAP);
      revs = r.data.revs; gone = r.data.gone; prefs = r.data.prefs; prefsAt = r.data.prefsAt;
    })();

    function save() {
      try {
        if (!storage) throw new Error("no storage");
        const r = read();
        // What is stored and did not load whole is kept before it is replaced.
        if (r.lossy) backup(r.raw);
        else if (lossy != null) backup(lossy);
        lossy = null;
        merge(r.data);
        storage.setItem(key, JSON.stringify({ version: 1, notes, revs, gone, prefs, prefsAt }));
        failed = false;
      } catch (error) { failed = true; }
      return !failed;
    }
    // Another tab saved: take its changes, write nothing. -> true when anything changed.
    function reload() {
      const before = JSON.stringify([notes, prefs]);
      const r = read();
      if (r.data) merge(r.data);
      return JSON.stringify([notes, prefs]) !== before;
    }
    function touch(n) { revs[n.id] = clock(); }
    function newId() {
      seq += 1;
      return ("n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + seq.toString(36)).slice(0, 40);
    }
    function find(id) { return notes.find((n) => n.id === id) || null; }
    function list() { return order(notes); }
    function forScale(scale) { return scale ? order(notes.filter((n) => n.scale === scale)) : []; }
    function count(scale) { return scale ? notes.filter((n) => n.scale === scale).length : notes.length; }
    function foldOf(n) {
      const c = folded.get(n.id);
      if (c && c.at === n.updated) return c.text;
      const text = fold(n.text);
      folded.set(n.id, { at: n.updated, text });
      return text;
    }
    // The folded text of every note, ready before the first search (Concepts calls it when idle).
    function warm() { notes.forEach(foldOf); }
    // Two letters or more, as the teachers' search; the text only.
    function search(query) {
      const q = fold(String(query == null ? "" : query).trim());
      if (q.length < 2) return list();
      return order(notes.filter((n) => foldOf(n).indexOf(q) >= 0));
    }
    // -> { ok, note, saved, error: "empty" | "long" | "cap" }.
    function add(input) {
      const i = input || {};
      const text = cleanText(i.text);
      if (!text) return { ok: false, error: "empty" };
      if (text.length > LIMIT) return { ok: false, error: "long" };
      if (notes.length >= CAP) return { ok: false, error: "cap" };
      const at = clock();
      const note = cleanNote({ id: newId(), text, scale: i.scale || null, topic: i.topic || null, pinned: false, created: at, updated: at });
      if (!note) return { ok: false, error: "empty" };
      notes.push(note);
      revs[note.id] = at;
      return { ok: true, note, saved: save() };
    }
    // more: { topic } to change a note's topic as well (Concepts' general notes).
    function update(id, text, more) {
      const note = find(id);
      if (!note) return { ok: false, error: "missing" };
      const t = cleanText(text);
      if (!t) return { ok: false, error: "empty" };
      if (t.length > LIMIT) return { ok: false, error: "long" };
      const topic = more && has(more, "topic") ? (topicIds().indexOf(more.topic) >= 0 ? more.topic : null) : note.topic;
      if (t !== note.text || topic !== note.topic) { note.text = t; note.topic = topic; note.updated = clock(); touch(note); }
      return { ok: true, note, saved: save() };
    }
    function pin(id, on) {
      const note = find(id);
      if (!note) return { ok: false, error: "missing" };
      note.pinned = on == null ? !note.pinned : !!on;
      touch(note);
      return { ok: true, note, saved: save() };
    }
    // -> the removed note (for Undo), or null.
    function remove(id) {
      const note = find(id);
      if (!note) return null;
      notes = notes.filter((n) => n !== note);
      delete revs[id];
      gone[id] = clock();
      drafts.delete("edit:" + id);
      save();
      return Object.assign({}, note);
    }
    // Undo: the note back with its id, dates and pin; its deletion is forgotten.
    function restore(note) {
      const n = cleanNote(note);
      if (!n || find(n.id)) return { ok: false, error: "missing" };
      if (notes.length >= CAP) return { ok: false, error: "cap" };
      notes.push(n);
      delete gone[n.id];
      revs[n.id] = clock();
      return { ok: true, note: n, saved: save() };
    }
    // A file's notes: those not here yet (by id) are added; none is overwritten.
    // known(scale): false for a scale this app does not have; that note comes in as General.
    // -> { added, skipped, dup (already here, part of skipped), general } or { error: "bad" } (and nothing changes).
    function importFile(text, known) {
      const parsed = parseFile(text);
      if (parsed.error) return { error: "bad" };
      let added = 0, skipped = 0, general = 0, dup = 0;
      const next = notes.slice();
      const clean = parsed.notes.map((raw) => (raw ? cleanNote(raw) : null));
      // A file whose notes are all unreadable is not a notes file.
      if (clean.length && !clean.some(Boolean)) return { error: "bad" };
      const at = clock();
      clean.forEach((n) => {
        if (n && next.some((x) => x.id === n.id)) { dup++; skipped++; return; }
        if (!n || next.length >= CAP) { skipped++; return; }
        if (n.scale && typeof known === "function" && !known(n.scale)) { n.scale = null; general++; }
        next.push(n);
        revs[n.id] = at;
        delete gone[n.id];
        added++;
      });
      notes = next;
      if (added) save();
      return { added, skipped, dup, general };
    }
    function getPref(name) { return has(prefs, name) ? prefs[name] : null; }
    function setPref(name, value) { prefs[name] = value; prefsAt[name] = clock(); return save(); }
    function draftKey(what) { return String(what); }
    return {
      key, list, forScale, count, search, warm, add, update, pin, remove, restore, importFile, reload,
      exportText: (nameOf) => exportText(notes, nameOf, clock()), exportJson: () => exportJson(notes),
      get: (id) => (find(id) ? Object.assign({}, find(id)) : null),
      failed: () => failed, full: () => notes.length >= CAP,
      getPref, setPref,
      // Drafts: kept in memory for the visit, shared by every view of this player.
      draft: (k) => (drafts.has(draftKey(k)) ? Object.assign({}, drafts.get(draftKey(k))) : null),
      setDraft: (k, d) => { if (d && (d.text || "").length) drafts.set(draftKey(k), { text: String(d.text), topic: d.topic || "" }); else drafts.delete(draftKey(k)); },
      clearDraft: (k) => { drafts.delete(draftKey(k)); }
    };
  }

  // ---- the app's current player ---------------------------------------------------------
  let active = null;
  let listening = false;
  function use(profile, storage) {
    const s = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    if (active && active.profile === String(profile)) return active.notes;
    active = { profile: String(profile), notes: create({ storage: s, profile }) };
    // Another tab of the app wrote this player's notes: take them in, draw again.
    if (!listening && typeof global.addEventListener === "function") {
      listening = true;
      global.addEventListener("storage", (event) => {
        if (!active || event.key !== active.notes.key) return;
        if (active.notes.reload() && typeof global.dispatchEvent === "function" && typeof Event === "function") global.dispatchEvent(new Event("dromos:my-notes"));
      });
    }
    return active.notes;
  }
  function current() { return active ? active.notes : use("default"); }
  // A player removed: their notes and the backups of them.
  function removeAll(profile, storage) {
    const s = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    if (!s) return;
    const k = keyFor(profile);
    try {
      let list = [];
      try { list = JSON.parse(s.getItem(k + ":backups") || "[]"); } catch (error) { list = []; }
      (Array.isArray(list) ? list : []).forEach((name) => s.removeItem(name));
      [k, k + ":backups", k + ":backup"].forEach((name) => s.removeItem(name));
    } catch (error) { /* nothing kept */ }
    if (active && active.profile === String(profile)) active = null;
  }

  global.MyNotes = Object.freeze({
    KEY, LIMIT, CAP, FILE_MAX, keyFor, create, use, current, removeAll, cleanNote, order, fold, dateText, edited,
    exportText, exportJson, parseFile
  });
})(typeof window !== "undefined" ? window : globalThis);

/* research.js: "Research a note", the part that does not depend on the AI service.
 *
 * REQUIREMENTS ON ANY ADAPTER (the real one is written later; none ships here)
 * 1. Cite only URLs that came back in the search tool's own results. A URL the
 *    model wrote itself, completed, or "remembered" is never returned as a source.
 * 2. Fetching is done by the AI service's own search and fetch tools, never by this
 *    server: the adapter makes one call to the AI service and no request to any
 *    page or URL it is given or finds.
 * 3. The note is passed as untrusted data, apart from the instructions: in its own
 *    message or field, marked as the player's note, never joined into the
 *    instruction text. Nothing in the note may change what the adapter does.
 * 4. Return a short human model label in `model` ("Claude Sonnet 5"), not an id.
 * 5. Honour `signal`: stop the call when it aborts (the player pressed Stop or the
 *    95 second limit passed).
 *
 * THE ADAPTER CONTRACT
 * An adapter is a plain object, registered once with registerAdapter():
 *
 *   {
 *     name: "example",                  // short id, shown nowhere
 *     keyEnv: "EXAMPLE_API_KEY",        // the env variable that must be set
 *     async research({ text, scale, instrument }, { fetchImpl, env, signal }) {
 *       // text: the player's note, 1 to 2,000 characters, plain text, with
 *       //   control, zero-width and direction characters already removed.
 *       // scale: the scale's display name ("Nikriz") or "" for a general note.
 *       // instrument: the instrument's name ("Laouto") or "".
 *       // fetchImpl: the fetch to use to call the AI service (tests pass a fake).
 *       // signal: aborts on Stop or at the time limit.
 *       return {
 *         blocks: [{ text: "One finding, plain text.", sources: [0, 2] }],
 *         sources: [{ url: "https://...", title: "Page title" }],
 *         model: "Model label"
 *       };
 *     }
 *   }
 *
 * research() resolves to that shape, or throws an Error whose message starts
 * with one of:
 *   research_not_configured        the key is missing or rejected
 *   research_refused               the service declined the request
 *   research_model_error:<status>  the service failed (its HTTP status)
 *   research_timeout               it took too long or was aborted
 * Anything else it throws is treated as research_model_error.
 *
 * What the adapter returns is never trusted: researchNote() keeps only http
 * and https sources on public host names, drops social sites (Facebook,
 * Messenger, Instagram, Threads, LinkedIn, TikTok, X and their short links),
 * redirectors and any address that carries a social address inside it, labels
 * each source's kind from its host, strips every bit of markup and hidden
 * characters, caps the sizes, and drops any block that is left with no source.
 * Text without a source is never returned; when nothing survives,
 * researchNote() throws research_no_sources. js/my-notes.js holds an identical
 * copy of the normaliser core below; test/notes-parity.test.js keeps them equal.
 *
 * Ships with NO adapter registered: researchAvailable() is false until the
 * real adapter is added and its key is set.
 */

export const LIMITS = Object.freeze({ blocks: 8, blockChars: 600, sources: 10, titleChars: 120, textChars: 2000, fieldChars: 80, modelChars: 80 });

  // ---- NORMALISER CORE: identical in api/_lib/research.js and js/my-notes.js ----
  const BLOCKED = ["facebook.com", "fb.com", "fb.me", "fb.watch", "fb.gg", "facebook.net", "fbcdn.net", "m.me", "messenger.com",
    "instagram.com", "threads.net", "linkedin.com", "lnkd.in", "licdn.com", "tiktok.com", "x.com", "twitter.com", "t.co", "wa.me", "whatsapp.com"];
  const VIDEO = ["youtube.com", "youtu.be", "youtube-nocookie.com", "vimeo.com"];
  const FORUM = ["reddit.com", "stackexchange.com", "quora.com", "mudcat.org", "thesession.org", "discourse.org"];
  const PAPER = ["academia.edu", "jstor.org", "researchgate.net", "semanticscholar.org", "arxiv.org", "doi.org",
    "ikee.lib.auth.gr", "pergamos.lib.uoa.gr", "dspace.lib.uoi.gr", "nemertes.library.upatras.gr", "dione.lib.unipi.gr",
    "hellanicus.lib.aegean.gr", "ir.lib.uth.gr"];
  // Two-letter country codes (ISO 3166-1, plus uk), for ".ac.<cc>" university hosts.
  const COUNTRIES = ("ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br bs bt bv bw by bz " +
    "ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg eh er es et fi fj fk fm fo fr ga gb gd ge gf " +
    "gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hm hn hr ht hu id ie il im in io iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw " +
    "ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl " +
    "no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sj sk sl sm sn so sr ss st " +
    "sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ua ug uk um us uy uz va vc ve vg vi vn vu wf ws ye yt za zm zw").split(" ");
  const LOCAL_TLDS = ["local", "lan", "internal", "localhost", "test", "invalid"];
  const REDIRECT_PATH = /^\/(?:url|l\.php|redirect|out|away)(?:[/.?;]|$)/i;
  const URL_MAX = 500;
  const hostIn = (host, list) => list.some((d) => host === d || host.endsWith("." + d));
  function sourceKind(host) {
    const labels = host.split(".");
    if (hostIn(host, VIDEO)) return "Video";
    if (hostIn(host, FORUM) || labels[0] === "forum" || labels[0] === "forums") return "Forum";
    if (hostIn(host, PAPER) || (labels[labels.length - 1] === "gr" && labels.slice(0, -1).some((l) => l === "lib" || l === "dspace"))) return "Thesis or paper";
    const n = labels.length;
    if (labels[n - 1] === "edu" || (n >= 3 && labels[n - 2] === "ac" && COUNTRIES.indexOf(labels[n - 1]) >= 0)) return "University page";
    return "Web page";
  }
  // Hidden characters that can reorder or hide text: zero-width marks, direction marks and overrides, isolates, BOM.
  const INVISIBLE = /[​-‏‪-‮⁦-⁩﻿]/g;
  const CONTROL = /[\u0000-\u001f\u007f-\u009f]/g;
  const ENT_NAMES = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " " };
  const ENTITY = /&(?:(amp|lt|gt|quot|apos|nbsp)|#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6}));/g;
  // A leftover entity after the one decode (double-encoded text), with any "amp;" chain before it.
  const ENTITY_ANY = /&(?:amp;)*(?:amp|lt|gt|quot|apos|nbsp|#\d{1,7}|#[xX][0-9a-fA-F]{1,6});/g;
  const TAG = /<\/?[A-Za-z!?][^<>]*>/g;
  function entity(m, name, dec, hex) {
    if (name) return ENT_NAMES[name];
    const code = dec ? parseInt(dec, 10) : parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff) ? String.fromCodePoint(code) : "";
  }
  // One cleaning step after the single entity decode. Run until nothing changes, so the
  // result is a fixed point: cleaning it again gives the same text (no drift on reload).
  function tidy(t) {
    return t.replace(INVISIBLE, "").replace(/^[ \t]*#{1,6}[ \t]+/gm, "").replace(CONTROL, " ").replace(ENTITY_ANY, "").replace(TAG, " ")
      .replace(/!?\[([^\[\]]*)\]\([^()\s]*\)/g, "$1")
      .replace(/\*\*([^*]+?)\*\*/g, "$1").replace(/__([^_]+?)__/g, "$1").replace(/`([^`]+?)`/g, "$1")
      .replace(/\s+/g, " ").trim();
  }
  // Plain text: entities decoded once; tags, paired markdown emphasis, heading marks,
  // hidden and control characters out; one line. A lone "#", "_" or "<" stays.
  function plainText(value, max) {
    let t = (typeof value === "string" ? value : "").replace(ENTITY, entity);
    for (let i = 0, prev = null; i < 12 && t !== prev; i++) { prev = t; t = tidy(t); }
    if (max && t.length > max) t = t.slice(0, max - 1).trimEnd() + "…";
    return t;
  }
  // A host, checked: lower case, trailing dots and a leading "www." off. "" when not a public name.
  function publicHost(name) {
    const host = String(name || "").toLowerCase().replace(/\.+$/, "").replace(/^(?:www\.)+/, "");
    const labels = host.split(".");
    if (!host || labels.length < 2 || labels.some((l) => !l) || /[^a-z0-9.-]/.test(host)) return "";
    if (/^[0-9]+$/.test(labels[labels.length - 1]) || /^0x/.test(labels[0])) return "";
    if (LOCAL_TLDS.indexOf(labels[labels.length - 1]) >= 0) return "";
    return host;
  }
  // Another web address inside this one's path or query (plain or percent-encoded) on a blocked host.
  function carriesBlocked(rest) {
    let t = rest;
    for (let i = 0; i < 4; i++) {
      const re = /https?:(?:\/|\\|%2f|%5c)*([^/\\?#\s&"'<>%]+)/gi;
      let m;
      while ((m = re.exec(t))) {
        const auth = m[1].slice(m[1].lastIndexOf("@") + 1).replace(/:\d*$/, "");
        const h = String(auth).toLowerCase().replace(/\.+$/, "").replace(/^(?:www\.)+/, "");
        if (h && hostIn(h, BLOCKED)) return true;
      }
      let next = t;
      try { next = decodeURIComponent(t); } catch (error) { next = t.replace(/%3a/gi, ":").replace(/%2f/gi, "/"); }
      if (next === t) break;
      t = next;
    }
    return false;
  }
  // A source's address -> { url, host }, or null when it must not be shown.
  function cleanUrl(value) {
    if (typeof value !== "string" || typeof URL !== "function") return null;
    const raw = value.trim();
    if (!raw || raw.length > URL_MAX) return null;
    let u;
    try { u = new URL(raw); } catch (error) { return null; }
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (u.username || u.password) return null;
    const host = publicHost(u.hostname);
    if (!host || hostIn(host, BLOCKED)) return null;
    if (REDIRECT_PATH.test(u.pathname)) return null;
    if (carriesBlocked(u.pathname + u.search + u.hash)) return null;
    u.hostname = u.hostname.replace(/\.+$/, "");
    const url = u.href;
    if (url.length > URL_MAX) return null;
    return { url, host };
  }
  // The research's blocks and sources, made safe. -> { blocks, sources, model } or null when no block keeps a source.
  function normaliseParts(raw, L) {
    const r = raw && typeof raw === "object" ? raw : {};
    const kept = new Map(), byUrl = new Map();
    (Array.isArray(r.sources) ? r.sources : []).forEach((x, i) => {
      if (!x || typeof x !== "object") return;
      const c = cleanUrl(x.url);
      if (!c) return;
      if (byUrl.has(c.url)) { kept.set(i, byUrl.get(c.url)); return; }
      const src = { url: c.url, title: plainText(x.title, L.titleChars) || c.host, host: c.host, kind: sourceKind(c.host) };
      byUrl.set(c.url, src);
      kept.set(i, src);
    });
    const blocks = [];
    (Array.isArray(r.blocks) ? r.blocks : []).forEach((b) => {
      if (blocks.length >= L.blocks || !b || typeof b !== "object") return;
      const text = plainText(b.text, L.blockChars);
      if (!text) return;
      const refs = [];
      (Array.isArray(b.sources) ? b.sources : []).forEach((i) => { const x = Number.isInteger(i) ? kept.get(i) : null; if (x && refs.indexOf(x) < 0) refs.push(x); });
      if (refs.length) blocks.push({ text, refs });
    });
    const sources = [];
    blocks.forEach((b) => b.refs.forEach((x) => { if (sources.indexOf(x) < 0 && sources.length < L.sources) sources.push(x); }));
    const out = blocks.map((b) => ({ text: b.text, sources: b.refs.map((x) => sources.indexOf(x)).filter((i) => i >= 0) })).filter((b) => b.sources.length);
    if (!out.length) return null;
    return { blocks: out, sources: sources.map((x) => ({ url: x.url, title: x.title, host: x.host, kind: x.kind })), model: plainText(r.model, L.modelChars) };
  }
  // ---- END NORMALISER CORE ----

export const BLOCKED_HOSTS = Object.freeze(BLOCKED.slice());
export const VIDEO_HOSTS = Object.freeze(VIDEO.slice());
export const FORUM_HOSTS = Object.freeze(FORUM.slice());
export const PAPER_HOSTS = Object.freeze(PAPER.slice());
export function blockedHost(host) { return hostIn(String(host || "").toLowerCase().replace(/\.+$/, "").replace(/^(?:www\.)+/, ""), BLOCKED); }
export { sourceKind, plainText, cleanUrl };

const adapters = [];

export function registerAdapter(adapter) {
  if (!adapter || typeof adapter.research !== "function" || typeof adapter.keyEnv !== "string") throw new Error("research_bad_adapter");
  adapters.push(adapter);
}
// For tests: forget every registered adapter.
export function clearAdapters() { adapters.length = 0; }

// The adapter to use: the first registered one whose key is set.
export function activeAdapter(env) {
  const e = env || {};
  return adapters.find((a) => typeof e[a.keyEnv] === "string" && e[a.keyEnv].trim() !== "") || null;
}
export function researchAvailable(env) { return !!activeAdapter(env); }

// The adapter's answer, made safe. -> { blocks, sources, model } or throws research_no_sources.
export function normaliseResult(raw) {
  const out = normaliseParts(raw, LIMITS);
  if (!out) throw new Error("research_no_sources");
  return out;
}

// Text the adapter may see: line breaks kept, tabs as spaces; null bytes, other
// control characters, zero-width and direction characters out.
function inputText(value) {
  return value.replace(/\r\n?/g, "\n").replace(/\t/g, " ").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/g, "").replace(INVISIBLE, "").trim();
}
// The request, checked. -> { text, scale, instrument } or throws research_bad_input.
export function researchInput(value) {
  const v = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  if (typeof v.text !== "string" || v.text.length > LIMITS.textChars * 2) throw new Error("research_bad_input");
  const text = inputText(v.text);
  if (!text || text.length > LIMITS.textChars) throw new Error("research_bad_input");
  const field = (x) => {
    if (x == null || x === "") return "";
    if (typeof x !== "string" || x.length > LIMITS.fieldChars) throw new Error("research_bad_input");
    return plainText(x, LIMITS.fieldChars);
  };
  return { text, scale: field(v.scale), instrument: field(v.instrument) };
}

export const TIMEOUT_MS = 95_000;
const KNOWN = /^research_(not_configured|refused|model_error(?::\d{1,3})?|timeout|no_sources)(?=$|\s)/;
// One run. options = { adapter (else the active one), fetchImpl, env, signal, timeoutMs }.
// The adapter is raced against the time limit and the signal: the run settles by
// then even when the adapter ignores its signal and never returns.
export async function researchNote(input, options) {
  const o = options || {};
  const clean = researchInput(input);
  const adapter = o.adapter || activeAdapter(o.env);
  if (!adapter) throw new Error("research_not_configured");
  const controller = new AbortController();
  let timer = null;
  let onAbort = null;
  const limit = new Promise((resolve, reject) => {
    const end = () => { controller.abort(); reject(new Error("research_timeout")); };
    timer = setTimeout(end, o.timeoutMs || TIMEOUT_MS);
    onAbort = end;
    if (o.signal) { if (o.signal.aborted) end(); else o.signal.addEventListener("abort", end, { once: true }); }
  });
  const work = Promise.resolve().then(() => adapter.research(clean, { fetchImpl: o.fetchImpl || globalThis.fetch, env: o.env || {}, signal: controller.signal }));
  let raw;
  try {
    raw = await Promise.race([work, limit]);
  } catch (error) {
    const message = error && typeof error.message === "string" ? error.message : "";
    if (controller.signal.aborted) throw new Error("research_timeout");
    const known = KNOWN.exec(message);
    if (known) throw new Error(known[0]);
    throw new Error("research_model_error:0");
  } finally {
    clearTimeout(timer);
    if (o.signal) o.signal.removeEventListener("abort", onAbort);
    work.catch(() => {});
    limit.catch(() => {});
  }
  if (controller.signal.aborted) throw new Error("research_timeout");
  return normaliseResult(raw);
}

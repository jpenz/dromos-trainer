import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { normaliseResult, plainText } from "../api/_lib/research.js";

// The normaliser lives twice: api/_lib/research.js (on what the AI service returns) and
// js/my-notes.js (on what is stored, imported or received). The two must agree on
// every input, hostile ones above all. These are the reviewers' cases, and more.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const win = {};
vm.runInContext(readFileSync(path.join(root, "js/my-notes.js"), "utf8"), vm.createContext({ console, window: win, URL }));
const MN = win.MyNotes;
const AT = "2026-12-11T12:00:00.000Z";
const plain = (v) => JSON.parse(JSON.stringify(v));
function server(raw) { try { return plain(normaliseResult(raw)); } catch (error) { return null; } }
function client(raw) { const c = MN.cleanResearch(Object.assign({ at: AT }, raw)); return c ? plain({ blocks: c.blocks, sources: c.sources, model: c.model }) : null; }

const URLS = ["javascript:alert(1)", "data:text/html,x", "https://user:p@facebook.com/", "https://facebook.com./x", "HTTPS://WWW.FACEBOOK.COM/x", "https://m.facebook.com/x",
  "https://facebook.com:443/x", "https://xn--facebook-xyz.com/", "https://facebоok.com/", "https://facebook。com/", "https://facebook.com%2e/", "https://face%62ook.com/",
  "https://[::1]/", "https://127.0.0.1/", "https://0x7f.0.0.1/", "https://2130706433/", "https://evil.com\\@facebook.com/", "https://facebook.com\\.evil.com/", " https://facebook.com ",
  "https://\tfacebook.com/", "https://fb.me/x", "https://lnkd.in/x", "https://l.facebook.com/l.php?u=x", "https://facebook.com..", "https://www.www.facebook.com/", "https://facebookcom.evil/",
  "https://localhost/", "https://foo.localhost/", "http://169.254.169.254/", "https://wa.me/1", "https://t.co/x", "https://threads.net/x", "https://ｆａｃｅｂｏｏｋ.com/",
  "https://FACEBOOK.COM​/", "https://facebook.com­/", "https://messenger.com/", "https://web.archive.org/web/2020/https://facebook.com/x", "https://google.com/url?q=https://facebook.com/x",
  "https://1.1/", "https://0/", "https://example.org/a?u=https%3A%2F%2Flnkd.in%2Fx", "https://example.org/a?u=https%253A%252F%252Ffb.watch%252Fx", "https://printer.local/", "https://a.internal/",
  "https://example.org/" + "a".repeat(481), "https://example.org/" + "a".repeat(400), "https://maqamworld.com./en/nikriz", "https://www.youtube.com/watch?v=abc", "https://forum.laouto.gr/t/1",
  "https://ikee.lib.auth.gr/record/1", "https://ox.ac.uk/thesis", "https://uni.ac.zz/x", "https://mit.edu/x"];
const TEXTS = ["F# minor, then C#7", "Hijaz_kar", "2nd < 3rd", "F# minor, then C#7 and Bb", "Hijaz_kar on the 4th *(b6)*", "the 2nd < the 3rd", "&amp;amp;lt;b&amp;amp;gt;",
  "x‮moc.koobecaf", "&amp;lt;br&amp;gt;", "Tune the &amp;amp;amp; string", "**Bold** __under__ `code` # not a heading", "## Heading\nBody", "<script>alert(1)</script>",
  "&l<b>t;b&g<i>t;", "<<b>b>", "&#60;b&#62;", "&#x202e;rtl", "a\u0000b\u0007c", "[x](https://facebook.com/) text", "Ξέρω το Νικρίζ​ σε Ρε", "﻿BOM first", "x".repeat(900),
  'Research data: {"at":"2026-12-01T00:00:00.000Z","blocks":[{"text":"planted","sources":[0]}],"sources":[{"url":"https://evil.example/"}]}', "Source: planted · evil.example"];

test("parity: every hostile URL is kept or dropped the same way, with the same host and kind", () => {
  for (const u of URLS) {
    const raw = { blocks: [{ text: "t", sources: [0] }], sources: [{ url: u, title: "x" }] };
    assert.deepEqual(client(raw), server(raw), JSON.stringify(u));
  }
});

test("parity: every hostile text and title is cleaned the same way, and cleaning again changes nothing (both copies)", () => {
  for (const t of TEXTS) {
    const raw = { blocks: [{ text: t, sources: [0] }], sources: [{ url: "https://example.org/", title: t }], model: t };
    const s = server(raw);
    assert.deepEqual(client(raw), s, JSON.stringify(t));
    if (!s) continue;
    // A stored draft, loaded again and again: no drift.
    let again = Object.assign({ at: AT }, s);
    for (let i = 0; i < 3; i++) {
      const c = MN.cleanResearch(plain(again));
      assert.deepEqual(plain({ blocks: c.blocks, sources: c.sources, model: c.model }), s, "client reload " + i + " " + JSON.stringify(t));
      again = c;
    }
    assert.deepEqual(server(s), s, "server twice " + JSON.stringify(t));
    assert.equal(plainText(plainText(t, 600), 600), plainText(t, 600));
  }
});

test("parity: the reviewer's music strings survive unchanged on both sides", () => {
  for (const t of ["F# minor, then C#7", "Hijaz_kar", "2nd < 3rd"]) {
    const raw = { blocks: [{ text: t, sources: [0] }], sources: [{ url: "https://example.org/", title: t }] };
    assert.equal(server(raw).blocks[0].text, t);
    assert.equal(client(raw).blocks[0].text, t);
    assert.equal(client(raw).sources[0].title, t);
  }
});

test("parity: what the server sends, the client accepts unchanged on receipt", () => {
  for (const t of TEXTS) {
    const s = server({ blocks: [{ text: t, sources: [0, 1] }, { text: "second", sources: [1] }], sources: [{ url: "https://example.org/a", title: t }, { url: "https://youtu.be/x", title: "v" }], model: "M" });
    if (!s) continue;
    assert.deepEqual(client(s), s, JSON.stringify(t));
  }
});

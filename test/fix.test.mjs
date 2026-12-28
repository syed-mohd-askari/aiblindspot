import test from "node:test";
import assert from "node:assert/strict";
import { pathFor } from "../src/fix.mjs";
import { stripShellNoise, countWords } from "../src/score.mjs";

test("pathFor maps URLs to safe relative paths", () => {
  assert.equal(pathFor("https://x.test/"), "index");
  assert.equal(pathFor("https://x.test/pricing"), "pricing");
  assert.equal(pathFor("https://x.test/a/b/c/"), "a/b/c");
  assert.equal(pathFor("not a url"), "index");
});

test("pathFor never escapes the output directory", () => {
  for (const u of [
    "https://x.test/../../etc/passwd",
    "https://x.test/%2e%2e/%2e%2e/secret",
    "https://x.test/..%2f..%2fsecret",
    "https://x.test/./a/../b",
  ]) {
    const rel = pathFor(u);
    assert.doesNotMatch(rel, /(^|\/)\.\.(\/|$)/);
    assert.doesNotMatch(rel, /^\/|^[a-zA-Z]:/);
  }
});

test("pathFor sanitises odd characters and disambiguates query strings", () => {
  const a = pathFor("https://x.test/blog/my post!?id=1");
  const b = pathFor("https://x.test/blog/my post!?id=2");
  assert.ok(!/[^a-zA-Z0-9._/-]/.test(a));
  assert.notEqual(a, b);
  assert.match(a, /^blog\/my-post-*-[0-9a-f]{6}$/);
  const c = pathFor("https://x.test/?page=2");
  assert.match(c, /^index-[0-9a-f]{6}$/);
  const d = pathFor("https://x.test/caf%C3%A9");
  assert.match(d, /^caf/);
});

test("ellipsis loading text is stripped but the word loading in copy is kept", () => {
  assert.equal(countWords(stripShellNoise("Loading…")), 0);
  assert.equal(countWords(stripShellNoise("Loading...")), 0);
  assert.equal(countWords(stripShellNoise("loading")), 0);
  assert.ok(countWords(stripShellNoise("Loading dock access for trucks. Fast loading on every job.")) >= 10);
});

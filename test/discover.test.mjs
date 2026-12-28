import test from "node:test";
import assert from "node:assert/strict";
import { normalizeUrl, originOf, isInternal } from "../src/discover.mjs";

test("normalizeUrl strips fragments, trailing slash, enforces http(s)", () => {
  assert.equal(normalizeUrl("https://Example.com/path/#frag"), "https://example.com/path");
  assert.equal(normalizeUrl("https://example.com/"), "https://example.com/");
  assert.equal(normalizeUrl("https://example.com/a/b/"), "https://example.com/a/b");
  assert.equal(normalizeUrl("mailto:a@b.c"), null);
  assert.equal(normalizeUrl("javascript:void(0)"), null);
  assert.equal(normalizeUrl("/rel?x=1", "https://example.com/dir/page"), "https://example.com/rel?x=1");
});

test("originOf", () => {
  assert.equal(originOf("https://www.example.com/a"), "https://www.example.com");
  assert.equal(originOf("nope"), null);
});

test("isInternal treats www and apex as the same site", () => {
  assert.equal(isInternal("https://www.example.com/a", "https://example.com"), true);
  assert.equal(isInternal("https://example.com/a", "https://www.example.com"), true);
  assert.equal(isInternal("https://other.com/a", "https://example.com"), false);
  assert.equal(isInternal("https://example.com.evil.com/a", "https://example.com"), false);
});

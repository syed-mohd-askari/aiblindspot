import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { renderTerminal, reportMarkdown, reportHtml, ciAdvice, fmt } from "../src/report.mjs";

const fixture = JSON.parse(fs.readFileSync(new URL("../examples/report.json", import.meta.url), "utf8"));

test("renderTerminal shows score, grades and worst page first", () => {
  const out = renderTerminal(fixture);
  assert.match(out, /AI Visibility Score: 18\/100/);
  assert.match(out, /grade F/);
  assert.match(out, /Empty shells \(crawlers get 0 words\): 1\/3 pages\s+\(33%\)/);
  const firstRow = out.split("\n").find((l) => /\b600\b/.test(l));
  assert.ok(firstRow, "worst page row present");
  assert.match(firstRow, /\bF\b/);
  assert.match(firstRow, /demo\.example\/\s*$/);
});

test("renderTerminal respects --verbose and handles unscored reports", () => {
  const out = renderTerminal(fixture, { verbose: true });
  assert.match(out, /demo\.example\/pricing/);
  assert.match(out, /demo\.example\/about/);
  const empty = { url: "https://x.test/", summary: { ...fixture.summary, score: null, grade: "?" }, pages: [] };
  assert.match(renderTerminal(empty), /Could not score this site/);
});

test("reportMarkdown has the table sorted worst-first and explanation", () => {
  const md = reportMarkdown(fixture);
  assert.match(md, /^# AI Blind Spot report — https:\/\/demo\.example\//);
  assert.match(md, /\*\*AI Visibility Score: 18\/100 \(grade F\)\*\*/);
  const rows = md.split("\n").filter((l) => l.startsWith("| ") && l.includes("demo.example"));
  assert.equal(rows.length, 3);
  assert.match(rows[0], /demo\.example\/\s*\|$/);
  assert.match(rows[0], /\| 0 \| F \| 0 \| 600 \| 600 \|/);
  assert.match(rows[2], /\| 100 \| A \| 100 \| 100 \| 0 \|/);
  assert.match(md, /How to read this/);
});

test("reportHtml is self-contained and escapes the URL", () => {
  const html = reportHtml(fixture);
  assert.match(html, /^<!doctype html>/);
  assert.match(html, /<style>/);
  assert.doesNotMatch(html, /<script/);
  assert.doesNotMatch(html, /src="http/);
  assert.match(html, /demo\.example\/pricing/);
  const evil = JSON.parse(JSON.stringify(fixture));
  evil.url = "https://x.test/<script>alert(1)</script>";
  const escaped = reportHtml(evil);
  assert.doesNotMatch(escaped, /<script>alert/);
  assert.match(escaped, /&lt;script&gt;alert\(1\)/);
});

test("ciAdvice and fmt helpers", () => {
  assert.match(ciAdvice(95), /looks good/);
  assert.match(ciAdvice(60), /Partly visible/);
  assert.match(ciAdvice(10), /--fix/);
  assert.equal(fmt(null), "—");
  assert.equal(fmt(1234), "1,234");
});

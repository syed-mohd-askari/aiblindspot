import test from "node:test";
import assert from "node:assert/strict";
import { stripShellNoise, countWords, gradeFor, scorePage, summarize, MIN_RENDERED_WORDS } from "../src/score.mjs";

test("stripShellNoise removes SPA shells", () => {
  assert.equal(countWords(stripShellNoise("You need to enable JavaScript to run this app.")), 0);
  assert.equal(countWords(stripShellNoise("Please enable JavaScript to use this app.")), 0);
  assert.equal(countWords(stripShellNoise("Loading...")), 0);
  assert.equal(countWords(stripShellNoise("Enable JavaScript and cookies to continue")), 0);
});

test("stripShellNoise keeps real copy", () => {
  const t = "We help professionals stand out with ATS-optimized resumes and LinkedIn optimization.";
  assert.equal(countWords(stripShellNoise(t)), countWords(t));
});

test("countWords handles empty / whitespace", () => {
  assert.equal(countWords(""), 0);
  assert.equal(countWords("   \n  "), 0);
  assert.equal(countWords("one two three"), 3);
});

test("gradeFor thresholds", () => {
  assert.equal(gradeFor(100), "A");
  assert.equal(gradeFor(90), "A");
  assert.equal(gradeFor(89), "B");
  assert.equal(gradeFor(75), "B");
  assert.equal(gradeFor(74), "C");
  assert.equal(gradeFor(50), "C");
  assert.equal(gradeFor(49), "D");
  assert.equal(gradeFor(25), "D");
  assert.equal(gradeFor(24), "F");
  assert.equal(gradeFor(0), "F");
});

const words = (n) => Array.from({ length: n }, (_, i) => "word").join(" ");

test("scorePage: empty shell scores 0 / F", () => {
  const p = scorePage({
    url: "https://x.test/", renderedText: words(500), crawlerText: "You need to enable JavaScript to run this app.",
    renderedStatus: 200, crawlerStatus: 200,
  });
  assert.equal(p.score, 0);
  assert.equal(p.grade, "F");
  assert.equal(p.renderedWords, 500);
  assert.equal(p.crawlerWords, 0);
  assert.equal(p.hiddenWords, 500);
  assert.equal(p.status, "blind");
});

test("scorePage: visible page scores 100 / A", () => {
  const p = scorePage({ url: "https://x.test/", renderedText: words(300), crawlerText: words(300) });
  assert.equal(p.score, 100);
  assert.equal(p.grade, "A");
  assert.equal(p.hiddenWords, 0);
  assert.equal(p.status, "visible");
});

test("scorePage: partial visibility", () => {
  const p = scorePage({ url: "https://x.test/", renderedText: words(400), crawlerText: words(100) });
  assert.equal(p.score, 25);
  assert.equal(p.grade, "D");
  assert.equal(p.status, "blind");
});

test("scorePage: tiny pages are n/a and excluded from judging", () => {
  const p = scorePage({ url: "https://x.test/", renderedText: words(MIN_RENDERED_WORDS - 1), crawlerText: "" });
  assert.equal(p.score, null);
  assert.equal(p.grade, "n/a");
  assert.equal(p.status, "tiny");
});

test("scorePage: unreachable page", () => {
  const p = scorePage({ url: "https://x.test/", renderedText: "", crawlerText: "", renderedError: "dns_failed" });
  assert.equal(p.score, null);
  assert.equal(p.grade, "?");
  assert.equal(p.status, "unreachable");
  assert.equal(p.error, "dns_failed");
});

test("scorePage: crawler variant failing counts as 0 but page still judged", () => {
  const p = scorePage({
    url: "https://x.test/", renderedText: words(200), crawlerText: "",
    renderedStatus: 200, crawlerError: "timeout",
  });
  assert.equal(p.score, 0);
  assert.equal(p.crawlerWords, 0);
  assert.match(p.note, /crawler variant failed/);
});

test("summarize: weighted site score + empty shells", () => {
  const pages = [
    scorePage({ url: "a", renderedText: words(500), crawlerText: "" }),          // 0, 500 words
    scorePage({ url: "b", renderedText: words(300), crawlerText: words(300) }),   // 100, 300 words
    scorePage({ url: "c", renderedText: words(5), crawlerText: "" }),             // n/a
    scorePage({ url: "d", renderedText: "", crawlerText: "", renderedError: "x" }), // unreachable
  ];
  const s = summarize(pages);
  assert.equal(s.pages, 4);
  assert.equal(s.judgedPages, 2);
  assert.equal(s.unreachablePages, 1);
  assert.equal(s.emptyShellPages, 1);
  assert.equal(s.emptyShellPct, 50);
  // weighted: (0*500 + 100*300) / 800 = 37.5 -> 38
  assert.equal(s.score, 38);
  assert.equal(s.grade, "D");
  assert.equal(s.totalRenderedWords, 805);
  assert.equal(s.totalCrawlerWords, 300);
  assert.equal(s.hiddenWords, 505);
  assert.equal(s.worstPages[0].url, "a");
});

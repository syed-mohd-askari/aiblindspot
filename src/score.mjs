const SHELL_NOISE = [
  /you need to enable javascript to run this app\.?/gi,
  /please enable javascript(?: to (?:run|use) this app| and reload)?\.?/gi,
  /enable javascript and cookies to continue\.?/gi,
  /javascript is (?:disabled|required|not enabled)\.?/gi,
  /your browser (?:does not|doesn't) support javascript\.?/gi,
  /this (?:app|site|page) requires javascript\.?/gi,
  /\bloading(?:\s*(?:\.{3}|…))+/gi,
  /^\s*loading\s*$/gim,
];

export function stripShellNoise(text) {
  let t = String(text || "");
  for (const re of SHELL_NOISE) t = t.replace(re, " ");
  return t.replace(/\s+/g, " ").trim();
}

export function countWords(text) {
  const t = String(text || "").trim();
  if (!t) return 0;
  return t.split(/\s+/).filter(Boolean).length;
}

export function gradeFor(pct) {
  if (pct >= 90) return "A";
  if (pct >= 75) return "B";
  if (pct >= 50) return "C";
  if (pct >= 25) return "D";
  return "F";
}

export const MIN_RENDERED_WORDS = 20;

export function scorePage({ url, renderedText, crawlerText, renderedTitle, crawlerTitle, crawlerStatus, renderedStatus, crawlerError, renderedError }) {
  const renderedWords = countWords(renderedText);
  const crawlerClean = stripShellNoise(crawlerText);
  const crawlerWords = countWords(crawlerClean);
  const hiddenWords = Math.max(0, renderedWords - crawlerWords);

  if (renderedError) {
    return {
      url,
      score: null,
      grade: "?",
      status: "unreachable",
      renderedWords: 0,
      crawlerWords: 0,
      hiddenWords: 0,
      visiblePct: null,
      renderedStatus: renderedStatus ?? null,
      crawlerStatus: crawlerStatus ?? null,
      renderedTitle: renderedTitle ?? null,
      crawlerTitle: crawlerTitle ?? null,
      error: renderedError,
      note: "page could not be fetched",
    };
  }

  if (renderedWords < MIN_RENDERED_WORDS) {
    return {
      url,
      score: null,
      grade: "n/a",
      status: "tiny",
      renderedWords,
      crawlerWords,
      hiddenWords,
      visiblePct: null,
      renderedStatus: renderedStatus ?? null,
      crawlerStatus: crawlerStatus ?? null,
      renderedTitle: renderedTitle ?? null,
      crawlerTitle: crawlerTitle ?? null,
      note: "too little rendered text to judge",
    };
  }

  const rawPct = (crawlerWords / renderedWords) * 100;
  const visiblePct = Math.max(0, Math.min(100, rawPct));
  const score = Math.round(visiblePct);
  const status = score >= 90 ? "visible" : score >= 50 ? "partial" : "blind";

  return {
    url,
    score,
    grade: gradeFor(score),
    status,
    renderedWords,
    crawlerWords,
    hiddenWords,
    visiblePct,
    renderedStatus: renderedStatus ?? null,
    crawlerStatus: crawlerStatus ?? null,
    renderedTitle: renderedTitle ?? null,
    crawlerTitle: crawlerTitle ?? null,
    error: crawlerError || null,
    note: crawlerError ? "crawler variant failed; counted as 0 words" : "",
  };
}

export function summarize(pages) {
  const scored = pages.filter((p) => typeof p.score === "number");
  const totalWeight = scored.reduce((a, p) => a + p.renderedWords, 0);
  const weighted = totalWeight
    ? Math.round(scored.reduce((a, p) => a + p.score * p.renderedWords, 0) / totalWeight)
    : null;
  const totalRenderedWords = pages.reduce((a, p) => a + (p.renderedWords || 0), 0);
  const totalCrawlerWords = pages.reduce((a, p) => a + (p.crawlerWords || 0), 0);
  const hiddenWords = pages.reduce((a, p) => a + (p.hiddenWords || 0), 0);
  const emptyShells = pages.filter((p) => (p.renderedWords || 0) >= MIN_RENDERED_WORDS && (p.crawlerWords || 0) === 0).length;
  const judged = pages.filter((p) => (p.renderedWords || 0) >= MIN_RENDERED_WORDS).length;
  const unreachable = pages.filter((p) => p.status === "unreachable").length;
  const worst = [...scored].sort((a, b) => a.score - b.score || b.hiddenWords - a.hiddenWords).slice(0, 5);
  return {
    score: weighted,
    grade: weighted === null ? "?" : gradeFor(weighted),
    pages: pages.length,
    judgedPages: judged,
    unreachablePages: unreachable,
    emptyShellPages: judged ? emptyShells : 0,
    emptyShellPct: judged ? Math.round((emptyShells / judged) * 100) : 0,
    totalRenderedWords,
    totalCrawlerWords,
    hiddenWords,
    hiddenPct: totalRenderedWords ? Math.round((hiddenWords / totalRenderedWords) * 100) : 0,
    worstPages: worst,
  };
}

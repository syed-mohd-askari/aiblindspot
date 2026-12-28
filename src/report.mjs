export function fmt(n) {
  if (n === null || n === undefined) return "—";
  return Number(n).toLocaleString("en-US");
}

export function pad(s, w, right = false) {
  s = String(s);
  if (s.length >= w) return s;
  return right ? " ".repeat(w - s.length) + s : s + " ".repeat(w - s.length);
}

const GRADE_COLOR = { A: 32, B: 36, C: 33, D: 31, F: 31, "n/a": 90, "?": 90 };
const useColor = () => process.stdout.isTTY && !process.env.NO_COLOR;
export function colorGrade(g) {
  if (!useColor()) return g;
  const c = GRADE_COLOR[g] ?? 37;
  return `\x1b[${c}m${g}\x1b[0m`;
}

function shortUrl(u, max = 44) {
  try {
    const x = new URL(u);
    const p = x.pathname === "/" ? "/" : x.pathname;
    const s = x.hostname.replace(/^www\./, "") + p;
    return s.length > max ? s.slice(0, max - 1) + "…" : s;
  } catch {
    return u.length > max ? u.slice(0, max - 1) + "…" : u;
  }
}

export function renderTerminal(report, { verbose = false } = {}) {
  const s = report.summary;
  const out = [];
  out.push("");
  out.push(`AI Blind Spot — ${report.url}`);
  out.push("=".repeat(Math.min(72, 18 + report.url.length)));
  if (s.score === null) {
    out.push("  Could not score this site (no pages with readable rendered text).");
  } else {
    out.push(`  AI Visibility Score: ${s.score}/100  (grade ${colorGrade(s.grade)})`);
    out.push(`  Pages judged: ${s.pages}${s.unreachablePages ? ` (${s.unreachablePages} unreachable)` : ""}`);
    out.push(`  Empty shells (crawlers get 0 words): ${s.emptyShellPages}/${s.judgedPages} pages  (${s.emptyShellPct}%)`);
    out.push(`  Words a human sees: ${fmt(s.totalRenderedWords)}  •  Words a non-JS crawler gets: ${fmt(s.totalCrawlerWords)}  •  Hidden: ${fmt(s.hiddenWords)} (${s.hiddenPct}%)`);
    out.push("");
    out.push(`  ${pad("SCORE", 5)} ${pad("GRADE", 5)} ${pad("CRAWLER", 8, true)} ${pad("RENDERED", 9, true)} ${pad("HIDDEN", 8, true)}  PAGE`);
    out.push("  " + "-".repeat(78));
    const rows = verbose ? report.pages : [...report.pages].sort((a, b) => (a.score ?? 101) - (b.score ?? 101)).slice(0, 20);
    for (const p of rows) {
      const sc = p.score === null ? (p.grade === "?" ? "  ? " : "n/a") : pad(p.score, 5, true);
      out.push(`  ${pad(sc, 5)} ${pad(colorGrade(p.grade), 5)} ${pad(fmt(p.crawlerWords), 8, true)} ${pad(fmt(p.renderedWords), 9, true)} ${pad(fmt(p.hiddenWords), 8, true)}  ${shortUrl(p.url)}`);
    }
    if (!verbose && report.pages.length > 20) out.push(`  … and ${report.pages.length - 20} more (use --verbose to list all)`);
  }
  out.push("");
  return out.join("\n");
}

export function reportMarkdown(report, { fixNote } = {}) {
  const s = report.summary;
  const lines = [];
  lines.push(`# AI Blind Spot report — ${report.url}`);
  lines.push("");
  lines.push(`Generated ${report.generatedAt}`);
  lines.push("");
  if (s.score !== null) {
    lines.push(`**AI Visibility Score: ${s.score}/100 (grade ${s.grade})**`);
    lines.push("");
    lines.push(`- Pages judged: ${s.pages}${s.unreachablePages ? ` (${s.unreachablePages} unreachable)` : ""}`);
    lines.push(`- Empty shells (crawlers get 0 words): **${s.emptyShellPages}/${s.judgedPages}** pages (${s.emptyShellPct}%)`);
    lines.push(`- Words a human sees: ${s.totalRenderedWords} · Words a non-JS crawler gets: ${s.totalCrawlerWords} · Hidden: ${s.hiddenWords} (${s.hiddenPct}%)`);
    lines.push("");
    lines.push("## Pages");
    lines.push("");
    lines.push("| Score | Grade | Crawler words | Rendered words | Hidden | Page |");
    lines.push("|---:|:---:|---:|---:|---:|---|");
    const sorted = [...report.pages].sort((a, b) => (a.score ?? 101) - (b.score ?? 101));
    for (const p of sorted) {
      lines.push(`| ${p.score ?? "n/a"} | ${p.grade} | ${p.crawlerWords} | ${p.renderedWords} | ${p.hiddenWords} | ${p.url} |`);
    }
    lines.push("");
    lines.push("## How to read this");
    lines.push("");
    lines.push("- **Crawler words** = text a plain HTTP fetch of the raw HTML contains (what a crawler that does not execute JavaScript reads: GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot — measured as Blood Browser with JavaScript disabled).");
    lines.push("- **Rendered words** = text a real browser shows after JavaScript runs (what a human sees).");
    lines.push("- **Score** = crawler words ÷ rendered words (weighted by page size). 100 = everything a human reads is also in the HTML.");
    lines.push("");
  } else {
    lines.push("No page could be scored.");
    lines.push("");
  }
  if (fixNote) { lines.push(fixNote); lines.push(""); }
  return lines.join("\n");
}

export function reportHtml(report) {
  const s = report.summary;
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sorted = [...report.pages].sort((a, b) => (a.score ?? 101) - (b.score ?? 101));
  const rows = sorted.slice(0, 200).map((p) => `<tr><td class="num">${p.score ?? "n/a"}</td><td><span class="g g${p.grade}">${esc(p.grade)}</span></td><td class="num">${p.crawlerWords.toLocaleString()}</td><td class="num">${p.renderedWords.toLocaleString()}</td><td class="num">${p.hiddenWords.toLocaleString()}</td><td class="u">${esc(p.url)}</td></tr>`).join("\n");
  const score = s.score === null ? "?" : s.score;
  const dial = s.score === null ? 0 : s.score;
  const color = s.score === null ? "#888" : s.score >= 90 ? "#16a34a" : s.score >= 50 ? "#d97706" : "#dc2626";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AI Blind Spot — ${esc(report.url)}</title>
<style>
:root{color-scheme:light dark}
*{box-sizing:border-box}
body{margin:0;font:16px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#0b0d12;color:#e6e8ee}
.wrap{max-width:980px;margin:0 auto;padding:40px 20px}
h1{font-size:22px;margin:0 0 4px;font-weight:650}
.url{color:#8b93a7;word-break:break-all;font-size:14px}
.hero{display:flex;gap:28px;align-items:center;margin:28px 0;flex-wrap:wrap}
.dial{width:170px;height:170px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(${color} ${dial}%, #20242e 0);position:relative;flex:none}
.dial:after{content:"";position:absolute;inset:12px;border-radius:50%;background:#0b0d12}
.dial b{position:relative;z-index:1;font-size:44px;letter-spacing:-1px}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;flex:1}
.stat{background:#141823;border:1px solid #202636;border-radius:12px;padding:12px 14px}
.stat .k{color:#8b93a7;font-size:12px;text-transform:uppercase;letter-spacing:.06em}
.stat .v{font-size:24px;font-weight:650;margin-top:2px}
table{width:100%;border-collapse:collapse;margin-top:14px;font-size:14px}
th{text-align:left;color:#8b93a7;font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:.05em;border-bottom:1px solid #202636;padding:8px 6px}
td{padding:8px 6px;border-bottom:1px solid #171b26}
.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.u{word-break:break-all;color:#aab2c5}
.g{display:inline-block;min-width:24px;text-align:center;border-radius:6px;padding:1px 5px;font-weight:700;font-size:12px}
.gA{background:#12351f;color:#4ade80}.gB{background:#1f2f12;color:#a3e635}.gC{background:#3a2c0b;color:#fbbf24}.gD,.gF{background:#3b1414;color:#f87171}.gn\/a,.g\?{background:#222;color:#999}
footer{margin-top:26px;color:#6b7387;font-size:13px}
</style></head><body><div class="wrap">
<h1>AI Blind Spot</h1><div class="url">${esc(report.url)}</div>
<div class="hero"><div class="dial"><b>${score}</b></div>
<div class="stats">
<div class="stat"><div class="k">AI visibility score</div><div class="v">${score}/100 · ${esc(s.grade)}</div></div>
<div class="stat"><div class="k">Empty shells</div><div class="v">${s.emptyShellPages}/${s.judgedPages} pages</div></div>
<div class="stat"><div class="k">Words hidden by JS</div><div class="v">${s.hiddenWords.toLocaleString()}</div></div>
<div class="stat"><div class="k">Crawler / human words</div><div class="v">${s.totalCrawlerWords.toLocaleString()} / ${s.totalRenderedWords.toLocaleString()}</div></div>
</div></div>
<table><thead><tr><th>Score</th><th>Grade</th><th>Crawler</th><th>Rendered</th><th>Hidden</th><th>Page</th></tr></thead><tbody>
${rows}
</tbody></table>
<footer>Generated ${esc(report.generatedAt)} · Crawler words = text in the raw HTML a non-JS crawler (GPTBot, ClaudeBot, PerplexityBot) receives · Rendered = what a browser shows after JavaScript · measured with Blood Browser (JS on vs off). One page is a proxy, not a replay of any vendor crawler.</footer>
</div></body></html>`;
}

export function ciAdvice(score) {
  if (score >= 90) return "AI visibility looks good — the HTML alone carries the page.";
  if (score >= 50) return "Partly visible: a big share of the page's words only arrive via JavaScript. Add SSR/prerender or a markdown mirror.";
  return "Mostly blind to AI crawlers: the HTML is an empty shell. Add SSR/prerender or generate an agent mirror (`aiblindspot <url> --fix`).";
}

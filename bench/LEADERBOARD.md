# AI Blind Spot — 12-site benchmark leaderboard

> One page per site, audited 2026-12-28 with `blood-browser text --json` (JS on) vs `blood-browser text --json --no-javascript` (JS off).
> Raw data: `bench/report/report.json`, `bench/report/report.md`, `bench/report/report.html`. Site list: `bench/sites-12.txt`.
> Sites were found via DuckDuckGo `site:lovable.app` / `site:base44.app` and are **not** cherry-picked by score — the first 12 that resolved were used. **Small sample, one page per site** — treat it as a demo, not a census.

## Headline

| Metric | Value |
|---|---:|
| Site score (weighted) | **17 / 100 (F)** |
| Empty shells (0 crawler words) | **6 of 11 judged pages (55%)** |
| Pages graded F (below 25) | **9 of 11 judged** |
| Human words → crawler words | **4,719 → 788** |
| Words hidden by JavaScript | **3,931 (83%)** |
| Base44 sites at 0 words | **5 of 5** |
| Lovable sites at 0 words | **1 of 7** (plus 2 partial at 1 and 12) |

## Table (worst first)

| # | Site | Platform | Score | Grade | Crawler words | Human words | Hidden |
|---:|---|---|---:|---|---:|---:|---:|
| 1 | remycareers.base44.app | Base44 | 0 | F | 0 | 1,421 | 1,421 (100%) |
| 2 | d9ai.lovable.app/demo | Lovable | 0 | F | 0 | 619 | 619 (100%) |
| 3 | the-marketplace.lovable.app | Lovable | 12 | F | 167 | 1,339 | 1,172 (88%) |
| 4 | marketingsaas.lovable.app | Lovable | 1 | F | 2 | 275 | 273 (99%) |
| 5 | wwwe.lovable.app | Lovable | 1 | F | 2 | 145 | 143 (99%) |
| 6 | uottawa.base44.app | Base44 | 0 | F | 0 | 146 | 146 (100%) |
| 7 | blooop.base44.app | Base44 | 0 | F | 0 | 73 | 73 (100%) |
| 8 | sccaraltracker.base44.app | Base44 | 0 | F | 0 | 35 | 35 (100%) |
| 9 | yuva.base44.app | Base44 | 0 | F | 0 | 31 | 31 (100%) |
| 10 | hrsoftware.lovable.app | Lovable | 100 | A | 280 | 280 | 0 (0%) |
| 11 | academy.lovable.app | Lovable | 100 | A | 337 | 337 | 0 (0%) |
| 12 | crucial.lovable.app | Lovable | n/a | n/a | 0 | 18 | 18 — too few words to judge |

`n/a` = page renders under 20 words, excluded from the site score.
Site score = weighted average of page scores (weight = human words), so `remycareers` (0/1,421) drags the site to 17.

## What the numbers say

- **A blank page for AI, a full page for people.** `remycareers.base44.app` shows a human 1,421 words (resume services, pricing, how it works). The raw HTML has 0. `d9ai.lovable.app/demo` shows 619 words about an AI voice receptionist; the raw HTML has 0.
- **Base44 5/5 blind on this sample.** Every Base44 site returned 0 readable words without JS.
- **Lovable is not uniformly blind.** `academy.lovable.app` and `hrsoftware.lovable.app` carried all their copy in the HTML (score 100) — so a 100 is achievable on the platform; it just isn't the default. `the-marketplace` leaks only nav/footer words (167 of 1,339).
- **Crawlers see a different `<title>` too.** On `d9ai.lovable.app/demo` the browser title is "SmartCall AI Demo | See Our AI Voice Receptionist in Action" but the raw-HTML title is "The Real Leverage — AI Automation & Voice Agents" (a template leftover). Two Lovable sites still serve the template default title "Lovable App". Search engines and AI crawlers read the second one.
- **These are first-world errors in production.** Not test apps: a career service, a voice-AI demo, a campus events app, a fidget toy store (FidgetCraft), a lab manager, an ARAL progress tracker, a marketplace.

## Reproduce

```sh
node src/cli.mjs --urls bench/sites-12.txt --verbose --out bench/report
```

Takes ~46 s for 12 pages (4 parallel). Numbers will drift slightly as the sites are edited or taken down.

## Caveats

- One page per site, n = 12; not a random sample of all vibe-coded sites.
- "Crawler words" = Blood Browser text with JavaScript disabled — a proxy for raw HTML, not a replay of any vendor crawler (see README "How the number is measured").
- Sites were live on 2026-12-28; owners may have already fixed or updated them since.

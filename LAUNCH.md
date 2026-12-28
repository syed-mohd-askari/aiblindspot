# LAUNCH.md — launch assets for `aiblindspot` (drafts only)

> **Status: DRAFTS — nothing here is published.** Requires user approval before any repo push, npm publish, or post.
> Product: `aiblindspot` v0.1.0, MIT, Node ≥20, zero runtime deps, built on Blood Browser.
> All numbers below come from `bench/LEADERBOARD.md` / `bench/report/report.json` (12 real Lovable/Base44 sites, 2026-12-28).

---

## 1. Show HN

**Title (≤80 chars):**

```
Show HN: See your website the way AI crawlers see it
```

**Body (first comment):**

Hi HN,

AI crawlers (GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot) fetch your raw HTML and don't run JavaScript. If your site is a Lovable / Base44 / Bolt / v0 / Replit app or any client-rendered SPA, the raw HTML is basically an empty shell — humans see a full page, crawlers see ~0 words.

I built `aiblindspot` to make that measurable and fixable:

- crawls the whole site (links + sitemap/robots)
- for each page renders it twice with Blood Browser (JS on = human view, JS off = crawler view)
- scores 0–100 (crawler words ÷ rendered words, weighted by page size), grades A–F, and counts the words hidden by JS
- writes `report.md`, `report.json`, and a self-contained `report.html` score card
- `--fail-under` exits 10 for CI
- `--fix` writes a static "agent mirror" (prerendered HTML + .md per page + llms.txt) you can deploy

I ran it on 12 real Lovable/Base44 sites found via DuckDuckGo (not cherry-picked — first 12 that resolved, one page each):

- site score 17/100 (F)
- 6 of 11 judged pages are empty shells (55%)
- 4,719 words for humans vs 788 words in the raw HTML → 83% hidden
- 5/5 Base44 sites returned 0 words; `remycareers.base44.app` shows a human 1,421 words and a crawler 0
- the two sites that scored 100 are both Lovable — the platform *can* ship readable HTML, it just often doesn't

A nice detail: on one site the `<title>` a crawler gets is a leftover template name ("The Real Leverage — AI Automation & Voice Agents") while the browser shows the real page title. Two other sites still serve "Lovable App" as the title.

What it is not: this is a proxy, not a replay of any vendor crawler — vendor docs don't publish a JS policy, so the claim rests on practitioner measurements (Vercel/MERJ, Glenn Gabe, Search Engine World decoy test). Googlebot renders in a separate queue, which is why the score is about AI crawlers.

Links: https://github.com/syed-mohd-askari/aiblindspot · https://www.npmjs.com/package/aiblindspot · https://github.com/syed-mohd-askari/aiblindspot#readme · leaderboard https://github.com/syed-mohd-askari/aiblindspot/blob/main/bench/LEADERBOARD.md

`npx aiblindspot https://your-site.com` — needs Blood Browser installed (`npm i -g @context-dot-dev/blood-browser`).

Happy to hear: is "whole-site, one command, CI-able, with a fix" the right shape? What would you check next?

---

## 2. X / Twitter thread

**1/**
Your site is invisible to AI and you don't know it.

I tested 12 vibe-coded sites. 9 of them scored below 25/100 with AI crawlers — one shows humans 1,421 words and crawlers 0.

GPTBot, ClaudeBot, PerplexityBot don't run JavaScript. If your HTML is an empty React shell, they read ~0 words.

I built a tool for that → `aiblindspot`. 🧵

**2/**
On 12 real Lovable / Base44 sites found via DDG:

→ site score 17/100 (F)
→ 6 of 11 pages are empty shells
→ 4,719 words for humans, 788 in raw HTML
→ 83% hidden
→ 5/5 Base44 sites: 0 words

Not cherry-picked: first 12 that resolved.

**3/**
The wild part: on one site the title a crawler gets is a leftover template —
"AI Automation & Voice Agents" — while the browser title is the real page.
Two other sites ship "Lovable App" as their title.

Crawlers read a different site than you do.

**4/**
`npx aiblindspot https://your-site.com`

→ crawls links + sitemap
→ renders every page twice (JS on vs off)
→ score, grade, hidden words
→ report.md / report.json / report.html
→ `--fail-under 80` for CI
→ `--fix` generates a static mirror (prerendered HTML + .md + llms.txt)

**5/**
Built on Blood Browser — a 26 MB headless browser. Whole 12-site audit takes ~46 s.

Two other Lovable sites scored 100 — the fix is achievable on the platform, it's just not the default.

Repo: github.com/syed-mohd-askari/aiblindspot
npm: npmjs.com/package/aiblindspot
Benchmark: github.com/syed-mohd-askari/aiblindspot/blob/main/bench/LEADERBOARD.md

Feedback welcome.

---

## 3. README landing hero (optional polish)

Current hero in `README.md` is already the terminal block with the 17/100 example. Suggested addition right under the intro:

```
[![npm version](https://img.shields.io/badge/npm-aiblindspot-cb3837)](...)   ← only after publish
```

And a one-line pointer after the benchmark table:

> Full table, per-page numbers and caveats: [`bench/LEADERBOARD.md`](bench/LEADERBOARD.md).

(No external images in the repo itself — the share card is generated locally.)

---

## 4. Launch checklist

- [x] Local git repo, commit `02e4345`, author `syed-mohd-askari <syed-mohd-askari@users.noreply.github.com>` (2026-12-29).
- [x] `npm pack --dry-run` → 10 files, 15.9 kB; `examples/` and `bench/` stay out of the npm tarball (they live in the repo).
- [x] Public GitHub repo created + pushed: https://github.com/syed-mohd-askari/aiblindspot (`main`, 23 files).
- [x] Repo topics: `ai-crawlers`, `gptbot`, `claudebot`, `perplexitybot`, `llms-txt`, `seo`, `javascript`, `ssr`, `blood-browser`, `cli`; homepage set to README.
- [x] npm published: **aiblindspot@0.1.0** — https://www.npmjs.com/package/aiblindspot (2FA via web auth; verified with `npm view`).
- [ ] README/LAUNCH link updates committed + pushed (repo/npm badges, npm link, real links in Show HN body + X thread).
- [ ] Post Show HN (Tue–Thu morning US time) → then share in r/webdev, r/lovable, Lovable/Base44 Discords, X thread. **Needs user approval + user's HN account.**
- [ ] After launch: submit `aiblindspot` to Blood Browser's "built with Blood Browser" list (if one exists) — check repo.

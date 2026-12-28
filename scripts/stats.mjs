#!/usr/bin/env node
// Collects public repo + npm stats into stats/ so the README can show them as badges.
// Runs daily from .github/workflows/stats.yml (GITHUB_TOKEN comes from the workflow).
import fs from "node:fs";
import path from "node:path";

const PKG = process.env.AIBLINDSPOT_PKG || "aiblindspot";
const REPO = process.env.GITHUB_REPOSITORY || "syed-mohd-askari/aiblindspot";
const TOKEN = process.env.GITHUB_TOKEN || "";
const OUT_DIR = path.resolve("stats");
const HISTORY = path.join(OUT_DIR, "history.json");

const today = new Date().toISOString().slice(0, 10);

async function getJson(url, headers = {}) {
  const r = await fetch(url, { headers: { "user-agent": "aiblindspot-stats", accept: "application/json", ...headers } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

async function npmPoint(period) {
  try {
    const j = await getJson(`https://api.npmjs.org/downloads/point/${period}/${PKG}`);
    if (typeof j.downloads === "number") return j.downloads;
    console.error(`npm ${period}: ${JSON.stringify(j)}`);
    return null;
  } catch (e) {
    console.error(`npm ${period}: ${e.message}`);
    return null;
  }
}

async function ghTraffic(kind) {
  if (!TOKEN) return null;
  try {
    return await getJson(`https://api.github.com/repos/${REPO}/traffic/${kind}`, {
      authorization: `Bearer ${TOKEN}`,
      accept: "application/vnd.github+json",
    });
  } catch (e) {
    console.error(`traffic/${kind}: ${e.message}`);
    return null;
  }
}

async function ghRepo() {
  try {
    const j = await getJson(`https://api.github.com/repos/${REPO}`, TOKEN ? { authorization: `Bearer ${TOKEN}` } : {});
    return { stars: j.stargazers_count ?? null, forks: j.forks_count ?? null, openIssues: j.open_issues_count ?? null, watchers: j.subscribers_count ?? null };
  } catch {
    return null;
  }
}

const fmt = (n) => (n === null || n === undefined ? "n/a" : Number(n).toLocaleString("en-US"));

function badge(label, message, color) {
  return { schemaVersion: 1, label, message: String(message), color };
}

const [day, week, month, views, clones, repo] = await Promise.all([
  npmPoint("last-day"), npmPoint("last-week"), npmPoint("last-month"), ghTraffic("views"), ghTraffic("clones"), ghRepo(),
]);

const entry = {
  date: today,
  npm: { lastDay: day, lastWeek: week, lastMonth: month },
  github: {
    stars: repo?.stars ?? null,
    forks: repo?.forks ?? null,
    openIssues: repo?.openIssues ?? null,
    views14d: views?.count ?? null,
    visitors14d: views?.uniques ?? null,
    clones14d: clones?.count ?? null,
    cloners14d: clones?.uniques ?? null,
  },
};

fs.mkdirSync(OUT_DIR, { recursive: true });
let history = [];
try { history = JSON.parse(fs.readFileSync(HISTORY, "utf8")); } catch {}
if (!Array.isArray(history)) history = [];
history = history.filter((h) => h && h.date !== today);
history.push(entry);
history.sort((a, b) => a.date.localeCompare(b.date));
history = history.slice(-180);

fs.writeFileSync(HISTORY, JSON.stringify(history, null, 2) + "\n");
fs.writeFileSync(path.join(OUT_DIR, "latest.json"), JSON.stringify(entry, null, 2) + "\n");
fs.writeFileSync(path.join(OUT_DIR, "badge-downloads-week.json"), JSON.stringify(badge("npm downloads/week", fmt(week), "cb3837"), null, 2) + "\n");
fs.writeFileSync(path.join(OUT_DIR, "badge-downloads-month.json"), JSON.stringify(badge("npm downloads/month", fmt(month), "cb3837"), null, 2) + "\n");
fs.writeFileSync(path.join(OUT_DIR, "badge-views.json"), JSON.stringify(badge("repo visitors (14d)", fmt(entry.github.visitors14d), "2f81f7"), null, 2) + "\n");

console.log(JSON.stringify(entry, null, 2));

import { runBloodBrowser, parseSingleJson, parseJsonLines } from "./bb.mjs";

export function normalizeUrl(input, base) {
  let u;
  try {
    u = new URL(input, base);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol)) return null;
  u.hash = "";
  if (u.pathname.length > 1) u.pathname = u.pathname.replace(/\/+$/, "");
  return u.toString();
}

export function originOf(url) {
  try {
    const u = new URL(url);
    return u.origin;
  } catch {
    return null;
  }
}

export function isInternal(candidate, origin) {
  try {
    const u = new URL(candidate);
    if (u.origin === origin) return true;
    const host = u.hostname.replace(/^www\./, "");
    const baseHost = new URL(origin).hostname.replace(/^www\./, "");
    return host === baseHost;
  } catch {
    return false;
  }
}

const SKIP_EXT = /\.(?:png|jpe?g|gif|webp|svg|ico|css|js|mjs|json|xml|pdf|zip|gz|tgz|mp[34]|wav|ogg|webm|woff2?|ttf|eot|otf|avif|heic|docx?|xlsx?|pptx?)$/i;
const SKIP_PATH = /\/(?:logout|signout|sign-out|login|signin|sign-in|cart|checkout|account|settings|admin)(?:\/|$)/i;

function useful(url) {
  try {
    const u = new URL(url);
    if (SKIP_EXT.test(u.pathname)) return false;
    if (SKIP_PATH.test(u.pathname)) return false;
    return true;
  } catch {
    return false;
  }
}

export async function fetchSitemapUrls(origin, timeoutMs = 15000) {
  const out = [];
  const seen = new Set();
  const tryFetch = async (url) => {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), timeoutMs);
      const r = await fetch(url, { signal: ctrl.signal, redirect: "follow", headers: { "user-agent": "aiblindspot/0.1" } });
      clearTimeout(t);
      if (!r.ok) return null;
      return await r.text();
    } catch {
      return null;
    }
  };
  const robots = await tryFetch(origin + "/robots.txt");
  const sitemaps = [];
  if (robots) {
    for (const line of robots.split(/\r?\n/)) {
      const m = line.match(/^\s*sitemap:\s*(\S+)/i);
      if (m) sitemaps.push(m[1]);
    }
  }
  sitemaps.push(origin + "/sitemap.xml");
  for (const sm of [...new Set(sitemaps)].slice(0, 5)) {
    const xml = await tryFetch(sm);
    if (!xml) continue;
    if (/<sitemapindex/i.test(xml)) {
      for (const loc of [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((m) => m[1]).slice(0, 10)) {
        const sub = await tryFetch(loc);
        if (!sub) continue;
        for (const l of [...sub.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((m) => m[1])) {
          const n = normalizeUrl(l, origin);
          if (n && isInternal(n, origin) && !seen.has(n)) { seen.add(n); out.push(n); }
        }
      }
    } else {
      for (const loc of [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((m) => m[1])) {
        const n = normalizeUrl(loc, origin);
        if (n && isInternal(n, origin) && !seen.has(n)) { seen.add(n); out.push(n); }
      }
    }
  }
  return out;
}

async function linksFor(url, { js = true, timeoutMs = 30000 } = {}) {
  const args = ["links", url, "--json", "--timeout", String(timeoutMs)];
  if (!js) args.push("--no-javascript");
  const r = await runBloodBrowser(args, { timeoutMs: timeoutMs + 15000 });
  const j = parseSingleJson(r.stdout);
  if (!j || j.error || !Array.isArray(j.data)) return [];
  return j.data;
}

export async function discover(startUrl, { limit = 50, maxDepth = 3, concurrency = 4, log = () => {}, includeSitemap = true } = {}) {
  const origin = originOf(startUrl);
  if (!origin) throw new Error("Invalid URL: " + startUrl);
  const start = normalizeUrl(startUrl, startUrl);
  const seen = new Set([start]);
  const queue = [{ url: start, depth: 0 }];
  const visited = [];
  let sitemapUrls = [];
  if (includeSitemap) {
    try { sitemapUrls = await fetchSitemapUrls(origin); } catch {}
    log(`sitemap: ${sitemapUrls.length} url(s) from robots.txt / sitemap.xml`);
  }
  for (const s of sitemapUrls) {
    if (!seen.has(s) && useful(s)) { seen.add(s); queue.push({ url: s, depth: 1 }); }
  }
  while (queue.length && visited.length < limit) {
    const batch = queue.splice(0, Math.min(concurrency, limit - visited.length));
    const results = await Promise.all(batch.map(async (item) => {
      const links = await linksFor(item.url);
      return { item, links };
    }));
    for (const { item, links } of results) {
      if (visited.length >= limit) break;
      if (!visited.includes(item.url)) visited.push(item.url);
      log(`  crawled ${visited.length}/${limit} ${item.url} (${links.length} links)`);
      if (item.depth >= maxDepth) continue;
      for (const l of links) {
        const n = normalizeUrl(l.url, item.url);
        if (!n || seen.has(n)) continue;
        if (!isInternal(n, origin)) continue;
        if (!useful(n)) continue;
        if (visited.length + queue.length >= limit) continue;
        seen.add(n);
        queue.push({ url: n, depth: item.depth + 1 });
      }
    }
  }
  if (visited.length < limit && sitemapUrls.length) {
    for (const s of sitemapUrls) {
      if (visited.length >= limit) break;
      if (!visited.includes(s) && useful(s)) visited.push(s);
    }
  }
  return visited.slice(0, limit);
}

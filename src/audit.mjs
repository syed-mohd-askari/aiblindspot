import { runBloodBrowser, parseJsonLines } from "./bb.mjs";
import { scorePage, summarize } from "./score.mjs";

function linesByIndex(stdout) {
  const map = new Map();
  for (const j of parseJsonLines(stdout)) {
    if (typeof j.request_id === "number") map.set(j.request_id, j);
  }
  return map;
}

async function batchText(urls, { noJs, concurrency, timeoutMs }) {
  const args = ["text", ...urls, "--json", "--concurrency", String(concurrency), "--timeout", String(timeoutMs)];
  if (noJs) args.push("--no-javascript");
  const r = await runBloodBrowser(args, { timeoutMs: timeoutMs * Math.ceil(urls.length / concurrency) + 60000 });
  const map = linesByIndex(r.stdout);
  return { map, code: r.code, stderr: r.stderr };
}

async function singleText(url, { noJs, timeoutMs }) {
  const args = ["text", url, "--json", "--timeout", String(timeoutMs)];
  if (noJs) args.push("--no-javascript");
  const r = await runBloodBrowser(args, { timeoutMs: timeoutMs + 20000 });
  const j = parseJsonLines(r.stdout).find((x) => !x._parseError && (x.url || x.error)) || null;
  return j;
}

function resultFor(j) {
  if (!j) return { ok: false, error: "no output" };
  if (j.error) return { ok: false, error: j.error.code || j.error.message || "error" };
  return {
    ok: true,
    status: j.status ?? null,
    title: j.title ?? null,
    content: j.content ?? "",
    contentType: j.content_type ?? null,
  };
}

async function fallback(url, { noJs, timeoutMs }) {
  return resultFor(await singleText(url, { noJs, timeoutMs }));
}

export async function auditUrls(urls, { concurrency = 4, timeoutMs = 25000, log = () => {}, onPage = () => {} } = {}) {
  const t0 = Date.now();
  const pages = [];
  const chunkSize = Math.max(1, Math.min(64, concurrency));
  for (let i = 0; i < urls.length; i += chunkSize) {
    const chunk = urls.slice(i, i + chunkSize);
    log(`fetching ${i + 1}-${i + chunk.length} of ${urls.length} (rendered)`);
    const js = await batchText(chunk, { noJs: false, concurrency, timeoutMs });
    const nojs = await batchText(chunk, { noJs: true, concurrency, timeoutMs });
    const jsMap = new Map();
    const nojsMap = new Map();
    chunk.forEach((u, idx) => {
      jsMap.set(u, js.map.get(idx + 1));
      nojsMap.set(u, nojs.map.get(idx + 1));
    });
    for (const u of chunk) {
      const ra = jsMap.get(u);
      const rb = nojsMap.get(u);
      const a = ra ? resultFor(ra) : await fallback(u, { noJs: false, timeoutMs });
      const b = rb ? resultFor(rb) : await fallback(u, { noJs: true, timeoutMs });
      const p = scorePage({
        url: u,
        renderedText: a.ok ? a.content : "",
        crawlerText: b.ok ? b.content : "",
        renderedTitle: a.ok ? a.title : null,
        crawlerTitle: b.ok ? b.title : null,
        renderedStatus: a.ok ? a.status : null,
        crawlerStatus: b.ok ? b.status : null,
        renderedError: a.ok ? null : a.error,
        crawlerError: b.ok ? null : b.error,
      });
      pages.push(p);
      onPage(p);
    }
  }
  const summary = summarize(pages);
  return { url: urls[0], generatedAt: new Date().toISOString(), elapsedMs: Date.now() - t0, summary, pages };
}

import { spawn, execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const require = createRequire(import.meta.url);

const PKG = path.join("@context-dot-dev", "blood-browser", "launcher.cjs");
const launcherIn = (modulesDir) => path.join(modulesDir, PKG);

let cachedGlobalRoot;
function globalNpmRoot() {
  if (cachedGlobalRoot !== undefined) return cachedGlobalRoot;
  cachedGlobalRoot = null;
  const npmCmd = process.platform === "win32" ? path.join(path.dirname(process.execPath), "npm.cmd") : "npm";
  try {
    const out = execFileSync(npmCmd, ["root", "-g"], { encoding: "utf8", timeout: 8000, stdio: ["ignore", "pipe", "ignore"], windowsHide: true });
    const line = out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).pop();
    if (line && fs.existsSync(line)) cachedGlobalRoot = line;
  } catch {}
  return cachedGlobalRoot;
}

function tryResolveLauncher() {
  const candidates = [];
  try {
    candidates.push(require.resolve("@context-dot-dev/blood-browser/launcher.cjs"));
  } catch {}
  const prefixes = [
    process.env.npm_config_prefix,
    process.env.APPDATA ? path.join(process.env.APPDATA, "npm") : null,
    path.dirname(process.execPath),
    process.cwd(),
  ].filter(Boolean);
  for (const prefix of prefixes) {
    candidates.push(launcherIn(path.join(prefix, "node_modules")));
    candidates.push(launcherIn(path.join(prefix, "lib", "node_modules")));
  }
  const home = os.homedir();
  candidates.push(launcherIn(path.join(home, ".npm-global", "lib", "node_modules")));
  candidates.push(launcherIn(path.join(home, ".npm-global", "node_modules")));
  candidates.push(launcherIn(path.join(home, ".local", "lib", "node_modules")));
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  const globalRoot = globalNpmRoot();
  if (globalRoot && fs.existsSync(launcherIn(globalRoot))) return launcherIn(globalRoot);
  return null;
}

function resolveLauncher() {
  if (process.env.BLOOD_BROWSER) {
    const v = process.env.BLOOD_BROWSER;
    if (fs.existsSync(v)) return v;
    return v;
  }
  const launcher = tryResolveLauncher();
  if (launcher) {
    return launcher.endsWith(".cjs") ? launcher : launcher;
  }
  return null;
}

export function bloodBrowserInfo() {
  const p = resolveLauncher();
  return { path: p, isLauncher: Boolean(p && p.endsWith(".cjs")) };
}

export function runBloodBrowser(args, { timeoutMs = 180000, cwd } = {}) {
  const p = resolveLauncher();
  if (!p) {
    return Promise.reject(
      new Error(
        "Blood Browser was not found. Install it with `npm i -g @context-dot-dev/blood-browser` (or set BLOOD_BROWSER to its path).",
      ),
    );
  }
  return new Promise((resolve) => {
    const isLauncher = p.endsWith(".cjs") || p.endsWith(".js");
    const cmd = isLauncher ? process.execPath : p;
    const argv = isLauncher ? [p, ...args] : args;
    const child = spawn(cmd, argv, { cwd: cwd || process.cwd(), windowsHide: true });
    let out = "";
    let err = "";
    const timer = setTimeout(() => {
      try { child.kill(); } catch {}
    }, timeoutMs);
    child.stdout.on("data", (d) => (out += d.toString()));
    child.stderr.on("data", (d) => (err += d.toString()));
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ code: -1, stdout: out, stderr: err + "\n" + e.message });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? -1, stdout: out, stderr: err });
    });
  });
}

export function parseJsonLines(text) {
  const lines = String(text || "").split(/\r?\n/).filter((l) => l.trim());
  const out = [];
  for (const line of lines) {
    try {
      out.push(JSON.parse(line));
    } catch {
      out.push({ _raw: line, _parseError: true });
    }
  }
  return out;
}

export function parseSingleJson(text) {
  const t = String(text || "").trim();
  if (!t) return null;
  try { return JSON.parse(t); } catch {}
  const lines = parseJsonLines(t).filter((x) => !x._parseError);
  return lines.length ? lines[0] : null;
}

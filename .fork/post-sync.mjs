#!/usr/bin/env node
// OpenBot-Android clean-up after each upstream sync.
// Upstream's root package.json is the desktop app's. This rewrites it into a
// workspace root for the Android app alone: only the kept workspaces, only the
// scripts whose files are here, no Electron install step, and only the
// dev tools the mobile app and its shared packages use. Then it rebuilds
// bun.lock for that smaller set.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// Removes calls to scripts that no longer exist from `a && b && c` chains and
// from `bun run --parallel x y z` lists, and drops a script left with nothing.
function pruneScriptCalls(scripts) {
  let changed = true;
  let removed = 0;
  while (changed) {
    changed = false;
    for (const [name, cmd] of Object.entries(scripts)) {
      const parts = cmd.split(" && ").map((part) => {
        const m = part.match(/^bun run((?:\s+--[\w-]+)*)\s+(.+)$/);
        if (!m || /--cwd/.test(m[1])) return part;
        const flags = m[1];
        const names = m[2].split(/\s+/);
        if (flags.includes("--parallel")) {
          const kept = names.filter((n) => /[*'"]/.test(n) || n.startsWith("-") || scripts[n]);
          if (kept.length === names.length) return part;
          return kept.length ? `bun run${flags} ${kept.join(" ")}` : null;
        }
        const first = names[0];
        if (/[*'"]/.test(first) || first.startsWith("-") || scripts[first]) return part;
        return null;
      });
      const next = parts.filter((p) => p !== null).join(" && ");
      if (next !== cmd) {
        changed = true;
        if (next) scripts[name] = next;
        else {
          delete scripts[name];
          removed++;
        }
      }
    }
  }
  return removed;
}

const root = process.cwd();
const pkgPath = path.join(root, "package.json");
const up = JSON.parse(fs.readFileSync(pkgPath, "utf8"));

const workspaces = [];
for (const dir of ["apps", "packages"]) {
  if (!fs.existsSync(dir)) continue;
  for (const name of fs.readdirSync(dir).sort()) {
    if (fs.existsSync(path.join(dir, name, "package.json"))) workspaces.push(`${dir}/${name}`);
  }
}
const workspaceNames = new Set(
  workspaces.map((w) => JSON.parse(fs.readFileSync(path.join(w, "package.json"), "utf8")).name),
);

// Keep a script only when every file it names is in this repo and every
// `bun run <script>` it calls is kept too.
const fileTokens = (cmd) =>
  cmd
    .split(/\s+/)
    .map((t) => t.replace(/^--[\w-]+=/, "").replace(/^["']|["']$/g, ""))
    .filter((t) => /\.(m?[jt]s|cjs|json)$/.test(t) && !t.startsWith("-"));
const scripts = {};
for (const [name, cmd] of Object.entries(up.scripts ?? {})) {
  if (!/mobile/.test(name)) continue;
  const cwdMatch = cmd.match(/--cwd\s+(\S+)/);
  const base = cwdMatch ? cwdMatch[1] : ".";
  if (cwdMatch && !fs.existsSync(cwdMatch[1])) continue;
  if (fileTokens(cmd).every((f) => fs.existsSync(path.join(base, f)) || fs.existsSync(f))) scripts[name] = cmd;
}
pruneScriptCalls(scripts);

const devKeep = new Set(["@biomejs/biome", "@types/node", "tsrs", "typescript", "vitest"]);
const devDependencies = {};
for (const [name, version] of Object.entries(up.devDependencies ?? {})) {
  if (devKeep.has(name) || (String(version).startsWith("workspace:") && workspaceNames.has(name))) {
    devDependencies[name] = version;
  }
}

// The phone unit tests run from .fork/vitest.config.ts, because upstream's
// root vitest config belongs to the desktop app.
scripts.test = "vitest run --config .fork/vitest.config.ts";

const pkg = {
  name: "openbot-android",
  version: up.version,
  description: "OpenBot for Android phones: the mobile app from OpenBot, without the desktop app.",
  license: up.license,
  private: true,
  type: up.type,
  workspaces: { packages: workspaces, catalog: up.workspaces?.catalog ?? {} },
  packageManager: up.packageManager,
  engines: up.engines,
  scripts,
  devDependencies,
  patchedDependencies: { ...(up.patchedDependencies ?? {}) },
  trustedDependencies: up.trustedDependencies,
  overrides: up.overrides,
};
for (const key of Object.keys(pkg)) if (pkg[key] === undefined) delete pkg[key];

const write = () => fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");
// Starting from upstream's bun.lock keeps its pinned versions; bun drops the rest.
const lock = () => {
  execFileSync("bun", ["install", "--lockfile-only", "--ignore-scripts"], { cwd: root, stdio: "inherit" });
};

// A patch for a package the Android app doesn't install makes bun fail, so
// keep only patches whose package@version is in the new lockfile.
write();
lock();
const lockText = fs.readFileSync(path.join(root, "bun.lock"), "utf8");
let removedPatch = false;
for (const spec of Object.keys(pkg.patchedDependencies)) {
  if (!lockText.includes(`["${spec}",`)) {
    delete pkg.patchedDependencies[spec];
    removedPatch = true;
  }
}
const usedPatches = new Set(Object.values(pkg.patchedDependencies));
if (fs.existsSync("patches")) {
  for (const file of fs.readdirSync("patches")) {
    if (!usedPatches.has(`patches/${file}`)) fs.rmSync(path.join("patches", file), { force: true });
  }
}
if (removedPatch) {
  write();
  lock();
}
console.log(
  `Android workspace: ${workspaces.length} workspaces, ${Object.keys(scripts).length} scripts, ${Object.keys(pkg.patchedDependencies).length} patches.`,
);

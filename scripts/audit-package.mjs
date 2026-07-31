import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { findingsIn } from "./audit-references.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const packageDirectory = resolve(root, "packages/calculator");
const temporaryDirectory = mkdtempSync(resolve(tmpdir(), "tfc-package-"));

try {
  const output = execFileSync("npm", ["pack", "--json", "--pack-destination", temporaryDirectory], {
    cwd: packageDirectory,
    encoding: "utf8",
    env: { ...process.env, npm_config_cache: resolve(temporaryDirectory, "npm-cache") },
  });
  const [{ filename, files }] = JSON.parse(output);
  const allowed = /^(?:dist\/[^/]+|README\.md|LICENSE|THIRD_PARTY_NOTICES\.md|package\.json)$/u;
  const unexpected = files.map((file) => file.path).filter((file) => !allowed.test(file));
  if (unexpected.length > 0) throw new Error(`Unexpected package files:\n${unexpected.join("\n")}`);

  execFileSync("tar", ["-xzf", resolve(temporaryDirectory, filename), "-C", temporaryDirectory]);
  const packageRoot = resolve(temporaryDirectory, "package");
  const queue = [packageRoot];
  const findings = [];
  while (queue.length > 0) {
    const directory = queue.pop();
    for (const entry of readdirSync(directory)) {
      const full = resolve(directory, entry);
      if (statSync(full).isDirectory()) queue.push(full);
      else findings.push(...findingsIn(readFileSync(full, "utf8"), relative(packageRoot, full)));
    }
  }
  if (findings.length > 0) throw new Error(`Packed content audit failed:\n${findings.join("\n")}`);

  const modulesDirectory = resolve(temporaryDirectory, "node_modules");
  mkdirSync(modulesDirectory);
  for (const dependency of ["react", "react-dom", "lucide-react", "@radix-ui"]) {
    symlinkSync(resolve(root, "node_modules", dependency), resolve(modulesDirectory, dependency));
  }
  const esm = await import(pathToFileURL(resolve(packageRoot, "dist/index.js")).href);
  const coreEsm = await import(pathToFileURL(resolve(packageRoot, "dist/core.js")).href);
  const require = createRequire(import.meta.url);
  const cjs = require(resolve(packageRoot, "dist/index.cjs"));
  const coreCjs = require(resolve(packageRoot, "dist/core.cjs"));
  for (const [label, value] of [
    ["ESM component", esm.FieldCalculator],
    ["CommonJS component", cjs.FieldCalculator],
    ["ESM core", coreEsm.parseLength],
    ["CommonJS core", coreCjs.parseLength],
  ]) {
    if (typeof value !== "function") throw new Error(`${label} export is not callable`);
  }
  console.log(`Package audit passed for ${files.length} packed files.`);
} finally {
  rmSync(temporaryDirectory, { recursive: true, force: true });
}
